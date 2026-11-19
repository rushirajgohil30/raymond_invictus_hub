import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

export const runtime = "nodejs";

// POST only, so logout can't be triggered by a cross-site <img> or link.
export async function POST(request) {
  // 303 makes the browser follow up with a GET to the login page.
  const res = NextResponse.redirect(new URL("/admin/login", request.url), 303);
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
