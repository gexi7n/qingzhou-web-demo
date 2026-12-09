import { projectSharedMeeting } from "@/lib/project-shared-meeting";
import type { ConsultantReport, MeetingDetailRecord } from "@/types/meeting-detail";

export const sharedDemoMeeting = {
  id: "gallery-share",
  title: "Pilot planning workshop and cross-functional launch readiness review",
  start: "2026-12-09T10:30:00+08:00",
  minutes: 42,
};
const followUps = [
  ["Release readiness", "The delivery team will review blockers before inviting the first cohort."],
  ["Accessibility review", "Check the core tasks with keyboard navigation and screen readers."],
  ["Feedback cadence", "The research team will gather feedback and summarize recurring issues."],
  ["Follow-up owners", "Confirm owners for the next milestone and record the decision at the follow-up review."],
];

export const sharedDemoDetail: MeetingDetailRecord = {
  summaryDocument: "## Pilot scope\n\nThe research cohort will be first to use the pilot build. [Original statement](#transcript-pilot).\n\n" +
    followUps.map(([heading, text]) => "## " + heading + "\n\n" + text).join("\n\n"),
  summaryRevision: 1,
  transcriptRevision: 1,
  summarySourceTranscriptRevision: 1,
  speakers: [{ id: "jordan", displayName: "Jordan" }, { id: "maya", displayName: "Maya" }],
  transcript: [
    ...Array.from({ length: 18 }, (_, index) => ({
      id: "update-" + index, speakerId: index % 2 === 0 ? "jordan" : "maya",
      startSeconds: index * 12, endSeconds: index * 12 + 9,
      text: followUps[index % followUps.length][1],
    })),
    { id: "pilot", speakerId: "jordan", startSeconds: 228, endSeconds: 235, text: "Let the research cohort try the pilot on Tuesday." },
  ],
  health: { scores: [4, 4.5, 4], assessment: "The group agreed on a clear first milestone." },
  actions: [
    { id: "criteria", meetingId: sharedDemoMeeting.id, title: "Confirm the launch criteria",
      description: "Check coverage for the research cohort.", assigneeId: "jordan",
      dueDate: "2026-12-12", completed: false, sourceSegmentIds: ["pilot"] },
    { id: "cutoff", meetingId: sharedDemoMeeting.id, title: "Approve the feedback cutoff",
      assigneeId: "maya", dueDate: "2026-12-13", completed: true, sourceSegmentIds: [] },
  ],
  clarifications: [],
  reports: ([
    { id: "readiness", title: "Pilot readiness", consultantId: "tony", content: "## Launch criteria\n\nReview launch criteria before expanding access. [Decision](#transcript-pilot)", status: "ready" },
    { id: "research", title: "Research follow-up", consultantId: "lisa", content: "Confirm the feedback cadence with the first cohort.", status: "ready" },
    { id: "pending", title: "Rollout risks", consultantId: "tony", content: "", status: "generating" },
    { id: "failed", title: "Interview themes", consultantId: "lisa", content: "", status: "failed" },
  ] satisfies Omit<ConsultantReport, "meetingId" | "createdAt">[]).map(report => ({
    ...report, meetingId: sharedDemoMeeting.id, createdAt: sharedDemoMeeting.start,
  })),
};

export const sharedDemoPersonName = (id: string) => id === "maya" ? "Maya" : "Jordan";

export const sharedDemoSamples = [
  { id: "summary", label: "Summary only", selection: ["summary"] },
  { id: "all", label: "Multiple content tabs", selection: ["summary", "health", "report:readiness", "report:research", "actions", "transcript"] },
  { id: "health", label: "Meeting Health only", selection: ["health"] },
  { id: "reports", label: "Consultant Reports only", selection: ["report:readiness", "report:research"] },
  { id: "actions", label: "Read-only Action Items", selection: ["actions"] },
  { id: "transcript", label: "Shared Transcript", selection: ["transcript"] },
  { id: "unavailable", label: "Unavailable link", selection: [] },
];

export function sharedDemoSnapshot(sample: string) {
  const variant = sharedDemoSamples.find(item => item.id === sample);
  return variant?.selection.length
    ? projectSharedMeeting(sharedDemoMeeting, sharedDemoDetail, variant.selection, sharedDemoPersonName, sharedDemoPersonName)
    : null;
}
