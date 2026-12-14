"use client";
import { useLocale } from "@/providers/locale";
import { meetingCount } from "@/lib/i18n/messages";
import { canUseGlobalShortcut, isModShortcut } from "@/lib/keyboard-shortcuts";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { previousMeetingList, resumeMeetingList, subscribeMeetingHistory } from "@/components/meetings/meeting-list-return";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronRight, PanelsTopLeft, Search, SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/providers/workspace";

import { navigation } from "./navigation";
import { AppSidebar } from "./app-sidebar";
import { PageContainer } from "./page-layout";

function WorkspaceSearch({ close }: { close: () => void }) {
  const { t, locale } = useLocale();
  const [query, setQuery] = useState("");
  const { data } = useWorkspace();
  const results = data.meetings.filter((m) =>
    (m.title + " " + m.summary)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("search.title")}</DialogTitle>
          <DialogDescription>
            {t("search.hint")}
          </DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          aria-label={t("search.label")}
          placeholder={t("search.placeholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span role="status" className="sr-only">{meetingCount(locale, results.length)}</span>
        <div className="max-h-72 overflow-y-auto">
          {results.map((m) => (
            <Link
              key={m.id}
              href={"/meetings/" + m.id}
              onClick={close}
              className="flex items-center gap-2 rounded-md p-2 text-sm hover:bg-accent"
            >
              <Search className="size-4 shrink-0 text-muted-foreground" />
              {m.title}
            </Link>
          ))}
          {!results.length && (
            <p className="p-3 text-sm text-muted-foreground">
              {t("search.empty")}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const [, section, id, childId] = pathname.split("/");
  const query = useSearchParams();
  const meetingWorkspace = section === "meetings" && !!id;
  const { data } = useWorkspace();
  const { theme, setTheme } = useTheme();
  const [search, setSearch] = useState(false);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (isModShortcut(e, "k") && canUseGlobalShortcut(e)) {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const sectionKey = navigation.find((item) => item.path === "/" + section)?.labelKey;
  const current = t(sectionKey ?? (section === "settings" ? "nav.settings" : "nav.workspace"));
  const names: Record<string, string> = {
    favorites: t("nav.favorites"),
    people: t("nav.people"),
    entities: t("nav.entities"),
    "weekly-reports": t("nav.weekly"),
    "meeting-health": t("meeting.health"),
  };
  const details: Record<string, string | undefined> = {
    meetings: data.meetings.find((m) => m.id === id)?.title,
    collections: data.collections.find((c) => c.id === id)?.name ?? names[id],
    chat: data.conversations.find((c) => c.id === id)?.title,
    insights: names[id],
  };
  const detail = details[section];
  const visit = useSyncExternalStore(subscribeMeetingHistory, () => meetingWorkspace ? previousMeetingList(id) : undefined, () => undefined);
  const from = meetingWorkspace ? query.get("from") : null;
  const folder = from && data.collections.find(c => c.id === from);
  const folderPath = from ? "/collections/" + encodeURIComponent(from) : undefined;
  const verifiedPath = visit && new URL(visit.url).pathname;
  const scoped = folderPath && (from === "favorites" || (folder && (verifiedPath === folderPath ||
    data.memberships.some(m => m.collectionId === from && m.meetingId === id))));
  const parentPath = scoped ? folderPath : "/" + section;
  const parentName = scoped ? (folder ? folder.name : t("nav.favorites")) : current;
  const parentHref = verifiedPath === parentPath && visit ? visit.url.slice(location.origin.length) : parentPath;
  const nested =
    id === "people"
      ? data.people.find((p) => p.id === childId)?.name
      : id === "entities"
        ? data.entities.find((e) => e.id === childId)?.name
        : data.reports.find((r) => r.id === childId)?.title;
  return (
    <SidebarProvider className="h-dvh min-h-0 overflow-hidden">
      <AppSidebar search={() => setSearch(true)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3 sm:px-5">
          <SidebarTrigger aria-label={t("nav.toggle")} />
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-4"
          />
          <nav
            aria-label={t("nav.breadcrumb")}
            className="flex min-w-0 items-center gap-2 text-sm"
          >
            <PanelsTopLeft className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
            <span className="hidden text-muted-foreground sm:block">
              {t("nav.workspace")}
            </span>
            <ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" />
            {detail ? (
              <Link href={parentHref} title={parentName} aria-label={meetingWorkspace ? t("list.backNamed", { name: parentName }) : undefined}
                className={scoped ? "min-w-0 max-w-[50%] truncate hover:underline" : "shrink-0 hover:underline"}
                onNavigate={event => {
                  if (meetingWorkspace && resumeMeetingList(id, parentPath)) event.preventDefault();
                }}>
                {parentName}
              </Link>
            ) : (
              <span>{current}</span>
            )}
            {id && detail && (
              <>
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{detail}</span>
                {nested && (
                  <>
                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{nested}</span>
                  </>
                )}
              </>
            )}
          </nav>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="ml-auto text-muted-foreground"
                size="icon-sm"
                variant="ghost"
                aria-label={t("theme.title")}
              >
                <SunMoon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                {(["light", "dark", "system"] as const).map((mode) => (
                  <DropdownMenuRadioItem
                    key={mode}
                    value={mode}
                    className="capitalize"
                  >
                    {t(`theme.${mode}`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main
          ref={main}
          className={cn(
            "min-h-0 flex-1",
            meetingWorkspace ? "overflow-hidden" : "overflow-y-auto",
            "max-sm:has-[[data-meetings-assistant-trigger]]:mb-[calc(4rem+env(safe-area-inset-bottom))]",
          )}
        >
          {meetingWorkspace ? (
            children
          ) : (
            <PageContainer layout={section === "chat" ? "chat" : "workspace"}>{children}</PageContainer>
          )}
        </main>
      </div>
      {search && <WorkspaceSearch close={() => setSearch(false)} />}
    </SidebarProvider>
  );
}
