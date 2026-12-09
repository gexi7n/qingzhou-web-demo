"use client";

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
  const [items, setItems] = useState(example);
  const [activeId, setActiveId] = useState<string | null | undefined>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  return (
    <div className="max-w-sm space-y-4">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        Clarification preview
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
          <option value="speaker">Speaker identification</option>
          <option value="entity">Entity clarification</option>
          <option value="decision">Decision clarification</option>
          <option value="review">Review with confirmed and skipped questions</option>
          <option value="confirmed">All clarifications confirmed</option>
        </select>
      </label>
      <ClarificationFlow items={items} activeId={activeId} setActiveId={setActiveId}
        drafts={drafts} setDraft={(id, value) => setDrafts(previous => ({ ...previous, [id]: value }))}
        participants={["Jordan", "Riley"]}
        resolveSource={id => id === "pilot" ? sampleSource : undefined}
        onSource={() => setFeedback("Original transcript · " + sampleSource.text)}
        onAnswer={answer => setItems(previous => previous.map(item => item.id === answer.id ? answer : item))}
        onGenerate={() => setFeedback("The meeting workflow creates a draft for review from the confirmed answers.")}
        onFinish={() => setFeedback("Clarification paused. The current summary is unchanged.")}
      />
      <p role="status" className="text-sm text-muted-foreground">{feedback}</p>
    </div>
  );
}
