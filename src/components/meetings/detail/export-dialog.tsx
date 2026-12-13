"use client";

import { useLocale } from "@/providers/locale";

import { useId, useMemo, useRef, useState, type RefObject } from "react";
import { AudioLines, Check, Download, FileCode, FileText, FileType, LoaderCircle, Pilcrow } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { meetingDateTimeLabel } from "@/lib/dates";
import { downloadMeetingExport, exportDocument, exportFileName, type ExportFormat, type ExportScope, type ExportSection } from "@/lib/meeting-export";
import { cn } from "@/lib/utils";
import { ToastViewport, useToast } from "@/providers/toast";
import type { Meeting } from "@/types";
import { ConsultantOptionGroup } from "./consultant-selector";
import { shareSectionLabel, MeetingContentSelector, SelectionCheckbox, type ShareItem } from "./share-selectors";

const formats = [
  { id: "pdf", label: "PDF", description: "export.fixedLayout", icon: FileType },
  { id: "docx", label: "Word", description: "export.editableDocument", icon: FileText },
  { id: "md", label: "Markdown", description: "export.structuredText", icon: FileCode },
  { id: "txt", label: "export.plainText", description: "export.unformattedText", icon: Pilcrow },
] as const;

const scopeLabels = {
  meeting: "export.exportMeeting", summary: "detail.exportSummary", report: "detail.exportReport", transcript: "export.exportTranscript",
} as const;

export function FileFormatSelector({ value, onChange, disabled }: {
  value: ExportFormat;
  onChange: (format: ExportFormat) => void;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  return (
    <section className="space-y-2">
      <h3 id={id} className="text-sm font-medium">{t("export.fileFormat")}</h3>
      <ConsultantOptionGroup value={value} disabled={disabled} aria-labelledby={id}
        onValueChange={next => {
          const format = formats.find(option => option.id === next);
          if (format) onChange(format.id);
        }}
        className="grid grid-cols-1 gap-2 @[19rem]:grid-cols-2">
        {formats.map(({ id: format, label, description, icon: Icon }) => (
          <RadioGroup.Item key={format} value={format} aria-label={format === "txt" ? t("export.plainText") : label} aria-describedby={id + format}
            className={cn(
              "group grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 rounded-lg border bg-background p-3 text-left",
              "hover:border-muted-foreground/40 hover:bg-muted disabled:opacity-60",
              "data-[state=checked]:border-primary data-[state=checked]:bg-ai-soft-bg",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            )}>
            <Icon aria-hidden className="size-6 text-muted-foreground" />
            <span className="min-w-0 space-y-0.5 break-words">
              <span className="block text-sm font-medium">{format === "txt" ? t("export.plainText") : label}</span>
              <span id={id + format} className="block text-xs text-muted-foreground">{t(description)}</span>
            </span>
            <span aria-hidden className="flex size-4 items-center justify-center rounded-full border border-muted-foreground/50 group-data-[state=checked]:border-primary group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground">
              <RadioGroup.Indicator asChild><Check className="size-3" /></RadioGroup.Indicator>
            </span>
          </RadioGroup.Item>
        ))}
      </ConsultantOptionGroup>
      <p className="text-xs text-muted-foreground">{t("export.pdfAndWordAreSimulatedMarkdownAnd")}</p>
    </section>
  );
}

export function FileNameInput({ value, onChange, format, disabled }: {
  value: string;
  onChange: (name: string) => void;
  format: ExportFormat;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  return (
    <label className="block space-y-2 text-sm font-medium">
      <span id={id}>{t("export.fileName")}</span>
      <span className="flex items-center gap-2">
        <Input aria-labelledby={id} aria-describedby={id + "-suffix"} value={value} disabled={disabled} onChange={event => onChange(event.target.value)} />
        <span id={id + "-suffix"} className="rounded-md bg-muted px-2 py-2 text-xs text-muted-foreground">.{format}</span>
      </span>
    </label>
  );
}

export function ExportOptions({ details, sourceTimes, canIncludeTimes, onDetails, onSourceTimes }: {
  details: boolean;
  sourceTimes: boolean;
  canIncludeTimes: boolean;
  onDetails: (value: boolean) => void;
  onSourceTimes: (value: boolean) => void;
}) {
  const { t } = useLocale();
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{t("export.exportOptions")}</legend>
      <label className="flex items-center gap-2 text-sm">
        <SelectionCheckbox checked={details} onChange={onDetails} /> {t("export.includeMeetingDetails")}
      </label>
      <label className={cn("flex items-center gap-2 text-sm", !canIncludeTimes && "text-muted-foreground")}>
        <SelectionCheckbox checked={canIncludeTimes && sourceTimes} disabled={!canIncludeTimes} onChange={onSourceTimes} />
        {t("export.includeSourceTimestamps")}
      </label>
    </fieldset>
  );
}

export function ExportDialog({ scope, meeting, parts, buildSections, close, trigger }: {
  scope: ExportScope;
  meeting: Pick<Meeting, "title" | "start" | "minutes">;
  parts: { items: ShareItem[]; reports: ShareItem[] };
  buildSections: (ids: string[]) => ExportSection[];
  close: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
}) {
  const { t, locale } = useLocale();
  const notify = useToast();
  const toastScope = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [selected, setSelected] = useState(() => parts.items.some(item => item.id === "summary" && item.content) ? ["summary"] : []);
  const [details, setDetails] = useState(true);
  const [sourceTimes, setSourceTimes] = useState(false);
  const document = scope.kind === "report" ? parts.reports.find(report => report.id === "report:" + scope.reportId) :
    parts.items.find(item => item.id === scope.kind);
  const [filename, setFilename] = useState(() => scope.kind === "meeting" ? meeting.title :
    scope.kind === "report" ? document?.label ?? "Consultant Report" :
    meeting.title + " - " + (scope.kind === "summary" ? "Summary" : "Transcript"));
  const name = exportFileName(filename, format);
  const sections = useMemo(() => buildSections(scope.kind === "meeting" ? selected : document ? [document.id] : []),
    [buildSections, scope.kind, selected, document]);
  const canIncludeTimes = sections.some(section =>
    section.timestamps.length > 0 || section.reports?.some(report => report.timestamps.length > 0));
  const disabled = !name || !sections.length;

  async function submit() {
    if (disabled || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      // Keep the loading state observable in the local prototype.
      await new Promise(resolve => setTimeout(resolve, 350));
      if (format === "pdf" || format === "docx") {
        notify(t("export.exportSimulated"), toastScope);
      } else {
        const content = exportDocument(meeting, sections, { format, details, sourceTimes: canIncludeTimes && sourceTimes });
        downloadMeetingExport(name, content, format);
        close();
        notify(t("export.exportComplete"));
      }
    } catch {
      notify(t("export.couldnTExportContentPleaseTryAgain"), toastScope);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !submitting.current) close(); }}>
      <DialogContent className="flex max-h-[min(85dvh,calc(100dvh-8rem))] flex-col gap-3 p-4 sm:p-6"
        onOpenAutoFocus={event => { event.preventDefault(); title.current?.focus({ preventScroll: true }); }}
        onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus({ preventScroll: true }); }}
        onEscapeKeyDown={event => { if (submitting.current) event.preventDefault(); }}
        onInteractOutside={event => { if (submitting.current) event.preventDefault(); }}>
        <ToastViewport scope={toastScope} className="absolute inset-x-0 bottom-full z-[100] mb-1 flex justify-center" />
        <DialogHeader className="shrink-0 pr-7 text-left">
          <DialogTitle ref={title} tabIndex={-1}>{t(scopeLabels[scope.kind])}</DialogTitle>
          <DialogDescription>{scope.kind === "meeting"
            ? t("export.chooseTheContentAndFileFormatFor") : t("export.chooseAFileFormatForYourExport")}</DialogDescription>
        </DialogHeader>
        <div data-export-scroll className="@container min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain p-1 pb-3">
          <div className="flex min-w-0 items-center gap-3 rounded-lg bg-muted p-3">
            <AudioLines aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 space-y-1 break-words">
              <p className="text-sm font-medium">{scope.kind === "meeting" ? meeting.title : document ? shareSectionLabel(document, t) : t("export.unavailable")}</p>
              {scope.kind !== "meeting" && <p className="text-xs text-muted-foreground">{meeting.title}</p>}
              <p className="text-xs text-muted-foreground">{meetingDateTimeLabel(meeting.start, locale)} · {t("list.minutes", { minutes: meeting.minutes })}</p>
            </div>
          </div>
          <FileFormatSelector value={format} onChange={setFormat} disabled={busy} />
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            {scope.kind === "meeting" ? <MeetingContentSelector label={t("export.contentToExport")} items={parts.items}
              reportGroup={{ label: t("consultant.reports"), items: parts.reports }} selected={selected}
              onChange={(ids, checked) => setSelected(previous => checked
                ? [...new Set([...previous, ...ids])] : previous.filter(id => !ids.includes(id)))} />
              : !sections.length && <p className="text-sm text-muted-foreground">{t("export.thisDocumentIsUnavailableForExport")}</p>}
            <ExportOptions details={details} sourceTimes={sourceTimes} canIncludeTimes={canIncludeTimes}
              onDetails={setDetails} onSourceTimes={setSourceTimes} />
            <FileNameInput value={filename} onChange={setFilename} format={format} />
          </fieldset>
        </div>
        <DialogFooter className="flex shrink-0 flex-row flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" size="compact" disabled={busy} onClick={close}>{t("common.cancel")}</Button>
          <Button size="compact" disabled={disabled} aria-disabled={disabled || busy} aria-busy={busy} onClick={() => void submit()}>
            {busy ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Download aria-hidden />}
            {busy ? t("export.exporting") : t("export.export")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
