"use client";

import {
  ChevronDown,
  FolderClosed,
  MessageCircleQuestion,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-layout";
import { ParticipantAvatarGroup } from "@/components/meetings/participant-avatars";
import { MeetingsToolbar, defaultFilters } from "@/components/meetings/meetings-toolbar";
import { MeetingRowMetadata } from "@/components/meetings/meeting-list";
import { FavoriteButton } from "@/components/shared/favorite-button";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { people } from "@/data/demo";
import { DemoDocumentActions } from "./examples";

export function PageHeaderExamples() {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border p-4 sm:p-5">
        <PageHeader
          title="Meetings"
          actions={
            <>
              <Button type="button" variant="outline">
                <Upload />
                Import
              </Button>
              <Button type="button">
                <Plus />
                New Meeting
              </Button>
            </>
          }
        />
        <div aria-hidden="true" className="h-2 rounded-sm bg-muted" />
      </div>
      <div className="rounded-lg border p-4 sm:p-5">
        <PageHeader
          title="Collections"
          actions={
            <Button type="button">
              <Plus />
              New Collection
            </Button>
          }
        />
        <div aria-hidden="true" className="h-2 rounded-sm bg-muted" />
      </div>
    </div>
  );
}

export function FavoriteExample() {
  const [selected, setSelected] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-lg border p-4 sm:p-5">
      <FavoriteButton
        selected={selected}
        onClick={() => setSelected((value) => !value)}
      />
      <p role="status" className="text-sm text-muted-foreground">
        {selected ? "Favorited" : "Default"}
      </p>
    </div>
  );
}

const toolbarStates = [
  { label: "Pending", items: ["pending", "pending"] },
  { label: "Completed", items: ["confirmed", "confirmed"] },
  { label: "No clarification", items: [] },
];

export function ToolbarExamples() {
  const [action, setAction] = useState("");
  return (
    <div className="divide-y rounded-lg border">
      {toolbarStates.map(({ label, items }) => {
        const count = items.filter((item) => item === "pending").length;
        return (
          <div key={label} className="space-y-3 p-4 sm:p-5">
            <h4 className="text-xs font-medium text-muted-foreground">
              {label}
            </h4>
            <div
              role="group"
              aria-label={label + " summary toolbar"}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="soft"
                  type="button"
                  onClick={() => setAction("Refine summary")}
                >
                  <Sparkles />
                  Refine summary
                </Button>
                {count > 0 ? (
                  <Button
                    variant="soft"
                    softTone="amber"
                    type="button"
                    aria-label={`Clarify, ${count} pending ${count === 1 ? "item" : "items"}`}
                    onClick={() => setAction("Clarify")}
                  >
                    <MessageCircleQuestion />
                    Clarify
                    <span className="rounded-sm bg-warning-soft-hover px-1.5 tabular-nums">
                      {count}
                    </span>
                  </Button>
                ) : (
                  items.length > 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="compact"
                      className="bg-muted shadow-none"
                      onClick={() => setAction("Clarify")}
                    >
                      <MessageCircleQuestion className="size-4" />
                      Clarify
                    </Button>
                  )
                )}
              </div>
              <div className="ml-auto">
                <DemoDocumentActions onSelect={setAction} />
              </div>
            </div>
          </div>
        );
      })}
      {action && (
        <p role="status" className="px-4 py-2 text-sm text-muted-foreground">
          {action} selected in the preview.
        </p>
      )}
    </div>
  );
}

const meetingCollections = ["Product & Design", "Management"];
const participants = people.slice(0, 4);

export function MetadataExamples() {
  return (
    <div className="space-y-4 rounded-lg border p-4 sm:p-5">
      <p className="text-xs text-muted-foreground">
        <time dateTime="2026-12-04T14:00:00+08:00">Dec 4, 2026 · 2:00 PM</time>{" "}
        · 45 min
      </p>
      <dl className="space-y-3">
        {["Single collection", "Multiple collections"].map((label, index) => (
          <div key={label} className="space-y-2">
            <dt className="text-xs font-medium">{label}</dt>
            <dd className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
              <div className="inline-flex items-center gap-2">
                <ParticipantAvatarGroup participants={participants} />
                <span>{participants.length} participants</span>
              </div>
              <span className="inline-flex min-w-0 items-center gap-2">
                <Separator
                  orientation="vertical"
                  className="data-[orientation=vertical]:h-3"
                />
                {index === 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <FolderClosed className="size-3.5 shrink-0" />
                    {meetingCollections[0]}
                  </span>
                ) : (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex min-w-0 items-center gap-1.5 rounded-sm hover:text-foreground focus-visible:outline-hidden focus-visible:underline focus-visible:decoration-dotted focus-visible:decoration-2 focus-visible:underline-offset-2"
                        aria-label={`Collections: ${meetingCollections[0]} +${meetingCollections.length - 1}`}
                      >
                        <FolderClosed className="size-3.5 shrink-0" />
                        <span>{meetingCollections[0]}</span>
                        <span>+{meetingCollections.length - 1}</span>
                        <ChevronDown className="size-3 shrink-0" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      sideOffset={8}
                      className="w-56 space-y-2 p-3"
                      aria-label="Collections"
                    >
                      <PopoverTitle>Collections</PopoverTitle>
                      <ul className="space-y-2">
                        {meetingCollections.map((name) => (
                          <li
                            key={name}
                            className="flex items-center gap-2 text-sm"
                          >
                            <FolderClosed className="size-4 shrink-0 text-muted-foreground" />
                            {name}
                          </li>
                        ))}
                      </ul>
                    </PopoverContent>
                  </Popover>
                )}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function MobileMeetingsExample() {
  const [filters, setFilters] = useState(defaultFilters);
  const collections = [
    { id: "research", name: "Research" },
    { id: "design", name: "Product and design reviews" },
  ];
  return (
    <div className="@container/row max-w-sm space-y-4">
      <MeetingsToolbar value={filters} change={setFilters} scoped={false} collections={collections} />
      <MeetingRowMetadata time="2:00 PM" minutes={45} collections={collections}
        avatars={<ParticipantAvatarGroup participants={participants} />} />
    </div>
  );
}
