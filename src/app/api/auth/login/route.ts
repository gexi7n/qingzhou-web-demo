import { NextRequest, NextResponse } from "next/server";
import {
  accessConfigured,
  accessCookie,
  requestUrl,
  createSession,
  passwordMatches,
  safeReturnTo,
  sessionSeconds,
} from "@/lib/access";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== requestUrl(request).origin) {
    return new NextResponse("Invalid request origin", { status: 403 });
  }
  if (!accessConfigured()) {
    return new NextResponse("Workspace access is unavailable", { status: 503 });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new NextResponse("Invalid form", { status: 400 });
  }
  const password = form.get("password");
  const next = safeReturnTo(form.get("next"));
  if (typeof password !== "string" || !(await passwordMatches(password))) {
    const url = new URL("/login", requestUrl(request));
    url.searchParams.set("error", "invalid");
    url.searchParams.set("next", next);
    return NextResponse.redirect(url, {
      status: 303,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const response = NextResponse.redirect(new URL(next, requestUrl(request)), {
    status: 303,
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set(accessCookie, createSession(), {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: sessionSeconds,
  });
  return response;
}
