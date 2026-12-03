"use client";
import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CircleAlert,
  Clock3,
  FolderClosed,
  LoaderCircle,
  MessageCircleQuestion,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useWorkspace } from "@/providers/workspace";
import { dateHeading, dateKey, timeLabel } from "@/lib/dates";
import { MeetingActions } from "./meeting-actions";
import { ParticipantAvatars } from "./participant-avatars";
import type { Meeting, MeetingStatus } from "@/types";

export function StatusBadge({ status }: { status: MeetingStatus }) {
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
      {status}
    </Badge>
  );
}
function MeetingItem({ m }: { m: Meeting }) {
  const path = usePathname();
  const collection =
    /^\/collections\/(?!people(?:\/|$)|entities(?:\/|$))([^/]+)$/.exec(
      path,
    )?.[1];
  const { data } = useWorkspace();
  const collections = data.collections.filter((c) =>
    data.memberships.some(
      (x) => x.meetingId === m.id && x.collectionId === c.id,
    ),
  );
  const folder = collections[0];
  return (
    <article className="relative flex min-w-0 items-start gap-3 p-4 transition-colors hover:bg-muted/50 focus-within:bg-muted/50">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="min-w-0 text-sm leading-5 font-medium">
            <Link
              href={
                "/meetings/" +
                encodeURIComponent(m.id) +
                (collection ? "?from=" + encodeURIComponent(collection) : "")
              }
              className="rounded-sm break-words after:absolute after:inset-0 focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
            >
              {m.title}
            </Link>
          </h3>
          <StatusBadge status={m.status} />
        </div>
        <p
          className="mt-1 line-clamp-1 text-[13px] leading-[18px] text-muted-foreground"
          title={m.summary}
        >
          {m.summary}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Clock3 className="size-3.5" />
            {timeLabel(m.start)}
            <span aria-hidden>·</span>
            {m.minutes} min
          </span>
          {folder && (
            <span
              title={collections.map((c) => c.name).join(", ")}
              className="inline-flex max-w-full items-center gap-1.5 border-l pl-2"
            >
              <FolderClosed className="size-3.5 shrink-0" />
              <span className="truncate">
                {folder.name}
                {collections.length > 1 ? " +" + (collections.length - 1) : ""}
              </span>
            </span>
          )}
          <span className="relative z-[1] inline-flex items-center border-l pl-2">
            <ParticipantAvatars ids={m.participants} />
          </span>
        </div>
      </div>
      <MeetingActions meeting={m} />
    </article>
  );
}
export function MeetingList({
  meetings,
  now,
}: {
  meetings: Meeting[];
  now: Date;
}) {
  const groups = new Map<string, Meeting[]>();
  for (const meeting of meetings) {
    const day = dateKey(new Date(meeting.start));
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(meeting);
  }
  return (
    <div className="space-y-6">
      {[...groups].map(([day, items]) => {
        const heading = dateHeading(items[0].start, now);
        return (
          <section key={day} aria-label={heading.label + ", " + heading.date}>
            <div className="mb-3 flex items-baseline gap-2.5">
              <h2 className="text-base font-semibold tracking-[-.025em]">
                {heading.label}
              </h2>
              <time dateTime={day} className="text-xs text-muted-foreground">
                {heading.date}
              </time>
              <span className="ml-auto text-xs text-muted-foreground">
                {items.length} {items.length === 1 ? "meeting" : "meetings"}
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border bg-card">
              {items.map((m, i) => (
                <Fragment key={m.id}>
                  {i > 0 && <Separator />}
                  <MeetingItem m={m} />
                </Fragment>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
