"use client";

import { useLocale } from "@/providers/locale";

import Link from "next/link";
import { SunMoon } from "lucide-react";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ColorTokens, SpacingAndRadius, Typography } from "./foundations";
import { ClarificationExample } from "./clarification-example";
import { SummaryProposalExample } from "./summary-proposal-example";
import { PeopleExample } from "@/components/collections/people";
import { MembershipExample } from "@/components/collections/membership-dialog";
import { CollectionDetailExample } from "@/components/collections/collection-detail";
import { CollectionsExample } from "@/components/collections/collections-page";
import { GlobalResponseExample } from "./global-response-example";
import { GlobalComposerExample, MeetingAssistantExample } from "./meeting-assistant-example";
import { ShareDialogExample, SharedMeetingExample } from "./share-dialog-example";
import { ExportDialogExample } from "./export-dialog-example";
import {
  ActionItemsExample,
  AudioPlayerExample,
  AvatarExamples,
  BadgeExamples,
  ButtonExamples,
  ConsultantAvatarExample,
  ConsultantReportsExample,
  ConsultantReportDetailExample,
  ConsultantReportGenerationExample,
  ConsultantSelectorExample,
  IconActionExamples,
  InsightsExample,
  MeetingHealthStatesExample,
  NarrowMeetingHealthExample,
  SourceCitationExample,
  SummaryDocumentExample,
  TabExample,
  TranscriptEditingExample,
  TranscriptSegmentExamples,
} from "./examples";
import {
  FavoriteExample,
  MetadataExamples,
  MobileMeetingsExample,
  PageHeaderExamples,
  ToolbarExamples,
} from "./patterns";

const categories = [
  {
    title: "gallery.foundations",
    sections: [
      { id: "colors", title: "gallery.colors", Example: ColorTokens },
      { id: "typography", title: "gallery.typography", Example: Typography },
      {
        id: "spacing-and-radius",
        title: "gallery.spacingRadius",
        Example: SpacingAndRadius,
      },
    ],
  },
  {
    title: "gallery.components",
    sections: [
      { id: "buttons", title: "gallery.buttons", Example: ButtonExamples },
      {
        id: "icon-actions",
        title: "gallery.iconActions",
        Example: IconActionExamples,
      },
      { id: "avatars", title: "gallery.avatars", Example: AvatarExamples },
      { id: "consultant-avatars", title: "gallery.consultantAvatars", Example: ConsultantAvatarExample },
      { id: "badges", title: "gallery.badges", Example: BadgeExamples },
      { id: "action-items", title: "detail.meetingActionItems", Example: ActionItemsExample },
      { id: "source-citations", title: "gallery.sourceCitations", Example: SourceCitationExample },
      { id: "tabs", title: "gallery.tabs", Example: TabExample },
      {
        id: "audio-player",
        title: "gallery.audioPlayer",
        Example: AudioPlayerExample,
      },
      {
        id: "transcript-segments",
        title: "gallery.transcriptSegments",
        Example: TranscriptSegmentExamples,
      },
    ],
  },
  {
    title: "gallery.productPatterns",
    sections: [
      { id: "summary-document-editor", title: "gallery.summaryDocumentEditor", Example: SummaryDocumentExample },
      { id: "meeting-insights", title: "gallery.meetingInsights", Example: InsightsExample },
      { id: "people-directory", title: "nav.people", Example: PeopleExample },
      { id: "collection-membership", title: "membership.addMeetings", Example: MembershipExample },
      { id: "collection-detail", title: "nav.collections", Example: CollectionDetailExample },
      { id: "collections-overview", title: "nav.collections", Example: CollectionsExample },
      { id: "global-response", title: "chat.response", Example: GlobalResponseExample },
      { id: "global-chat-composer", title: "chat.allMeetings", Example: GlobalComposerExample },
      { id: "meeting-ai-assistant", title: "assistant.panel", Example: MeetingAssistantExample },
      { id: "clarification", title: "clarification.meeting", Example: ClarificationExample },
      { id: "summary-proposal", title: "gallery.summaryProposalAndReview", Example: SummaryProposalExample },
      { id: "share-dialog", title: "gallery.meetingShareDialog", Example: ShareDialogExample },
      { id: "shared-meeting", title: "gallery.sharedMeeting", Example: SharedMeetingExample },
      { id: "export-dialog", title: "gallery.meetingAndDocumentExport", Example: ExportDialogExample },
      { id: "consultant-report-management", title: "gallery.consultantReportManagement", Example: ConsultantReportsExample },
      { id: "consultant-report-detail", title: "detail.consultantReportDetail", Example: ConsultantReportDetailExample },
      { id: "consultant-report-generation", title: "gallery.consultantReportGeneration", Example: ConsultantReportGenerationExample },
      { id: "consultant-selector", title: "gallery.consultantSelector", Example: ConsultantSelectorExample },
      { id: "meeting-health-narrow", title: "gallery.meetingHealthAtNarrowWidths", Example: NarrowMeetingHealthExample },
      { id: "meeting-health-states", title: "gallery.meetingHealthStates", Example: MeetingHealthStatesExample },
      {
        id: "transcript-editing",
        title: "gallery.transcriptEditing",
        Example: TranscriptEditingExample,
      },
      { id: "mobile-meetings", title: "gallery.mobileMeetingFiltersAndMetadata", Example: MobileMeetingsExample },
      { id: "page-header", title: "gallery.pageHeader", Example: PageHeaderExamples },
      { id: "favorite", title: "gallery.favoriteButton", Example: FavoriteExample },
      {
        id: "summary-toolbar",
        title: "detail.summaryToolbar",
        Example: ToolbarExamples,
      },
      {
        id: "meeting-metadata",
        title: "gallery.meetingMetadata",
        Example: MetadataExamples,
      },
    ],
  },
] as const;

function ExampleSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-20 space-y-4"
      aria-labelledby={id + "-title"}
    >
      <h3 id={id + "-title"} className="text-lg font-semibold tracking-tight">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function DesignSystemGallery() {
  const { t } = useLocale();
  const { theme, setTheme } = useTheme();
  return (
    <TooltipProvider>
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">Qingzhou</span>
            <span aria-hidden="true" className="text-muted-foreground">
              /
            </span>
            <h1 className="font-medium">{t("gallery.designSystem")}</h1>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="compact" variant="outline">
                <SunMoon />
                {t("theme.title")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={theme ?? "system"}
                onValueChange={setTheme}
              >
                <DropdownMenuRadioItem value="light">
                  {t("theme.light")}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">{t("theme.dark")}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">
                  {t("theme.system")}
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-16 sm:px-6 md:grid-cols-[11rem_minmax(0,1fr)] lg:gap-12 lg:px-8">
        <nav
          aria-label={t("gallery.designSystemSections")}
          className="flex flex-wrap gap-x-8 gap-y-4 border-b pb-5 text-sm md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)] md:flex-col md:flex-nowrap md:self-start md:overflow-y-auto md:border-0 md:pb-0"
        >
          <Link href="/design-system/typography" prefetch={false} className="font-medium text-foreground hover:underline">{t("gallery.bilingualTypography")}</Link>
          {categories.map(({ title, sections }) => (
            <div key={title} className="space-y-2">
              <p className="font-semibold">{t(title)}</p>
              <ul className="space-y-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={"#" + section.id}
                      className="inline-flex rounded-sm py-0.5 text-muted-foreground hover:text-foreground hover:underline"
                    >
                      {t(section.title)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <main className="min-w-0 space-y-12">
          {categories.map(({ title, sections }) => (
            <section key={title} className="space-y-8">
              <h2 className="border-b pb-3 text-2xl leading-8 font-semibold tracking-tight">
                {t(title)}
              </h2>
              {sections.map(({ id, title, Example }) => (
                <ExampleSection key={id} id={id} title={t(title)}>
                  <Example />
                </ExampleSection>
              ))}
            </section>
          ))}
        </main>
      </div>
    </TooltipProvider>
  );
}
