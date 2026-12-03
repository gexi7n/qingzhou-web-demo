import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest } from "next/server";

const deriveKey = promisify(scrypt);
export const accessCookie = "qingzhou_access";
export const sessionSeconds = 7 * 24 * 60 * 60;

export function requestUrl(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.host = request.headers.get("host") ?? url.host;
  return url;
}

export function accessConfigured() {
  return (
    /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(
      process.env.QINGZHOU_PASSWORD_HASH ?? "",
    ) && (process.env.QINGZHOU_SESSION_SECRET?.length ?? 0) >= 32
  );
}

export async function passwordMatches(password: string) {
  if (!accessConfigured() || !password || password.length > 256) return false;
  const [salt, hash] = process.env.QINGZHOU_PASSWORD_HASH!.split(":");
  const candidate = (await deriveKey(password, salt, 64)) as Buffer;
  return timingSafeEqual(candidate, Buffer.from(hash, "hex"));
}

function signature(payload: string) {
  return createHmac("sha256", process.env.QINGZHOU_SESSION_SECRET!)
    .update(process.env.QINGZHOU_PASSWORD_HASH!)
    .update("|")
    .update(payload)
    .digest("hex");
}

export function createSession() {
  const expires = Math.floor(Date.now() / 1000) + sessionSeconds;
  const payload = expires + "." + randomBytes(16).toString("hex");
  return payload + "." + signature(payload);
}

export function validSession(token: string | undefined) {
  if (!accessConfigured() || !token) return false;
  const match = /^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
  if (!match) return false;
  const expires = Number(match[1]);
  const now = Math.floor(Date.now() / 1000);
  if (expires <= now || expires > now + sessionSeconds) return false;
  return timingSafeEqual(
    Buffer.from(match[3], "hex"),
    Buffer.from(signature(match[1] + "." + match[2]), "hex"),
  );
}

export function safeReturnTo(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020\u007f]/.test(value)
  )
    return "/meetings";
  const url = new URL(value, "https://qingzhou.invalid");
  if (
    url.origin !== "https://qingzhou.invalid" ||
    url.pathname === "/login" ||
    url.pathname.startsWith("/api/")
  )
    return "/meetings";
  return url.pathname + url.search;
}
