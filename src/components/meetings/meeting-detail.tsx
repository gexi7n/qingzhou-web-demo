"use client";
import { useLocale } from "@/providers/locale";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CircleAlert,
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
} from "lucide-react";
import { MeetingChat, useMeetingChat, type MeetingChatDraft } from "@/components/assistant/meeting-chat";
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
import { MeetingAssistantPanel, useMeetingAssistantLayout, type AssistantContext } from "@/components/assistant/meeting-assistant-panel";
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
import { meetingDateTimeLabel } from "@/lib/dates";
import {
  appendConsultantReport, consultantReportStatus, meetingReports, removeConsultantReport,
  renameConsultantReport, replaceConsultantReport, settleConsultantReport, startConsultantReportAttempt,
  type ConsultantReportOutcome,
} from "@/lib/consultant-reports";
import { buildDemoConsultantReport, recoverConsultantReportAttempt, runConsultantReportAttempt } from "@/lib/consultant-report-generation";
import {
  citationHasCaption,
  regenerateTranscriptSummary,
  regeneratedSummary,
  saveTranscript,
  summaryPreview,
} from "@/lib/meeting-detail";
import type { MeetingIntent } from "@/lib/meeting-reply";
import { useWorkspace } from "@/providers/workspace";
import type { Meeting, WorkspaceV2 } from "@/types";
import { preserveSummaryReferences, type ProposalState } from "@/lib/summary-proposal";
import { SummaryPreviewNotice, SummaryReviewToolbar, type SummaryVersion } from "./detail/summary-proposal";
import type {
  ConsultantReport,
  MeetingDetailRecord,
  MeetingTab,
} from "@/types/meeting-detail";
import { MembershipDialog } from "@/components/collections/membership-dialog";
import { MeetingActions } from "./meeting-actions";
import { StatusBadge } from "./status-badge";
import { actionItemDraftIsDirty, type ActionItemDraft } from "./detail/action-item-editor";
import { DiscardChangesDialog } from "@/components/shared/discard-changes-dialog";
import { useEditorNavigation } from "@/components/shared/use-editor-navigation";
import { ActionItems } from "./detail/action-items";
import { ClarificationFlow } from "./detail/clarification";
import { MeetingDocument } from "./detail/document";
import {
  captureSourcePosition,
  restoreSourcePosition,
  type ActionItemsView,
  type CitationOrigin,
  type SourceOrigin,
  type SourceReadingPosition,
} from "./detail/citation-return";
import { crossedMeeting, meetingContext, meetingMode, ordinary, originMeeting } from "@/lib/conversation-identity";
import { useChatHistory } from "../chat/chat-layout";
import { ChatSourceReturn } from "../chat/chat-source-return";
import { SourceCitation } from "./detail/source-citation";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { DocumentEditor } from "@/components/shared/document-editor/document-editor";
import { internalReference, prepareDocument, prepareReadingDocument, type DocumentReference } from "@/components/shared/document-editor/markdown";
import { Insights } from "./detail/insights";
import { MeetingParticipants } from "./detail/participants";
import { RadixTabs } from "./detail/tabs";
import { ShareDialog, shareableMeetingContent } from "./detail/share";
import { ExportDialog } from "./detail/export-dialog";
import { exportMeetingSections, type ExportScope } from "@/lib/meeting-export";
import { projectSharedMeeting } from "@/lib/project-shared-meeting";
import {
  countTranscriptEdits,
  Transcript,
  type TranscriptDraft,
  type TranscriptFilters,
} from "./detail/transcript";

const views = [
  { id: "summary", label: "meeting.summary" },
  { id: "insights", label: "meeting.insights" },
  { id: "actions", label: "meeting.actionItems" },
  { id: "transcript", label: "meeting.transcript" },
] as const satisfies readonly { id: MeetingTab; label: string }[];
const sourceOriginTab = { summary: "summary", "action-items": "actions", "consultant-report": "insights" } as const;

function backToCollection(value: string | null, memberships: string[]) {
  if (value && memberships.includes(value))
    return "/collections/" + encodeURIComponent(value);
  if (value === "favorites") return "/collections/favorites";
  return "/meetings";
}

export function MeetingDetail({ id }: { id: string }) {
  const { t } = useLocale();
  const { ready, data } = useWorkspace();
  const meeting = data.meetings.find((item) => item.id === id);
  if (!ready)
    return (
      <div
        className="mx-auto max-w-[900px] px-5 py-8"
        aria-label={t("detail.loadingMeeting")}
      >
        <Skeleton className="h-32" />
      </div>
    );
  if (!meeting)
    return (
      <div className="mx-auto max-w-[900px] space-y-4 px-5 py-8">
        <h1 className="text-2xl font-semibold">{t("detail.meetingNotFound")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("detail.thisMeetingMayHaveBeenRemovedFrom")}
        </p>
        <Button asChild variant="outline">
          <Link href="/meetings">{t("list.back")}</Link>
        </Button>
      </div>
    );
  return <MeetingWorkspace key={id} meeting={meeting} />;
}

function MeetingWorkspace({ meeting }: { meeting: Meeting }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const query = useSearchParams();
  const { data, update, notify } = useWorkspace();
  const workspace = useRef<HTMLDivElement>(null);
  const assistantLayout = useMeetingAssistantLayout(workspace);
  const assistantHeading = useRef<HTMLHeadingElement>(null);
  const assistantEntry = useRef<HTMLButtonElement>(null);
  const assistantAsk = useRef<HTMLButtonElement>(null);
  const [manageCollections,setManageCollections]=useState(false);
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState<AssistantContext>("ask");
  const chat = useMeetingChat(meeting.id);
  const sharedChat = useChatHistory();
  const [selectedConversations, setSelectedConversations] = useState<Partial<Record<AssistantContext, string | null>>>({});
  const [chatDrafts, setChatDrafts] = useState<Record<string, MeetingChatDraft>>({});
  const [clarificationDrafts, setClarificationDrafts] = useState<Record<string, string>>({});
  const [activeClarification, setActiveClarification] = useState<string | null>();
  const conversationScroll = useRef(new Map<string, number>());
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
  const [share, setShare] = useState<{ reportId?: string }>();
  const shareTrigger = useRef<HTMLButtonElement>(null);
  const [exportScope, setExportScope] = useState<ExportScope>();
  const exportTrigger = useRef<HTMLButtonElement>(null);
  const summaryActionsTrigger = useRef<HTMLButtonElement>(null);
  const openingSummaryExport = useRef(false);
  const [review, setReview] = useState<{
    id: string;
    state: ProposalState;
    version: SummaryVersion;
    baseRevision: number;
    baseDocument: string;
    proposalDocument: string;
  }>();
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
  const transcriptById = useMemo(() => new Map(details.transcript.map((line) => [line.id, line])), [details.transcript]);
  const requestedSource = query.get("source");
  const source = requestedSource && transcriptById.has(requestedSource) ? requestedSource : undefined;
  const activeSourceVisit =
    tab === "transcript" && sourceVisit?.meetingId === meeting.id && sourceVisit.segmentId === source
      ? sourceVisit
      : null;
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
    (item) => item.status !== "confirmed",
  );
  const meetingChats = useMemo(() => data.conversations
    .filter(item => originMeeting(item) === meeting.id)
    .sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt)), [data.conversations, meeting.id]);
  const conversationId = selectedConversations[intent];
  const currentChats = meetingChats.filter(item => meetingMode(item) === intent);
  const savedChat = conversationId === undefined ? currentChats[0] : currentChats.find(item => item.id === conversationId);
  const cross = !!savedChat && ordinary(savedChat) && crossedMeeting(savedChat, meeting.id);
  const chatKey = savedChat?.id ?? (intent === "ask" ? "new:meeting:"+meeting.id : intent+":empty");
  const sharedDraft = sharedChat.drafts[chatKey];
  const chatDraft = intent === "ask" ? {text:sharedDraft?.value ?? "", promptId:sharedDraft?.promptId} : chatDrafts[chatKey] ?? { text: "" };
  const chatStatus = savedChat && chat.statuses[savedChat.id];
  const activeReview = tab === "summary" && review && (
    review.state !== "draft" || meetingChats.some(conversation => conversation.messages.some(message =>
      message.id === review.id && (message.summaryProposalState ?? "draft") === "draft"))
  ) ? review : undefined;
  const reviewId = activeReview?.id;
  const historicalReview = !!activeReview && activeReview.state !== "draft";
  const reviewedRevision = activeReview && preserveSummaryReferences(activeReview.proposalDocument, activeReview.baseDocument);
  const reviewMarkdown = activeReview?.version === "proposed"
    ? historicalReview ? activeReview.proposalDocument : reviewedRevision ?? activeReview.proposalDocument
    : details.summaryDocument;
  const canApplyReview = !historicalReview || (
    activeReview?.proposalDocument.trim() !== details.summaryDocument.trim() &&
    reviewedRevision?.trim() !== details.summaryDocument.trim()
  );
  const reviewDocument = useMemo(() => activeReview ? prepareReadingDocument(reviewMarkdown) : null, [activeReview, reviewMarkdown]);

  useLayoutEffect(() => {
    if (!reviewId) return;
    const scroller = meetingScroll.current;
    scroller?.scrollTo({ top: 0, behavior: "instant" });
    scroller?.querySelector<HTMLElement>("[data-summary-review-toolbar]")?.focus({ preventScroll: true });
  }, [reviewId]);

  const peopleById = new Map(data.people.map((person) => [person.id, person]));
  const personName = (id: string) =>
    peopleById.get(id)?.name ?? t("detail.unknownParticipant");
  const speakerName = (id: string) => {
    const speaker = details.speakers.find((item) => item.id === id);
    return (
      speaker?.displayName ??
      (speaker?.personId ? personName(speaker.personId) : t("detail.unknownSpeaker"))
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
  const outputParts = share || exportScope ? shareableMeetingContent(details, speakerName, personName) : undefined;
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
    if (next !== "summary") setReview(undefined);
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
        prepareSourceReturn(position);
        if (position.type === "action-items") setRestoredActionView(position.view);
      }
      changeTab(next);
    });
  }

  function prepareSourceReturn(position: SourceReadingPosition) {
    if (position.type === "consultant-report" && !reports.some(report =>
      report.id === position.reportId && report.meetingId === meeting.id && consultantReportStatus(report) === "ready"
    )) {
      notify(t("detail.thisConsultantReportIsNoLongerAvailable"));
      return;
    }
    pendingSourceReturn.current = position;
  }

  const getDepartedReportVisit = useEffectEvent(() => {
    if (!sourceVisit || sourceVisit.readingPosition.type !== "consultant-report") return;
    const position = sourceVisit.readingPosition;
    const url = new URL(window.location.href);
    if (url.pathname !== "/meetings/" + encodeURIComponent(meeting.id)) return;
    const next = url.searchParams.get("tab");
    // Wait for the rendered tab to catch up with a same-document history move.
    if ((next ?? "summary") !== tab) return;
    if (next === "transcript" && url.searchParams.get("source") === sourceVisit.segmentId) return;
    if (next === "insights") prepareSourceReturn(position);
    return sourceVisit;
  });

  useLayoutEffect(() => {
    const departed = getDepartedReportVisit();
    const position = pendingSourceReturn.current;
    const restore = position && tab === sourceOriginTab[position.type];
    if (!restore && !departed) return;
    const frame = requestAnimationFrame(() => {
      if (restore) {
        if (meetingScroll.current) restoreSourcePosition(meetingScroll.current, position);
        pendingSourceReturn.current = null;
      }
      if (departed) {
        setTranscriptFilters(departed.filters);
        setSourceVisit(null);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [tab, source, sourceVisit]);

  function openSource(id: string) {
    editorNavigation.guard(() => {
      if (!assistantLayout.docked) setOpen(false);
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
    finish: (workspace: WorkspaceV2) => WorkspaceV2 = (workspace) => workspace,
    { readLatest = false } = {},
  ) {
    update((workspace) => finish({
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
              ? detail.clarifications.some((item) => item.status !== "confirmed")
                ? "Needs Clarification"
                : "Completed"
              : item.status,
          summary:
            previous.summaryDocument === detail.summaryDocument
              ? item.summary
              : summaryPreview(detail.summaryDocument),
        };
      }),
    }), { requirePersistence, readLatest });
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
      notify(result.status === "ready" ? t("detail.consultantReportIsReady") : t("detail.couldnTGenerateConsultantReport"));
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
    notify(t("detail.couldNotStartTheReportTryAgain"));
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
      if (saved) notify(t("detail.demoMeetingHealthAnalysisIsReadyFor", { title: meeting.title }));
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
      notify(t("detail.theTranscriptChangedBeforeSavingReviewYour"));
      return false;
    }

    if (!regenerateSummary) {
      notify(t("detail.transcriptUpdated"));
      return true;
    }

    try {
      changeDetails(regenerateTranscriptSummary);
      changeTab("summary");
      notify(t("detail.transcriptUpdatedAndMockSummaryRegenerated"));
    } catch {
      notify(t("detail.transcriptUpdatedSummaryRegenerationFailedThePrevious"));
    }
    return true;
  }

  function recordSummary(previous: MeetingDetailRecord, document: string, generated = false) {
    return {
      ...previous,
      summaryDocument: document,
      summaryRevision: previous.summaryRevision + 1,
      summarySourceTranscriptRevision: generated
        ? previous.transcriptRevision
        : previous.summarySourceTranscriptRevision,
    };
  }

  function reviewProposal(id: string) {
    editorNavigation.guard(() => {
      const proposal = meetingChats.flatMap(conversation => conversation.messages).find(message => message.id === id);
      if (!proposal?.summaryProposal?.trim()) return;
      setReview({
        id, state: proposal.summaryProposalState ?? "draft", version: "proposed",
        baseRevision: details.summaryRevision, baseDocument: details.summaryDocument,
        proposalDocument: proposal.summaryProposal,
      });
      changeTab("summary");
    });
  }

  function finishProposal(state: Extract<ProposalState, "applied" | "discarded">) {
    if (!activeReview || reviewedRevision === undefined || (state === "applied" && !canApplyReview)) return;
    const selected = activeReview;
    const document = reviewedRevision;
    function markProposal(workspace: WorkspaceV2) {
      let changed = false;
      const conversations = workspace.conversations.map(conversation => {
        const scope = conversation.context;
        if (scope.type !== "meeting" || scope.meetingIds.length !== 1 || scope.meetingIds[0] !== meeting.id) return conversation;
        return { ...conversation, messages: conversation.messages.map(message => {
          if (message.id !== selected.id || (message.summaryProposalState ?? "draft") !== selected.state ||
              message.summaryProposal !== selected.proposalDocument) return message;
          changed = true;
          return { ...message, summaryProposalState: state };
        }) };
      });
      if (!changed) throw new Error("Proposal unavailable");
      return { ...workspace, conversations };
    }

    try {
      if (state === "applied") {
        let saved = false;
        changeDetails(previous => {
          if (previous.summaryRevision !== selected.baseRevision || previous.summaryDocument !== selected.baseDocument) {
            throw new Error("Summary changed while reviewing");
          }
          saved = true;
          return recordSummary(previous, document);
        }, true, workspace => {
          if (!saved) throw new Error("Meeting unavailable");
          return markProposal(workspace);
        }, { readLatest: true });
      } else update(markProposal, { requirePersistence: true });
      setReview(undefined);
      notify(state === "applied" ? t("proposal.appliedNotice") : t("proposal.discardedNotice"));
    } catch {
      notify(state === "applied" ? t("proposal.applyFailed") : t("proposal.discardFailed"));
    }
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
      return recordSummary(previous, document, generated);
    }, requirePersistence);
    if (!saved && requirePersistence) throw new Error("meeting unavailable");
    closeSummaryEditor();
    changeTab("summary");
    notify(t("detail.meetingSummaryUpdated"));
  }

  function startSummaryEditing() {
    if (!preparedSummary) {
      notify(t("detail.thisSummaryContainsFormattingTheEditorCannot"));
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
        ? t("detail.theSavedSummaryChangedWhileYouWere")
        : t("detail.couldNotSaveTheSummaryYourDraft");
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
    const source = citationSource(id);
    return (
      <>
        {citationHasCaption(reference.label, source?.startSeconds) && <>{reference.label}{" "}</>}
        <span data-summary-citation={origin.citationId}>
          <SourceCitation
            label={reference.label}
            source={source}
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
      {t("detail.thisSummaryPredatesTheLatestTranscriptRevision")}
    </p>
  );

  function openAssistant(mode: MeetingIntent, trigger: HTMLButtonElement) {
    assistantEntry.current = trigger;
    setIntent(mode);
    setOpen(true);
    if (open) assistantHeading.current?.focus({ preventScroll: true });
  }

  function closeAssistant() {
    setOpen(false);
    requestAnimationFrame(() => {
      const trigger = assistantEntry.current;
      if (trigger?.isConnected && trigger.getClientRects().length) {
        trigger.focus({ preventScroll: true });
      } else {
        assistantAsk.current?.focus({ preventScroll: true });
      }
    });
  }

  function focusAssistantComposer() {
    requestAnimationFrame(() => {
      assistantHeading.current?.closest("[data-assistant-meeting]")
        ?.querySelector<HTMLTextAreaElement>("textarea")?.focus({ preventScroll: true });
    });
  }

  function selectAssistantConversation(id: string) {
    const conversation = meetingChats.find(item => item.id === id);
    if (!conversation) return;
    if (ordinary(conversation) && crossedMeeting(conversation, meeting.id)) {
      router.push("/chat/"+encodeURIComponent(id));
      return;
    }
    const mode = meetingMode(conversation);
    setIntent(mode);
    setSelectedConversations(previous => ({ ...previous, [mode]: id }));
  }

  const clarification = intent === "clarification" && (
    <ClarificationFlow
      items={details.clarifications}
      activeId={activeClarification}
      setActiveId={setActiveClarification}
      drafts={clarificationDrafts}
      setDraft={(id, answer) => setClarificationDrafts(previous => ({ ...previous, [id]: answer }))}
      participants={meeting.participants.map(personName)}
      resolveSource={citationSource}
      onSource={openSource}
      onAnswer={(item) => changeDetails(previous => ({
        ...previous,
        clarifications: previous.clarifications.map(record => record.id === item.id ? item : record),
      }))}
      generating={chatStatus?.phase === "generating"}
      onGenerate={() => {
        const id = chat.send(t("clarification.requestRevision"), "clarification", savedChat, { fromClarifications: true });
        if (id) setSelectedConversations(previous => ({ ...previous, clarification: id }));
      }}
      onFinish={closeAssistant}
    />
  );

  return (
    <div ref={workspace} className="flex h-full min-h-0 min-w-0">
      <div
        ref={meetingScroll}
        data-meeting-scroll
        className={activeSourceVisit
          ? "min-w-0 flex-1 overflow-y-auto scroll-pt-28"
          : "min-w-0 flex-1 overflow-y-auto"}
      >
        <PageContainer layout="document">
          <ChatSourceReturn meeting={meeting} />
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
                      ref={assistantAsk}
                      onClick={(event) => openAssistant("ask", event.currentTarget)}
                    >
                      <MessageCircle />
                      {t("assistant.askAI")}
                    </Button>
                    <Separator
                      orientation="vertical"
                      className="mx-1 data-[orientation=vertical]:h-5"
                    />
                    <IconActionButton
                      label={t("share.dialogTitle")}
                      onClick={event => {
                        shareTrigger.current = event.currentTarget;
                        setShare({});
                      }}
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
                    onExport: isReady ? trigger => {
                      exportTrigger.current = trigger;
                      setExportScope({ kind: "meeting" });
                    } : undefined,
                  }}
                />
              </div>
            </div>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  <time dateTime={meeting.start}>
                    {meetingDateTimeLabel(meeting.start, locale)}
                  </time>{" "}
                  · {meeting.minutes} {t("detail.min")}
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
                        <Link href={"/collections/"+encodeURIComponent(firstCollection.id)} className="truncate hover:underline">{firstCollection.name}</Link>
                      </span>
                    ) : (
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            aria-label={t("detail.collectionOverflow", { name: firstCollection.name, count: collections.length - 1 })}
                            className="inline-flex min-w-0 items-center gap-1.5 rounded-sm hover:text-foreground focus-visible:outline-hidden focus-visible:underline focus-visible:decoration-dotted focus-visible:decoration-2 focus-visible:underline-offset-2"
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
                          aria-label={t("nav.collections")}
                          align="start"
                          sideOffset={8}
                          className="w-56 space-y-2 p-3"
                        >
                          <PopoverTitle>{t("nav.collections")}</PopoverTitle>
                          <ul className="max-h-56 space-y-2 overflow-y-auto">
                            {collections.map(({ id, name }) => (
                              <li
                                key={id}
                                className="flex items-start gap-2 text-sm"
                              >
                                <FolderClosed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                <Link href={"/collections/"+encodeURIComponent(id)} className="min-w-0 break-words hover:underline">{name}</Link>
                              </li>
                            ))}
                          </ul>
                        </PopoverContent>
                      </Popover>
                    )}
                  </span>
                )}
                <button id="meeting-memberships" className="text-xs text-muted-foreground hover:underline" onClick={()=>setManageCollections(true)}>{t(firstCollection?"membership.manage":"list.addCollections")}</button>
                {manageCollections && <MembershipDialog kind="meeting" id={meeting.id} close={()=>setManageCollections(false)} returnFocus={()=>document.getElementById("meeting-memberships")?.focus()}/>}
              </div>
            </div>
          </header>
          {!isReady ? (
            <section className="space-y-3 rounded-lg border p-5" role="status">
              <h2 className="flex items-center gap-2 font-semibold">
                <CircleAlert className="size-4 text-muted-foreground" />
                {meeting.status === "Processing"
                  ? t("detail.meetingIsProcessing")
                  : t("detail.meetingProcessingFailed")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {meeting.status === "Processing"
                  ? t("detail.theSummaryAndTranscriptWillAppearWhen")
                  : t("detail.theSourceCouldNotBeProcessedReturn")}
              </p>
              {meeting.status === "Failed" && (
                <Button asChild variant="outline" size="sm">
                  <Link href="/meetings">{t("list.back")}</Link>
                </Button>
              )}
            </section>
          ) : (
            <RadixTabs
              label={t("detail.meetingWorkspace")}
              value={tab}
              change={requestTab}
              views={views.map(view => ({ ...view, label: t(view.label) }))}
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
                      onSource={openCitation}
                      resolveSource={citationSource}
                      activeSourceId={playback.source}
                      active={tab === "insights"}
                      notify={notify}
                      onGenerateReport={(requestedMeetingId, consultantId) =>
                        requestedMeetingId === meeting.id && queueReport(consultantId)
                      }
                      onRetryReport={retryReport}
                      onRenameReport={(id, title) =>
                        saveReportChange((previous) => renameConsultantReport(previous, id, title), t("detail.reportRenamed"))
                      }
                      onDeleteReport={(id) =>
                        saveReportChange((previous) => removeConsultantReport(previous, id), t("detail.reportDeleted"))
                      }
                      onReportDocumentAction={(action, reportId, trigger) => {
                        if (action === "share") {
                          shareTrigger.current = trigger;
                          setShare({ reportId });
                        } else {
                          exportTrigger.current = trigger;
                          setExportScope({ kind: "report", reportId });
                        }
                      }}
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
                        notify(t("detail.actionItemAdded"));
                      }}
                      onEdit={(id, changes) => {
                        changeDetails((previous) => ({
                          ...previous,
                          actions: previous.actions.map((item) =>
                            item.id === id ? { ...item, ...changes } : item,
                          ),
                        }));
                        notify(t("detail.actionItemUpdated"));
                      }}
                      onDelete={(id) => {
                        changeDetails((previous) => ({
                          ...previous,
                          actions: previous.actions.filter((item) => item.id !== id),
                        }));
                        notify(t("detail.actionItemDeleted"));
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
                if (activeReview) {
                  return (
                    <div className="space-y-5">
                      <SummaryReviewToolbar version={activeReview.version}
                        setVersion={(version) => setReview({ ...activeReview, version })}
                        historical={historicalReview}
                        onApply={canApplyReview ? () => finishProposal("applied") : undefined}
                        onDismiss={() => historicalReview ? setReview(undefined) : finishProposal("discarded")} />
                      <SummaryPreviewNotice version={activeReview.version} />
                      {reviewDocument ? (
                        <DocumentContent document={reviewDocument} renderReference={renderReadReference} />
                      ) : (
                        <MeetingDocument content={reviewMarkdown} onAction={openAction}
                          renderSource={(id, label, origin) =>
                            renderReadReference({ href: "#transcript-" + id, label, markdown: "" }, origin)} />
                      )}
                    </div>
                  );
                }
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
                      aria-label={t("detail.summaryToolbar")}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-transparent"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <Button
                          variant="soft"
                          onClick={(event) => openAssistant("refine-summary", event.currentTarget)}
                        >
                          <Sparkles />
                          {t("assistant.refineSummary")}
                        </Button>
                        {pending.length > 0 ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="soft"
                                softTone="amber"
                                aria-label={t(pending.length === 1 ? "detail.clarifyOne" : "detail.clarifyOther", { count: pending.length })}
                                onClick={(event) => openAssistant("clarification", event.currentTarget)}
                              >
                                <MessageCircleQuestion className="size-4" />
                                {t("assistant.clarify")}
                                <span className="rounded-sm bg-warning-soft-hover px-1.5 tabular-nums">
                                  {pending.length}
                                </span>
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent
                              className="max-w-64"
                              sideOffset={5}
                            >
                              {t(pending.length === 1 ? "detail.clarifyHintOne" : "detail.clarifyHintOther", { count: pending.length })}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          details.clarifications.length > 0 && (
                            <Button variant="secondary" size="compact" className="bg-muted shadow-none"
                              onClick={(event) => openAssistant("clarification", event.currentTarget)}>
                              <MessageCircleQuestion className="size-4" /> {t("assistant.clarify")}
                            </Button>
                          )
                        )}
                      </div>
                      <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1">
                        <IconActionButton
                          ref={summaryEditTrigger}
                          label={t("detail.edit")}
                          onClick={startSummaryEditing}
                        >
                          <Pencil />
                        </IconActionButton>
                        <IconActionButton
                          label={t("detail.copy")}
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(
                                details.summaryDocument,
                              );
                              notify(t("detail.meetingSummaryCopied"));
                            } catch {
                              notify(
                                t("detail.clipboardUnavailableUseExportSummaryToDownload"),
                              );
                            }
                          }}
                        >
                          <Copy />
                        </IconActionButton>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <IconActionButton
                              label={t("detail.summaryActions")}
                              ref={summaryActionsTrigger}
                              tooltip={t("detail.moreSummaryActions")}
                            >
                              <Ellipsis />
                            </IconActionButton>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onCloseAutoFocus={event => {
                            if (openingSummaryExport.current) event.preventDefault();
                            openingSummaryExport.current = false;
                          }}>
                            <DropdownMenuItem
                              disabled={!details.transcript.length}
                              onSelect={() => setRegenerate(true)}
                            >
                              <RefreshCw />
                              {t("detail.regenerateSummary")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => {
                                openingSummaryExport.current = true;
                                exportTrigger.current = summaryActionsTrigger.current;
                                setExportScope({ kind: "summary" });
                              }}
                            >
                              <Download />
                              {t("detail.exportSummary")}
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
      <MeetingAssistantPanel
        open={open && (!activeReview || assistantLayout.docked)}
        onClose={closeAssistant}
        heading={assistantHeading}
        meeting={meeting}
        intent={intent}
        layout={assistantLayout}
        conversations={meetingChats.map(c => ({id:c.id, title:c.title, meetingIntent:meetingMode(c) === "legacy" ? undefined : (ordinary(c) ? "ask" : c.meetingIntent),
          cross:ordinary(c) && crossedMeeting(c,meeting.id)}))}
        conversationHref={intent === "ask" && chatStatus?.phase !== "generating"
          ? savedChat ? "/chat/"+encodeURIComponent(savedChat.id) : "/chat?new="+encodeURIComponent("meeting:"+meeting.id) : undefined}
        expandBusy={intent === "ask" && chatStatus?.phase === "generating"}
        onExpand={() => { if (!savedChat) sharedChat.saveScope(chatKey, meetingContext(meeting.id)); }}
        onSelectChat={selectAssistantConversation}
        onDeleted={id=>{if(savedChat?.id===id)setSelectedConversations(previous=>({...previous,ask:null}));}}
        onNewChat={() => {
          setSelectedConversations(previous => ({ ...previous, ask: null }));
          focusAssistantComposer();
        }}
      >
        {cross ? <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-5 text-center">
          <MessageCircle aria-hidden className="size-6 text-muted-foreground"/><h3 className="font-semibold">{t("chat.continueTitle")}</h3>
          <p className="text-sm text-muted-foreground">{t("chat.continueHint")}</p>
          <Button asChild><Link href={"/chat/"+savedChat!.id}>{t("chat.openOriginal")}</Link></Button>
          <Button variant="outline" onClick={()=>setSelectedConversations(previous=>({...previous,ask:null}))}>{t("chat.newMeetingDraft")}</Button>
        </div> : <MeetingChat
          key={chatKey}
          chat={chat}
          conversation={savedChat}
          intent={intent}
          draft={chatDraft}
          setDraft={draft => intent === "ask" ? sharedChat.saveDraft(chatKey,draft.text,draft.promptId) : setChatDrafts(previous => ({ ...previous, [chatKey]: draft }))}
          onSelectChat={(id) => {
            setSelectedConversations(previous => ({ ...previous, [intent]: id }));
            focusAssistantComposer();
          }}
          scrollPositions={conversationScroll}
          contextContent={clarification}
          resolveSource={citationSource}
          onSource={openSource}
          onSummaryProposal={reviewProposal}
          reviewingId={reviewId}
          notify={notify}
        />}
      </MeetingAssistantPanel>
      <DiscardChangesDialog
        description={actionEditor
          ? t("detail.yourChangesToThisActionItemWill")
          : summaryDraft
            ? t("detail.yourChangesToTheSummaryWillNot")
            : t("detail.yourChangesToTheTranscriptWillNot")}
        open={editorNavigation.confirming}
        cancel={editorNavigation.cancel}
        discard={editorNavigation.discard}
        preserveNavigationFocusOnDiscard={activeSourceVisit?.readingPosition.type === "consultant-report"}
      />
      {share && outputParts && (
        <ShareDialog
          meeting={meeting}
          parts={outputParts}
          lockedReportId={share.reportId}
          project={ids => projectSharedMeeting(meeting, details, ids, speakerName, personName, {
            healthAnalysis: meeting.id === "meeting-1" ? designMetricAnalysis : undefined,
          })}
          close={() => setShare(undefined)}
          trigger={shareTrigger}
        />
      )}
      {exportScope && outputParts && (
        <ExportDialog scope={exportScope} meeting={meeting} parts={outputParts}
          buildSections={ids => exportMeetingSections(meeting, details, ids, speakerName, personName,
            meeting.id === "meeting-1" ? designMetricAnalysis : undefined)}
          close={() => setExportScope(undefined)} trigger={exportTrigger} />
      )}
      {regenerate && (
        <ConfirmDialog
          title={t("detail.regenerateMeetingSummary")}
          description={t("detail.replaceTheCurrentSummaryWithAMock")}
          action={t("detail.regenerateSummary")}
          close={() => setRegenerate(false)}
          onConfirm={() =>
            editorNavigation.guard(() =>
              saveSummary(regeneratedSummary(details.transcript), true),
            )
          }
        />
      )}

    </div>
  );
}
