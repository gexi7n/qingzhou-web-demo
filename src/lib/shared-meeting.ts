import type { Meeting } from "@/types";
import type { ActionItem, MeetingHealth } from "@/types/meeting-detail";

export type SharedAction = Pick<ActionItem, "id" | "title" | "description" | "completed" | "dueDate" | "sourceSegmentIds"> & {
  assignee?: { name: string };
};
export type SharedTranscriptSegment = { id: string; startSeconds: number; text: string; speaker: { name: string } };
export type SharedReport = {
  id: string;
  title: string;
  consultantId: string;
  consultantName?: string;
  consultantRole?: string;
  createdAt: string;
  content: string;
};

export type SharedMeetingSnapshot = Pick<Meeting, "title" | "start" | "minutes"> & {
  summary?: string;
  health?: MeetingHealth;
  healthAnalysis?: readonly [string, string, string];
  reports?: SharedReport[];
  actions?: SharedAction[];
  transcript?: SharedTranscriptSegment[];
};

const views = [
  { id: "summary", label: "Summary" },
  { id: "insights", label: "Insights" },
  { id: "actions", label: "Action Items" },
  { id: "transcript", label: "Transcript" },
] as const;

export function sharedMeetingViews(meeting: SharedMeetingSnapshot) {
  const visible = {
    summary: !!meeting.summary,
    insights: !!(meeting.health || meeting.reports?.length),
    actions: !!meeting.actions?.length,
    transcript: !!meeting.transcript?.length,
  };
  return views.filter(view => visible[view.id]);
}

export const sharedMeetingDemoPath = "/shared-meeting/demo";
export const sharedMeetingKeyPrefix = "qingzhou.demo-share.v1:";

export type SharedMeetingDemoRecord = { ids: string[]; token?: string; snapshot?: SharedMeetingSnapshot };

export function parseSharedMeetingRecord(raw: string | null): SharedMeetingDemoRecord | null {
  try {
    const stored = JSON.parse(raw ?? "null");
    const ids = Array.isArray(stored) ? stored : stored?.ids;
    if (!Array.isArray(ids) || !ids.every(id => typeof id === "string")) return null;
    const snapshot = stored.snapshot;
    if (typeof stored.token !== "string" || !snapshot || typeof snapshot.title !== "string" ||
      !Number.isFinite(Date.parse(snapshot.start)) || !Number.isFinite(snapshot.minutes) ||
      (snapshot.summary !== undefined && typeof snapshot.summary !== "string") ||
      (snapshot.reports !== undefined && (!Array.isArray(snapshot.reports) ||
        snapshot.reports.some((report: SharedReport) => typeof report?.content !== "string"))) ||
      (snapshot.actions !== undefined && (!Array.isArray(snapshot.actions) ||
        snapshot.actions.some((item: SharedAction) => !Array.isArray(item?.sourceSegmentIds)))) ||
      (snapshot.transcript !== undefined && (!Array.isArray(snapshot.transcript) ||
        snapshot.transcript.some((segment: SharedTranscriptSegment) => typeof segment?.speaker?.name !== "string" || typeof segment.text !== "string"))) ||
      (snapshot.healthAnalysis !== undefined && (!Array.isArray(snapshot.healthAnalysis) ||
        snapshot.healthAnalysis.length !== 3 || !snapshot.healthAnalysis.every((line: unknown) => typeof line === "string"))) ||
      (snapshot.health !== undefined && !Array.isArray(snapshot.health?.scores))) return { ids };
    return { ids, token: stored.token, snapshot };
  } catch {
    return null;
  }
}

export function sharedMeetingDemoLink(origin: string, meetingId: string, token: string) {
  const fragment = new URLSearchParams({ meeting: meetingId, token });
  return origin + sharedMeetingDemoPath + "?sample=local#" + fragment.toString();
}
