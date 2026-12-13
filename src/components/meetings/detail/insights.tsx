"use client";
import { useLocale } from "@/providers/locale";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import type { MeetingHealthStatus } from "@/lib/meeting-health";
import { ConsultantReports } from "./consultant-reports";
import { ConsultantSelector } from "./consultant-selector";
import { consultantReportStatus } from "@/lib/consultant-reports";
import { ConsultantReportDetail } from "./consultant-report-detail";
import type { ReportDocumentAction } from "./consultant-report-row";
import type { ReportSourceOrigin } from "./citation-return";
import type { CitationSource } from "./source-citation";
import type { ConsultantReport, MeetingHealth } from "@/types/meeting-detail";
import { MeetingHealthInfoPopover, MeetingHealthState, type MetricAnalysis } from "./meeting-health";

export { healthMetrics } from "./meeting-health";

function InsightsSection({ title, description, accessory, children }: {
  title: string;
  description?: string;
  accessory?: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <h2 id={headingId} className="text-lg font-semibold">{title}</h2>
            {accessory}
          </div>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function Insights({
  meetingId,
  health,
  healthStatus,
  onGenerateHealth,
  metricAnalysis,
  reports,
  onGenerateReport,
  onRetryReport,
  onRenameReport,
  onDeleteReport,
  onReportDocumentAction,
  onAction,
  onSource,
  resolveSource,
  activeSourceId,
  active = true,
  notify = () => {},
}: {
  meetingId: string;
  health?: MeetingHealth;
  healthStatus: MeetingHealthStatus;
  onGenerateHealth?: () => void;
  metricAnalysis?: MetricAnalysis;
  reports: ConsultantReport[];
  onGenerateReport: (meetingId: string, consultantId: string) => boolean;
  onRetryReport: (id: string) => void;
  onRenameReport: (id: string, title: string) => void;
  onDeleteReport: (id: string) => void;
  onReportDocumentAction?: (action: ReportDocumentAction, id: string, trigger: HTMLButtonElement | null) => void;
  onAction: (id: string) => void;
  onSource: (id: string, origin: ReportSourceOrigin) => void;
  resolveSource?: (id: string) => CitationSource | undefined;
  activeSourceId?: string;
  active?: boolean;
  notify?: (message: string) => void;
}) {
  const { t } = useLocale();
  const [selector, setSelector] = useState<{ meetingId: string; restoreFocus: () => void }>();
  const [reportId, setReportId] = useState<string>();
  const root = useRef<HTMLDivElement>(null);
  const enterReport = useRef(false);
  const origin = useRef<{ meetingId: string; ids: string[]; scrollTop: number }>(null);
  const report = reports.find(item => item.id === reportId && item.meetingId === meetingId &&
    typeof item.content === "string" && consultantReportStatus(item) === "ready");

  if (reportId && !report) setReportId(undefined);

  function openReport(id: string) {
    const scroller = root.current?.closest<HTMLElement>("[data-meeting-scroll]");
    const available = reports.filter(item => consultantReportStatus(item) === "ready");
    const index = available.findIndex(item => item.id === id);
    origin.current = {
      meetingId,
      ids: [id, available[index + 1]?.id, available[index - 1]?.id].filter((value): value is string => !!value),
      scrollTop: scroller?.scrollTop ?? 0,
    };
    enterReport.current = true;
    setReportId(id);
  }

  const showingReport = !!report;
  useLayoutEffect(() => {
    if (!active) return;
    const element = root.current;
    const scroller = element?.closest<HTMLElement>("[data-meeting-scroll]");
    if (showingReport) {
      if (!enterReport.current) return;
      enterReport.current = false;
      scroller?.scrollTo({ top: 0, behavior: "instant" });
      element?.querySelector<HTMLElement>("[data-report-detail-title]")?.focus({ preventScroll: true });
      return;
    }
    enterReport.current = false;
    const saved = origin.current;
    origin.current = null;
    if (!element || !saved || saved.meetingId !== meetingId) return;
    scroller?.scrollTo({ top: saved.scrollTop, behavior: "instant" });
    const row = saved.ids.map(id => element.querySelector<HTMLElement>(
      '[data-report-id="' + CSS.escape(id) + '"]',
    )).find(Boolean);
    const target = row?.querySelector<HTMLElement>("[data-report-trigger]") ??
      element.querySelector<HTMLElement>("[data-report-list-heading]");
    if (row && scroller) row.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    if (target) {
      target.focus({ preventScroll: true });
    }
  }, [active, meetingId, showingReport]);

  function navigateToReference(id: string, navigate: (id: string) => void) {
    origin.current = null;
    setReportId(undefined);
    navigate(id);
  }

  return (
    <div ref={root} className="min-w-0 space-y-8">
      {report ? (
        <ConsultantReportDetail key={report.id} report={report}
          onBack={() => setReportId(undefined)}
          onRename={(title) => onRenameReport(report.id, title)}
          onDelete={() => {
            onDeleteReport(report.id);
            setReportId(undefined);
          }}
          onAction={id => navigateToReference(id, onAction)}
          onSource={onSource}
          resolveSource={resolveSource}
          activeSourceId={activeSourceId}
          onDocumentAction={onReportDocumentAction && ((action, trigger) => onReportDocumentAction(action, report.id, trigger))}
          notify={notify}
        />
      ) : <>
      <InsightsSection
        title={t("meeting.health")}
        description={t("detail.understandTheEffectivenessAndOutcomesOfThis")}
        accessory={<MeetingHealthInfoPopover />}
      >
        <MeetingHealthState status={healthStatus} health={health} metricAnalysis={metricAnalysis} onGenerate={onGenerateHealth} />
      </InsightsSection>

      <Separator />

      <ConsultantReports
        reports={reports}
        onRetry={onRetryReport}
        onNewReport={(restoreFocus) => setSelector({ meetingId, restoreFocus })}
        onViewReport={openReport}
        onRename={onRenameReport}
        onDelete={onDeleteReport}
      />

      {selector && (
        <ConsultantSelector
          onClose={() => setSelector(undefined)}
          onRestoreFocus={selector.restoreFocus}
          onGenerate={(consultantId) => onGenerateReport(selector.meetingId, consultantId)}
        />
      )}
      </>}
    </div>
  );
}
