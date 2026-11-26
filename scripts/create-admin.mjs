// Create or update an admin user.
//
// Usage:
//   npm run create-admin -- <username>
// You'll be prompted for the password (input hidden).
// For non-interactive use, set ADMIN_PASSWORD in the environment.

import { randomBytes, scrypt } from "node:crypto";
import { stdin, stdout } from "node:process";
import { promisify } from "node:util";
import { MongoClient } from "mongodb";

const scryptAsync = promisify(scrypt);

// Same format as lib/password.js: scrypt$<saltHex>$<hashHex>
async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

function promptHidden(question) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY) {
      reject(new Error("No TTY available. Set ADMIN_PASSWORD instead."));
      return;
    }
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let input = "";
    const onData = (ch) => {
      if (ch === "\r" || ch === "\n" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        stdout.write("\n");
        resolve(input);
      } else if (ch === "\u0003") {
        stdout.write("\n");
        process.exit(130);
      } else if (ch === "\u007f" || ch === "\b") {
        input = input.slice(0, -1);
      } else {
        input += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const username = (process.argv[2] || "").trim();
  if (!/^[a-zA-Z0-9._-]{3,100}$/.test(username)) {
    console.error("Usage: npm run create-admin -- <username>");
    console.error("Username: 3-100 chars, letters/numbers/._- only.");
    process.exit(1);
  }

  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    password = await promptHidden("Password: ");
    const confirm = await promptHidden("Confirm password: ");
    if (password !== confirm) {
      console.error("Passwords do not match.");
      process.exit(1);
    }
  }
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is not set (check .env.local).");
    process.exit(1);
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();

  try {
    const users = client.db(process.env.MONGODB_DB || undefined).collection("admin_users");
    await users.createIndex({ username: 1 }, { unique: true });

    const hash = await hashPassword(password);
    const result = await users.updateOne(
      { username },
      {
        $set: { password_hash: hash },
        $setOnInsert: { role: "admin", created_at: new Date() },
      },
      { upsert: true }
    );
    console.log(
      result.upsertedCount
        ? `Admin user "${username}" created.`
        : `Password updated for "${username}".`
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
