"use client";

import { useLocale } from "@/providers/locale";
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

const citationStyle =
  "inline-flex h-5 items-center gap-1 rounded-[4px] bg-muted px-1.5 align-middle text-xs font-medium leading-none whitespace-nowrap text-muted-foreground tabular-nums";

const citationHover =
  "hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] hover:text-foreground";

type ReadingCitationProps = {
  mode?: "reading";
  source?: CitationSource;
  label: string;
  active?: boolean;
  unavailableTimestamp?: string;
  previewOnTouch?: boolean;
  onNavigate: () => void;
};

type EditingCitationProps = {
  mode: "editing";
  startSeconds?: number;
  label: string;
  selected: boolean;
};

function CitationPillContent({ timestamp }: { timestamp: string }) {
  return <><Clock aria-hidden className="size-3" />{timestamp}</>;
}

export function SourceCitation(props: ReadingCitationProps | EditingCitationProps) {
  const { t } = useLocale();
  if (props.mode !== "editing") return <ReadingCitation {...props} />;
  return (
    <span
      title={props.label}
      data-citation-selected={props.selected}
      className={cn(
        citationStyle,
        "cursor-pointer",
        props.selected ? "ring-1 ring-inset ring-primary" : citationHover,
      )}
    >
      <CitationPillContent timestamp={props.startSeconds === undefined ? t("detail.sourceUnavailable") : formatPlayback(props.startSeconds)} />
    </span>
  );
}

function ReadingCitation({ source, label, active, unavailableTimestamp, previewOnTouch, onNavigate }: ReadingCitationProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const previewId = useId();
  const previewTap = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  function preview(next: boolean, delay = 0) {
    clearTimeout(timer.current);
    if (delay) timer.current = setTimeout(() => setOpen(next), delay);
    else setOpen(next);
  }

  if (!source) {
    return (
      <span className={citationStyle} title={label}>
        <CitationPillContent timestamp={unavailableTimestamp ? unavailableTimestamp + " · " + t("detail.sourceUnavailable") : t("detail.sourceUnavailable")} />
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
          aria-label={label.trim() === timestamp ? timestamp : `${label} · ${timestamp}`}
          aria-expanded={open}
          aria-controls={open ? previewId : undefined}
          className={cn(
            citationStyle,
            citationHover,
            active && "bg-ai-soft-bg text-ai-soft-foreground hover:bg-ai-soft-hover hover:text-ai-soft-foreground",
          )}
          onPointerEnter={(event) => event.pointerType !== "touch" && preview(true, 300)}
          onPointerDown={(event) => {
            previewTap.current = !!previewOnTouch && event.pointerType === "touch" && !open;
          }}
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
          onClick={() => {
            if (previewTap.current) {
              previewTap.current = false;
              preview(true);
            } else navigate();
          }}
        >
          <CitationPillContent timestamp={timestamp} />
        </button>
      </PopoverAnchor>
      <PopoverContent
        id={previewId}
        aria-label={t("detail.originalTranscript")}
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
        <PopoverTitle className="text-xs text-muted-foreground">{t("detail.originalTranscript")}</PopoverTitle>
        <div className="mt-3 flex items-center gap-2 text-sm">
          <ParticipantAvatar {...source.speaker} size="segment" />
          <span className="min-w-0 break-words font-medium">{source.speaker.name}</span>
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">{timestamp}</span>
        </div>
        <p className="mt-3 line-clamp-8 whitespace-pre-wrap text-sm leading-5 [overflow-wrap:anywhere]">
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
            {t("citation.viewTranscript")}
            <ArrowRight aria-hidden className="size-4" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
