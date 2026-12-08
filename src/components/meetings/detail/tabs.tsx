"use client";
import { Tabs } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function RadixTabs({
  label,
  value,
  change,
  views,
  render,
  secondary,
  keepMounted,
  listClassName,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  views: { id: string; label: string }[];
  render: (id: string) => ReactNode;
  secondary?: boolean;
  keepMounted?: string;
  listClassName?: string;
}) {
  return (
    <Tabs.Root
      value={value}
      onValueChange={change}
      activationMode="manual"
      className="min-w-0"
    >
      <Tabs.List
        aria-label={label}
        className={cn(
          "flex gap-4 overflow-x-auto border-b",
          secondary ? "mb-5" : "mb-6 sm:gap-6",
          listClassName,
        )}
      >
        {views.map((view) => (
          <Tabs.Trigger
            key={view.id}
            value={view.id}
            onPointerDown={secondary ? undefined : (event) => {
              // Radix may focus the trigger programmatically during a pointer activation.
              if (event.button === 0) event.currentTarget.setAttribute("data-pointer-focus", "");
            }}
            onKeyDown={secondary ? undefined : (event) => {
              event.currentTarget.removeAttribute("data-pointer-focus");
            }}
            onBlur={secondary ? undefined : (event) => {
              event.currentTarget.removeAttribute("data-pointer-focus");
            }}
            className={cn(
              "shrink-0 border-b-2 border-transparent px-0.5 font-medium whitespace-nowrap text-muted-foreground hover:text-foreground data-[state=active]:border-(--assistant-accent) data-[state=active]:text-foreground",
              secondary
                ? "py-2.5 text-xs outline-offset-[-2px]"
                : "inline-flex h-10 items-center text-sm focus-visible:outline-hidden focus-visible:underline focus-visible:decoration-dotted focus-visible:decoration-2 focus-visible:underline-offset-2 data-[pointer-focus]:focus-visible:no-underline",
            )}
          >
            {view.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {views.map((view) => (
        <Tabs.Content
          key={view.id}
          value={view.id}
          forceMount={view.id === keepMounted ? true : undefined}
          className="min-w-0 rounded-sm focus-visible:outline-2 focus-visible:outline-ring data-[state=inactive]:hidden"
        >
          {(view.id === value || view.id === keepMounted) && render(view.id)}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
