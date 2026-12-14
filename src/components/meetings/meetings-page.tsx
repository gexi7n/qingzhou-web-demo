"use client";
import { useLocale } from "@/providers/locale";
import { useEffect, useState } from "react";
import { meetingCount } from "@/lib/i18n/messages";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { dateKey } from "@/lib/dates";
import { activityMeetings } from "@/lib/activity";
import { CalendarDays, FolderSearch, Plus, Search, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { returningMeeting } from "./meeting-list-return";
import { MeetingList } from "./meeting-list";
import { MeetingsToolbar, defaultFilters } from "./meetings-toolbar";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { EditDialog } from "@/components/shared/edit-dialog";
import { useWorkspace } from "@/providers/workspace";
import { MembershipDialog } from "@/components/collections/membership-dialog";
import { PersonDetail } from "@/components/collections/people";
import { participation } from "@/lib/person-profile";
import { CollectionDetail } from "@/components/collections/collection-detail";
import { resolveScope } from "@/lib/chat-scope";
import type { ConversationContext, Meeting } from "@/types";

export function MeetingsPage({
  collectionId,
  personId,
  entityId,
}: {
  collectionId?: string;
  personId?: string;
  entityId?: string;
}) {
  const { t, locale } = useLocale();
  const params = useSearchParams();
  const router = useRouter();
  const selectedDate = params.get("date");
  const { ready, data, update, notify } = useWorkspace();
  const [origin] = useState(returningMeeting);
  const [filters, setFilters] = useState(origin?.filters ?? defaultFilters);
  const [adding,setAdding]=useState(false);
  const [create, setCreate] = useState<"new" | "import" | null>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(clock);
  }, []);
  const folder = data.collections.find((f) => f.id === collectionId);
  const smart = collectionId === "favorites";
  const context: ConversationContext = {type:"collection",collectionIds:collectionId?[collectionId]:[],meetingIds:[]};
  const memberIds = folder ? resolveScope(data,context,now).effectiveMeetingIds : [];
  const records = new Map(data.meetings.map(m=>[m.id,m]));
  const members = memberIds.map(id=>records.get(id)!);
  const heading = smart
    ? t("nav.favorites")
    : personId
      ? data.people.find((p) => p.id === personId)?.name
      : entityId
        ? data.entities.find((e) => e.id === entityId)?.name
        : folder?.name;
  if (ready && collectionId && !folder && !smart)
    return (
      <Empty>
        <EmptyTitle>{t("list.missing")}</EmptyTitle>
        <Button asChild variant="outline">
          <Link href="/collections">{t("list.backCollections")}</Link>
        </Button>
      </Empty>
    );
  const person=personId?data.people.find(p=>p.id===personId):undefined;
  if (personId && !person) return ready?<Empty><EmptyTitle>{t("people.missing")}</EmptyTitle><Button variant="outline" asChild><Link href="/collections/people">{t("nav.people")}</Link></Button></Empty>:<Skeleton className="h-12"/>;
  const personRecords=person?participation(data.meetings).get(person.id)??new Map<string,Meeting>():undefined;
  const eligiblePeople = new Set(members.flatMap(m => m.participants));
  const baseMeetings = folder ? members : personRecords ? [...personRecords.values()] : data.meetings;
  const scoped = (
    params.get("scope") === "activity" ? activityMeetings(baseMeetings) : baseMeetings
  ).filter(
    (m) =>
      (!smart || m.isFavorite) &&
      (!personId || m.participants.includes(personId)) &&
      (!entityId || m.entityIds?.includes(entityId)) &&
      (!selectedDate || dateKey(new Date(m.start)) === selectedDate),
  );
  const query = filters.query.trim().toLowerCase();
  const searched = scoped.filter((m) =>
    (m.title + " " + m.summary).toLowerCase().includes(query),
  );
  const visible = searched
    .filter(
      (m) =>
        (!filters.folder ||
          data.memberships.some(
            (x) =>
              x.meetingId === m.id &&
              filters.folder.split(",").includes(x.collectionId),
          )) &&
        (!filters.status || filters.status === m.status) &&
        (!filters.person || m.participants.includes(filters.person)),
    )
    .sort((a, b) =>
      filters.sort === "newest"
        ? b.start.localeCompare(a.start)
        : a.start.localeCompare(b.start),
    );
  const nothing = !scoped.length;
  const noSearch = !nothing && query && !searched.length;
  function add(title: string) {
    const meeting: Meeting = {
      id: crypto.randomUUID(),
      title,
      start: new Date().toISOString(),
      minutes: create === "import" ? 24 : 15,
      summary:
        create === "import"
          ? "Imported a sample recording covering launch milestones, owner assignments and the next review."
          : "The team reviewed current priorities and agreed to share next steps before the next check-in.",
      participants: personId ? [...new Set(["p0", personId])] : ["p0", "p1"],
      isFavorite: smart,
      entityIds: entityId ? [entityId] : [],
      status: "Completed",
    };
    update((d) => ({
      ...d,
      meetings: [meeting, ...d.meetings],
      memberships: folder
        ? [
            ...d.memberships,
            {
              collectionId: folder.id,
              meetingId: meeting.id,
              addedAt: new Date().toISOString(),
            },
          ]
        : d.memberships,
    }));
    setFilters(defaultFilters);
    notify(
      create === "import"
        ? t("list.imported")
        : t("list.created"),
    );
  }
  const meetingContent = <>
      <div className="mb-5 border-b pb-4">
        <MeetingsToolbar
          participants={folder ? data.people.filter(p => eligiblePeople.has(p.id)) : data.people}
          collections={data.collections}
          value={filters}
          change={setFilters}
          scoped={!!collectionId}
        />
      </div>
      {!ready ? (
        <div
          aria-label={t("list.loading")}
          aria-busy="true"
          className="space-y-4"
        >
          <Skeleton className="h-5 w-36" />
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-24" />
          ))}
        </div>
      ) : visible.length ? (
        <MeetingList key={JSON.stringify([collectionId, personId, entityId, selectedDate, filters])} meetings={visible} back={filters === origin?.filters ? origin : undefined} filters={filters} now={now} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              {nothing ? (
                <CalendarDays />
              ) : noSearch ? (
                <Search />
              ) : (
                <FolderSearch />
              )}
            </EmptyMedia>
            <EmptyTitle>
              {nothing && selectedDate
                ? t("list.noDate")
                : nothing
                  ? folder
                    ? t("list.emptyCollection")
                    : t("list.empty")
                  : noSearch
                    ? t("list.noSearch")
                    : t("list.noFilters")}
            </EmptyTitle>
            <EmptyDescription>
              {nothing && selectedDate
                ? t("list.tryDate")
                : nothing
                  ? t("list.tryCreate")
                  : noSearch
                    ? t("list.trySearch")
                    : t("list.tryFilter")}
            </EmptyDescription>
          </EmptyHeader>
          <Button
            variant="outline"
            onClick={() =>
              selectedDate && nothing
                ? router.push("/meetings")
                : nothing
                  ? setCreate("new")
                  : setFilters(defaultFilters)
            }
          >
            {selectedDate && nothing
              ? t("list.clearDate")
              : nothing
                ? t("list.createAction")
                : t("list.reset")}
          </Button>
        </Empty>
      )}
  </>;
  return (
    <>
    <>{person && personRecords ? <PersonDetail person={person} records={personRecords}><div className="mb-3 flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setCreate("import")}><Upload/>{t("list.import")}</Button><Button onClick={()=>setCreate("new")}><Plus/>{t("list.create")}</Button></div>{meetingContent}<AssistantPanel/></PersonDetail> : folder ? <CollectionDetail collection={folder} meetings={members} context={context}><div className="mb-3 flex flex-wrap gap-2"><Button id="add-meetings" onClick={()=>setAdding(true)}><Plus/>{t("membership.addMeetings")}</Button><Button variant="outline" onClick={()=>setCreate("import")}><Upload/>{t("list.import")}</Button><Button variant="outline" onClick={()=>setCreate("new")}><Plus/>{t("list.create")}</Button></div>{meetingContent}</CollectionDetail> : (<>
      {(collectionId || personId || entityId) && (
        <Link
          href="/collections"
          className="mb-4 inline-block text-sm text-muted-foreground hover:underline"
        >
          {t("list.backCollections")}
        </Link>
      )}
      {selectedDate && (
        <Button
          variant="secondary"
          size="compact"
          className="mb-4"
          onClick={() => router.push("/meetings")}
        >
          {t("list.activityDate", { date: selectedDate })}
        </Button>
      )}
      {(collectionId || personId || entityId) && (
        <p className="mb-3 text-sm text-muted-foreground">
          {meetingCount(locale, scoped.length)}
        </p>
      )}
      <PageHeader
        title={heading ?? t("nav.meetings")}
        actions={
          <>
            <Button variant="outline" onClick={() => setCreate("import")}>
              <Upload />
              {t("list.import")}
            </Button>
            <Button onClick={() => setCreate("new")}>
              <Plus />
              {t("list.create")}
            </Button>
          </>
        }
      />
      {meetingContent}
      <AssistantPanel/>
      </>)}</>
      {adding && folder && <MembershipDialog kind="collection" id={folder.id} close={()=>setAdding(false)} returnFocus={()=>document.getElementById("add-meetings")?.focus()}/>}
      {create && (
        <EditDialog
          title={
            create === "import" ? t("list.importTitle") : t("list.newTitle")
          }
          label={t("list.title")}
          initial={create === "import" ? "Imported team check-in" : ""}
          description={
            create === "import"
              ? t("list.importHint")
              : t("list.createHint")
          }
          action={create === "import" ? t("list.importAction") : t("list.createAction")}
          onSave={add}
          close={() => setCreate(null)}
        />
      )}
    </>
  );
}
