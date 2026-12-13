"use client";

import { useLocale } from "@/providers/locale";
import { useId, useRef, useState, type ReactNode } from "react";
import { Plus, Sparkles } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { consultants } from "@/data/meeting-detail";
import { consultantReportStatus, consultantReportTitle } from "@/lib/consultant-reports";
import type { ConsultantReport } from "@/types/meeting-detail";
import { ConsultantReportRow, type ReportManagementAction } from "./consultant-report-row";

export function ReportManagementDialog({
  action,
  title,
  onConfirm,
  onRestoreFocus,
  close,
}: {
  action: ReportManagementAction;
  title: string;
  onConfirm: (title: string) => void;
  onRestoreFocus: () => void;
  close: () => void;
}) {
  const { t } = useLocale();
  const [draft, setDraft] = useState(title);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const trimmed = draft.trim();
  const canSave = trimmed.length > 0 && trimmed !== title;

  function commit() {
    if (submitting.current) return;
    submitting.current = true;
    try {
      onConfirm(trimmed);
      close();
    } catch {
      submitting.current = false;
      setError(action === "rename" ? t("detail.couldNotSaveTheReportTitleTry") : t("detail.couldNotDeleteTheReportTryAgain"));
    }
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    onRestoreFocus();
  }

  const errorMessage = error && <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (action === "delete") {
    return (
      <AlertDialog open onOpenChange={open => { if (!open) close(); }}>
        <AlertDialogContent onCloseAutoFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("detail.deleteReportLabel")}</AlertDialogTitle>
            <AlertDialogDescription>{t("consultant.confirmDelete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <p className="text-sm font-medium [overflow-wrap:anywhere]">{title}</p>
          {errorMessage}
          <AlertDialogFooter>
            <AlertDialogCancel size="compact">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" size="compact" onClick={event => {
              event.preventDefault();
              commit();
            }}>
              {t("detail.deleteReport")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent onCloseAutoFocus={restoreFocus} onOpenAutoFocus={event => {
        event.preventDefault();
        input.current?.focus();
      }}>
        <DialogHeader>
          <DialogTitle>{t("detail.renameReport")}</DialogTitle>
          <DialogDescription>{t("detail.changeTheTitleShownInConsultantReports")}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          if (canSave) commit();
        }}>
          <label className="grid gap-2 text-sm font-medium">
            {t("detail.reportTitle")}
            <Input ref={input} value={draft} onChange={event => {
              setDraft(event.target.value);
              setError(undefined);
            }} />
          </label>
          {errorMessage}
          <DialogFooter>
            <Button type="button" variant="outline" size="compact" onClick={close}>{t("common.cancel")}</Button>
            <Button type="submit" size="compact" disabled={!canSave}>{t("list.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConsultantReports({
  reports,
  openReport,
  onRetry,
  onNewReport,
  onOpenReport,
  onViewReport,
  onRename,
  onDelete,
  renderReport,
}: {
  reports: ConsultantReport[];
  openReport?: string;
  onRetry?: (id: string) => void;
  onNewReport: (restoreFocus: () => void) => void;
  onOpenReport?: (id: string | undefined) => void;
  onViewReport?: (id: string, trigger: HTMLButtonElement) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  renderReport?: (report: ConsultantReport) => ReactNode;
}) {
  const { t } = useLocale();
  const headingId = useId();
  const listId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const newReportTrigger = useRef<HTMLButtonElement>(null);
  const [management, setManagement] = useState<{
    action: ReportManagementAction;
    id: string;
    trigger: HTMLButtonElement | null;
  }>();
  const managed = reports.find((report) => report.id === management?.id);
  const managedRole = consultants.find((consultant) => consultant.id === managed?.consultantId)?.role;
  const count = reports.length;
  function openSelector(trigger: HTMLButtonElement) {
    onNewReport(() => {
      const target = trigger.isConnected && !trigger.disabled ? trigger : heading.current;
      target?.focus({ preventScroll: true });
    });
  }

  return (
    <section aria-labelledby={headingId} className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 ref={heading} id={headingId} tabIndex={-1} data-report-list-heading className="text-lg font-semibold">{t("consultant.reports")}</h2>
          {count > 0 && (
            <span className="relative text-xs text-muted-foreground tabular-nums">
              {count}<span className="sr-only"> {t(count === 1 ? "detail.reportOne" : "detail.reportOther")}</span>
            </span>
          )}
        </div>
        {count > 0 && (
          <Button ref={newReportTrigger} size="compact" onClick={event => openSelector(event.currentTarget)}>
            <Plus className="size-4" aria-hidden /> {t("detail.newReport")}
          </Button>
        )}
      </header>
      {count > 0 ? (
        <ul className="space-y-2">
          {reports.map((report) => {
            const consultant = consultants.find((item) => item.id === report.consultantId);
            const status = consultantReportStatus(report);
            const expanded = status === "ready" && openReport === report.id;
            const contentId = listId + "-" + encodeURIComponent(report.id);
            return (
              <li key={report.id} data-report-id={report.id} className="min-w-0">
                <ConsultantReportRow
                  report={report}
                  title={consultantReportTitle(report, consultant?.role)}
                  consultantLabel={consultant ? consultant.name + " · " + consultant.role : t("consultant.role")}
                  expanded={onViewReport ? undefined : expanded}
                  status={status}
                  onRetry={onRetry && (() => onRetry(report.id))}
                  consultantName={consultant?.name ?? t("consultant.role")}
                  contentId={contentId}
                  onToggle={(trigger) => onViewReport ? onViewReport(report.id, trigger) : onOpenReport?.(expanded ? undefined : report.id)}
                  onManage={(action, trigger) => setManagement({ action, id: report.id, trigger })}
                />
                {!onViewReport && (
                  <div hidden={!expanded} id={contentId} className="mt-5">
                    {expanded && renderReport?.(report)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty className="gap-3 bg-muted px-4 py-6 md:p-6">
          <EmptyHeader>
            <EmptyMedia className="mb-0"><Sparkles aria-hidden className="size-5 text-muted-foreground" /></EmptyMedia>
            <EmptyTitle role="heading" aria-level={3}>{t("detail.getAFreshPerspective")}</EmptyTitle>
            <EmptyDescription>{t("detail.exploreDeeperInsightsWithSpecializedAiConsultants")}</EmptyDescription>
          </EmptyHeader>
          <Button ref={newReportTrigger} onClick={event => openSelector(event.currentTarget)}>{t("detail.chooseAConsultant")}</Button>
        </Empty>
      )}
      {management && managed && (
        <ReportManagementDialog
          key={management.action + "-" + managed.id}
          action={management.action}
          title={consultantReportTitle(managed, managedRole)}
          onConfirm={(title) => {
            if (management.action === "rename") onRename(managed.id, title);
            else {
              onDelete(managed.id);
              if (openReport === managed.id) onOpenReport?.(undefined);
            }
          }}
          onRestoreFocus={() => {
            const target = management.trigger?.isConnected ? management.trigger : newReportTrigger.current;
            target?.focus({ preventScroll: true });
          }}
          close={() => setManagement(undefined)}
        />
      )}
    </section>
  );
}
