"use client";

import { useLocale } from "@/providers/locale";

import { useId, useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { Checkbox } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ShareItem = { id: string; label: string; content: string };
export type LinkAccess = "restricted" | "anyone";

const sectionLabelKeys = {
  "summary": "meeting.summary",
  "actions": "meeting.actionItems",
  "health": "meeting.health",
  "transcript": "meeting.transcript",
  "reports": "consultant.reports",
  "insights": "meeting.insights"
} as const;

export function shareSectionLabel(item: Pick<ShareItem, "id" | "label">, t: ReturnType<typeof useLocale>["t"]) {
  return Object.hasOwn(sectionLabelKeys, item.id) ? t(sectionLabelKeys[item.id as keyof typeof sectionLabelKeys]) : item.label;
}

const accessLabels = { restricted: "share.restricted", anyone: "share.anyoneWithTheLink" } as const satisfies Record<LinkAccess, string>;

export function SelectionCheckbox({ checked, disabled, onChange }: {
  checked: boolean | "indeterminate";
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={value => onChange(value === true)}
      className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input bg-background focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary"
    >
      <Checkbox.Indicator className="text-primary-foreground">
        {checked === "indeterminate" ? <Minus className="size-3" /> : <Check className="size-3" />}
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

function ContentOption({ item, checked, onChange, fullRowHover = false }: {
  item: ShareItem;
  checked: boolean | "indeterminate";
  onChange: (checked: boolean) => void;
  fullRowHover?: boolean;
}) {
  const { t } = useLocale();
  const disabled = !item.content;
  return (
    <label className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-2 text-sm has-enabled:cursor-pointer",
      !fullRowHover && "has-enabled:hover:bg-muted")}>
      <SelectionCheckbox checked={checked} disabled={disabled} onChange={onChange} />
      <span className={disabled ? "min-w-0 break-words text-muted-foreground" : "min-w-0 break-words"}>{shareSectionLabel(item, t)}</span>
      {disabled && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{t("export.unavailable")}</span>}
    </label>
  );
}

export function ReportContentSelector({ label, reports, selected, onChange }: {
  label: string;
  reports: ShareItem[];
  selected: string[];
  onChange: (ids: string[], checked: boolean) => void;
}) {
  const { t } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const reportOptionsId = useId();
  const available = reports.filter(report => report.content).map(report => report.id);
  const count = available.filter(id => selected.includes(id)).length;
  const checked = count > 0 && (count === available.length || "indeterminate");
  return (
    <div>
      <div data-share-report-row className="flex items-center gap-1 rounded-md pr-2 hover:bg-muted">
        <ContentOption item={{ id: "reports", label, content: available.length ? "available" : "" }}
          checked={checked} onChange={value => onChange(available, value)} fullRowHover />
        {reports.length > 0 && (
          <Button type="button" size="icon-sm" variant="ghost" aria-label={expanded ? t("share.hideReports") : t("share.chooseSpecificReports")}
            className="text-muted-foreground hover:bg-transparent dark:hover:bg-transparent"
            aria-controls={reportOptionsId} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <ChevronDown aria-hidden className={cn("size-4", expanded && "rotate-180")} />
          </Button>
        )}
      </div>
      <div id={reportOptionsId} hidden={!expanded} role="group" aria-label={label} className="ml-4 border-l pl-2">
        {reports.map(report => <ContentOption key={report.id} item={report} checked={selected.includes(report.id)}
          onChange={checked => onChange([report.id], checked)} />)}
      </div>
    </div>
  );
}

export function MeetingContentSelector({ label, items, reportGroup, selected, onChange }: {
  label: string;
  items: ShareItem[];
  reportGroup?: { label: string; items: ShareItem[] };
  selected: string[];
  onChange: (ids: string[], checked: boolean) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      {items.map(item => item.id === "reports" && reportGroup
        ? <ReportContentSelector key={item.id} label={reportGroup.label} reports={reportGroup.items}
            selected={selected} onChange={onChange} />
        : <ContentOption key={item.id} item={item} checked={selected.includes(item.id)}
            onChange={checked => onChange([item.id], checked)} />)}
    </fieldset>
  );
}

export function LinkAccessSelector({ label, value, onChange }: {
  label: string;
  value: LinkAccess;
  onChange: (access: LinkAccess) => void;
}) {
  const { t } = useLocale();
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <span className="relative">
        <select value={value}
          onChange={event => onChange(event.target.value === "anyone" ? "anyone" : "restricted")}
          className="h-9 w-full appearance-none rounded-md border border-input bg-background pr-10 pl-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {Object.entries(accessLabels).map(([id, label]) => <option key={id} value={id}>{t(label)}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
      </span>
    </label>
  );
}
