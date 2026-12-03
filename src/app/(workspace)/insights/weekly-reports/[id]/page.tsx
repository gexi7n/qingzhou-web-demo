"use client";
import { useParams } from "next/navigation";
import { useWorkspace } from "@/providers/workspace";
export default function Page() {
  const { id } = useParams();
  const { data, ready } = useWorkspace();
  const report = data.reports.find((r) => r.id === id);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">
        {report?.title ?? (ready ? "Report not found" : "Loading report…")}
      </h1>
      {report && (
        <p className="text-sm text-muted-foreground">
          {new Date(report.start).toLocaleDateString("en-US")} –{" "}
          {new Date(report.end).toLocaleDateString("en-US")}
        </p>
      )}
      <p className="text-sm">
        Weekly report generation will be available in a future release.
      </p>
    </div>
  );
}
