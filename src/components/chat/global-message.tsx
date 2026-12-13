"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, FileText, ThumbsDown, ThumbsUp } from "lucide-react";
import { useWorkspace } from "@/providers/workspace";
import { useLocale } from "@/providers/locale";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { prepareReadingDocument } from "@/components/shared/document-editor/markdown";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger, PopoverTitle } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { formatPlayback } from "@/lib/meeting-detail";
import { meetingDateTimeLabel } from "@/lib/dates";
import { evidenceKey } from "@/lib/global-reply";
import type { ChatEvidence, ChatMessage } from "@/types";
import { scopeLabels } from "./scope-controls";
import { AssistantMessageAuthor, UserMessage } from "./chat-content";
import { useChatHistory } from "./chat-layout";

const PreviewContext = createContext<{
  active: string | null;
  setActive: React.Dispatch<React.SetStateAction<string | null>>;
} | null>(null);

function EvidencePreview({source, number, triggerId, navigate, title}: {
  source: ChatEvidence; number?: number; triggerId: string; title?: string;
  navigate: (source: ChatEvidence, triggerId: string) => void;
}) {
  const {data} = useWorkspace();
  const {locale,t} = useLocale();
  const meeting = data.meetings.find(m=>m.id===source.meetingId);
  const segment = meeting?.detail?.transcript.find(s=>s.id===source.segmentId);
  const speaker = meeting?.detail?.speakers.find(s=>s.id===segment?.speakerId);
  const preview = useContext(PreviewContext)!;
  const open = preview.active === triggerId;
  function setOpen(next: boolean) {
    preview.setActive(current => next ? triggerId : current === triggerId ? null : current);
  }
  const pinned = useRef(false);
  const suppressFocus = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLAnchorElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function close() { clearTimeout(timer.current); pinned.current=false; setOpen(false); }
  function leave() { timer.current=setTimeout(()=>{if (!pinned.current && document.activeElement!==trigger.current && document.activeElement!==action.current) close();},160); }
  const transcriptAvailable = meeting?.status === "Completed" || meeting?.status === "Needs Clarification";
  const valid = meeting && (source.segmentId === undefined || (transcriptAvailable && segment));
  const name = number ? t("chat.citationNumber",{number}) : title;
  const href = valid ? "/meetings/"+encodeURIComponent(meeting.id)+(segment ? "?tab=transcript&source="+encodeURIComponent(segment.id) : "") : undefined;
  return <Popover open={open} onOpenChange={next=>next?setOpen(true):close()}>
    <PopoverAnchor asChild><button ref={trigger} id={triggerId} type="button" aria-label={name} aria-expanded={open}
      className="inline-flex min-h-5 max-w-full items-center rounded-[4px] bg-muted px-1.5 align-baseline text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      onFocus={()=>{if(!suppressFocus.current)setOpen(true);suppressFocus.current=false;}} onBlur={leave}
      onPointerEnter={e=>{if(e.pointerType!=="touch"){clearTimeout(timer.current);setOpen(true);}}} onPointerLeave={leave}
      onKeyDown={e=>{if(open && e.key==="Tab" && !e.shiftKey && action.current){e.preventDefault();action.current.focus();}}}
      onClick={()=>{pinned.current=true;setOpen(true);}}>{number ?? title}</button></PopoverAnchor>
    <PopoverContent align="start" collisionPadding={12} className="w-80 max-w-[calc(100vw-24px)] max-h-[65dvh] space-y-2 overflow-auto break-words"
      onOpenAutoFocus={e=>e.preventDefault()} onCloseAutoFocus={e=>e.preventDefault()}
      onPointerEnter={()=>clearTimeout(timer.current)} onPointerLeave={leave}
      onEscapeKeyDown={()=>{suppressFocus.current=document.activeElement!==trigger.current;trigger.current?.focus();close();}}>
      <PopoverTitle>{meeting?.title ?? t("detail.sourceUnavailable")}</PopoverTitle>
      {valid && href ? <>
        <p className="text-xs text-muted-foreground">{segment
          ? (speaker?.displayName ?? data.people.find(p=>p.id===speaker?.personId)?.name ?? t("detail.unknownSpeaker"))+" · "+formatPlayback(segment.startSeconds)
          : meetingDateTimeLabel(meeting.start,locale)+" · "+t("list.minutes",{minutes:meeting.minutes})}</p>
        <p className="text-sm whitespace-pre-wrap">{segment?.text ?? meeting.summary}</p>
        <Button asChild size="compact" variant="secondary"><Link href={href} ref={action} onNavigate={event=>{
          event.preventDefault(); navigate(source,triggerId);
        }}>{t(segment?"citation.viewTranscript":"chat.openMeeting")}</Link></Button>
      </> : <p>{t("detail.sourceUnavailable")}</p>}
    </PopoverContent>
  </Popover>;
}

export function GlobalMessage(props:{message:ChatMessage;conversationId:string;list?:boolean}) {
  const {t,locale} = useLocale();
  if (props.message.role !== "user") return <Answer {...props}/>;
  const snapshot = props.message.scopeSnapshot;
  const labels = snapshot && (snapshot.type !== "all-meetings" || snapshot.timeRange.type !== "all") ? scopeLabels(snapshot,t) : null;
  return <UserMessage global content={props.message.content} metadata={labels && snapshot ? <Popover><PopoverTrigger asChild><button type="button" className="max-w-full truncate text-left underline-offset-2 hover:underline focus-visible:ring-2">{labels.meeting+" · "+labels.time}</button></PopoverTrigger>
    <PopoverContent className="max-h-[60dvh] max-w-[90vw] overflow-auto text-sm"><PopoverTitle>{labels.time}</PopoverTitle>{(snapshot.labels ?? []).filter(Boolean).map((name,i)=><p className="break-words" key={i}>{name}</p>)}{snapshot.startsAt && snapshot.endsBefore && <p className="text-xs text-muted-foreground">{[snapshot.startsAt,new Date(Date.parse(snapshot.endsBefore)-1)].map(date=>new Date(date).toLocaleDateString(locale,{timeZone:snapshot.timeZone})).join(" – ")} · {snapshot.timeZone}</p>}</PopoverContent></Popover> : undefined}/>;
}
function Answer({message,conversationId,list}:{message:ChatMessage;conversationId:string;list?:boolean}) {
  const {data,update,notify} = useWorkspace();
  const {t,locale} = useLocale();
  const {visit,setVisit} = useChatHistory();
  const [initialVisit] = useState(() => visit?.conversationId === conversationId && visit.messageId === message.id ? visit : null);
  const [expanded,setExpanded] = useState(initialVisit?.expanded ?? false);
  const [active,setActive] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const router=useRouter();
  useEffect(()=>{
    const target=initialVisit;
    if(!target)return;
    const frame=requestAnimationFrame(()=>{
      const scroll=root.current?.closest("[data-chat-messages]");
      if(scroll)scroll.scrollTop=target.scrollTop;
      document.getElementById(target.triggerId)?.focus({preventScroll:true});
      setVisit(null);
    });
    return ()=>cancelAnimationFrame(frame);
  },[setVisit,initialVisit]);
  const refs:ChatEvidence[]=[];
  function add(ref:ChatEvidence) {
    if(!refs.some(x=>evidenceKey(x)===evidenceKey(ref)))refs.push(ref);
  }
  for(const claim of message.claimSources ?? []) for(const ref of claim.sources)add(ref);
  for(const ref of message.referencedSegments ?? [])add(ref);
  for(const meetingId of message.referencedMeetingIds)if(!refs.some(r=>r.meetingId===meetingId))add({meetingId});
  const ids=[...new Set(refs.map(r=>r.meetingId))];
  function navigate(ref:ChatEvidence,triggerId:string) {
    const token=crypto.randomUUID();
    const params=new URLSearchParams({chatVisit:token});
    if(ref.segmentId){params.set("tab","transcript");params.set("source",ref.segmentId);}
    setVisit({listPath:list ? window.location.pathname+window.location.search : undefined,conversationId,messageId:message.id,source:ref,token,triggerId,expanded,scrollTop:root.current?.closest("[data-chat-messages]")?.scrollTop??0});
    const url="/meetings/"+encodeURIComponent(ref.meetingId)+"?"+params;
    router.push(url);

  }
  const blocks=useMemo(()=>(message.claimSources ? message.content.split("\n\n") : [message.content]).map(text=>({text,doc:prepareReadingDocument(text)})),[message.content,message.claimSources]);
  function feedback(value:"up"|"down") {
    update(d=>({...d,conversations:d.conversations.map(c=>c.id!==conversationId?c:{...c,messages:c.messages.map(m=>m.id!==message.id?m:{...m,feedback:m.feedback===value?undefined:value})})}));
  }
  async function copy() {
    if (!root.current) return;
    const text=blocks.map(({text},i)=>{
      const doc=root.current?.querySelector<HTMLElement>('[data-answer-block="'+i+'"]');
      return (doc?.innerText ?? text)
        .replace(/\[([^\]]*)\]\((?:#(?:transcript|action)-|\/meetings\/)[^)]*\)/g, "$1")
        .replace(/(?:https?:\/\/[^\s/]+)?\/(?:meetings|chat)\/[^\s)]+/g, "");
    }).join("\n\n");
    const sources=refs.map((r,i)=>{
      const m=data.meetings.find(m=>m.id===r.meetingId);
      const s=m?.detail?.transcript.find(s=>s.id===r.segmentId);
      return (i+1)+". "+(m?.title??t("detail.sourceUnavailable"))+(r.segmentId?" · "+(s?formatPlayback(s.startSeconds):t("detail.sourceUnavailable")):"");
    });
    try {await navigator.clipboard.writeText([text,...sources].join("\n"));notify(t("assistant.copied"));} catch {notify(t("assistant.copyFailed"));}
  }
  return <PreviewContext.Provider value={{ active,setActive }}><article ref={root} data-answer={message.id} className="min-w-0 space-y-3 py-2">
    <AssistantMessageAuthor/>
    <div data-answer-body className="space-y-3 [overflow-wrap:anywhere]">{blocks.map(({text,doc},block)=>{
      const citations=message.claimSources?.find(c=>c.block===block)?.sources.map((ref,i)=>{
        const number=refs.findIndex(r=>evidenceKey(r)===evidenceKey(ref))+1;
        return <span key={i}> <EvidencePreview number={number} source={ref} triggerId={message.id+"-"+block+"-"+i} navigate={navigate}/></span>;
      });
      return <div key={block} data-answer-block={block}>{doc ? <DocumentContent document={doc} answer={{citations}} renderReference={ref=>ref.label}/> :
        <div className="whitespace-pre-wrap text-sm leading-[1.7]">{text}{citations}</div>}</div>;
    })}</div>
    {ids.length>0 && <div><button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)} className="rounded text-xs font-medium text-muted-foreground focus-visible:outline-2">{ids.length===1?t("chat.sourceMeeting"):t("chat.sourceMeetings",{count:ids.length})} {expanded?"▴":"▾"}</button>
      {expanded && <ul className="mt-2 space-y-2">{ids.map((id,index)=>{
        const m=data.meetings.find(m=>m.id===id);
        const count=message.claimSources?.flatMap(c=>c.sources).filter(r=>r.meetingId===id).length;
        return <li key={id} className="space-y-1 rounded-md border p-2 text-sm"><div className="flex items-center gap-2"><FileText aria-hidden className="size-4 shrink-0"/>{m?.title??t("detail.sourceUnavailable")}</div>
          {m && <p className="text-xs text-muted-foreground">{meetingDateTimeLabel(m.start,locale)} · {t("list.minutes",{minutes:m.minutes})}{count ? " · "+t("chat.citationCount",{count}) : ""}</p>}
          <div className="flex flex-wrap gap-2"><EvidencePreview title={t("chat.openMeeting")} source={{meetingId:id}} triggerId={message.id+"-meeting-"+index} navigate={navigate}/>
          {refs.map((r,i)=>r.meetingId===id && r.segmentId ? <EvidencePreview key={i} source={r} number={i+1} triggerId={message.id+"-source-"+i} navigate={navigate}/> : null)}</div></li>;
      })}</ul>}
    </div>}
    <div className="flex gap-1"><IconActionButton label={t("assistant.copy")} onClick={copy}><Copy/></IconActionButton>
      <IconActionButton label={t("chat.helpful")} className="aria-pressed:bg-accent aria-pressed:text-primary" aria-pressed={message.feedback==="up"} onClick={()=>feedback("up")}><ThumbsUp/></IconActionButton>
      <IconActionButton label={t("chat.unhelpful")} className="aria-pressed:bg-accent aria-pressed:text-primary" aria-pressed={message.feedback==="down"} onClick={()=>feedback("down")}><ThumbsDown/></IconActionButton></div>
  </article></PreviewContext.Provider>;
}
