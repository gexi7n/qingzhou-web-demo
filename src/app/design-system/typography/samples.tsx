"use client";

import { useRef, useState } from "react";
import { BookOpen, Download, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SelectionCheckbox } from "@/components/meetings/detail/share-selectors";
import { RadixTabs } from "@/components/meetings/detail/tabs";
import { SourceCitation } from "@/components/meetings/detail/source-citation";
import { documentTypography } from "@/components/shared/document-editor/document-content";
import { UserMessage, AssistantMessage } from "@/components/chat/chat-content";
import { ChatComposer } from "@/components/chat/chat-composer";
import { SummaryProposalCard } from "@/components/meetings/detail/summary-proposal";
import { ClarificationFlow } from "@/components/meetings/detail/clarification";
import type { ClarificationItem } from "@/types/meeting-detail";
import { probes, type Candidate, type Specimen } from "./specimens";

export function DocumentSample({ copy, candidate, compact }: { copy: Specimen; candidate: Candidate; compact: boolean }) {
  const transcript = useRef<HTMLHeadingElement>(null);
  return <article>
    <header className="mb-6 space-y-2">
      <h2 data-heading className="text-[28px] leading-9 font-semibold tracking-tight break-words">{copy.title}</h2>
      <p className="text-xs text-muted-foreground">{copy.meta}</p>
    </header>
    <div className={documentTypography}>
      <h2>{copy.summary}</h2>
      <p data-summary><span>{copy.paragraph}</span>{" "}<SourceCitation label={copy.transcript}
        source={{ startSeconds: 368, text: copy.quote, speaker: { name: "陈思远", tone: 0 } }}
        onNavigate={() => transcript.current?.focus()} /></p>
      <h3 ref={transcript} tabIndex={-1} id={candidate + "-transcript"}>{copy.transcript}</h3>
      <p>{copy.quote}</p>
      {!compact && <><h3>{copy.report}</h3><p><strong>{copy.bold}</strong></p>
        <ul><li>{copy.point}<ul><li>{copy.nested}</li></ul></li></ul></>}
    </div>
  </article>;
}

export function ControlsSample({ copy, candidate, fontClass }: { copy: Specimen; candidate: Candidate; fontClass: string }) {
  const [tab, setTab] = useState("summary");
  const [checked, setChecked] = useState(true);
  const [saved, setSaved] = useState(false);
  return <div className="space-y-5">
    <nav aria-label={copy.nav}><a href={"#" + candidate + "-tabs"} className="inline-flex items-center gap-2 text-sm font-medium"><BookOpen size={16} />{copy.nav}</a></nav>
    <div id={candidate + "-tabs"}><RadixTabs label={copy.nav} value={tab} change={setTab}
      views={[{ id: "summary", label: copy.tab }, { id: "transcript", label: copy.other }]}
      render={id => <p className="text-sm leading-[1.7]">{id === "summary" ? copy.paragraph : copy.quote}</p>} /></div>
    <div className="flex flex-wrap items-center gap-2"><Button data-sample-button onClick={() => setSaved(!saved)}><Download /><span>{copy.button}</span></Button>
      <Badge variant="secondary">{copy.badge}</Badge>
      <Tooltip><TooltipTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={copy.tip}><Info /></Button></TooltipTrigger>
        <TooltipContent className={fontClass}>{copy.tip}</TooltipContent></Tooltip>
    </div>
    {saved && <p role="status" className="text-xs">{copy.button} · PoC</p>}
    <Input aria-label={copy.placeholder} placeholder={copy.placeholder} />
    <label className="flex items-center gap-2 text-sm"><SelectionCheckbox checked={checked} onChange={setChecked} />{copy.check}</label>
    <label className="grid gap-1.5 text-sm font-medium">{copy.select}
      <select className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal"><option>{copy.option}</option><option>{copy.altOption}</option></select>
    </label>
  </div>;
}

export function NumericSample() {
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm tabular-nums">{["270 min", "270 分钟", "4.3 / 5", "21:40", "2026年12月10日"].map(value => <span key={value}>{value}</span>)}</div>
    <div className="divide-y border-y">{[400, 500, 600, 700].map(weight =>
      <div key={weight} data-weight={weight} className="flex flex-wrap items-baseline gap-x-3 py-2 text-sm leading-[1.7]" style={{ fontWeight: weight }}>
        <small className="text-muted-foreground tabular-nums">{weight}</small>
        {Object.entries(probes).map(([script, text]) => <span key={script} data-probe={script}>{text}</span>)}
      </div>)}</div>
  </div>;
}

export function AssistantSample({ copy }: { copy: Specimen }) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState("");
  const [items, setItems] = useState<ClarificationItem[]>([{ id: "sample", type: "decision", sourceSegmentIds: [],
    originalValue: copy.point, suggestedValues: [copy.point], status: "pending" }]);
  const [activeId, setActive] = useState<string | null>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  return <div className="space-y-5">
    <UserMessage content={copy.user} /><AssistantMessage content={copy.reply} />
    <SummaryProposalCard state="draft" createdAt="2026-12-10T21:40:00Z" changes={[copy.point, copy.nested]} />
    <ClarificationFlow items={items} activeId={activeId} setActiveId={setActive} drafts={answers}
      setDraft={(key, value) => setAnswers(prev => ({ ...prev, [key]: value }))} participants={[]}
      resolveSource={() => undefined} onSource={() => {}} onAnswer={item => setItems([item])}
      onGenerate={() => setSent(copy.reply)} onFinish={() => setActive("sample")} />
    {sent && <UserMessage content={sent} />}
    <ChatComposer input={input} context="ask" value={draft} onChange={setDraft} placeholder={copy.placeholder}
      onSend={() => { setSent(draft); setDraft(""); }} />
  </div>;
}
