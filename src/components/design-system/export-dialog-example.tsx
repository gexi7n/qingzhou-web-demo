"use client";

import { useLocale } from "@/providers/locale";

import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { ExportDialog } from "@/components/meetings/detail/export-dialog";
import { shareableMeetingContent } from "@/components/meetings/detail/share";
import { Button } from "@/components/ui/button";
import { sharedDemoDetail, sharedDemoMeeting, sharedDemoPersonName } from "@/data/shared-meeting-demo";
import { exportMeetingSections, type ExportScope } from "@/lib/meeting-export";
import { ToastProvider, ToastViewport } from "@/providers/toast";

const parts = shareableMeetingContent(sharedDemoDetail, sharedDemoPersonName, sharedDemoPersonName);
const buildSections = (ids: string[]) => exportMeetingSections(sharedDemoMeeting, sharedDemoDetail,
  ids, sharedDemoPersonName, sharedDemoPersonName);

export function ExportDialogExample() {
  const { t } = useLocale();
  const [scope, setScope] = useState<ExportScope>();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <ToastProvider>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="compact" onClick={event => {
          trigger.current = event.currentTarget;
          setScope({ kind: "meeting" });
        }}><Download /> {t("gallery.meetingExportExample")}</Button>
        <Button variant="outline" size="compact" onClick={event => {
          trigger.current = event.currentTarget;
          setScope({ kind: "summary" });
        }}><Download /> {t("gallery.documentExportExample")}</Button>
      </div>
      <ToastViewport />
      {scope && <ExportDialog scope={scope} meeting={sharedDemoMeeting} parts={parts}
        buildSections={buildSections} trigger={trigger} close={() => setScope(undefined)} />}
    </ToastProvider>
  );
}
