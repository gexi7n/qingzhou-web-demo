"use client";

import { useLocale } from "@/providers/locale";

import { useRef, useState } from "react";
import { Share2 } from "lucide-react";
import { ShareDialog, shareableMeetingContent } from "@/components/meetings/detail/share";
import { SharedMeetingContent, SharedMeetingUnavailable } from "@/components/meetings/shared-meeting-content";
import { SharedMeetingHeader } from "@/components/meetings/shared-meeting-layout";
import { SharedMeetingMetadata } from "@/components/meetings/shared-meeting-metadata";
import { Button } from "@/components/ui/button";
import { sharedDemoDetail, sharedDemoMeeting, sharedDemoPersonName, sharedDemoSamples, sharedDemoSnapshot } from "@/data/shared-meeting-demo";
import { projectSharedMeeting } from "@/lib/project-shared-meeting";
import { sharedMeetingDemoPath } from "@/lib/shared-meeting";
import { ToastProvider } from "@/providers/toast";

const sampleLabels = {
  summary: "gallery.summaryOnly",
  all: "gallery.multipleContentTabs",
  health: "gallery.meetingHealthOnly",
  reports: "gallery.consultantReportsOnly",
  actions: "gallery.readOnlyActionItems",
  transcript: "gallery.sharedTranscript",
  unavailable: "gallery.unavailableLink",
} as const;

const parts = shareableMeetingContent(sharedDemoDetail, sharedDemoPersonName, sharedDemoPersonName);

export function ShareDialogExample() {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={trigger} variant="outline" size="compact" onClick={() => setOpen(true)}>
        <Share2 /> {t("gallery.openShareDialog")}
      </Button>
      {open && (
        <ToastProvider>
          <ShareDialog meeting={sharedDemoMeeting} parts={parts}
            project={ids => projectSharedMeeting(sharedDemoMeeting, sharedDemoDetail, ids, sharedDemoPersonName, sharedDemoPersonName)}
            close={() => setOpen(false)} trigger={trigger} persist={false} />
        </ToastProvider>
      )}
    </>
  );
}

export function SharedMeetingExample() {
  const { t } = useLocale();
  const [sample, setSample] = useState("summary");
  const meeting = sharedDemoSnapshot(sample);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-wrap items-center gap-2 text-sm">
          {t("gallery.sharedContent")}
          <select className="h-8 max-w-full rounded-md border bg-background px-2" value={sample} onChange={event => setSample(event.target.value)}>
            {sharedDemoSamples.map(item => <option key={item.id} value={item.id}>{t(sampleLabels[item.id as keyof typeof sampleLabels])}</option>)}
          </select>
        </label>
        <Button asChild size="compact" variant="outline">
          <a href={sharedMeetingDemoPath + "?sample=" + sample}>{t("gallery.openRecipientDemo")}</a>
        </Button>
      </div>
      <div className="rounded-lg border">
        <SharedMeetingHeader />
        <div className="space-y-4 p-4 sm:px-8">
          {meeting ? (
            <>
              <SharedMeetingMetadata start={meeting.start} minutes={meeting.minutes} />
              <SharedMeetingContent key={sample} meeting={meeting} />
            </>
          ) : <SharedMeetingUnavailable />}
        </div>
      </div>
    </div>
  );
}
