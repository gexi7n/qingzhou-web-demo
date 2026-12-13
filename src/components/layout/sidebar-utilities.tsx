"use client";
import { meetingCount } from "@/lib/i18n/messages";
import { useLocale } from "@/providers/locale";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarRange, ChevronDown, Activity, Gauge } from "lucide-react";
import { useWorkspace } from "@/providers/workspace";
import { useSidebar, SidebarMenuButton } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { aggregateActivity, activityWeeks, intensity } from "@/lib/activity";
import { usage } from "@/lib/workspace-model";
export function SidebarUtilities() {
  const { t, locale } = useLocale();
  const { data, ready } = useWorkspace();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const [compact, setCompact] = useState(false);
  const [usageOpen, setUsageOpen] = useState<boolean>();
  const [activityOpen, setActivityOpen] = useState<boolean>();
  const [dialog, setDialog] = useState(false);
  const [utility, setUtility] = useState<"usage" | "activity" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const content = root.current?.closest('[data-slot="sidebar-content"]');
    if (!content) return;
    const observer = new ResizeObserver(() => {
      const nav = content.firstElementChild;
      setCompact(
        content.clientHeight - (nav?.getBoundingClientRect().height ?? 0) < 370,
      );
    });
    observer.observe(content);
    if (content.firstElementChild) observer.observe(content.firstElementChild);
    return () => observer.disconnect();
  }, [isMobile]);
  const sub = data.subscription;
  const stats = usage(sub);
  const days = activityWeeks(now);
  const totals = aggregateActivity(data.meetings);
  const showUsage = usageOpen ?? !compact;
  const showActivity = activityOpen ?? !compact;
  const collapsed = !isMobile && state === "collapsed";
  const heatmap = (
    <>
      <div className="mb-1 ml-5 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-[3px] text-[9px] text-muted-foreground">
        {days
          .filter((_, i) => i % 7 === 0)
          .map((week, i) => {
            const monthStart = days
              .slice(i * 7, i * 7 + 7)
              .find((day) => day.date.getDate() === 1);
            const month = monthStart ?? (i === 0 ? week : undefined);
            // A short first month can put two labels in adjacent week columns.
            const adjacentMonth = i === 0 && days.slice(7, 14).some(day => day.date.getDate() === 1);
            return (
              <span key={week.key} className={adjacentMonth ? "w-max justify-self-end whitespace-nowrap" : "whitespace-nowrap"}>
                {month?.date.toLocaleDateString(locale, { month: "short" })}
              </span>
            );
          })}
      </div>
      <div className="flex gap-1">
        <div className="grid w-4 shrink-0 grid-rows-7 gap-[3px] text-[9px] text-muted-foreground">
          {(locale === "zh-CN" ? ["一", "", "三", "", "五", "", ""] : ["M", "", "W", "", "F", "", ""]).map((x, i) => (
            <span key={i}>{x}</span>
          ))}
        </div>
        <div className="grid min-w-0 flex-1 grid-flow-col grid-cols-[repeat(13,minmax(0,1fr))] grid-rows-7 gap-[3px]">
          {days.map((d) => {
            const metric = totals.get(d.key) ?? { count: 0, minutes: 0 };
            const label =
              d.date.toLocaleDateString(locale, { dateStyle: "full" }) +
              " · " +
              (d.future
                ? t("usage.future")
                : metric.count
                  ? meetingCount(locale, metric.count) + " · " + t("list.minutes", { minutes: metric.minutes })
                  : t("usage.noMeetings"));
            return (
              <Tooltip key={d.key}>
                <TooltipTrigger asChild>
                  <Link
                    href={"/meetings?date=" + d.key + "&scope=activity"}
                    prefetch={false}
                    aria-label={label}
                    aria-disabled={d.future}
                    tabIndex={d.future ? -1 : 0}
                    onClick={(e) => {
                      if (d.future) e.preventDefault();
                      else {
                        setUtility(null);
                        setOpenMobile(false);
                      }
                    }}
                    className={
                      "aspect-square rounded-[2px] " +
                      (d.future
                        ? "pointer-events-none opacity-20"
                        : "hover:ring-1 hover:ring-ring")
                    }
                    style={{
                      background:
                        "var(--activity-level-" +
                        (d.future ? 0 : intensity(metric.minutes)) +
                        ")",
                    }}
                  />
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-end gap-1 text-[9px] text-muted-foreground">
        {t("usage.less")}{" "}
        {[0, 1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className="size-2.5 rounded-[2px]"
            style={{ background: "var(--activity-level-" + n + ")" }}
          />
        ))}{" "}
        {t("usage.more")}
      </div>
    </>
  );
  const isFree = sub.plan === "free";
  const amount = isFree
    ? stats.remaining
    : Math.round((sub.usedMinutes / 60) * 10) / 10;
  const unit = isFree ? t("usage.remaining") : t("usage.hours");
  const dateShort = new Date(sub.nextResetAt).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
  });
  const expires = new Date(sub.expiresAt).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const quotaColor =
    stats.remaining === 0
      ? "bg-destructive"
      : stats.remaining <= 30
        ? "bg-warning"
        : "bg-primary";
  const usageCard = (
    <section className="grid gap-2 rounded-lg border bg-card p-3 text-xs">
      {collapsed ? (
        <h2 id="usage-popover-title" className="text-[13px] font-medium">
          {t("usage.monthly")}
        </h2>
      ) : (
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-sm text-[13px] font-medium"
          aria-expanded={showUsage}
          onClick={() => setUsageOpen(!showUsage)}
        >
          {t("usage.monthly")}
          <ChevronDown
            className={showUsage ? "size-3.5" : "size-3.5 -rotate-90"}
            aria-hidden
          />
        </button>
      )}
      <p className="flex flex-wrap items-baseline gap-x-1.5 leading-none">
        <span
          className={
            collapsed || showUsage
              ? "text-2xl font-semibold tabular-nums"
              : "font-medium tabular-nums"
          }
        >
          {amount}
        </span>
        <span className="text-muted-foreground">{unit}</span>
      </p>
      {(collapsed || showUsage) && (
        <>
          {isFree ? (
            <>
              <div
                role="progressbar"
                aria-label={t("usage.used")}
                aria-valuenow={stats.progress}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={"h-full " + quotaColor}
                  style={{ width: stats.progress + "%" }}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-x-2 text-muted-foreground">
                <span
                  className={
                    stats.remaining === 0
                      ? "text-destructive tabular-nums"
                      : "tabular-nums"
                  }
                >
                  {Math.max(0, sub.usedMinutes)} / {t("list.minutes", { minutes: sub.monthlyQuotaMinutes })}
                </span>
                <span>{t("usage.reset", { date: dateShort })}</span>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">{t("usage.valid", { date: expires })}</p>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-full text-xs"
            onClick={() => {
              setUtility(null);
              setDialog(true);
            }}
          >
            {isFree ? t("usage.upgrade") : t("usage.manage")}
          </Button>
        </>
      )}
    </section>
  );
  if (!ready)
    return (
      <div
        ref={root}
        className="min-h-10"
        aria-busy="true"
        aria-label={t("usage.loading")}
      />
    );
  const utilities = [
    { id: "usage", label: t("usage.title"), Icon: Gauge },
    { id: "activity", label: t("usage.activity"), Icon: CalendarRange },
  ] as const;

  return (
    <div
      ref={root}
      className="space-y-3 p-2 group-data-[collapsible=icon]:px-0"
    >
      {collapsed ? (
        <div className="flex flex-col items-center gap-1">
          {utilities.map(({ id, label, Icon }) => (
            <Popover
              key={id}
              open={utility === id}
              onOpenChange={(open) => setUtility(open ? id : null)}
            >
              <PopoverTrigger asChild>
                <SidebarMenuButton tooltip={label} aria-label={label}>
                  <Icon />
                </SidebarMenuButton>
              </PopoverTrigger>
              <PopoverContent
                side="right"
                align="end"
                sideOffset={12}
                collisionPadding={8}
                aria-labelledby={
                  id === "usage"
                    ? "usage-popover-title"
                    : "activity-popover-title"
                }
                className="max-h-(--radix-popover-content-available-height) w-[272px] max-w-(--radix-popover-content-available-width) overflow-y-auto p-3"
              >
                {id === "usage" ? (
                  usageCard
                ) : (
                  <>
                    <h2
                      id="activity-popover-title"
                      className="mb-3 text-[13px] font-medium"
                    >
                      {t("usage.activity")}
                    </h2>
                    {heatmap}
                  </>
                )}
              </PopoverContent>
            </Popover>
          ))}
        </div>
      ) : (
        <>
          {usageCard}
          <section>
            <button
              type="button"
              className="mb-2 flex w-full items-center justify-between rounded-sm text-xs font-medium"
              onClick={() => setActivityOpen(!showActivity)}
              aria-expanded={showActivity}
            >
              {t("usage.activity")}
              <ChevronDown
                className={showActivity ? "size-3" : "size-3 -rotate-90"}
                aria-hidden
              />
            </button>
            {showActivity && heatmap}
          </section>
        </>
      )}
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {sub.plan === "free" ? t("usage.upgrade") : t("usage.subscription")}
            </DialogTitle>
            <DialogDescription>
              {t("usage.hint")}
            </DialogDescription>
          </DialogHeader>
          <p>
            {sub.plan === "free"
              ? t("usage.left", { count: stats.remaining })
              : t("usage.recorded", { count: sub.usedMinutes })}
          </p>
          <Button asChild variant="outline">
            <Link
              href="/settings"
              onClick={() => {
                setDialog(false);
                setOpenMobile(false);
              }}
            >
              {t("usage.settings")}
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/meetings" onClick={() => setDialog(false)}>
              <Activity />
              {t("usage.view")}
            </Link>
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
