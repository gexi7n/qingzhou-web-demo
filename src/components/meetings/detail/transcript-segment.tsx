import { useLocale } from "@/providers/locale";
import type { ReactNode } from "react";
import { CirclePause, CirclePlay } from "lucide-react";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";
import { cn } from "@/lib/utils";

export function TranscriptSegmentRow({
  id,
  speaker,
  timestamp,
  state = "idle",
  source,
  onSeek,
  onPlayback,
  children,
}: {
  id?: string;
  speaker: { name: string; tone?: number; avatar?: string | null };
  timestamp: string;
  state?: "idle" | "playing" | "positioned";
  source?: boolean;
  onSeek?: () => void;
  onPlayback?: () => void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <article
      id={id}
      tabIndex={source ? -1 : undefined}
      aria-current={state === "idle" ? undefined : "true"}
      data-playback-state={state}
      className={cn(
        "flex gap-3 rounded-lg p-3",
        state === "playing" && "bg-primary/10",
        state === "positioned" && "bg-primary/5",
      )}
    >
      <ParticipantAvatar {...speaker} size="segment" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{speaker.name}</span>
          {onSeek ? <button
            type="button"
            className={cn(
              "rounded px-1 py-0.5 text-xs text-muted-foreground tabular-nums hover:bg-accent",
              state === "playing" && "text-(--assistant-accent)",
            )}
            aria-label={t("detail.seekTo", { time: timestamp })}
            onClick={onSeek}
          >
            {timestamp}
          </button> : <span className="text-xs text-muted-foreground tabular-nums">{timestamp}</span>}
          {onPlayback && <IconActionButton
            label={
              state === "playing" ? t("detail.pausePlayback") : t("detail.playFrom", { time: timestamp })
            }
            tooltip={
              state === "playing" ? t("detail.pausePlayback") : t("detail.playFromTimestamp")
            }
            className={cn(
              "size-6 text-muted-foreground",
              state === "playing" && "text-(--assistant-accent)",
            )}
            onClick={onPlayback}
          >
            {state === "playing" ? <CirclePause /> : <CirclePlay />}
          </IconActionButton>}
        </div>
        {children}
      </div>
    </article>
  );
}
