"use client";

import { useLocale } from "@/providers/locale";

import { useState } from "react";
import { ClarificationFlow } from "@/components/meetings/detail/clarification";
import type { ClarificationItem } from "@/types/meeting-detail";

const sampleSource = {
  text: "Let the first cohort try the pilot on Tuesday. They should use the design build. The rest of the team can keep testing on the existing workspace until the release checklist is ready.",
  startSeconds: 72,
  speaker: { name: "Jordan" },
};
const example: ClarificationItem[] = [
  { id: "speaker", type: "speaker", originalValue: "Pilot speaker", sourceSegmentIds: ["pilot"], status: "pending" },
  { id: "entity", type: "term", originalValue: "design build", sourceSegmentIds: ["pilot"], suggestedValues: ["Pilot environment", "Production workspace"], status: "pending" },
  { id: "decision", type: "decision", originalValue: "Which cohort should try the pilot first?", sourceSegmentIds: ["pilot"], suggestedValues: ["Research cohort", "All customers"], status: "pending" },
];
const sampleAnswers = ["Jordan", "Pilot environment", "Research cohort"];

export function ClarificationExample() {
  const { t } = useLocale();
  const [items, setItems] = useState(example);
  const [activeId, setActiveId] = useState<string | null | undefined>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  return (
    <div className="max-w-sm space-y-4">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        {t("gallery.clarificationPreview")}
        <select defaultValue="speaker" className="h-8 rounded-md border bg-background px-2" onChange={event => {
          const state = event.target.value;
          setDrafts({});
          setFeedback("");
          if (state === "review" || state === "confirmed") {
            setItems(example.map((item, index) => state === "review" && index === 1
              ? { ...item, status: "skipped" } : { ...item, status: "confirmed", answer: sampleAnswers[index] }));
            setActiveId(null);
          } else {
            setItems(example);
            setActiveId(state);
          }
        }}>
          <option value="speaker">{t("clarification.identifySpeaker")}</option>
          <option value="entity">{t("clarification.identifyTerm")}</option>
          <option value="decision">{t("clarification.identifyDecision")}</option>
          <option value="review">{t("gallery.reviewWithConfirmedAndSkippedQuestions")}</option>
          <option value="confirmed">{t("gallery.allClarificationsConfirmed")}</option>
        </select>
      </label>
      <ClarificationFlow items={items} activeId={activeId} setActiveId={setActiveId}
        drafts={drafts} setDraft={(id, value) => setDrafts(previous => ({ ...previous, [id]: value }))}
        participants={["Jordan", "Riley"]}
        resolveSource={id => id === "pilot" ? sampleSource : undefined}
        onSource={() => setFeedback(t("gallery.originalTranscript") + " " + sampleSource.text)}
        onAnswer={answer => setItems(previous => previous.map(item => item.id === answer.id ? answer : item))}
        onGenerate={() => setFeedback(t("gallery.theMeetingWorkflowCreatesADraftFor"))}
        onFinish={() => setFeedback(t("gallery.clarificationPausedTheCurrentSummaryIsUnchanged"))}
      />
      <p role="status" className="text-sm text-muted-foreground">{feedback}</p>
    </div>
  );
}
