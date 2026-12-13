"use client";
import { useLocale } from "@/providers/locale";
import { localeNames, locales } from "@/lib/i18n/messages";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronsUpDown,
  Languages,
  UserRound,
  Settings,
  SunMoon,
  Crown,
  LogOut,
} from "lucide-react";
import { user } from "@/data/demo";
import { requestEditorExit } from "@/components/shared/unsaved-changes";
import { useWorkspace } from "@/providers/workspace";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AccountMenu() {
  const { locale, selectLocale, t } = useLocale();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { notify, data } = useWorkspace();
  const { setOpenMobile } = useSidebar();
  async function signOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign out failed");
      router.replace("/login");
      router.refresh();
    } catch {
      notify(t("account.logoutError"));
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          aria-label={t("account.menu")}
          className="gap-3"
        >
          <Avatar className="size-8 shrink-0 rounded-lg">
            <AvatarFallback className="rounded-lg bg-foreground text-xs font-semibold text-background">
              {user.initials}
            </AvatarFallback>
          </Avatar>
          <span className="grid flex-1 text-left group-data-[collapsible=icon]:hidden">
            <strong className="text-sm font-medium">{user.name}</strong>
            <span className="text-xs text-muted-foreground">
              {data.subscription.plan === "pro" ? t("account.pro") : t("account.free")}
            </span>
          </span>
          <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-52">
        <DropdownMenuItem
          onSelect={() => notify(t("account.notice", { name: user.name }))}
        >
          <UserRound />
          {t("account.title")}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings" onClick={() => setOpenMobile(false)}>
            <Settings />
            {t("nav.settings")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <SunMoon />
            {t("theme.title")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              {(["light", "dark", "system"] as const).map((mode) => (
                <DropdownMenuRadioItem key={mode} value={mode} className="capitalize">
                  {t(`theme.${mode}`)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger><Languages />{t("locale.title")}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={locale}>
              {locales.map(option => (
                <DropdownMenuRadioItem key={option} value={option} onSelect={() => selectLocale(option)}>
                  <span lang={option}>{localeNames[option]}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => notify(t("account.upgradeNotice"))}
        >
          <Crown />
          {t("account.upgrade")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => requestEditorExit(signOut)}>
          <LogOut />
          {t("account.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
