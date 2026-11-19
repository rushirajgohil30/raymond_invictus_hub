import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

// Routes under /admin and /api/admin that must stay reachable without a session.
const PUBLIC_PATHS = new Set(["/admin/login", "/api/admin/login", "/api/admin/logout"]);

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Pass the path to the root layout so it can skip tracking code on /admin.
  const forwarded = new Headers(request.headers);
  forwarded.set("x-pathname", pathname);
  const next = () => NextResponse.next({ request: { headers: forwarded } });

  const isAdminPath =
    pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/");
  if (!isAdminPath || PUBLIC_PATHS.has(pathname)) return next();

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) return next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/admin/login", request.url);
  const res = NextResponse.redirect(loginUrl);
  // Drop any stale/invalid cookie.
  res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = {
  // Everything except Next internals and static files (anything with a file extension).
  matcher: ["/((?!_next/|.*\\..*).*)"],
};
