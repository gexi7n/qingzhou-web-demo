"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Copy, FileText, ListChecks, LoaderCircle, MessageCircle, RefreshCw, Sparkles } from "lucide-react";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { prepareReadingDocument } from "@/components/shared/document-editor/markdown";
import type { MeetingIntent } from "@/lib/meeting-reply";

const questionSets = {
  ask: [
    ["What were the key decisions?", "What are the follow-up actions?", "Summarize this meeting"],
    ["Which points needed more discussion?", "What still needs an owner?", "What should we revisit next time?"],
  ],
  "refine-summary": [
    ["Rewrite as an executive brief", "Make it more concise", "Focus on decisions and next steps", "Rewrite as a follow-up email"],
    ["Summarize the decisions and next steps", "Turn the discussion into a status update", "Condense the outstanding questions"],
  ],
};
const questionIcons = [MessageCircle, ListChecks, FileText];

export function ChatEmptyState({ intent, onChoose }: { intent: Exclude<MeetingIntent, "clarification">; onChoose: (question: string) => void }) {
  const [setIndex, setSetIndex] = useState(0);
  const refine = intent === "refine-summary";
  const suggestionsLabel = refine ? "Suggested refinements" : "Suggested questions";
  return (
    <div className="mx-auto w-full max-w-md space-y-5 py-2">
      <div className="space-y-2 text-center">
        <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-xl bg-ai-soft-bg text-ai-soft-foreground">
          <Sparkles aria-hidden className="size-5" />
        </span>
        <h2 className="text-xl font-semibold">{refine ? "Refine your summary" : "Ask about this meeting"}</h2>
        <p className="text-sm text-muted-foreground">
          {refine ? "Shape your meeting summary around what matters most to you." : "Explore decisions, uncover insights, and find the information you need."}
        </p>
      </div>
      {refine && <p className="text-center text-xs text-muted-foreground">Your summary won&apos;t change until you approve a revision.</p>}
      <section aria-label={suggestionsLabel} className="space-y-1">
        <div className="flex items-center justify-between gap-2 pl-2">
          <h3 className="text-xs font-medium text-muted-foreground">{suggestionsLabel}</h3>
          <IconActionButton label={refine ? "Refresh suggested refinements" : "Refresh suggested questions"} onClick={() => setSetIndex(index => 1 - index)}>
            <RefreshCw aria-hidden />
          </IconActionButton>
        </div>
        <ul>
          {questionSets[intent][setIndex].map((question, index) => {
            const Icon = questionIcons[index % questionIcons.length];
            return (
              <li key={question}>
                <button type="button" className="flex w-full items-center gap-2.5 rounded-lg p-2.5 text-left text-sm font-normal hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() => onChoose(question)}>
                  <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">{question}</span>
                  <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function UserMessage({ content }: { content: string }) {
  return <div aria-label="Your message" className="ml-auto max-w-[90%] rounded-xl bg-muted p-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{content}</div>;
}

export function AssistantMessageAuthor() {
  return (
    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <Sparkles aria-hidden className="size-3.5 text-ai-soft-foreground" />
      Qingzhou
    </div>
  );
}

export function AssistantMessage({ content, children, renderReference, onCopy }: {
  content: string;
  children?: ReactNode;
  renderReference?: React.ComponentProps<typeof DocumentContent>["renderReference"];
  onCopy?: () => void;
}) {
  const document = useMemo(() => prepareReadingDocument(content), [content]);
  return (
    <article aria-label="Qingzhou response" className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
      <AssistantMessageAuthor />
      {document
        ? <DocumentContent document={document} renderReference={renderReference} />
        : <p className="text-sm leading-[1.7] whitespace-pre-wrap">{content}</p>}
      {children}
      {onCopy && <IconActionButton label="Copy response" onClick={onCopy}><Copy aria-hidden /></IconActionButton>}
    </article>
  );
}

export function ChatGenerationStatus({ status, onRetry, generatingText = "Generating response…" }: {
  generatingText?: string;
  status: "generating" | "failed" | "stopped";
  onRetry?: () => void;
}) {
  if (status === "generating") {
    return <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" /> {generatingText}
    </p>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role={status === "failed" ? "alert" : "status"} className={status === "failed" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {status === "failed" ? "Could not generate a response." : "Response stopped."}
      </p>
      {onRetry && <IconActionButton label="Retry response" onClick={onRetry}><RefreshCw aria-hidden /></IconActionButton>}
    </div>
  );
}
