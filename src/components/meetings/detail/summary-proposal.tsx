"use client";

import { useSyncExternalStore } from "react";
import { Check, FileText } from "lucide-react";
import { ToggleGroup } from "radix-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { timeLabel } from "@/lib/dates";
import type { ProposalState } from "@/lib/summary-proposal";

export type SummaryVersion = "current" | "proposed";

const subscribeToLocalTime = () => () => {};
const serverTimeLabel = () => "";

export function SummaryProposalCard({ state, createdAt, changes, onReview }: {
  state: ProposalState | "reviewing";
  createdAt: string;
  changes?: string[];
  onReview?: () => void;
}) {
  const localTime = useSyncExternalStore(
    subscribeToLocalTime,
    () => Number.isFinite(Date.parse(createdAt)) ? timeLabel(createdAt) : "",
    serverTimeLabel,
  );
  const action = state === "draft" ? "Review changes"
    : state === "applied" ? "View proposal" : "Review again";
  return (
    <section aria-label="Proposed summary" className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
            <FileText aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-medium">Proposed summary</h3>
            <p className="text-xs text-muted-foreground">
              {localTime && <time dateTime={createdAt}>{localTime} · </time>}Demo revision
            </p>
          </div>
        </div>
        <Badge variant="secondary">{state[0].toUpperCase() + state.slice(1)}</Badge>
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">What’s changed</p>
        <ul className="list-disc space-y-1 pl-4">
          {(changes ?? ["Prepared a revised summary for review.", "Kept references from the saved summary."]).map(change => <li key={change}>{change}</li>)}
        </ul>
      </div>
      {onReview && state !== "reviewing" && (
        <Button size="compact" variant={state === "draft" ? "default" : "secondary"}
          className={state === "draft" ? undefined : "bg-muted text-foreground hover:bg-muted/80"}
          onClick={onReview}>{action}</Button>
      )}
    </section>
  );
}

export function SummaryReviewToolbar({ version, setVersion, onApply, onDismiss, historical = false }: {
  version: SummaryVersion;
  setVersion: (version: SummaryVersion) => void;
  onApply?: () => void;
  onDismiss: () => void;
  historical?: boolean;
}) {
  return (
    <div role="group" aria-label="Summary review toolbar" tabIndex={-1} data-summary-review-toolbar className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-background py-2">
      <ToggleGroup.Root type="single" aria-label="Summary version" value={version}
        onValueChange={(value) => { if (value === "current" || value === "proposed") setVersion(value); }}
        className="inline-flex h-8 items-center gap-0.5 rounded-md bg-muted p-0.5">
        {(["current", "proposed"] as const).map(option => (
          <ToggleGroup.Item key={option} value={option}
            className="h-full rounded-sm px-3 text-xs font-medium text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{option === "current" ? "Current" : "Proposed"}</ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <Button size="compact" variant="ghost" onClick={onDismiss}>{historical ? "Cancel" : "Discard"}</Button>
        {onApply && <Button size="compact" onClick={onApply}><Check aria-hidden className="size-4" /> Apply changes</Button>}
      </div>
    </div>
  );
}

export function SummaryPreviewNotice({ version }: { version: SummaryVersion }) {
  return <p role="status" className="text-xs text-muted-foreground">
    {version === "proposed" ? "Previewing an AI-generated revision. Your current summary hasn't changed." : "Viewing your current saved summary."}
  </p>;
}
