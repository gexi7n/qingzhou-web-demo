"use client";
import { useLocale } from "@/providers/locale";
import { Fragment, memo, useEffect, useRef, useState, type ReactNode } from "react";
import { meetingCount } from "@/lib/i18n/messages";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock3, FolderClosed } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useWorkspace } from "@/providers/workspace";
import { dateHeading, dateKey, timeLabel } from "@/lib/dates";
import { MeetingActions } from "./meeting-actions";
import { ParticipantAvatars } from "./participant-avatars";
import { StatusBadge } from "./status-badge";
import type { Meeting } from "@/types";

import type { Filters } from "./meetings-toolbar";
import { finishMeetingReturn, rememberMeetingLink, returningMeeting } from "./meeting-list-return";

const batchSize = 20;

export function MeetingRowMetadata({ time, minutes, collections, avatars }: {
  time: string; minutes: number; collections: { name: string }[]; avatars: ReactNode;
}) {
  const { t } = useLocale();
  const folder = collections[0];
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-muted-foreground">
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <Clock3 className="size-3.5" />
        {time}
        <span aria-hidden>·</span>
        {t("list.minutes", { minutes })}
      </span>
      {folder && (
        <span
          title={collections.map((c) => c.name).join(", ")}
          className="inline-flex max-w-full items-center gap-1.5 @xl/row:border-l @xl/row:pl-2"
        >
          <FolderClosed className="size-3.5 shrink-0" />
          <span className="truncate">
            {folder.name}
            {collections.length > 1 ? " +" + (collections.length - 1) : ""}
          </span>
        </span>
      )}
      <span className="relative z-[1] inline-flex shrink-0 items-center @xl/row:border-l @xl/row:pl-2">
        {avatars}
      </span>
    </div>
  );
}

const MeetingItem = memo(function MeetingItem({ m, filters }: { m: Meeting; filters: Filters }) {
  const link = useRef<HTMLAnchorElement>(null);
  const { locale } = useLocale();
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
  return (
    <article className="@container/row relative flex min-w-0 items-start gap-3 p-4 transition-colors hover:bg-muted/50 focus-within:bg-muted/50">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="min-w-0 text-sm leading-5 font-medium">
            <Link
              ref={link}
              data-meeting-id={m.id}
              onNavigate={() => { if (link.current) rememberMeetingLink(m.id, link.current, filters); }}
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
        <MeetingRowMetadata time={timeLabel(m.start, locale)} minutes={m.minutes} collections={collections}
          avatars={<ParticipantAvatars ids={m.participants} />} />
      </div>
      <MeetingActions meeting={m} collectionId={collections.find(c=>c.id===collection)?.id} />
    </article>
  );
});

export function MeetingList({
  meetings,
  filters,
  now,
}: {
  meetings: Meeting[];
  filters: Filters;
  now: Date;
}) {
  const { locale } = useLocale();
  const list = useRef<HTMLDivElement>(null);
  const boundary = useRef<HTMLDivElement>(null);
  const [back] = useState(returningMeeting);
  const [limit, setLimit] = useState(() => {
    const index = back ? meetings.findIndex(m => m.id === back.id) : -1;
    return Math.max(batchSize, Math.ceil((index + 1) / batchSize) * batchSize);
  });
  useEffect(() => {
    if (!back) return;
    const frame = requestAnimationFrame(() => {
      const link = list.current?.querySelector<HTMLAnchorElement>(`[data-meeting-id="${CSS.escape(back.id)}"]`);
      if (!link) return;
      link.closest("main")?.scrollBy(0, link.getBoundingClientRect().top - back.top);
      link.focus({ preventScroll: true });
      finishMeetingReturn(back.token);
    });
    return () => cancelAnimationFrame(frame);
  }, [back]);

  const hasMore = limit < meetings.length;
  useEffect(() => {
    if (!hasMore || !boundary.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLimit(limit + batchSize);
    }, { rootMargin: "320px 0px" });
    observer.observe(boundary.current);
    return () => observer.disconnect();
  }, [hasMore, limit]);

  const groups = new Map<string, Meeting[]>();
  for (const meeting of meetings) {
    const day = dateKey(new Date(meeting.start));
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(meeting);
  }
  let remaining = limit;
  return (
    <div ref={list} className="space-y-6" onFocusCapture={event => {
      if (hasMore && event.target.closest("article") === list.current?.querySelector("section:last-of-type article:last-child")) setLimit(limit + batchSize);
    }}>
      {[...groups].map(([day, items]) => {
        if (remaining <= 0) return null;
        const mounted = items.slice(0, remaining);
        remaining -= mounted.length;
        const heading = dateHeading(items[0].start, now, locale);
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
                {meetingCount(locale, items.length)}
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border bg-card">
              {mounted.map((m, i) => (
                <Fragment key={m.id}>
                  {i > 0 && <Separator />}
                  <MeetingItem m={m} filters={filters} />
                </Fragment>
              ))}
            </div>
          </section>
        );
      })}
      {hasMore && <div ref={boundary} aria-hidden="true" className="h-px !mt-0" />}
    </div>
  );
}
