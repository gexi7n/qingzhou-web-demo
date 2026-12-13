"use client";

import { useChatHistory, type ChatRequest } from "@/components/chat/chat-layout";
import { crossedMeeting, meetingContext, ordinary, originMeeting } from "@/lib/conversation-identity";
import { resolveScope } from "@/lib/chat-scope";
import { chatPrompts, type ChatPromptId } from "@/lib/i18n/chat-prompts";
import { useLocale } from "@/providers/locale";
import { Fragment, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { ChatComposer } from "@/components/chat/chat-composer";
import { AssistantMessage, ChatEmptyState, ChatGenerationStatus, UserMessage } from "@/components/chat/chat-content";
import { SourceCitation, type CitationSource } from "@/components/meetings/detail/source-citation";
import { internalReference } from "@/components/shared/document-editor/markdown";
import { SummaryProposalCard } from "@/components/meetings/detail/summary-proposal";
import { isDraftProposal } from "@/lib/summary-proposal";
import { formatPlayback } from "@/lib/meeting-detail";
import { clarificationReply, meetingReply, type MeetingIntent } from "@/lib/meeting-reply";
import { useWorkspace } from "@/providers/workspace";
import type { ChatMessage, Conversation, ConversationContext } from "@/types";
import { assistantConversationClass, type AssistantContext } from "./meeting-assistant-panel";

const placeholders = {
  ask: "assistant.askPlaceholder",
  "refine-summary": "assistant.refinePlaceholder",
  clarification: "assistant.clarificationPlaceholder",
} as const satisfies Record<MeetingIntent, string>;

export type MeetingChatDraft = { text: string; promptId?: ChatPromptId };

export function useMeetingChat(meetingId: string) {
  const { ready, update } = useWorkspace();
  const { statuses, setStatuses, timers } = useChatHistory();

  function eligible(c: Conversation, intent: MeetingIntent) {
    if (intent === "ask") return ordinary(c) && originMeeting(c) === meetingId && !crossedMeeting(c, meetingId);
    return c.meetingIntent === intent && c.context.type === "meeting" && c.context.meetingIds[0] === meetingId;
  }

  function generate(request: ChatRequest) {
    const { conversationId, intent } = request;
    if (timers.current.has(conversationId)) return;
    setStatuses(previous => ({ ...previous, [conversationId]: { request, phase: "generating" } }));
    timers.current.set(conversationId, setTimeout(() => {
      timers.current.delete(conversationId);
      try {
        if (!navigator.onLine) throw new Error("Offline");
        update(workspace => {
          const meeting = workspace.meetings.find(item => item.id === meetingId);
          if (!meeting || !workspace.conversations.some(conversation =>
            conversation.id === conversationId && eligible(conversation, intent) && conversation.messages.at(-1)?.id === request.userMessageId)) return workspace;
          const result = request.fromClarifications ? clarificationReply(meeting) : meetingReply(meeting, request.question, request.intent);
          return {
            ...workspace,
            conversations: workspace.conversations.map(conversation => {
              if (!eligible(conversation, intent)) return conversation;
              const messages: ChatMessage[] = result.summaryProposal
                ? conversation.messages.map(message =>
                    isDraftProposal(message) ? { ...message, summaryProposalState: "superseded" } : message)
                : conversation.messages;
              if (conversation.id !== conversationId) return messages === conversation.messages ? conversation : { ...conversation, messages };
              const now = new Date().toISOString();
              const response: ChatMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                createdAt: now,
                contextSnapshot: conversation.messages.at(-1)!.contextSnapshot,
                ...(intent === "ask" && { scopeSnapshot: conversation.messages.at(-1)!.scopeSnapshot }),
                referencedMeetingIds: [meetingId],
                ...result,
              };
              return { ...conversation, messages: [...messages, response], updatedAt: now };
            }),
          };
        });
        setStatuses(previous => {
          const next = { ...previous };
          delete next[conversationId];
          return next;
        });
      } catch {
        setStatuses(previous => ({ ...previous, [conversationId]: { request, phase: "failed" } }));
      }
    }, 900));
  }

  function send(value: string, intent: MeetingIntent, existing?: Conversation, options: { fromClarifications?: boolean; promptId?: ChatPromptId } = {}) {
    const question = value.trim();
    if (!question || !ready || (existing && !eligible(existing, intent))) return;
    const conversationId = existing?.id ?? crypto.randomUUID();
    if (timers.current.has(conversationId)) return;
    const context: ConversationContext = meetingContext(meetingId);
    const now = new Date().toISOString();
    const message: ChatMessage = {
      id: crypto.randomUUID(), role: "user", content: question, createdAt: now,
      contextSnapshot: context, referencedMeetingIds: [],
    };
    let appended = false;
    update(workspace => {
      const saved = workspace.conversations.find(item => item.id === conversationId);
      if (existing && (!saved || !eligible(saved, intent))) return workspace;
      if (intent === "ask") {
        message.scopeSnapshot = resolveScope(workspace, context, new Date(now));
        if (!message.scopeSnapshot.effectiveCount) return workspace;
      }
      appended = true;
      return {
        ...workspace,
        conversations: [
          {
            ...saved, ...(intent === "ask" && {origin: saved?.origin ?? { entry: saved ? "legacy" as const : "meeting" as const, meetingId }}),
            id: conversationId, title: saved?.title ?? question.slice(0, 80),
            context, meetingIntent: saved ? saved.meetingIntent : intent, messages: [...(saved?.messages ?? []), message],
            createdAt: saved?.createdAt ?? now, updatedAt: now,
          },
          ...workspace.conversations.filter(item => item.id !== conversationId),
        ],
      };
    });
    if (!appended) return;
    generate({ conversationId, userMessageId: message.id, question: options.promptId ? chatPrompts[options.promptId] : question, intent, fromClarifications: options.fromClarifications });
    return conversationId;
  }

  return {
    statuses,
    send,
    stop: (id: string) => {
      const timer = timers.current.get(id);
      const status = statuses[id];
      if (timer === undefined || !status) return;
      clearTimeout(timer);
      timers.current.delete(id);
      setStatuses(previous => ({ ...previous, [id]: { ...status, phase: "stopped" } }));
    },
    retry: (id: string) => {
      const status = statuses[id];
      if (status && status.phase !== "generating") generate(status.request);
    },
  };
}

export function MeetingChat({ chat, conversation, intent, draft, setDraft, onSelectChat, contextContent,
  scrollPositions, resolveSource, onSource, onSummaryProposal, reviewingId, notify,
}: {
  chat: ReturnType<typeof useMeetingChat>;
  conversation?: Conversation;
  intent: AssistantContext;
  draft: MeetingChatDraft;
  setDraft: (draft: MeetingChatDraft) => void;
  onSelectChat: (id: string) => void;
  contextContent?: ReactNode;
  scrollPositions: RefObject<Map<string, number>>;
  resolveSource: (id: string) => CitationSource | undefined;
  onSource: (id: string) => void;
  onSummaryProposal: (id: string) => void;
  reviewingId?: string;
  notify: (message: string) => void;
}) {
  const { t } = useLocale();
  const { ready } = useWorkspace();
  const input = useRef<HTMLTextAreaElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const key = conversation?.id ?? intent + ":empty";
  const messages = conversation?.messages ?? [];
  const status = conversation && chat.statuses[conversation.id];
  const firstLayout = useRef(true);
  const showIntro = messages.length === 0 && (intent === "ask" || intent === "refine-summary");
  useLayoutEffect(() => {
    const region = scroll.current;
    if (!region) return;
    if (firstLayout.current) {
      const saved = scrollPositions.current.get(key);
      region.scrollTop = saved ?? (messages.length && intent !== "clarification" ? region.scrollHeight : 0);
    } else {
      region.scrollTop = region.scrollHeight;
    }
    firstLayout.current = false;
  }, [intent, key, messages.length, scrollPositions, status?.phase]);

  function send() {
    if (intent === "legacy") return;
    const id = chat.send(draft.text, intent, conversation, { promptId: draft.promptId });
    if (!id) return;
    setDraft({ text: "" });
    onSelectChat(id);
  }

  function citation(id: string, label: string) {
    const source = resolveSource(id);
    return <SourceCitation label={label} source={source} onNavigate={() => onSource(id)} />;
  }

  function sourcesFor(message: ChatMessage) {
    const meetingId = conversation && originMeeting(conversation);
    const refs = [...(message.referencedSegments ?? []), ...(message.claimSources ?? []).flatMap(c => c.sources)];
    return [...new Set(refs.flatMap(ref => ref.meetingId === meetingId && ref.segmentId && resolveSource(ref.segmentId) ? [ref.segmentId] : []))];
  }
  function sourceLinks(message: ChatMessage) {
    const ids = sourcesFor(message);
    if (ids.length) return <div className="flex flex-wrap gap-2">
      {ids.map((id,index) => <span key={id}>{citation(id,t("assistant.transcriptSource",{number:index+1}))}</span>)}
    </div>;
    const id = conversation && originMeeting(conversation);
    return id && message.referencedMeetingIds.includes(id) ?
      <Link href={"/meetings/"+id} className="text-xs underline underline-offset-2">{t("assistant.viewMeeting")}</Link> : null;
  }

  async function copyResponse(content: string) {
    const readable = content.replace(/\[([^\]]+)\]\(#(transcript|action)-([^\s)]+)\)/g, (_link, label, kind, id) => {
      const source = kind === "transcript" && resolveSource(id);
      return source ? "[" + formatPlayback(source.startSeconds) + "]" : label;
    });
    try {
      await navigator.clipboard.writeText(readable);
      notify(t("assistant.copied"));
    } catch {
      notify(t("assistant.copyFailed"));
    }
  }

  return (
    <>
      <div ref={scroll} role="region" aria-label={t("assistant.conversation")} tabIndex={0}
        className={assistantConversationClass}
        onScroll={event => scrollPositions.current.set(key, event.currentTarget.scrollTop)}>
        {showIntro && (
          <div className="flex min-h-full items-center">
            <ChatEmptyState key={intent} intent={intent === "refine-summary" ? intent : "ask"} onChoose={(text, promptId) => {
              setDraft({ text, promptId });
              input.current?.focus({ preventScroll: true });
            }} />
          </div>
        )}
        <div role="log" aria-live="polite" className="space-y-4">
          {contextContent}
          {messages.map(message => <Fragment key={message.id}>{message.role === "user"
            ? <UserMessage key={message.id} content={message.content} />
            : message.summaryProposal || message.summaryProposalState ? (
              <AssistantMessage key={message.id} content={message.content}>
                <SummaryProposalCard state={reviewingId === message.id && isDraftProposal(message) ? "reviewing" : message.summaryProposalState ?? "draft"}
                  createdAt={message.createdAt} changes={message.summaryProposalChanges}
                  onReview={message.summaryProposal?.trim() ? () => onSummaryProposal(message.id) : undefined} />
              </AssistantMessage>
            ) : (
              <AssistantMessage key={message.id} content={message.content} onCopy={() => void copyResponse(message.content)}
                renderReference={reference => {
                  const target = internalReference.exec(reference.href);
                  return target?.[1] === "transcript" ? citation(target[2], reference.label) : reference.label;
                }}>
                {sourceLinks(message)}
              </AssistantMessage>
            )}
          </Fragment>)}
          {status && <ChatGenerationStatus status={status.phase} generatingText={status.request.intent === "refine-summary" || status.request.fromClarifications ? t("proposal.preparing") : undefined} onRetry={() => {
            chat.retry(status.request.conversationId);
            input.current?.focus({ preventScroll: true });
          }} />}
        </div>
      </div>
      {intent === "legacy" ? (
        <p className="px-5 pb-4 text-xs text-muted-foreground">{t("assistant.legacyHint")}</p>
      ) : <ChatComposer input={input} value={draft.text} onChange={text => setDraft({ text })} onSend={send}
        onStop={status?.phase === "generating" ? () => {
          chat.stop(status.request.conversationId);
          input.current?.focus({ preventScroll: true });
        } : undefined}
        disabled={!ready || status?.phase === "generating"}
        placeholder={t(placeholders[intent])} context={intent} />}
    </>
  );
}
