"use client";
import { useState } from "react";
import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPlayback } from "@/lib/meeting-detail";
import { consultantReportStatus, meetingReports } from "@/lib/consultant-reports";
import { healthMetrics } from "./insights";
import type { Meeting } from "@/types";
import type { MeetingDetailRecord } from "@/types/meeting-detail";

export function exportMarkdown(title: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/markdown;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download =
    (title.replace(/[\\/:*?"<>|]/g, "-").trim() || "meeting") + ".md";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function meetingContent(
  detail: MeetingDetailRecord,
  speakerName: (id: string) => string,
  personName: (id: string) => string,
) {
  // Keep citation labels readable outside the meeting that owns their targets.
  const readableReferences = (markdown: string) =>
    markdown.replace(/\[((?:\\.|[^\]\\\n])+)\]\(#(?:transcript|action)-[^\s)]+\)/g, "$1");
  const reports = meetingReports(detail).filter((report) => consultantReportStatus(report) === "ready");
  return [
    { label: "Summary", content: readableReferences(detail.summaryDocument) },
    {
      label: "Transcript",
      content: detail.transcript
        .map(
          (line) =>
            "[" +
            formatPlayback(line.startSeconds) +
            "] " +
            speakerName(line.speakerId) +
            ": " +
            line.text,
        )
        .join("\n\n"),
    },
    {
      label: "Action Items",
      content: detail.actions
        .map(
          (item) =>
            "- [" +
            (item.completed ? "x" : " ") +
            "] " +
            item.title +
            (item.assigneeId ? " — " + personName(item.assigneeId) : "") +
            (item.dueDate ? " · Due " + item.dueDate : ""),
        )
        .join("\n"),
    },
    {
      label: "Meeting Health",
      content: detail.health
        ? healthMetrics
            .map(
              (metric, i) =>
                metric.id + ": " + detail.health?.scores[i] + " / 5",
            )
            .join("\n") +
          "\n\n" +
          detail.health.assessment
        : "",
    },
    {
      label: reports.length > 1 ? "Consultant Reports" : "Consultant Report",
      content: reports.map((report) => "Mock report\n\n" + readableReferences(report.content)).join("\n\n---\n\n"),
    },
  ].filter((item) => item.content.trim());
}

export function ShareMeeting({
  meeting,
  parts,
  close,
  notify,
}: {
  meeting: Meeting;
  parts: { label: string; content: string }[];
  close: () => void;
  notify: (message: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>(
    parts.some((part) => part.label === "Summary") ? ["Summary"] : [],
  );
  const text =
    "# " +
    meeting.title +
    "\n\n" +
    parts
      .filter((part) => selected.includes(part.label))
      .map((part) => "## " + part.label + "\n\n" + part.content)
      .join("\n\n");
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Share meeting</DialogTitle>
          <DialogDescription>
            Choose meeting content to copy or download.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2">
          <legend className="sr-only">Content to share</legend>
          {parts.map((part) => (
            <label
              key={part.label}
              className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm hover:bg-accent"
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={selected.includes(part.label)}
                onChange={(event) =>
                  setSelected((previous) =>
                    event.target.checked
                      ? [...previous, part.label]
                      : previous.filter((label) => label !== part.label),
                  )
                }
              />
              {part.label}
            </label>
          ))}
        </fieldset>
        {selected.length > 0 && (
          <details className="rounded-md border p-3 text-sm">
            <summary className="cursor-pointer">
              Preview selected content
            </summary>
            <textarea
              className="mt-2 w-full rounded-md border p-2 text-xs"
              aria-label="Share preview"
              rows={6}
              readOnly
              value={text}
            />
          </details>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            disabled={!selected.length}
            onClick={() => exportMarkdown(meeting.title, text)}
          >
            <Download />
            Download Markdown
          </Button>
          <Button
            disabled={!selected.length}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                notify("Selected content copied.");
              } catch {
                notify(
                  "Clipboard unavailable. Open the preview to copy manually.",
                );
              }
            }}
          >
            <Copy />
            Copy selected content
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
