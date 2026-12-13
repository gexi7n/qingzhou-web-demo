"use client";

import { useLocale } from "@/providers/locale";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, CalendarDays, Copy, Info } from "lucide-react";
import { ConsultantAvatar } from "@/components/meetings/consultant-avatar";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { internalReference, prepareReadingDocument } from "@/components/shared/document-editor/markdown";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { Button } from "@/components/ui/button";
import { consultants } from "@/data/meeting-detail";
import { consultantReportTitle } from "@/lib/consultant-reports";
import { timeLabel } from "@/lib/dates";
import { formatPlayback } from "@/lib/meeting-detail";
import type { ConsultantReport } from "@/types/meeting-detail";
import { citationActionClass, type CitationOrigin, type ReportSourceOrigin } from "./citation-return";
import { ConsultantReportMenu, type ReportDocumentAction, type ReportManagementAction } from "./consultant-report-row";
import { ReportManagementDialog } from "./consultant-reports";
import { MeetingDocument } from "./document";
import { SourceCitation, type CitationSource } from "./source-citation";

const subscribeToLocalTime = () => () => {};
const browserTimeReady = () => true;
const serverTimeReady = () => false;

export function ConsultantReportDetail({
  report, onBack, onRename, onDelete, onSource, onAction, resolveSource, activeSourceId, notify, onDocumentAction,
}: {
  report: ConsultantReport;
  onBack: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
  onSource: (segmentId: string, origin: ReportSourceOrigin) => void;
  onAction: (actionId: string) => void;
  resolveSource?: (segmentId: string) => CitationSource | undefined;
  activeSourceId?: string;
  notify: (message: string) => void;
  onDocumentAction?: (action: ReportDocumentAction, trigger: HTMLButtonElement | null) => void;
}) {
  const { t, locale } = useLocale();
  const consultant = consultants.find(item => item.id === report.consultantId);
  const title = consultantReportTitle(report, consultant?.role);
  const [management, setManagement] = useState<ReportManagementAction>();
  const menuTrigger = useRef<HTMLButtonElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const localTimeReady = useSyncExternalStore(subscribeToLocalTime, browserTimeReady, serverTimeReady);
  const date = new Date(report.createdAt);
  const hasDate = Number.isFinite(date.getTime());
  const parsed = useMemo(() => prepareReadingDocument(report.content), [report.content]);
  const first = parsed?.content?.[0];
  const duplicate = first?.type === "heading" && first.attrs?.level === 1 &&
    first.content?.length && first.content.every(node => node.type === "text" &&
      !node.marks?.some(mark => mark.type === "link")) &&
    first.content.map(node => node.text).join("").trim() === title;
  const reading = duplicate && parsed ? { ...parsed, content: parsed.content?.slice(1) } : parsed;

  function unavailableTimestamp(label: string) {
    return /\b(?:\d+:)?\d+:[0-5]\d\b/.exec(label)?.[0];
  }

  function referenceText(id: string, label: string) {
    const source = resolveSource?.(id);
    return source ? formatPlayback(source.startSeconds) : unavailableTimestamp(label) ?? t("detail.sourceUnavailable");
  }

  function renderSource(id: string, label: string, anchor: CitationOrigin) {
    const source = resolveSource?.(id);
    const timestamp = unavailableTimestamp(label);
    return (
      <>
        {label !== timestamp && <>{label}{" "}</>}
        <span data-report-citation={anchor.citationId} data-copy-text={"[" + referenceText(id, label) + "]"}>
          <SourceCitation label={label} source={source} active={activeSourceId === id}
            unavailableTimestamp={timestamp} previewOnTouch
            onNavigate={() => onSource(id, { type: "consultant-report", reportId: report.id, ...anchor })} />
        </span>
      </>
    );
  }

  async function copyReport() {
    const lines = report.content.trimStart().split(/\r?\n/);
    if (duplicate && /^#\s/.test(lines[0])) lines.shift();
    else if (duplicate && /^\s*=+\s*$/.test(lines[1] ?? "")) lines.splice(0, 2);
    const plain = title + "\n\n" + lines.join("\n").trimStart()
      .replace(/\[([^\]]+)\]\(#(transcript|action)-([^\s)]+)\)/g, (_ref, label, type, id) =>
        type === "transcript" ? "[" + referenceText(id, label) + "]" : label);
    try {
      if (reading && body.current && typeof ClipboardItem === "function" && navigator.clipboard?.write) {
        const rich = body.current.cloneNode(true) as HTMLElement;
        rich.querySelectorAll("[data-copy-text]").forEach(element =>
          element.replaceWith(document.createTextNode(element.getAttribute("data-copy-text") ?? "")));
        rich.querySelectorAll("[data-summary-block]").forEach(block => block.removeAttribute("data-summary-block"));
        const heading = document.createElement("h1");
        heading.textContent = title;
        rich.prepend(heading);
        try {
          await navigator.clipboard.write([new ClipboardItem({
            "text/plain": new Blob([plain], { type: "text/plain" }),
            "text/html": new Blob([rich.innerHTML], { type: "text/html" }),
          })]);
        } catch {
          await navigator.clipboard.writeText(plain);
        }
      } else await navigator.clipboard.writeText(plain);
      notify(t("detail.consultantReportCopied"));
    } catch {
      notify(t("detail.couldNotCopyTheConsultantReportTry"));
    }
  }

  return (
    <article aria-label={t("detail.consultantReportDetail")} data-report-document={report.id} className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
      <div data-report-toolbar className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-background py-1">
        <Button size="compact" variant="secondary" className={citationActionClass} onClick={onBack}>
          <ArrowLeft aria-hidden /> {t("detail.backToInsights")}
        </Button>
        <div className="flex items-center gap-1">
          <IconActionButton label={t("detail.copyReport")} onClick={copyReport}><Copy aria-hidden /></IconActionButton>
          <ConsultantReportMenu title={title} canRename onDocumentAction={onDocumentAction} onManage={(action, trigger) => {
            menuTrigger.current = trigger;
            setManagement(action);
          }} />
        </div>
      </div>
      <header className="space-y-4">
        <div className="flex items-center gap-3">
          <ConsultantAvatar consultantId={report.consultantId} size={48} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{consultant?.name ?? t("consultant.role")}</p>
            {consultant && <p className="text-xs text-muted-foreground">{consultant.role} {t("detail.aiConsultant")}</p>}
          </div>
        </div>
        <div className="space-y-2">
          <h2 data-report-detail-title tabIndex={-1} className="text-2xl font-semibold tracking-tight">{title}</h2>
          {localTimeReady && hasDate && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays aria-hidden className="size-3.5 shrink-0" />
              <time dateTime={report.createdAt}>
                {date.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })} · {timeLabel(report.createdAt, locale)}
              </time>
            </p>
          )}
        </div>
      </header>
      <div ref={body}>
        {reading ? (
          <DocumentContent document={reading} renderReference={(reference, anchor) => {
            const match = internalReference.exec(reference.href);
            if (!match) return reference.label;
            if (match[1] === "transcript") return renderSource(match[2], reference.label, anchor);
            return (
              <button type="button" className="rounded-sm text-left underline underline-offset-4"
                data-copy-text={reference.label}
                onClick={() => onAction(match[2])}>
                {reference.label}
              </button>
            );
          }} />
        ) : <MeetingDocument content={report.content} onAction={onAction} renderSource={renderSource} />}
      </div>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Info aria-hidden className="size-3.5 shrink-0" />
        {t("detail.aiGeneratedAnalysisReviewTheFindingsAnd")}
      </p>
      {management && (
        <ReportManagementDialog action={management} title={title} close={() => setManagement(undefined)}
          onRestoreFocus={() => menuTrigger.current?.focus({ preventScroll: true })}
          onConfirm={(value) => management === "rename" ? onRename(value) : onDelete()} />
      )}
    </article>
  );
}
