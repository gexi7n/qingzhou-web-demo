"use client";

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

const parts = shareableMeetingContent(sharedDemoDetail, sharedDemoPersonName, sharedDemoPersonName);

export function ShareDialogExample() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={trigger} variant="outline" size="compact" onClick={() => setOpen(true)}>
        <Share2 /> Open share dialog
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
  const [sample, setSample] = useState("summary");
  const meeting = sharedDemoSnapshot(sample);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-wrap items-center gap-2 text-sm">
          Shared content
          <select className="h-8 max-w-full rounded-md border bg-background px-2" value={sample} onChange={event => setSample(event.target.value)}>
            {sharedDemoSamples.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <Button asChild size="compact" variant="outline">
          <a href={sharedMeetingDemoPath + "?sample=" + sample}>Open recipient demo</a>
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
