import type { ConsultantReport, MeetingDetailRecord } from "../types/meeting-detail";

export function consultantReportStatus(report: ConsultantReport) {
  if (report.status === "generating" || report.status === "failed") return report.status;
  return report.content.trim() ? "ready" : "failed";
}

export function startConsultantReportAttempt(report: ConsultantReport, attemptId: string): ConsultantReport {
  return { ...report, status: "generating", attemptId, generationError: undefined };
}

export type ConsultantReportOutcome =
  | { status: "ready"; title?: string; content: string }
  | { status: "failed"; generationError: NonNullable<ConsultantReport["generationError"]> };

export function settleConsultantReport(
  report: ConsultantReport,
  attemptId: string,
  outcome: ConsultantReportOutcome,
): ConsultantReport {
  if (report.status !== "generating" || report.attemptId !== attemptId) return report;
  return { ...report, generationError: undefined, ...outcome };
}

export function replaceConsultantReport(
  detail: MeetingDetailRecord,
  id: string,
  replace: (report: ConsultantReport) => ConsultantReport,
): MeetingDetailRecord {
  const reports = meetingReports(detail);
  const current = reports.find((report) => report.id === id);
  if (!current) return detail;
  const next = replace(current);
  if (next === current) return detail;
  return { ...migrateConsultantReports(detail), reports: reports.map((report) => report === current ? next : report) };
}

export function consultantReportTitle(report: ConsultantReport, consultantRole?: string) {
  const documentTitle = /^#\s+([^\r\n]+?)(?:\s+#+)?\s*$/u.exec(
    report.content.trimStart().split(/\r?\n/u, 1)[0],
  )?.[1]?.trim();
  return report.customTitle?.trim() || report.title?.trim() || documentTitle ||
    (consultantRole ? consultantRole + " Report" : "Consultant report");
}

export function meetingReports({ reports, report }: Pick<MeetingDetailRecord, "reports" | "report">) {
  return (reports ?? (report ? [report] : [])).slice().sort(
    (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
  );
}

export function migrateConsultantReports(detail: MeetingDetailRecord): MeetingDetailRecord {
  if (!detail.report) return detail;
  const reports = meetingReports(detail);
  const { report: legacyReport, ...rest } = detail;
  void legacyReport;
  return { ...rest, reports };
}

export function appendConsultantReport(detail: MeetingDetailRecord, report: ConsultantReport): MeetingDetailRecord {
  const reports = meetingReports(detail);
  if (reports.some((item) => item.id === report.id)) return detail;
  return { ...migrateConsultantReports(detail), reports: [report, ...reports] };
}

export function updateConsultantReport(detail: MeetingDetailRecord, reportId: string, content: string): MeetingDetailRecord {
  const reports = meetingReports(detail);
  if (!reports.some((item) => item.id === reportId && item.content !== content)) return detail;
  return {
    ...migrateConsultantReports(detail),
    reports: reports.map((item) => item.id === reportId ? { ...item, content } : item),
  };
}

export function renameConsultantReport(detail: MeetingDetailRecord, reportId: string, title: string): MeetingDetailRecord {
  const customTitle = title.trim();
  const reports = meetingReports(detail);
  if (!customTitle || !reports.some((item) => item.id === reportId && item.customTitle !== customTitle)) return detail;
  return {
    ...migrateConsultantReports(detail),
    reports: reports.map((item) => item.id === reportId ? { ...item, customTitle } : item),
  };
}

export function removeConsultantReport(detail: MeetingDetailRecord, reportId: string): MeetingDetailRecord {
  const reports = meetingReports(detail);
  if (!reports.some((item) => item.id === reportId)) return detail;
  return { ...migrateConsultantReports(detail), reports: reports.filter((item) => item.id !== reportId) };
}
