"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { dateKey } from "@/lib/dates";
import { activityMeetings } from "@/lib/activity";
import { CalendarDays, FolderSearch, Plus, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { MeetingList } from "./meeting-list";
import { MeetingsToolbar, defaultFilters } from "./meetings-toolbar";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { EditDialog } from "@/components/shared/edit-dialog";
import { useWorkspace } from "@/providers/workspace";
import type { Meeting } from "@/types";

export function MeetingsPage({
  collectionId,
  personId,
  entityId,
}: {
  collectionId?: string;
  personId?: string;
  entityId?: string;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const selectedDate = params.get("date");
  const { ready, data, update, notify } = useWorkspace();
  const [filters, setFilters] = useState(defaultFilters);
  const [create, setCreate] = useState<"new" | "import" | null>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(clock);
  }, []);
  const folder = data.collections.find((f) => f.id === collectionId);
  const smart = collectionId === "favorites";
  const heading = smart
    ? "Favorites"
    : personId
      ? data.people.find((p) => p.id === personId)?.name
      : entityId
        ? data.entities.find((e) => e.id === entityId)?.name
        : folder?.name;
  if (ready && collectionId && !folder && !smart)
    return (
      <Empty>
        <EmptyTitle>Collection not found</EmptyTitle>
        <Button asChild variant="outline">
          <Link href="/meetings">Back to Meetings</Link>
        </Button>
      </Empty>
    );
  const scoped = (
    params.get("scope") === "activity"
      ? activityMeetings(data.meetings)
      : data.meetings
  ).filter(
    (m) =>
      (!collectionId ||
        (smart
          ? m.isFavorite
          : data.memberships.some(
              (x) => x.meetingId === m.id && x.collectionId === collectionId,
            ))) &&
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
        ? "Sample meeting imported."
        : "Demo meeting created.",
    );
  }
  return (
    <>
      {(collectionId || personId || entityId) && (
        <Link
          href="/collections"
          className="mb-4 inline-block text-sm text-muted-foreground hover:underline"
        >
          Back to Collections
        </Link>
      )}
      {selectedDate && (
        <Button
          variant="secondary"
          size="sm"
          className="mb-4 text-[13px]"
          onClick={() => router.push("/meetings")}
        >
          Activity on {selectedDate} · Clear date filter
        </Button>
      )}
      {(collectionId || personId || entityId) && (
        <p className="mb-3 text-sm text-muted-foreground">
          {scoped.length} meetings
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl leading-8 font-semibold tracking-tight break-words">
            {heading ?? "Meetings"}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCreate("import")}>
            <Upload />
            Import
          </Button>
          <Button onClick={() => setCreate("new")}>
            <Plus />
            New Meeting
          </Button>
        </div>
      </div>
      <div className="mb-5 border-b pb-4">
        <MeetingsToolbar
          value={filters}
          change={setFilters}
          scoped={!!collectionId}
        />
      </div>
      {!ready ? (
        <div
          aria-label="Loading meetings"
          aria-busy="true"
          className="space-y-4"
        >
          <Skeleton className="h-5 w-36" />
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-24" />
          ))}
        </div>
      ) : visible.length ? (
        <MeetingList meetings={visible} now={now} />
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
                ? "No meetings on this date"
                : nothing
                  ? folder
                    ? "This collection is empty"
                    : "No meetings yet"
                  : noSearch
                    ? "No search results"
                    : "No filter results"}
            </EmptyTitle>
            <EmptyDescription>
              {nothing && selectedDate
                ? "Choose another date or clear the activity filter."
                : nothing
                  ? "Create or import a demo meeting to get started."
                  : noSearch
                    ? "Try another meeting title or keyword."
                    : "Try a different combination of filters."}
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
              ? "Clear date filter"
              : nothing
                ? "Create meeting"
                : "Reset search and filters"}
          </Button>
        </Empty>
      )}
      <AssistantPanel
        context={
          collectionId && !smart
            ? {
                type: "collection",
                collectionIds: [collectionId],
                meetingIds: [],
              }
            : undefined
        }
      />
      {create && (
        <EditDialog
          title={
            create === "import" ? "Import a sample meeting" : "New meeting"
          }
          label="Meeting title"
          initial={create === "import" ? "Imported team check-in" : ""}
          description={
            create === "import"
              ? "Simulate an import using a sample recording and prepared notes."
              : "Create a local demo meeting with sample participants and notes."
          }
          action={create === "import" ? "Import sample" : "Create meeting"}
          onSave={add}
          close={() => setCreate(null)}
        />
      )}
    </>
  );
}
