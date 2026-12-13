"use client";

import { useLocale } from "@/providers/locale";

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
  const { t } = useLocale();
  return (
    <div className="space-y-3">
      <div className="rounded-lg border p-4 sm:p-5">
        <PageHeader
          title={t("nav.meetings")}
          actions={
            <>
              <Button type="button" variant="outline">
                <Upload />
                {t("list.import")}
              </Button>
              <Button type="button">
                <Plus />
                {t("list.create")}
              </Button>
            </>
          }
        />
        <div aria-hidden="true" className="h-2 rounded-sm bg-muted" />
      </div>
      <div className="rounded-lg border p-4 sm:p-5">
        <PageHeader
          title={t("nav.collections")}
          actions={
            <Button type="button">
              <Plus />
              {t("collections.newCollection")}
            </Button>
          }
        />
        <div aria-hidden="true" className="h-2 rounded-sm bg-muted" />
      </div>
    </div>
  );
}

export function FavoriteExample() {
  const { t } = useLocale();
  const [selected, setSelected] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-lg border p-4 sm:p-5">
      <FavoriteButton
        selected={selected}
        onClick={() => setSelected((value) => !value)}
      />
      <p role="status" className="text-sm text-muted-foreground">
        {selected ? t("gallery.favorited") : t("gallery.default")}
      </p>
    </div>
  );
}

export function ToolbarExamples() {
  const { t } = useLocale();
  const toolbarStates = [
    { label: t("gallery.pending"), items: ["pending", "pending"] },
    { label: t("status.completed"), items: ["confirmed", "confirmed"] },
    { label: t("gallery.noClarification"), items: [] },
  ];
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
              aria-label={t("gallery.toolbarLabel", { label })}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="soft"
                  type="button"
                  onClick={() => setAction(t("assistant.refineSummary"))}
                >
                  <Sparkles />
                  {t("assistant.refineSummary")}
                </Button>
                {count > 0 ? (
                  <Button
                    variant="soft"
                    softTone="amber"
                    type="button"
                    aria-label={t(count === 1 ? "detail.clarifyOne" : "detail.clarifyOther", { count })}
                    onClick={() => setAction(t("assistant.clarify"))}
                  >
                    <MessageCircleQuestion />
                    {t("assistant.clarify")}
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
                      onClick={() => setAction(t("assistant.clarify"))}
                    >
                      <MessageCircleQuestion className="size-4" />
                      {t("assistant.clarify")}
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
          {action} {t("gallery.selectedInThePreview")}
        </p>
      )}
    </div>
  );
}

const meetingCollections = ["Product & Design", "Management"];
const participants = people.slice(0, 4);

export function MetadataExamples() {
  const { t } = useLocale();
  return (
    <div className="space-y-4 rounded-lg border p-4 sm:p-5">
      <p className="text-xs text-muted-foreground">
        <time dateTime="2026-12-04T14:00:00+08:00">Dec 4, 2026 · 2:00 PM</time>{" "}
        · 45 min
      </p>
      <dl className="space-y-3">
        {[t("gallery.singleCollection"), t("gallery.multipleCollections")].map((label, index) => (
          <div key={label} className="space-y-2">
            <dt className="text-xs font-medium">{label}</dt>
            <dd className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
              <div className="inline-flex items-center gap-2">
                <ParticipantAvatarGroup participants={participants} />
                <span>{participants.length} {t("gallery.participants")}</span>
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
                        aria-label={t("detail.collectionOverflow", { name: meetingCollections[0], count: meetingCollections.length - 1 })}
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
                      aria-label={t("nav.collections")}
                    >
                      <PopoverTitle>{t("nav.collections")}</PopoverTitle>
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
