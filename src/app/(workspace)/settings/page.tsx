"use client";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/edit-dialog";
import { useWorkspace } from "@/providers/workspace";
export default function Settings() {
  const { reset, notify, data, update } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <section className="mt-6 space-y-3 rounded-lg border p-5">
        <h2 className="font-semibold">Demo workspace</h2>
        <p className="text-sm text-muted-foreground">
          Restore the original meetings, collections and conversations for a
          fresh walkthrough.
        </p>
        <Button variant="outline" onClick={() => setConfirm(true)}>
          <RotateCcw />
          Restore demo data
        </Button>
      </section>
      <section className="mt-6 space-y-3 rounded-lg border p-5">
        <h2 className="font-semibold">Demo Controls</h2>
        <p className="text-sm text-muted-foreground">
          Preview subscription scenarios. No payment is processed.
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { name: "Free · No usage", plan: "free", used: 0 },
            { name: "Free · Partial", plan: "free", used: 30 },
            { name: "Free · Low quota", plan: "free", used: 285 },
            { name: "Free · Exhausted", plan: "free", used: 300 },
            { name: "Pro", plan: "pro", used: 7500 },
          ].map((s) => (
            <Button
              key={s.name}
              variant="outline"
              onClick={() =>
                update((d) => ({
                  ...d,
                  subscription: {
                    ...d.subscription,
                    plan: s.plan as "free" | "pro",
                    usedMinutes: s.used,
                  },
                }))
              }
            >
              {s.name}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Current demo plan · {data.subscription.plan}
        </p>
      </section>
      {confirm && (
        <ConfirmDialog
          title="Restore demo data?"
          description="This replaces your local meetings, collections and conversations with the original sample data."
          action="Restore defaults"
          close={() => setConfirm(false)}
          onConfirm={() => {
            reset();
            notify("Default workspace restored.");
          }}
        />
      )}
    </>
  );
}
