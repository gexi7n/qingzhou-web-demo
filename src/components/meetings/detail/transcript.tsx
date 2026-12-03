"use client";
import { useEffect, useState } from "react";
import { Clock3, Pause, Play, RotateCcw, RotateCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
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

export function Transcript({
  segments,
  speakerName,
  duration,
  position,
  seek,
  source,
  draft,
  setDraft,
  save,
}: {
  segments: TranscriptSegment[];
  speakerName: (id: string) => string;
  duration: number;
  position: number;
  seek: (seconds: number) => void;
  source?: string;
  draft: TranscriptSegment[] | null;
  setDraft: (draft: TranscriptSegment[] | null) => void;
  save: (draft: TranscriptSegment[], regenerate: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const playback = playing && position < duration;
  useEffect(() => {
    if (!playback) return;
    const started = performance.now();
    const interval = setInterval(
      () =>
        seek(
          Math.min(
            duration,
            position + ((performance.now() - started) / 1000) * speed,
          ),
        ),
      200,
    );
    return () => clearInterval(interval);
  }, [playback, duration, position, seek, speed]);

  const term = query.trim();
  const display = (draft ?? segments).filter(
    (line) =>
      draft ||
      ((!speaker || speaker === line.speakerId) &&
        line.text.toLowerCase().includes(term.toLowerCase())),
  );
  const active = segmentAt(segments, position);
  const dirty = draft?.some(
    (line, index) => line.text !== segments[index].text,
  );
  const speakerIds = [...new Set(segments.map((line) => line.speakerId))];
  function commit(regenerate: boolean) {
    if (!draft) return;
    save(draft, regenerate);
    setConfirm(false);
    setDraft(null);
  }
  if (!segments.length)
    return (
      <p className="rounded-lg border p-5 text-sm text-muted-foreground">
        No transcript is available for this meeting.
      </p>
    );

  return (
    <div className="space-y-6">
      <section
        aria-label="Demo playback simulation"
        className="rounded-xl border bg-muted/35 p-4"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-medium">
            <Clock3 className="size-4 text-muted-foreground" /> Playback
            simulation
          </span>
          <span className="text-xs text-muted-foreground">No audio track</span>
        </div>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step="any"
          value={position}
          disabled={!duration}
          onChange={(event) => seek(Number(event.target.value))}
          aria-label="Playback position"
          aria-valuetext={
            formatPlayback(position) + " of " + formatPlayback(duration)
          }
          className="block h-4 w-full cursor-pointer accent-primary"
        />
        <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
          <output>{formatPlayback(position)}</output>
          <span>{formatPlayback(duration)}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Rewind 15 seconds"
            onClick={() => seek(Math.max(0, position - 15))}
          >
            <RotateCcw />
          </Button>
          <Button
            size="icon-sm"
            disabled={!duration}
            aria-label={playback ? "Pause simulation" : "Play simulation"}
            onClick={() => {
              if (position >= duration) seek(0);
              setPlaying(!playback);
            }}
          >
            {playback ? <Pause /> : <Play />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Forward 15 seconds"
            onClick={() => seek(Math.min(duration, position + 15))}
          >
            <RotateCw />
          </Button>
          <select
            className={selectClass}
            value={speed}
            aria-label="Playback speed"
            onChange={(event) => setSpeed(Number(event.target.value))}
          >
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((value) => (
              <option key={value} value={value}>
                {value}×
              </option>
            ))}
          </select>
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        {!draft ? (
          <>
            <label className="relative min-w-32 flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Search transcript…"
                aria-label="Search transcript"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-9"
              />
            </label>
            <select
              className={selectClass}
              aria-label="Filter by speaker"
              value={speaker}
              onChange={(event) => setSpeaker(event.target.value)}
            >
              <option value="">All speakers</option>
              {speakerIds.map((id) => (
                <option key={id} value={id}>
                  {speakerName(id)}
                </option>
              ))}
            </select>
            {(query || speaker) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setSpeaker("");
                }}
              >
                Clear filters
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDraft(segments)}
            >
              Edit transcript
            </Button>
          </>
        ) : (
          <>
            <span className="mr-auto text-sm font-medium">
              Editing transcript
            </span>
            <Button size="sm" variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={draft.some((line) => !line.text.trim())}
              onClick={() => (dirty ? setConfirm(true) : setDraft(null))}
            >
              Save changes
            </Button>
          </>
        )}
      </div>
      <div className="divide-y border-y">
        {display.map((line, index) => {
          const name = speakerName(line.speakerId);
          return (
            <article
              key={line.id}
              id={"transcript-" + line.id}
              tabIndex={source === line.id ? -1 : undefined}
              className={
                "flex gap-3 px-3 py-4 " +
                (active === line.id ? "bg-primary/12" : "")
              }
              aria-current={active === line.id ? "true" : undefined}
            >
              <Avatar className="mt-0.5 size-7">
                <AvatarFallback className="text-[10px]">
                  {name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((value) => value[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{name}</span>
                  <button
                    type="button"
                    className="rounded px-1 py-0.5 text-xs tabular-nums text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={"Seek to " + formatPlayback(line.startSeconds)}
                    onClick={() => seek(line.startSeconds)}
                  >
                    {formatPlayback(line.startSeconds)}
                  </button>
                </div>
                {draft ? (
                  <textarea
                    rows={2}
                    className={textAreaClass}
                    aria-label={"Transcript segment " + (index + 1)}
                    value={line.text}
                    onChange={(event) =>
                      setDraft(
                        draft.map((item) =>
                          item.id === line.id
                            ? { ...item, text: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                ) : (
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground/85">
                    <Highlight text={line.text} query={term} />
                  </p>
                )}
              </div>
            </article>
          );
        })}
        {!display.length && (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No transcript segments match these filters.
          </p>
        )}
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Regenerate meeting summary?</AlertDialogTitle>
            <AlertDialogDescription>
              The transcript has been updated. Would you like to regenerate the
              summary based on the latest transcript, or keep the current
              summary?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="outline" onClick={() => commit(false)}>
              Save transcript only
            </Button>
            <Button onClick={() => commit(true)}>Regenerate summary</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
