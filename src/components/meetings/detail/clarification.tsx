"use client";

import { CheckCircle2, MessageCircleQuestion } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { AssistantMessageAuthor } from "@/components/chat/chat-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ClarificationItem } from "@/types/meeting-detail";
import { SourceCitation, type CitationSource } from "./source-citation";

const labels = { speaker: "Speaker identification", term: "Entity clarification", decision: "Decision clarification" };

function question(item: ClarificationItem) {
  if (item.type === "speaker") return "Who is speaking?";
  if (item.type === "term") return "What does “" + item.originalValue + "” mean?";
  return item.originalValue;
}

function ClarificationEvidencePreview({ source, onSource }: { source: CitationSource; onSource: () => void }) {
  return (
    <blockquote className="min-w-0 space-y-2 rounded-md bg-muted p-3 text-xs leading-5 [overflow-wrap:anywhere] [&:has(details[open])>.clarification-excerpt]:hidden">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="font-medium">{source.speaker.name}</p>
        <SourceCitation label="View clarification source" source={source} onNavigate={onSource} />
      </div>
      {source.text.length > 220 ? (
        <>
          <details className="space-y-1">
            <summary className="cursor-pointer text-muted-foreground">View more context</summary>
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
  const suggestion = item.suggestedValues?.[0];
  const options = [...new Set([...(item.suggestedValues ?? []), ...(item.type === "speaker" ? participants : [])])];
  const label = item.type === "speaker" ? "Speaker name" : item.type === "term" ? "Replacement term" : "Confirmed decision";
  const progress = Math.round(reviewed / total * 100);
  return (
    <section aria-label="Active clarification" className="space-y-3 rounded-lg border p-3">
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Question {index + 1} of {total}</p>
        <div role="progressbar" aria-label="Clarification review progress" aria-valuemin={0} aria-valuenow={progress} aria-valuemax={100}
          aria-valuetext={`${progress}% · ${reviewed} of ${total} questions reviewed`}
          className="h-[3px] rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: progress + "%" }} />
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">{labels[item.type]}</p>
        <h3 className="text-base font-semibold [overflow-wrap:anywhere]">{question(item)}</h3>
      </div>
      {source ? <ClarificationEvidencePreview source={source} onSource={onSource} /> :
        <p className="text-xs text-muted-foreground">No transcript evidence is available.</p>}
      {suggestion && <p className="text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
        AI suggestion (unconfirmed): {suggestion}
      </p>}
      <form className="space-y-3" onSubmit={event => {
        event.preventDefault();
        if (answer.trim()) onAnswer({ ...item, status: "confirmed", answer: answer.trim() });
      }}>
        {options.length > 0 && (
          <RadioGroup.Root aria-label="Candidate answers" value={options.includes(answer) ? answer : ""}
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
          <Button type="button" variant="ghost" size="compact" disabled={!onPrevious} onClick={onPrevious}>Previous</Button>
          <div className="flex flex-wrap gap-1">
            <Button type="button" variant="ghost" size="compact"
              onClick={() => onAnswer({ ...item, status: "skipped", answer: undefined })}>Skip</Button>
            <Button type="submit" size="compact" disabled={!answer.trim()}>Confirm</Button>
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
  const confirmed = item.status === "confirmed";
  const Icon = confirmed ? CheckCircle2 : MessageCircleQuestion;
  return (
    <article aria-label={confirmed ? "Confirmed clarification" : "Skipped clarification"}
      className="space-y-2 rounded-lg border p-3">
      <div className="flex items-start gap-2">
        <Icon aria-hidden className={"mt-0.5 size-4 shrink-0 " + (confirmed ? "text-ai-soft-foreground" : "text-muted-foreground")} />
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h3 className="text-sm font-medium">{question(item)}</h3>
          <p className="text-xs text-muted-foreground">{confirmed ? item.answer : "Skipped for now"}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button size="compact" variant="ghost" onClick={onEdit}>{confirmed ? "Edit answer" : "Answer question"}</Button>
        {confirmed && <Button size="compact" variant="ghost" onClick={onReopen}>Reopen as unresolved</Button>}
      </div>
    </article>
  );
}

function ClarificationReviewCard({ items, onGenerate, onFinish, generating }: Pick<ClarificationProps, "items" | "onGenerate" | "onFinish" | "generating">) {
  const confirmed = items.filter(item => item.status === "confirmed").length;
  const skipped = items.filter(item => item.status === "skipped").length;
  return (
    <section aria-label="Clarification review" className="space-y-3 rounded-lg border p-3">
      <h3 className="text-base font-semibold">Clarification review</h3>
      <p className="text-xs text-muted-foreground">{confirmed} confirmed · {skipped} skipped</p>
      <p className="text-sm text-muted-foreground">Your current summary hasn’t changed.</p>
      <div className="flex flex-wrap gap-2">
        <Button size="compact" onClick={onGenerate} disabled={confirmed === 0 || generating}>Generate revised summary</Button>
        <Button size="compact" variant="ghost" onClick={onFinish}>Finish for now</Button>
      </div>
    </section>
  );
}

export function ClarificationFlow(props: ClarificationProps) {
  const { items, activeId, setActiveId, drafts, setDraft, onAnswer, resolveSource, onSource } = props;
  const active = activeId === null ? undefined
    : items.find(item => item.id === activeId) ?? items.find(item => item.status === "pending");
  const index = active ? items.indexOf(active) : -1;
  const unresolved = items.filter(item => item.status !== "confirmed").length;
  const reviewedItems = items.filter(item => item.status === "confirmed" || item.status === "skipped");
  const segmentId = active?.sourceSegmentIds.find(id => resolveSource(id));
  return (
    <section aria-label="Meeting clarification" className="space-y-3">
      <AssistantMessageAuthor />
      <p className="text-sm">
        {unresolved > 0 ? `I’ve identified ${unresolved} ${unresolved === 1 ? "detail that needs" : "details that need"} your confirmation to make the meeting summary more accurate.` : "All clarifications are confirmed."}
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
