import { defaultMeetingDetail } from "@/data/meeting-detail";
import { preserveSummaryReferences } from "./summary-proposal";
import type { Meeting, MeetingIntent } from "@/types";

export type { MeetingIntent } from "@/types";

export function clarificationReply(meeting: Meeting) {
  const detail = meeting.detail ?? defaultMeetingDetail(meeting);
  const confirmed = detail.clarifications.filter(item => item.status === "confirmed" && item.answer?.trim());
  if (!confirmed.length) throw new Error("No confirmed clarifications");
  const plain = (value: string) => value.replace(/\s+/g, " ").replace(/[\\`*_{}\[\]()<>#+!|]/g, "\\$&");
  const lines = confirmed.map(item => "- **" + plain(item.originalValue) + "** — " + plain(item.answer ?? ""));
  return {
    content: "I prepared a revised summary using the confirmed clarification answers.",
    summaryProposal: detail.summaryDocument.trimEnd() + "\n\n## Confirmed clarification answers\n" + lines.join("\n"),
    summaryProposalChanges: confirmed.length >= 2
      ? confirmed.slice(0, 3).map(item => item.originalValue + ": " + item.answer)
      : [confirmed[0].originalValue + ": " + confirmed[0].answer, "Kept the existing summary and its source references."],
  };
}

export function meetingReply(
  meeting: Meeting,
  question: string,
  intent: MeetingIntent,
) {
  const detail = meeting.detail ?? defaultMeetingDetail(meeting);
  const matches = detail.transcript.filter((line) =>
    question
      .toLowerCase()
      .split(/\W+/)
      .some(
        (word) => word.length > 4 && line.text.toLowerCase().includes(word),
      ),
  );
  const sources = (matches.length ? matches : detail.transcript).slice(0, 2);
  const actionText = detail.actions
    .map((item) => "- " + item.title + (item.completed ? " (Complete)" : ""))
    .join("\n");
  const decisions = detail.summaryDocument
    .match(/## Key decisions\n([\s\S]*?)(?=\n## |$)/i)?.[1]
    ?.trim();
  const compact = detail.summaryDocument
    .split("\n")
    .filter((line) => line.trim() && !/^#/.test(line))
    .slice(0, 4)
    .join("\n");
  let content = meeting.summary;
  if (/follow.up|action item|outstanding/i.test(question))
    content = actionText || "This meeting has no recorded action items.";
  else if (/decision/i.test(question)) content = decisions || meeting.summary;
  else if (/concise/i.test(question)) content = compact || meeting.summary;
  else if (/brief|executive/i.test(question))
    content = meeting.summary + (decisions ? "\n\n" + decisions : "");
  else if (matches.length)
    content = matches
      .slice(0, 2)
      .map((line) => line.text)
      .join("\n\n");
  const format = /email/i.test(question) ? "Follow-up email"
    : /decision|next steps|action/i.test(question) ? "Decisions and next steps"
    : /brief|executive/i.test(question) ? "Executive brief" : "Meeting highlights";
  const takeaways = /brief|email|decision|next steps/i.test(question) ? decisions || compact : compact;
  const body = "## " + format + "\n" +
    (format === "Follow-up email" ? "Hi team,\n\nHere is the follow-up from **" + meeting.title + "**.\n\n" : "") +
    (takeaways || meeting.summary) +
    (format !== "Meeting highlights" && actionText ? "\n\n## Follow-up actions\n" + actionText : "") +
    (format === "Follow-up email" ? "\n\nThanks, everyone." : "");
  const proposal = intent === "refine-summary" ? preserveSummaryReferences(body, detail.summaryDocument) : undefined;
  return {
    content: proposal ? "I prepared a revised summary for your review." : content,
    summaryProposal: proposal,
    summaryProposalChanges: proposal ? [
      "Reorganized the summary as " + (format === "Meeting highlights" ? "meeting highlights" : "a " + format.toLowerCase()) + ".",
      format !== "Meeting highlights" && actionText
        ? "Grouped the meeting’s recorded follow-up actions."
        : "Focused the draft on key points from the saved summary.",
    ] : undefined,
    referencedSegments: sources.map((line) => ({
      meetingId: meeting.id,
      segmentId: line.id,
    })),
  };
}
