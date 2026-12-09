"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { Download, Ellipsis, LoaderCircle, Pencil, RefreshCw, Share2, Trash2 } from "lucide-react";
import { ConsultantAvatar } from "@/components/meetings/consultant-avatar";
import { IconActionButton } from "@/components/shared/icon-action-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { actionDateLabel, dateKey, timeLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ConsultantReport } from "@/types/meeting-detail";

const subscribeToDate = () => () => {};
const getLocalDate = () => dateKey(new Date());
const getServerDate = () => "";

function ReportDate({ createdAt }: { createdAt: string }) {
  const today = useSyncExternalStore(subscribeToDate, getLocalDate, getServerDate);
  const date = new Date(createdAt);
  if (!today || Number.isNaN(date.getTime())) return null;
  const full = date.toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" });
  return (
    <>
      {" · "}
      <time className="relative" dateTime={createdAt} title={full}>
        <span aria-hidden="true">{actionDateLabel(date, dateKey(date), today)}, {timeLabel(createdAt)}</span>
        <span className="sr-only">{full}</span>
      </time>
    </>
  );
}

export type ReportManagementAction = "rename" | "delete";

export function ConsultantReportRow({
  report,
  title,
  consultantLabel,
  consultantName,
  status,
  expanded,
  contentId,
  onToggle,
  onManage,
  onRetry,
}: {
  report: Pick<ConsultantReport, "consultantId" | "createdAt" | "generationError">;
  title: string;
  consultantLabel: string;
  consultantName: string;
  status: NonNullable<ConsultantReport["status"]>;
  expanded?: boolean;
  contentId: string;
  onToggle: (trigger: HTMLButtonElement) => void;
  onManage?: (action: ReportManagementAction, trigger: HTMLButtonElement | null) => void;
  onRetry?: () => void;
}) {
  const titleId = useId();
  const metadataId = useId();
  const Content = status === "ready" ? "span" : "div";
  const content = (
    <>
      <ConsultantAvatar consultantId={report.consultantId} size={40} />
      <Content className="min-w-0 space-y-1">
        <span id={titleId} className="block text-sm font-medium [overflow-wrap:anywhere]">{title}</span>
        <span id={metadataId} className="block text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {status === "ready" ? consultantLabel : consultantName}
          {status === "ready" ? <ReportDate createdAt={report.createdAt} /> : " · "}
          {status === "generating" && "Generating report..."}
          {status === "failed" && (
            <span className="text-destructive">
              {report.generationError === "interrupted" ? "Generation interrupted" : "Generation failed"}
            </span>
          )}
        </span>
        {status === "generating" && (
          <div aria-hidden className="w-40 max-w-full space-y-1.5 pt-1">
            <Skeleton className="h-1.5 w-full bg-border motion-reduce:animate-none" />
            <Skeleton className="h-1.5 w-2/3 bg-border motion-reduce:animate-none" />
          </div>
        )}
      </Content>
    </>
  );

  return (
    <div className={cn("flex min-w-0 items-center gap-2 rounded-lg p-3", status === "generating" ? "bg-muted" : "hover:bg-muted", status === "failed" && "flex-wrap")}>
      {status === "ready" ? (
        <button
          type="button"
          aria-labelledby={titleId}
          aria-describedby={metadataId}
          aria-controls={expanded === undefined ? undefined : contentId}
          aria-expanded={expanded}
          data-report-trigger
          onClick={(event) => onToggle(event.currentTarget)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-sm text-left"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
          {content}
        </div>
      )}
      {status === "generating" ? (
        <LoaderCircle aria-hidden className="ml-auto size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none" />
      ) : (
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {status === "failed" && onRetry && (
            <Button type="button" size="compact" variant="outline" onClick={onRetry}>
              <RefreshCw aria-hidden /> Retry
            </Button>
          )}
          {onManage && <ConsultantReportMenu title={title} canRename={status === "ready"} onManage={onManage} />}
        </div>
      )}
    </div>
  );
}

export type ReportDocumentAction = "share" | "export";

export function ConsultantReportMenu({ title, canRename, onManage, onDocumentAction }: {
  title: string;
  canRename: boolean;
  onManage: (action: ReportManagementAction, trigger: HTMLButtonElement | null) => void;
  onDocumentAction?: (action: ReportDocumentAction, trigger: HTMLButtonElement | null) => void;
}) {
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const openingDialog = useRef(false);
  function manage(action: ReportManagementAction) {
    openingDialog.current = true;
    onManage(action, menuTrigger.current);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconActionButton ref={menuTrigger} label={"More actions for " + title} tooltip="More actions" className="shrink-0">
          <Ellipsis aria-hidden />
        </IconActionButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
        if (openingDialog.current) event.preventDefault();
        openingDialog.current = false;
      }}>
        {canRename && (
          <>
            <DropdownMenuItem onSelect={() => manage("rename")}><Pencil /> Rename</DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {onDocumentAction && <>
          <DropdownMenuItem onSelect={() => {
            openingDialog.current = true;
            onDocumentAction("share", menuTrigger.current);
          }}><Share2 /> Share report</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => {
            openingDialog.current = true;
            onDocumentAction("export", menuTrigger.current);
          }}><Download /> Export report</DropdownMenuItem>
          <DropdownMenuSeparator />
        </>}
        <DropdownMenuItem variant="destructive" onSelect={() => manage("delete")}><Trash2 /> Delete report</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
