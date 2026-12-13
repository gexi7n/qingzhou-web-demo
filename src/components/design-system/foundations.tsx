"use client";

import { useLocale } from "@/providers/locale";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const colors = [
  ["Background", "--background"],
  ["Foreground", "--foreground"],
  ["Primary", "--primary"],
  ["Secondary", "--secondary"],
  ["Muted", "--muted"],
  ["Accent", "--accent"],
  ["Border", "--border"],
  ["Destructive", "--destructive"],
  ["AI Soft background", "--ai-soft-bg"],
  ["AI Soft foreground", "--ai-soft-foreground"],
  ["AI Soft hover", "--ai-soft-hover"],
  ["Warning Soft background", "--warning-soft-bg"],
  ["Warning Soft foreground", "--warning-soft-foreground"],
  ["Warning Soft hover", "--warning-soft-hover"],
  ["Favorite Active", "--favorite-active"],
] as const;

function subscribeToTheme(change: () => void) {
  const observer = new MutationObserver(change);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style"],
  });
  return () => observer.disconnect();
}

function readColors() {
  const style = getComputedStyle(document.documentElement);
  return colors
    .map(([, token]) => style.getPropertyValue(token).trim())
    .join("|");
}

export function ColorTokens() {
  const values = useSyncExternalStore(
    subscribeToTheme,
    readColors,
    () => "",
  ).split("|");
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
      {colors.map(([label, token], index) => (
        <div key={token} className="min-w-0 overflow-hidden rounded-lg border">
          <div
            aria-hidden="true"
            className="h-12 border-b"
            style={{ backgroundColor: `var(${token})` }}
          />
          <div className="space-y-1 p-3">
            <dt className="text-sm font-medium">{label}</dt>
            <dd className="space-y-0.5 break-words font-mono text-xs text-muted-foreground">
              <code className="block">{token}</code>
              <span className="block">{values[index] || "—"}</span>
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

const typography = [
  [
    "Detail title",
    "Design review",
    "text-[28px] leading-9 font-semibold tracking-tight",
  ],
  ["Page title", "Meetings", "text-2xl leading-8 font-semibold tracking-tight"],
  [
    "Section heading",
    "Meeting objective",
    "text-lg leading-[1.7] font-semibold tracking-tight",
  ],
  [
    "Subheading",
    "Navigation and meeting discovery",
    "text-base leading-[1.7] font-semibold tracking-tight",
  ],
  [
    "Body",
    "The team reviewed the meeting workflow.",
    "text-sm leading-[1.7] text-foreground/85",
  ],
  ["Button label", "New Meeting", "text-sm font-medium"],
  [
    "Metadata",
    "Dec 4, 2026 · 2:00 PM · 45 min",
    "text-xs text-muted-foreground",
  ],
  ["Caption", "Mock report", "text-xs text-muted-foreground"],
] as const;

export function Typography() {
  const { t } = useLocale();
  const list = useRef<HTMLDListElement>(null);
  const [metrics, setMetrics] = useState<string[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const samples =
        list.current?.querySelectorAll("[data-type-sample]") ?? [];
      setMetrics(
        Array.from(samples, (sample) => {
          const style = getComputedStyle(sample);
          const lineHeight = parseFloat(style.lineHeight);
          const line = Number.isNaN(lineHeight)
            ? style.lineHeight
            : lineHeight.toFixed(1).replace(/\.0$/, "") + "px";
          return [style.fontSize, line, style.fontWeight].join(" / ");
        }),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        {t("gallery.fontSizeLineHeightWeight")}
      </p>
      <dl ref={list} className="divide-y rounded-lg border">
        {typography.map(([label, sample, className], index) => (
          <div
            key={label}
            className="grid gap-2 p-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center"
          >
            <dt className="space-y-1 text-xs">
              <span className="block font-medium">{label}</span>
              <span className="block tabular-nums text-muted-foreground">
                {metrics[index] ?? "—"}
              </span>
            </dt>
            <dd data-type-sample className={className}>
              {sample}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const spacing = [
  [4, "gap-1", "w-1"],
  [6, "gap-1.5", "w-1.5"],
  [8, "gap-2", "w-2"],
  [12, "gap-3", "w-3"],
  [16, "gap-4", "w-4"],
  [20, "gap-5", "w-5"],
  [24, "gap-6", "w-6"],
  [32, "gap-8", "w-8"],
] as const;

const radii = [
  ["Small", "rounded-sm"],
  ["Soft button", "rounded-[6px]"],
  ["Medium", "rounded-md"],
  ["Large", "rounded-lg"],
  ["Extra large", "rounded-xl"],
] as const;

export function SpacingAndRadius() {
  const { t } = useLocale();
  const radiusPreview = useRef<HTMLDListElement>(null);
  const [values, setValues] = useState<string[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setValues(
        Array.from(
          radiusPreview.current?.querySelectorAll("[data-radius-sample]") ?? [],
          (element) => getComputedStyle(element).borderTopLeftRadius,
        ),
      ),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-lg border p-4">
        <h4 className="text-sm font-semibold">{t("gallery.spacing")}</h4>
        <dl className="space-y-2">
          {spacing.map(([pixels, token, width]) => (
            <div
              key={pixels}
              className="grid grid-cols-[4.5rem_3rem_1fr] items-center gap-2 text-xs"
            >
              <dt>
                <code>{token}</code>
              </dt>
              <dd className="tabular-nums text-muted-foreground">{pixels}px</dd>
              <dd aria-hidden="true">
                <span className={`block h-2 rounded-sm bg-primary ${width}`} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="space-y-3 rounded-lg border p-4">
        <h4 className="text-sm font-semibold">{t("gallery.radius")}</h4>
        <dl ref={radiusPreview} className="flex flex-wrap gap-x-5 gap-y-4">
          {radii.map(([name, className], index) => (
            <div key={name} className="space-y-1.5 text-xs">
              <dt>{name}</dt>
              <dd
                data-radius-sample
                aria-hidden="true"
                className={`size-9 border bg-muted ${className}`}
              />
              <dd className="space-y-0.5 text-muted-foreground">
                <code className="block">{className}</code>
                <span className="block tabular-nums">
                  {values[index] ?? "—"}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
