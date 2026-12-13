"use client";
import { useLocale } from "@/providers/locale";
import { localeNames, locales } from "@/lib/i18n/messages";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/edit-dialog";
import { useWorkspace } from "@/providers/workspace";
export default function Settings() {
  const { t, selectLocale, locale } = useLocale();
  const { reset, notify, data, update } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("nav.settings")}</h1>
      <fieldset className="mt-6 rounded-lg border p-5">
        <legend className="px-1 font-semibold">{t("locale.title")}</legend>
        <div className="flex flex-wrap gap-2">
          {locales.map(option => (
            <Button key={option} type="button" lang={option} aria-pressed={locale === option}
              variant={locale === option ? "default" : "outline"} onClick={() => selectLocale(option)}>
              {localeNames[option]}
            </Button>
          ))}
        </div>
      </fieldset>
      <section className="mt-6 space-y-3 rounded-lg border p-5">
        <h2 className="font-semibold">{t("settings.demoWorkspace")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("settings.restoreTheOriginalMeetingsCollectionsAndConversations")}
        </p>
        <Button variant="outline" onClick={() => setConfirm(true)}>
          <RotateCcw />
          {t("settings.restoreDemoData")}
        </Button>
      </section>
      <section className="mt-6 space-y-3 rounded-lg border p-5">
        <h2 className="font-semibold">{t("settings.demoControls")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("settings.previewSubscriptionScenariosNoPaymentIsProcessed")}
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { name: t("settings.freeNoUsage"), plan: "free", used: 0 },
            { name: t("settings.freePartial"), plan: "free", used: 30 },
            { name: t("settings.freeLowQuota"), plan: "free", used: 285 },
            { name: t("settings.freeExhausted"), plan: "free", used: 300 },
            { name: t("settings.pro"), plan: "pro", used: 7500 },
          ].map((s) => (
            <Button
              key={s.plan + "-" + s.used}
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
          {t("settings.currentDemoPlan")} {t(data.subscription.plan === "pro" ? "settings.planPro" : "settings.planFree")}
        </p>
      </section>
      {confirm && (
        <ConfirmDialog
          title={t("settings.restoreDemoDataConfirm")}
          description={t("settings.thisReplacesYourLocalMeetingsCollectionsAnd")}
          action={t("settings.restoreDefaults")}
          close={() => setConfirm(false)}
          onConfirm={() => {
            reset();
            notify(t("settings.defaultWorkspaceRestored"));
          }}
        />
      )}
    </>
  );
}
