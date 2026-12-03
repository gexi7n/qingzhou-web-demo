"use client";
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
            return (
              <span key={week.key}>
                {month?.date.toLocaleDateString("en-US", { month: "short" })}
              </span>
            );
          })}
      </div>
      <div className="flex gap-1">
        <div className="grid w-4 shrink-0 grid-rows-7 gap-[3px] text-[9px] text-muted-foreground">
          {["M", "", "W", "", "F", "", ""].map((x, i) => (
            <span key={i}>{x}</span>
          ))}
        </div>
        <div className="grid min-w-0 flex-1 grid-flow-col grid-cols-[repeat(13,minmax(0,1fr))] grid-rows-7 gap-[3px]">
          {days.map((d) => {
            const metric = totals.get(d.key) ?? { count: 0, minutes: 0 };
            const label =
              d.date.toLocaleDateString("en-US", { dateStyle: "full" }) +
              " · " +
              (d.future
                ? "Future date"
                : metric.count
                  ? metric.count + " meetings · " + metric.minutes + " min"
                  : "No meetings recorded");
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
        Less{" "}
        {[0, 1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className="size-2.5 rounded-[2px]"
            style={{ background: "var(--activity-level-" + n + ")" }}
          />
        ))}{" "}
        More
      </div>
    </>
  );
  const isFree = sub.plan === "free";
  const amount = isFree
    ? stats.remaining
    : Math.round((sub.usedMinutes / 60) * 10) / 10;
  const unit = isFree ? "min remaining" : "hrs recorded";
  const dateShort = new Date(sub.nextResetAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const expires = new Date(sub.expiresAt).toLocaleDateString("en-US", {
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
          Monthly usage
        </h2>
      ) : (
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-sm text-[13px] font-medium"
          aria-expanded={showUsage}
          onClick={() => setUsageOpen(!showUsage)}
        >
          Monthly usage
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
                aria-label="Monthly minutes used"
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
                  {Math.max(0, sub.usedMinutes)} / {sub.monthlyQuotaMinutes} min
                </span>
                <span>{dateShort} reset</span>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">Valid until {expires}</p>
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
            {isFree ? "Upgrade to Pro" : "Manage subscription"}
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
        aria-label="Loading usage"
      />
    );
  const utilities = [
    { id: "usage", label: "Usage", Icon: Gauge },
    { id: "activity", label: "Meeting Activity", Icon: CalendarRange },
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
                      Meeting Activity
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
              Meeting Activity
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
              {sub.plan === "free" ? "Upgrade to Pro" : "Subscription"}
            </DialogTitle>
            <DialogDescription>
              Demo subscription controls are available in Settings. Plan changes
              here simulate usage for review.
            </DialogDescription>
          </DialogHeader>
          <p>
            {sub.plan === "free"
              ? stats.remaining + " minutes remaining"
              : sub.usedMinutes + " meeting minutes this month"}
          </p>
          <Button asChild variant="outline">
            <Link
              href="/settings"
              onClick={() => {
                setDialog(false);
                setOpenMobile(false);
              }}
            >
              Open Settings and demo controls
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/meetings" onClick={() => setDialog(false)}>
              <Activity />
              View meetings
            </Link>
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
