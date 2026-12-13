"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderClosed, Ellipsis } from "lucide-react";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import type { Collection, Meeting, Person, Entity, ConversationContext } from "@/types";
import { meetingCount } from "@/lib/i18n/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { ConfirmDialog, EditDialog } from "@/components/shared/edit-dialog";
import { ParticipantAvatar } from "@/components/meetings/participant-avatars";
import { RadixTabs } from "@/components/meetings/detail/tabs";
import { AssistantPanel } from "@/components/assistant/assistant-panel";

function relationCounts(meetings: Meeting[], ids: (meeting: Meeting) => string[]) {
  const counts = new Map<string, number>();
  for (const meeting of meetings) {
    for (const id of new Set(ids(meeting))) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

function Directory({kind, rows, counts}: {kind: "people" | "entities"; rows: (Person | Entity)[]; counts: Map<string, number>}) {
  const {t,locale}=useLocale();
  const [query,setQuery]=useState("");
  const matches=rows.filter(row=>row.name.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
  const label=t(kind==="people"?"detail.searchPeople":"collections.searchEntities");
  return <>
    <Input type="search" aria-label={label} placeholder={label} value={query} onChange={e=>setQuery(e.target.value)} className="mb-4 sm:max-w-72"/>
    {matches.length ? <div className="divide-y rounded-lg border">{matches.map(row=><Link key={row.id} href={'/collections/'+kind+'/'+encodeURIComponent(row.id)} className="flex items-center gap-3 p-3 hover:bg-accent">
      {"avatar" in row && <ParticipantAvatar {...row} size="segment"/>}
      <div className="min-w-0 flex-1 wrap-anywhere">{row.name}{"type" in row && <div className="text-xs text-muted-foreground">{row.type}</div>}</div>
      <span className="shrink-0 text-xs text-muted-foreground">{meetingCount(locale,counts.get(row.id) ?? 0)}</span>
    </Link>)}</div> : <Empty className="border"><EmptyTitle>{query.trim()?t("scope.noResults"):t(kind==="people"?"collections.noPeople":"collections.noEntities")}</EmptyTitle></Empty>}
  </>;
}

function CollectionTabs({name,render}: {name:string;render:(id:string)=>ReactNode}) {
  const {t}=useLocale();
  const [tab,setTab]=useState("meetings");
  return <RadixTabs label={name} value={tab} change={setTab} views={([{id:"meetings",label:t("nav.meetings")},{id:"people",label:t("nav.people")},{id:"entities",label:t("nav.entities")}])} render={render}/>;
}

export function CollectionDetail({collection,meetings,context,children}: {collection:Collection;meetings:Meeting[];context:ConversationContext;children:ReactNode}) {
  const {t,locale}=useLocale();
  const {data,update}=useWorkspace();
  const router=useRouter();
  const [action,setAction]=useState<"rename"|"delete"|null>(null);
  const personCounts=relationCounts(meetings,m=>m.participants);
  const entityCounts=relationCounts(meetings,m=>m.entityIds??[]);
  const people=data.people.filter(p=>personCounts.has(p.id));
  const entities=data.entities.filter(e=>entityCounts.has(e.id));
  return <>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><h1 className="flex items-start gap-2 text-2xl font-semibold"><FolderClosed className="mt-1 size-6 shrink-0"/><span className="min-w-0 wrap-anywhere">{collection.name}</span></h1>
      <p className="mt-1 text-sm text-muted-foreground">{meetingCount(locale,meetings.length)} · {t("nav.people")} {people.length} · {t("nav.entities")} {entities.length}</p></div>
      <div className="flex items-center gap-2"><AssistantPanel context={context} inline/>
      <DropdownMenu><DropdownMenuTrigger asChild><Button id="collection-detail-more" size="icon-sm" variant="ghost" aria-label={t("detail.moreActionsFor",{title:collection.name})}><Ellipsis/></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>setAction("rename")}>{t("collections.renameCollection")}</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={()=>setAction("delete")}>{t("collections.deleteCollectionLabel")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
    </header>
    <CollectionTabs name={collection.name} render={id=>id==="meetings"?children:id==="people"?<Directory kind="people" rows={people} counts={personCounts}/>:<Directory kind="entities" rows={entities} counts={entityCounts}/>}/>
    {action==="rename" && <EditDialog title={t("collections.renameCollection")} description={t("collections.organizeRelatedMeetingsTogether")} label={t("collections.collectionName")} initial={collection.name} action={t("chat.save")} close={()=>setAction(null)} onCloseAutoFocus={e=>{e.preventDefault();document.getElementById("collection-detail-more")?.focus()}} onSave={name=>update(d=>({...d,collections:d.collections.map(c=>c.id===collection.id?{...c,name,updatedAt:new Date().toISOString()}:c)}))}/>}
    {action==="delete" && <ConfirmDialog title={t("collections.deleteCollection")} description={t("collections.theMeetingsInThisCollectionWillRemain")} action={t("collections.deleteCollectionLabel")} close={()=>setAction(null)} onConfirm={()=>{update(d=>({...d,collections:d.collections.filter(c=>c.id!==collection.id),memberships:d.memberships.filter(m=>m.collectionId!==collection.id)}));router.replace("/collections")}}/>}
  </>;
}

export function CollectionDetailExample() {
  const {t}=useLocale();
  return <CollectionTabs name={t("nav.collections")} render={id=><div className="rounded-lg border p-4">{id==="meetings"?"Design review · 设计评审":id==="people"?"Lin · 林":"Qingzhou Web"}</div>}/>;
}
