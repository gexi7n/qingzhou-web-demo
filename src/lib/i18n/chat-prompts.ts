import type { MessageKey } from "./messages";

// Keep the original mock inputs stable when designers edit the visible suggestions.
export const chatPrompts = {
  "suggestion.recentDecisions": "What were the key decisions from my recent meetings?",
  "suggestion.outstandingActions": "What are my outstanding action items?",
  "suggestion.thisWeek": "Summarize this week's meetings.",
  "suggestion.decisions": "What were the key decisions?",
  "suggestion.followUp": "What are the follow-up actions?",
  "suggestion.summarize": "Summarize this meeting",
  "suggestion.discussion": "Which points needed more discussion?",
  "suggestion.owner": "What still needs an owner?",
  "suggestion.revisit": "What should we revisit next time?",
  "suggestion.brief": "Rewrite as an executive brief",
  "suggestion.concise": "Make it more concise",
  "suggestion.nextSteps": "Focus on decisions and next steps",
  "suggestion.email": "Rewrite as a follow-up email",
  "suggestion.summarizeDecisions": "Summarize the decisions and next steps",
  "suggestion.status": "Turn the discussion into a status update",
  "suggestion.questions": "Condense the outstanding questions",
  "suggestion.conciseSummary": "Make the summary more concise",
  "suggestion.keyDecisions": "Focus on key decisions",
  "suggestion.extractActions": "Extract follow-up actions",
} as const satisfies Partial<Record<MessageKey, string>>;

export type ChatPromptId = keyof typeof chatPrompts;
