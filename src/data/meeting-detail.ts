import type { Meeting } from "@/types";
import type {
  ActionItem,
  ClarificationItem,
  MeetingDetailRecord,
  MeetingSpeaker,
  TranscriptSegment,
} from "@/types/meeting-detail";
import { dateKey } from "../lib/dates";
import {
  designAssessment,
  designReport,
  designScores,
  designSummary,
  designTasks,
  designTranscript,
} from "./design-review";

export const consultants = [
  {
    id: "lisa",
    name: "Lisa",
    role: "Business Strategy",
    description: "Find trade-offs, priorities and commercial risks.",
  },
  {
    id: "wayne",
    name: "Wayne",
    role: "Meeting Efficiency",
    description: "Sharpen decisions and improve follow-through.",
  },
  {
    id: "tony",
    name: "Tony",
    role: "Scrum & Delivery",
    description: "Identify delivery blockers and ownership gaps.",
  },
  {
    id: "lee",
    name: "Lee",
    role: "Legal",
    description: "Flag commitments that may need further review.",
  },
  {
    id: "yan",
    name: "Yan",
    role: "Finance",
    description: "Review cost assumptions and budget implications.",
  },
  {
    id: "peter",
    name: "Peter",
    role: "Sales",
    description: "Surface buyer needs and next steps.",
  },
];

const roadmapSummary = `## Meeting objective
Agree on the order of release milestones and assign owners for the first customer pilot.

## Key decisions
- Limit the first rollout to the research cohort.
- Reserve the following sprint for onboarding fixes and integration feedback.
- Confirm the meaning of “Bridge” before documenting the dependency.

## Follow-up
- [Confirm the pilot cohort](#action-cohort) — Sarah Chen
- [Document the Bridge dependency](#action-dependency) — Oliver Kim`;

const roadmapTranscript = [
  "Today we need to agree on release milestones and decide who owns the pilot.",
  "Let's keep the first rollout to the research cohort. I'll confirm who’s included by the next check-in.",
  "Bridge is still a dependency for onboarding. We should document its scope before we communicate the date.",
  "We’ll reserve the following sprint for onboarding fixes and feedback from that first cohort.",
];

const roadmapTasks = [
  ["cohort", "Confirm the pilot cohort", "p1", "line-1"],
  ["dependency", "Document the Bridge dependency", "p4", "line-2"],
] as const;

export function designReviewClarifications(transcript: TranscriptSegment[]) {
  const items: ClarificationItem[] = [];
  const speaker =
    transcript.find((line) => line.id === "line-0") ?? transcript[0];
  const termSource =
    transcript.find((line) => /\bpilot\b/i.test(line.text)) ??
    transcript.find((line) =>
      /\b(?:rehearsal|release|workspace)\b/i.test(line.text),
    );
  const term =
    termSource?.text.match(/\bpilot\b/i)?.[0] ??
    termSource?.text.match(/\b(?:rehearsal|release|workspace)\b/i)?.[0];
  if (speaker)
    items.push({
      id: "design-review-speaker",
      type: "speaker",
      sourceSegmentIds: [speaker.id],
      originalValue: "Opening speaker attribution",
      status: "pending",
    });
  if (termSource && term)
    items.push({
      id: "design-review-pilot",
      type: "term",
      sourceSegmentIds: [termSource.id],
      originalValue: term,
      suggestedValues:
        term.toLowerCase() === "pilot"
          ? ["Research cohort pilot", "Internal rehearsal"]
          : undefined,
      status: "pending",
    });
  return items;
}

export function defaultMeetingDetail(meeting: Meeting): MeetingDetailRecord {
  const design = meeting.id === "meeting-1";
  const roadmap = meeting.id === "meeting-2";
  const available =
    meeting.status === "Completed" || meeting.status === "Needs Clarification";
  const speakers: MeetingSpeaker[] = meeting.participants.map((personId) => ({
    id: "speaker-" + personId,
    personId,
  }));
  if (!speakers.length || roadmap)
    speakers.push({ id: "speaker-unidentified", displayName: "Speaker 1" });
  const excerpts = available
    ? roadmap
      ? roadmapTranscript
      : [meeting.summary]
    : [];
  const duration = Math.max(0, Math.floor(meeting.minutes * 60));
  const step = Math.min(
    30,
    Math.floor(duration / Math.max(excerpts.length, 1)),
  );
  const designTimeScale = Math.min(1, duration / (45 * 60));
  const transcript =
    design && available
      ? designTranscript.map(([id, personId, start, end, text]) => ({
          id,
          speakerId:
            speakers.find((speaker) => speaker.personId === personId)?.id ??
            speakers[0].id,
          startSeconds: Math.floor(start * designTimeScale),
          endSeconds: Math.floor(end * designTimeScale),
          text,
        }))
      : excerpts.map((text, index) => ({
          id: "line-" + index,
          speakerId: roadmap
            ? [
                "speaker-p0",
                "speaker-p1",
                "speaker-unidentified",
                "speaker-p4",
              ][index]
            : speakers[index % speakers.length].id,
          startSeconds: step * index,
          endSeconds: Math.min(duration, step * (index + 1)),
          text,
        }));
  const actions: ActionItem[] = (
    design ? designTasks : roadmap ? roadmapTasks : []
  ).map(([id, title, assigneeId, sourceId], index) => {
    const due = new Date(meeting.start);
    due.setDate(due.getDate() + index + 2);
    return {
      id,
      meetingId: meeting.id,
      title,
      assigneeId,
      completed: design && index === 0,
      dueDate: dateKey(due),
      sourceSegmentIds: [sourceId],
    };
  });
  const clarify = meeting.status === "Needs Clarification";
  return {
    summaryDocument: design
      ? meeting.summary + "\n\n" + designSummary
      : roadmap
        ? meeting.summary + "\n\n" + roadmapSummary
        : meeting.summary,
    summaryRevision: 1,
    transcriptRevision: 1,
    summarySourceTranscriptRevision: 1,
    speakers,
    transcript,
    actions,
    health: available && (design || roadmap)
      ? {
          scores: design ? designScores : [3.9, 3.2, 3.5],
          assessment: design
            ? designAssessment
            : "The rollout sequence is clear. Define the outstanding dependency and confirm the pilot cohort before sharing dates.",
        }
      : undefined,
    reports: design
      ? [{
          id: "report-" + meeting.id,
          meetingId: meeting.id,
          consultantId: "wayne",
          createdAt: meeting.start,
          content: designReport,
        }]
      : [],
    clarifications: !clarify
      ? []
      : design
        ? designReviewClarifications(transcript)
        : roadmap
          ? [
              {
                id: "speaker",
                type: "speaker",
                sourceSegmentIds: ["line-2"],
                originalValue: "Speaker 1",
                status: "pending",
              },
              {
                id: "term",
                type: "term",
                sourceSegmentIds: ["line-2"],
                originalValue: "Bridge",
                suggestedValues: ["Bridge integration", "Onboarding connector"],
                status: "pending",
              },
              {
                id: "rollout-decision",
                type: "decision",
                sourceSegmentIds: ["line-1"],
                originalValue: "Which cohort did the team choose for the first rollout?",
                suggestedValues: ["Research cohort", "All customers"],
                status: "pending",
              },
            ]
          : [
              {
                id: "speaker",
                type: "speaker",
                sourceSegmentIds: ["line-0"],
                originalValue: "Speaker attribution",
                status: "pending",
              },
            ],
  };
}
