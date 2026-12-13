import { translate } from "@/lib/i18n/messages";
import { requestLocale } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accessCookie, validSession } from "@/lib/access";
import { DesignSystemGallery } from "@/components/design-system/gallery";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    title: translate(locale, "global.qingzhouDesignSystem"),
    robots: { index: false, follow: false },
  };
}

export default async function DesignSystemPage() {
  if (!validSession((await cookies()).get(accessCookie)?.value)) {
    redirect("/login?next=%2Fdesign-system");
  }

  return <DesignSystemGallery />;
}
