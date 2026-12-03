"use client";
import { useState } from "react";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPlayback } from "@/lib/meeting-detail";
import type {
  ClarificationItem,
  TranscriptSegment,
} from "@/types/meeting-detail";

function Evidence({ text, term }: { text: string; term: string }) {
  const start = text.toLowerCase().indexOf(term.toLowerCase());
  if (start < 0) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark className="bg-primary/25 text-foreground">
        {text.slice(start, start + term.length)}
      </mark>
      {text.slice(start + term.length)}
    </>
  );
}

export function Clarification({
  item,
  transcript,
  speakerName,
  onSource,
  onAnswer,
}: {
  item: ClarificationItem;
  transcript: TranscriptSegment[];
  speakerName: (id: string) => string;
  onSource: (id: string) => void;
  onAnswer: (item: ClarificationItem) => void;
}) {
  const [answer, setAnswer] = useState("");
  const source = transcript.find((line) =>
    item.sourceSegmentIds.includes(line.id),
  );
  const speaker = item.type === "speaker";
  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <h3 className="text-sm font-semibold">
        {speaker
          ? "Identify the speaker"
          : "Clarify “" + item.originalValue + "”"}
      </h3>
      {source && (
        <blockquote className="space-y-2 border-l-2 border-primary pl-3 text-xs leading-5 text-muted-foreground">
          <p className="font-medium text-foreground">
            {speakerName(source.speakerId)}
          </p>
          <p>
            {speaker ? (
              source.text
            ) : (
              <Evidence text={source.text} term={item.originalValue} />
            )}
          </p>
          <Button variant="ghost" size="xs" onClick={() => onSource(source.id)}>
            <Link2 />
            View source · {formatPlayback(source.startSeconds)}
          </Button>
        </blockquote>
      )}
      {!speaker && (
        <div className="flex flex-wrap gap-1.5">
          {item.suggestedValues?.map((option) => (
            <Button
              key={option}
              size="xs"
              variant={answer === option ? "secondary" : "outline"}
              aria-pressed={answer === option}
              onClick={() => setAnswer(option)}
            >
              {option}
            </Button>
          ))}
        </div>
      )}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (answer.trim())
            onAnswer({ ...item, status: "confirmed", answer: answer.trim() });
        }}
      >
        <Input
          aria-label={speaker ? "Speaker name" : "Replacement term"}
          placeholder={
            speaker ? "Enter speaker name" : "Enter replacement term"
          }
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onAnswer({ ...item, status: "skipped" })}
          >
            Skip
          </Button>
          <Button type="submit" size="sm" disabled={!answer.trim()}>
            Confirm
          </Button>
        </div>
      </form>
    </section>
  );
}
