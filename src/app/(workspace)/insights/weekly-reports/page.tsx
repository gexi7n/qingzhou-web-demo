"use client";

import { useLocale } from "@/providers/locale";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-layout";
import { useWorkspace } from "@/providers/workspace";
export default function Page() {
  const { t, locale } = useLocale();
  const { data, ready } = useWorkspace();
  if (!ready) return <p>{t("global.loadingReports")}</p>;
  return (
    <>
      <PageHeader title={t("nav.weekly")} />
      <div className="space-y-5">
        {data.reports.map((r) => (
          <Link
            key={r.id}
            href={"/insights/weekly-reports/" + r.id}
            className="block rounded-lg border p-4 hover:bg-accent"
          >
            <h2 className="font-medium">{r.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {new Date(r.start).toLocaleDateString(locale)} –{" "}
              {new Date(r.end).toLocaleDateString(locale)}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
