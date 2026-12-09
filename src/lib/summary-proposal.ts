import type { ChatMessage } from "../types";

export type ProposalState = NonNullable<ChatMessage["summaryProposalState"]>;

export function isDraftProposal(message: ChatMessage) {
  return Boolean(message.summaryProposal) && (message.summaryProposalState ?? "draft") === "draft";
}

export function preserveSummaryReferences(document: string, current: string) {
  const references = /\[(?:\\.|[^\]\\\n])+\]\(#(?:transcript|action)-[^\s)]+\)/g;
  const present = new Set(document.match(references));
  const missing = [...new Set(current.match(references))].filter(reference => !present.has(reference));
  return missing.length
    ? document.trimEnd() + "\n\n## References from the saved summary\n" + missing.map(reference => "- " + reference).join("\n")
    : document;
}
