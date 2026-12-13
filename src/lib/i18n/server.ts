import { cookies } from "next/headers";
import { localeCookie, resolveLocale } from "./messages";

export async function requestLocale() {
  return resolveLocale((await cookies()).get(localeCookie)?.value);
}
