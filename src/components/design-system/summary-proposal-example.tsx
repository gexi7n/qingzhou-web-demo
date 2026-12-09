"use client";

import { useState } from "react";
import {
  SummaryPreviewNotice, SummaryProposalCard, SummaryReviewToolbar, type SummaryVersion,
} from "@/components/meetings/detail/summary-proposal";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { prepareReadingDocument } from "@/components/shared/document-editor/markdown";
import type { ProposalState } from "@/lib/summary-proposal";

const draft = "## Executive brief\n\nThe pilot will begin with the research cohort. The design team will confirm the launch criteria.\n\n## Next steps\n\n- Assign an owner to each blocker.\n- Confirm the next review date.";
const current = "## Pilot planning\n\nThe team reviewed release scope, research feedback, and the next set of dependencies for the pilot.";
const examples = [
  { id: "draft", state: "draft", document: draft },
  { id: "applied", state: "applied", document: current },
  { id: "discarded", state: "discarded", document: "## Pilot scope\n\nThe research cohort will start with the design build." },
  { id: "superseded", state: "superseded", document: "## Launch dependencies\n\nConfirm the launch checklist before expanding access." },
] satisfies { id: string; state: ProposalState; document: string }[];
const changes = ["Condensed the discussion into an executive brief.", "Grouped the follow-up actions."];

export function SummaryProposalExample() {
  const [proposals, setProposals] = useState(examples);
  const [saved, setSaved] = useState(current);
  const [reviewId, setReviewId] = useState<string>();
  const [version, setVersion] = useState<SummaryVersion>("proposed");
  const active = proposals.find(proposal => proposal.id === reviewId);
  const document = active && prepareReadingDocument(version === "proposed" ? active.document : saved);

  function finish(state?: "applied" | "discarded") {
    if (!active) return;
    if (state === "applied") setSaved(active.document);
    if (state) setProposals(previous => previous.map(proposal => proposal.id === active.id ? { ...proposal, state } : proposal));
    setReviewId(undefined);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {proposals.map(proposal => (
          <SummaryProposalCard key={proposal.id}
            state={active?.id === proposal.id && proposal.state === "draft" ? "reviewing" : proposal.state}
            changes={changes} createdAt="2026-12-09T10:00:00+08:00"
            onReview={() => { setVersion("proposed"); setReviewId(proposal.id); }} />
        ))}
      </div>
      {active && (
        <div className="space-y-4">
          <SummaryReviewToolbar version={version} setVersion={setVersion} historical={active.state !== "draft"}
            onApply={active.document === saved ? undefined : () => finish("applied")}
            onDismiss={() => finish(active.state === "draft" ? "discarded" : undefined)} />
          <SummaryPreviewNotice version={version} />
          {document && <DocumentContent document={document} />}
        </div>
      )}
    </div>
  );
}
