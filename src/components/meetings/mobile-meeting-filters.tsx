"use client";
import { meetingStatusKeys } from "@/lib/i18n/messages";
import { useLocale } from "@/providers/locale";

import { statuses, type MeetingStatus } from "@/types";
import { useId, useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SelectionCheckbox } from "./detail/share-selectors";
import type { Filters } from "./meetings-toolbar";

type Option = { id: string; name: string };
type Selection = Pick<Filters, "folder" | "person" | "status">;
const empty: Selection = { folder: "", person: "", status: "" };

export function toggleFolder(value: string, id: string, checked: boolean) {
  const ids = value.split(",").filter(Boolean);
  return (
    checked ? [...new Set([...ids, id])] : ids.filter((item) => item !== id)
  ).join(",");
}

function FilterGroup({
  title,
  children,
  expanded,
}: {
  title: string;
  children: ReactNode;
  expanded?: boolean;
}) {
  return (
    <details open={expanded} className="group border-b last:border-0">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          aria-hidden
          className="size-4 text-muted-foreground group-open:rotate-180"
        />
      </summary>
      <div className="pb-2">{children}</div>
    </details>
  );
}

export function SingleChoiceGroup({
  title,
  all,
  choices,
  value,
  change,
}: {
  title: string;
  all: string;
  choices: Option[];
  value: string;
  change: (id: string) => void;
}) {
  const group = useId();
  return (
    <FilterGroup title={title}>
      <div role="radiogroup" aria-label={title}>
        {[{ id: "", name: all }, ...choices].map((option) => (
          <label
            key={option.id}
            className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 text-sm hover:bg-muted"
          >
            <input
              type="radio"
              name={group}
              checked={value === option.id}
              onChange={() => change(option.id)}
              className="size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0 break-words">{option.name}</span>
          </label>
        ))}
      </div>
    </FilterGroup>
  );
}

export function MobileMeetingFilters({
  value,
  collections,
  participants,
  statuses,
  scoped,
  apply,
}: {
  value: Filters;
  collections: Option[];
  participants: Option[];
  statuses: Option[];
  scoped: boolean;
  apply: (selection: Selection) => void;
}) {
  const { t } = useLocale();
  const count =
    Number(!scoped && !!value.folder) +
    Number(!!value.person) +
    Number(!!value.status);
  return (
    <StagedFilterSheet
      value={{
        folder: value.folder,
        person: value.person,
        status: value.status,
      }}
      empty={empty}
      count={count}
      apply={apply}
    >
      {(draft, setDraft) => (
        <>
          {" "}
          {!scoped && (
            <FilterGroup title={t("nav.collections")} expanded>
              {collections.map((item) => (
                <label
                  key={item.id}
                  className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 text-sm hover:bg-muted"
                >
                  <SelectionCheckbox
                    checked={draft.folder.split(",").includes(item.id)}
                    onChange={(checked) =>
                      setDraft((current) => ({
                        ...current,
                        folder: toggleFolder(current.folder, item.id, checked),
                      }))
                    }
                  />
                  <span className="min-w-0 break-words">{item.name}</span>
                </label>
              ))}
            </FilterGroup>
          )}
          <SingleChoiceGroup
            title={t("filter.people")}
            all={t("filter.allPeople")}
            choices={participants}
            value={draft.person}
            change={(person) => setDraft((current) => ({ ...current, person }))}
          />
          <SingleChoiceGroup
            title={t("filter.status")}
            all={t("filter.allStatuses")}
            choices={statuses}
            value={draft.status}
            change={(status) => setDraft((current) => ({ ...current, status }))}
          />
        </>
      )}
    </StagedFilterSheet>
  );
}

export function StagedFilterSheet<T>({
  value,
  empty,
  count,
  apply,
  children,
}: {
  value: T;
  empty: T;
  count: number;
  apply: (selection: T) => void;
  children: (
    draft: T,
    setDraft: React.Dispatch<React.SetStateAction<T>>,
  ) => ReactNode;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="compact"
          className="@xl/filters:hidden"
        >
          <SlidersHorizontal /> {t("filter.title")}{" "}
          {count > 0 && <span className="tabular-nums">{count}</span>}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="max-h-[calc(100dvh-env(safe-area-inset-top)-1rem)] gap-0 rounded-t-xl"
      >
        <SheetHeader className="shrink-0 border-b pr-12">
          <SheetTitle>{t("filter.title")}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4">
          {children(draft, setDraft)}
        </div>
        <SheetFooter className="shrink-0 flex-row items-center justify-between border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="ghost" onClick={() => setDraft(empty)}>
            {t("filter.reset")}
          </Button>
          <SheetClose asChild>
            <Button type="button" onClick={() => apply(draft)}>
              {t("filter.apply")}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function ActiveMeetingFilters({
  value,
  collections,
  participants,
  apply,
}: {
  value: Filters;
  collections: Option[];
  participants: Option[];
  apply: (selection: Selection) => void;
}) {
  const { t } = useLocale();
  const chips = collections
    .filter((item) => value.folder.split(",").includes(item.id))
    .map((item) => ({
      key: "folder-" + item.id,
      name: item.name,
      next: { ...value, folder: toggleFolder(value.folder, item.id, false) },
    }));
  const person = participants.find((item) => item.id === value.person);
  if (person)
    chips.push({
      key: "person",
      name: person.name,
      next: { ...value, person: "" },
    });
  if (value.status)
    chips.push({
      key: "status",
      name: statuses.includes(value.status as MeetingStatus)
        ? t(meetingStatusKeys[value.status as MeetingStatus])
        : value.status,
      next: { ...value, status: "" },
    });
  return (
    <ActiveFilterChips
      chips={chips.map((chip) => ({ ...chip, remove: () => apply(chip.next) }))}
      clear={() => apply(empty)}
    />
  );
}

export function ActiveFilterChips({
  chips,
  clear,
}: {
  chips: { key: string; name: string; remove: () => void }[];
  clear: () => void;
}) {
  const { t } = useLocale();
  if (!chips.length) return null;
  return (
    <div
      role="group"
      aria-label={t("filter.active")}
      className="flex min-w-0 basis-full flex-wrap items-center gap-1.5 @xl/filters:hidden"
    >
      {chips.map((chip) => (
        <Badge
          key={chip.key}
          asChild
          variant="secondary"
          className="max-w-full bg-muted text-foreground"
        >
          <button
            type="button"
            aria-label={t("filter.remove", { name: chip.name })}
            onClick={chip.remove}
          >
            <span className="truncate">{chip.name}</span>
            <X aria-hidden />
          </button>
        </Badge>
      ))}
      <Button type="button" variant="ghost" size="xs" onClick={clear}>
        {t("filter.clearAll")}
      </Button>
    </div>
  );
}
