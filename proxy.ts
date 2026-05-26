import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Admin-panel proxy (Next.js 16 — was called "middleware" in older versions).
 *
 * Routes:
 *   /                 → /login   (unauth) or /backups (auth)
 *   /login            → public; if already authed, push to /backups
 *   /verify-otp       → public, but expects an `admin_session` cookie to exist
 *   /backups, /audit  → require `admin_session` cookie; otherwise → /login
 *
 * Note: the cookie's *validity* is enforced by the backend on every API call.
 * This is just an optimistic redirect to avoid flashing protected pages.
 *
 * Every response also gets robots/CSP headers in next.config.ts, so we don't
 * have to repeat those here.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has("admin_session");

  const isPublicAsset =
    pathname.startsWith("/_next/") || pathname === "/favicon.ico" || pathname === "/robots.txt";
  if (isPublicAsset) return NextResponse.next();

  const isLogin = pathname === "/login";
  const isVerifyOtp = pathname === "/verify-otp";

  if (pathname === "/") {
    return NextResponse.redirect(new URL(hasSession ? "/backups" : "/login", request.url));
  }

  if (!hasSession && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // If they have a session and try to revisit /login, send them in.
  if (hasSession && isLogin) {
    return NextResponse.redirect(new URL("/backups", request.url));
  }

  // /verify-otp keeps working regardless — the backend will reject if expired.
  void isVerifyOtp;
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
