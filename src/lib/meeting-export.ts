import { documentTranscriptReferenceIds, markdownToPlainText, stripDocumentNavigation } from "@/components/shared/document-editor/markdown";
import { meetingDateTimeLabel } from "@/lib/dates";
import { formatPlayback } from "@/lib/meeting-detail";
import { isMeetingHealthScore, meetingHealthMaxScore } from "@/lib/meeting-health";
import { projectSharedMeeting } from "@/lib/project-shared-meeting";
import type { SharedMeetingSnapshot } from "@/lib/shared-meeting";
import type { Meeting } from "@/types";
import type { MeetingDetailRecord } from "@/types/meeting-detail";

export type ExportScope = { kind: "meeting" | "summary" | "transcript" } | { kind: "report"; reportId: string };
export type ExportFormat = "pdf" | "docx" | "md" | "txt";
export type DownloadFormat = Extract<ExportFormat, "md" | "txt">;
export type ExportSection = {
  title: string;
  content: string;
  timestamps: string[];
  transcript?: NonNullable<SharedMeetingSnapshot["transcript"]>;
  reports?: { title: string; content: string; timestamps: string[] }[];
};

const metricLabels = ["Meeting Return", "Consensus Quality", "Decision Quality"];

export function exportMeetingSections(
  meeting: Pick<Meeting, "title" | "start" | "minutes">,
  detail: MeetingDetailRecord,
  ids: string[],
  speakerName: (id: string) => string,
  personName: (id: string) => string,
  healthAnalysis?: SharedMeetingSnapshot["healthAnalysis"],
): ExportSection[] {
  // Only the chosen sections are projected. The timestamp lookup never reads
  // segment prose into an export that excludes Transcript.
  const snapshot = projectSharedMeeting(meeting, detail, ids, speakerName, personName, { healthAnalysis, linkTranscript: false });
  const timeById = new Map(detail.transcript.filter(segment =>
    Number.isFinite(segment.startSeconds) && segment.startSeconds >= 0,
  ).map(segment => [segment.id, formatPlayback(segment.startSeconds)]));
  const timestamps = (references: string[]) => [...new Set(references.flatMap(id => timeById.get(id) ?? []))];
  const sections: ExportSection[] = [];
  if (snapshot.summary) {
    sections.push({ title: "Summary", content: snapshot.summary, timestamps: timestamps(documentTranscriptReferenceIds(detail.summaryDocument)) });
  }
  if (snapshot.health) {
    const { scores, assessment } = snapshot.health;
    const metrics = scores.map((score, index) => {
      const label = metricLabels[index];
      const value = isMeetingHealthScore(score) ? score + " / " + meetingHealthMaxScore : "Unavailable";
      return "- " + label + ": " + value + (snapshot.healthAnalysis?.[index] ? " — " + snapshot.healthAnalysis[index] : "");
    });
    sections.push({
      title: "Meeting Health", content: [...metrics, "", assessment].join("\n"),
      timestamps: timestamps([detail.health?.assessment ?? "", ...(healthAnalysis ?? [])].flatMap(documentTranscriptReferenceIds)),
    });
  }
  if (snapshot.reports?.length) {
    const originalReports = detail.reports ?? (detail.report ? [detail.report] : []);
    sections.push({
      title: "Consultant Reports", content: "", timestamps: [],
      reports: snapshot.reports.map(report => ({
        title: report.title, content: report.content,
        timestamps: timestamps(documentTranscriptReferenceIds(originalReports.find(original => original.id === report.id)?.content ?? "")),
      })),
    });
  }
  if (snapshot.actions?.length) {
    const actionText = snapshot.actions.map(item => [
      "- " + (item.completed ? "Completed" : "Open") + ": " + item.title +
        (item.assignee ? " — " + item.assignee.name : "") + (item.dueDate ? " · Due " + item.dueDate : ""),
      item.description ? "  " + item.description.replaceAll("\n", "\n  ") : "",
    ].filter(Boolean).join("\n")).join("\n");
    sections.push({
      title: "Action Items", content: actionText,
      timestamps: timestamps(detail.actions.flatMap(item => [...item.sourceSegmentIds, ...documentTranscriptReferenceIds(item.description ?? "")])),
    });
  }
  if (snapshot.transcript?.length) {
    sections.push({
      title: "Transcript", content: "", transcript: snapshot.transcript,
      timestamps: timestamps(snapshot.transcript.map(segment => segment.id)),
    });
  }
  return sections;
}

export function exportFileName(value: string, format: ExportFormat) {
  const base = value.trim().replace(/(?:\.(?:pdf|docx|md|txt))+$/iu, "").trim()
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, "-").replace(/[. ]+$/u, "");
  return base ? base + "." + format : "";
}

export function exportDocument(
  meeting: Pick<Meeting, "title" | "start" | "minutes">,
  sections: ExportSection[],
  { format, details, sourceTimes }: { format: ExportFormat; details: boolean; sourceTimes: boolean },
) {
  const heading = (value: string) => value.replace(/\s+/gu, " ").replace(/[\\\[\]<>]/gu, "\\$&");
  const timeList = (values: string[]) => sourceTimes && values.length ? "Source timestamps: " + values.join(", ") : "";
  const content = sections.map(section => [
    "## " + heading(section.title),
    section.content,
    section.reports?.map(report => [
      "### " + heading(report.title), report.content, timeList(report.timestamps),
    ].filter(Boolean).join("\n\n")).join("\n\n"),
    section.transcript?.map(segment =>
      (sourceTimes && Number.isFinite(segment.startSeconds) && segment.startSeconds >= 0 ? "[" + formatPlayback(segment.startSeconds) + "] " : "") +
      segment.speaker.name + ": " + segment.text,
    ).join("\n\n"),
    !section.transcript && timeList(section.timestamps),
  ].filter(Boolean).join("\n\n")).join("\n\n");
  const body = details ? "# " + heading(meeting.title) + "\n\n" +
    meetingDateTimeLabel(meeting.start) + " · " + meeting.minutes + " min\n\n" + content : content;
  const clean = stripDocumentNavigation(body);
  return format === "txt" ? markdownToPlainText(clean) : clean;
}

export function downloadMeetingExport(name: string, content: string, format: DownloadFormat) {
  const type = format === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
  const url = URL.createObjectURL(new Blob([content], { type }));
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
