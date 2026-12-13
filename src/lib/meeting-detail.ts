import type {
  MeetingDetailRecord,
  TranscriptSegment,
} from "@/types/meeting-detail";

export function summaryPreview(document: string) {
  const first =
    document.split("\n").find((line) => line.trim() && !/^\s*#/.test(line)) ??
    document;
  return first
    .replace(/^\s*(?:[-*]|\d+\.)\s+/, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*#{1,6}\s+/, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim();
}

export function regeneratedSummary(segments: TranscriptSegment[]) {
  const discussion = segments.map((line) =>
    line.text.trim().replace(/\s+/g, " "),
  );
  const content = discussion
    .slice(1)
    .map((line) => "- " + line)
    .join("\n");
  return (
    "## Transcript recap (Mock)\n" +
    (discussion[0] ?? "No transcript content available.") +
    (content ? "\n\n## Discussion points\n" + content : "")
  );
}

export function saveTranscript(
  detail: MeetingDetailRecord,
  transcript: TranscriptSegment[],
  regenerate: boolean,
): MeetingDetailRecord {
  const updated = {
    ...detail,
    transcript,
    transcriptRevision: detail.transcriptRevision + 1,
  };
  return regenerate ? regenerateTranscriptSummary(updated) : updated;
}

export function regenerateTranscriptSummary(
  detail: MeetingDetailRecord,
): MeetingDetailRecord {
  return {
    ...detail,
    summaryDocument: regeneratedSummary(detail.transcript),
    summaryRevision: detail.summaryRevision + 1,
    summarySourceTranscriptRevision: detail.transcriptRevision,
  };
}

export function formatPlayback(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

export function citationHasCaption(label: string, startSeconds?: number) {
  return startSeconds === undefined || label.trim() !== formatPlayback(startSeconds);
}

export function segmentAt(segments: TranscriptSegment[], seconds: number) {
  return segments.find(
    (line) => seconds >= line.startSeconds && seconds < line.endSeconds,
  )?.id;
}
