import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

// Basic in-memory brute-force protection: 5 failed attempts per IP per 15 minutes.
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = globalThis.__adminLoginAttempts ?? new Map();
globalThis.__adminLoginAttempts = attempts;

function clientIp(request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isLocked(ip) {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(ip) {
  const entry = attempts.get(ip);
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    attempts.set(ip, { count: 1, first: Date.now() });
  } else {
    entry.count += 1;
  }
}

export async function POST(request) {
  const ip = clientIp(request);
  if (isLocked(ip)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  if (!username || !password || username.length > 100 || password.length > 200) {
    return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  }

  try {
    // username is always a string here (String(...) above), so no operator injection.
    const user = await (await getDb()).collection("admin_users").findOne({ username });
    const ok = user ? await verifyPassword(password, user.password_hash) : false;

    if (!ok) {
      recordFailure(ip);
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    attempts.delete(ip);
    const token = await createSessionToken({
      uid: String(user._id),
      username: user.username,
      role: user.role,
    });

    const res = NextResponse.json({ success: true });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("Admin login failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
