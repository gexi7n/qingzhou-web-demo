export interface TranscriptSegment {
  id: string;
  speakerId: string;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

export interface MeetingSpeaker {
  id: string;
  personId?: string;
  displayName?: string;
}

export interface ActionItem {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  assigneeId: string | null;
  dueDate: string;
  completed: boolean;
  sourceSegmentIds: string[];
}

export interface MeetingHealth {
  scores: [number, number, number];
  assessment: string;
}

export interface ConsultantReport {
  id: string;
  meetingId: string;
  consultantId: string;
  content: string;
  createdAt: string;
}

export interface ClarificationItem {
  id: string;
  type: "speaker" | "term";
  sourceSegmentIds: string[];
  originalValue: string;
  suggestedValues?: string[];
  status: "pending" | "confirmed" | "skipped";
  answer?: string;
}

export interface MeetingDetailRecord {
  summaryDocument: string;
  summaryRevision: number;
  transcriptRevision: number;
  summarySourceTranscriptRevision: number;
  speakers: MeetingSpeaker[];
  transcript: TranscriptSegment[];
  actions: ActionItem[];
  health?: MeetingHealth;
  report?: ConsultantReport;
  clarifications: ClarificationItem[];
}

export type MeetingTab = "summary" | "insights" | "actions" | "transcript";
