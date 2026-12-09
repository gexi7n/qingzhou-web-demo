"use client";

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
import { MeetingAssistantExample } from "./meeting-assistant-example";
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
    title: "Foundations",
    sections: [
      { id: "colors", title: "Colors", Example: ColorTokens },
      { id: "typography", title: "Typography", Example: Typography },
      {
        id: "spacing-and-radius",
        title: "Spacing & radius",
        Example: SpacingAndRadius,
      },
    ],
  },
  {
    title: "Components",
    sections: [
      { id: "buttons", title: "Buttons", Example: ButtonExamples },
      {
        id: "icon-actions",
        title: "Icon actions",
        Example: IconActionExamples,
      },
      { id: "avatars", title: "Avatars", Example: AvatarExamples },
      { id: "consultant-avatars", title: "Consultant avatars", Example: ConsultantAvatarExample },
      { id: "badges", title: "Badges", Example: BadgeExamples },
      { id: "action-items", title: "Meeting action items", Example: ActionItemsExample },
      { id: "source-citations", title: "Source citations", Example: SourceCitationExample },
      { id: "tabs", title: "Tabs", Example: TabExample },
      {
        id: "audio-player",
        title: "Audio player",
        Example: AudioPlayerExample,
      },
      {
        id: "transcript-segments",
        title: "Transcript segments",
        Example: TranscriptSegmentExamples,
      },
    ],
  },
  {
    title: "Product patterns",
    sections: [
      { id: "summary-document-editor", title: "Summary document editor", Example: SummaryDocumentExample },
      { id: "meeting-insights", title: "Meeting insights", Example: InsightsExample },
      { id: "meeting-ai-assistant", title: "Meeting AI Assistant", Example: MeetingAssistantExample },
      { id: "clarification", title: "Meeting clarification", Example: ClarificationExample },
      { id: "summary-proposal", title: "Summary proposal and review", Example: SummaryProposalExample },
      { id: "share-dialog", title: "Meeting share dialog", Example: ShareDialogExample },
      { id: "shared-meeting", title: "Shared meeting", Example: SharedMeetingExample },
      { id: "export-dialog", title: "Meeting and document export", Example: ExportDialogExample },
      { id: "consultant-report-management", title: "Consultant report management", Example: ConsultantReportsExample },
      { id: "consultant-report-detail", title: "Consultant report detail", Example: ConsultantReportDetailExample },
      { id: "consultant-report-generation", title: "Consultant report generation", Example: ConsultantReportGenerationExample },
      { id: "consultant-selector", title: "Consultant selector", Example: ConsultantSelectorExample },
      { id: "meeting-health-narrow", title: "Meeting health at narrow widths", Example: NarrowMeetingHealthExample },
      { id: "meeting-health-states", title: "Meeting health states", Example: MeetingHealthStatesExample },
      {
        id: "transcript-editing",
        title: "Transcript editing",
        Example: TranscriptEditingExample,
      },
      { id: "mobile-meetings", title: "Mobile meeting filters and metadata", Example: MobileMeetingsExample },
      { id: "page-header", title: "Page header", Example: PageHeaderExamples },
      { id: "favorite", title: "Favorite button", Example: FavoriteExample },
      {
        id: "summary-toolbar",
        title: "Summary toolbar",
        Example: ToolbarExamples,
      },
      {
        id: "meeting-metadata",
        title: "Meeting metadata",
        Example: MetadataExamples,
      },
    ],
  },
];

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
            <h1 className="font-medium">Design System</h1>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="compact" variant="outline">
                <SunMoon />
                Appearance
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={theme ?? "system"}
                onValueChange={setTheme}
              >
                <DropdownMenuRadioItem value="light">
                  Light
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">
                  System
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-16 sm:px-6 md:grid-cols-[11rem_minmax(0,1fr)] lg:gap-12 lg:px-8">
        <nav
          aria-label="Design system sections"
          className="flex flex-wrap gap-x-8 gap-y-4 border-b pb-5 text-sm md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)] md:flex-col md:flex-nowrap md:self-start md:overflow-y-auto md:border-0 md:pb-0"
        >
          {categories.map(({ title, sections }) => (
            <div key={title} className="space-y-2">
              <p className="font-semibold">{title}</p>
              <ul className="space-y-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={"#" + section.id}
                      className="inline-flex rounded-sm py-0.5 text-muted-foreground hover:text-foreground hover:underline"
                    >
                      {section.title}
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
                {title}
              </h2>
              {sections.map(({ id, title, Example }) => (
                <ExampleSection key={id} id={id} title={title}>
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
