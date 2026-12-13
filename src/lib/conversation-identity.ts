import type { Conversation, ConversationContext } from "../types";

export function singleMeeting(context?: ConversationContext) {
  if ((context?.type === "meeting" || context?.type === "selected-meetings") && context.meetingIds.length === 1) {
    return context.meetingIds[0];
  }
}

export function ordinary(conversation: Conversation) {
  if (conversation.meetingIntent && conversation.meetingIntent !== "ask") return false;
  // Older mixed threads can carry a real proposal without an intent discriminator.
  return !conversation.messages.some(m => m.summaryProposal !== undefined || m.summaryProposalState !== undefined);
}

export function meetingMode(conversation: Conversation) {
  if (ordinary(conversation)) return "ask";
  return conversation.meetingIntent === "ask" ? "legacy" : conversation.meetingIntent ?? "legacy";
}

export function originMeeting(conversation: Conversation) {
  if (conversation.origin) return conversation.origin.meetingId;
  const first = conversation.messages.find(m => m.role === "user");
  return singleMeeting(first?.scopeSnapshot ?? first?.contextSnapshot ?? conversation.context);
}

export function crossedMeeting(conversation: Conversation, meetingId: string) {
  return conversation.messages.some(message => {
    if (message.role !== "user") return false;
    const snapshot = message.scopeSnapshot;
    const scope = snapshot ?? message.contextSnapshot;
    if (!scope) return false;
    if (scope.type === "all-meetings") return true;
    if (scope.type === "collection") {
      return !snapshot || snapshot.effectiveMeetingIds.some(id => id !== meetingId);
    }
    return scope.meetingIds.some(id => id !== meetingId);
  });
}

export const meetingContext = (id: string): ConversationContext => ({
  type: "meeting", meetingIds: [id], collectionIds: [],
});
