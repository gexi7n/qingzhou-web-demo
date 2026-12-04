"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTitle } from "@/components/ui/popover";
import { formatPlayback } from "@/lib/meeting-detail";
import { cn } from "@/lib/utils";
import { citationActionClass } from "./citation-return";

export type CitationSource = {
  startSeconds: number;
  text: string;
  speaker: { name: string; tone?: number; avatar?: string | null };
};

export const citationStyle =
  "inline-flex h-5 items-center gap-1 rounded-[4px] bg-muted px-1.5 align-middle text-xs font-medium leading-none whitespace-nowrap text-muted-foreground tabular-nums";

export function SourceCitation({
  source,
  label,
  active,
  onNavigate,
}: {
  source?: CitationSource;
  label: string;
  active?: boolean;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const previewId = useId();
  useEffect(() => () => clearTimeout(timer.current), []);

  function preview(next: boolean, delay = 0) {
    clearTimeout(timer.current);
    if (delay) timer.current = setTimeout(() => setOpen(next), delay);
    else setOpen(next);
  }

  if (!source) {
    return (
      <span className={citationStyle} title={label}>
        <Clock aria-hidden className="size-3" />
        Source unavailable
      </span>
    );
  }

  const timestamp = formatPlayback(source.startSeconds);
  function navigate() {
    preview(false);
    onNavigate();
  }

  return (
    <Popover open={open} onOpenChange={(next) => preview(next)}>
      <PopoverAnchor asChild>
        <button
          ref={trigger}
          type="button"
          aria-label={`${label} · ${timestamp}`}
          aria-expanded={open}
          aria-controls={open ? previewId : undefined}
          className={cn(
            citationStyle,
            "hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] hover:text-foreground",
            active && "bg-ai-soft-bg text-ai-soft-foreground hover:bg-ai-soft-hover hover:text-ai-soft-foreground",
          )}
          onPointerEnter={(event) => event.pointerType !== "touch" && preview(true, 300)}
          onPointerLeave={() => {
            if (document.activeElement !== trigger.current) preview(false, 150);
          }}
          onFocus={() => preview(true)}
          onBlur={(event) => {
            if (event.relatedTarget !== action.current) preview(false);
          }}
          onKeyDown={(event) => {
            if (open && event.key === "Tab" && !event.shiftKey && action.current) {
              event.preventDefault();
              action.current.focus();
            }
          }}
          onClick={navigate}
        >
          <Clock aria-hidden className="size-3" />
          {timestamp}
        </button>
      </PopoverAnchor>
      <PopoverContent
        id={previewId}
        aria-label="Original transcript"
        align="start"
        collisionPadding={12}
        className="w-[340px] max-w-[calc(100vw-24px)] max-h-(--radix-popover-content-available-height) overflow-y-auto"
        onPointerEnter={() => clearTimeout(timer.current)}
        onPointerLeave={(event) => {
          if (!event.currentTarget.contains(document.activeElement)) preview(false, 150);
        }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (event.target === trigger.current || trigger.current?.contains(event.target as Node)) event.preventDefault();
        }}
        onEscapeKeyDown={() => {
          if (document.activeElement === action.current) trigger.current?.focus();
        }}
      >
        <PopoverTitle className="text-xs text-muted-foreground">Original transcript</PopoverTitle>
        <div className="mt-3 flex items-center gap-2 text-sm">
          <ParticipantAvatar {...source.speaker} size="segment" />
          <span className="min-w-0 break-words font-medium">{source.speaker.name}</span>
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">{timestamp}</span>
        </div>
        <p className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-sm">
          {source.text}
        </p>
        <div className="mt-4 flex justify-end">
          <Button
            ref={action}
            size="compact"
            variant="secondary"
            className={citationActionClass}
            onKeyDown={(event) => {
              if (event.key === "Tab" && event.shiftKey) {
                event.preventDefault();
                trigger.current?.focus();
              }
            }}
            onClick={navigate}
          >
            View transcript
            <ArrowRight aria-hidden className="size-4" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
