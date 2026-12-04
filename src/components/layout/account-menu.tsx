"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronsUpDown,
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
      notify("Unable to sign out. Please try again.");
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          aria-label="Account menu"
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
              {data.subscription.plan === "pro" ? "Pro Plan" : "Free Plan"}
            </span>
          </span>
          <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-52">
        <DropdownMenuItem
          onSelect={() => notify("You are using Alex Morgan’s demo account.")}
        >
          <UserRound />
          Account
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings" onClick={() => setOpenMobile(false)}>
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <SunMoon />
            Appearance
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              {["light", "dark", "system"].map((t) => (
                <DropdownMenuRadioItem key={t} value={t} className="capitalize">
                  {t}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => notify("Plan upgrades are unavailable in the demo.")}
        >
          <Crown />
          Upgrade Plan
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => requestEditorExit(signOut)}>
          <LogOut />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
