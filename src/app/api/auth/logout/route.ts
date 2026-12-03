import { NextRequest, NextResponse } from "next/server";
import { accessCookie, requestUrl } from "@/lib/access";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== requestUrl(request).origin) {
    return new NextResponse("Invalid request origin", { status: 403 });
  }
  const response = NextResponse.redirect(
    new URL("/login", requestUrl(request)),
    {
      status: 303,
      headers: { "Cache-Control": "no-store" },
    },
  );
  response.cookies.set(accessCookie, "", {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
