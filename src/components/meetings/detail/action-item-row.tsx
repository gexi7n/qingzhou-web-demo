"use client";

import { useLocale } from "@/providers/locale";
import { CalendarDays, Check, Ellipsis, Pencil, Trash2, UserRound } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Checkbox } from "radix-ui";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";
import { IconActionButton } from "@/components/shared/icon-action-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { actionDateLabel, dateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Person } from "@/types";
import type { ActionItem } from "@/types/meeting-detail";

export type ActionItemAssignee = Pick<Person, "id" | "name" | "tone"> &
  Partial<Pick<Person, "avatar">>;

function DueDate({
  value,
  today,
  completed,
}: {
  value: string;
  today: string;
  completed: boolean;
}) {
  const { t, locale } = useLocale();
  const date = new Date(value + "T12:00:00");
  if (!value || Number.isNaN(date.getTime()) || dateKey(date) !== value) {
    return <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden className="size-3" />{t("detail.noDueDate")}</span>;
  }

  const isToday = value === today;
  const overdue = !completed && !!today && value < today;
  const label = actionDateLabel(date, value, today, locale);
  const full = date.toLocaleDateString(locale, { dateStyle: "full" });

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <time
          dateTime={value}
          className={cn(
            "inline-flex items-center gap-1.5",
            isToday && "text-warning",
            overdue && "text-destructive",
          )}
        >
          <CalendarDays aria-hidden className="size-3 shrink-0" />
          <span aria-hidden="true">{isToday ? t("date.today") : overdue ? `${label} · ${t("detail.overdueLabel")}` : label}</span>
          <span className="sr-only">{isToday ? (t("detail.dueToday") + " ") : overdue ? (t("detail.overdueDue") + " ") : (t("detail.due") + " ")}{full}</span>
        </time>
      </TooltipTrigger>
      <TooltipContent>{full}</TooltipContent>
    </Tooltip>
  );
}

export function ActionItemRow({
  item,
  assignee,
  today,
  citations,
  sourceMeeting,
  rowId,
  onToggle,
  onEdit,
  onDelete,
}: {
  item: Pick<ActionItem, "id" | "title" | "completed" | "dueDate">;
  assignee?: { name: string; tone?: number; avatar?: string | null };
  today: string;
  citations?: ReactNode;
  sourceMeeting?: ReactNode;
  rowId?: string;
  onToggle?: (completed: boolean) => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { t } = useLocale();
  const menuActionSelected = useRef(false);
  return (
    <article
      id={rowId ?? "action-" + item.id}
      tabIndex={-1}
      className="flex items-start gap-3 rounded-lg px-2 py-3 hover:bg-muted"
    >
      {onToggle ? <Checkbox.Root
        checked={item.completed}
        aria-label={t("detail.complete", { title: item.title })}
        onCheckedChange={(checked) => onToggle(checked === true)}
        className="group flex size-6 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-full border-[1.5px] border-muted-foreground/70 group-hover:border-primary group-hover:bg-primary/10 group-data-[state=checked]:border-primary group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground"
        >
          <Checkbox.Indicator>
            <Check className="size-3.5" strokeWidth={2.25} />
          </Checkbox.Indicator>
        </span>
      </Checkbox.Root> : (
        <span role="img" aria-label={item.completed ? t("status.completed") : t("detail.incomplete")}
          className="flex size-6 shrink-0 items-center justify-center">
          <span aria-hidden className={cn("flex size-5 items-center justify-center rounded-full border-[1.5px] border-muted-foreground/70",
            item.completed && "border-primary bg-primary text-primary-foreground")}>
            {item.completed && <Check className="size-3.5" strokeWidth={2.25} />}
          </span>
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h3 className={cn("text-sm font-medium break-words", item.completed && "text-muted-foreground line-through")}>
          {item.title}
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            {assignee ? (
              <ParticipantAvatar {...assignee} size="task" />
            ) : (
              <UserRound aria-hidden className="size-3 shrink-0" />
            )}
            <span className="min-w-0 break-words">{assignee?.name ?? t("detail.unassigned")}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-3 w-px bg-border" />
            <DueDate value={item.dueDate} today={today} completed={item.completed} />
          </span>
          {citations}
          {sourceMeeting}
        </div>
      </div>
      {onEdit && onDelete && <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconActionButton label={t("detail.moreActionsFor", { title: item.title })} tooltip={t("list.more")} className="text-muted-foreground">
            <Ellipsis />
          </IconActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            if (menuActionSelected.current) event.preventDefault();
            menuActionSelected.current = false;
          }}
        >
          <DropdownMenuItem onSelect={() => {
            menuActionSelected.current = true;
            onEdit();
          }}><Pencil /> {t("detail.editActionItem")}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => {
            menuActionSelected.current = true;
            onDelete();
          }}><Trash2 /> {t("detail.deleteActionItem")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>}
    </article>
  );
}
