"use client";

import { useLocale } from "@/providers/locale";
import { useSyncExternalStore } from "react";
import { Check, FileText } from "lucide-react";
import { ToggleGroup } from "radix-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { timeLabel } from "@/lib/dates";
import type { ProposalState } from "@/lib/summary-proposal";

export type SummaryVersion = "current" | "proposed";

const stateLabels = {
  draft: "proposal.stateDraft",
  applied: "proposal.stateApplied",
  discarded: "proposal.stateDiscarded",
  superseded: "proposal.stateSuperseded",
  reviewing: "proposal.stateReviewing",
} as const;

const subscribeToLocalTime = () => () => {};
const serverTimeLabel = () => "";

export function SummaryProposalCard({ state, createdAt, changes, onReview }: {
  state: ProposalState | "reviewing";
  createdAt: string;
  changes?: string[];
  onReview?: () => void;
}) {
  const { t, locale } = useLocale();
  const localTime = useSyncExternalStore(
    subscribeToLocalTime,
    () => Number.isFinite(Date.parse(createdAt)) ? timeLabel(createdAt, locale) : "",
    serverTimeLabel,
  );
  const action = state === "draft" ? t("proposal.review")
    : state === "applied" ? t("proposal.view") : t("proposal.reviewAgain");
  return (
    <section aria-label={t("proposal.title")} className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
            <FileText aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-medium">{t("proposal.title")}</h3>
            <p className="text-xs text-muted-foreground">
              {localTime && <time dateTime={createdAt}>{localTime} · </time>}{t("proposal.demo")}
            </p>
          </div>
        </div>
        <Badge variant="secondary">{t(stateLabels[state])}</Badge>
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">{t("proposal.changes")}</p>
        <ul className="list-disc space-y-1 pl-4">
          {(changes ?? [t("proposal.prepared"), t("proposal.keptReferences")]).map(change => <li key={change}>{change}</li>)}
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
  const { t } = useLocale();
  return (
    <div role="group" aria-label={t("proposal.toolbar")} tabIndex={-1} data-summary-review-toolbar className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-background py-2">
      <ToggleGroup.Root type="single" aria-label={t("proposal.version")} value={version}
        onValueChange={(value) => { if (value === "current" || value === "proposed") setVersion(value); }}
        className="inline-flex h-8 items-center gap-0.5 rounded-md bg-muted p-0.5">
        {(["current", "proposed"] as const).map(option => (
          <ToggleGroup.Item key={option} value={option}
            className="h-full rounded-sm px-3 text-xs font-medium text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{option === "current" ? t("proposal.currentTab") : t("proposal.proposedTab")}</ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <Button size="compact" variant="ghost" onClick={onDismiss}>{historical ? t("common.cancel") : t("proposal.discard")}</Button>
        {onApply && <Button size="compact" onClick={onApply}><Check aria-hidden className="size-4" /> {t("proposal.apply")}</Button>}
      </div>
    </div>
  );
}

export function SummaryPreviewNotice({ version }: { version: SummaryVersion }) {
  const { t } = useLocale();
  return <p role="status" className="text-xs text-muted-foreground">
    {version === "proposed" ? t("proposal.preview") : t("proposal.currentNotice")}
  </p>;
}
