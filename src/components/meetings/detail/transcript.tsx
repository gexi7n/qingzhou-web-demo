"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, Pencil, Search, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SoftTextarea } from "@/components/ui/soft-textarea";
import { IconActionButton } from "@/components/shared/icon-action-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CompactAudioPlayer,
  useSimulatedPlayback,
} from "./compact-audio-player";
import { BackToSummaryButton } from "./citation-return";
import { TranscriptSegmentRow } from "./transcript-segment";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatPlayback, segmentAt } from "@/lib/meeting-detail";
import type { TranscriptSegment } from "@/types/meeting-detail";

export const selectClass =
  "h-8 min-w-0 rounded-md border border-input bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-ring";
export const textAreaClass =
  "w-full min-w-0 rounded-md border border-input bg-background p-3 text-sm leading-6 focus-visible:ring-2 focus-visible:ring-ring";

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const match = new RegExp(
    "(" + query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")",
    "gi",
  );
  return text.split(match).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="rounded bg-primary/25 text-foreground">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export type TranscriptDraft = Record<string, string>;
export type TranscriptFilters = { query: string; speaker: string };

export function countTranscriptEdits(
  segments: TranscriptSegment[],
  draft: TranscriptDraft | null,
) {
  return draft
    ? segments.filter((line) =>
        Object.hasOwn(draft, line.id) && draft[line.id] !== line.text,
      ).length
    : 0;
}

export function TranscriptDiscardDialog({
  open,
  cancel,
  discard,
}: {
  open: boolean;
  cancel: () => void;
  discard: () => void;
}) {
  const returnFocus = useRef<HTMLElement | null>(null);
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && cancel()}>
      <AlertDialogContent
        onOpenAutoFocus={() => {
          const active = document.activeElement;
          returnFocus.current = active instanceof HTMLElement ? active : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus.current?.isConnected) {
            returnFocus.current.focus({ preventScroll: true });
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
          <AlertDialogDescription>
            Your changes to the transcript will not be saved.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="compact">Keep editing</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="compact"
            onClick={discard}
          >
            Discard changes
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function Transcript({
  segments,
  speakerName,
  speakerAppearance,
  onBackToSummary,
  duration,
  position,
  positioned,
  seek,
  source,
  draft,
  setDraft,
  filters,
  setFilters,
  cancel,
  save,
}: {
  segments: TranscriptSegment[];
  speakerName: (id: string) => string;
  speakerAppearance: (
    id: string,
  ) => { tone?: number; avatar?: string | null } | undefined;
  onBackToSummary?: () => void;
  duration: number;
  position: number;
  positioned: boolean;
  seek: (seconds: number) => void;
  source?: string;
  draft: TranscriptDraft | null;
  setDraft: (draft: TranscriptDraft | null) => void;
  filters: TranscriptFilters;
  setFilters: (filters: TranscriptFilters) => void;
  cancel: () => void;
  save: (draft: TranscriptDraft, regenerate: boolean) => boolean;
}) {
  const { query, speaker } = filters;
  const [confirm, setConfirm] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const submitting = useRef(false);
  const readingAnchor = useRef<{ id: string; top: number } | null>(null);
  const restoreEditFocus = useRef(false);
  const editing = draft !== null;
  const term = query.trim();
  const display = editing
    ? segments
    : segments.filter(
        (line) =>
          (!speaker || speaker === line.speakerId) &&
          line.text.toLowerCase().includes(term.toLowerCase()),
      );
  const controller = useSimulatedPlayback(duration, position, seek);
  const active =
    positioned || controller.playback ? segmentAt(segments, position) : undefined;
  const modified = countTranscriptEdits(segments, draft);
  const hasBlank = !!draft && segments.some(
    (line) => !(draft[line.id] ?? line.text).trim(),
  );
  const speakerIds = [...new Set(segments.map((line) => line.speakerId))];

  useLayoutEffect(() => {
    if (!editing) {
      if (restoreEditFocus.current) {
        editButton.current?.focus({ preventScroll: true });
        restoreEditFocus.current = false;
      }
      return;
    }
    const anchor = readingAnchor.current;
    const row = anchor && document.getElementById(anchor.id);
    const scroller = list.current?.closest("[data-meeting-scroll]");
    if (anchor && row && scroller) {
      scroller.scrollTop += row.getBoundingClientRect().top - anchor.top;
    }
    (row?.querySelector("textarea") ?? list.current?.querySelector("textarea"))
      ?.focus({ preventScroll: true });
    readingAnchor.current = null;
  }, [editing]);

  function startEditing() {
    restoreEditFocus.current = true;
    const scroller = list.current?.closest("[data-meeting-scroll]");
    if (scroller && list.current) {
      const bounds = scroller.getBoundingClientRect();
      const row = Array.from(list.current.children).find((element) => {
        const rect = element.getBoundingClientRect();
        return rect.bottom > bounds.top && rect.top < bounds.bottom;
      });
      if (row?.id) {
        readingAnchor.current = { id: row.id, top: row.getBoundingClientRect().top };
      }
    }
    setDraft({});
  }

  function commit(regenerate: boolean) {
    if (!draft || !modified || hasBlank || submitting.current) return;
    submitting.current = true;
    try {
      if (save(draft, regenerate)) setDraft(null);
      setConfirm(false);
    } finally {
      submitting.current = false;
    }
  }
  if (!segments.length)
    return (
      <p className="rounded-lg border p-5 text-sm text-muted-foreground">
        No transcript is available for this meeting.
      </p>
    );

  return (
    <div>
      <CompactAudioPlayer
        duration={duration}
        position={position}
        seek={seek}
        controller={controller}
      />
      <div
        role="group"
        aria-label="Transcript toolbar"
        className={cn(
          "mt-4 flex flex-wrap items-center justify-between gap-2",
          (editing || onBackToSummary) && "sticky top-0 z-20 bg-background py-1",
        )}
      >
        {!editing ? (
          <>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {onBackToSummary && (
                <BackToSummaryButton onClick={onBackToSummary} />
              )}
              <label className="relative min-w-0 w-[220px] max-w-full">
                <Search className="pointer-events-none absolute left-3 top-2 size-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search transcript…"
                  aria-label="Search transcript"
                  value={query}
                  onChange={(event) =>
                    setFilters({ query: event.target.value, speaker })
                  }
                  className="h-8 pl-9 text-[13px] shadow-none md:text-[13px]"
                />
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="compact"
                    aria-label={
                      speaker
                        ? "Filter by speaker: " + speakerName(speaker)
                        : "Filter by speaker"
                    }
                    className="min-w-0 max-w-full"
                  >
                    <UsersRound />
                    <span className="truncate">
                      {speaker ? speakerName(speaker) : "All speakers"}
                    </span>
                    <ChevronDown className="size-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="max-h-64 overflow-y-auto"
                >
                  <DropdownMenuRadioGroup
                    value={speaker}
                      onValueChange={(value) =>
                        setFilters({ query, speaker: value })
                      }
                  >
                    <DropdownMenuRadioItem value="">
                      All speakers
                    </DropdownMenuRadioItem>
                    {speakerIds.map((id) => (
                      <DropdownMenuRadioItem key={id} value={id}>
                        {speakerName(id)}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              {(query || speaker) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  onClick={() => setFilters({ query: "", speaker: "" })}
                >
                  Clear filters
                </Button>
              )}
            </div>
            <IconActionButton
              ref={editButton}
              label="Edit transcript"
              onClick={startEditing}
            >
              <Pencil />
            </IconActionButton>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
              {onBackToSummary && <BackToSummaryButton onClick={onBackToSummary} />}
              <Pencil className="size-4 text-muted-foreground" aria-hidden />
              Editing transcript
              <span role="status" className="text-xs font-normal text-muted-foreground">
                {modified > 0 && (modified === 1 ? "1 segment modified" : `${modified} segments modified`)}
              </span>
              {hasBlank && (
                <span className="text-xs text-destructive">Each segment needs text.</span>
              )}
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button size="compact" variant="ghost" onClick={cancel}>
                Cancel
              </Button>
              <Button
                ref={saveButton}
                size="compact"
                disabled={!modified || hasBlank}
                onClick={() => setConfirm(true)}
              >
                Save changes
              </Button>
            </div>
          </>
        )}
      </div>
      <div ref={list} className="mt-6 space-y-2">
        {display.map((line, index) => {
          const isPlaying = active === line.id && controller.playback;
          return (
            <TranscriptSegmentRow
              key={line.id}
              id={"transcript-" + line.id}
              source={source === line.id}
              speaker={{
                ...speakerAppearance(line.speakerId),
                name: speakerName(line.speakerId),
              }}
              timestamp={formatPlayback(line.startSeconds)}
              state={
                isPlaying
                  ? "playing"
                  : active === line.id
                    ? "positioned"
                    : "idle"
              }
              onSeek={() => seek(line.startSeconds)}
              onPlayback={() =>
                isPlaying
                  ? controller.pause()
                  : controller.play(line.startSeconds)
              }
            >
              {draft ? (
                <SoftTextarea
                  aria-label={"Transcript segment " + (index + 1)}
                  aria-invalid={!(draft[line.id] ?? line.text).trim()}
                  value={draft[line.id] ?? line.text}
                  onChange={(event) => {
                    const text = event.target.value;
                    const next = { ...draft };
                    if (text === line.text) delete next[line.id];
                    else next[line.id] = text;
                    setDraft(next);
                  }}
                />
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm leading-[1.7] text-foreground">
                  <Highlight text={line.text} query={term} />
                </p>
              )}
            </TranscriptSegmentRow>
          );
        })}
        {!display.length && (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No transcript segments match these filters.
          </p>
        )}
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            (saveButton.current ?? editButton.current)?.focus({ preventScroll: true });
          }}
        >
          <DialogHeader>
            <DialogTitle>Regenerate meeting summary?</DialogTitle>
            <DialogDescription className="space-y-2">
              <span className="block">
                You&apos;ve updated the transcript. Would you like to regenerate the meeting summary using the latest transcript?
              </span>
              <span className="block">
                You can also save your changes and keep the current summary.
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-wrap">
            <DialogClose asChild>
              <Button size="compact" variant="ghost">Cancel</Button>
            </DialogClose>
            <Button size="compact" variant="outline" onClick={() => commit(false)}>
              Save transcript only
            </Button>
            <Button size="compact" onClick={() => commit(true)}>
              Save &amp; regenerate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
