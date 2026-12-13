"use client";

import { useLocale } from "@/providers/locale";
import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ArrowLeft, AudioLines, Eye, Link } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToastViewport, useToast } from "@/providers/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPlayback } from "@/lib/meeting-detail";
import { consultantReportStatus, consultantReportTitle, meetingReports } from "@/lib/consultant-reports";
import { hasMeetingHealth, isMeetingHealthScore, meetingHealthMaxScore } from "@/lib/meeting-health";
import { consultants } from "@/data/meeting-detail";
import { stripDocumentNavigation } from "@/components/shared/document-editor/markdown";
import { SharedMeetingContent } from "@/components/meetings/shared-meeting-content";
import { parseSharedMeetingRecord, sharedMeetingDemoLink, sharedMeetingKeyPrefix, type SharedMeetingDemoRecord, type SharedMeetingSnapshot } from "@/lib/shared-meeting";
import { healthMetrics } from "./insights";
import { shareSectionLabel, LinkAccessSelector, MeetingContentSelector, type LinkAccess, type ShareItem } from "./share-selectors";
import type { Meeting } from "@/types";
import type { ActionItem, MeetingDetailRecord } from "@/types/meeting-detail";

function actionMarkdown(item: ActionItem, personName: (id: string) => string) {
  return "- [" + (item.completed ? "x" : " ") + "] " + item.title +
    (item.assigneeId ? " — " + personName(item.assigneeId) : "") +
    (item.dueDate ? " · Due " + item.dueDate : "");
}

function meetingContent(
  detail: MeetingDetailRecord,
  speakerName: (id: string) => string,
  personName: (id: string) => string,
) {
  const reports = meetingReports(detail).filter((report) => consultantReportStatus(report) === "ready");
  return [
    { id: "summary", label: "Summary", content: detail.summaryDocument },
    {
      id: "transcript",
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
      id: "actions",
      label: "Action Items",
      content: detail.actions
        .map(item => actionMarkdown(item, personName))
        .join("\n"),
    },
    {
      id: "health",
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
      id: "reports",
      label: reports.length > 1 ? "Consultant Reports" : "Consultant Report",
      content: reports.map((report) => "Mock report\n\n" + report.content).join("\n\n---\n\n"),
    },
  ].filter((item) => item.content.trim());
}

const shareLabels = {
  summary: "Summary",
  health: "Meeting Health",
  reports: "Consultant Reports",
  actions: "Action Items",
  transcript: "Transcript",
};

export function shareableMeetingContent(
  detail: MeetingDetailRecord,
  speakerName: (id: string) => string,
  personName: (id: string) => string,
) {
  const content = meetingContent(detail, speakerName, personName);
  const shareActions = detail.actions.map(item => {
    const action = actionMarkdown(item, personName);
    const description = item.description?.trim();
    return description ? action + "\n\n  " + description.replaceAll("\n", "\n  ") : action;
  }).join("\n\n");
  const health = detail.health;
  const shareHealth = hasMeetingHealth(health) ? healthMetrics.map((metric, index) => {
    const score = health.scores[index];
    return "- " + metric.label + ": " + (isMeetingHealthScore(score) ? score + " / " + meetingHealthMaxScore : "Unavailable");
  }).join("\n") + "\n\n" + health.assessment : "";
  const documents = {
    summary: detail.summaryDocument,
    health: shareHealth,
    reports: "",
    actions: shareActions,
    transcript: detail.transcript.some(line => line.text.trim())
      ? content.find(part => part.id === "transcript")?.content ?? "" : "",
  };
  return {
    items: (Object.keys(shareLabels) as (keyof typeof shareLabels)[]).map(id => ({
      id, label: shareLabels[id], content: stripDocumentNavigation(documents[id]),
    })),
    reports: meetingReports(detail).map(report => ({
      id: "report:" + report.id,
      label: consultantReportTitle(report, consultants.find(consultant => consultant.id === report.consultantId)?.role),
      content: consultantReportStatus(report) === "ready" ? stripDocumentNavigation(report.content) : "",
    })),
  };
}

function savedSelection(key: string): SharedMeetingDemoRecord | null {
  try {
    return parseSharedMeetingRecord(localStorage.getItem(key));
  } catch {
    return null;
  }
}


export function ShareDialog({
  meeting,
  parts,
  project,
  lockedReportId,
  close,
  trigger,
  persist = true,
}: {
  meeting: Pick<Meeting, "id" | "title" | "start" | "minutes">;
  parts: { items: ShareItem[]; reports: ShareItem[] };
  project: (ids: string[]) => SharedMeetingSnapshot;
  lockedReportId?: string;
  close: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
  persist?: boolean;
}) {
  const { t, locale } = useLocale();
  const durationFormat = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" });
  const meetingDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const notify = useToast();
  const toastScope = useId();
  const lockedReport = parts.reports.find(report => report.id === "report:" + lockedReportId);
  const shareId = lockedReportId ? meeting.id + ":report:" + lockedReportId : meeting.id;
  const key = sharedMeetingKeyPrefix + shareId;
  const all = lockedReportId ? (lockedReport ? [lockedReport] : []) :
    parts.items.flatMap(item => item.id === "reports" ? parts.reports : item);
  const valid = all.filter(item => item.content);
  const [saved, setSaved] = useState(() => persist ? savedSelection(key) : null);
  const [selected, setSelected] = useState(() => lockedReportId ? valid.map(item => item.id) :
    saved?.ids ?? valid.filter(item => item.id === "summary").map(item => item.id));
  const [access, setAccess] = useState<LinkAccess>(() => saved?.ids.some(id => valid.some(item => item.id === id)) ? "anyone" : "restricted");
  const [preview, setPreview] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const settingsScroll = useRef(0);
  const copying = useRef(false);
  const link = saved?.token ? sharedMeetingDemoLink(window.location.origin, shareId, saved.token) : "";
  const included = valid.filter(item => selected.includes(item.id));
  const active = valid.filter(item => saved?.ids.includes(item.id));
  const canCopy = access === "anyone" && included.length > 0;
  const transcriptSelected = included.some(item => item.id === "transcript");
  const privacyNotice = transcriptSelected && <p className="rounded-md bg-warning-soft-bg px-3 py-2 text-xs text-warning-soft-foreground">
    {t("share.theFullMeetingTranscriptWillBeVisible")}
  </p>;
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = preview ? 0 : settingsScroll.current;
    title.current?.focus({ preventScroll: true });
  }, [preview]);

  function save(record: SharedMeetingDemoRecord | null) {
    if (!persist) return true;
    try {
      if (record) localStorage.setItem(key, JSON.stringify(record));
      else localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  function changeAccess(next: LinkAccess) {
    setAccess(next);
    if (next === "restricted" && saved) {
      if (save(null)) {
        setSaved(null);
        notify(t("share.demoLinkTurnedOff"), toastScope);
      } else {
        setAccess("anyone");
        notify(t("share.couldnTTurnOffTheDemoLink"), toastScope);
      }
    }
  }

  async function copyLink() {
    if (!canCopy || copying.current) return;
    copying.current = true;
    try {
      const ids = included.map(item => item.id);
      const record = { ids, token: saved?.token ?? crypto.randomUUID(), snapshot: project(ids) };
      if (!save(record)) {
        notify(t("share.couldnTSaveTheDemoLinkPlease"), toastScope);
        return;
      }
      setSaved(record);
      await navigator.clipboard.writeText(sharedMeetingDemoLink(window.location.origin, shareId, record.token));
      notify(t("share.linkCopied"), toastScope);
    } catch {
      notify(t("share.couldnTCopyTheLinkPleaseTry"), toastScope);
    } finally {
      copying.current = false;
    }
  }

  function showPreview(next: boolean) {
    if (next) settingsScroll.current = scroll.current?.scrollTop ?? 0;
    setPreview(next);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="flex max-h-[min(85dvh,calc(100dvh-8rem))] flex-col gap-3 p-4 sm:p-6"
        onOpenAutoFocus={event => {
          event.preventDefault();
          title.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
        }}>
        <ToastViewport scope={toastScope} className="absolute inset-x-0 bottom-full z-[100] mb-1 flex justify-center" />
        <DialogHeader className="shrink-0 pr-7 text-left">
          <DialogTitle ref={title} tabIndex={-1}>{preview ? t("share.sharingPreview") : lockedReportId ? t("detail.shareReport") : t("share.dialogTitle")}</DialogTitle>
          <DialogDescription>
            {preview ? t("share.seeWhatRecipientsWillBeAbleTo") : lockedReportId ? t("share.chooseHowToShareThisConsultantReport") : t("share.chooseWhatYouDLikeToShare")}
          </DialogDescription>
        </DialogHeader>
        <div ref={scroll} data-share-scroll
          tabIndex={preview ? 0 : undefined}
          aria-label={preview ? t("share.sharePreview") : undefined}
          role={preview ? "region" : undefined}
          className="min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain p-1 pb-3">
          <div className="flex min-w-0 items-center gap-3 rounded-lg bg-muted p-3">
            <AudioLines aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="break-words text-sm font-medium">{meeting.title}</p>
              <div className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                <time dateTime={meeting.start}>{meetingDate.format(new Date(meeting.start))}</time>
                <span>{durationFormat.format(meeting.minutes)}</span>
              </div>
            </div>
          </div>
          {preview ? (
            <div className="space-y-3">
              {privacyNotice}
              <SharedMeetingContent meeting={project(included.map(item => item.id))} />
            </div>
          ) : (
            <>
              {lockedReportId ? <section aria-label={t("share.contentToShare")} className="space-y-1 text-sm">
                <p className="font-medium">{t("share.contentToShare")}</p>
                <p className="break-words text-muted-foreground">{lockedReport?.content ? lockedReport.label : t("share.reportUnavailable")}</p>
              </section> : <MeetingContentSelector label={t("share.contentToShare")} items={parts.items} reportGroup={{ label: t("consultant.reports"), items: parts.reports }}
                selected={selected} onChange={(ids, checked) => {
                  setSelected(previous => checked ? [...new Set([...previous, ...ids])] : previous.filter(id => !ids.includes(id)));
                }} />}
              {privacyNotice}
              <div className="space-y-2">
                <LinkAccessSelector label={t("share.linkAccess")} value={access} onChange={changeAccess} />
                {access === "anyone" && <p className="text-xs text-muted-foreground">{t("share.anyoneWithTheLinkCanViewThe")}</p>}
                <p className="text-xs text-muted-foreground">{t("share.demoOnlyNoPublicLinkWillBe")}</p>
              </div>
              {access === "anyone" && (
                <section aria-label={t("share.demoLinkSettings")} className="space-y-2 rounded-lg bg-muted p-3">
                  <label className="block space-y-1 text-xs font-medium">
                    <span>{t("share.demoLink")}</span>
                    <input readOnly disabled={!link} value={link} onFocus={event => event.currentTarget.select()}
                      placeholder={t("share.copyLinkToSaveTheSelection")}
                      className="h-8 w-full rounded-md border bg-background px-2 text-xs" />
                  </label>
                  <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    {t("share.selected")} <span>{included.map(item => shareSectionLabel(item, t)).join(" · ")}</span>
                  </p>
                  <Button variant="ghost" size="compact" disabled={!active.length} onClick={() => changeAccess("restricted")}>{t("share.turnOffDemoLink")}</Button>
                </section>
              )}
            </>
          )}
        </div>
        <DialogFooter className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 sm:justify-between">
          <Button variant="ghost" size="compact" disabled={!preview && !included.length}
            onClick={() => showPreview(!preview)}>
            {preview ? <ArrowLeft /> : <Eye />} {preview ? t("share.backToSettings") : t("share.preview")}
          </Button>
          <Button size="compact" disabled={!canCopy} onClick={copyLink}>
            <Link /> {t("share.copyLink")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
