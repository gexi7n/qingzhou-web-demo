"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Search, SquarePen } from "lucide-react";
import logo from "@/app/icon.png";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { AccountMenu } from "./account-menu";
import { navigation } from "./navigation";
import { SidebarUtilities } from "./sidebar-utilities";
export function AppSidebar({ search }: { search: () => void }) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-4 pt-5 pb-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2">
        <Link
          href="/meetings"
          aria-label="Qingzhou home"
          onClick={() => setOpenMobile(false)}
          className="flex w-fit items-center gap-2.5 rounded-md"
        >
          <Image
            src={logo}
            alt="Qingzhou"
            width={32}
            height={32}
            className="size-8 shrink-0 rounded-lg"
          />
          <span className="text-[21px] font-semibold tracking-[-.055em] group-data-[collapsible=icon]:hidden">
            Qingzhou
          </span>
        </Link>
        <SidebarMenuButton
          asChild
          tooltip="New Chat"
          className="mt-4 h-9 justify-center border bg-background shadow-xs"
        >
          <Link
            href="/chat?new=1"
            aria-label="New Chat"
            onClick={() => setOpenMobile(false)}
          >
            <SquarePen />
            <span className="group-data-[collapsible=icon]:hidden">
              New Chat
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarHeader>
      <SidebarContent className="gap-3 px-2 group-data-[collapsible=icon]:px-2">
        <SidebarGroup className="shrink-0 py-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
          <SidebarMenu className="group-data-[collapsible=icon]:items-center">
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Search"
                aria-label="Search"
                onClick={() => {
                  setOpenMobile(false);
                  search();
                }}
              >
                <Search />
                <span className="group-data-[collapsible=icon]:hidden">
                  Search
                </span>
                <kbd className="ml-auto rounded border px-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                  ⌘ K
                </kbd>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {navigation.map(({ name, path: href, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  asChild
                  tooltip={name}
                  isActive={path === href || path.startsWith(href + "/")}
                >
                  <Link
                    href={href}
                    aria-label={name}
                    onClick={() => setOpenMobile(false)}
                  >
                    <Icon />
                    <span className="group-data-[collapsible=icon]:hidden">
                      {name}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <div className="mt-auto">
          <SidebarUtilities />
        </div>
      </SidebarContent>
      <SidebarFooter className="shrink-0 border-t px-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2">
        <AccountMenu />
      </SidebarFooter>
    </Sidebar>
  );
}
