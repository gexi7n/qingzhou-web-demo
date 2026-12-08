"use client";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
import { IconActionButton } from "@/components/shared/icon-action-button";
import { FavoriteButton } from "@/components/shared/favorite-button";
import { PageContainer } from "@/components/layout/page-layout";
import { ConfirmDialog } from "@/components/shared/edit-dialog";
import { consultants, defaultMeetingDetail } from "@/data/meeting-detail";
import { designMetricAnalysis } from "@/data/design-review";
import { hasHealthTranscript, hasMeetingHealth, meetingHealthStatus } from "@/lib/meeting-health";
import { getHealthRequest, runDemoHealthRequest, subscribeToHealthRequests } from "@/lib/meeting-health-demo";
import { timeLabel } from "@/lib/dates";
import {
  appendConsultantReport, consultantReportStatus, meetingReports, removeConsultantReport,
  renameConsultantReport, replaceConsultantReport, settleConsultantReport, startConsultantReportAttempt,
  type ConsultantReportOutcome,
} from "@/lib/consultant-reports";
import { buildDemoConsultantReport, recoverConsultantReportAttempt, runConsultantReportAttempt } from "@/lib/consultant-report-generation";
import {
  regenerateTranscriptSummary,
  regeneratedSummary,
  saveTranscript,
  summaryPreview,
} from "@/lib/meeting-detail";
import type { MeetingIntent } from "@/lib/meeting-reply";
import { useWorkspace } from "@/providers/workspace";
import type { Meeting } from "@/types";
import type {
  ConsultantReport,
  MeetingDetailRecord,
  MeetingTab,
} from "@/types/meeting-detail";
import { MeetingActions } from "./meeting-actions";
import { StatusBadge } from "./status-badge";
import { actionItemDraftIsDirty, type ActionItemDraft } from "./detail/action-item-editor";
import { DiscardChangesDialog } from "@/components/shared/discard-changes-dialog";
import { useEditorNavigation } from "@/components/shared/use-editor-navigation";
import { ActionItems } from "./detail/action-items";
import { Clarification } from "./detail/clarification";
import { MeetingDocument } from "./detail/document";
import {
  captureSourcePosition,
  restoreSourcePosition,
  type ActionItemsView,
  type CitationOrigin,
  type SourceOrigin,
  type SourceReadingPosition,
} from "./detail/citation-return";
import { SourceCitation } from "./detail/source-citation";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { DocumentEditor } from "@/components/shared/document-editor/document-editor";
import { internalReference, prepareDocument, type DocumentReference } from "@/components/shared/document-editor/markdown";
import { Insights } from "./detail/insights";
import { MeetingParticipants } from "./detail/participants";
import { RadixTabs } from "./detail/tabs";
import { exportMarkdown, meetingContent, ShareMeeting } from "./detail/share";
import {
  countTranscriptEdits,
  Transcript,
  type TranscriptDraft,
  type TranscriptFilters,
} from "./detail/transcript";

const views: { id: MeetingTab; label: string }[] = [
  { id: "summary", label: "Summary" },
  { id: "insights", label: "Insights" },
  { id: "actions", label: "Action Items" },
  { id: "transcript", label: "Transcript" },
];
const sourceOriginTab = { summary: "summary", "action-items": "actions" } as const;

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
    positioned?: boolean;
  }>({
    seconds: 0,
  });
  const [summaryDraft, setSummaryDraft] = useState<{
    markdown: string;
    revision: number;
    scrollTop: number;
  } | null>(null);
  const [summaryDirty, setSummaryDirty] = useState(false);
  const summaryEditTrigger = useRef<HTMLButtonElement>(null);
  const restoreSummaryFocus = useRef(false);
  const [actionEditor, setActionEditor] = useState<ActionItemDraft | null>(null);
  const [transcriptDraft, setTranscriptDraft] = useState<TranscriptDraft | null>(null);
  const [transcriptFilters, setTranscriptFilters] = useState<TranscriptFilters>({
    query: "",
    speaker: "",
  });
  const meetingScroll = useRef<HTMLDivElement>(null);
  const pendingSourceReturn = useRef<SourceReadingPosition | null>(null);
  const [restoredActionView, setRestoredActionView] = useState<ActionItemsView>();
  const [sourceVisit, setSourceVisit] = useState<{
    meetingId: string;
    segmentId: string;
    timestamp: number;
    readingPosition: SourceReadingPosition;
    filters: TranscriptFilters;
  } | null>(null);
  const [share, setShare] = useState(false);
  const [proposed, setProposed] = useState<string | null>(null);
  const [regenerate, setRegenerate] = useState(false);
  const details = meeting.detail ?? defaultMeetingDetail(meeting);
  const { reports: savedReports, report: legacyReport } = details;
  const reports = useMemo(() => meetingReports({ reports: savedReports, report: legacyReport }), [savedReports, legacyReport]);
  const healthRequest = useSyncExternalStore(
    subscribeToHealthRequests,
    () => getHealthRequest(meeting.id),
    () => undefined,
  );
  const healthStatus = meetingHealthStatus(details, healthRequest);
  const preparedSummary = useMemo(() => prepareDocument(details.summaryDocument), [details.summaryDocument]);
  const editorDocument = useMemo(
    () => summaryDraft && prepareDocument(summaryDraft.markdown),
    [summaryDraft],
  );
  const isReady =
    meeting.status === "Completed" || meeting.status === "Needs Clarification";
  const requestedTab = query.get("tab");
  const tab = views.find((view) => view.id === requestedTab)?.id ?? "summary";
  const source = query.get("source") ?? undefined;
  const activeSourceVisit =
    tab === "transcript" && sourceVisit?.meetingId === meeting.id && sourceVisit.segmentId === source
      ? sourceVisit
      : null;
  const transcriptById = useMemo(() => new Map(details.transcript.map((line) => [line.id, line])), [details.transcript]);
  const action = query.get("action");
  const currentSource = source ? transcriptById.get(source) : undefined;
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
  function speakerAppearance(id: string) {
    const personId = details.speakers.find((speaker) => speaker.id === id)?.personId;
    return personId ? peopleById.get(personId) : undefined;
  }
  function citationSource(id: string) {
    const line = transcriptById.get(id);
    return line && {
      ...line,
      speaker: { ...speakerAppearance(line.speakerId), name: speakerName(line.speakerId) },
    };
  }
  const content = isReady
    ? meetingContent(details, speakerName, personName)
    : [];
  const currentTime =
    playback.source === source
      ? playback.seconds
      : (activeSourceVisit?.timestamp ?? currentSource?.startSeconds ?? playback.seconds);

  const seekTranscript = useCallback((seconds: number) => {
    setPlayback({ source, seconds, positioned: true });
  }, [source]);
  const closeSummaryEditor = useCallback(() => {
    setSummaryDraft(null);
    setSummaryDirty(false);
  }, []);
  const exitEditing = useCallback(() => {
    closeSummaryEditor();
    setTranscriptDraft(null);
    setActionEditor(null);
  }, [closeSummaryEditor]);
  const editorNavigation = useEditorNavigation(
    summaryDirty || countTranscriptEdits(details.transcript, transcriptDraft) > 0 || actionItemDraftIsDirty(actionEditor),
    exitEditing,
  );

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

  useLayoutEffect(() => {
    const position = pendingSourceReturn.current;
    if (!position || tab !== sourceOriginTab[position.type]) return;
    const frame = requestAnimationFrame(() => {
      if (meetingScroll.current) restoreSourcePosition(meetingScroll.current, position);
      pendingSourceReturn.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [tab]);

  useLayoutEffect(() => {
    if (summaryDraft || !restoreSummaryFocus.current) return;
    restoreSummaryFocus.current = false;
    if (tab === "summary") summaryEditTrigger.current?.focus({ preventScroll: true });
  }, [summaryDraft, tab]);

  function changeTab(
    next: string,
    options?: { source?: string; action?: string; fromSource?: boolean },
  ) {
    if (sourceVisit && !options?.fromSource) {
      setTranscriptFilters(sourceVisit.filters);
      setSourceVisit(null);
    }
    if (next !== "actions") setRestoredActionView(undefined);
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

  function requestTab(next: string) {
    if (next === tab) return;
    editorNavigation.guard(() => {
      const position = activeSourceVisit?.readingPosition;
      if (position && next === sourceOriginTab[position.type]) {
        pendingSourceReturn.current = position;
        if (position.type === "action-items") setRestoredActionView(position.view);
      }
      changeTab(next);
    });
  }

  function openSource(id: string) {
    editorNavigation.guard(() => {
      if (!wide) setOpen(false);
      setPlayback({
        source: id,
        positioned: true,
        seconds:
          details.transcript.find((line) => line.id === id)?.startSeconds ?? 0,
      });
      if (tab === "transcript" && source === id)
        document
          .getElementById("transcript-" + id)
          ?.scrollIntoView({ block: "nearest" });
      changeTab("transcript", { source: id });
      if (source !== id || sourceVisit) {
        setTranscriptFilters({ query: "", speaker: "" });
      }
    });
  }

  function openCitation(id: string, origin: SourceOrigin) {
    const segment = transcriptById.get(id);
    const container = meetingScroll.current;
    if (!segment || !container) return;
    const readingPosition = captureSourcePosition(container, origin);
    editorNavigation.guard(() => {
      const target = { segmentId: id, timestamp: segment.startSeconds };
      setSourceVisit({
        meetingId: meeting.id,
        ...target,
        readingPosition,
        filters: transcriptFilters,
      });
      const { query: search, speaker } = transcriptFilters;
      setTranscriptFilters({
        query: segment.text.toLowerCase().includes(search.trim().toLowerCase()) ? search : "",
        speaker: speaker === segment.speakerId ? speaker : "",
      });
      setPlayback({ source: target.segmentId, seconds: target.timestamp, positioned: true });
      changeTab("transcript", { source: target.segmentId, fromSource: true });
    });
  }

  function openAction(id: string) {
    editorNavigation.guard(() => changeTab("actions", { action: id }));
  }

  function changeDetails(
    transform: (previous: MeetingDetailRecord) => MeetingDetailRecord,
    requirePersistence = false,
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
    }), { requirePersistence });
  }

  function saveReportChange(transform: (previous: MeetingDetailRecord) => MeetingDetailRecord, message: string) {
    changeDetails((previous) => {
      const next = transform(previous);
      if (next === previous) throw new Error("Consultant report changed before saving.");
      return next;
    }, true);
    notify(message);
  }

  function finishReport(reportId: string, attemptId: string, outcome: ConsultantReportOutcome) {
    let changed = false;
    function write(result: ConsultantReportOutcome, requirePersistence: boolean) {
      changed = false;
      changeDetails((previous) => {
        const next = replaceConsultantReport(previous, reportId, (report) => settleConsultantReport(report, attemptId, result));
        changed = next !== previous;
        return next;
      }, requirePersistence);
    }

    let result = outcome;
    try {
      write(result, true);
    } catch {
      if (!changed) return;
      result = { status: "failed", generationError: outcome.status === "failed" ? outcome.generationError : "generation" };
      write(result, false);
    }
    if (changed && !(result.status === "failed" && result.generationError === "interrupted")) {
      notify(result.status === "ready" ? "Consultant report is ready" : "Couldn't generate consultant report");
    }
  }

  const interruptReport = useEffectEvent((reportId: string, attemptId: string) => {
    finishReport(reportId, attemptId, { status: "failed", generationError: "interrupted" });
  });
  useEffect(() => {
    for (const report of reports) {
      const { id, attemptId } = report;
      if (report.status === "generating" && attemptId) {
        void recoverConsultantReportAttempt(attemptId, () => interruptReport(id, attemptId));
      }
    }
  }, [reports]);

  function queueReport(consultantId: string, retry?: ConsultantReport) {
    const consultant = consultants.find((item) => item.id === consultantId);
    if (!isReady || !meeting.id.trim() || !consultant || (retry && retry.meetingId !== meeting.id)) return false;
    const report = retry ?? {
      id: crypto.randomUUID(),
      meetingId: meeting.id,
      consultantId,
      content: "",
      createdAt: new Date().toISOString(),
    };
    const attemptId = crypto.randomUUID();
    runConsultantReportAttempt(attemptId, () => {
      let accepted = false;
      changeDetails((previous) => {
        const next = retry
          ? replaceConsultantReport(previous, report.id, (current) =>
              consultantReportStatus(current) === "failed" && current.consultantId === consultantId
                ? startConsultantReportAttempt(current, attemptId) : current)
          : appendConsultantReport(previous, startConsultantReportAttempt(report, attemptId));
        accepted = next !== previous;
        if (!accepted) throw new Error("Report no longer accepts this attempt.");
        return next;
      }, true);
      if (!accepted) throw new Error("Meeting is no longer available.");
    }, () => buildDemoConsultantReport({
      meetingTitle: meeting.title,
      consultantId,
      consultantRole: consultant.role,
      assessment: details.health?.assessment,
    }), (outcome) => finishReport(report.id, attemptId, outcome));
    return true;
  }

  function retryReport(id: string) {
    const report = reports.find((item) => item.id === id);
    try {
      if (report && queueReport(report.consultantId, report)) return;
    } catch {
      // The failed row remains available if the retry cannot start.
    }
    notify("Could not start the report. Try again.");
  }

  function generateMeetingHealth() {
    const status = meetingHealthStatus(details, getHealthRequest(meeting.id));
    if (status !== "pending" && status !== "failed") return;
    const transcriptRevision = details.transcriptRevision;
    void runDemoHealthRequest(meeting.id, (health) => {
      let saved = false;
      changeDetails((previous) => {
        if (hasMeetingHealth(previous.health)) return previous;
        if (previous.transcriptRevision !== transcriptRevision || !hasHealthTranscript(previous)) {
          throw new Error("Meeting transcript changed during analysis.");
        }
        saved = true;
        return { ...previous, health };
      }, true);
      if (saved) notify("Demo meeting health analysis is ready for " + meeting.title + ".");
    });
  }

  function saveTranscriptChanges(edits: TranscriptDraft, regenerateSummary: boolean) {
    let saved = false;
    changeDetails((previous) => {
      const segments = previous.transcript.map((line) => {
        const text = edits[line.id];
        return text === undefined || text === line.text ? line : { ...line, text };
      });
      if (
        segments.every((line, index) => line === previous.transcript[index]) ||
        segments.some((line) => !line.text.trim())
      ) return previous;
      saved = true;
      return saveTranscript(previous, segments, false);
    });
    if (!saved) {
      notify("The transcript changed before saving. Review your edits and try again.");
      return false;
    }

    if (!regenerateSummary) {
      notify("Transcript updated.");
      return true;
    }

    try {
      changeDetails(regenerateTranscriptSummary);
      changeTab("summary");
      notify("Transcript updated and mock summary regenerated.");
    } catch {
      notify("Transcript updated. Summary regeneration failed. The previous summary was kept.");
    }
    return true;
  }

  function saveSummary(document: string, generated = false, requirePersistence = false) {
    let saved = false;
    changeDetails((previous) => {
      if (requirePersistence && summaryDraft &&
          (previous.summaryRevision !== summaryDraft.revision ||
            previous.summaryDocument !== summaryDraft.markdown)) {
        throw new Error("summary changed");
      }
      saved = true;
      return {
        ...previous,
        summaryDocument: document,
        summaryRevision: previous.summaryRevision + 1,
        summarySourceTranscriptRevision: generated
          ? previous.transcriptRevision
          : previous.summarySourceTranscriptRevision,
      };
    }, requirePersistence);
    if (!saved && requirePersistence) throw new Error("meeting unavailable");
    closeSummaryEditor();
    changeTab("summary");
    notify("Meeting summary updated.");
  }

  function startSummaryEditing() {
    if (!preparedSummary) {
      notify("This summary contains formatting the editor cannot safely preserve.");
      return;
    }
    restoreSummaryFocus.current = true;
    setSummaryDraft({
      markdown: details.summaryDocument,
      revision: details.summaryRevision,
      scrollTop: meetingScroll.current?.scrollTop ?? 0,
    });
  }

  function saveEditedSummary(markdown: string) {
    try {
      saveSummary(markdown, false, true);
      return null;
    } catch (error) {
      return error instanceof Error && error.message === "summary changed"
        ? "The saved summary changed while you were editing. Your draft is still open."
        : "Could not save the summary. Your draft is still open.";
    }
  }

  function renderReadReference(
    reference: DocumentReference,
    origin: CitationOrigin,
  ) {
    const match = internalReference.exec(reference.href);
    if (!match) return reference.label;
    const [, kind, id] = match;
    if (kind === "action") {
      return (
        <button type="button" className="rounded-sm text-left underline underline-offset-4" onClick={() => openAction(id)}>
          {reference.label}
        </button>
      );
    }
    return (
      <>
        {reference.label}{" "}
        <span data-summary-citation={origin.citationId}>
          <SourceCitation
            label={reference.label}
            source={citationSource(id)}
            active={playback.source === id}
            onNavigate={() => openCitation(id, { type: "summary", ...origin })}
          />
        </span>
      </>
    );
  }

  const summaryCitationContext = useMemo(() => {
    const timestamps = new Map(details.transcript.map((line) => ["#transcript-" + line.id, line.startSeconds]));
    return { scope: "meeting:" + meeting.id, timestamp: (href: string) => timestamps.get(href) };
  }, [meeting.id, details.transcript]);

  const revisionNotice = details.summarySourceTranscriptRevision < details.transcriptRevision && (
    <p className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
      This summary predates the latest transcript revision.
    </p>
  );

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
      <div
        ref={meetingScroll}
        data-meeting-scroll
        className={activeSourceVisit
          ? "min-w-0 flex-1 overflow-y-auto scroll-pt-28"
          : "min-w-0 flex-1 overflow-y-auto"}
      >
        <PageContainer layout="document">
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
                      size="compact"
                      className="shadow-none"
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
                    <IconActionButton
                      label="Share meeting"
                      onClick={() => setShare(true)}
                    >
                      <Share2 />
                    </IconActionButton>
                  </>
                )}
                <FavoriteButton
                  selected={!!meeting.isFavorite}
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
                />
                <MeetingActions
                  meeting={meeting}
                  detail={{
                    onDelete: () => router.replace(returnHref),
                    beforeDelete: editorNavigation.guard,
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
                    tone: peopleById.get(id)?.tone,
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
              change={requestTab}
              views={views}
              keepMounted="insights"
              listClassName={
                tab === "summary" ? "mb-4" : undefined
              }
              render={(active) => {
                if (active === "insights")
                  return (
                    <Insights
                      meetingId={meeting.id}
                      health={details.health}
                      healthStatus={healthStatus}
                      onGenerateHealth={generateMeetingHealth}
                      metricAnalysis={meeting.id === "meeting-1" ? designMetricAnalysis : undefined}
                      reports={reports}
                      onAction={openAction}
                      onSource={openSource}
                      sourceTimestamp={(segmentId) => transcriptById.get(segmentId)?.startSeconds}
                      notify={notify}
                      onGenerateReport={(requestedMeetingId, consultantId) =>
                        requestedMeetingId === meeting.id && queueReport(consultantId)
                      }
                      onRetryReport={retryReport}
                      onRenameReport={(id, title) =>
                        saveReportChange((previous) => renameConsultantReport(previous, id, title), "Report renamed.")
                      }
                      onDeleteReport={(id) =>
                        saveReportChange((previous) => removeConsultantReport(previous, id), "Report deleted.")
                      }
                    />
                  );
                if (active === "actions")
                  return (
                    <ActionItems
                      items={details.actions}
                      people={data.people}
                      meetingId={meeting.id}
                      participantIds={meeting.participants}
                      editor={actionEditor}
                      setEditor={setActionEditor}
                      guard={editorNavigation.guard}
                      onCreate={(item) => {
                        changeDetails((previous) => ({
                          ...previous,
                          actions: [item, ...previous.actions],
                        }));
                        notify("Action item added.");
                      }}
                      onEdit={(id, changes) => {
                        changeDetails((previous) => ({
                          ...previous,
                          actions: previous.actions.map((item) =>
                            item.id === id ? { ...item, ...changes } : item,
                          ),
                        }));
                        notify("Action item updated.");
                      }}
                      onDelete={(id) => {
                        changeDetails((previous) => ({
                          ...previous,
                          actions: previous.actions.filter((item) => item.id !== id),
                        }));
                        notify("Action item deleted.");
                      }}
                      sourceFor={citationSource}
                      initialView={restoredActionView}
                      targetItemId={action}
                      onSource={openCitation}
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
                      speakerAppearance={speakerAppearance}
                      sourceReturn={activeSourceVisit && {
                        origin: activeSourceVisit.readingPosition.type,
                        onClick: () => requestTab(sourceOriginTab[activeSourceVisit.readingPosition.type]),
                      }}
                      duration={Math.max(0, Math.floor(meeting.minutes * 60))}
                      position={currentTime}
                      positioned={!!currentSource || !!playback.positioned}
                      seek={seekTranscript}
                      source={source}
                      draft={transcriptDraft}
                      setDraft={setTranscriptDraft}
                      filters={transcriptFilters}
                      setFilters={setTranscriptFilters}
                      cancel={() => editorNavigation.guard(() => {})}
                      save={saveTranscriptChanges}
                    />
                  );
                if (summaryDraft && editorDocument) {
                  return (
                    <DocumentEditor
                      initial={editorDocument}
                      beforeContent={revisionNotice}
                      citationContext={summaryCitationContext}
                      onDirtyChange={setSummaryDirty}
                      onReady={() => meetingScroll.current?.scrollTo({ top: summaryDraft.scrollTop, behavior: "instant" })}
                      onCancel={() => editorNavigation.guard(() => {})}
                      onSave={saveEditedSummary}
                    />
                  );
                }
                return (
                  <div className="space-y-6">
                    <div
                      role="group"
                      aria-label="Summary toolbar"
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-transparent"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <Button
                          variant="soft"
                          onClick={() => openAssistant("customize")}
                        >
                          <Sparkles />
                          Refine summary
                        </Button>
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
                                <span className="rounded-sm bg-warning-soft-hover px-1.5 tabular-nums">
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
                      <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1">
                        <IconActionButton
                          ref={summaryEditTrigger}
                          label="Edit"
                          onClick={startSummaryEditing}
                        >
                          <Pencil />
                        </IconActionButton>
                        <IconActionButton
                          label="Copy"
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
                        </IconActionButton>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <IconActionButton
                              label="Summary actions"
                              tooltip="More summary actions"
                            >
                              <Ellipsis />
                            </IconActionButton>
                          </DropdownMenuTrigger>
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
                    </div>
                    <div className="space-y-5">
                      {revisionNotice}
                      {preparedSummary ? (
                        <DocumentContent document={preparedSummary} renderReference={renderReadReference} />
                      ) : (
                        <MeetingDocument
                          content={details.summaryDocument}
                          onAction={openAction}
                          renderSource={(id, label, origin) =>
                            renderReadReference({ href: "#transcript-" + id, label, markdown: "" }, origin)}
                        />
                      )}
                    </div>
                  </div>
                );
              }}
            />
          )}
        </PageContainer>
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
      <DiscardChangesDialog
        description={actionEditor
          ? "Your changes to this action item will not be saved."
          : summaryDraft
            ? "Your changes to the summary will not be saved."
            : "Your changes to the transcript will not be saved."}
        open={editorNavigation.confirming}
        cancel={editorNavigation.cancel}
        discard={editorNavigation.discard}
      />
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
            editorNavigation.guard(() =>
              saveSummary(regeneratedSummary(details.transcript), true),
            )
          }
        />
      )}
      {proposed && (
        <ConfirmDialog
          title="Apply proposed summary?"
          description="Replace the current summary with the proposed draft."
          action="Apply summary"
          close={() => setProposed(null)}
          onConfirm={() => editorNavigation.guard(() => saveSummary(proposed))}
        />
      )}
    </div>
  );
}
