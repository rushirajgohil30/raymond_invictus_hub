import { MongoClient } from "mongodb";

// Reuse one client across hot reloads in dev.
const globalForDb = globalThis;

function getClient() {
  if (!globalForDb.__mongoClient) {
    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
    globalForDb.__mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  }
  return globalForDb.__mongoClient;
}

let indexesReady = globalForDb.__mongoIndexes;

export async function getDb() {
  const client = getClient();
  const db = client.db(process.env.MONGODB_DB || "raymond_invictus");
  if (!indexesReady) {
    indexesReady = globalForDb.__mongoIndexes = Promise.all([
      db.collection("admin_users").createIndex({ username: 1 }, { unique: true }),
      db.collection("settings").createIndex({ setting_group: 1, setting_key: 1 }, { unique: true }),
      db.collection("enquiries").createIndex({ created_at: -1 }),
    ]).catch((err) => {
      globalForDb.__mongoIndexes = indexesReady = undefined;
      throw err;
    });
  }
  try {
    await indexesReady;
  } catch (err) {
    // Drop the broken client so the next request reconnects (e.g. after mongod restarts).
    globalForDb.__mongoClient = undefined;
    client.close().catch(() => {});
    throw err;
  }
  return db;
}

// Sequential numeric lead ids (1, 2, 3...) like the old AUTO_INCREMENT column.
export async function nextId(name) {
  const db = await getDb();
  const doc = await db
    .collection("counters")
    .findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  return doc.seq;
}

// "YYYY-MM-DD HH:MM:SS" in server local time (matches the old MySQL output).
export function formatDateTime(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function formatDate(d) {
  return formatDateTime(d).slice(0, 10);
}
