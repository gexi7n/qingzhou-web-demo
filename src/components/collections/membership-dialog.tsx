"use client";
import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "@/providers/workspace";
import { useLocale } from "@/providers/locale";
import { changeMemberships } from "@/lib/workspace-model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { SelectionCheckbox } from "@/components/meetings/detail/share-selectors";
import { useKeyboardInset } from "@/hooks/use-keyboard-inset";

function Choice({title, hint, checked, disabled, change}: {title:string;hint?:string;checked:boolean;disabled?:boolean;change:(value:boolean)=>void}) {
  return <label className="flex min-w-0 items-center gap-3 rounded-md px-2 py-2 hover:bg-accent">
    <SelectionCheckbox checked={checked} disabled={disabled} onChange={change}/>
    <span className="min-w-0"><span className="block truncate text-sm" title={title}>{title}</span><span className="text-xs text-muted-foreground">{hint}</span></span>
  </label>;
}

export function MembershipExample() {
  const [checked,setChecked]=useState(false);
  return <Choice title="Design review · 设计评审" checked={checked} change={setChecked}/>;
}

export function MembershipDialog({kind,id,close,returnFocus}: {kind:"meeting"|"collection";id:string;close:()=>void;returnFocus?:()=>void}) {
  const {t,locale}=useLocale();
  const {data,update,notify}=useWorkspace();
  const inset=useKeyboardInset();
  const adding=kind==="collection";
  const target=adding?data.collections.find(c=>c.id===id):data.meetings.find(m=>m.id===id);
  const attached=new Set(data.memberships.filter(p=>adding?p.collectionId===id:p.meetingId===id).map(p=>adding?p.meetingId:p.collectionId));
  const [initial]=useState(()=>adding?new Set<string>():attached);
  const [selected,setSelected]=useState(()=>new Set(initial));
  const [query,setQuery]=useState("");
  const choices=adding?data.meetings.map(m=>({id:m.id,title:m.title,hint:new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(new Date(m.start))+" · "+t("list.minutes",{minutes:m.minutes})})):data.collections.map(c=>({id:c.id,title:c.name,hint:""}));
  const valid=new Set(choices.map(c=>c.id));
  const add=[...selected].filter(k=>valid.has(k) && !initial.has(k) && !attached.has(k));
  const remove=[...initial].filter(k=>valid.has(k) && !selected.has(k) && attached.has(k));
  const rows=choices.filter(c=>c.title.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
  function save() {
    const pair=(key:string)=>({meetingId:adding?key:id,collectionId:adding?id:key});
    try {
      update(d=>changeMemberships(d,add.map(k=>({...pair(k),addedAt:new Date().toISOString()})),remove.map(pair)),{readLatest:true,requirePersistence:true});
      close();
    } catch { notify(t("storage.unavailable")); }
  }
  const search=t(adding?"list.search":"collections.searchCollections");
  return <Dialog open onOpenChange={open=>{if(!open)close()}}>
    <DialogContent className="flex flex-col overflow-hidden max-sm:p-4" style={{maxHeight:`calc(100dvh - ${inset+24}px)`,top:`calc(50% - ${inset/2}px)`}} onCloseAutoFocus={returnFocus?e=>{e.preventDefault();returnFocus()}:undefined}>
      <DialogHeader className="shrink-0 pr-5"><DialogTitle>{t(adding?"membership.addMeetings":"membership.manage")}</DialogTitle><DialogDescription className="truncate" title={target && "title" in target?target.title:undefined}>{adding?t("membership.addHint"):target && "title" in target?target.title:t("list.missing")}</DialogDescription></DialogHeader>
      <Input className="shrink-0" aria-label={search} placeholder={search} value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="min-h-0 max-h-80 overflow-y-auto">
        {rows.map(c=><Choice key={c.id} title={c.title} hint={adding&&attached.has(c.id)?c.hint+" · "+t("membership.already"):c.hint} checked={(adding&&attached.has(c.id))||selected.has(c.id)} disabled={adding&&attached.has(c.id)} change={on=>setSelected(prev=>{const next=new Set(prev);if(on)next.add(c.id);else next.delete(c.id);return next})}/>)}
        {!rows.length && <p className="p-3 text-sm">{t("scope.noResults")} {!adding&&!choices.length&&<Link className="underline" href="/collections">{t("list.backCollections")}</Link>}</p>}
      </div>
      <DialogFooter className="shrink-0 flex-row justify-end"><Button variant="outline" onClick={close}>{t("common.cancel")}</Button><Button disabled={!target||!add.length&&!remove.length} onClick={save}>{adding?t("membership.addN",{count:add.length}):t("list.save")}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
