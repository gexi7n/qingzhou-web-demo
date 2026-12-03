import Link from "next/link";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav
        aria-label="Insights navigation"
        className="mb-6 flex flex-wrap gap-4 border-b pb-4 text-sm"
      >
        {[
          ["/insights", "Overview"],
          ["/insights/weekly-reports", "Weekly Reports"],
          ["/insights/meeting-health", "Meeting Health"],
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
