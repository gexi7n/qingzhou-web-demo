"use client";

import { useLocale } from "@/providers/locale";
import { Placeholder } from "@/components/shared/placeholder";
export default function Page() {
  const { t } = useLocale();
  return (
    <Placeholder
      title={t("nav.sharedWithMe")}
      description={t("global.meetingsSharedByTeammatesWillAppearHere")}
    />
  );
}
