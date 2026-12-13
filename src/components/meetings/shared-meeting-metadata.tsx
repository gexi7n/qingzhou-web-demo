"use client";

import { useLocale } from "@/providers/locale";
import { useSyncExternalStore } from "react";
import { meetingDateTimeLabel } from "@/lib/dates";
import type { SharedMeetingSnapshot } from "@/lib/shared-meeting";

const subscribe = () => () => {};
const getServerLabel = () => "";

export function SharedMeetingMetadata({ start, minutes }: Pick<SharedMeetingSnapshot, "start" | "minutes">) {
  const { locale } = useLocale();
  const duration = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" });
  const label = useSyncExternalStore(subscribe, () => meetingDateTimeLabel(start, locale), getServerLabel);
  return (
    <div className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
      {label && <>
        <time dateTime={start}>{label}</time>
        <span aria-hidden="true">·</span>
      </>}
      <span>{duration.format(minutes)}</span>
    </div>
  );
}
