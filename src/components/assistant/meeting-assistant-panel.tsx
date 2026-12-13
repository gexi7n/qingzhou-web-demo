"use client";

import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { useLocale } from "@/providers/locale";
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useHistoryManagement } from "@/components/chat/history-management";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/providers/workspace";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Ellipsis, History, Maximize2, SquarePen, X } from "lucide-react";
import { IconActionButton } from "@/components/shared/icon-action-button";
import {
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { MeetingIntent } from "@/lib/meeting-reply";

const defaultWidth = 420;
const minWidth = 360;
const maxWidth = 640;
const readingWidth = 520;
const widthPreference = "qingzhou.meeting-assistant.width";
export const assistantConversationClass = "min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5";

const clampWidth = (width: number, maximum = maxWidth) =>
  Math.min(maximum, Math.max(minWidth, Math.round(width)));

function readWidth() {
  try {
    const stored = Number(window.localStorage.getItem(widthPreference));
    if (stored >= minWidth && stored <= maxWidth) return stored;
  } catch {
    // Preferences are optional when browser storage is restricted.
  }
  return defaultWidth;
}

export function useMeetingAssistantLayout(
  workspace: RefObject<HTMLElement | null>,
  { persist = true, minimumReadingWidth = readingWidth } = {},
) {
  const [available, setAvailable] = useState(0);
  const [preferred, setPreferred] = useState(() => persist ? readWidth() : defaultWidth);
  const [dragWidth, setDragWidth] = useState<number>();
  useLayoutEffect(() => {
    const element = workspace.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [workspace]);

  const docked = available >= minimumReadingWidth + minWidth;
  const maximum = Math.max(minWidth, Math.min(maxWidth, available - minimumReadingWidth));
  const width = clampWidth(dragWidth ?? preferred, maximum);
  function preferWidth(next: number) {
    const clamped = clampWidth(next);
    setDragWidth(undefined);
    setPreferred(clamped);
    if (persist) {
      try {
        window.localStorage.setItem(widthPreference, String(clamped));
      } catch {
        // Keep the in-session width when the preference cannot be persisted.
      }
    }
  }
  function applyWidth(next: number, commit = false) {
    const clamped = clampWidth(next, maximum);
    if (commit) preferWidth(clamped);
    else setDragWidth(clamped);
  }

  return { docked, width, maximum, applyWidth, preferWidth, cancelResize: () => setDragWidth(undefined) };
}

type AssistantLayout = ReturnType<typeof useMeetingAssistantLayout>;

export type AssistantContext = MeetingIntent | "legacy";

const intentLabels = {
  ask: "assistant.askAI",
  "refine-summary": "assistant.refineSummary",
  clarification: "clarification.context",
  legacy: "assistant.previous",
} as const satisfies Record<AssistantContext, string>;

export function MeetingAssistantPanel({
  open, onClose, heading, meeting, intent, layout, conversations, onSelectChat, onNewChat, onDeleted, previewHistory, conversationHref, onExpand, expandBusy, children,
}: {
  open: boolean;
  onClose: () => void;
  heading: RefObject<HTMLHeadingElement | null>;
  meeting: { id: string; title: string };
  intent: AssistantContext;
  layout: AssistantLayout;
  conversations?: ReadonlyArray<{ id: string; title: string; cross?: boolean; meetingIntent?: MeetingIntent }>;
  onSelectChat?: (id: string) => void;
  onDeleted?: (id:string)=>void;
  previewHistory?: boolean;
  onNewChat?: () => void;
  conversationHref?: string;
  onExpand?: () => void;
  expandBusy?: boolean;
  children: ReactNode;
}) {
  const keyboardInset = useKeyboardInset();
  const { t } = useLocale();
  const drag = useRef<{ pointer: number; origin: number; width: number } | null>(null);
  const paneId = useId();
  const { docked, width, maximum, applyWidth, cancelResize } = layout;

  useLayoutEffect(() => {
    if (open && docked) heading.current?.focus({ preventScroll: true });
  }, [open, docked, heading]);

  if (!open) return null;
  const Title = docked ? "h2" : SheetTitle;
  const content = (
    <>
      <header className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b px-4 py-2">
        <div className="min-w-0">
          <Title ref={heading} tabIndex={-1} className="text-sm font-semibold">
            {t("assistant.title")}
          </Title>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{t(intentLabels[intent])}</p>
          {!docked && (
            <SheetDescription className="sr-only">
              {t(intentLabels[intent])} · {meeting.title}
            </SheetDescription>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {conversations && onSelectChat && (previewHistory ? <HistoryMenu rows={conversations} onSelectChat={onSelectChat}/> : <PanelHistory rows={conversations} onSelectChat={onSelectChat} onDeleted={onDeleted}/> )}
          {intent === "ask" && onNewChat && (
            <IconActionButton label={t("assistant.newChat")} onClick={onNewChat}><SquarePen aria-hidden /></IconActionButton>
          )}
          {intent === "ask" && expandBusy && <IconActionButton label={t("chat.expand")} disabled><Maximize2/></IconActionButton>}
          {intent === "ask" && conversationHref && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon-sm">
                  <Link href={conversationHref} onNavigate={onExpand} aria-label={t("chat.expand")}><Maximize2 aria-hidden className="size-4" /></Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("chat.expand")}</TooltipContent>
            </Tooltip>
          )}
          <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-5" />
          <IconActionButton label={t("assistant.close")} onClick={onClose}><X aria-hidden /></IconActionButton>
        </div>
      </header>
      {children}
    </>
  );
  const context = { id: paneId, "data-assistant-meeting": meeting.id, "data-assistant-intent": intent };

  if (docked) {
    return (
      <aside
        aria-label={t("assistant.panel")}
        {...context}
        className="relative flex min-h-0 min-w-0 shrink-0 flex-col border-l bg-background"
        style={{ width }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing && event.keyCode !== 229) {
            event.stopPropagation();
            onClose();
          }
        }}
      >
        <div
          role="separator"
          aria-label={t("assistant.resize")}
          aria-orientation="vertical"
          aria-controls={paneId}
          aria-valuemin={minWidth}
          aria-valuemax={maximum}
          aria-valuenow={width}
          tabIndex={0}
          className="absolute inset-y-0 -left-1 z-10 w-2 touch-none cursor-col-resize select-none hover:bg-ring/30 focus-visible:bg-ring/40 focus-visible:outline-2 focus-visible:outline-ring"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { pointer: event.pointerId, origin: event.clientX, width };
          }}
          onPointerMove={(event) => {
            const current = drag.current;
            if (current?.pointer === event.pointerId) applyWidth(current.width + current.origin - event.clientX);
          }}
          onPointerUp={(event) => {
            const current = drag.current;
            if (current?.pointer !== event.pointerId) return;
            drag.current = null;
            applyWidth(current.width + current.origin - event.clientX, true);
          }}
          onLostPointerCapture={() => {
            if (!drag.current) return;
            drag.current = null;
            cancelResize();
          }}
          onKeyDown={(event) => {
            const options: Record<string, number> = {
              ArrowLeft: width + 16, ArrowRight: width - 16, Home: minWidth, End: maximum,
            };
            const next = options[event.key];
            if (next === undefined || event.nativeEvent.isComposing) return;
            event.preventDefault();
            applyWidth(next, true);
          }}
        />
        {content}
      </aside>
    );
  }
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent
        aria-label={t("assistant.panel")}
        {...context}
        showCloseButton={false}
        style={keyboardInset ? { bottom: keyboardInset, height: "auto" } : undefined}
        className="min-h-0 w-full gap-0 shadow-none sm:max-w-[420px]"
        onEscapeKeyDown={(event) => {
          if (event.isComposing || event.keyCode === 229) event.preventDefault();
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {content}
      </SheetContent>
    </Sheet>
  );
}


type HistoryProps = {
  rows: ReadonlyArray<{id:string;title:string;cross?:boolean;meetingIntent?:MeetingIntent}>;
  onSelectChat:(id:string)=>void;
};
export function PanelHistory({rows,onSelectChat,onDeleted}: HistoryProps & {onDeleted?:(id:string)=>void}) {
  const {data}=useWorkspace();
  const {setEdit,setRemove,dialogs}=useHistoryManagement(id=>onDeleted?.(id));
  return <><HistoryMenu rows={rows} onSelectChat={onSelectChat} manage={(id,action)=>{
    const row=data.conversations.find(c=>c.id===id);
    if(row) (action==="rename" ? setEdit : setRemove)(row);
  }}/>{dialogs}</>;
}
function HistoryMenu({rows,onSelectChat,manage}:HistoryProps & {manage?:(id:string, action:"rename"|"delete")=>void}) {
  const {t}=useLocale();
  const [query,setQuery]=useState("");
  const conversations=rows.filter(row=>row.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
            <DropdownMenu modal={false} onOpenChange={open=>{if(open)setQuery("");}}>
              <DropdownMenuTrigger asChild>
                <IconActionButton label={t("assistant.history")}><History aria-hidden /></IconActionButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-[min(24rem,70dvh)] w-60 overflow-y-auto">
                <div className="p-1"><Input aria-label={t("chat.search")} placeholder={t("chat.searchHint")} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key.length===1)e.stopPropagation();}} /></div>
                {conversations.length ? (Object.keys(intentLabels) as AssistantContext[]).map(type => {
                  const chats = conversations.filter(chat => (chat.meetingIntent ?? "legacy") === type);
                  if (!chats.length) return null;
                  return (
                    <DropdownMenuGroup key={type} aria-label={t(intentLabels[type])}>
                      <DropdownMenuLabel>{t(intentLabels[type])}</DropdownMenuLabel>
                      {chats.map(chat => (
                        <div className="flex items-center" key={chat.id}><DropdownMenuItem title={chat.title} className="min-w-0 flex-1" onSelect={() => onSelectChat(chat.id)}>
                          <span className="min-w-0 truncate">{chat.title}{chat.cross && <small className="block truncate text-muted-foreground">{t("chat.crossMeeting")}</small>}</span>
                        </DropdownMenuItem>
                        {manage && chat.meetingIntent === "ask" && <DropdownMenuSub><DropdownMenuSubTrigger aria-label={t("detail.moreActionsFor",{title:chat.title})} className="shrink-0 px-2"><Ellipsis className="size-4"/></DropdownMenuSubTrigger><DropdownMenuSubContent>
                          <DropdownMenuItem onSelect={()=>manage(chat.id,"rename")}>{t("chat.rename")}</DropdownMenuItem>
                          <DropdownMenuItem onSelect={()=>manage(chat.id,"delete")}>{t("chat.delete")}</DropdownMenuItem>
                        </DropdownMenuSubContent></DropdownMenuSub>}</div>
                      ))}
                    </DropdownMenuGroup>
                  );
                }) : <DropdownMenuItem disabled>{t("assistant.noHistory")}</DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>

</>;
}
