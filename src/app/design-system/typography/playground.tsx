"use client";

import { useLocale } from "@/providers/locale";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { useTheme } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AssistantSample, ControlsSample, DocumentSample, NumericSample } from "./samples";
import { candidateLabels, specimens, widths, type Candidate, type Language } from "./specimens";
import styles from "./playground.module.css";

const candidates: Candidate[] = ["A", "B", "C"];
const fontClass = { A: "", B: styles.noto, C: styles.system };
const groups = { document: "gallery.document", wrap: "gallery.mobileWrapping", controls: "gallery.uiComponents", assistant: "gallery.aiAssistant", numeric: "gallery.weightsNumerals" } as const;
type Group = keyof typeof groups;

export function TypographyPlayground() {
  const { t } = useLocale();
  const [language, setLanguage] = useState<Language>("mixed");
  const [group, setGroup] = useState<Group>("document");
  const [width, setWidth] = useState("auto");
  const { setTheme, resolvedTheme } = useTheme();
  const copy = specimens[language];
  const selectClass = "h-8 rounded-md border border-input bg-background px-2 text-sm";
  return <TooltipProvider>
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b px-4 pt-5 pb-4">
        <Link href="/design-system" className="text-xs text-muted-foreground hover:underline">{t("gallery.backToDesignSystem")}</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t("gallery.bilingualTypography")}</h1>
        <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-2">
          <label className="grid gap-1 text-xs text-muted-foreground">{t("gallery.specimen")}
            <select className={selectClass} value={group} onChange={e => setGroup(e.target.value as Group)}>
              {Object.entries(groups).map(([id, label]) => <option key={id} value={id}>{t(label)}</option>)}
            </select></label>
          <label className="grid gap-1 text-xs text-muted-foreground">{t("locale.title")}
            <select className={selectClass} value={language} onChange={e => setLanguage(e.target.value as Language)}>
              <option value="mixed">中文 + English</option><option value="zh">简体中文</option><option value="en">English</option>
            </select></label>
          <label className="grid gap-1 text-xs text-muted-foreground">{t("gallery.contentWidth")}
            <select className={selectClass} value={width} onChange={e => setWidth(e.target.value)}>
              <option value="auto">{t("gallery.fitUpTo420Px")}</option>{widths.map(w => <option key={w} value={w}>{w} px</option>)}
            </select></label>
          <button type="button" className={selectClass} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>{t("gallery.switchTheme")}</button>
        </div>
      </header>
      <div data-comparison className={styles.sheet} style={{ "--specimen-width": width === "auto" ? "min(420px, calc(100vw - 32px))" : width + "px" } as CSSProperties}>
        {candidates.map(id => <section key={id} data-candidate={id} aria-label={t("gallery.candidate", { id })} className={styles.panel}>
          <header className="my-5 flex items-baseline gap-2 border-b pb-2 text-sm">
            <span className="font-semibold">{id}</span><span className="text-muted-foreground">{candidateLabels[id]}</span>
          </header>
          <div lang={language === "en" ? "en" : "zh-CN"} className={styles.paper + " " + fontClass[id]} data-paper>
            {(group === "document" || group === "wrap") && <DocumentSample copy={copy} candidate={id} compact={group === "wrap"} />}
            {group === "controls" && <ControlsSample copy={copy} candidate={id} fontClass={fontClass[id]} />}
            {group === "numeric" && <NumericSample />}
            {group === "assistant" && <AssistantSample key={language} copy={copy} />}
          </div>
        </section>)}
      </div>
    </main>
  </TooltipProvider>;
}
