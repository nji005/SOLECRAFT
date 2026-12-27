import { NextResponse, type NextRequest } from "next/server";
import { sanitizeCallbackUrl } from "@/shared/utils/safe-redirect";

const PROTECTED_PREFIXES = ["/account", "/admin", "/checkout", "/payment"];

function hasBetterAuthSessionCookie(request: NextRequest): boolean {
  return Boolean(
    request.cookies.get("better-auth.session_token")?.value ||
      request.cookies.get("__Secure-better-auth.session_token")?.value
  );
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const sessionCookie = hasBetterAuthSessionCookie(request);

  const isProtectedRoute = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtectedRoute && !sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    const safeCallback = sanitizeCallbackUrl(
      `${pathname}${search}`,
      request.nextUrl.origin
    );
    loginUrl.searchParams.set("callbackUrl", safeCallback);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/account/:path*",
    "/checkout/:path*",
    "/payment/:path*",
  ],
};
