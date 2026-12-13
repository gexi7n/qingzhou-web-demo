"use client";

import { useLocale } from "@/providers/locale";
import Link from "next/link";
export default function Layout({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <>
      <nav
        aria-label={t("global.insightsNavigation")}
        className="mb-6 flex flex-wrap gap-4 border-b pb-4 text-sm"
      >
        {[
          ["/insights", t("global.overview")],
          ["/insights/weekly-reports", t("nav.weekly")],
          ["/insights/meeting-health", t("meeting.health")],
        ].map(([href, name]) => (
          <Link className="rounded-sm hover:underline" key={href} href={href}>
            {name}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
