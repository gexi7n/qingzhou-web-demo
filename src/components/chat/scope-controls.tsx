"use client";

import { useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Check, ChevronDown, Files, Folder, Layers, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent, PopoverTitle } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SelectionCheckbox } from "@/components/meetings/detail/share-selectors";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLocale } from "@/providers/locale";
import { allMeetings, dateBounds, resolveScope } from "@/lib/chat-scope";
import { meetingDateTimeLabel } from "@/lib/dates";
import type { ConversationContext, ScopeSnapshot, TimeRange, WorkspaceV2 } from "@/types";

type Translate = ReturnType<typeof useLocale>["t"];
type Panel = "meetingScope" | "timeRange" | "collections" | "meetings" | "custom";
const periods = ["all","today","last7","last30","week","month","custom"] as const;

export function scopeLabels(scope: ScopeSnapshot, t: Translate) {
  const { type, labels = [], timeRange } = scope;
  const meeting = type === "all-meetings" ? t("chat.allMeetings") : labels.length === 1
    ? labels[0] ?? t("scope.missing") : t(type === "collection" ? "scope.countCollections" : "scope.countMeetings",{count:type === "collection" ? scope.collectionIds.length : scope.meetingIds.length});
  const time = timeRange.type === "custom" ? timeRange.from + " – " + timeRange.to : t(`scope.${timeRange.type}`);
  return { meeting, time };
}

export function ScopeControls({data,context,snapshot,change}:{
  data: WorkspaceV2; context: ConversationContext; snapshot: ScopeSnapshot; change: (value: ConversationContext)=>void;
}) {
  const {t,locale} = useLocale();
  const mobile = useIsMobile();
  const keyboardInset = useKeyboardInset();
  const [panel,setPanel] = useState<Panel | null>(null);
  const [ids,setIds] = useState<string[]>([]);
  const [search,setSearch] = useState("");
  const [from,setFrom] = useState("");
  const [to,setTo] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const {meeting,time} = scopeLabels(snapshot,t);
  const collections = panel === "collections";
  const selecting = collections || panel === "meetings";
  const calendar = panel === "timeRange" || panel === "custom";
  const candidate: ConversationContext = selecting ? {
    type: collections ? "collection" : "selected-meetings",
    collectionIds: collections ? ids : [], meetingIds: collections ? [] : ids, timeRange:context.timeRange,
  } : panel === "custom" ? {...context,timeRange:{type:"custom",from,to}} : context;
  const preview = panel ? resolveScope(data,candidate,new Date()) : snapshot;
  function commit(value: ConversationContext) { change(value);setPanel(null); }
  function choose(next: "collections" | "meetings") {
    const selected=next==="collections" ? context.collectionIds : context.meetingIds;
    setIds([...selected]);setSearch("");setPanel(next);
  }
  function option(label:string, selected:boolean, click:()=>void) {
    return <Button type="button" key={label} variant="ghost" aria-pressed={selected}
      className="w-full justify-between" onClick={click}>{label}{selected && <Check/>}</Button>;
  }
  const counts = new Map<string,Set<string>>();
  if (collections) {
    const existing = new Set(data.meetings.map(m=>m.id));
    for (const membership of data.memberships) {
      if (!existing.has(membership.meetingId)) continue;
      const meetings = counts.get(membership.collectionId) ?? new Set<string>();
      meetings.add(membership.meetingId);counts.set(membership.collectionId,meetings);
    }
  }
  const rows = !selecting ? [] : (collections
    ? data.collections.map(c=>({id:c.id,name:c.name,detail: counts.get(c.id)?.size === 1 ? t("scope.oneMeeting") : t("scope.countMeetings",{count:counts.get(c.id)?.size ?? 0})}))
    : data.meetings.map(m=>({id:m.id,name:m.title,detail:meetingDateTimeLabel(m.start,locale)+" · "+t("list.minutes",{minutes:m.minutes})})))
    .filter(row=>row.name.toLowerCase().includes(search.trim().toLowerCase()));
  const Title = mobile ? SheetTitle : PopoverTitle;
  const content = panel && <>
    <header className="flex shrink-0 items-center gap-2">
      {(selecting || panel==="custom") && <Button type="button" size="icon-sm" variant="ghost" aria-label={t("scope.back")} onClick={()=>setPanel(calendar?"timeRange":"meetingScope")}><ArrowLeft/></Button>}
      <Title className="min-w-0 flex-1 text-sm font-medium">{t(`scope.${panel}`)}</Title>
      <Button type="button" size="icon-sm" variant="ghost" aria-label={t("common.close")} onClick={()=>setPanel(null)}><X/></Button>
    </header>
    {selecting && <Input aria-label={t("scope.search")} placeholder={t("scope.search")} value={search} onChange={e=>setSearch(e.target.value)}/>}
    <div className="min-h-0 overflow-y-auto overscroll-contain py-1" onFocus={e=>e.target.closest("label")?.scrollIntoView({block:"nearest"})}>
      {panel==="meetingScope" && <>
        {option(t("chat.allMeetings"),context.type==="all-meetings",()=>commit({...allMeetings,timeRange:context.timeRange}))}
        {option(t("scope.collections"),context.type==="collection",()=>choose("collections"))}
        {option(t("scope.meetings"),context.type==="meeting"||context.type==="selected-meetings",()=>choose("meetings"))}
      </>}
      {selecting && (rows.length ? rows.map(row=><label key={row.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-1 hover:bg-muted">
        <SelectionCheckbox checked={ids.includes(row.id)} onChange={checked=>setIds(current=>checked?[...current,row.id]:current.filter(id=>id!==row.id))}/>
        <span className="min-w-0"><span className="block break-words text-sm">{row.name}</span><span className="block text-xs text-muted-foreground">{row.detail}</span></span>
      </label>) : <p className="p-2 text-sm">{t("scope.noResults")}</p>)}
      {panel==="timeRange" && periods.map(period=>option(t(`scope.${period}`),snapshot.timeRange.type===period,()=>{
        if(period!=="custom")commit({...context,timeRange:{type:period}});
        else {const range=snapshot.timeRange;setFrom(range.type==="custom"?range.from:"");setTo(range.type==="custom"?range.to:"");setPanel("custom");}
      }))}
      {panel==="custom" && <div className="grid gap-3 p-1">{(["from","to"] as const).map(key=><label className="text-sm" key={key}>{t(`scope.${key}`)}
        <Input type="date" value={key==="from"?from:to} onChange={e=>(key==="from"?setFrom:setTo)(e.target.value)}/></label>)}</div>}
    </div>
    <footer className="shrink-0 space-y-2 border-t pt-2 text-xs text-muted-foreground">
      <p aria-live="polite">{selecting && t("scope.selected",{count:ids.length})+" · "}{t("scope.matches",{count:preview.effectiveCount})}</p>
      {(selecting || panel==="custom") && <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={()=>setPanel(null)}>{t("common.cancel")}</Button>
        <Button type="button" size="sm" disabled={selecting ? ids.length===0 || preview.missingIds.length===ids.length : !dateBounds(candidate.timeRange as TimeRange,new Date()).valid}
          onClick={()=>commit(candidate)}>{t(selecting?"scope.confirm":"scope.apply")}</Button></div>}
    </footer>
  </>;
  function trigger(which:"meetingScope"|"timeRange", label:string) {
    const Icon = which==="timeRange" ? CalendarDays : context.type==="all-meetings" ? Layers : context.type==="collection" ? Folder : Files;
    return <button data-scope-trigger={which} type="button" title={label} aria-label={t(`scope.${which}`)+" · "+label}
      aria-haspopup="dialog" aria-expanded={!!panel && (which==="timeRange")===calendar}
      className="inline-flex min-h-7 min-w-0 max-w-full items-center gap-1 rounded-md bg-muted px-2 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      onClick={e=>{opener.current=e.currentTarget;setPanel(which);}}><Icon className="size-3 shrink-0"/><span className="min-w-0 truncate">{label}</span><ChevronDown className="size-3 shrink-0"/></button>;
  }
  const triggers=<div className="flex min-w-0 flex-1 flex-wrap gap-1">{trigger("meetingScope",meeting)}{trigger("timeRange",time)}</div>;
  function restore(event:Event){event.preventDefault();opener.current?.focus({preventScroll:true});}
  return mobile ? <>
    {triggers}<Sheet open={!!panel} onOpenChange={value=>{if(!value)setPanel(null);}}>
      <SheetContent side="bottom"
        style={keyboardInset ? { bottom: keyboardInset, maxHeight: `min(80dvh, calc(100dvh - ${keyboardInset}px))` } : undefined}
        aria-describedby={undefined} showCloseButton={false} onCloseAutoFocus={restore} className="flex max-h-[80dvh] flex-col gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{content}</SheetContent>
    </Sheet></> :
    <Popover modal open={!!panel} onOpenChange={value=>{if(!value)setPanel(null);}}>
      <PopoverAnchor asChild>{triggers}</PopoverAnchor>
      <PopoverContent side="top" align="start" collisionPadding={10} aria-label={panel?t(`scope.${panel}`):undefined} onCloseAutoFocus={restore}
        className="flex max-h-[min(28rem,var(--radix-popover-content-available-height))] w-80 flex-col gap-3">{content}</PopoverContent>
    </Popover>;
}
