"use client";

import { useLocale } from "@/providers/locale";

import {
  Copy,
  Ellipsis,
  Pencil,
  Plus,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { ParticipantAvatarGroup } from "@/components/meetings/participant-avatars";
import { ConsultantAvatar } from "@/components/meetings/consultant-avatar";
import { consultants } from "@/data/meeting-detail";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { DocumentEditor } from "@/components/shared/document-editor/document-editor";
import { prepareDocument, type DocumentReference } from "@/components/shared/document-editor/markdown";
import { DiscardChangesDialog } from "@/components/shared/discard-changes-dialog";
import { useEditorNavigation } from "@/components/shared/use-editor-navigation";
import { actionItemDraftIsDirty, type ActionItemDraft } from "@/components/meetings/detail/action-item-editor";
import { ActionItems, useLocalActionDate } from "@/components/meetings/detail/action-items";
import { dateKey } from "@/lib/dates";
import { StatusBadge } from "@/components/meetings/status-badge";
import { RadixTabs } from "@/components/meetings/detail/tabs";
import { Insights } from "@/components/meetings/detail/insights";
import { ConsultantReports } from "@/components/meetings/detail/consultant-reports";
import { ConsultantReportDetail } from "@/components/meetings/detail/consultant-report-detail";
import { ConsultantOptionCard, ConsultantOptionGroup, ConsultantSelector } from "@/components/meetings/detail/consultant-selector";
import { MeetingDocument } from "@/components/meetings/detail/document";
import { meetingReports, settleConsultantReport, startConsultantReportAttempt, type ConsultantReportOutcome } from "@/lib/consultant-reports";
import { buildDemoConsultantReport, runConsultantReportAttempt } from "@/lib/consultant-report-generation";
import { MeetingHealthOverview, MeetingHealthState, type MetricAnalysis } from "@/components/meetings/detail/meeting-health";
import type { MeetingHealthStatus } from "@/lib/meeting-health";
import {
  CompactAudioPlayer,
  useSimulatedPlayback,
} from "@/components/meetings/detail/compact-audio-player";
import {
  Transcript,
  TranscriptDiscardDialog,
  type TranscriptDraft,
  type TranscriptFilters,
} from "@/components/meetings/detail/transcript";
import type { ActionItem, ConsultantReport, MeetingHealth, TranscriptSegment } from "@/types/meeting-detail";
import {
  SourceReturnButton,
  captureSourcePosition,
  restoreSourcePosition,
  type ActionItemsView,
  type SourceReadingPosition,
} from "@/components/meetings/detail/citation-return";
import { SourceCitation } from "@/components/meetings/detail/source-citation";
import { TranscriptSegmentRow } from "@/components/meetings/detail/transcript-segment";
import { formatPlayback } from "@/lib/meeting-detail";
import { GlobalActionItems } from "@/components/meetings/global-action-items";
import { createDemo } from "@/lib/workspace-model";
import { setActionCompleted } from "@/lib/action-completion";
import { people } from "@/data/demo";

export function GlobalActionsExample() {
  const [data,setData]=useState(()=>createDemo(new Date("2026-12-10T12:00:00Z")));
  return <GlobalActionItems data={data} toggle={(meeting,id,done)=>setData(previous=>setActionCompleted(previous,meeting,id,done))}/>;
}

export function ActionItemsExample() {
  const today = useLocalActionDate();
  return today ? <ActionItemsDemo today={today} /> : null;
}

function ActionItemsDemo({ today }: { today: string }) {
  const { t } = useLocale();
  const [editor, setEditor] = useState<ActionItemDraft | null>(null);
  const [excerpt, setExcerpt] = useState<TranscriptSegment | null>(null);
  const [restoredView, setRestoredView] = useState<ActionItemsView>();
  const container = useRef<HTMLDivElement>(null);
  const origin = useRef<SourceReadingPosition | null>(null);
  const closeEditor = useCallback(() => setEditor(null), []);
  const navigation = useEditorNavigation(actionItemDraftIsDirty(editor), closeEditor);

  const [items, setItems] = useState<ActionItem[]>(() => {
    const yesterday = new Date(`${today}T12:00:00`);
    yesterday.setDate(yesterday.getDate() - 1);
    const sample = [
      { title: "Share the prototype before the walkthrough", assigneeId: people[1].id, dueDate: today, completed: false, sourceSegmentIds: [editingSegments[0].id] },
      { title: "Review keyboard navigation", assigneeId: people[1].id, dueDate: dateKey(yesterday), completed: false, sourceSegmentIds: [] },
      { title: "Collect feedback after the walkthrough", assigneeId: null, dueDate: "", completed: false, sourceSegmentIds: [] },
      { title: "Confirm next year's review schedule", assigneeId: people[0].id, dueDate: today ? `${Number(today.slice(0, 4)) + 1}-01-15` : "", completed: false, sourceSegmentIds: [] },
      { title: "Confirm the walkthrough agenda", assigneeId: people[0].id, dueDate: "2025-12-02", completed: true, sourceSegmentIds: [editingSegments[1].id] },
    ];
    return sample.map((item, index) => ({ ...item, id: "gallery-task-" + index, meetingId: "gallery" }));
  });

  useLayoutEffect(() => {
    if (excerpt || !origin.current || !container.current) return;
    restoreSourcePosition(container.current, origin.current);
    origin.current = null;
  }, [excerpt]);

  return (
    <>
      <div ref={container} className="max-h-[26rem] overflow-auto">
        {excerpt ? (
          <>
            <div className="sticky top-0 bg-background pb-2">
              <SourceReturnButton origin="action-items" onClick={() => setExcerpt(null)} />
            </div>
            <p className="text-sm">{excerpt.text}</p>
          </>
        ) : (
          <ActionItems
            items={items}
            people={people}
            initialView={restoredView}
            sourceFor={(id) => {
              const line = editingSegments.find((segment) => segment.id === id);
              const speaker = people.find((person) => person.id === line?.speakerId);
              return line && speaker ? { ...line, speaker } : undefined;
            }}
            meetingId="gallery"
            participantIds={people.slice(0, 2).map((person) => person.id)}
            editor={editor}
            setEditor={setEditor}
            guard={navigation.guard}
            onCreate={(item) => setItems((previous) => [item, ...previous])}
            onEdit={(id, changes) => setItems((previous) => previous.map((item) => item.id === id ? { ...item, ...changes } : item))}
            onDelete={(id) => setItems((previous) => previous.filter((item) => item.id !== id))}
            onChange={(item) => setItems((previous) => previous.map((current) => current.id === item.id ? item : current))}
            onSource={(id, position) => {
              const line = editingSegments.find((segment) => segment.id === id);
              if (!line || !container.current) return;
              const readingPosition = captureSourcePosition(container.current, position);
              navigation.guard(() => {
                origin.current = readingPosition;
                setRestoredView(position.view);
                setExcerpt(line);
              });
            }}
          />
        )}
      </div>
      <DiscardChangesDialog
        description={t("detail.yourChangesToThisActionItemWill")}
        open={navigation.confirming}
        cancel={navigation.cancel}
        discard={navigation.discard}
      />
    </>
  );
}

const documentSample = `# Design review

## Decisions

Keep the **prototype** ready for *keyboard review*. ~~Export to slides~~ was deferred.

- Verify navigation [Review excerpt](#transcript-gallery-review).
- Check the [accessibility guide](https://www.w3.org/WAI/).

### Follow-up

1. Collect feedback.
2. Confirm the next walkthrough.`;

const galleryReferenceContext = {
  scope: "gallery:summary-document",
  timestamp: (href: string) => href === "#transcript-gallery-review" ? 15 : undefined,
};

function exampleReference(reference: DocumentReference) {
  return (
    <>
      {reference.label}{" "}
      <SourceCitation
        label={reference.label}
        source={{
          startSeconds: 15,
          speaker: people[0],
          text: "The walkthrough should include finding the decision and checking what was said.",
        }}
        onNavigate={() => document.getElementById("gallery-summary-citation-excerpt")?.focus()}
      />
    </>
  );
}

export function SummaryDocumentExample() {
  const { t } = useLocale();
  const [markdown, setMarkdown] = useState(documentSample);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const document = useMemo(() => prepareDocument(markdown), [markdown]);
  const close = useCallback(() => {
    setEditing(false);
    setDirty(false);
  }, []);
  const navigation = useEditorNavigation(dirty, close);

  if (!document) return null;

  return (
    <>
      {editing ? (
        <DocumentEditor
          initial={document}
          citationContext={galleryReferenceContext}
          onDirtyChange={setDirty}
          onCancel={() => navigation.guard(() => {})}
          onSave={(value) => {
            setMarkdown(value);
            close();
            return null;
          }}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex justify-end">
            <IconActionButton label={t("gallery.editSummaryExample")} onClick={() => setEditing(true)}>
              <Pencil />
            </IconActionButton>
          </div>
          <DocumentContent document={document} renderReference={exampleReference} />
          <p id="gallery-summary-citation-excerpt" tabIndex={-1} className="sr-only focus:not-sr-only">
            The walkthrough should include finding the decision and checking what was said.
          </p>
        </div>
      )}
      <DiscardChangesDialog
        description={t("detail.yourChangesToTheSummaryWillNot")}
        open={navigation.confirming}
        cancel={navigation.cancel}
        discard={navigation.discard}
      />
    </>
  );
}

export function AudioPlayerExample() {
  const [position, seek] = useState(0);
  const controller = useSimulatedPlayback(2700, position, seek);
  return (
    <CompactAudioPlayer
      duration={2700}
      position={position}
      seek={seek}
      controller={controller}
    />
  );
}

const editingSegments: TranscriptSegment[] = [
  {
    id: "gallery-transcript-review",
    speakerId: people[0].id,
    startSeconds: 0,
    endSeconds: 15,
    text: "Let's review the prototype before the customer walkthrough.",
  },
  {
    id: "gallery-transcript-feedback",
    speakerId: people[1].id,
    startSeconds: 15,
    endSeconds: 45,
    text: "I'll add the accessibility feedback to the design handoff.",
  },
];

const previewSegments: TranscriptSegment[] = [
  {
    ...editingSegments[0],
    text: "Let's review the prototype before the customer walkthrough. " +
      "Start with the recording controls and follow the meeting into the transcript. " +
      "Check that the original speaker and timestamp are visible when the reader opens a source. " +
      "The reader should be able to return to the same place in the summary after reading the complete passage. " +
      "Bring any remaining accessibility questions to the design handoff.",
  },
  editingSegments[1],
];

export function SourceCitationExample() {
  const { t } = useLocale();
  const [selected, setSelected] = useState(editingSegments[1].id);
  const [excerpt, setExcerpt] = useState<TranscriptSegment | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const origin = useRef<SourceReadingPosition | null>(null);
  const blockId = "gallery-source-summary";

  useLayoutEffect(() => {
    if (excerpt || !origin.current || !container.current) return;
    restoreSourcePosition(container.current, origin.current);
    origin.current = null;
  }, [excerpt]);

  return (
    <div ref={container} className="max-h-52 overflow-auto">
      {excerpt ? (
        <>
          <div className="sticky top-0 bg-background pb-2">
            <SourceReturnButton origin="summary" onClick={() => setExcerpt(null)} />
          </div>
          <p className="text-sm">{excerpt.text}</p>
        </>
      ) : (
        <p
          className="flex flex-wrap items-center gap-2 text-sm"
          data-summary-block={blockId}
          tabIndex={-1}
        >
          Review the prototype and accessibility feedback
          {previewSegments.map((line, index) => (
            <span key={line.id} data-summary-citation={line.id}>
              <SourceCitation
                source={{ ...line, speaker: people[index] }}
                label={index === 0 ? "Prototype review" : "Accessibility feedback"}
                active={line.id === selected}
                onNavigate={() => {
                  if (!container.current) return;
                  origin.current = captureSourcePosition(container.current, {
                    type: "summary",
                    citationId: line.id,
                    blockId,
                  });
                  setSelected(line.id);
                  setExcerpt(line);
                }}
              />
            </span>
          ))}
          <SourceCitation label={t("gallery.missingTranscriptSegment")} onNavigate={() => {}} />
        </p>
      )}
    </div>
  );
}

export function TranscriptEditingExample() {
  const { t } = useLocale();
  const [narrow, setNarrow] = useState(false);
  const [segments, setSegments] = useState(editingSegments);
  const [draft, setDraft] = useState<TranscriptDraft | null>(null);
  const [filters, setFilters] = useState<TranscriptFilters>({ query: "", speaker: "" });
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [position, seek] = useState(0);
  const [notice, setNotice] = useState("");

  return (
    <div className={narrow ? "max-w-sm space-y-3" : "space-y-3"}>
      <Button type="button" variant="outline" size="compact" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>
        {t("gallery.narrowLayout")}
      </Button>
      <p className="text-sm text-muted-foreground">
        {t("gallery.chooseEditTranscriptChangeASegmentThen")}
      </p>
      <Transcript
        segments={segments}
        speakerName={(id) => people.find((person) => person.id === id)?.name ?? t("detail.unknownSpeaker")}
        speakerAppearance={(id) => people.find((person) => person.id === id)}
        duration={45}
        position={position}
        positioned={position > 0}
        seek={seek}
        draft={draft}
        setDraft={setDraft}
        filters={filters}
        setFilters={setFilters}
        cancel={() => {
          if (draft && Object.keys(draft).length) setConfirmDiscard(true);
          else setDraft(null);
        }}
        save={(changes, regenerate) => {
          setSegments((previous) => previous.map((line) =>
            changes[line.id] === undefined ? line : { ...line, text: changes[line.id] },
          ));
          setNotice(regenerate ? t("gallery.exampleTranscriptSavedRegenerationSimulated") : t("gallery.exampleTranscriptSaved"));
          return true;
        }}
      />
      <p role="status" className="text-sm text-muted-foreground">{notice}</p>
      <TranscriptDiscardDialog
        open={confirmDiscard}
        cancel={() => setConfirmDiscard(false)}
        discard={() => {
          setConfirmDiscard(false);
          setDraft(null);
        }}
      />
    </div>
  );
}

function SegmentExample({
  title,
  speaker,
  initial,
  timestamp,
}: {
  title: string;
  speaker: { name: string; tone?: number };
  initial: "idle" | "playing" | "positioned";
  timestamp: string;
}) {
  const [state, setState] = useState(initial);
  return (
    <div>
      <h4 className="px-3 text-xs font-medium text-muted-foreground">
        {title}
      </h4>
      <TranscriptSegmentRow
        speaker={speaker}
        timestamp={timestamp}
        state={state}
        onSeek={() =>
          setState((current) =>
            current === "playing" ? current : "positioned",
          )
        }
        onPlayback={() =>
          setState((current) =>
            current === "playing" ? "positioned" : "playing",
          )
        }
      >
        <p className="text-sm leading-[1.7]">
          We reviewed the rollout and agreed on the next steps.
        </p>
      </TranscriptSegmentRow>
    </div>
  );
}

export function TranscriptSegmentExamples() {
  const { t } = useLocale();
  return (
    <div className="space-y-4 rounded-lg border p-2 sm:p-4">
      <SegmentExample
        title={t("gallery.defaultSegment")}
        speaker={people[0]}
        initial="idle"
        timestamp="0:00"
      />
      <SegmentExample
        title={t("gallery.playingSegment")}
        speaker={people[1]}
        initial="playing"
        timestamp="0:30"
      />
      <SegmentExample
        title={t("gallery.pausedSegment")}
        speaker={people[2]}
        initial="positioned"
        timestamp="1:00"
      />
      <SegmentExample
        title={t("detail.unknownSpeaker")}
        speaker={{ name: "Speaker 1" }}
        initial="idle"
        timestamp="1:30"
      />
    </div>
  );
}

export function ButtonExamples() {
  const { t } = useLocale();
  const variants: {
    label: string;
    variant: ComponentProps<typeof Button>["variant"];
    softTone?: "lime" | "amber";
  }[] = [
    { label: t("gallery.primary"), variant: "default" },
    { label: t("gallery.secondary"), variant: "secondary" },
    { label: t("gallery.outline"), variant: "outline" },
    { label: t("gallery.ghost"), variant: "ghost" },
    { label: t("gallery.softLime"), variant: "soft", softTone: "lime" },
    { label: t("gallery.softAmber"), variant: "soft", softTone: "amber" },
    { label: t("gallery.destructive"), variant: "destructive" },
  ];
  return (
    <div className="space-y-4 rounded-lg border p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">
        {t("gallery.hoverWithThePointerOrPressTab")}
      </p>
      <ul className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {variants.map(({ label, ...props }) => (
          <li key={label} className="flex flex-wrap items-center gap-2">
            <Button type="button" {...props}>
              {label}
            </Button>
            <Button
              type="button"
              aria-label={t("gallery.disabledButton", { label })}
              disabled
              {...props}
            >
              {t("gallery.disabled")}
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-4 border-t pt-4">
        <Button type="button" variant="outline">
          <Plus />
          {t("gallery.standard")}
        </Button>
        <Button type="button" size="compact" variant="outline">
          <Plus />
          {t("gallery.compact")}
        </Button>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <IconActionButton label={t("gallery.iconOnlyExample")}>
            <Plus />
          </IconActionButton>
          <span>{t("gallery.iconOnly")}</span>
        </div>
      </div>
    </div>
  );
}

export function DemoDocumentActions({
  onSelect,
  includeShare = false,
}: {
  onSelect: (label: string) => void;
  includeShare?: boolean;
}) {
  const { t } = useLocale();
  const documentActions = [
    { label: t("detail.edit"), icon: Pencil },
    { label: t("detail.copy"), icon: Copy },
  ];
  const actions: { label: string; icon: LucideIcon }[] = includeShare
    ? [...documentActions, { label: t("list.share"), icon: Share2 }]
    : documentActions;

  return (
    <div className="flex items-center gap-1">
      {actions.map(({ label, icon: Icon }) => (
        <IconActionButton
          key={label}
          label={label}
          onClick={() => onSelect(label)}
        >
          <Icon />
        </IconActionButton>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconActionButton label={t("list.more")}>
            <Ellipsis />
          </IconActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onSelect(t("detail.regenerateSummary"))}>
            {t("detail.regenerateSummary")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect(t("detail.exportSummary"))}>
            {t("detail.exportSummary")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function IconActionExamples() {
  const { t } = useLocale();
  const [action, setAction] = useState("");
  return (
    <div className="space-y-3 rounded-lg border p-4 sm:p-5">
      <DemoDocumentActions includeShare onSelect={setAction} />
      <p role="status" className="text-sm text-muted-foreground">
        {action ? t("gallery.actionSelected", { action }) : ""}
      </p>
    </div>
  );
}

const avatarExamples = [
  ["gallery.singleAvatar", 1],
  ["gallery.multipleAvatars", 3],
  ["gallery.overflowIndicator", 5],
  ["gallery.participantCount", 4],
] as const;

export function AvatarExamples() {
  const { t } = useLocale();
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 sm:p-5">
      {avatarExamples.map(([label, count]) => (
        <div key={label} className="space-y-2">
          <dt className="text-xs font-medium text-muted-foreground">{t(label)}</dt>
          <dd className="flex min-h-6 flex-wrap items-center gap-2 text-xs">
            <ParticipantAvatarGroup participants={people.slice(0, count)} />
            {label === "gallery.participantCount" && <span>{count} {t("gallery.participants")}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function BadgeExamples() {
  return (
    <div className="flex flex-wrap gap-3 rounded-lg border p-4 sm:p-5">
      <StatusBadge status="Needs Clarification" />
      <StatusBadge status="Processing" />
      <StatusBadge status="Failed" />
    </div>
  );
}

export function TabExample() {
  const { t } = useLocale();
  const views = [
    {
      id: "summary",
      label: t("meeting.summary"),
      text: t("gallery.reviewDecisionsAndOpenQuestions"),
    },
    {
      id: "insights",
      label: t("meeting.insights"),
      text: t("gallery.reviewMeetingHealthAndAnalysis"),
    },
    {
      id: "actions",
      label: t("meeting.actionItems"),
      text: t("gallery.reviewOwnersAndFollowUps"),
    },
    {
      id: "transcript",
      label: t("meeting.transcript"),
      text: t("gallery.findTheSourceBehindADecision"),
    },
  ];
  const [tab, setTab] = useState("summary");
  return (
    <div className="min-w-0 rounded-lg border p-4 sm:p-5">
      <RadixTabs
        value={tab}
        change={setTab}
        label={t("gallery.meetingDetailTabExample")}
        views={views}
        render={(id) => (
          <p className="text-sm text-muted-foreground">
            {views.find((view) => view.id === id)?.text}
          </p>
        )}
      />
      <p className="mt-4 text-xs text-muted-foreground">
        {t("gallery.useTheArrowKeysToFocusA")}
      </p>
    </div>
  );
}

const exampleHealth: MeetingHealth = {
  scores: [4, 4.5, 3.5],
  assessment: "The team agreed on the pilot scope and will confirm its release criteria at the next review.",
};
const exampleMetricAnalysis: MetricAnalysis = [
  "The review produced a clear scope and assigned follow-up owners.",
  "Participants agreed on the pilot audience and review sequence.",
  "The release criteria need confirmation at the next review.",
];

function runGalleryReport(
  report: ConsultantReport,
  setReports: (update: (reports: ConsultantReport[]) => ConsultantReport[]) => void,
  onComplete?: (outcome: ConsultantReportOutcome) => void,
  fail = false,
) {
  const consultant = consultants.find((item) => item.id === report.consultantId);
  if (!consultant) return false;
  const id = crypto.randomUUID();
  const pending = startConsultantReportAttempt(report, id);
  runConsultantReportAttempt(id, () => setReports((previous) =>
    previous.some((item) => item.id === report.id)
      ? previous.map((item) => item.id === report.id ? pending : item)
      : [pending, ...previous],
  ), () => fail ? { status: "failed", generationError: "generation" } : buildDemoConsultantReport({
    meetingTitle: "Pilot planning", consultantId: consultant.id, consultantRole: consultant.role, assessment: exampleHealth.assessment,
  }), (outcome) => {
    setReports((previous) => previous.map((item) => item.id === report.id ? settleConsultantReport(item, id, outcome) : item));
    onComplete?.(outcome);
  });
  return true;
}

export function InsightsExample() {
  const [reports, setReports] = useState<ConsultantReport[]>([]);
  return (
    <Insights
      meetingId="gallery-insights"
      health={exampleHealth}
      healthStatus="ready"
      metricAnalysis={exampleMetricAnalysis}
      reports={reports}
      onGenerateReport={(meetingId, consultantId) => runGalleryReport({
        id: crypto.randomUUID(), meetingId, consultantId, content: "", createdAt: new Date().toISOString(),
      }, setReports)}
      onRetryReport={(id) => {
        const report = reports.find((item) => item.id === id);
        if (report) runGalleryReport(report, setReports);
      }}
      onRenameReport={(id, customTitle) => setReports(previous => previous.map(report =>
        report.id === id ? { ...report, customTitle } : report,
      ))}
      onDeleteReport={(id) => setReports(previous => previous.filter(report => report.id !== id))}
      onAction={() => {}}
      onSource={() => {}}
    />
  );
}

const galleryReports: ConsultantReport[] = [
  {
    id: "gallery-report-1", meetingId: "gallery-report-list", consultantId: "lisa", createdAt: "2026-12-08T06:15:00Z",
    title: "Pilot release risks, dependency ownership, and criteria for reviewing feedback with the design and delivery teams",
    content: "## Recommendations\nConfirm ownership before inviting the pilot cohort.",
  },
  {
    id: "gallery-report-2", meetingId: "gallery-report-list", consultantId: "wayne", createdAt: "2025-12-08T05:00:00Z",
    content: "## Key Findings\nThe review resolved the navigation proposal and assigned follow-up.",
  },
];

export function ConsultantReportDetailExample() {
  const { t } = useLocale();
  const [narrow, setNarrow] = useState(false);
  const [open, setOpen] = useState(true);
  const [customTitle, setCustomTitle] = useState("");
  const [feedback, setFeedback] = useState("");
  const [excerpt, setExcerpt] = useState<TranscriptSegment | null>(null);
  const [sourceId, setSourceId] = useState<string>();
  const container = useRef<HTMLDivElement>(null);
  const citationReturn = useRef<SourceReadingPosition | null>(null);
  const example = galleryReports[0];
  useLayoutEffect(() => {
    if (!excerpt && citationReturn.current && container.current) {
      restoreSourcePosition(container.current, citationReturn.current);
      citationReturn.current = null;
    }
  }, [excerpt]);
  const document = "# " + example.title + "\n\n## Findings\nThe team agreed to **verify the rollout criteria** with the *pilot cohort*.\n\n" +
    "Check with the team. [Read the rollout discussion](#transcript-" + editingSegments[1].id + ")\n\n" +
    "The original note still shows 0:42 as plain text. [0:55](#transcript-gallery-retired)\n\n" +
    "| Decision | Owner | Evidence | Follow-up |\n| --- | --- | --- | --- |\n| Pilot scope | Design | Research feedback | Confirm cohort |\n\n" +
    ["Priorities", "Trade-offs", "Dependencies", "Follow-up"].map(topic =>
      "## " + topic + "\nReview the findings with the people responsible for the pilot.\n\n" +
      "1. Confirm the decision.\n   - Record the evidence.\n2. Assign a follow-up owner.").join("\n\n");
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={narrow} onChange={event => setNarrow(event.target.checked)} />
        {t("gallery.narrowPreview")}
      </label>
      <div ref={container} className={narrow ? "max-w-[320px]" : "w-full"}>
        {excerpt ? (
          <div className="space-y-4">
            <SourceReturnButton origin="consultant-report" onClick={() => setExcerpt(null)} />
            <TranscriptSegmentRow
              speaker={people.find(person => person.id === excerpt.speakerId) ?? people[0]}
              timestamp={formatPlayback(excerpt.startSeconds)}
              state="positioned"
              onSeek={() => {}}
              onPlayback={() => {}}
            >{excerpt.text}</TranscriptSegmentRow>
          </div>
        ) : open ? <ConsultantReportDetail
          report={{ ...example, customTitle, content: document }}
          onBack={() => setOpen(false)}
          onRename={setCustomTitle}
          onDelete={() => setOpen(false)}
          resolveSource={id => {
            const line = editingSegments.find(item => item.id === id);
            return line && { ...line, speaker: people.find(person => person.id === line.speakerId) ?? people[0] };
          }}
          activeSourceId={sourceId}
          onSource={(id, origin) => {
            const line = editingSegments.find(item => item.id === id);
            if (!line || !container.current) return;
            citationReturn.current = captureSourcePosition(container.current, origin);
            setSourceId(id);
            setExcerpt(line);
          }}
          onAction={() => {}}
          notify={setFeedback}
        /> : <Button size="compact" variant="outline" onClick={() => setOpen(true)}>{t("gallery.openSampleReport")}</Button>}
      </div>
      <p role="status" className="text-sm text-muted-foreground">{feedback}</p>
    </div>
  );
}

export function ConsultantReportsExample() {
  const [reports, setReports] = useState(galleryReports);
  const [openReport, setOpenReport] = useState<string>();
  return (
    <ConsultantReports
      reports={meetingReports({ reports })}
      openReport={openReport}
      onOpenReport={setOpenReport}
      onNewReport={() => {
        const report = { ...galleryReports[0], id: crypto.randomUUID(), title: "Pilot follow-up", createdAt: new Date().toISOString() };
        setReports(previous => [report, ...previous]);
      }}
      onRename={(id, customTitle) => setReports(previous => previous.map(report =>
        report.id === id ? { ...report, customTitle } : report,
      ))}
      onDelete={(id) => setReports(previous => previous.filter(report => report.id !== id))}
      renderReport={(report) => <MeetingDocument content={report.content} />}
    />
  );
}

const generationPreviews: ConsultantReport[] = [
  { ...galleryReports[0], id: "gallery-generation-pending", content: "", title: undefined, status: "generating" },
  { ...galleryReports[1], id: "gallery-generation-failed", content: "", status: "failed", generationError: "generation" },
  { ...galleryReports[0], id: "gallery-generation-ready" },
];

export function ConsultantReportGenerationExample() {
  const { t } = useLocale();
  const [reports, setReports] = useState(generationPreviews);
  const [openReport, setOpenReport] = useState<string>();
  const [fail, setFail] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sampleCount, setSampleCount] = useState(3);
  function selectSampleCount(count: number) {
    setSampleCount(count);
    setOpenReport(undefined);
    setFeedback("");
    setReports(Array.from({ length: count }, (_, index) => ({
      ...generationPreviews[index % generationPreviews.length],
      id: "gallery-report-sample-" + index,
      createdAt: new Date(Date.UTC(2026, 11, 8, 12, -index)).toISOString(),
    })));
  }
  function run(report: ConsultantReport) {
    runGalleryReport(report, setReports, (outcome) => setFeedback(
      outcome.status === "ready" ? t("detail.consultantReportIsReady") : t("detail.couldnTGenerateConsultantReport"),
    ), fail);
  }
  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        {t("gallery.sampleReportCount")}
        <select className="h-8 rounded-md border bg-background px-2" value={sampleCount}
          onChange={(event) => selectSampleCount(Number(event.target.value))}>
          {[0, 1, 2, 3, 4, 10, 20].map(count => <option key={count} value={count}>{count}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={fail} onChange={(event) => setFail(event.target.checked)} />
        {t("gallery.simulateFailureInThisPreview")}
      </label>
      <ConsultantReports
        reports={meetingReports({ reports })}
        openReport={openReport}
        onOpenReport={setOpenReport}
        onNewReport={() => run({
          id: crypto.randomUUID(), meetingId: "gallery-report-list", consultantId: "yan",
          content: "", createdAt: new Date().toISOString(),
        })}
        onRetry={(id) => {
          const report = reports.find((item) => item.id === id);
          if (report) run(report);
        }}
        onRename={(id, customTitle) => setReports(previous => previous.map(report =>
          report.id === id ? { ...report, customTitle } : report,
        ))}
        onDelete={(id) => setReports(previous => previous.filter(report => report.id !== id))}
        renderReport={(report) => <MeetingDocument content={report.content} />}
      />
      <p role="status" className="text-sm text-muted-foreground">{feedback}</p>
    </div>
  );
}

export function ConsultantSelectorExample() {
  const { t } = useLocale();
  const [selected, setSelected] = useState("lisa");
  const [preview, setPreview] = useState<{ narrow: boolean; trigger: HTMLButtonElement }>();
  const [confirmed, setConfirmed] = useState<string>();
  return (
    <div className="space-y-4">
      <ConsultantOptionGroup
        aria-label={t("gallery.consultantCardStates")}
        value={selected}
        onValueChange={setSelected}
        className="grid gap-2 sm:grid-cols-2"
      >
        {consultants.slice(0, 2).map((consultant) => (
          <ConsultantOptionCard key={consultant.id} consultant={consultant} />
        ))}
      </ConsultantOptionGroup>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="compact" variant="outline"
          onClick={(event) => setPreview({ narrow: false, trigger: event.currentTarget })}>
          {t("gallery.openSelector")}
        </Button>
        <Button size="compact" variant="outline"
          onClick={(event) => setPreview({ narrow: true, trigger: event.currentTarget })}>
          {t("gallery.openNarrowPreview")}
        </Button>
        {confirmed && <p role="status" className="text-xs text-muted-foreground">{confirmed} {t("gallery.selectedForThePreview")}</p>}
      </div>
      {preview && (
        <ConsultantSelector
          narrow={preview.narrow}
          onClose={() => setPreview(undefined)}
          onRestoreFocus={() => preview.trigger.focus({ preventScroll: true })}
          onGenerate={(id) => {
            const consultant = consultants.find((item) => item.id === id);
            if (!consultant) return false;
            setConfirmed(consultant.name);
            return true;
          }}
        />
      )}
    </div>
  );
}

export function NarrowMeetingHealthExample() {
  return (
    <div className="max-w-sm">
      <MeetingHealthOverview health={exampleHealth} metricAnalysis={exampleMetricAnalysis} />
    </div>
  );
}

const healthPreviewLabels = {
  "ready": "gallery.healthStatusReady",
  "pending": "gallery.healthStatusPending",
  "generating": "gallery.healthStatusGenerating",
  "unavailable": "gallery.healthStatusUnavailable",
  "failed": "gallery.healthStatusFailed"
} as const;
const healthPreviews = ["ready", "pending", "generating", "unavailable", "failed"] as const;

export function MeetingHealthStatesExample() {
  const { t } = useLocale();
  const [status, setStatus] = useState<MeetingHealthStatus>("pending");
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setStatus("ready");
      setRunning(false);
    }, 900);
    return () => clearTimeout(timer);
  }, [running]);

  return (
    <div className="space-y-4">
      <div role="group" aria-label={t("gallery.meetingHealthStatePreviews")} className="flex flex-wrap gap-2">
        {healthPreviews.map((preview) => (
          <Button key={preview} type="button" size="compact" variant={status === preview ? "secondary" : "outline"}
            aria-pressed={status === preview} className="capitalize"
            onClick={() => {
              setRunning(false);
              setStatus(preview);
            }}
          >
            {t(healthPreviewLabels[preview])}
          </Button>
        ))}
      </div>
      <MeetingHealthState status={status} health={exampleHealth}
        onGenerate={() => {
          setStatus("generating");
          setRunning(true);
        }}
      />
    </div>
  );
}

export function ConsultantAvatarExample() {
  const { t } = useLocale();
  return (
    <div className="space-y-5">
      <ul className="flex flex-wrap gap-4">
        {consultants.map((consultant) => (
          <li key={consultant.id} className="flex items-center gap-2 text-sm">
            <ConsultantAvatar consultantId={consultant.id} />
            {consultant.name}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end gap-4" aria-label={t("gallery.consultantAvatarSizes")}>
        {([20, 24, 32, 40, 48] as const).map((size) => (
          <div key={size} className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
            <ConsultantAvatar consultantId="lisa" size={size} />
            {size}px
          </div>
        ))}
      </div>
    </div>
  );
}
