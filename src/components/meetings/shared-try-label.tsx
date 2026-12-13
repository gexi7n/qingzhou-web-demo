"use client";

import { useLocale } from "@/providers/locale";

export function SharedTryLabel() {
  return useLocale().t("shared.try");
}
