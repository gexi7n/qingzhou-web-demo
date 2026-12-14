"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis } from "lucide-react";
import { CollectionCover } from "./collection-cover";
import { PageHeader } from "@/components/layout/page-layout";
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
    <PageHeader title={collection.name} leading={<CollectionCover id={collection.id} detail />}
      description={<p className="text-sm text-muted-foreground">{meetingCount(locale,meetings.length)}</p>}
      actions={<><AssistantPanel context={context} inline/>
      <DropdownMenu><DropdownMenuTrigger asChild><Button id="collection-detail-more" size="icon-sm" variant="ghost" aria-label={t("detail.moreActionsFor",{title:collection.name})}><Ellipsis/></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end"><DropdownMenuItem onSelect={()=>setAction("rename")}>{t("collections.renameCollection")}</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={()=>setAction("delete")}>{t("collections.deleteCollectionLabel")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></>}
    />
    {children}
    {action==="rename" && <EditDialog title={t("collections.renameCollection")} description={t("collections.organizeRelatedMeetingsTogether")} label={t("collections.collectionName")} initial={collection.name} action={t("chat.save")} close={()=>setAction(null)} onCloseAutoFocus={e=>{e.preventDefault();document.getElementById("collection-detail-more")?.focus()}} onSave={name=>update(d=>({...d,collections:d.collections.map(c=>c.id===collection.id?{...c,name,updatedAt:new Date().toISOString()}:c)}))}/>}
    {action==="delete" && <ConfirmDialog title={t("collections.deleteCollection")} description={t("collections.theMeetingsInThisCollectionWillRemain")} action={t("collections.deleteCollectionLabel")} close={()=>setAction(null)} onConfirm={()=>{update(d=>({...d,collections:d.collections.filter(c=>c.id!==collection.id),memberships:d.memberships.filter(m=>m.collectionId!==collection.id)}));router.replace("/collections")}}/>}
  </>;
}

export function CollectionDetailExample() {
  const {t}=useLocale();
  return <div className="rounded-lg border p-4"><PageHeader title="Design review · 设计评审" leading={<CollectionCover id="product" detail />} description={t("nav.meetings")} /></div>;
}
