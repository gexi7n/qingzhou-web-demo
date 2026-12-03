import { defaultMeetingDetail } from "@/data/meeting-detail";
import type { Meeting } from "@/types";

export type MeetingIntent = "ask" | "clarify" | "customize";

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
  const proposal =
    intent === "customize"
      ? "## " +
        (/action|follow.up/i.test(question)
          ? "Follow-up actions"
          : /decision/i.test(question)
            ? "Key decisions"
            : "Meeting brief") +
        "\n" +
        content
      : undefined;
  return {
    content: proposal ?? content,
    summaryProposal: proposal,
    referencedSegments: sources.map((line) => ({
      meetingId: meeting.id,
      segmentId: line.id,
    })),
  };
}
