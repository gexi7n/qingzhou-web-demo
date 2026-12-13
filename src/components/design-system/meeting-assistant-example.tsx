"use client";

import { useLocale } from "@/providers/locale";

import { useEffect, useRef, useState } from "react";
import {
  MeetingAssistantPanel, assistantConversationClass, useMeetingAssistantLayout,
} from "@/components/assistant/meeting-assistant-panel";
import { Button } from "@/components/ui/button";
import { createDemo } from "@/lib/workspace-model";
import { allMeetings, resolveScope } from "@/lib/chat-scope";
import { ScopeControls } from "@/components/chat/scope-controls";
import { ChatComposer } from "@/components/chat/chat-composer";
import { AssistantMessage, ChatEmptyState, ChatGenerationStatus, UserMessage } from "@/components/chat/chat-content";
import type { MeetingIntent } from "@/types";

const meeting = { id: "gallery-assistant", title: "Pilot planning workshop" };
const sampleMessages = [
  "Who will confirm the launch criteria?",
  "The release owner will validate the criteria at the next review, after the research team confirms the pilot cohort.",
  "What should the review cover?",
  "Check assignment coverage, review the accessibility feedback, and resolve the scope of each open dependency.",
  "Which issues would delay the launch?",
  "The review team will record decisions that still need an owner, pilot cases with missing evidence, and changes with an unresolved dependency. Each issue will have a dedicated follow-up.",
];
const samples = {
  ask: sampleMessages,
  "refine-summary": ["Rewrite the summary around launch criteria.", "## Proposed outline\n\nGroup launch criteria, pilot scope, and follow-up owners."],
  clarification: ["Which decision still needs confirmation?", "Confirm which cohort will try the pilot first."],
};
const sampleHistory = [
  { id: "ask", title: "Pilot launch and follow-up", meetingIntent: "ask" },
  { id: "refine-summary", title: "Launch criteria revision", meetingIntent: "refine-summary" },
  { id: "clarification", title: "Pilot cohort clarification", meetingIntent: "clarification" },
] satisfies { id: MeetingIntent; title: string; meetingIntent: MeetingIntent }[];
type Preview = { view: string; draft: string; messages: string[]; phase?: "generating" | "failed" | "stopped" };

export function MeetingAssistantExample() {
  const { t } = useLocale();
  const workspace = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const layout = useMeetingAssistantLayout(workspace, { persist: false, minimumReadingWidth: 224 });
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [intent, setIntent] = useState<MeetingIntent>("ask");
  const [previews, setPreviews] = useState<Partial<Record<MeetingIntent, Preview>>>({});
  const [feedback, setFeedback] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const replyTimers = useRef(new Map<MeetingIntent, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = replyTimers.current;
    return () => timers.forEach(timer => clearTimeout(timer));
  }, []);
  const initial: Preview = { view: "messages", draft: "", messages: samples[intent] };
  const { view, draft, messages, phase } = previews[intent] ?? initial;

  function patchPreview(patch: Partial<Preview>) {
    setPreviews(previous => ({ ...previous, [intent]: { ...(previous[intent] ?? initial), ...patch } }));
  }

  function setDraft(value: string) {
    patchPreview({ draft: value });
  }

  function chooseExample(value: string) {
    clearTimeout(replyTimers.current.get(intent));
    patchPreview({
      view: value,
      phase: value === "generating" || value === "failed" ? value : undefined,
      draft: value === "multiline" ? "Summarize the release criteria.\nList the owners and follow-up dates." :
        value === "filled" || value === "disabled" ? "What should we verify at the next review?" : "",
      messages: value === "empty" ? [] : samples[intent],
    });
  }

  function sendSample() {
    if (!draft.trim()) return;
    patchPreview({ messages: [...messages, draft.trim(), samples[intent][1]], draft: "" });
  }

  function retrySample() {
    patchPreview({ phase: "generating" });
    replyTimers.current.set(intent, setTimeout(() => {
      replyTimers.current.delete(intent);
      patchPreview({ messages: samples[intent], phase: undefined });
    }, 900));
  }

  function show(mode: "default" | "wide" | "narrow", opener: HTMLButtonElement) {
    trigger.current = opener;
    setNarrow(mode === "narrow");
    layout.preferWidth(mode === "wide" ? 640 : 420);
    setOpen(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="compact" onClick={event => show("default", event.currentTarget)}>{t("gallery.defaultPanel")}</Button>
        <Button variant="outline" size="compact" onClick={event => show("wide", event.currentTarget)}>{t("gallery.widePanel")}</Button>
        <Button variant="outline" size="compact" onClick={event => show("narrow", event.currentTarget)}>{t("gallery.narrowPanel")}</Button>
      </div>
      <label className="flex flex-wrap items-center gap-2 text-sm">
        {t("gallery.chatState")}
        <select value={view} className="h-8 rounded-md border bg-background px-2" onChange={event => chooseExample(event.target.value)}>
          <option value="messages">{t("gallery.activeConversation")}</option>
          <option value="empty">{t("gallery.emptyConversation")}</option>
          <option value="filled">{t("gallery.filledComposer")}</option>
          <option value="multiline">{t("gallery.multilineComposer")}</option>
          <option value="disabled">{t("gallery.disabledSend")}</option>
          <option value="generating">{t("gallery.generating")}</option>
          <option value="failed">{t("status.failed")}</option>
        </select>
      </label>
      <label className="flex flex-wrap items-center gap-2 text-sm">
        {t("gallery.conversationType")}
        <select value={intent} className="h-8 rounded-md border bg-background px-2" onChange={event => setIntent(event.target.value as typeof intent)}>
          <option value="ask">{t("assistant.askAI")}</option>
          <option value="refine-summary">{t("assistant.refineSummary")}</option>
          <option value="clarification">{t("clarification.context")}</option>
        </select>
      </label>
      <div ref={workspace} className={"flex h-[24rem] min-w-0 rounded-md border bg-background" + (narrow ? " max-w-sm" : "")}>
        <section aria-label={t("gallery.sampleMeetingDocument")} className="min-w-0 flex-1 space-y-4 overflow-y-auto p-4">
          <h4 className="font-semibold">{meeting.title}</h4>
          {["Pilot scope", "Launch criteria", "Accessibility", "Research feedback", "Release dependencies", "Follow-up"].map(section => (
            <div key={section} className="space-y-1 text-sm">
              <h5 className="font-medium">{section}</h5>
              <p className="text-muted-foreground">Review the evidence with the team and record next steps before the launch review.</p>
            </div>
          ))}
        </section>
        <MeetingAssistantPanel
          open={open}
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
          }}
          heading={heading}
          meeting={meeting}
          intent={intent}
          expandBusy={intent === "ask" && phase === "generating"}
          conversationHref={intent === "ask" && phase !== "generating" ? "#meeting-ai-assistant-title" : undefined}
          layout={layout}
          previewHistory
          conversations={sampleHistory}
          onSelectChat={id => setIntent(id as MeetingIntent)}
          onNewChat={() => chooseExample("empty")}
        >
          <div key={intent} role="region" aria-label={t("assistant.conversation")} tabIndex={0} className={assistantConversationClass}>
            {messages.length === 0 && intent !== "clarification" && <div className="flex min-h-full items-center">
              <ChatEmptyState key={intent} intent={intent} onChoose={question => {
                setDraft(question);
                input.current?.focus({ preventScroll: true });
              }} />
            </div>}
            <div role="log" className="space-y-4 text-sm">
              {messages.map((message, index) => index % 2 === 0
                ? <UserMessage key={index} content={message} />
                : <AssistantMessage key={index} content={message} onCopy={() => {
                  void navigator.clipboard.writeText(message).then(
                    () => setFeedback(t("assistant.copied")),
                    () => setFeedback(t("assistant.copyFailed")),
                  );
                }} />)}
              {phase && <ChatGenerationStatus status={phase} onRetry={retrySample} />}
            </div>
          </div>
          <ChatComposer input={input} value={draft} onChange={setDraft} onSend={sendSample}
            onStop={phase === "generating" ? () => {
              clearTimeout(replyTimers.current.get(intent));
              patchPreview({ phase: "stopped" });
            } : undefined}
            disabled={view === "disabled"} placeholder={t("assistant.askPlaceholder")} context={intent} />
        </MeetingAssistantPanel>
      </div>
      <p role="status" className="text-xs text-muted-foreground">{feedback}</p>
    </div>
  );
}

export function GlobalComposerExample() {
  const { t } = useLocale();
  const input = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const [data] = useState(() => createDemo(new Date("2026-12-11T12:00:00Z")));
  const [context, setContext] = useState(allMeetings);
  const scope = resolveScope(data, context, new Date());
  return <ChatComposer workspace controls={<ScopeControls data={data} context={context} snapshot={scope} change={setContext} />}
    notice={scope.effectiveCount === 0 ? t("scope.empty") : undefined} disabled={scope.effectiveCount === 0} input={input} value={value} onChange={setValue}
    onSend={() => setValue("")} placeholder={t("chat.workspaceInput")} context="all-meetings" />;
}
