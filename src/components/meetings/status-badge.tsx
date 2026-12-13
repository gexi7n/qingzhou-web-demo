"use client";
import { meetingStatusKeys } from "@/lib/i18n/messages";
import { useLocale } from "@/providers/locale";
import { CircleAlert, LoaderCircle, MessageCircleQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MeetingStatus } from "@/types";

export function StatusBadge({ status }: { status: MeetingStatus }) {
  const { t } = useLocale();
  if (status === "Completed") return null;
  const Icon =
    status === "Failed"
      ? CircleAlert
      : status === "Processing"
        ? LoaderCircle
        : MessageCircleQuestion;
  const tone =
    status === "Failed"
      ? "bg-destructive/10 text-destructive"
      : status === "Needs Clarification"
        ? "bg-warning-bg text-warning"
        : "bg-muted text-muted-foreground";
  return (
    <Badge
      variant="secondary"
      className={tone + " h-5 gap-1 rounded-md text-xs font-medium"}
    >
      <Icon />
      {t(meetingStatusKeys[status])}
    </Badge>
  );
}
