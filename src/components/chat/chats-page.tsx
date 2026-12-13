"use client";
import { useLocale } from "@/providers/locale";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SquarePen, History, PanelLeftClose, Ellipsis } from "lucide-react";
import { newChatHref, useChatHistory } from "./chat-layout";
import { useSidebar } from "@/components/ui/sidebar";
import { ordinary, meetingContext } from "@/lib/conversation-identity";
import { dateKey } from "@/lib/dates";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/providers/workspace";
import { useHistoryManagement } from "./history-management";
import { ConversationView } from "./conversation-view";
import type { Conversation } from "@/types";
export function ChatsPage({
  id,
  draftKey = "",
}: {
  id?: string;
  draftKey?: string;
}) {
  const { t } = useLocale();
  const { data } = useWorkspace();
  const keyboardInset = useKeyboardInset();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const {dialogs, setEdit, setRemove} = useHistoryManagement(removed => { if (id === removed) router.push("/chat"); });
  const { changingChat, openChat, composerFocusRef, selectionFocusRef, expanded, setExpanded, setListThreads } = useChatHistory();
  const { openMobile, setOpenMobile } = useSidebar();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (id && selectionFocusRef.current === id) {
      heading.current?.focus();
      selectionFocusRef.current = null;
    }
  }, [id, selectionFocusRef]);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (id && composerFocusRef.current === id) {
      input.current?.focus({ preventScroll: true });
      composerFocusRef.current = null;
    }
  }, [id, composerFocusRef]);
  const root = useRef<HTMLDivElement>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const [overlay, setOverlay] = useState(false);
  const [sheet, setSheet] = useState(false);
  const key = id ?? "new:" + draftKey;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const narrow = entry.contentRect.width < 240 + 640;
      setOverlay(narrow);
      if (!narrow) setSheet(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  function openHistory() {
    if (overlay) {
      setOpenMobile(false);
      setSheet(true);
    } else {
      setExpanded(true);
    }
  }

  const now = new Date();
  function cutoff(days: number) {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return dateKey(d);
  }
  const groups = [
    ["date.today", cutoff(0)], ["date.yesterday", cutoff(1)],
    ["chat.weekGroup", cutoff(7)], ["chat.monthGroup", cutoff(30)], ["chat.older", ""],
  ] as const;
  const matches = data.conversations
    .filter(ordinary)
    .filter((conversation) => conversation.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt));
  const lists = groups.map(() => [] as Conversation[]);
  for (const conversation of matches) {
    const day = new Date(conversation.updatedAt ?? conversation.createdAt);
    const stamp = Number.isNaN(day.getTime()) ? "" : dateKey(day);
    const groupIndex = groups.findIndex(([, limit]) => stamp >= limit);
    lists[groupIndex].push(conversation);
  }
  const history = (
    <>
      <div className="flex h-12 shrink-0 items-center justify-between px-3">
        <h2 className="text-sm font-medium">{t("chat.historyHeading")}</h2>
        {!overlay && (
          <IconActionButton label={t("chat.hideHistory")} onClick={() => setExpanded(false)}>
            <PanelLeftClose />
          </IconActionButton>
        )}
      </div>
      <div className="px-3 pb-2">
        <Input aria-label={t("chat.search")} placeholder={t("chat.searchHint")}
          value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {!matches.length && <p className="p-2 text-sm text-muted-foreground">{t("chat.noHistoryMatches")}</p>}
        {groups.map(([group], index) => lists[index].length > 0 && (
          <section key={group}>
            <h3 className="px-2 pt-4 pb-1 text-xs font-medium text-muted-foreground">{t(group)}</h3>
            {lists[index].map((conversation) => {
              const selected = id === conversation.id;
              return (
                <div key={conversation.id} className={"group flex h-9 items-center rounded-md pr-1 hover:bg-muted " + (selected ? "bg-accent" : "")}>
                  <Link href={"/chat/" + conversation.id} aria-current={selected ? "page" : undefined}
                    title={conversation.title}
                    onNavigate={event => {
                      event.preventDefault();
                      selectionFocusRef.current = overlay && !selected ? conversation.id : null;
                      setSheet(false);
                      openChat("/chat/" + conversation.id);
                    }}
                    className="min-w-0 flex-1 truncate rounded px-2 py-1 text-sm focus-visible:ring-2 focus-visible:ring-ring">
                    {conversation.title}
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-xs"
                        aria-label={t("detail.moreActionsFor", { title: conversation.title })}
                        className={selected ? "" : "[@media(hover:hover)_and_(pointer:fine)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100"}>
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEdit(conversation)}>{t("chat.rename")}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setRemove(conversation)}>{t("chat.delete")}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
  return (
    <>
      <div ref={root} data-chat-workspace className="flex min-h-0 flex-1 overflow-hidden" style={keyboardInset ? {marginBottom: keyboardInset} : undefined}>
        {!overlay && expanded && <aside aria-label={t("chat.historyHeading")} className="flex w-60 shrink-0 flex-col border-r">{history}</aside>}
        <Sheet open={overlay && sheet && !openMobile} onOpenChange={setSheet}>
          <SheetContent style={keyboardInset ? { bottom: keyboardInset, height: "auto" } : undefined} onCloseAutoFocus={(event) => {
              event.preventDefault();
              historyButton.current?.focus();
            }} side="left" aria-describedby={undefined} className="w-72 max-w-[90vw] gap-0"><SheetTitle className="sr-only">{t("chat.historyHeading")}</SheetTitle>{history}</SheetContent>
        </Sheet>
        <section className="flex min-h-0 min-w-0 flex-1 flex-col pb-[max(.75rem,env(safe-area-inset-bottom))]">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
            {(overlay || !expanded) && <Button ref={historyButton} variant="ghost" size="icon-sm" aria-label={t("chat.historyHeading")} onClick={openHistory}><History /></Button>}
            <h1 ref={heading} tabIndex={-1} className="min-w-0 flex-1 truncate text-sm font-medium">{data.conversations.find(c => c.id === id)?.title ?? t("nav.aiChats")}</h1>
            <IconActionButton label={t("nav.newChat")} onClick={() => openChat(newChatHref())}><SquarePen /></IconActionButton>
          </header>
          <div inert={changingChat} aria-busy={changingChat} className="mx-auto flex min-h-0 w-full max-w-[832px] flex-1 flex-col px-4">
            <ConversationView key={key} workspaceInput={input} id={id} draftKey={key}
              entry={draftKey.startsWith("meeting:") ? "meeting" : draftKey.startsWith("list:") ? "list" : "global"}
              initialMeeting={draftKey.startsWith("meeting:") ? draftKey.slice(8) : undefined}
              context={draftKey.startsWith("meeting:") ? meetingContext(draftKey.slice(8)) :
                draftKey.startsWith("list:collection:") ? {type:"collection",meetingIds:[],collectionIds:[draftKey.slice(16)]} : undefined}
              onCreated={(newId) => {
                if (draftKey.startsWith("list:")) setListThreads(current => ({...current,[draftKey]:newId}));
                composerFocusRef.current = newId;
                router.replace("/chat/" + newId);
              }} />
            <p className="mt-2 text-center text-xs text-muted-foreground">{t("assistant.disclaimer")}</p>
          </div>
        </section>
      </div>
      {dialogs}
    </>
  );
}
