"use client";
import { useLocale } from "@/providers/locale";
import { type ReactNode, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Progress } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { dateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ActionItemRow, type ActionItemAssignee } from "./action-item-row";
import type { ActionItemsView, ActionSourceOrigin } from "./citation-return";
import { SourceCitation, type CitationSource } from "./source-citation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ActionItemEditor, startActionItemDraft, type ActionItemDraft, type ActionItemFields } from "./action-item-editor";
import type { ActionItem } from "@/types/meeting-detail";

const filters = [
  { value: "all", label: "detail.all" },
  { value: "open", label: "detail.open" },
  { value: "completed", label: "status.completed" },
] as const;

function subscribeToLocalDate(notify: () => void) {
  const interval = window.setInterval(notify, 60_000);
  window.addEventListener("focus", notify);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", notify);
  };
}

export function useLocalActionDate() {
  return useSyncExternalStore(subscribeToLocalDate, () => dateKey(new Date()), () => "");
}

export function ActionItems({
  items,
  people,
  meetingId,
  participantIds,
  editor,
  setEditor,
  guard,
  onCreate,
  onEdit,
  onDelete,
  sourceFor,
  initialView,
  targetItemId,
  onChange,
  onSource,
}: {
  items: ActionItem[];
  people: ActionItemAssignee[];
  meetingId: string;
  participantIds: string[];
  editor: ActionItemDraft | null;
  setEditor: (draft: ActionItemDraft | null) => void;
  guard: (proceed: () => void) => void;
  onCreate: (item: ActionItem) => void;
  onEdit: (id: string, changes: Partial<ActionItemFields>) => void;
  onDelete: (id: string) => void;
  sourceFor: (segmentId: string) => CitationSource | undefined;
  initialView?: ActionItemsView;
  targetItemId?: string | null;
  onChange: (item: ActionItem) => void;
  onSource: (segmentId: string, origin: ActionSourceOrigin) => void;
}) {
  const { t } = useLocale();
  const [filter, setFilter] = useState<ActionItemsView["filter"]>(initialView?.filter ?? "all");
  const [disclosure, setDisclosure] = useState<{ target: typeof targetItemId; open: boolean } | undefined>(
    () => initialView && { target: targetItemId, open: initialView.expanded },
  );
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const toDelete = items.find((item) => item.id === deleteId);
  const today = useLocalActionDate();
  const section = useRef<HTMLElement>(null);
  const restoreToggle = useRef<string | null>(null);
  const restoreEditor = useRef<{ id: string; focus: "menu" | "row" } | null>(null);
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const openItems = items.filter((item) => !item.completed);
  const completed = items.filter((item) => item.completed);
  const counts = { all: items.length, open: openItems.length, completed: completed.length };
  // Deep links from Insights still need a mounted target inside the collapsed group.
  const expanded = disclosure && disclosure.target === targetItemId
    ? disclosure.open
    : completed.some((item) => item.id === targetItemId);
  const visibleItems = filter === "completed" ? completed : openItems;

  useLayoutEffect(() => {
    const id = restoreToggle.current;
    restoreToggle.current = null;
    if (!id || document.activeElement !== document.body) return;
    const row = document.getElementById("action-" + id);
    const target = row?.querySelector<HTMLElement>('[role="checkbox"]') ??
      section.current?.querySelector<HTMLElement>('button[data-completed-group]') ??
      section.current?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    target?.focus({ preventScroll: true });
  }, [items]);

  useLayoutEffect(() => {
    if (editor || !restoreEditor.current) return;
    const { id, focus } = restoreEditor.current;
    restoreEditor.current = null;
    const row = document.getElementById("action-" + id);
    const target = (focus === "menu" ? row?.querySelector<HTMLElement>('[aria-haspopup="menu"]') : row) ??
      section.current?.querySelector<HTMLElement>('[data-add-task]');
    target?.focus({ preventScroll: true });
    if (focus === "row") row?.scrollIntoView({ block: "nearest" });
  }, [editor, items]);

  function saveEditor(fields: ActionItemFields, changes: Partial<ActionItemFields>) {
    if (!editor) return;
    if (editor.id) {
      onEdit(editor.id, changes);
    } else {
      const id = crypto.randomUUID();
      onCreate({ ...fields, id, meetingId, completed: false, sourceSegmentIds: [] });
      setFilter("all");
      restoreEditor.current = { id, focus: "row" };
    }
    setEditor(null);
  }

  const editorView = editor && (
    <ActionItemEditor
      key={editor.id ?? "create"}
      draft={editor}
      today={today}
      people={people}
      participantIds={participantIds}
      onChange={(fields) => setEditor({ ...editor, fields })}
      onCancel={() => guard(() => {})}
      onSave={saveEditor}
    />
  );

  function openEditor(item?: ActionItem) {
    guard(() => {
      restoreEditor.current = { id: item?.id ?? "", focus: "menu" };
      setEditor(startActionItemDraft(item));
    });
  }

  function renderItem(item: ActionItem) {
    if (editor?.id === item.id) return <div key={item.id}>{editorView}</div>;
    return (
      <ActionItemRow
        key={item.id}
        item={item}
        assignee={item.assigneeId ? peopleById.get(item.assigneeId) : undefined}
        today={today}
        citations={Array.from(new Set(item.sourceSegmentIds), (id) => {
          const source = sourceFor(id);
          if (!source) return null;
          return (
            <SourceCitation
              key={id}
              source={source}
              label={t("detail.sourceFor", { title: item.title })}
              onNavigate={() => onSource(id, {
                type: "action-items",
                itemId: item.id,
                referenceId: id,
                view: { filter, expanded },
              })}
            />
          );
        })}
        onToggle={(checked) => {
          restoreToggle.current = item.id;
          onChange({ ...item, completed: checked });
        }}
        onEdit={() => openEditor(item)}
        onDelete={() => guard(() => setDeleteId(item.id))}
      />
    );
  }

  const emptyMessage = !items.length ? t("detail.noActionItemsYet")
    : filter === "completed" ? t("detail.noCompletedActionItemsYet")
    : t("detail.allActionItemsCompleted");

  return (
    <section ref={section} aria-label={t("detail.meetingActionItems")} className="min-w-0 space-y-4">
      <ActionStatusHeader filter={filter} counts={counts} onFilter={v=>guard(()=>setFilter(v))}>
        <Button type="button" data-add-task size="compact" className="ml-auto" onClick={() => openEditor()} disabled={!!editor}>
          <Plus /> {t("detail.addActionItem")}
        </Button>
      </ActionStatusHeader>
      {editor?.id === null && editorView}
      <ActionGroups visibleCount={visibleItems.length} emptyMessage={emptyMessage} showCompleted={filter==="all"} completedCount={completed.length} expanded={!!expanded} toggle={()=>guard(()=>setDisclosure({target:targetItemId,open:!expanded}))} completedRows={expanded && completed.map(renderItem)}>
        {visibleItems.map(renderItem)}
      </ActionGroups>
      {toDelete && (
        <AlertDialog open onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent onCloseAutoFocus={(event) => {
            event.preventDefault();
            const row = document.getElementById("action-" + toDelete.id);
            (row?.querySelector<HTMLElement>('[aria-haspopup="menu"]') ??
              section.current?.querySelector<HTMLElement>("[data-add-task]"))
              ?.focus({ preventScroll: true });
          }}>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("detail.deleteActionItemLabel")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("detail.thisActionItemWillBePermanentlyDeleted")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <p className="break-words text-sm font-medium">{toDelete.title}</p>
            <AlertDialogFooter>
              <AlertDialogCancel size="compact">{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                size="compact"
                variant="destructive"
                onClick={() => {
                  onDelete(toDelete.id);
                  setDeleteId(null);
                }}
              >
                {t("detail.deleteActionItem")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}

export function ActionStatusHeader({
  filter,
  counts,
  onFilter,
  children,
}: {
  filter: ActionItemsView["filter"];
  counts: { all: number; open: number; completed: number };
  onFilter: (v: ActionItemsView["filter"]) => void;
  children?: ReactNode;
}) {
  const { t } = useLocale();
  const percent = counts.all
    ? Math.round((counts.completed / counts.all) * 100)
    : 0;
  const statusLabel = t("detail.completedCount", {
    done: counts.completed,
    total: counts.all,
  });
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="w-[180px] max-w-full space-y-1.5 text-xs text-muted-foreground">
        <div className="flex justify-between gap-2">
          <span>{statusLabel}</span>
          <span className="tabular-nums">{percent}%</span>
        </div>
        <Progress.Root
          value={percent}
          aria-label={t("detail.actionItemCompletion")}
          getValueLabel={() => statusLabel}
          className="h-1 overflow-hidden rounded-full bg-border"
        >
          <Progress.Indicator
            className="h-full rounded-full bg-primary"
            style={{ width: `${percent}%` }}
          />
        </Progress.Root>
      </div>
      <div
        role="group"
        aria-label={t("detail.filterActionItems")}
        className="flex flex-wrap gap-1"
      >
        {filters.map(({ value, label }) => (
          <Button
            key={value}
            type="button"
            variant={filter === value ? "secondary" : "ghost"}
            size="compact"
            aria-pressed={filter === value}
            onClick={() => {
              if (value !== filter) onFilter(value);
            }}
            className={cn(
              "gap-1.5",
              filter === value
                ? "bg-muted text-foreground"
                : "text-muted-foreground",
            )}
          >
            {t(label)}{" "}
            <span className="tabular-nums text-muted-foreground">
              {counts[value]}
            </span>
          </Button>
        ))}
      </div>
      {children}
    </div>
  );
}

export function ActionGroups({
  visibleCount,
  emptyMessage,
  showCompleted,
  completedCount,
  expanded,
  toggle,
  children,
  completedRows,
}: {
  visibleCount: number;
  emptyMessage: string;
  showCompleted: boolean;
  completedCount: number;
  expanded: boolean;
  toggle: () => void;
  children: ReactNode;
  completedRows: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <>
      {visibleCount ? (
        <div className="space-y-2">{children}</div>
      ) : (
        <Empty className="py-5 md:py-6">
          <EmptyHeader>
            <EmptyDescription>{emptyMessage}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {showCompleted && completedCount > 0 && (
        <div className="space-y-2">
          <Button
            type="button"
            variant="ghost"
            size="compact"
            data-completed-group
            aria-expanded={expanded}
            onClick={toggle}
            className="px-2 text-muted-foreground has-[>svg]:px-2"
          >
            <ChevronDown
              aria-hidden
              className={cn("size-4", !expanded && "-rotate-90")}
            />
            {t("status.completed")}{" "}
            <span className="tabular-nums">{completedCount}</span>
          </Button>
          {expanded && <div className="space-y-2">{completedRows}</div>}
        </div>
      )}
    </>
  );
}
