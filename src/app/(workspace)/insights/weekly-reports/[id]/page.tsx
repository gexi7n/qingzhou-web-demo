"use client";

import { useLocale } from "@/providers/locale";
import { useParams } from "next/navigation";
import { useWorkspace } from "@/providers/workspace";
export default function Page() {
  const { t, locale } = useLocale();
  const { id } = useParams();
  const { data, ready } = useWorkspace();
  const report = data.reports.find((r) => r.id === id);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">
        {report?.title ?? (ready ? t("global.reportNotFound") : t("global.loadingReport"))}
      </h1>
      {report && (
        <p className="text-sm text-muted-foreground">
          {new Date(report.start).toLocaleDateString(locale)} –{" "}
          {new Date(report.end).toLocaleDateString(locale)}
        </p>
      )}
      <p className="text-sm">
        {t("global.weeklyReportGenerationWillBeAvailableIn")}
      </p>
    </div>
  );
}
