"use client";

import { useLocale } from "@/providers/locale";
import { useEffect, useState } from "react";
import { ChevronDown, Info, Pause, Play } from "lucide-react";
import { Slider } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { IconActionButton } from "@/components/shared/icon-action-button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatPlayback } from "@/lib/meeting-detail";


const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];

// Tabler Icons (MIT), Copyright (c) 2020-2026 Paweł Kuna.
// https://github.com/tabler/tabler-icons/blob/main/LICENSE
const seekIconPaths = {
  Rewind: [
    "M8 20h2a1 1 0 0 0 1 -1v-1a1 1 0 0 0 -1 -1h-2v-3h3",
    "M15 18a6 6 0 1 0 0 -12h-11",
    "M5 14v6",
    "M7 9l-3 -3l3 -3",
  ],
  Forward: [
    "M17 9l3 -3l-3 -3",
    "M9 18a6 6 0 1 1 0 -12h11",
    "M16 20h2a1 1 0 0 0 1 -1v-1a1 1 0 0 0 -1 -1h-2v-3h3",
    "M13 14v6",
  ],
};

function SeekButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "Rewind" | "Forward";
  disabled: boolean;
  onClick: () => void;
}) {
  const { t } = useLocale();
  return (
    <IconActionButton
      label={direction === "Rewind" ? t("detail.rewind15Seconds") : t("detail.forward15Seconds")}
      className="text-foreground @max-md:size-10"
      disabled={disabled}
      onClick={onClick}
    >
      <svg
        aria-hidden="true"
        className="size-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {seekIconPaths[direction].map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
    </IconActionButton>
  );
}

export function useSimulatedPlayback(
  duration: number,
  position: number,
  seek: (seconds: number) => void,
) {
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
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

  function play(from?: number) {
    if (!duration) return;
    seek(from ?? (position >= duration ? 0 : position));
    setPlaying(true);
  }

  return { playback, speed, setSpeed, play, pause: () => setPlaying(false) };
}

export function CompactAudioPlayer({
  duration,
  position,
  seek,
  controller,
  showDemoInfo = true,
}: {
  duration: number;
  position: number;
  seek: (seconds: number) => void;
  controller: ReturnType<typeof useSimulatedPlayback>;
  showDemoInfo?: boolean;
}) {
  const { t } = useLocale();
  const { playback, speed, setSpeed, play, pause } = controller;
  const elapsedLabel = formatPlayback(position);
  const durationLabel = formatPlayback(duration);
  const timeWidth = `${durationLabel.length}ch`;

  return (
    <section
      aria-label={t("detail.demoPlaybackSimulation")}
      className="@container rounded-lg bg-muted px-3 py-2.5"
    >
      <div className="flex min-h-10 flex-wrap items-center gap-2 @max-md:grid @max-md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @max-md:gap-x-0 @max-md:gap-y-0">
        <div className="flex shrink-0 items-center gap-2 @max-md:col-start-2 @max-md:row-start-3 @max-md:gap-1">
          <SeekButton
            direction="Rewind"
            disabled={!duration}
            onClick={() => seek(Math.max(0, position - 15))}
          />
          <Button
            type="button"
            size="icon"
            className="rounded-full @max-md:size-11"
            disabled={!duration}
            aria-label={playback ? t("detail.pauseSimulation") : t("detail.playSimulation")}
            onClick={() => (playback ? pause() : play())}
          >
            {playback ? (
              <Pause className="fill-current" />
            ) : (
              <Play className="fill-current" />
            )}
          </Button>
          <SeekButton
            direction="Forward"
            disabled={!duration}
            onClick={() => seek(Math.min(duration, position + 15))}
          />
        </div>
        <div className="flex min-w-0 basis-full items-center gap-2 @md:flex-1 @max-md:contents">
          <span
            className="@max-md:col-start-1 @max-md:row-start-2 @max-md:text-left shrink-0 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums"
            style={{ width: timeWidth }}
          >
            {elapsedLabel}
          </span>
          <Slider.Root
            min={0}
            max={duration || 1}
            step={1}
            value={[position]}
            disabled={!duration}
            onValueChange={([seconds]) => seek(seconds)}
            className="relative flex h-8 min-w-0 flex-1 @max-md:col-span-full @max-md:row-start-1 @max-md:h-10 touch-none cursor-pointer items-center select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
          >
            <Slider.Track className="relative h-1 flex-1 overflow-hidden rounded-full bg-border">
              <Slider.Range className="absolute h-full rounded-full bg-primary" />
            </Slider.Track>
            <Slider.Thumb
              aria-label={t("detail.playbackPosition")}
              aria-valuetext={t("detail.audioPosition", { elapsed: elapsedLabel, duration: durationLabel })}
              className="block size-3 rounded-full bg-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted"
            />
          </Slider.Root>
          <span
            className="@max-md:col-start-3 @max-md:row-start-2 @max-md:justify-self-end shrink-0 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums"
            style={{ width: timeWidth }}
          >
            {durationLabel}
          </span>
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-4 @max-md:hidden"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="compact"
                aria-label={t("detail.audioSpeed", { speed })}
                className="@max-md:col-start-3 @max-md:row-start-3 @max-md:h-10 @max-md:w-14 @max-md:justify-self-end w-[72px] shrink-0 gap-1 px-2 tabular-nums has-[>svg]:px-2"
              >
                <span className="flex-1 text-center">{speed}×</span>
                <ChevronDown className="size-3 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={String(speed)}
                onValueChange={(value) => setSpeed(Number(value))}
              >
                {speeds.map((value) => (
                  <DropdownMenuRadioItem key={value} value={String(value)}>
                    {value}×
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          {showDemoInfo && (
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="ghost" size="compact" aria-label={t("detail.demoPlaybackInformation")}
                  className="col-start-1 row-start-3 h-10 justify-self-start gap-1 px-1 text-xs text-muted-foreground has-[>svg]:px-1 @md:hidden">
                  <span className="@max-2xs:sr-only">{t("detail.demo")}</span><Info className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" collisionPadding={12} aria-label={t("detail.demoPlaybackInformation")} className="w-56 text-sm">
                {t("detail.simulatedPlaybackNoAudioTrackIsAvailable")}
              </PopoverContent>
            </Popover>
          )}
          {showDemoInfo && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  aria-label={t("detail.demoPlaybackInformation")}
                  className="@max-md:hidden px-1.5 text-xs text-muted-foreground has-[>svg]:px-1.5"
                >
                  {t("detail.demo")}
                  <Info className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("detail.simulatedPlaybackNoAudioTrackIsAvailable")}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </section>
  );
}
