"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Maximize2 } from "lucide-react";
import { useWorkspace } from "@/providers/workspace";
import { Button } from "@/components/ui/button";
import { meetingReply, type MeetingIntent } from "@/lib/meeting-reply";
import { Input } from "@/components/ui/input";
import type { ConversationContext, ChatMessage } from "@/types";
const defaultContext: ConversationContext = {
  type: "all-meetings",
  meetingIds: [],
  collectionIds: [],
};
const prompts = [
  "What were the key decisions from my recent meetings?",
  "What are my outstanding action items?",
  "Summarize this week's meetings.",
];
export function ConversationView({
  id,
  context = defaultContext,
  onCreated,
  showExpand = false,
  meetingIntent,
  onSummaryProposal,
  onTranscriptSource,
}: {
  id?: string;
  context?: ConversationContext;
  onCreated?: (id: string) => void;
  showExpand?: boolean;
  meetingIntent?: MeetingIntent;
  onSummaryProposal?: (document: string) => void;
  onTranscriptSource?: (meetingId: string, segmentId: string) => boolean;
}) {
  const { data, ready, update } = useWorkspace();
  const [active, setActive] = useState(id);
  const [input, setInput] = useState("");
  const conversation = data.conversations.find((c) => c.id === active);
  const taskMeetingId = !meetingIntent && (conversation?.meetingIntent === "refine-summary" ||
    conversation?.meetingIntent === "clarification") ? conversation.context.meetingIds[0] : undefined;
  const replyIntent = meetingIntent ?? (conversation?.meetingIntent === "ask" ? "ask" : undefined);
  const suggested =
    replyIntent === "refine-summary"
      ? [
          "Rewrite as an executive brief",
          "Make the summary more concise",
          "Focus on key decisions",
          "Extract follow-up actions",
        ]
      : replyIntent
        ? [
            "What were the key decisions?",
            "What are the follow-up actions?",
            "Summarize this meeting",
          ]
        : prompts;
  const bottom = useRef<HTMLDivElement>(null);
  const messages = conversation?.messages ?? [];
  useEffect(() => {
    if (messages.length) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  function send(text: string) {
    if (!text.trim() || !ready || taskMeetingId) return;
    const conversationId = active ?? crypto.randomUUID();
    const now = new Date().toISOString();
    update((d) => {
      const existing = d.conversations.find((c) => c.id === conversationId);
      const scope = existing?.context ?? context;
      let meetings = d.meetings.filter((m) =>
        scope.type === "meeting" || scope.type === "selected-meetings"
          ? scope.meetingIds.includes(m.id)
          : scope.type === "collection"
            ? d.memberships.some(
                (x) =>
                  x.meetingId === m.id &&
                  scope.collectionIds.includes(x.collectionId),
              )
            : true,
      );
      const scopedMeeting = replyIntent ? meetings[0] : undefined;
      if (!scopedMeeting && /action|outstanding/i.test(text))
        meetings = meetings.filter((m) => m.status === "Needs Clarification");
      if (!scopedMeeting && /week/i.test(text)) {
        const monday = new Date();
        monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
        monday.setHours(0, 0, 0, 0);
        meetings = meetings.filter((m) => new Date(m.start) >= monday);
      }
      meetings.sort((a, b) => b.start.localeCompare(a.start));
      const references = meetings.slice(0, 3);
      const message = (
        role: "user" | "assistant",
        content: string,
      ): ChatMessage => ({
        id: crypto.randomUUID(),
        role,
        content,
        createdAt: now,
        contextSnapshot: scope,
        referencedMeetingIds:
          role === "assistant" ? references.map((m) => m.id) : [],
      });
      const result =
        scopedMeeting && replyIntent
          ? meetingReply(scopedMeeting, text, replyIntent)
          : undefined;
      const added = [
        message("user", text.trim()),
        {
          ...message(
            "assistant",
            result?.content ??
              (references.length
                ? references.map((m) => m.title + "\n" + m.summary).join("\n\n")
                : "No matching meetings in this context."),
          ),
          ...result,
        },
      ];
      const next = {
        ...existing,
        id: conversationId,
        title: existing?.title ?? text.trim().slice(0, 80),
        context: scope,
        messages: [...(existing?.messages ?? []), ...added],
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      return {
        ...d,
        conversations: [
          next,
          ...d.conversations.filter((c) => c.id !== conversationId),
        ],
      };
    });
    setActive(conversationId);
    setInput("");
    if (!active) onCreated?.(conversationId);
  }
  if (ready && active && !conversation)
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Conversation not found.
      </p>
    );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {active && showExpand && (
        <Button asChild variant="ghost" size="sm" className="mb-2 self-end">
          <Link href={"/chat/" + active}>
            <Maximize2 />
            Open in AI Chats
          </Link>
        </Button>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-1">
        {(messages.length === 0 && !taskMeetingId && replyIntent !== "clarification") && (
          <div className="space-y-4 py-4">
            <h2 className="text-xl font-semibold">
              {replyIntent === "refine-summary"
                ? "Customize the summary"
                : conversation && !messages.length
                  ? "No saved messages"
                  : "What would you like to know?"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {replyIntent === "refine-summary"
                ? "Generate a proposed draft and review it before applying."
                : conversation
                  ? "This conversation has no saved messages. Start an exchange below."
                  : replyIntent
                    ? "Ask about this meeting, its decisions or its next steps."
                    : "Ask about your meetings, decisions and next steps."}
            </p>
            {suggested.map((q) => (
              <Button
                key={q}
                variant="outline"
                className="h-auto w-full justify-start py-3 text-left font-normal whitespace-normal"
                disabled={!ready}
                onClick={() => send(q)}
              >
                {q}
              </Button>
            ))}
          </div>
        )}
        <div role="log" aria-live="polite" className="space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-6 rounded-lg bg-muted p-3 text-sm"
                  : "whitespace-pre-line p-1 text-sm leading-relaxed"
              }
            >
              <strong className="mb-1 block text-xs text-muted-foreground">
                {m.role === "user" ? "You" : "Qingzhou"}
              </strong>
              {m.summaryProposal ? (
                <span className="mb-2 block text-xs font-medium text-muted-foreground">
                  Proposed summary · Demo
                </span>
              ) : null}
              <div className="whitespace-pre-wrap break-words">{m.content}</div>
              {m.summaryProposal && onSummaryProposal && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => onSummaryProposal(m.summaryProposal!)}
                >
                  Apply proposed summary
                </Button>
              )}
              {m.referencedSegments?.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.referencedSegments.map((ref, index) => (
                    <Link
                      className="text-xs underline underline-offset-2"
                      key={ref.segmentId}
                      href={
                        "/meetings/" +
                        ref.meetingId +
                        "?tab=transcript&source=" +
                        ref.segmentId
                      }
                      onNavigate={(event) => {
                        if (onTranscriptSource?.(ref.meetingId, ref.segmentId))
                          event.preventDefault();
                      }}
                    >
                      Transcript source {index + 1}
                    </Link>
                  ))}
                </div>
              ) : null}
              {m.referencedMeetingIds.length > 0 &&
                !m.referencedSegments?.length && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.referencedMeetingIds.map((ref) => datalink(ref))}
                  </div>
                )}
            </div>
          ))}
        </div>
        <div ref={bottom} />
      </div>
      {taskMeetingId ? (
        <div className="mt-4 border-t pt-4 text-sm text-muted-foreground">
          Continue this task in the meeting’s AI Assistant.{" "}
          <Link href={"/meetings/" + taskMeetingId} className="underline underline-offset-2">Open meeting</Link>
        </div>
      ) : <form
        className="mt-4 flex gap-2 border-t pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        {replyIntent ? (
          <textarea
            aria-label="Message assistant"
            className="min-w-0 flex-1 resize-y rounded-md border border-input bg-background p-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            rows={2}
            placeholder="Ask about this meeting…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229
              ) {
                event.preventDefault();
                send(input);
              }
            }}
          />
        ) : (
          <Input
            aria-label="Message assistant"
            placeholder="Ask about your meetings…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        )}
        <Button
          size="icon"
          disabled={!ready || !input.trim()}
          aria-label="Send message"
        >
          <ArrowUp />
        </Button>
      </form>}
    </div>
  );
  function datalink(ref: string) {
    const m = data.meetings.find((m) => m.id === ref);
    return m ? (
      <Link
        key={ref}
        href={"/meetings/" + ref}
        className="text-xs underline underline-offset-2"
      >
        {m.title}
      </Link>
    ) : null;
  }
}
