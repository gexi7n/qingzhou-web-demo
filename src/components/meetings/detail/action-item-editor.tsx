"use client";

import { useLocale } from "@/providers/locale";
import { useRef, useState } from "react";
import { CalendarDays, ChevronDown, UserRound } from "lucide-react";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SoftTextarea } from "@/components/ui/soft-textarea";
import { actionDateLabel, dateKey } from "@/lib/dates";
import type { ActionItem } from "@/types/meeting-detail";
import type { ActionItemAssignee } from "./action-item-row";

export type ActionItemFields = {
  title: string;
  description: string;
  assigneeId: string | null;
  dueDate: string;
};

export type ActionItemDraft = {
  id: string | null;
  initial: ActionItemFields;
  fields: ActionItemFields;
};

export function startActionItemDraft(item?: ActionItem): ActionItemDraft {
  const fields: ActionItemFields = {
    title: item?.title ?? "",
    description: item?.description ?? "",
    assigneeId: item?.assigneeId ?? null,
    dueDate: item?.dueDate ?? "",
  };
  return { id: item?.id ?? null, initial: fields, fields };
}

function fieldChanges(initial: ActionItemFields, fields: ActionItemFields) {
  return {
    ...(fields.title !== initial.title && { title: fields.title }),
    ...(fields.description !== initial.description && { description: fields.description }),
    ...(fields.assigneeId !== initial.assigneeId && { assigneeId: fields.assigneeId }),
    ...(fields.dueDate !== initial.dueDate && { dueDate: fields.dueDate }),
  };
}

export function actionItemDraftIsDirty(draft: ActionItemDraft | null) {
  return !!draft && Object.keys(fieldChanges(draft.initial, draft.fields)).length > 0;
}

export function AssigneeSelector({
  value,
  people,
  participantIds,
  onChange,
}: {
  value: string | null;
  people: ActionItemAssignee[];
  participantIds: string[];
  onChange: (value: string | null) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const person = people.find((p) => p.id === value);
  const participantSet = new Set(participantIds);
  const matching = people.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = [
    { label: t("detail.meetingParticipants"), people: matching.filter((p) => participantSet.has(p.id)) },
    { label: t("detail.otherPeople"), people: matching.filter((p) => !participantSet.has(p.id)) },
  ];

  function select(id: string | null) {
    onChange(id);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={(next) => {
      setOpen(next);
      if (next) setQuery("");
    }}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="compact" className="min-w-0 max-w-full justify-start bg-background shadow-none dark:bg-background" aria-label={t("detail.assignee", { name: person?.name ?? (value ? t("detail.unknownPerson") : t("detail.unassigned")) })}>
          {person ? <ParticipantAvatar {...person} size="task" /> : <UserRound />}
          <span className="min-w-0 flex-1 truncate text-left">{person?.name ?? (value ? t("detail.unknownPerson") : t("detail.unassigned"))}</span>
          <ChevronDown className="size-3 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={t("detail.selectAssignee")} className="w-[min(18rem,calc(100vw-24px))] space-y-2 p-2">
        <Input aria-label={t("detail.searchPeople")} placeholder={t("detail.searchPeopleLabel")} value={query} onChange={(event) => setQuery(event.target.value)} className="h-8" />
        <Button type="button" variant="ghost" size="compact" aria-pressed={value === null} onClick={() => select(null)} className="w-full justify-start">
          <UserRound /> {t("detail.unassigned")}
        </Button>
        <div className="max-h-52 space-y-2 overflow-y-auto">
          {groups.map((group) => group.people.length > 0 && (
            <div key={group.label} role="group" aria-label={group.label}>
              <p className="px-2 py-1 text-xs text-muted-foreground">{group.label}</p>
              {group.people.map((p) => (
                <Button key={p.id} type="button" variant={p.id === value ? "secondary" : "ghost"} size="compact" aria-pressed={p.id === value} onClick={() => select(p.id)} className="w-full justify-start">
                  <ParticipantAvatar {...p} size="task" />
                  <span className="truncate">{p.name}</span>
                </Button>
              ))}
            </div>
          ))}
          {!matching.length && <p className="p-2 text-sm text-muted-foreground">{t("people.noMatch")}</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function DueDatePicker({ value, today, onChange }: { value: string; today: string; onChange: (value: string) => void }) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const date = value ? new Date(value + "T12:00:00") : null;
  const display = date && !Number.isNaN(date.getTime())
    ? value === today ? t("date.today") : actionDateLabel(date, value, today, locale)
    : t("detail.noDueDate");

  function select(value: string) {
    onChange(value);
    setOpen(false);
  }

  function selectRelative(when: "today" | "tomorrow" | "next-week") {
    const local = new Date();
    const offset = when === "today" ? 0 : when === "tomorrow" ? 1 : (8 - local.getDay()) % 7 || 7;
    local.setDate(local.getDate() + offset);
    select(dateKey(local));
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="compact" className="min-w-0 max-w-full justify-start bg-background shadow-none dark:bg-background" aria-label={t("detail.dueDate", { date: display })}>
          <CalendarDays />
          <span className="min-w-0 flex-1 truncate text-left">{display}</span>
          <ChevronDown className="size-3 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={t("detail.selectDueDate")} className="w-[min(18rem,calc(100vw-24px))] space-y-2 p-2">
        <Input type="date" aria-label={t("detail.chooseDate")} value={value} onChange={(event) => select(event.target.value)} className="h-8" />
        <div className="flex flex-wrap gap-1">
          <Button type="button" variant="ghost" size="compact" onClick={() => selectRelative("today")}>{t("date.today")}</Button>
          <Button type="button" variant="ghost" size="compact" onClick={() => selectRelative("tomorrow")}>{t("detail.tomorrow")}</Button>
          <Button type="button" variant="ghost" size="compact" onClick={() => selectRelative("next-week")}>{t("detail.nextWeek")}</Button>
          <Button type="button" variant="ghost" size="compact" onClick={() => select("")}>{t("action.clearDueDate")}</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ActionItemEditor({
  draft,
  people,
  participantIds,
  today,
  onChange,
  onCancel,
  onSave,
}: {
  draft: ActionItemDraft;
  people: ActionItemAssignee[];
  participantIds: string[];
  today: string;
  onChange: (fields: ActionItemFields) => void;
  onCancel: () => void;
  onSave: (fields: ActionItemFields, changes: Partial<ActionItemFields>) => void;
}) {
  const { t } = useLocale();
  const saving = useRef(false);
  const { fields } = draft;
  const normalized = {
    ...fields,
    title: fields.title === draft.initial.title ? fields.title : fields.title.trim(),
    description: fields.description === draft.initial.description ? fields.description : fields.description.trim(),
  };
  const changes = fieldChanges(draft.initial, normalized);
  const disabled = !normalized.title.trim() || (!!draft.id && !Object.keys(changes).length);

  function update(patch: Partial<ActionItemFields>) {
    onChange({ ...fields, ...patch });
  }

  return (
    <form
      aria-label={draft.id ? t("detail.editActionItem") : t("detail.newActionItem")}
      className="min-w-0 space-y-3 rounded-lg bg-muted p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || saving.current) return;
        saving.current = true;
        onSave(normalized, changes);
      }}
    >
      <div className="min-w-0 rounded-md border bg-background focus-within:border-ring">
        <Input
          aria-label={t("detail.title")}
          placeholder={t("detail.actionItemTitle")}
          autoFocus
          required
          value={fields.title}
          onChange={(event) => update({ title: event.target.value })}
          className="border-0 bg-transparent text-sm font-medium shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        <SoftTextarea
          aria-label={t("detail.description")}
          placeholder={t("detail.addADescription")}
          value={fields.description}
          onChange={(event) => update({ description: event.target.value })}
          className="bg-transparent font-normal hover:bg-transparent focus:border-transparent focus:bg-transparent"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <AssigneeSelector value={fields.assigneeId} people={people} participantIds={participantIds} onChange={(assigneeId) => update({ assigneeId })} />
          <DueDatePicker value={fields.dueDate} today={today} onChange={(dueDate) => update({ dueDate })} />
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="compact" onClick={onCancel}>{t("common.cancel")}</Button>
          <Button type="submit" size="compact" disabled={disabled}>{draft.id ? t("list.save") : t("detail.addActionItem")}</Button>
        </div>
      </div>
    </form>
  );
}
