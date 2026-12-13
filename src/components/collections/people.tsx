"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Pencil, Plus, X } from "lucide-react";
import type { Person, Meeting } from "@/types";
import { useWorkspace } from "@/providers/workspace";
import { useLocale } from "@/providers/locale";
import {
  latestStart,
  participation,
  relatedCollections,
  patchPerson,
  type ProfilePatch,
} from "@/lib/person-profile";
import { meetingCount } from "@/lib/i18n/messages";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";
import { RadixTabs } from "@/components/meetings/detail/tabs";
import { PageHeader } from "@/components/layout/page-layout";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";

function Identity({
  person,
}: {
  person: Pick<Person, "name" | "avatar" | "tone" | "organization" | "role">;
}) {
  const metadata = [person.organization, person.role]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ParticipantAvatar {...person} size="segment" />
      <div className="min-w-0">
        <span className="block truncate font-medium" title={person.name}>
          {person.name}
        </span>
        {metadata && (
          <span
            className="block truncate text-xs text-muted-foreground"
            title={metadata}
          >
            {metadata}
          </span>
        )}
      </div>
    </div>
  );
}

export function PeopleExample() {
  return (
    <Identity
      person={{
        name: "Lin · 林",
        avatar: null,
        tone: 1,
        organization: "Qingzhou",
        role: "Design",
      }}
    />
  );
}

export function PeopleDirectory() {
  const { data, ready } = useWorkspace();
  const { t, locale } = useLocale();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("latest");
  const index = participation(data.meetings);
  const needle = query.trim().toLocaleLowerCase(locale);
  const collator = new Intl.Collator(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const rows = data.people
    .filter((p) =>
      [p.name, ...(p.aliases ?? []), p.organization, p.role].some((v) =>
        v?.toLocaleLowerCase(locale).includes(needle),
      ),
    )
    .map((person) => {
      const meetings = index.get(person.id);
      return {
        person,
        count: meetings?.size ?? 0,
        latest: latestStart(meetings?.values() ?? []),
      };
    })
    .sort(
      (a, b) =>
        Number(!a.count) - Number(!b.count) ||
        (sort === "latest"
          ? b.latest - a.latest
          : sort === "count"
            ? b.count - a.count
            : 0) ||
        collator.compare(a.person.name, b.person.name) ||
        a.person.id.localeCompare(b.person.id),
    );
  return (
    <>
      <PageHeader title={t("nav.people") + " · " + data.people.length} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          className="sm:max-w-72"
          aria-label={t("detail.searchPeople")}
          placeholder={t("detail.searchPeopleLabel")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="rounded-md border bg-background px-2 text-sm"
          aria-label={t("collections.sort")}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          {(["latest", "name", "count"] as const).map((k) => (
            <option key={k} value={k}>
              {t(k === "name" ? "people.name" : `collections.${k}`)}
            </option>
          ))}
        </select>
      </div>
      {rows.length ? (
        <div className="divide-y rounded-lg border">
          {rows.map(({ person, count, latest }) => (
            <Link
              key={person.id}
              href={"/collections/people/" + encodeURIComponent(person.id)}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 text-sm hover:bg-accent"
            >
              <Identity person={person} />
              <span className="text-xs text-muted-foreground">
                {meetingCount(locale, count)} ·{" "}
                {Number.isFinite(latest)
                  ? date.format(latest)
                  : t("collections.noMeetings")}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        ready && (
          <Empty>
            <EmptyTitle>
              {t(data.people.length ? "people.noMatch" : "people.empty")}
            </EmptyTitle>
          </Empty>
        )
      )}
    </>
  );
}

function ProfileEditor({
  person,
  close,
}: {
  person: Person;
  close: () => void;
}) {
  const { update, notify } = useWorkspace();
  const { t } = useLocale();
  const inset = useKeyboardInset();
  const [initial] = useState(person);
  const [name, setName] = useState(person.name);
  const [org, setOrg] = useState(person.organization ?? "");
  const [role, setRole] = useState(person.role ?? "");
  const [aliases, setAliases] = useState(person.aliases ?? []);
  const [pending, setPending] = useState("");
  const append = () => {
    const v = pending.trim();
    return v && !aliases.some((a) => a.toLowerCase() === v.toLowerCase())
      ? [...aliases, v]
      : aliases;
  };
  function save() {
    const patch: ProfilePatch = {};
    if (name !== initial.name && name.trim() !== initial.name)
      patch.name = name.trim();
    if (
      org !== (initial.organization ?? "") &&
      org.trim() !== (initial.organization ?? "")
    )
      patch.organization = org.trim();
    if (role !== (initial.role ?? "") && role.trim() !== (initial.role ?? ""))
      patch.role = role.trim();
    const values = append();
    if (JSON.stringify(values) !== JSON.stringify(initial.aliases ?? []))
      patch.aliases = values;
    if (!name.trim()) return;
    try {
      if (Object.keys(patch).length)
        update(
          (d) => patchPerson(d, initial.id, patch, new Date().toISOString()),
          { readLatest: true, requirePersistence: true },
        );
      close();
    } catch {
      notify(t("storage.unavailable"));
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="flex flex-col overflow-hidden"
        style={{
          maxHeight: `calc(100dvh - ${24 + inset}px)`,
          top: `calc(50% - ${inset / 2}px)`,
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          document.getElementById("edit-person")?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("people.edit")}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 space-y-3 overflow-y-auto p-1 text-sm">
          <label className="grid gap-1">
            {t("people.name")}
            <Input
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            {t("people.org")}
            <Input value={org} onChange={(e) => setOrg(e.target.value)} />
          </label>
          <label className="grid gap-1">
            {t("people.role")}
            <Input value={role} onChange={(e) => setRole(e.target.value)} />
          </label>
          <label htmlFor="person-alias">{t("people.aliases")}</label>
          <div className="flex gap-2">
            <Input
              id="person-alias"
              value={pending}
              onChange={(e) => setPending(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault();
                  setAliases(append());
                  setPending("");
                }
              }}
            />
            <Button
              variant="outline"
              aria-label={t("people.addAlias")}
              disabled={!pending.trim()}
              onClick={() => {
                setAliases(append());
                setPending("");
              }}
            >
              <Plus />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {aliases.map((a) => (
              <button
                key={a}
                className="inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-1"
                aria-label={t("people.removeAlias", { name: a })}
                onClick={() => setAliases(aliases.filter((v) => v !== a))}
              >
                <span className="truncate" title={a}>
                  {a}
                </span>
                <X className="size-3 shrink-0" />
              </button>
            ))}
          </div>
        </div>
        <DialogFooter className="shrink-0">
          <Button variant="outline" onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button disabled={!name.trim()} onClick={save}>
            {t("list.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PersonDetail({
  person,
  records,
  children,
}: {
  person: Person;
  records: Map<string, Meeting>;
  children: ReactNode;
}) {
  const { data } = useWorkspace();
  const { t, locale } = useLocale();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState("meetings");
  const collections = relatedCollections(data, records);
  const latest = latestStart(records.values());
  return (
    <>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ParticipantAvatar {...person} size="segment" />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold wrap-anywhere">
              {person.name}
            </h1>
            <p className="text-sm text-muted-foreground wrap-anywhere">
              {[person.organization, person.role].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          id="edit-person"
          onClick={() => setEditing(true)}
        >
          <Pencil />
          {t("people.edit")}
        </Button>
      </header>
      {!!person.aliases?.length && (
        <p className="mb-2 text-sm wrap-anywhere">
          {t("people.aliases")} · {person.aliases.join(" · ")}
        </p>
      )}
      <p className="mb-5 text-sm text-muted-foreground">
        {meetingCount(locale, records.size)} · {t("nav.collections")}{" "}
        {collections.length} ·{" "}
        {Number.isFinite(latest)
          ? t("collections.latest") +
            " " +
            new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
              latest,
            )
          : t("collections.noMeetings")}
      </p>
      <RadixTabs
        label={person.name}
        value={tab}
        change={setTab}
        views={[
          { id: "meetings", label: t("nav.meetings") },
          { id: "collections", label: t("nav.collections") },
        ]}
        render={(id) =>
          id === "meetings" ? (
            children
          ) : collections.length ? (
            <div className="divide-y rounded-lg border">
              {collections.map(({ collection, count }) => (
                <Link
                  key={collection.id}
                  className="flex items-center justify-between gap-2 p-3 text-sm hover:bg-accent"
                  href={"/collections/" + encodeURIComponent(collection.id)}
                >
                  <span className="truncate" title={collection.name}>
                    {collection.name}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {meetingCount(locale, count)}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <Empty>
              <EmptyTitle>{t("people.noCollections")}</EmptyTitle>
            </Empty>
          )
        }
      />
      {editing && (
        <ProfileEditor person={person} close={() => setEditing(false)} />
      )}
    </>
  );
}
