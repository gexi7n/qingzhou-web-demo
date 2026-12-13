import { translate } from "@/lib/i18n/messages";
import { requestLocale } from "@/lib/i18n/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accessCookie, validSession } from "@/lib/access";
import { TypographyPlayground } from "./playground";

export async function generateMetadata() {
  const locale = await requestLocale();
  return {
    title: translate(locale, "global.bilingualTypographyQingzhou"),
    robots: { index: false, follow: false },
  };
}

export default async function TypographyPage() {
  if (!validSession((await cookies()).get(accessCookie)?.value)) {
    redirect("/login?next=%2Fdesign-system%2Ftypography");
  }
  return <TypographyPlayground />;
}
