import { NextRequest, NextResponse } from "next/server";
import {
  accessCookie,
  requestUrl,
  safeReturnTo,
  validSession,
} from "@/lib/access";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (
    pathname === "/login" ||
    pathname === "/shared-meeting/demo" ||
    /^\/images\/consultants\/(lisa|wayne|tony|lee|yan|peter)\.webp$/.test(pathname) ||
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/logout"
  ) {
    return NextResponse.next();
  }

  if (validSession(request.cookies.get(accessCookie)?.value)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Authentication required" },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const url = new URL("/login", requestUrl(request));
  url.searchParams.set("next", safeReturnTo(pathname + request.nextUrl.search));
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/|icon.png|favicon.ico).*)"],
};
