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
  source?: "demo";
}

export interface ConsultantReport {
  id: string;
  meetingId: string;
  consultantId: string;
  title?: string;
  customTitle?: string;
  content: string;
  createdAt: string;
  status?: "generating" | "ready" | "failed";
  attemptId?: string;
  generationError?: "generation" | "interrupted";
}

export interface ClarificationItem {
  id: string;
  type: "speaker" | "term" | "decision";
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
  reports?: ConsultantReport[];
  /** Legacy single-report records are migrated when the workspace is loaded. */
  report?: ConsultantReport;
  clarifications: ClarificationItem[];
}

export type MeetingTab = "summary" | "insights" | "actions" | "transcript";
