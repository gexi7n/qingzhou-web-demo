import type { ConsultantReportOutcome } from "./consultant-reports";

const activeAttempts = new Set<string>();
const attemptLock = (id: string) => "qingzhou.consultant-report." + id;

const demoAnalysis: Record<string, { title: string; recommendation: string }> = {
  lisa: { title: "Strategic Priorities and Trade-offs", recommendation: "Compare the documented decisions with the team's priorities and record the trade-offs behind them." },
  wayne: { title: "Decision Follow-through and Ownership", recommendation: "Record an owner and a check-in date for each decision that needs follow-through." },
  tony: { title: "Delivery Blockers and Ownership Gaps", recommendation: "Review open dependencies and assign an owner to each delivery blocker." },
  lee: { title: "Commitments That Need Review", recommendation: "List the commitments that need confirmation and flag them for a separate review." },
  yan: { title: "Cost Assumptions and Budget Implications", recommendation: "Check which decisions have cost assumptions and confirm their budget implications before committing." },
  peter: { title: "Buyer Needs and Sales Follow-up", recommendation: "Review which buyer needs the discussion addressed and assign open questions for follow-up." },
};

export function buildDemoConsultantReport({ meetingTitle, consultantId, consultantRole, assessment }: {
  meetingTitle: string;
  consultantId: string;
  consultantRole: string;
  assessment?: string;
}): Extract<ConsultantReportOutcome, { status: "ready" }> {
  const analysis = demoAnalysis[consultantId];
  const recommendation = analysis?.recommendation ??
    "Use the " + consultantRole.toLowerCase() + " lens to review the documented decisions, owners and open questions.";
  return {
    status: "ready",
    title: analysis?.title,
    content:
      "## Executive Summary\n" +
      meetingTitle +
      " reviewed concrete outcomes and follow-up from the discussion.\n\n## Key Findings\n" +
      (assessment ?? "The meeting contains decisions that can be reviewed with the team.") +
      "\n\n## Recommendations\n" + recommendation +
      "\n\n## Next Steps\nConfirm follow-up at the next team check-in.",
  };
}

export function runConsultantReportAttempt(
  id: string,
  accept: () => void,
  generate: () => ConsultantReportOutcome,
  settle: (outcome: ConsultantReportOutcome) => void,
) {
  let accepted = false;
  const run = async () => {
    if (!accepted) return;
    await new Promise<void>((resolve) => setTimeout(resolve, 650));
    settle(generate());
  };

  // Join the lock queue before publishing the record, so other tabs can
  // distinguish a live attempt from one interrupted by reload.
  const job = navigator.locks?.request(attemptLock(id), run) ?? Promise.resolve().then(run);
  activeAttempts.add(id);
  void job.catch(() => {
    if (accepted) settle({ status: "failed", generationError: "generation" });
  }).finally(() => activeAttempts.delete(id));

  accept();
  accepted = true;
}

export async function recoverConsultantReportAttempt(id: string, recover: () => void) {
  if (activeAttempts.has(id)) return;
  if (!navigator.locks) {
    recover();
    return;
  }
  try {
    await navigator.locks.request(attemptLock(id), { ifAvailable: true }, (lock) => {
      if (lock) recover();
    });
  } catch {
    if (!activeAttempts.has(id)) recover();
  }
}
