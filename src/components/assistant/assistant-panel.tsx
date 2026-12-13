"use client";
import { ordinary } from "@/lib/conversation-identity";
import { PanelHistory } from "./meeting-assistant-panel";
import { IconActionButton } from "@/components/shared/icon-action-button";
import Link from "next/link";
import { useRef, useState } from "react";
import { Maximize2, Sparkles, SquarePen } from "lucide-react";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { allMeetings } from "@/lib/chat-scope";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ConversationView } from "@/components/chat/conversation-view";
import { useChatHistory } from "@/components/chat/chat-layout";
import type { ConversationContext } from "@/types";

export function AssistantPanel({ context, inline = false }: { context?: ConversationContext; inline?: boolean }) {
  const { t } = useLocale();
  const { data, ready } = useWorkspace();
  const { visit, listThreads, setListThreads, pendingScopes, saveScope } = useChatHistory();
  const slot = context?.type === "collection" ? "list:collection:"+context.collectionIds[0] : "list:all";
  const storedId = listThreads[slot];
  const id = !ready || data.conversations.some(c=>c.id===storedId) ? storedId : undefined;
  const [open, setOpen] = useState(() => !!visit?.listPath && visit.conversationId === storedId);
  const inset = useKeyboardInset();
  const heading = useRef<HTMLHeadingElement>(null);
  const href = id ? "/chat/"+encodeURIComponent(id) : "/chat?new="+encodeURIComponent(slot);
  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetTrigger asChild>
      <Button variant="outline" data-meetings-assistant-trigger
        className={inline ? undefined : "fixed right-5 bottom-5 max-sm:bottom-[calc(0.625rem+env(safe-area-inset-bottom))] max-sm:right-[max(1rem,env(safe-area-inset-right))] z-20 h-11 gap-2 rounded-full px-5! font-semibold"}>
        <Sparkles className="text-(--assistant-accent)"/>{t("assistant.askAI")}
      </Button>
    </SheetTrigger>
    <SheetContent onOpenAutoFocus={event => {
      event.preventDefault();
      heading.current?.focus({ preventScroll: true });
    }} style={inset ? {bottom:inset,height:"auto"} : undefined} className="w-full gap-0 sm:max-w-[400px]">
      <SheetHeader className="border-b p-5">
        <div className="flex items-center justify-between gap-1 pr-5">
          <SheetTitle ref={heading} tabIndex={-1} className="flex gap-2 outline-none"><Sparkles className="size-5"/>{t("assistant.title")}</SheetTitle>
          <div className="flex items-center gap-0.5">
          <PanelHistory rows={data.conversations.filter(ordinary).sort((a,b)=>(b.updatedAt??b.createdAt).localeCompare(a.updatedAt??a.createdAt)).map(c=>({id:c.id,title:c.title,meetingIntent:"ask"}))} onSelectChat={selected=>setListThreads(old=>({...old,[slot]:selected}))}/>
          <IconActionButton label={t("assistant.newChat")} onClick={()=>{setListThreads(old=>({...old,[slot]:""}));saveScope("new:"+slot,context ?? allMeetings);}}><SquarePen/></IconActionButton>
          <Tooltip><TooltipTrigger asChild><Button asChild size="icon-sm" variant="ghost">
            <Link aria-label={t("chat.expand")} href={href} onNavigate={() => { if (!id) saveScope("new:"+slot,pendingScopes["new:"+slot] ?? context ?? allMeetings); }}><Maximize2/></Link>
          </Button></TooltipTrigger><TooltipContent>{t("chat.expand")}</TooltipContent></Tooltip></div>
        </div>
        <SheetDescription>{t("assistant.sheetDescription")}</SheetDescription>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <ConversationView key={id ?? slot} list id={id} draftKey={"new:"+slot} context={context} entry="list"
          onCreated={created=>setListThreads(current=>({...current,[slot]:created}))}/>
        <p className="mt-2 text-center text-xs text-muted-foreground">{t("assistant.disclaimer")}</p>
      </div>
    </SheetContent>
  </Sheet>;
}
