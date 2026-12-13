"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  FolderClosed,
  UsersRound,
} from "lucide-react";
import { ToolbarChoice, ToolbarSearch } from "./meetings-toolbar";
import {
  ActiveFilterChips,
  SingleChoiceGroup,
  StagedFilterSheet,
} from "./mobile-meeting-filters";
import {
  ActionGroups,
  ActionStatusHeader,
  useLocalActionDate,
} from "./detail/action-items";
import { ActionItemRow } from "./detail/action-item-row";
import type { ActionItemsView } from "./detail/citation-return";
import { useLocale } from "@/providers/locale";
import type { WorkspaceV2 } from "@/types";

type Scope = { owner: string; collection: string };
const empty: Scope = { owner: "", collection: "" };
type Option = { id: string; name: string };
type Records = Pick<
  WorkspaceV2,
  "meetings" | "people" | "memberships" | "collections"
>;

function ActionToolbar({
  scope,
  apply,
  owners,
  collections,
  query,
  search,
  sort,
  order,
}: {
  scope: Scope;
  apply: (v: Scope) => void;
  owners: Option[];
  collections: Option[];
  query: string;
  search: (v: string) => void;
  sort: string;
  order: (v: string) => void;
}) {
  const { t } = useLocale();
  const groups = [
    {
      key: "owner",
      title: t("detail.selectAssignee"),
      all: t("showcase.assignees"),
      options: owners,
      icon: UsersRound,
    },
    {
      key: "collection",
      title: t("nav.collections"),
      all: t("showcase.collections"),
      options: collections,
      icon: FolderClosed,
    },
  ] as const;
  const chips = groups
    .filter((g) => scope[g.key])
    .map((g) => ({
      key: g.key,
      name:
        g.options.find((o) => o.id === scope[g.key])?.name ??
        t("detail.sourceUnavailable"),
      remove: () => apply({ ...scope, [g.key]: "" }),
    }));
  return (
    <div className="@container/filters" data-action-toolbar>
      <div className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-2 @xl/filters:grid-cols-[minmax(6rem,1fr)_minmax(0,auto)_minmax(0,auto)_minmax(0,auto)]">
        <div className="col-span-full min-w-0 @xl/filters:col-span-1">
          <ToolbarSearch
            label={t("showcase.search")}
            placeholder={t("showcase.search")}
            query={query}
            change={search}
          />
        </div>
        <StagedFilterSheet
          value={scope}
          empty={empty}
          count={chips.length}
          apply={apply}
        >
          {(draft, change) =>
            groups.map((g) => (
              <SingleChoiceGroup
                key={g.key}
                title={g.title}
                all={g.all}
                choices={g.options}
                value={draft[g.key]}
                change={(id) => change({ ...draft, [g.key]: id })}
              />
            ))
          }
        </StagedFilterSheet>
        <div className="hidden @xl/filters:contents">
          {groups.map((g) => (
            <ToolbarChoice
              key={g.key}
              name={g.title}
              all={g.all}
              icon={g.icon}
              choices={g.options}
              value={scope[g.key]}
              change={(id) => apply({ ...scope, [g.key]: id })}
            />
          ))}
        </div>
        <div className="min-w-0 justify-self-end">
          <ToolbarChoice
            sort
            name={t("filter.sort")}
            icon={sort === "early" ? ArrowDownWideNarrow : ArrowUpWideNarrow}
            choices={[
              { id: "early", name: t("showcase.earliest") },
              { id: "late", name: t("showcase.latest") },
            ]}
            value={sort}
            change={order}
          />
        </div>
        {chips.length > 0 && (
          <div className="col-span-full @xl/filters:hidden">
            <ActiveFilterChips chips={chips} clear={() => apply(empty)} />
          </div>
        )}
      </div>
    </div>
  );
}

export function GlobalActionItems({
  data,
  toggle,
}: {
  data: Records;
  toggle: (meeting: string, id: string, completed: boolean) => void;
}) {
  const { t } = useLocale();
  const today = useLocalActionDate();
  const [scope, apply] = useState(empty);
  const [query, search] = useState("");
  const [sort, order] = useState("early");
  const [filter, setFilter] = useState<ActionItemsView["filter"]>("open");
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLElement>(null);
  const pendingFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = pendingFocus.current;
    pendingFocus.current = null;
    if (id && document.activeElement === document.body) {
      const target =
        document
          .getElementById(id)
          ?.querySelector<HTMLElement>('[role="checkbox"]') ??
        root.current?.querySelector<HTMLElement>('button[aria-pressed="true"]');
      target?.focus({ preventScroll: true });
    }
  });
  const people = new Map(data.people.map((p) => [p.id, p]));
  const members = new Set(
    data.memberships
      .filter((m) => m.collectionId === scope.collection)
      .map((m) => m.meetingId),
  );
  const all = data.meetings.flatMap((meeting) =>
    (meeting.detail?.actions ?? []).map((item) => ({ meeting, item })),
  );
  const rows = all
    .filter(
      ({ meeting, item }) =>
        (!scope.collection || members.has(meeting.id)) &&
        (!scope.owner ||
          (item.assigneeId ? "person:" + item.assigneeId : "unassigned") ===
            scope.owner) &&
        (item.title + " " + meeting.title)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(!a.item.dueDate) - Number(!b.item.dueDate) ||
        (sort === "early" ? 1 : -1) *
          (a.item.dueDate || "").localeCompare(b.item.dueDate || "") ||
        a.meeting.id.localeCompare(b.meeting.id) ||
        a.item.id.localeCompare(b.item.id),
    );
  const done = rows.filter((r) => r.item.completed);
  const visible =
    filter === "completed" ? done : rows.filter((r) => !r.item.completed);
  function render({ meeting, item }: (typeof rows)[number]) {
    const key = JSON.stringify([meeting.id, item.id]);
    const id = "global-action-" + encodeURIComponent(key);
    return (
      <ActionItemRow
        key={key}
        rowId={id}
        item={item}
        today={today}
        assignee={
          item.assigneeId
            ? (people.get(item.assigneeId) ?? {
                name: t("detail.unknownParticipant"),
              })
            : undefined
        }
        onToggle={(checked) => {
          pendingFocus.current = id;
          toggle(meeting.id, item.id, checked);
        }}
        sourceMeeting={
          <Link
            className="min-w-0 wrap-anywhere underline underline-offset-2"
            href={
              "/meetings/" +
              encodeURIComponent(meeting.id) +
              "?tab=actions&action=" +
              encodeURIComponent(item.id)
            }
          >
            {meeting.title}
          </Link>
        }
      />
    );
  }
  const completed = all.filter((r) => r.item.completed).length;
  return (
    <section ref={root} className="min-w-0 space-y-4">
      <ActionStatusHeader
        counts={{ all: all.length, open: all.length - completed, completed }}
        filter={filter}
        onFilter={setFilter}
      />
      <ActionToolbar
        scope={scope}
        apply={apply}
        owners={[
          { id: "unassigned", name: t("detail.unassigned") },
          ...data.people.map((p) => ({ id: "person:" + p.id, name: p.name })),
        ]}
        collections={data.collections}
        query={query}
        search={search}
        sort={sort}
        order={order}
      />
      <ActionGroups
        visibleCount={visible.length}
        emptyMessage={t("showcase.empty")}
        showCompleted={filter === "all"}
        completedCount={done.length}
        expanded={expanded}
        toggle={() => setExpanded(!expanded)}
        completedRows={expanded && done.map(render)}
      >
        {visible.map(render)}
      </ActionGroups>
    </section>
  );
}
