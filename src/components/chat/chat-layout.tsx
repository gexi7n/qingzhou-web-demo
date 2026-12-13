"use client";
import { useRouter } from "next/navigation";
import type { ConversationContext, MeetingIntent } from "@/types";
import type { ChatSourceVisit } from "./chat-source-return";
import type { ChatPromptId } from "@/lib/i18n/chat-prompts";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

export function newChatHref() {
  return "/chat?new=" + crypto.randomUUID();
}

export type ChatRequest = { conversationId: string; userMessageId: string; question: string; intent: MeetingIntent; fromClarifications?: boolean };
type ChatStatus = { request: ChatRequest; phase: "generating" | "failed" | "stopped" };

function useHistoryState() {
  const router = useRouter();
  const [changingChat, startChatTransition] = useTransition();
  function openChat(href: string) {
    startChatTransition(() => router.push(href));
  }
  const [visit,setVisit] = useState<ChatSourceVisit | null>(null);
  const composerFocusRef = useRef<string | null>(null);
  const selectionFocusRef = useRef<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, { value: string; promptId?: ChatPromptId }>>({});
  function saveDraft(key: string, value: string, promptId?: ChatPromptId) {
    setDrafts(current => {
      const next = { ...current };
      if (value) next[key] = { value, promptId };
      else delete next[key];
      return next;
    });
  }
  const [pendingScopes, setPendingScopes] = useState<Record<string, ConversationContext>>({});
  const [listThreads, setListThreads] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, ChatStatus>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const active = timers.current;
    return () => { for (const timer of active.values()) clearTimeout(timer); };
  }, []);
  function saveScope(key: string, scope?: ConversationContext) {
    setPendingScopes(current => {
      const next = { ...current };
      if (scope) next[key] = scope;
      else delete next[key];
      return next;
    });
  }
  return { changingChat, openChat, pendingScopes, saveScope, listThreads, setListThreads, statuses, setStatuses, timers, visit,setVisit, composerFocusRef, selectionFocusRef, expanded, setExpanded, drafts, saveDraft };
}
const HistoryContext = createContext<ReturnType<typeof useHistoryState> | null>(null);
export function useChatHistory() {
  const state = useContext(HistoryContext);
  if (!state) throw new Error("Missing chat layout");
  return state;
}
export default function ChatLayout({ children }: { children: ReactNode }) {
  const state = useHistoryState();
  return <HistoryContext.Provider value={state}>{children}</HistoryContext.Provider>;
}
