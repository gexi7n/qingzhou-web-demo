import type { MeetingDetailRecord } from "./meeting-detail";

export const statuses = [
  "Completed",
  "Needs Clarification",
  "Processing",
  "Failed",
] as const;
export type MeetingStatus = (typeof statuses)[number];
export interface Participant {
  id: string;
  name: string;
  tone: number;
}
export interface Folder {
  id: string;
  name: string;
  tone: number;
}
export interface Chat {
  id: string;
  title: string;
}
export interface User {
  name: string;
  initials: string;
  plan: string;
}
export interface Meeting {
  id: string;
  title: string;
  start: string;
  minutes: number;
  summary: string;
  participants: string[];
  folderId?: string | null;
  isFavorite?: boolean;
  entityIds?: string[];
  status: MeetingStatus;
  detail?: MeetingDetailRecord;
}
export interface Workspace {
  meetings: Meeting[];
  folders: Folder[];
}

export interface Collection extends Folder {
  description: string;
  coverType: "preset" | "upload";
  cover: string;
  createdAt: string;
  updatedAt: string;
}
export interface CollectionMembership {
  collectionId: string;
  meetingId: string;
  addedAt: string;
}
export interface Person extends Participant {
  organization?: string;
  role?: string;
  aliases: string[];
  avatar: string | null;
  mergedIntoId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface Entity {
  id: string;
  name: string;
  type: string;
  aliases: string[];
  description: string;
  mergedIntoId: string | null;
  createdAt: string;
  updatedAt: string;
}
export type TimeRange = { type: "all" | "today" | "last7" | "last30" | "week" | "month" } |
  { type: "custom"; from: string; to: string };
export interface ScopeSnapshot extends ConversationContext {
  timeRange: TimeRange;
  startsAt: string | null;
  endsBefore: string | null;
  timeZone: string;
  effectiveMeetingIds: string[];
  effectiveCount: number;
  missingIds: string[];
  labels: (string | null)[];
}
export interface ConversationContext {
  timeRange?: TimeRange;
  type: "all-meetings" | "meeting" | "collection" | "selected-meetings";
  meetingIds: string[];
  collectionIds: string[];
}
export interface ChatEvidence { meetingId: string; segmentId?: string }
export interface ChatMessage {
  scopeSnapshot?: ScopeSnapshot;
  claimSources?: { block: number; sources: ChatEvidence[] }[];
  feedback?: "up" | "down";
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  contextSnapshot: ConversationContext;
  referencedMeetingIds: string[];
  referencedSegments?: { meetingId: string; segmentId: string }[];
  summaryProposal?: string;
  summaryProposalState?: "draft" | "applied" | "discarded" | "superseded";
  summaryProposalChanges?: string[];
}
export interface Conversation {
  origin?: { entry: "meeting" | "list" | "global" | "legacy"; meetingId?: string };
  id: string;
  meetingIntent?: MeetingIntent;
  title: string;
  context: ConversationContext;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}
export type MeetingIntent = "ask" | "clarification" | "refine-summary";
export interface Subscription {
  plan: "free" | "pro";
  billingPeriodStart: string;
  billingPeriodEnd: string;
  monthlyQuotaMinutes: number;
  usedMinutes: number;
  nextResetAt: string;
  expiresAt: string;
}
export interface WeeklyReport {
  id: string;
  title: string;
  start: string;
  end: string;
}
export interface WorkspaceV2 extends Pick<Workspace, "meetings"> {
  version: 2;
  chineseReviewSeeded?: boolean;
  demoDataVersion?: 1;
  collections: Collection[];
  memberships: CollectionMembership[];
  people: Person[];
  entities: Entity[];
  conversations: Conversation[];
  subscription: Subscription;
  reports: WeeklyReport[];
}
