"use client";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  FolderClosed,
  UsersRound,
} from "lucide-react";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { people } from "@/data/demo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/providers/workspace";
import { StatusBadge } from "./meeting-list";
import { timeLabel } from "@/lib/dates";
export function MeetingDetail({ id }: { id: string }) {
  const { ready, data } = useWorkspace();
  const m = data.meetings.find((m) => m.id === id);
  const folder = data.collections.find((f) =>
    data.memberships.some(
      (x) => x.collectionId === f.id && x.meetingId === m?.id,
    ),
  );
  if (!ready) return <Skeleton className="h-32" />;
  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/meetings">
          <ArrowLeft />
          All meetings
        </Link>
      </Button>
      {!m ? (
        <h1 className="text-2xl font-semibold">Meeting not found</h1>
      ) : (
        <>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight break-words">
              {m.title}
            </h1>
            {m.status === "Completed" ? (
              <Badge variant="secondary">Completed</Badge>
            ) : (
              <StatusBadge status={m.status} />
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="size-4" />
              {new Date(m.start).toLocaleDateString("en-US", {
                dateStyle: "long",
              })}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock3 className="size-4" />
              {timeLabel(m.start)} · {m.minutes} min
            </span>
            {folder && (
              <Link
                className="inline-flex items-center gap-2 hover:underline"
                href={"/collections/" + folder.id}
              >
                <FolderClosed className="size-4" />
                {folder.name}
              </Link>
            )}
          </div>
          <p className="flex items-start gap-2 text-sm">
            <UsersRound className="size-4 shrink-0" />
            {people
              .filter((p) => m.participants.includes(p.id))
              .map((p) => p.name)
              .join(", ")}
          </p>
          <section className="space-y-2 border-t pt-5">
            <h2 className="font-semibold">Meeting summary</h2>
            <p className="text-sm leading-6">{m.summary}</p>
          </section>
          <p className="text-sm text-muted-foreground">
            Full notes and transcripts will be available in a later release.
          </p>
        </>
      )}
      {m && (
        <AssistantPanel
          context={{ type: "meeting", meetingIds: [m.id], collectionIds: [] }}
        />
      )}
    </div>
  );
}
