"use client";

import { meetingCount } from "@/lib/i18n/messages";
import { useLocale } from "@/providers/locale";
import { resolveScope } from "@/lib/chat-scope";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { FolderClosed, Grid2X2, List, Ellipsis, Users, Shapes, Plus, Pencil, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-layout";
import { FavoriteIcon } from "@/components/shared/favorite-button";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkspace } from "@/providers/workspace";
import { EditDialog, ConfirmDialog } from "@/components/shared/edit-dialog";
import type { Collection } from "@/types";
const viewKey = "qingzhou.collections.view";
let memoryView = false;
function readList() {
  try { return localStorage.getItem(viewKey) === "list"; } catch { return memoryView; }
}
function subscribeView(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(viewKey, listener);
  return () => { window.removeEventListener("storage", listener); window.removeEventListener(viewKey, listener); };
}
function view(next: boolean) {
  memoryView = next;
  try { localStorage.setItem(viewKey, next ? "list" : "grid"); } catch {}
  window.dispatchEvent(new Event(viewKey));
}
function returnFocus(event: Event, id?: string) {
  event.preventDefault();
  const trigger = id ? document.getElementById("collection-more-" + id) : null;
  (trigger ?? document.getElementById("collections-new"))?.focus({ preventScroll: true });
}
export function CollectionsPage() {
  const { t, locale } = useLocale();
  const { data, update, ready } = useWorkspace();
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<Collection | "new" | null>(null);
  const [remove, setRemove] = useState<Collection | null>(null);
  const list = useSyncExternalStore(subscribeView, readList, () => false);
  const [sort, setSort] = useState<"latest" | "name" | "count">("latest");
  const starts = new Map(data.meetings.map(m => [m.id, Date.parse(m.start)]));
  const collator = new Intl.Collator(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const filtered = data.collections.filter(c => c.name.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale))).map(c => {
    const scope = resolveScope(data, { type: "collection", collectionIds: [c.id], meetingIds: [] }, new Date());
    const latest = scope.effectiveMeetingIds.reduce((max, id) => {
      const start = starts.get(id);
      return start !== undefined && Number.isFinite(start) ? Math.max(max, start) : max;
    }, -Infinity);
    return { c, count: scope.effectiveCount, latest };
  }).sort((a,b) => (sort === "latest" ? b.latest - a.latest : sort === "count" ? b.count - a.count : 0)
    || collator.compare(a.c.name,b.c.name) || a.c.id.localeCompare(b.c.id));
  return (
    <>
      <PageHeader
        title={t("nav.collections")}
        actions={
          <Button id="collections-new" onClick={() => setEdit("new")}>
            <Plus />
            {t("collections.newCollection")}
          </Button>
        }
      />
      <div className="@container/collections space-y-6">
        <section>
          <h2 className="mb-3 text-sm font-medium">{t("collections.smartLists")}</h2>
          <div className="grid gap-3 @min-[640px]/collections:grid-cols-3">
            {[
              {
                id: "favorites",
                name: t("nav.favorites"),
                icon: FavoriteIcon,
                count: data.meetings.filter((m) => m.isFavorite).length,
              },
              {
                id: "people",
                name: t("nav.people"),
                icon: Users,
                count: data.people.length,
              },
              {
                id: "entities",
                name: t("nav.entities"),
                icon: Shapes,
                count: data.entities.length,
              },
            ].map(({ id, name, icon: Icon, count }) => (
              <Link
                key={id}
                href={"/collections/" + id}
                className="flex items-center gap-3 rounded-lg border p-4 hover:bg-accent"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted"><Icon className={id === "favorites" ? "size-5 text-favorite-active" : "size-5"} /></span>
                <span className="text-sm font-medium">{name}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {count}
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-sm font-medium">
            {t("collections.myCollections")} {data.collections.length}
          </h2>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Input aria-label={t("collections.searchCollections")} placeholder={t("collections.searchCollectionsPlaceholder")} value={query} onChange={e=>setQuery(e.target.value)} className="w-full @min-[640px]/collections:w-64" />
            {query && <Button variant="ghost" size="sm" onClick={()=>setQuery("")}>{t("list.clearSearch")}</Button>}
            <label className="flex items-center gap-2 text-sm">{t("collections.sort")}<select className="rounded-md border bg-background p-2" value={sort} onChange={e=>setSort(e.target.value as typeof sort)}>
              {(["latest","name","count"] as const).map(key=><option key={key} value={key}>{t(`collections.${key}`)}</option>)}
            </select></label>
            <IconActionButton label={t("collections.grid")} aria-pressed={!list} className={!list?"bg-muted":""} onClick={()=>view(false)}><Grid2X2/></IconActionButton>
            <IconActionButton label={t("collections.list")} aria-pressed={list} className={list?"bg-muted":""} onClick={()=>view(true)}><List/></IconActionButton>
            {query.trim() && <span role="status" className="text-xs text-muted-foreground">{t("collections.matches",{count:filtered.length})}</span>}
          </div>
          <div data-collection-items className={list ? "divide-y rounded-lg border" : "grid gap-3 @min-[640px]/collections:grid-cols-2 @min-[960px]/collections:grid-cols-3"}>
            {filtered.map(({c,count,latest}) => <CollectionEntry key={c.id} c={c} count={count} dateLabel={Number.isFinite(latest)?date.format(latest):t("collections.noMeetings")} list={list} onRename={()=>setEdit(c)} onDelete={()=>setRemove(c)}/>)}
            {ready && !filtered.length && (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {query.trim()
                  ? t("collections.noMatchingCollections")
                  : t("collections.createYourFirstCollection")}
              </p>
            )}
          </div>
        </section>
      </div>
      {edit && (
        <EditDialog
          title={edit === "new" ? t("collections.newCollection") : t("collections.renameCollection")}
          description={t("collections.organizeRelatedMeetingsTogether")}
          label={t("collections.collectionName")}
          initial={edit === "new" ? "" : edit.name}
          action={edit === "new" ? t("collections.create") : t("chat.save")}
          onCloseAutoFocus={event => returnFocus(event, edit === "new" ? undefined : edit.id)}
          close={() => setEdit(null)}
          onSave={(name) => {
            if (edit === "new") setQuery("");
            const now = new Date().toISOString();
            update((d) => ({
              ...d,
              collections:
                edit === "new"
                  ? [
                      ...d.collections,
                      {
                        id: crypto.randomUUID(),
                        name,
                        description: "",
                        tone: d.collections.length % 5,
                        coverType: "preset",
                        cover: "preset-" + (d.collections.length % 5),
                        createdAt: now,
                        updatedAt: now,
                      },
                    ]
                  : d.collections.map((c) =>
                      c.id === edit.id ? { ...c, name, updatedAt: now } : c,
                    ),
            }));
          }}
        />
      )}
      {remove && (
        <ConfirmDialog
          title={t("collections.deleteCollection")}
          description={t("collections.theMeetingsInThisCollectionWillRemain")}
          action={t("collections.deleteCollectionLabel")}
          onCloseAutoFocus={event => returnFocus(event, remove.id)}
          close={() => setRemove(null)}
          onConfirm={() =>
            update((d) => ({
              ...d,
              collections: d.collections.filter((c) => c.id !== remove.id),
              memberships: d.memberships.filter(
                (x) => x.collectionId !== remove.id,
              ),
            }))
          }
        />
      )}
    </>
  );
}
export function AssociationList({ kind }: { kind: "people" | "entities" }) {
  const { t, locale } = useLocale();
  const { data } = useWorkspace();
  const items = data[kind];
  return (
    <div className="space-y-5">
      <Link
        className="text-sm text-muted-foreground hover:underline"
        href="/collections"
      >
        {t("list.backCollections")}
      </Link>
      <h1 className="text-3xl font-semibold capitalize">{t(kind === "people" ? "nav.people" : "nav.entities")}</h1>
      <div className="divide-y rounded-lg border">
        {items.map((item) => (
          <Link
            key={item.id}
            href={"/collections/" + kind + "/" + item.id}
            className="flex items-center justify-between p-4 hover:bg-accent"
          >
            <span>{item.name}</span>
            <span className="text-sm text-muted-foreground">
              {meetingCount(locale, data.meetings.filter((m) =>
                  kind === "people"
                    ? m.participants.includes(item.id)
                    : m.entityIds?.includes(item.id),
                ).length)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function CollectionEntry({c,count,dateLabel,list,onRename,onDelete}: {c: Pick<Collection,"id"|"name">; count:number; dateLabel:string; list:boolean; onRename:()=>void; onDelete:()=>void}) {
  const {t,locale}=useLocale();
  return <article data-collection-id={c.id} className={`relative flex min-w-0 items-center gap-3 p-4 hover:bg-accent ${list?"":"rounded-lg border"}`}>
              <FolderClosed className="size-6 shrink-0 text-muted-foreground"/>
              <div className="min-w-0 flex-1">
                <Link href={"/collections/"+c.id} title={c.name} className="after:absolute after:inset-0 focus-visible:outline-ring"><span className={`text-sm font-medium ${list?"block truncate":"line-clamp-2 wrap-anywhere"}`}>{c.name}</span></Link>
                <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground"><span>{meetingCount(locale,count)}</span><span>{dateLabel}</span></div>
              </div>
              <DropdownMenu><DropdownMenuTrigger asChild><Button id={"collection-more-" + c.id} size="icon-sm" variant="ghost" className="relative size-7 shrink-0" aria-label={t("detail.moreActionsFor",{title:c.name})}><Ellipsis/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={()=>onRename()}><Pencil/>{t("collections.renameCollection")}</DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={()=>onDelete()}><Trash2/>{t("collections.deleteCollectionLabel")}</DropdownMenuItem>
              </DropdownMenuContent></DropdownMenu>
            </article>;
}
export function CollectionsExample() {
  const {t}=useLocale();
  const [name,setName]=useState("Product · 设计");
  const [editing,setEditing]=useState(false);
  const [removing,setRemoving]=useState(false);
  return <div>{name ? <CollectionEntry c={{id:"product",name}} count={0} dateLabel={t("collections.noMeetings")} list={false} onRename={()=>setEditing(true)} onDelete={()=>setRemoving(true)}/> : <p>{t("collections.createYourFirstCollection")}</p>}
    {editing && <EditDialog title={t("collections.renameCollection")} label={t("collections.collectionName")} description={t("collections.organizeRelatedMeetingsTogether")} action={t("chat.save")} initial={name} onSave={setName} close={()=>setEditing(false)}/>}
    {removing && <ConfirmDialog title={t("collections.deleteCollection")} description={t("collections.theMeetingsInThisCollectionWillRemain")} action={t("collections.deleteCollectionLabel")} onConfirm={()=>setName("")} close={()=>setRemoving(false)}/>}
  </div>;
}
