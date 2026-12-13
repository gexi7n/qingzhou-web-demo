"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useChatHistory } from "./chat-layout";
import { ScopeControls } from "./scope-controls";
import { GlobalMessage } from "./global-message";
import { ChatComposer } from "./chat-composer";
import { SuggestedQuestions } from "./chat-content";
import { allMeetings, resolveScope } from "@/lib/chat-scope";
import { crossedMeeting, ordinary, originMeeting, singleMeeting } from "@/lib/conversation-identity";
import { globalReply } from "@/lib/global-reply";
import { meetingReply } from "@/lib/meeting-reply";
import { chatPrompts, type ChatPromptId } from "@/lib/i18n/chat-prompts";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import type { Conversation, ConversationContext, ChatMessage } from "@/types";

const prompts = ["suggestion.recentDecisions", "suggestion.outstandingActions", "suggestion.thisWeek"] as const;

export function ConversationView({id, context = allMeetings, draftKey, entry, initialMeeting, onCreated, workspaceInput, list = false}: {
  id?: string; context?: ConversationContext; draftKey: string; entry: "global" | "list" | "meeting";
  initialMeeting?: string; onCreated: (id: string) => void;
  workspaceInput?: RefObject<HTMLTextAreaElement | null>; list?: boolean;
}) {
  const { t } = useLocale();
  const { data, ready, update } = useWorkspace();
  const { drafts, saveDraft, pendingScopes, saveScope, statuses, setStatuses, timers } = useChatHistory();
  const localField = useRef<HTMLTextAreaElement>(null);
  const field = workspaceInput ?? localField;
  const draft = drafts[id ?? draftKey];
  const input = draft?.value ?? "";
  const conversation = data.conversations.find(c => c.id === id);
  const currentScope = conversation?.context ?? pendingScopes[draftKey] ?? context;
  const resolved = resolveScope(data, currentScope, new Date());
  const busy = !!id && statuses[id]?.phase === "generating";
  const [, setDay] = useState(0);
  useEffect(() => {
    if (!currentScope.timeRange || currentScope.timeRange.type === "all") return;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      const tomorrow = new Date();
      tomorrow.setHours(24,0,0,0);
      timer = setTimeout(() => { setDay(day=>day+1); schedule(); }, tomorrow.getTime()-Date.now()+1);
    }
    schedule();
    return () => clearTimeout(timer);
  }, [currentScope.timeRange]);
  function confirmScope(next: ConversationContext) {
    if (!id) saveScope(draftKey, next);
    else update(d => ({...d, conversations: d.conversations.map(c => c.id === id && ordinary(c)
      ? {...c, origin: c.origin ?? {entry: "legacy", meetingId: originMeeting(c)}, context: next} : c)}));
  }
  const bottom = useRef<HTMLDivElement>(null);
  const messages = conversation?.messages;
  useEffect(() => {
    if (messages?.length) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages?.length]);
  function send(text: string, promptId?: ChatPromptId) {
    if (!ready || !text.trim() || (id && timers.current.has(id))) return;
    const conversationId = id ?? crypto.randomUUID();
    const now = new Date();
    let saved = false;
    update(d => {
      const existing = d.conversations.find(c => c.id === id);
      if (id && (!existing || !ordinary(existing))) return d;
      const requested = existing?.context ?? currentScope;
      const snapshot = resolveScope(d, requested, now);
      if (!snapshot.effectiveCount) return d;
      const allowed = new Set(snapshot.effectiveMeetingIds);
      const meetings = d.meetings.filter(m => allowed.has(m.id)).sort((a,b) => Date.parse(b.start)-Date.parse(a.start));
      const origin: NonNullable<Conversation["origin"]> = existing?.origin ?? (existing
        ? {entry:"legacy", meetingId:originMeeting(existing)} : {entry, meetingId:initialMeeting ?? singleMeeting(requested)});
      const references = meetings.filter(m => m.summary.trim() && (m.status === "Completed" || m.status === "Needs Clarification")).slice(0,3);
      const result = globalReply(promptId, text, meetings, d.people, now);
      const localAsk = origin.meetingId && (!existing || !crossedMeeting(existing,origin.meetingId)) && (entry === "meeting" || existing?.meetingIntent === "ask" || origin.entry === "meeting") &&
        singleMeeting(requested) === origin.meetingId && meetings.length === 1;
      const reply = result ?? (localAsk ? meetingReply(meetings[0], promptId ? chatPrompts[promptId] : text, "ask") : undefined);
      const base = {createdAt:now.toISOString(), contextSnapshot:requested, scopeSnapshot:snapshot};
      const user: ChatMessage = {...base, id:crypto.randomUUID(), role:"user", content:text.trim(), referencedMeetingIds:[]};
      const answer: ChatMessage = {...base, id:crypto.randomUUID(), role:"assistant",
        content:references.map(m => m.title+"\n"+m.summary).join("\n\n") || t("chat.noUsableSummary"), referencedMeetingIds:references.map(m=>m.id), ...reply};
      const next: Conversation = {...existing, id:conversationId, origin, title:existing?.title ?? text.trim().slice(0,80),
        context:requested, messages:[...(existing?.messages ?? []),user,answer], createdAt:existing?.createdAt ?? base.createdAt, updatedAt:base.createdAt};
      saved = true;
      return {...d, conversations:[next,...d.conversations.filter(c=>c.id!==conversationId)]};
    });
    if (!saved) return;
    saveDraft(id ?? draftKey,"");
    if (id && statuses[id]) setStatuses(old => {const next={...old}; delete next[id]; return next;});
    if (!id) { saveScope(draftKey); onCreated(conversationId); }
  }
  if (!list && !id && entry === "list" && !pendingScopes[draftKey]) {
    return <p className="p-4 text-sm">{t("chat.expiredScope")}</p>;
  }
  if (ready && id && !conversation) return <p className="p-4 text-sm">{t("chat.notFound")}</p>;
  if (conversation && !ordinary(conversation)) return <div className="p-4 text-sm">{t("chat.continueInMeeting")}{" "}
    {data.meetings.some(m=>m.id===conversation.context.meetingIds[0]) &&
      <Link className="underline" href={"/meetings/"+conversation.context.meetingIds[0]}>{t("chat.openMeeting")}</Link>}</div>;
  const composer = <ChatComposer workspace input={field} value={input} onChange={value=>saveDraft(id ?? draftKey,value)}
    onSend={()=>send(input,draft?.promptId)} disabled={!ready || busy || !resolved.effectiveCount}
    controls={<ScopeControls data={data} context={currentScope} snapshot={resolved} change={confirmScope}/>}
    notice={ready && !resolved.effectiveCount ? t("scope.empty") : undefined}
    context={currentScope.type === "meeting" ? "ask" : currentScope.type} placeholder={t("chat.workspaceInput")} />;
  const suggestions = <SuggestedQuestions questions={prompts} onChoose={(text, promptId) => {
    if (list) { send(text,promptId); return; }
    saveDraft(id ?? draftKey, input ? input+"\n"+text : text, input ? undefined : promptId);
    field.current?.focus({preventScroll:true});
  }}/>;
  if (!id) return <div className={list ? "flex min-h-0 flex-1 flex-col" : "flex min-h-0 flex-1 flex-col md:justify-center"}>
    <div className={list ? "min-h-0 flex-1 space-y-3 overflow-y-auto py-4" : "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-4 text-center md:contents"}>
      <div className="space-y-2 py-2">
        {!list && <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-ai-soft-bg text-ai-soft-foreground"><Sparkles aria-hidden className="size-6"/></span>}
        <h2 className="text-xl font-semibold">{t(list ? "chat.welcome" : "chat.newGreeting")}</h2>
        <p className="text-sm text-muted-foreground">{t(list ? "chat.workspaceHint" : "chat.newHint")}</p>
      </div>
      <div className={list ? "grid gap-2" : "grid gap-2 md:order-2 md:mt-4 md:max-h-[40%] md:overflow-y-auto"}>{suggestions}</div>
    </div>
    {composer}
  </div>;
  return <div className="flex min-h-0 flex-1 flex-col">
    <div data-chat-messages className="min-h-0 flex-1 overflow-y-auto p-1">
      <div role="log" aria-live="polite" className="space-y-4">{messages?.map(message=>
        <GlobalMessage key={message.id} message={message} conversationId={id} list={list}/>)}</div>
      <div ref={bottom}/>
    </div>{composer}
  </div>;
}
