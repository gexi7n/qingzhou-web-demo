"use client";
import { useEffect, useRef, useState } from "react";
import { RadixTabs } from "./tabs";
import { BarChart3, Check, LoaderCircle, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { consultants } from "@/data/meeting-detail";
import { MeetingDocument } from "./document";
import type { ConsultantReport, MeetingHealth } from "@/types/meeting-detail";

export const healthMetrics = [
  {
    id: "ROM",
    label: "Return on meeting",
    description: "Value of the outcomes relative to time spent",
  },
  {
    id: "CQ",
    label: "Consensus quality",
    description: "Alignment around priorities and next steps",
  },
  {
    id: "DQ",
    label: "Decision quality",
    description: "Clarity and ownership of decisions",
  },
];
const axes = [
  [110, 20],
  [194, 166],
  [26, 166],
];
const center = [110, 117];
const endpoints = (values: number[]) =>
  axes
    .map(([x, y], i) =>
      [
        center[0] + ((x - center[0]) * values[i]) / 5,
        center[1] + ((y - center[1]) * values[i]) / 5,
      ].join(","),
    )
    .join(" ");

function Radar({ scores }: { scores: MeetingHealth["scores"] }) {
  return (
    <svg
      viewBox="0 0 220 190"
      role="img"
      aria-label={healthMetrics
        .map((metric, i) => metric.id + " " + scores[i] + " out of 5")
        .join(", ")}
      className="mx-auto w-full max-w-[245px]"
    >
      {[1, 2, 3, 4, 5].map((level) => (
        <polygon
          key={level}
          points={endpoints([level, level, level])}
          className="fill-none stroke-border"
        />
      ))}
      {axes.map(([x, y]) => (
        <line
          key={x}
          x1={center[0]}
          y1={center[1]}
          x2={x}
          y2={y}
          className="stroke-border"
        />
      ))}
      <polygon
        points={endpoints(scores)}
        className="fill-primary/25 stroke-(--assistant-accent)"
        strokeWidth="2"
      />
      <g className="fill-muted-foreground text-[10px] font-medium">
        <text x="110" y="13" textAnchor="middle">
          ROM
        </text>
        <text x="200" y="180" textAnchor="end">
          CQ
        </text>
        <text x="19" y="180">
          DQ
        </text>
      </g>
    </svg>
  );
}

export function Insights({
  meetingId,
  meetingTitle,
  health,
  report,
  onReport,
  onAction,
  onSource,
}: {
  meetingId: string;
  meetingTitle: string;
  health?: MeetingHealth;
  report?: ConsultantReport;
  onReport: (report: ConsultantReport) => void;
  onAction: (id: string) => void;
  onSource: (id: string) => void;
}) {
  const [tab, setTab] = useState("health");
  const [select, setSelect] = useState(false);
  const [selected, setSelected] = useState(report?.consultantId ?? "");
  const [generating, setGenerating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const consultant = consultants.find(
    (item) => item.id === report?.consultantId,
  );
  function generate() {
    const choice = consultants.find((item) => item.id === selected);
    if (!choice) return;
    setSelect(false);
    setGenerating(true);
    timer.current = setTimeout(() => {
      onReport({
        id: crypto.randomUUID(),
        meetingId,
        consultantId: choice.id,
        createdAt: new Date().toISOString(),
        content:
          "## Executive Summary\n" +
          meetingTitle +
          " reviewed concrete outcomes and follow-up from the discussion.\n\n## Key Findings\n" +
          (health?.assessment ??
            "The meeting contains decisions that can be reviewed with the team.") +
          "\n\n## Recommendations\nUse the " +
          choice.role.toLowerCase() +
          " lens to review the documented decisions, owners and open questions.\n\n## Next Steps\nConfirm follow-up at the next team check-in.",
      });
      setGenerating(false);
    }, 650);
  }
  return (
    <div className="space-y-5">
      <RadixTabs
        label="Insight views"
        value={tab}
        change={setTab}
        secondary
        views={[
          { id: "health", label: "Meeting Health" },
          { id: "consultant", label: "Consultant Report" },
        ]}
        render={(active) =>
          active === "health" ? (
            health ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-semibold">Meeting Health</h2>
                  <Badge variant="secondary">Mock scores · 5 point scale</Badge>
                </div>
                <div className="grid items-center gap-5 rounded-lg border p-4 sm:grid-cols-2 sm:p-6">
                  <Radar scores={health.scores} />
                  <dl className="divide-y">
                    {healthMetrics.map((metric, i) => (
                      <div
                        key={metric.id}
                        className="flex items-center gap-3 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <dt className="text-sm font-medium">
                            {metric.id} · {metric.label}
                          </dt>
                          <dd className="text-xs text-muted-foreground">
                            {metric.description}
                          </dd>
                        </div>
                        <dd className="shrink-0 text-lg font-semibold tabular-nums">
                          {health.scores[i].toFixed(1)}
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            / 5
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Assessment</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {health.assessment}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Meeting health is unavailable.
              </p>
            )
          ) : generating ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-lg border p-6 text-sm"
            >
              <LoaderCircle className="size-4 animate-spin" /> Generating mock
              consultant report…
            </p>
          ) : report ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    {consultant?.name ?? "AI Consultant"}
                    {consultant && " · " + consultant.role}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Mock report ·{" "}
                    {new Date(report.createdAt).toLocaleDateString("en-US", {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelect(true)}
                >
                  Select Consultant
                </Button>
              </div>
              <MeetingDocument
                content={report.content}
                onAction={onAction}
                onSource={onSource}
              />
            </div>
          ) : (
            <section className="flex flex-col items-center gap-3 rounded-lg border px-4 py-10 text-center">
              <BarChart3 className="size-5 text-muted-foreground" />
              <h2 className="font-semibold">
                No AI Consultant Report Available
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose a perspective to generate a mock report.
              </p>
              <Button size="sm" onClick={() => setSelect(true)}>
                Select Consultant
              </Button>
            </section>
          )
        }
      />
      <Dialog open={select} onOpenChange={setSelect}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Select AI Consultant</DialogTitle>
            <DialogDescription>
              Choose one perspective for this meeting.
            </DialogDescription>
          </DialogHeader>
          <fieldset className="grid gap-2">
            <legend className="sr-only">Consultant</legend>
            {consultants.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm hover:bg-accent has-checked:border-ring has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring"
              >
                <input
                  type="radio"
                  name="consultant"
                  className="sr-only"
                  value={item.id}
                  checked={selected === item.id}
                  onChange={() => setSelected(item.id)}
                />
                <Avatar className="size-8">
                  <AvatarFallback>{item.name[0]}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <strong>{item.name}</strong> · {item.role}
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </span>
                {selected === item.id && <Check className="size-4" />}
              </label>
            ))}
          </fieldset>
          <Button disabled={!selected} onClick={generate}>
            <Sparkles />
            Generate report
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
