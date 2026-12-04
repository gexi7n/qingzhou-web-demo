"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  Ellipsis,
  FolderClosed,
  ChevronDown,
  MessageCircle,
  MessageCircleQuestion,
  Pencil,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { ConversationView } from "@/components/chat/conversation-view";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ConfirmDialog } from "@/components/shared/edit-dialog";
import { defaultMeetingDetail } from "@/data/meeting-detail";
import { timeLabel } from "@/lib/dates";
import {
  regeneratedSummary,
  saveTranscript,
  summaryPreview,
} from "@/lib/meeting-detail";
import type { MeetingIntent } from "@/lib/meeting-reply";
import { useWorkspace } from "@/providers/workspace";
import type { Meeting } from "@/types";
import type {
  MeetingDetailRecord,
  MeetingTab,
  TranscriptSegment,
} from "@/types/meeting-detail";
import { MeetingActions } from "./meeting-actions";
import { StatusBadge } from "./meeting-list";
import { ActionItems } from "./detail/action-items";
import { Clarification } from "./detail/clarification";
import { MeetingDocument } from "./detail/document";
import { Insights } from "./detail/insights";
import { MeetingParticipants } from "./detail/participants";
import { RadixTabs } from "./detail/tabs";
import { exportMarkdown, meetingContent, ShareMeeting } from "./detail/share";
import { textAreaClass, Transcript } from "./detail/transcript";

const views: { id: MeetingTab; label: string }[] = [
  { id: "summary", label: "Summary" },
  { id: "insights", label: "Insights" },
  { id: "actions", label: "Action Items" },
  { id: "transcript", label: "Transcript" },
];

const wideQuery = "(min-width: 1100px)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(wideQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function backToCollection(value: string | null, memberships: string[]) {
  if (value && memberships.includes(value))
    return "/collections/" + encodeURIComponent(value);
  if (value === "favorites") return "/collections/favorites";
  return "/meetings";
}

export function MeetingDetail({ id }: { id: string }) {
  const { ready, data } = useWorkspace();
  const meeting = data.meetings.find((item) => item.id === id);
  if (!ready)
    return (
      <div
        className="mx-auto max-w-[900px] px-5 py-8"
        aria-label="Loading meeting"
      >
        <Skeleton className="h-32" />
      </div>
    );
  if (!meeting)
    return (
      <div className="mx-auto max-w-[900px] space-y-4 px-5 py-8">
        <h1 className="text-2xl font-semibold">Meeting not found</h1>
        <p className="text-sm text-muted-foreground">
          This meeting may have been removed from the workspace.
        </p>
        <Button asChild variant="outline">
          <Link href="/meetings">Back to Meetings</Link>
        </Button>
      </div>
    );
  return <MeetingWorkspace key={id} meeting={meeting} />;
}

function MeetingWorkspace({ meeting }: { meeting: Meeting }) {
  const router = useRouter();
  const query = useSearchParams();
  const { data, update, notify } = useWorkspace();
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(wideQuery).matches,
    () => false,
  );
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState<MeetingIntent>("ask");
  const [conversationId, setConversationId] = useState<string>();
  const [playback, setPlayback] = useState<{
    source?: string;
    seconds: number;
  }>({
    seconds: 0,
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [transcriptDraft, setTranscriptDraft] = useState<
    TranscriptSegment[] | null
  >(null);
  const [share, setShare] = useState(false);
  const [proposed, setProposed] = useState<string | null>(null);
  const [regenerate, setRegenerate] = useState(false);
  const details = meeting.detail ?? defaultMeetingDetail(meeting);
  const showSummaryToolbar =
    draft === null || details.clarifications.length > 0;
  const isReady =
    meeting.status === "Completed" || meeting.status === "Needs Clarification";
  const requestedTab = query.get("tab");
  const tab = views.find((view) => view.id === requestedTab)?.id ?? "summary";
  const source = query.get("source") ?? undefined;
  const action = query.get("action");
  const currentSource = details.transcript.find((line) => line.id === source);
  const collections = data.collections.filter((collection) =>
    data.memberships.some(
      (item) =>
        item.meetingId === meeting.id && item.collectionId === collection.id,
    ),
  );
  const firstCollection = collections[0];
  const returnHref = backToCollection(
    query.get("from"),
    collections.map((item) => item.id),
  );
  const pending = details.clarifications.filter(
    (item) => item.status === "pending",
  );
  const savedChat =
    data.conversations.find((item) => item.id === conversationId) ??
    data.conversations
      .filter(
        (item) =>
          item.context.type === "meeting" &&
          item.context.meetingIds.length === 1 &&
          item.context.meetingIds[0] === meeting.id,
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const peopleById = new Map(data.people.map((person) => [person.id, person]));
  const personName = (id: string) =>
    peopleById.get(id)?.name ?? "Unknown participant";
  const speakerName = (id: string) => {
    const speaker = details.speakers.find((item) => item.id === id);
    return (
      speaker?.displayName ??
      (speaker?.personId ? personName(speaker.personId) : "Unknown speaker")
    );
  };
  const content = isReady
    ? meetingContent(details, speakerName, personName)
    : [];
  const currentTime =
    playback.source === source
      ? playback.seconds
      : (currentSource?.startSeconds ?? playback.seconds);

  useEffect(() => {
    const target =
      tab === "transcript" && source
        ? "transcript-" + source
        : tab === "actions" && action
          ? "action-" + action
          : undefined;
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(target);
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [tab, source, action]);

  function changeTab(
    next: string,
    options?: { source?: string; action?: string },
  ) {
    const url = new URL(window.location.href);
    if (next === "summary") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    url.searchParams.delete("source");
    url.searchParams.delete("action");
    if (options?.source) url.searchParams.set("source", options.source);
    if (options?.action) url.searchParams.set("action", options.action);
    if (url.href !== window.location.href)
      window.history.pushState(null, "", url);
  }

  function openSource(id: string) {
    if (!wide) setOpen(false);
    setPlayback({
      source: id,
      seconds:
        details.transcript.find((line) => line.id === id)?.startSeconds ?? 0,
    });
    if (tab === "transcript" && source === id)
      document
        .getElementById("transcript-" + id)
        ?.scrollIntoView({ block: "nearest" });
    changeTab("transcript", { source: id });
  }

  function openAction(id: string) {
    changeTab("actions", { action: id });
  }

  function changeDetails(
    transform: (previous: MeetingDetailRecord) => MeetingDetailRecord,
  ) {
    update((workspace) => ({
      ...workspace,
      meetings: workspace.meetings.map((item) => {
        if (item.id !== meeting.id) return item;
        const previous = item.detail ?? defaultMeetingDetail(item);
        const detail = transform(previous);
        return {
          ...item,
          detail,
          status:
            item.id === "meeting-1" &&
            detail.clarifications !== previous.clarifications
              ? detail.clarifications.some((item) => item.status === "pending")
                ? "Needs Clarification"
                : "Completed"
              : item.status,
          summary:
            previous.summaryDocument === detail.summaryDocument
              ? item.summary
              : summaryPreview(detail.summaryDocument),
        };
      }),
    }));
  }

  function saveSummary(document: string, generated = false) {
    changeDetails((previous) => ({
      ...previous,
      summaryDocument: document,
      summaryRevision: previous.summaryRevision + 1,
      summarySourceTranscriptRevision: generated
        ? previous.transcriptRevision
        : previous.summarySourceTranscriptRevision,
    }));
    setDraft(null);
    changeTab("summary");
    notify("Meeting summary updated.");
  }

  function openAssistant(mode: MeetingIntent) {
    setIntent(mode);
    setOpen(true);
  }

  const assistant = (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
      {intent === "clarify" && (
        <div className="max-h-[48%] shrink-0 overflow-y-auto p-0.5">
          {pending[0] ? (
            <Clarification
              key={pending[0].id}
              item={pending[0]}
              transcript={details.transcript}
              speakerName={speakerName}
              onSource={openSource}
              onAnswer={(item) => {
                changeDetails((previous) => ({
                  ...previous,
                  clarifications: previous.clarifications.map((record) =>
                    record.id === item.id ? item : record,
                  ),
                }));
                notify(
                  item.status === "skipped"
                    ? "Clarification skipped."
                    : "Clarification saved locally.",
                );
              }}
            />
          ) : (
            <p className="rounded-md border p-3 text-sm text-muted-foreground">
              No pending clarifications for this meeting.
            </p>
          )}
        </div>
      )}
      <ConversationView
        key={meeting.id}
        id={savedChat?.id}
        context={{
          type: "meeting",
          meetingIds: [meeting.id],
          collectionIds: [],
        }}
        meetingIntent={intent}
        showExpand
        onCreated={setConversationId}
        onSummaryProposal={setProposed}
        onTranscriptSource={(meetingId, segmentId) => {
          if (meetingId !== meeting.id) return false;
          openSource(segmentId);
          return true;
        }}
      />
    </div>
  );

  return (
    <div className="flex h-full min-h-0 min-w-0">
      <div className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[900px] px-4 pt-6 pb-16 sm:px-8">
          <header className="mb-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="min-w-0 flex-1 basis-52 text-[28px] leading-9 font-semibold tracking-tight break-words">
                {meeting.title}
              </h1>
              <div className="flex flex-wrap items-center gap-1">
                {isReady && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-[13px] shadow-none"
                      aria-expanded={open}
                      onClick={() => openAssistant("ask")}
                    >
                      <MessageCircle />
                      Ask AI
                    </Button>
                    <Separator
                      orientation="vertical"
                      className="mx-1 data-[orientation=vertical]:h-5"
                    />
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Share meeting"
                          onClick={() => setShare(true)}
                        >
                          <Share2 />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Share meeting</TooltipContent>
                    </Tooltip>
                  </>
                )}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={
                        meeting.isFavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      aria-pressed={!!meeting.isFavorite}
                      onClick={() =>
                        update((workspace) => ({
                          ...workspace,
                          meetings: workspace.meetings.map((item) =>
                            item.id === meeting.id
                              ? { ...item, isFavorite: !item.isFavorite }
                              : item,
                          ),
                        }))
                      }
                    >
                      <Star
                        className={
                          meeting.isFavorite
                            ? "fill-current text-favorite"
                            : undefined
                        }
                      />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {meeting.isFavorite
                      ? "Remove from favorites"
                      : "Add to favorites"}
                  </TooltipContent>
                </Tooltip>
                <MeetingActions
                  meeting={meeting}
                  detail={{
                    onDelete: () => router.replace(returnHref),
                    onExport: content.length
                      ? () =>
                          exportMarkdown(
                            meeting.title,
                            "# " +
                              meeting.title +
                              "\n\n" +
                              content
                                .map(
                                  (part) =>
                                    "## " + part.label + "\n\n" + part.content,
                                )
                                .join("\n\n"),
                          )
                      : undefined,
                  }}
                />
              </div>
            </div>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  <time dateTime={meeting.start}>
                    {new Date(meeting.start).toLocaleDateString("en-US", {
                      dateStyle: "medium",
                    })}{" "}
                    · {timeLabel(meeting.start)}
                  </time>{" "}
                  · {meeting.minutes} min
                </span>
                {!isReady && <StatusBadge status={meeting.status} />}
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <MeetingParticipants
                  participants={meeting.participants.map((id) => ({
                    id,
                    name: personName(id),
                    avatar: peopleById.get(id)?.avatar,
                  }))}
                />
                {firstCollection && (
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Separator
                      orientation="vertical"
                      className="data-[orientation=vertical]:h-3"
                    />
                    {collections.length === 1 ? (
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <FolderClosed className="size-3.5 shrink-0" />
                        <span className="truncate">{firstCollection.name}</span>
                      </span>
                    ) : (
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Collections: ${firstCollection.name} +${collections.length - 1}`}
                            className="inline-flex min-w-0 items-center gap-1.5 rounded-sm hover:text-foreground"
                          >
                            <FolderClosed className="size-3.5 shrink-0" />
                            <span className="truncate">
                              {firstCollection.name}
                            </span>
                            <span className="shrink-0">
                              +{collections.length - 1}
                            </span>
                            <ChevronDown className="size-3 shrink-0" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent
                          aria-label="Collections"
                          align="start"
                          sideOffset={8}
                          className="w-56 space-y-2 p-3"
                        >
                          <PopoverTitle>Collections</PopoverTitle>
                          <ul className="max-h-56 space-y-2 overflow-y-auto">
                            {collections.map(({ id, name }) => (
                              <li
                                key={id}
                                className="flex items-start gap-2 text-sm"
                              >
                                <FolderClosed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                <span className="min-w-0 break-words">
                                  {name}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </PopoverContent>
                      </Popover>
                    )}
                  </span>
                )}
              </div>
            </div>
          </header>
          {!isReady ? (
            <section className="space-y-3 rounded-lg border p-5" role="status">
              <h2 className="flex items-center gap-2 font-semibold">
                <CircleAlert className="size-4 text-muted-foreground" />
                {meeting.status === "Processing"
                  ? "Meeting is processing"
                  : "Meeting processing failed"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {meeting.status === "Processing"
                  ? "The summary and transcript will appear when processing is complete."
                  : "The source could not be processed. Return to Meetings to open another record."}
              </p>
              {meeting.status === "Failed" && (
                <Button asChild variant="outline" size="sm">
                  <Link href="/meetings">Back to Meetings</Link>
                </Button>
              )}
            </section>
          ) : (
            <RadixTabs
              label="Meeting workspace"
              value={tab}
              change={changeTab}
              views={views}
              keepMounted="insights"
              listClassName={
                tab === "summary" && showSummaryToolbar ? "mb-4" : undefined
              }
              render={(active) => {
                if (active === "insights")
                  return (
                    <Insights
                      meetingId={meeting.id}
                      meetingTitle={meeting.title}
                      health={details.health}
                      report={details.report}
                      onAction={openAction}
                      onSource={openSource}
                      onReport={(report) =>
                        changeDetails((previous) => ({ ...previous, report }))
                      }
                    />
                  );
                if (active === "actions")
                  return (
                    <ActionItems
                      items={details.actions}
                      people={data.people}
                      onSource={openSource}
                      onChange={(item) =>
                        changeDetails((previous) => ({
                          ...previous,
                          actions: previous.actions.map((record) =>
                            record.id === item.id ? item : record,
                          ),
                        }))
                      }
                    />
                  );
                if (active === "transcript")
                  return (
                    <Transcript
                      key={source ?? "transcript"}
                      segments={details.transcript}
                      speakerName={speakerName}
                      duration={Math.max(0, Math.floor(meeting.minutes * 60))}
                      position={currentTime}
                      seek={(seconds) => setPlayback({ source, seconds })}
                      source={source}
                      draft={transcriptDraft}
                      setDraft={setTranscriptDraft}
                      save={(segments, makeSummary) => {
                        changeDetails((previous) =>
                          saveTranscript(previous, segments, makeSummary),
                        );
                        notify(
                          makeSummary
                            ? "Transcript saved and mock summary regenerated."
                            : "Transcript saved. The summary was preserved.",
                        );
                        if (makeSummary) changeTab("summary");
                      }}
                    />
                  );
                return (
                  <div className="space-y-6">
                    {showSummaryToolbar && (
                      <div
                        role="group"
                        aria-label="Summary toolbar"
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-transparent"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          {draft === null && (
                            <Button
                              variant="soft"
                              onClick={() => openAssistant("customize")}
                            >
                              <Sparkles />
                              Refine summary
                            </Button>
                          )}
                          {pending.length > 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="soft"
                                  softTone="amber"
                                  aria-label={`Clarify, ${pending.length} pending ${pending.length === 1 ? "item" : "items"}`}
                                  onClick={() => openAssistant("clarify")}
                                >
                                  <MessageCircleQuestion className="size-4" />
                                  Clarify
                                  <span className="rounded-sm bg-clarify-hover px-1.5 tabular-nums">
                                    {pending.length}
                                  </span>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent
                                className="max-w-64"
                                sideOffset={5}
                              >
                                {pending.length}{" "}
                                {pending.length === 1 ? "item" : "items"} may
                                need clarification. Improve the accuracy of your
                                meeting summary.
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            details.clarifications.length > 0 && (
                              <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
                                <CircleCheck
                                  aria-hidden="true"
                                  className="size-4 shrink-0"
                                />
                                Clarification completed
                              </span>
                            )
                          )}
                        </div>
                        {draft === null && (
                          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Edit"
                                  onClick={() =>
                                    setDraft(details.summaryDocument)
                                  }
                                >
                                  <Pencil />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Edit</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Copy"
                                  onClick={async () => {
                                    try {
                                      await navigator.clipboard.writeText(
                                        details.summaryDocument,
                                      );
                                      notify("Meeting summary copied.");
                                    } catch {
                                      notify(
                                        "Clipboard unavailable. Use Export summary to download it.",
                                      );
                                    }
                                  }}
                                >
                                  <Copy />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Copy</TooltipContent>
                            </Tooltip>
                            <DropdownMenu>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon-sm"
                                      aria-label="Summary actions"
                                    >
                                      <Ellipsis />
                                    </Button>
                                  </DropdownMenuTrigger>
                                </TooltipTrigger>
                                <TooltipContent>
                                  More summary actions
                                </TooltipContent>
                              </Tooltip>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  disabled={!details.transcript.length}
                                  onSelect={() => setRegenerate(true)}
                                >
                                  <RefreshCw />
                                  Regenerate summary
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() =>
                                    exportMarkdown(
                                      meeting.title + " summary",
                                      details.summaryDocument,
                                    )
                                  }
                                >
                                  <Download />
                                  Export summary
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="space-y-5">
                      {details.summarySourceTranscriptRevision <
                        details.transcriptRevision && (
                        <p className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                          This summary predates the latest transcript revision.
                        </p>
                      )}
                      {draft === null ? (
                        <MeetingDocument
                          content={details.summaryDocument}
                          onAction={openAction}
                          onSource={openSource}
                        />
                      ) : (
                        <form
                          className="space-y-3"
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (draft.trim()) saveSummary(draft.trim());
                          }}
                        >
                          <label className="block space-y-2 text-sm font-medium">
                            Summary Markdown
                            <textarea
                              autoFocus
                              rows={14}
                              className={textAreaClass}
                              value={draft}
                              onChange={(event) => setDraft(event.target.value)}
                            />
                          </label>
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setDraft(null)}
                            >
                              Cancel
                            </Button>
                            <Button type="submit" disabled={!draft.trim()}>
                              Save summary
                            </Button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                );
              }}
            />
          )}
        </div>
      </div>
      {wide ? (
        open && (
          <aside
            aria-label="Meeting AI Assistant"
            className="flex w-[clamp(19rem,26vw,25rem)] shrink-0 flex-col border-l bg-sidebar"
          >
            <div className="flex items-start justify-between gap-3 border-b px-4 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="size-4 text-(--assistant-accent)" />
                  AI Assistant
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  This meeting · Demo responses
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
              >
                <X />
              </Button>
            </div>
            {assistant}
          </aside>
        )
      ) : (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent className="w-full gap-0 sm:max-w-[420px]">
            <SheetHeader className="border-b">
              <SheetTitle>AI Assistant</SheetTitle>
              <SheetDescription>This meeting · Demo responses</SheetDescription>
            </SheetHeader>
            {assistant}
          </SheetContent>
        </Sheet>
      )}
      {share && (
        <ShareMeeting
          meeting={meeting}
          parts={content}
          close={() => setShare(false)}
          notify={notify}
        />
      )}
      {regenerate && (
        <ConfirmDialog
          title="Regenerate meeting summary?"
          description="Replace the current summary with a mock recap of the saved transcript."
          action="Regenerate summary"
          close={() => setRegenerate(false)}
          onConfirm={() =>
            saveSummary(regeneratedSummary(details.transcript), true)
          }
        />
      )}
      {proposed && (
        <ConfirmDialog
          title="Apply proposed summary?"
          description="Replace the current summary with the proposed draft."
          action="Apply summary"
          close={() => setProposed(null)}
          onConfirm={() => saveSummary(proposed)}
        />
      )}
    </div>
  );
}
