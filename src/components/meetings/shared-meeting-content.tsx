"use client";

import { shareSectionLabel } from "./detail/share-selectors";
import { useLocale } from "@/providers/locale";

import { useId, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConsultantAvatar } from "./consultant-avatar";
import { ActionItemRow } from "./detail/action-item-row";
import { citationActionClass, SourceReturnButton } from "./detail/citation-return";
import { ConsultantReportRow } from "./detail/consultant-report-row";
import { MeetingDocument } from "./detail/document";
import { MeetingHealthOverview } from "./detail/meeting-health";
import { SourceCitation } from "./detail/source-citation";
import { RadixTabs } from "./detail/tabs";
import { TranscriptSegmentRow } from "./detail/transcript-segment";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { internalReference, prepareReadingDocument } from "@/components/shared/document-editor/markdown";
import { formatPlayback } from "@/lib/meeting-detail";
import { dateKey } from "@/lib/dates";
import { sharedMeetingViews, type SharedMeetingSnapshot } from "@/lib/shared-meeting";

export function SharedMeetingUnavailable() {
  const { t } = useLocale();
  return (
    <Empty>
      <EmptyMedia variant="icon"><Link2Off aria-hidden /></EmptyMedia>
      <EmptyHeader>
        <EmptyTitle role="heading" aria-level={1}>{t("share.thisMeetingIsNoLongerAvailable")}</EmptyTitle>
        <EmptyDescription>{t("share.theLinkMayHaveBeenDisabledOr")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

type ReadingView = "summary" | "insights" | "actions" | "transcript";
type ReadingOrigin = Exclude<ReadingView, "transcript">;
const subscribeToDate = () => () => {};
const getLocalDate = () => dateKey(new Date());
const getServerDate = () => "";

function SharedDocument({ markdown, renderSource }: {
  markdown: string;
  renderSource: (id: string, citationId: string) => React.ReactNode;
}) {
  const document = prepareReadingDocument(markdown);
  return document ? (
    <DocumentContent document={document} allowLinks={false} renderReference={(reference, origin) => {
      const match = internalReference.exec(reference.href);
      return match?.[1] === "transcript" ? renderSource(match[2], origin.citationId) : reference.label;
    }} />
  ) : <MeetingDocument content={markdown} allowLinks={false} renderSource={(id, _label, origin) => renderSource(id, origin.citationId)} />;
}

export function SharedMeetingContent({ meeting }: { meeting: SharedMeetingSnapshot }) {
  const { t } = useLocale();
  const prefix = useId();
  const views = sharedMeetingViews(meeting);
  const [selected, setSelected] = useState<ReadingView>();
  const view = views.some(item => item.id === selected) ? selected : views[0]?.id;
  const [reportId, setReportId] = useState<string>();
  const activeReport = meeting.reports?.find(report => report.id === reportId);
  const [visit, setVisit] = useState<{ origin: ReadingOrigin; anchor: string; target: string }>();
  const [focusId, setFocusId] = useState<string>();
  const sources = new Map(meeting.transcript?.map(segment => [segment.id, segment]));
  const today = useSyncExternalStore(subscribeToDate, getLocalDate, getServerDate);

  useLayoutEffect(() => {
    if (!focusId) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(focusId);
      if (!target) return;
      target.scrollIntoView({ block: "start", behavior: "instant" });
      const focusable = target.querySelector("button") ?? target;
      focusable.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [view, reportId, focusId]);

  if (!view) return <SharedMeetingUnavailable />;

  function renderCitation(segmentId: string, citationId: string, origin: ReadingOrigin) {
    const segment = sources.get(segmentId);
    if (!segment) return null;
    const anchor = prefix + "-citation-" + citationId;
    const target = prefix + "-segment-" + segmentId;
    return (
      <span id={anchor}>
        <SourceCitation source={segment} label={t("share.viewTranscriptSource")} previewOnTouch
          onNavigate={() => {
            setFocusId(target);
            setVisit({ origin, anchor, target });
            setSelected("transcript");
          }} />
      </span>
    );
  }

  function render(current: string) {
    switch (current) {
      case "summary":
        return meeting.summary && <SharedDocument markdown={meeting.summary} renderSource={(id, citation) => renderCitation(id, citation, "summary")} />;
      case "insights":
        if (activeReport) {
          const heading = prefix + "-report-heading";
          return (
            <article aria-label={t("detail.consultantReportDetail")} className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
              <Button size="compact" variant="secondary" className={citationActionClass} onClick={() => {
                setFocusId(prefix + "-report-" + activeReport.id);
                setReportId(undefined);
              }}><ArrowLeft aria-hidden /> {t("detail.backToInsights")}</Button>
              <header className="space-y-3">
                <div className="flex items-center gap-3">
                  <ConsultantAvatar consultantId={activeReport.consultantId} size={48} />
                  <div>
                    <p className="text-sm font-semibold">{activeReport.consultantName ?? t("consultant.role")}</p>
                    {activeReport.consultantRole && <p className="text-xs text-muted-foreground">{activeReport.consultantRole} {t("detail.aiConsultant")}</p>}
                  </div>
                </div>
                <h2 id={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight">{activeReport.title}</h2>
              </header>
              <SharedDocument markdown={activeReport.content} renderSource={(id, citation) => renderCitation(id, citation, "insights")} />
            </article>
          );
        }
        return (
          <div className="space-y-6">
            {meeting.health && <section aria-label={t("meeting.health")} className="space-y-3">
              <h2 className="text-lg font-semibold">{t("meeting.health")}</h2>
              <MeetingHealthOverview health={meeting.health} metricAnalysis={meeting.healthAnalysis} />
            </section>}
            {!!meeting.reports?.length && <section aria-label={t("consultant.reports")} className="space-y-3">
              <h2 className="text-lg font-semibold">{t("consultant.reports")}</h2>
              {meeting.reports.map(report => {
                return <div key={report.id} id={prefix + "-report-" + report.id}>
                  <ConsultantReportRow report={report} title={report.title}
                    consultantLabel={report.consultantRole ? report.consultantName + " · " + report.consultantRole : t("consultant.role")}
                    consultantName={report.consultantName ?? t("consultant.role")} status="ready" contentId={prefix + "-report-heading"}
                    onToggle={() => {
                      setFocusId(prefix + "-report-heading");
                      setReportId(report.id);
                    }} />
                </div>;
              })}
            </section>}
          </div>
        );
      case "actions":
        return <section aria-label={t("meeting.actionItems")} className="space-y-2">
          {meeting.actions?.map(item => (
            <div key={item.id}>
              <ActionItemRow item={item} assignee={item.assignee} today={today}
                citations={item.sourceSegmentIds.map(id => (
                  <span key={id}>{renderCitation(id, item.id + "-" + id, "actions")}</span>
                ))} />
              {item.description && <p className="px-11 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap [overflow-wrap:anywhere]">{item.description}</p>}
            </div>
          ))}
        </section>;
      case "transcript":
        return <section aria-label={t("meeting.transcript")} className="space-y-2 [&_article[id]]:scroll-mt-14">
          {visit && <div className="sticky top-0 z-10 bg-background py-1">
            <SourceReturnButton origin={visit.origin === "summary" ? "summary" : visit.origin === "actions" ? "action-items" : "consultant-report"}
            onClick={() => {
              setFocusId(visit.anchor);
              setSelected(visit.origin);
              setVisit(undefined);
            }} />
          </div>}
          {meeting.transcript?.map(segment => {
            const id = prefix + "-segment-" + segment.id;
            return <TranscriptSegmentRow key={id} id={id} speaker={segment.speaker} timestamp={formatPlayback(segment.startSeconds)}
              state={visit?.target === id ? "positioned" : "idle"} source={visit?.target === id}>
              <p className="text-sm leading-[1.7] whitespace-pre-wrap [overflow-wrap:anywhere]">{segment.text}</p>
            </TranscriptSegmentRow>;
          })}
        </section>;
    }
  }

  return <TooltipProvider>
    {views.length === 1 ? render(view) : <RadixTabs label={t("share.sharedMeetingContent")} views={views.map(item => ({ ...item, label: shareSectionLabel(item, t) }))}
      value={view} change={next => { setVisit(undefined); setFocusId(undefined); setSelected(next as ReadingView); }} render={render} />}
  </TooltipProvider>;
}
