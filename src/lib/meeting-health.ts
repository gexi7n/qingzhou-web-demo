import type { MeetingDetailRecord, MeetingHealth } from "../types/meeting-detail";

export const meetingHealthMaxScore = 5;
export type MeetingHealthRequestState = "generating" | "failed";
export type MeetingHealthStatus = "ready" | "pending" | "unavailable" | MeetingHealthRequestState;

export function isMeetingHealthScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= meetingHealthMaxScore;
}

export function hasMeetingHealth(health: MeetingHealth | undefined): health is MeetingHealth {
  return Array.isArray(health?.scores) && health.scores.some(isMeetingHealthScore);
}

export function hasHealthTranscript(detail: MeetingDetailRecord) {
  return detail.transcript.some((segment) => segment.text.trim().length > 0);
}

export function meetingHealthStatus(detail: MeetingDetailRecord, request?: MeetingHealthRequestState): MeetingHealthStatus {
  if (hasMeetingHealth(detail.health)) return "ready";
  if (!hasHealthTranscript(detail)) return "unavailable";
  return request ?? "pending";
}
