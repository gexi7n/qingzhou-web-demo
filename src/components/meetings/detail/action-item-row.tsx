"use client";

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
  const date = new Date(value + "T12:00:00");
  if (!value || Number.isNaN(date.getTime()) || dateKey(date) !== value) {
    return <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden className="size-3" />No due date</span>;
  }

  const isToday = value === today;
  const overdue = !completed && !!today && value < today;
  const label = actionDateLabel(date, value, today);
  const full = date.toLocaleDateString("en-US", { dateStyle: "full" });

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
          <span aria-hidden="true">{isToday ? "Today" : overdue ? `${label} · Overdue` : label}</span>
          <span className="sr-only">{isToday ? "Due today, " : overdue ? "Overdue, due " : "Due "}{full}</span>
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
  onToggle,
  onEdit,
  onDelete,
}: {
  item: Pick<ActionItem, "id" | "title" | "completed" | "dueDate">;
  assignee?: { name: string; tone?: number; avatar?: string | null };
  today: string;
  citations?: ReactNode;
  onToggle?: (completed: boolean) => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const menuActionSelected = useRef(false);
  return (
    <article
      id={"action-" + item.id}
      tabIndex={-1}
      className="flex items-start gap-3 rounded-lg px-2 py-3 hover:bg-muted"
    >
      {onToggle ? <Checkbox.Root
        checked={item.completed}
        aria-label={"Complete " + item.title}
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
        <span role="img" aria-label={item.completed ? "Completed" : "Incomplete"}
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
            <span className="min-w-0 break-words">{assignee?.name ?? "Unassigned"}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-3 w-px bg-border" />
            <DueDate value={item.dueDate} today={today} completed={item.completed} />
          </span>
          {citations}
        </div>
      </div>
      {onEdit && onDelete && <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconActionButton label={"More actions for " + item.title} tooltip="More actions" className="text-muted-foreground">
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
          }}><Pencil /> Edit action item</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => {
            menuActionSelected.current = true;
            onDelete();
          }}><Trash2 /> Delete action item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>}
    </article>
  );
}
