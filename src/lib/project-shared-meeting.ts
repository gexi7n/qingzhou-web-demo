import { stripDocumentNavigation } from "@/components/shared/document-editor/markdown";
import { consultantReportStatus, consultantReportTitle, meetingReports } from "@/lib/consultant-reports";
import { hasMeetingHealth } from "@/lib/meeting-health";
import { consultants } from "@/data/meeting-detail";
import type { Meeting } from "@/types";
import type { MeetingDetailRecord } from "@/types/meeting-detail";
import type { SharedMeetingSnapshot } from "./shared-meeting";

export function projectSharedMeeting(
  { title, start, minutes }: Pick<Meeting, "title" | "start" | "minutes">,
  detail: MeetingDetailRecord,
  selection: readonly string[],
  speakerName: (id: string) => string,
  personName: (id: string) => string,
  { healthAnalysis, linkTranscript = true }: {
    healthAnalysis?: SharedMeetingSnapshot["healthAnalysis"];
    linkTranscript?: boolean;
  } = {},
): SharedMeetingSnapshot {
  const snapshot: SharedMeetingSnapshot = { title, start, minutes };
  const selected = new Set(selection);
  const ids = new Set<string>();
  if (selected.has("transcript")) {
    const transcript = detail.transcript.filter(line => line.text.trim()).map(line => {
      ids.add(line.id);
      return {
        id: line.id, startSeconds: line.startSeconds, text: line.text,
        speaker: { name: speakerName(line.speakerId) },
      };
    });
    if (transcript.length) snapshot.transcript = transcript;
  }
  const visibleDocument = (markdown: string) => stripDocumentNavigation(markdown, linkTranscript ? ids : undefined);
  if (selected.has("summary")) {
    const summary = visibleDocument(detail.summaryDocument);
    if (summary) snapshot.summary = summary;
  }
  if (selected.has("health") && hasMeetingHealth(detail.health)) {
    const { scores, assessment } = detail.health;
    snapshot.health = { scores: [...scores], assessment: stripDocumentNavigation(assessment) };
    if (healthAnalysis) {
      const [returnAnalysis, consensus, decision] = healthAnalysis;
      snapshot.healthAnalysis = [stripDocumentNavigation(returnAnalysis), stripDocumentNavigation(consensus), stripDocumentNavigation(decision)];
    }
  }
  if (selected.has("actions") && detail.actions.length) {
    snapshot.actions = detail.actions.map(item => ({
      id: item.id, title: item.title, completed: item.completed, dueDate: item.dueDate,
      ...(item.description && { description: visibleDocument(item.description) }),
      ...(item.assigneeId && { assignee: { name: personName(item.assigneeId) } }),
      sourceSegmentIds: item.sourceSegmentIds.filter(id => ids.has(id)),
    }));
  }
  const reports = meetingReports(detail).flatMap(report => {
    if (!selected.has("report:" + report.id) || consultantReportStatus(report) !== "ready") return [];
    const content = visibleDocument(report.content);
    if (!content) return [];
    const consultant = consultants.find(item => item.id === report.consultantId);
    return [{
      id: report.id,
      title: consultantReportTitle(report, consultant?.role),
      consultantId: report.consultantId,
      consultantName: consultant?.name,
      consultantRole: consultant?.role,
      createdAt: report.createdAt,
      content,
    }];
  });
  if (reports.length) snapshot.reports = reports;
  return snapshot;
}
