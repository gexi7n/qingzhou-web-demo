"use client";

import { useLocale } from "@/providers/locale";
import { CheckCircle2, MessageCircleQuestion } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { AssistantMessageAuthor } from "@/components/chat/chat-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ClarificationItem } from "@/types/meeting-detail";
import { SourceCitation, type CitationSource } from "./source-citation";

const labels = { speaker: "clarification.identifySpeaker", term: "clarification.identifyTerm", decision: "clarification.identifyDecision" } as const;

function question(item: ClarificationItem, t: ReturnType<typeof useLocale>["t"]) {
  if (item.type === "speaker") return t("clarification.who");
  if (item.type === "term") return t("clarification.meaning", { term: item.originalValue });
  return item.originalValue;
}

function ClarificationEvidencePreview({ source, onSource }: { source: CitationSource; onSource: () => void }) {
  const { t } = useLocale();
  return (
    <blockquote className="min-w-0 space-y-2 rounded-md bg-muted p-3 text-xs leading-5 [overflow-wrap:anywhere] [&:has(details[open])>.clarification-excerpt]:hidden">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="font-medium">{source.speaker.name}</p>
        <SourceCitation label={t("clarification.viewSource")} source={source} onNavigate={onSource} />
      </div>
      {source.text.length > 220 ? (
        <>
          <details className="space-y-1">
            <summary className="cursor-pointer text-muted-foreground">{t("clarification.moreContext")}</summary>
            <p className="whitespace-pre-wrap">{source.text}</p>
          </details>
          <p className="clarification-excerpt whitespace-pre-wrap">{source.text.slice(0, 220)}…</p>
        </>
      ) : <p className="whitespace-pre-wrap">{source.text}</p>}
    </blockquote>
  );
}

type ClarificationProps = {
  items: ClarificationItem[];
  activeId: string | null | undefined;
  setActiveId: (id: string | null) => void;
  drafts: Record<string, string>;
  setDraft: (id: string, value: string) => void;
  participants: string[];
  resolveSource: (id: string) => CitationSource | undefined;
  onSource: (id: string) => void;
  onAnswer: (item: ClarificationItem) => void;
  onGenerate: () => void;
  onFinish: () => void;
  generating?: boolean;
};

function ClarificationCard({ item, index, total, reviewed, answer, setAnswer, participants, source, onSource, onPrevious, onAnswer }: {
  item: ClarificationItem;
  index: number;
  total: number;
  reviewed: number;
  answer: string;
  setAnswer: (value: string) => void;
  participants: string[];
  source?: CitationSource;
  onSource: () => void;
  onPrevious?: () => void;
  onAnswer: (item: ClarificationItem) => void;
}) {
  const { t } = useLocale();
  const suggestion = item.suggestedValues?.[0];
  const options = [...new Set([...(item.suggestedValues ?? []), ...(item.type === "speaker" ? participants : [])])];
  const label = item.type === "speaker" ? t("clarification.speakerName") : item.type === "term" ? t("clarification.replacement") : t("clarification.decision");
  const progress = Math.round(reviewed / total * 100);
  return (
    <section aria-label={t("clarification.active")} className="space-y-3 rounded-lg border p-3">
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">{t("clarification.ordinal", { number: index + 1, total })}</p>
        <div role="progressbar" aria-label={t("clarification.progress")} aria-valuemin={0} aria-valuenow={progress} aria-valuemax={100}
          aria-valuetext={t("clarification.progressValue", { progress, reviewed, total })}
          className="h-[3px] rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: progress + "%" }} />
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">{t(labels[item.type])}</p>
        <h3 className="text-base font-semibold [overflow-wrap:anywhere]">{question(item, t)}</h3>
      </div>
      {source ? <ClarificationEvidencePreview source={source} onSource={onSource} /> :
        <p className="text-xs text-muted-foreground">{t("clarification.noEvidence")}</p>}
      {suggestion && <p className="text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
        {t("clarification.suggested", { suggestion })}
      </p>}
      <form className="space-y-3" onSubmit={event => {
        event.preventDefault();
        if (answer.trim()) onAnswer({ ...item, status: "confirmed", answer: answer.trim() });
      }}>
        {options.length > 0 && (
          <RadioGroup.Root aria-label={t("clarification.candidates")} value={options.includes(answer) ? answer : ""}
            onValueChange={setAnswer} className="space-y-1">
            {options.map(option => (
              <RadioGroup.Item key={option} value={option}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full border border-muted-foreground">
                  <RadioGroup.Indicator className="size-2 rounded-full bg-primary" />
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere]">{option}</span>
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
        )}
        <Input aria-label={label} placeholder={label} value={answer} onChange={event => setAnswer(event.target.value)} />
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" variant="ghost" size="compact" disabled={!onPrevious} onClick={onPrevious}>{t("clarification.previous")}</Button>
          <div className="flex flex-wrap gap-1">
            <Button type="button" variant="ghost" size="compact"
              onClick={() => onAnswer({ ...item, status: "skipped", answer: undefined })}>{t("clarification.skip")}</Button>
            <Button type="submit" size="compact" disabled={!answer.trim()}>{t("clarification.confirm")}</Button>
          </div>
        </div>
      </form>
    </section>
  );
}

function ClarificationResultCard({ item, onEdit, onReopen }: {
  item: ClarificationItem;
  onEdit: () => void;
  onReopen: () => void;
}) {
  const { t } = useLocale();
  const confirmed = item.status === "confirmed";
  const Icon = confirmed ? CheckCircle2 : MessageCircleQuestion;
  return (
    <article aria-label={confirmed ? t("clarification.confirmed") : t("clarification.skipped")}
      className="space-y-2 rounded-lg border p-3">
      <div className="flex items-start gap-2">
        <Icon aria-hidden className={"mt-0.5 size-4 shrink-0 " + (confirmed ? "text-ai-soft-foreground" : "text-muted-foreground")} />
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h3 className="text-sm font-medium">{question(item, t)}</h3>
          <p className="text-xs text-muted-foreground">{confirmed ? item.answer : t("clarification.skippedHint")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button size="compact" variant="ghost" onClick={onEdit}>{confirmed ? t("clarification.edit") : t("clarification.answer")}</Button>
        {confirmed && <Button size="compact" variant="ghost" onClick={onReopen}>{t("clarification.reopen")}</Button>}
      </div>
    </article>
  );
}

function ClarificationReviewCard({ items, onGenerate, onFinish, generating }: Pick<ClarificationProps, "items" | "onGenerate" | "onFinish" | "generating">) {
  const { t } = useLocale();
  const confirmed = items.filter(item => item.status === "confirmed").length;
  const skipped = items.filter(item => item.status === "skipped").length;
  return (
    <section aria-label={t("clarification.review")} className="space-y-3 rounded-lg border p-3">
      <h3 className="text-base font-semibold">{t("clarification.review")}</h3>
      <p className="text-xs text-muted-foreground">{t("clarification.counts", { confirmed, skipped })}</p>
      <p className="text-sm text-muted-foreground">{t("clarification.savedSummary")}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="compact" onClick={onGenerate} disabled={confirmed === 0 || generating}>{t("clarification.generate")}</Button>
        <Button size="compact" variant="ghost" onClick={onFinish}>{t("clarification.finish")}</Button>
      </div>
    </section>
  );
}

export function ClarificationFlow(props: ClarificationProps) {
  const { t } = useLocale();
  const { items, activeId, setActiveId, drafts, setDraft, onAnswer, resolveSource, onSource } = props;
  const active = activeId === null ? undefined
    : items.find(item => item.id === activeId) ?? items.find(item => item.status === "pending");
  const index = active ? items.indexOf(active) : -1;
  const unresolved = items.filter(item => item.status !== "confirmed").length;
  const reviewedItems = items.filter(item => item.status === "confirmed" || item.status === "skipped");
  const segmentId = active?.sourceSegmentIds.find(id => resolveSource(id));
  return (
    <section aria-label={t("clarification.meeting")} className="space-y-3">
      <AssistantMessageAuthor />
      <p className="text-sm">
        {unresolved > 0 ? t(unresolved === 1 ? "clarification.introOne" : "clarification.introOther", { count: unresolved }) : t("clarification.allConfirmed")}
      </p>
      {reviewedItems.filter(item => item.id !== active?.id).map(item => (
        <ClarificationResultCard key={item.id} item={item} onEdit={() => setActiveId(item.id)}
          onReopen={() => {
            onAnswer({ ...item, status: "pending", answer: undefined });
            setDraft(item.id, "");
            setActiveId(item.id);
          }} />
      ))}
      {active ? (
        <ClarificationCard key={active.id} item={active} index={index} total={items.length} reviewed={reviewedItems.length} participants={props.participants}
          source={segmentId ? resolveSource(segmentId) : undefined} onSource={() => { if (segmentId) onSource(segmentId); }}
          answer={drafts[active.id] ?? active.answer ?? ""} setAnswer={value => setDraft(active.id, value)}
          onPrevious={index > 0 ? () => setActiveId(items[index - 1].id) : undefined}
          onAnswer={answer => {
            onAnswer(answer);
            setDraft(answer.id, answer.answer ?? "");
            const pending = [...items.slice(index + 1), ...items.slice(0, index)].find(item => item.status === "pending");
            setActiveId(pending?.id ?? null);
          }} />
      ) : <ClarificationReviewCard {...props} />}
    </section>
  );
}
