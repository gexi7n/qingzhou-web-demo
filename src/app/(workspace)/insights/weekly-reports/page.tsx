"use client";
import Link from "next/link";
import { useWorkspace } from "@/providers/workspace";
export default function Page() {
  const { data, ready } = useWorkspace();
  if (!ready) return <p>Loading reports…</p>;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Weekly Reports</h1>
      {data.reports.map((r) => (
        <Link
          key={r.id}
          href={"/insights/weekly-reports/" + r.id}
          className="block rounded-lg border p-4 hover:bg-accent"
        >
          <h2 className="font-medium">{r.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {new Date(r.start).toLocaleDateString("en-US")} –{" "}
            {new Date(r.end).toLocaleDateString("en-US")}
          </p>
        </Link>
      ))}
    </div>
  );
}
