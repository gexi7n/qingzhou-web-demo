"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Maximize2 } from "lucide-react";
import { useWorkspace } from "@/providers/workspace";
import { Button } from "@/components/ui/button";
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
}: {
  id?: string;
  context?: ConversationContext;
  onCreated?: (id: string) => void;
  showExpand?: boolean;
}) {
  const { data, ready, update } = useWorkspace();
  const [active, setActive] = useState(id);
  const [input, setInput] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const conversation = data.conversations.find((c) => c.id === active);
  const messages = conversation?.messages ?? [];
  useEffect(() => {
    if (messages.length) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  function send(text: string) {
    if (!text.trim() || !ready) return;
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
      if (/action|outstanding/i.test(text))
        meetings = meetings.filter((m) => m.status === "Needs Clarification");
      if (/week/i.test(text)) {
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
      const added = [
        message("user", text.trim()),
        message(
          "assistant",
          references.length
            ? references.map((m) => m.title + "\n" + m.summary).join("\n\n")
            : "No matching meetings in this context.",
        ),
      ];
      const next = {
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
        {!messages.length && (
          <div className="space-y-4 py-4">
            <h2 className="text-xl font-semibold">
              {conversation
                ? "No saved messages"
                : "What would you like to know?"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {conversation
                ? "This conversation was imported from the previous demo. Start a new exchange below."
                : "Ask about your meetings, decisions and next steps."}
            </p>
            {prompts.map((q) => (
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
              {m.content}
              {m.referencedMeetingIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.referencedMeetingIds.map((ref) => datalink(ref))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div ref={bottom} />
      </div>
      <form
        className="mt-4 flex gap-2 border-t pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <Input
          aria-label="Message assistant"
          placeholder="Ask about your meetings…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <Button
          size="icon"
          disabled={!ready || !input.trim()}
          aria-label="Send message"
        >
          <ArrowUp />
        </Button>
      </form>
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
