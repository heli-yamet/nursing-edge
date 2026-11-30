import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LEARNER_COOKIE } from "@/lib/learner-session-constants";

const PROTECTED_PREFIXES = [
  "/home",
  "/practice",
  "/progress",
  "/review",
  "/account",
] as const;

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest) {
  if (!isProtected(request.nextUrl.pathname)) {
    return NextResponse.next();
  }
  const token = request.cookies.get(LEARNER_COOKIE)?.value;
  if (!token) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(signIn);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/home/:path*",
    "/practice/:path*",
    "/progress/:path*",
    "/review/:path*",
    "/account/:path*",
  ],
};