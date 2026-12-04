"use client";

import {
  Copy,
  Ellipsis,
  Pencil,
  Plus,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { ParticipantAvatarGroup } from "@/components/meetings/participant-avatars";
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
import type { ActionItem, TranscriptSegment } from "@/types/meeting-detail";
import {
  BackToSummaryButton,
  captureCitationPosition,
  restoreCitationPosition,
  type CitationReadingPosition,
} from "@/components/meetings/detail/citation-return";
import { SourceCitation } from "@/components/meetings/detail/source-citation";
import { TranscriptSegmentRow } from "@/components/meetings/detail/transcript-segment";
import { people } from "@/data/demo";

export function ActionItemsExample() {
  const today = useLocalActionDate();
  return today ? <ActionItemsDemo today={today} /> : null;
}

function ActionItemsDemo({ today }: { today: string }) {
  const [editor, setEditor] = useState<ActionItemDraft | null>(null);
  const [showSource, setShowSource] = useState(false);
  const closeEditor = useCallback(() => setEditor(null), []);
  const navigation = useEditorNavigation(actionItemDraftIsDirty(editor), closeEditor);

  const [items, setItems] = useState<ActionItem[]>(() => {
    const yesterday = new Date(`${today}T12:00:00`);
    yesterday.setDate(yesterday.getDate() - 1);
    const sample = [
      { title: "Share the prototype before the walkthrough", assigneeId: people[0].id, dueDate: today, completed: false, sourceSegmentIds: ["gallery-source"] },
      { title: "Review keyboard navigation", assigneeId: people[1].id, dueDate: dateKey(yesterday), completed: false, sourceSegmentIds: [] },
      { title: "Collect feedback after the walkthrough", assigneeId: null, dueDate: "", completed: false, sourceSegmentIds: [] },
      { title: "Confirm next year's review schedule", assigneeId: people[0].id, dueDate: today ? `${Number(today.slice(0, 4)) + 1}-01-15` : "", completed: false, sourceSegmentIds: [] },
      { title: "Confirm the walkthrough agenda", assigneeId: people[1].id, dueDate: "2025-12-02", completed: true, sourceSegmentIds: [] },
    ];
    return sample.map((item, index) => ({ ...item, id: "gallery-task-" + index, meetingId: "gallery" }));
  });

  return (
    <>
      <ActionItems
        items={items}
        people={people}
        sourceSegmentIds={new Set(["gallery-source"])}
        meetingId="gallery"
        participantIds={people.slice(0, 2).map((person) => person.id)}
        editor={editor}
        setEditor={setEditor}
        guard={navigation.guard}
        onCreate={(item) => setItems((previous) => [item, ...previous])}
        onEdit={(id, changes) => setItems((previous) => previous.map((item) => item.id === id ? { ...item, ...changes } : item))}
        onDelete={(id) => setItems((previous) => previous.filter((item) => item.id !== id))}
        onChange={(item) => setItems((previous) => previous.map((current) => current.id === item.id ? item : current))}
        onSource={() => setShowSource((previous) => !previous)}
      />
      <DiscardChangesDialog
        description="Your changes to this action item will not be saved."
        open={navigation.confirming}
        cancel={navigation.cancel}
        discard={navigation.discard}
      />
      {showSource && <p className="mt-3 text-sm text-muted-foreground">Share the prototype with reviewers before the walkthrough.</p>}
    </>
  );
}

const documentSample = `# Design review

## Decisions

Keep the **prototype** ready for *keyboard review*. ~~Export to slides~~ was deferred.

- Verify navigation. [Review excerpt](#transcript-gallery-review)
- Check the [accessibility guide](https://www.w3.org/WAI/).

### Follow-up

1. Collect feedback.
2. Confirm the next walkthrough.`;

function exampleReference(reference: DocumentReference) {
  return <>{reference.label} <span className="rounded-sm bg-muted px-1.5 text-xs tabular-nums">0:15</span></>;
}

export function SummaryDocumentExample() {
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
          renderReference={exampleReference}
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
            <IconActionButton label="Edit summary example" onClick={() => setEditing(true)}>
              <Pencil />
            </IconActionButton>
          </div>
          <DocumentContent document={document} renderReference={exampleReference} />
        </div>
      )}
      <DiscardChangesDialog
        description="Your changes to the summary will not be saved."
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

export function SourceCitationExample() {
  const [selected, setSelected] = useState(editingSegments[1].id);
  const [excerpt, setExcerpt] = useState<TranscriptSegment | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const origin = useRef<CitationReadingPosition | null>(null);
  const blockId = "gallery-source-summary";

  useLayoutEffect(() => {
    if (excerpt || !origin.current || !container.current) return;
    restoreCitationPosition(container.current, origin.current);
    origin.current = null;
  }, [excerpt]);

  return (
    <div ref={container} className="max-h-52 overflow-auto">
      {excerpt ? (
        <>
          <div className="sticky top-0 bg-background pb-2">
            <BackToSummaryButton onClick={() => setExcerpt(null)} />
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
          {editingSegments.map((line, index) => (
            <span key={line.id} data-summary-citation={line.id}>
              <SourceCitation
                source={{ ...line, speaker: people[index] }}
                label={index === 0 ? "Prototype review" : "Accessibility feedback"}
                active={line.id === selected}
                onNavigate={() => {
                  if (!container.current) return;
                  origin.current = captureCitationPosition(container.current, {
                    citationId: line.id,
                    blockId,
                  });
                  setSelected(line.id);
                  setExcerpt(line);
                }}
              />
            </span>
          ))}
          <SourceCitation label="Missing transcript segment" onNavigate={() => {}} />
        </p>
      )}
    </div>
  );
}

export function TranscriptEditingExample() {
  const [segments, setSegments] = useState(editingSegments);
  const [draft, setDraft] = useState<TranscriptDraft | null>(null);
  const [filters, setFilters] = useState<TranscriptFilters>({ query: "", speaker: "" });
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [position, seek] = useState(0);
  const [notice, setNotice] = useState("");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Choose Edit transcript, change a segment, then try Cancel or Save changes.
        This example stores its edits locally in the gallery.
      </p>
      <Transcript
        segments={segments}
        speakerName={(id) => people.find((person) => person.id === id)?.name ?? "Unknown speaker"}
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
          setNotice(regenerate ? "Example transcript saved. Regeneration simulated." : "Example transcript saved.");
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
  return (
    <div className="space-y-4 rounded-lg border p-2 sm:p-4">
      <SegmentExample
        title="Default segment"
        speaker={people[0]}
        initial="idle"
        timestamp="0:00"
      />
      <SegmentExample
        title="Playing segment"
        speaker={people[1]}
        initial="playing"
        timestamp="0:30"
      />
      <SegmentExample
        title="Paused segment"
        speaker={people[2]}
        initial="positioned"
        timestamp="1:00"
      />
      <SegmentExample
        title="Unknown speaker"
        speaker={{ name: "Speaker 1" }}
        initial="idle"
        timestamp="1:30"
      />
    </div>
  );
}

const variants: {
  label: string;
  variant: ComponentProps<typeof Button>["variant"];
  softTone?: "lime" | "amber";
}[] = [
  { label: "Primary", variant: "default" },
  { label: "Secondary", variant: "secondary" },
  { label: "Outline", variant: "outline" },
  { label: "Ghost", variant: "ghost" },
  { label: "Soft Lime", variant: "soft", softTone: "lime" },
  { label: "Soft Amber", variant: "soft", softTone: "amber" },
  { label: "Destructive", variant: "destructive" },
];

export function ButtonExamples() {
  return (
    <div className="space-y-4 rounded-lg border p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">
        Hover with the pointer or press Tab to try the focus rings.
      </p>
      <ul className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {variants.map(({ label, ...props }) => (
          <li key={label} className="flex flex-wrap items-center gap-2">
            <Button type="button" {...props}>
              {label}
            </Button>
            <Button
              type="button"
              aria-label={label + " disabled"}
              disabled
              {...props}
            >
              Disabled
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-4 border-t pt-4">
        <Button type="button" variant="outline">
          <Plus />
          Standard
        </Button>
        <Button type="button" size="compact" variant="outline">
          <Plus />
          Compact
        </Button>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <IconActionButton label="Icon-only example">
            <Plus />
          </IconActionButton>
          <span>Icon-only</span>
        </div>
      </div>
    </div>
  );
}

const documentActions = [
  { label: "Edit", icon: Pencil },
  { label: "Copy", icon: Copy },
];

export function DemoDocumentActions({
  onSelect,
  includeShare = false,
}: {
  onSelect: (label: string) => void;
  includeShare?: boolean;
}) {
  const actions: { label: string; icon: LucideIcon }[] = includeShare
    ? [...documentActions, { label: "Share", icon: Share2 }]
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
          <IconActionButton label="More actions">
            <Ellipsis />
          </IconActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onSelect("Regenerate summary")}>
            Regenerate summary
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect("Export summary")}>
            Export summary
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function IconActionExamples() {
  const [action, setAction] = useState("");
  return (
    <div className="space-y-3 rounded-lg border p-4 sm:p-5">
      <DemoDocumentActions includeShare onSelect={setAction} />
      <p role="status" className="text-sm text-muted-foreground">
        {action ? action + " selected in the preview." : ""}
      </p>
    </div>
  );
}

const avatarExamples = [
  ["Single avatar", 1],
  ["Multiple avatars", 3],
  ["Overflow indicator", 5],
  ["Participant count", 4],
] as const;

export function AvatarExamples() {
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 sm:p-5">
      {avatarExamples.map(([label, count]) => (
        <div key={label} className="space-y-2">
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="flex min-h-6 flex-wrap items-center gap-2 text-xs">
            <ParticipantAvatarGroup participants={people.slice(0, count)} />
            {label === "Participant count" && <span>{count} participants</span>}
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

const views = [
  {
    id: "summary",
    label: "Summary",
    text: "Review decisions and open questions.",
  },
  {
    id: "insights",
    label: "Insights",
    text: "Review meeting health and analysis.",
  },
  {
    id: "actions",
    label: "Action Items",
    text: "Review owners and follow-ups.",
  },
  {
    id: "transcript",
    label: "Transcript",
    text: "Find the source behind a decision.",
  },
];

export function TabExample() {
  const [tab, setTab] = useState("summary");
  return (
    <div className="min-w-0 rounded-lg border p-4 sm:p-5">
      <RadixTabs
        value={tab}
        change={setTab}
        label="Meeting detail tab example"
        views={views}
        render={(id) => (
          <p className="text-sm text-muted-foreground">
            {views.find((view) => view.id === id)?.text}
          </p>
        )}
      />
    </div>
  );
}
