"use client";

import { useId, useState } from "react";
import { ChartNoAxesCombined, CircleAlert, FileQuestion, Info, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger,
} from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { isMeetingHealthScore, meetingHealthMaxScore as maxScore, type MeetingHealthStatus } from "@/lib/meeting-health";
import { cn } from "@/lib/utils";
import type { MeetingHealth } from "@/types/meeting-detail";

export const healthMetrics = [
  { id: "ROM", displayId: "ROI", label: "Meeting Return", description: "Value of the outcomes relative to time spent." },
  { id: "CQ", displayId: "CQ", label: "Consensus Quality", description: "Alignment around priorities and next steps." },
  { id: "DQ", displayId: "DQ", label: "Decision Quality", description: "Clarity and ownership of decisions." },
] as const;

export type MetricAnalysis = readonly [string, string, string];

type HealthMetric = (typeof healthMetrics)[number];
type MetricId = HealthMetric["displayId"];
type HealthScore = number | undefined;

const chartSize = 240;
const axes = [[120, 28], [217, 196], [23, 196]] as const;
const center = [120, 140] as const;
const healthCard = "@container rounded-xl border bg-card p-6 text-card-foreground";
const healthGrid = "grid items-center gap-6 @[40rem]:grid-cols-[minmax(0,36fr)_minmax(0,64fr)]";

function metricTitle(metric: HealthMetric) {
  return metric.displayId + " · " + metric.label;
}

function pointAt(axis: (typeof axes)[number], score: number) {
  return [
    center[0] + (axis[0] - center[0]) * score / maxScore,
    center[1] + (axis[1] - center[1]) * score / maxScore,
  ] as const;
}

type MetricInteraction = {
  hover: (metric?: MetricId) => void;
  focus: (metric?: MetricId) => void;
};

function HealthRadarChart({ scores, active, hover, focus }: Partial<MetricInteraction> & {
  scores: HealthScore[];
  active?: MetricId;
}) {
  const points = axes.map((axis, index) => {
    const score = scores[index];
    return score === undefined ? null : pointAt(axis, score);
  });
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">
      <svg
        viewBox={`0 0 ${chartSize} ${chartSize}`}
        role="img"
        aria-label={"Meeting health radar chart. " + healthMetrics.map((metric, index) =>
          metric.displayId + " " + (scores[index]?.toFixed(1) ?? "score unavailable") +
            (scores[index] === undefined ? "" : " out of 5"),
        ).join(", ")}
        className="size-full"
      >
        {[1, 2, 3, 4, 5].map((level) => (
          <polygon key={level} points={axes.map((axis) => pointAt(axis, level).join(",")).join(" ")}
            vectorEffect="non-scaling-stroke" className="fill-none stroke-border" />
        ))}
        {axes.map(([x, y]) => (
          <line key={x} x1={center[0]} y1={center[1]} x2={x} y2={y}
            strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className="stroke-muted-foreground/50" />
        ))}
        {points.every((point) => point !== null) && (
          <polygon points={points.map((point) => point.join(",")).join(" ")}
            vectorEffect="non-scaling-stroke" strokeWidth={1.75}
            className="fill-primary/[0.12] stroke-(--assistant-accent) dark:fill-primary/[0.18]" />
        )}
        {points.map((point, index) => {
          const metric = healthMetrics[index];
          return point && <circle key={metric.displayId} cx={point[0]} cy={point[1]}
            r={active === metric.displayId ? 5 : 3.5} className="fill-(--assistant-accent)" />;
        })}
        <g className="fill-muted-foreground font-medium" fontSize={12} textAnchor="middle">
          <text x="120" y="16">ROI</text>
          <text x="209" y="218">CQ</text>
          <text x="31" y="218">DQ</text>
        </g>
      </svg>

      {points.map((point, index) => {
        if (!point) return null;
        const metric = healthMetrics[index];
        const value = scores[index]?.toFixed(1);
        return (
          <Tooltip key={metric.displayId} disableHoverableContent>
            <TooltipTrigger asChild>
              <span
                role="img"
                aria-label={metricTitle(metric) + ", " + value + " out of 5"}
                tabIndex={0}
                className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-ring"
                style={{ left: point[0] / chartSize * 100 + "%", top: point[1] / chartSize * 100 + "%" }}
                onPointerEnter={(event) => { if (event.pointerType !== "touch") hover?.(metric.displayId); }}
                onPointerLeave={() => hover?.()}
                onFocus={() => focus?.(metric.displayId)}
                onBlur={() => focus?.()}
              />
            </TooltipTrigger>
            <TooltipContent sideOffset={3}>{metricTitle(metric)} · {value} / 5</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

function MetricScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={maxScore}
      aria-valuenow={score} aria-valuetext={score.toFixed(1) + " out of 5"}
      className="h-1 overflow-hidden rounded-full bg-muted dark:bg-border">
      <div className="h-full rounded-full bg-(--assistant-accent)" style={{ width: score / maxScore * 100 + "%" }} />
    </div>
  );
}

function HealthMetricItem({ metric, score, analysis, active, hover, focus }: MetricInteraction & {
  metric: HealthMetric;
  score: HealthScore;
  analysis?: string;
  active: boolean;
}) {
  const titleId = useId();
  const title = metricTitle(metric);
  return (
    <div className="py-2 first:pt-0 last:pb-0">
      <div
        role="group"
        aria-labelledby={titleId}
        tabIndex={0}
        data-highlighted={active}
        className={cn(
          "space-y-2 rounded-md px-2 py-1 focus-visible:outline-2 focus-visible:outline-ring",
          active && "bg-ai-soft-bg",
        )}
        onPointerEnter={(event) => { if (event.pointerType !== "touch") hover(metric.displayId); }}
        onPointerLeave={() => hover()}
        onFocus={() => focus(metric.displayId)}
        onBlur={() => focus()}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id={titleId} className="text-sm font-medium">{title}</h3>
          {score === undefined ? <span className="text-xs text-muted-foreground">Score unavailable</span> : (
            <span className="shrink-0 text-xl font-semibold tabular-nums">
              {score.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ 5</span>
            </span>
          )}
        </div>
        {score !== undefined && <MetricScoreBar label={title + " score"} score={score} />}
        {analysis && <p className="text-sm leading-[1.6] text-muted-foreground">{analysis}</p>}
      </div>
    </div>
  );
}

export function MeetingHealthOverview({ health, metricAnalysis }: {
  health: MeetingHealth;
  metricAnalysis?: MetricAnalysis;
}) {
  const [hovered, hover] = useState<MetricId>();
  const [focused, focus] = useState<MetricId>();
  const active = hovered ?? focused;
  const scores = healthMetrics.map((_, index) => {
    const value = health.scores?.[index];
    return isMeetingHealthScore(value) ? value : undefined;
  });
  return (
    <div className={healthCard}>
      <div className={healthGrid}>
        <HealthRadarChart scores={scores} active={active} hover={hover} focus={focus} />
        <div className="min-w-0">
          <div className="divide-y divide-border">
            {healthMetrics.map((metric, index) => (
              <HealthMetricItem key={metric.displayId} metric={metric} score={scores[index]}
                analysis={metricAnalysis?.[index]} active={active === metric.displayId} hover={hover} focus={focus} />
            ))}
          </div>
          {!metricAnalysis && health.assessment && (
            <div className="mt-4 space-y-2">
              <h3 className="text-sm font-medium">Overall assessment</h3>
              <p className="text-sm leading-[1.6] text-muted-foreground">{health.assessment}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MeetingHealthSkeleton() {
  return (
    <div className={cn(healthCard, "space-y-5")}>
      <div role="status" className="flex items-start gap-3 text-sm">
        <LoaderCircle aria-hidden className="mt-0.5 size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none" />
        <div className="space-y-1">
          <p className="font-medium">Analyzing meeting health...</p>
          <p className="text-muted-foreground">Evaluating meeting return, consensus, and decision quality.</p>
        </div>
      </div>
      <div aria-hidden="true" className={healthGrid}>
        <HealthRadarChart scores={[]} />
        <div className="min-w-0 divide-y divide-border">
          {healthMetrics.map((metric) => (
            <div key={metric.id} className="py-2 first:pt-0 last:pb-0">
              <div className="space-y-2 px-2 py-1">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="text-sm font-medium">{metricTitle(metric)}</p>
                  <Skeleton className="h-7 w-12 motion-reduce:animate-none" />
                </div>
                <Skeleton className="h-1 w-full rounded-full motion-reduce:animate-none" />
                <div className="space-y-2 py-1.5">
                  <Skeleton className="h-3 w-full motion-reduce:animate-none" />
                  <Skeleton className="h-3 w-4/5 motion-reduce:animate-none" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const healthMessages = {
  pending: {
    icon: ChartNoAxesCombined,
    title: "Get your meeting health analysis",
    description: "Evaluate meeting outcomes, consensus, and decision quality with AI.",
    action: { label: "Generate analysis", icon: Sparkles },
  },
  unavailable: {
    icon: FileQuestion,
    title: "Not enough data to assess this meeting",
    description: "Meeting health requires sufficient meeting content to provide a meaningful assessment.",
    action: null,
  },
  failed: {
    icon: CircleAlert,
    title: "Couldn't generate meeting health",
    description: "Something went wrong while analyzing this meeting. Please try again.",
    action: { label: "Try again", icon: RefreshCw },
  },
};

export function MeetingHealthState({ status, health, metricAnalysis, onGenerate }: {
  status: MeetingHealthStatus;
  health?: MeetingHealth;
  metricAnalysis?: MetricAnalysis;
  onGenerate?: () => void;
}) {
  if (status === "ready" && health) {
    return <MeetingHealthOverview health={health} metricAnalysis={metricAnalysis} />;
  }
  if (status === "generating") return <MeetingHealthSkeleton />;
  const { icon: Icon, title, description, action } = healthMessages[status === "ready" ? "unavailable" : status];
  return (
    <Empty className={cn(healthCard, "gap-3 border-solid py-8 md:p-6 md:py-8")}>
      <EmptyMedia variant="icon" className="mb-0 size-12">
        <Icon aria-hidden className="size-6 text-muted-foreground" />
      </EmptyMedia>
      <EmptyHeader role={status === "failed" ? "alert" : undefined} className="gap-3">
        <EmptyTitle role="heading" aria-level={3} className="text-sm tracking-normal">{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && onGenerate && (
        <Button type="button" size="compact" onClick={onGenerate}>
          <action.icon aria-hidden /> {action.label}
        </Button>
      )}
    </Empty>
  );
}

export function MeetingHealthInfoPopover() {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="About meeting health" className="text-muted-foreground">
          <Info aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} aria-labelledby={titleId} aria-describedby={descriptionId}
        className="w-80 max-w-[calc(100vw-24px)] max-h-(--radix-popover-content-available-height) space-y-4 overflow-y-auto">
        <PopoverHeader>
          <PopoverTitle id={titleId}>About meeting health</PopoverTitle>
          <PopoverDescription id={descriptionId}>
            Meeting health evaluates three key dimensions of a meeting on a 5-point scale.
          </PopoverDescription>
        </PopoverHeader>
        <dl className="space-y-3 text-sm">
          {healthMetrics.map((metric) => (
            <div key={metric.id} className="space-y-1">
              <dt className="font-medium">{metricTitle(metric)}</dt>
              <dd className="text-muted-foreground">{metric.description}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground">AI-generated assessments may not capture the full context of a meeting.</p>
      </PopoverContent>
    </Popover>
  );
}
