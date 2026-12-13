"use client";
import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import { setActionCompleted } from "@/lib/action-completion";
import { PageHeader } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";

export default function Page() {
  const { t } = useLocale();
  const { data, ready, update } = useWorkspace();
  const [completed, setCompleted] = useState(false);
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("");
  const [collection, setCollection] = useState("");
  const [direction, setDirection] = useState("early");
  const people = new Map(data.people.map((p) => [p.id, p]));
  const members = new Set(
    data.memberships
      .filter((m) => m.collectionId === collection)
      .map((m) => m.meetingId),
  );
  const all = data.meetings.flatMap((meeting) =>
    (meeting.detail?.actions ?? []).map((item) => ({ meeting, item })),
  );
  const rows = all
    .filter(
      ({ item, meeting }) =>
        item.completed === completed &&
        (!owner ||
          (owner === "unassigned"
            ? !item.assigneeId
            : "person:" + item.assigneeId === owner)) &&
        (!collection || members.has(meeting.id)) &&
        (item.title + " " + meeting.title)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(!a.item.dueDate) - Number(!b.item.dueDate) ||
        (direction === "early" ? 1 : -1) *
          (a.item.dueDate || "").localeCompare(b.item.dueDate || "") ||
        a.meeting.id.localeCompare(b.meeting.id) ||
        a.item.id.localeCompare(b.item.id),
    );
  const control =
    "h-9 min-w-0 max-w-full rounded-md border bg-background px-2 text-sm";
  return (
    <>
      <PageHeader title={t("meeting.actionItems")} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[false, true].map((value) => (
          <Button
            key={String(value)}
            aria-pressed={completed === value}
            variant={completed === value ? "secondary" : "ghost"}
            onClick={() => setCompleted(value)}
          >
            {t(value ? "status.completed" : "detail.open")}
          </Button>
        ))}
        <span className="text-sm text-muted-foreground">
          {t("detail.completedCount", {
            done: all.filter((r) => r.item.completed).length,
            total: all.length,
          })}
        </span>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          className="sm:max-w-64"
          placeholder={t("showcase.search")}
          aria-label={t("showcase.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className={control}
          aria-label={t("showcase.assignees")}
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        >
          <option value="">{t("showcase.assignees")}</option>
          <option value="unassigned">{t("detail.unassigned")}</option>
          {data.people.map((p) => (
            <option key={p.id} value={"person:" + p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          className={control}
          aria-label={t("showcase.collections")}
          value={collection}
          onChange={(e) => setCollection(e.target.value)}
        >
          <option value="">{t("showcase.collections")}</option>
          {data.collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className={control}
          aria-label={t("collections.sort")}
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
        >
          <option value="early">{t("showcase.earliest")}</option>
          <option value="late">{t("showcase.latest")}</option>
        </select>
      </div>
      <ul className="divide-y">
        {rows.map(({ item, meeting }) => {
          const person = item.assigneeId
            ? people.get(item.assigneeId)
            : undefined;
          return (
            <li
              key={JSON.stringify([meeting.id, item.id])}
              className="flex items-start gap-3 py-3 text-sm"
            >
              <input
                className="mt-1 size-4 shrink-0"
                type="checkbox"
                aria-label={item.title}
                checked={item.completed}
                onChange={(e) => {
                  const checked = e.target.checked;
                  update(
                    (d) => setActionCompleted(d, meeting.id, item.id, checked),
                    { readLatest: true },
                  );
                }}
              />
              <div className="min-w-0 space-y-1 wrap-anywhere">
                <strong className="font-medium">{item.title}</strong>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {person && <ParticipantAvatar {...person} size="task" />}
                  {person?.name ??
                    t(
                      item.assigneeId
                        ? "detail.unknownParticipant"
                        : "detail.unassigned",
                    )}{" "}
                  ·{" "}
                  {item.dueDate
                    ? t("detail.dueDate", { date: item.dueDate })
                    : t("detail.noDueDate")}
                </div>
                <Link
                  className="underline underline-offset-2"
                  href={
                    "/meetings/" +
                    encodeURIComponent(meeting.id) +
                    "?tab=actions&action=" +
                    encodeURIComponent(item.id)
                  }
                >
                  {meeting.title}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {ready && !rows.length && (
        <Empty>
          <EmptyTitle>{t("showcase.empty")}</EmptyTitle>
        </Empty>
      )}
    </>
  );
}
