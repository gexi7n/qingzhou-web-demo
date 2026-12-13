"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FolderClosed, Ellipsis } from "lucide-react";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import type { Collection, Meeting, ConversationContext } from "@/types";
import { meetingCount } from "@/lib/i18n/messages";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { ConfirmDialog, EditDialog } from "@/components/shared/edit-dialog";
import { AssistantPanel } from "@/components/assistant/assistant-panel";

export function CollectionDetail({collection,meetings,context,children}: {collection:Collection;meetings:Meeting[];context:ConversationContext;children:ReactNode}) {
  const {t,locale}=useLocale();
  const {update}=useWorkspace();
  const router=useRouter();
  const [action,setAction]=useState<"rename"|"delete"|null>(null);
  return <>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0"><h1 className="flex items-start gap-2 text-2xl font-semibold"><FolderClosed className="mt-1 size-6 shrink-0"/><span className="min-w-0 wrap-anywhere">{collection.name}</span></h1>
      <p className="mt-1 text-sm text-muted-foreground">{meetingCount(locale,meetings.length)}</p></div>
      <div className="flex items-center gap-2"><AssistantPanel context={context} inline/>
      <DropdownMenu><DropdownMenuTrigger asChild><Button id="collection-detail-more" size="icon-sm" variant="ghost" aria-label={t("detail.moreActionsFor",{title:collection.name})}><Ellipsis/></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>setAction("rename")}>{t("collections.renameCollection")}</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={()=>setAction("delete")}>{t("collections.deleteCollectionLabel")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
    </header>
    {children}
    {action==="rename" && <EditDialog title={t("collections.renameCollection")} description={t("collections.organizeRelatedMeetingsTogether")} label={t("collections.collectionName")} initial={collection.name} action={t("chat.save")} close={()=>setAction(null)} onCloseAutoFocus={e=>{e.preventDefault();document.getElementById("collection-detail-more")?.focus()}} onSave={name=>update(d=>({...d,collections:d.collections.map(c=>c.id===collection.id?{...c,name,updatedAt:new Date().toISOString()}:c)}))}/>}
    {action==="delete" && <ConfirmDialog title={t("collections.deleteCollection")} description={t("collections.theMeetingsInThisCollectionWillRemain")} action={t("collections.deleteCollectionLabel")} close={()=>setAction(null)} onConfirm={()=>{update(d=>({...d,collections:d.collections.filter(c=>c.id!==collection.id),memberships:d.memberships.filter(m=>m.collectionId!==collection.id)}));router.replace("/collections")}}/>}
  </>;
}

export function CollectionDetailExample() {
  const {t}=useLocale();
  return <div className="rounded-lg border p-4"><h3>{t("nav.meetings")}</h3>Design review · 设计评审</div>;
}
