"use client";

import { useLocale } from "@/providers/locale";
import { Placeholder } from "@/components/shared/placeholder";
export default function Page() {
  const { t } = useLocale();
  return (
    <Placeholder
      title={t("meeting.actionItems")}
      description={t("global.assignmentsAndFollowUpsFromYourMeetings")}
    />
  );
}
