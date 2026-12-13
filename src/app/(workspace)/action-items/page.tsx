"use client";
import { useLocale } from "@/providers/locale";
import { useWorkspace } from "@/providers/workspace";
import { setActionCompleted } from "@/lib/action-completion";
import { PageHeader } from "@/components/layout/page-layout";
import { GlobalActionItems } from "@/components/meetings/global-action-items";
import { Skeleton } from "@/components/ui/skeleton";

export default function Page() {
  const { t } = useLocale();
  const { data, ready, update } = useWorkspace();
  return (
    <>
      <PageHeader title={t("meeting.actionItems")} />
      {ready ? (
        <GlobalActionItems
          data={data}
          toggle={(meeting, id, completed) =>
            update((d) => setActionCompleted(d, meeting, id, completed), {
              readLatest: true,
            })
          }
        />
      ) : (
        <Skeleton className="h-24" />
      )}
    </>
  );
}
