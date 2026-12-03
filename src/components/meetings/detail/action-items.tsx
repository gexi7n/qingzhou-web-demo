"use client";
import { useState } from "react";
import { Link2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { selectClass } from "./transcript";
import type { ActionItem } from "@/types/meeting-detail";
import type { Person } from "@/types";

export function ActionItems({
  items,
  people,
  onChange,
  onSource,
}: {
  items: ActionItem[];
  people: Person[];
  onChange: (item: ActionItem) => void;
  onSource: (segmentId: string) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState<ActionItem | null>(null);
  const names = new Map(people.map((person) => [person.id, person.name]));
  const available = items.filter(
    (item) => filter === "all" || item.completed === (filter === "completed"),
  );
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Action Items</h2>
          <p className="text-xs text-muted-foreground">
            {items.filter((item) => item.completed).length} of {items.length}{" "}
            complete
          </p>
        </div>
        <select
          aria-label="Filter action items"
          className={selectClass}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All items</option>
          <option value="open">Open</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      <div className="divide-y rounded-lg border">
        {available.map((item) => (
          <article
            id={"action-" + item.id}
            tabIndex={-1}
            key={item.id}
            className="flex items-start gap-3 p-4"
          >
            <input
              type="checkbox"
              className="mt-1 size-4 shrink-0 accent-primary"
              checked={item.completed}
              aria-label={"Complete " + item.title}
              onChange={(event) =>
                onChange({ ...item, completed: event.target.checked })
              }
            />
            <div className="min-w-0 flex-1">
              <h3
                className={
                  "text-sm font-medium break-words " +
                  (item.completed ? "text-muted-foreground line-through" : "")
                }
              >
                {item.title}
              </h3>
              <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                {names.get(item.assigneeId ?? "") ?? "Unassigned"}
                {item.dueDate && (
                  <time dateTime={item.dueDate}>
                    · Due{" "}
                    {new Date(item.dueDate + "T12:00:00").toLocaleDateString(
                      "en-US",
                      { dateStyle: "medium" },
                    )}
                  </time>
                )}
              </p>
              {item.sourceSegmentIds[0] && (
                <Button
                  variant="link"
                  size="xs"
                  className="mt-1 px-0! text-foreground"
                  onClick={() => onSource(item.sourceSegmentIds[0])}
                >
                  <Link2 />
                  View source
                </Button>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={"Edit " + item.title}
              onClick={() => setDraft(item)}
            >
              <Pencil />
            </Button>
          </article>
        ))}
        {!available.length && (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {items.length
              ? "No items match this filter."
              : "No action items for this meeting yet."}
          </p>
        )}
      </div>
      {draft && (
        <Dialog open onOpenChange={(open) => !open && setDraft(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit action item</DialogTitle>
              <DialogDescription>
                Update the title, assignee or due date.
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!draft.title.trim()) return;
                onChange({ ...draft, title: draft.title.trim() });
                setDraft(null);
              }}
            >
              <label className="block space-y-1 text-sm">
                Title
                <Input
                  required
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </label>
              <label className="block space-y-1 text-sm">
                Assignee
                <select
                  className={selectClass + " block w-full"}
                  value={draft.assigneeId ?? ""}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      assigneeId: event.target.value || null,
                    })
                  }
                >
                  <option value="">Unassigned</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-sm">
                Due date
                <Input
                  type="date"
                  value={draft.dueDate}
                  onChange={(event) =>
                    setDraft({ ...draft, dueDate: event.target.value })
                  }
                />
              </label>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDraft(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={!draft.title.trim()}>
                  Save action item
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
