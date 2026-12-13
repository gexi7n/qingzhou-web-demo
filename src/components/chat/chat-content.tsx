"use client";

import type { ChatPromptId } from "@/lib/i18n/chat-prompts";
import { useLocale } from "@/providers/locale";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Copy, FileText, ListChecks, LoaderCircle, MessageCircle, RefreshCw, Sparkles } from "lucide-react";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { prepareReadingDocument } from "@/components/shared/document-editor/markdown";
import type { MeetingIntent } from "@/lib/meeting-reply";

const questionSets = {
  ask: [
    ["suggestion.decisions", "suggestion.followUp", "suggestion.summarize"],
    ["suggestion.discussion", "suggestion.owner", "suggestion.revisit"],
  ],
  "refine-summary": [
    ["suggestion.brief", "suggestion.concise", "suggestion.nextSteps", "suggestion.email"],
    ["suggestion.summarizeDecisions", "suggestion.status", "suggestion.questions"],
  ],
} as const;
const questionIcons = [MessageCircle, ListChecks, FileText];

export function SuggestedQuestions({ questions, onChoose }: {
  questions: readonly ChatPromptId[];
  onChoose: (text: string, id: ChatPromptId) => void;
}) {
  const { t } = useLocale();
  return (
        <ul>
          {questions.map((question, index) => {
            const Icon = questionIcons[index % questionIcons.length];
            return (
              <li key={question}>
                <button type="button" className="flex w-full items-center gap-2.5 rounded-lg p-2.5 text-left text-sm font-normal hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() => onChoose(t(question), question)}>
                  <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">{t(question)}</span>
                  <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ul>
  );
}

export function ChatEmptyState({ intent, onChoose }: { intent: Exclude<MeetingIntent, "clarification">; onChoose: (question: string, promptId: ChatPromptId) => void }) {
  const { t } = useLocale();
  const [setIndex, setSetIndex] = useState(0);
  const refine = intent === "refine-summary";
  const suggestionsLabel = refine ? t("suggestions.refinements") : t("suggestions.questions");
  return (
    <div className="mx-auto w-full max-w-md space-y-5 py-2">
      <div className="space-y-2 text-center">
        <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-xl bg-ai-soft-bg text-ai-soft-foreground">
          <Sparkles aria-hidden className="size-5" />
        </span>
        <h2 className="text-xl font-semibold">{refine ? t("assistant.refineHeading") : t("assistant.askHeading")}</h2>
        <p className="text-sm text-muted-foreground">
          {refine ? t("assistant.refineHint") : t("assistant.askHint")}
        </p>
      </div>
      {refine && <p className="text-center text-xs text-muted-foreground">{t("proposal.reviewHint")}</p>}
      <section aria-label={suggestionsLabel} className="space-y-1">
        <div className="flex items-center justify-between gap-2 pl-2">
          <h3 className="text-xs font-medium text-muted-foreground">{suggestionsLabel}</h3>
          <IconActionButton label={refine ? t("suggestions.refreshRefinements") : t("suggestions.refreshQuestions")} onClick={() => setSetIndex(index => 1 - index)}>
            <RefreshCw aria-hidden />
          </IconActionButton>
        </div>
        <SuggestedQuestions questions={questionSets[intent][setIndex]} onChoose={onChoose} />
      </section>
    </div>
  );
}

export function UserMessage({ content, global = false, metadata }: { content: string; global?: boolean; metadata?: ReactNode }) {
  const { t } = useLocale();
  return <div aria-label={t("assistant.yourMessage")} role="group" className={global ? "ml-auto w-fit max-w-[85%] rounded-2xl bg-muted px-4 py-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]" : "ml-auto max-w-[90%] rounded-xl bg-muted p-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]"}>{metadata && <small className="mb-1 block text-xs text-muted-foreground">{metadata}</small>}<span>{content}</span></div>;
}

export function AssistantMessageAuthor() {
  const { t } = useLocale();
  return (
    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <Sparkles aria-hidden className="size-3.5 text-ai-soft-foreground" />
      {t("assistant.author")}
    </div>
  );
}

export function AssistantMessage({ content, children, renderReference, onCopy }: {
  content: string;
  children?: ReactNode;
  renderReference?: React.ComponentProps<typeof DocumentContent>["renderReference"];
  onCopy?: () => void;
}) {
  const { t } = useLocale();
  const document = useMemo(() => prepareReadingDocument(content), [content]);
  return (
    <article aria-label={t("assistant.response")} className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
      <AssistantMessageAuthor />
      {document
        ? <DocumentContent document={document} renderReference={renderReference} />
        : <p className="text-sm leading-[1.7] whitespace-pre-wrap">{content}</p>}
      {children}
      {onCopy && <IconActionButton label={t("assistant.copy")} onClick={onCopy}><Copy aria-hidden /></IconActionButton>}
    </article>
  );
}

export function ChatGenerationStatus({ status, onRetry, generatingText }: {
  generatingText?: string;
  status: "generating" | "failed" | "stopped";
  onRetry?: () => void;
}) {
  const { t } = useLocale();
  if (status === "generating") {
    return <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" /> {generatingText ?? t("assistant.generating")}
    </p>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role={status === "failed" ? "alert" : "status"} className={status === "failed" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {status === "failed" ? t("assistant.failed") : t("assistant.stopped")}
      </p>
      {onRetry && <IconActionButton label={t("assistant.retry")} onClick={onRetry}><RefreshCw aria-hidden /></IconActionButton>}
    </div>
  );
}
