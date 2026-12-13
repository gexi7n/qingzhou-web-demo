"use client";

import { useLocale } from "@/providers/locale";
import { SharedTryLabel } from "./shared-try-label";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import logo from "@/app/icon.png";
import { PageContainer } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { SharedMeetingContent, SharedMeetingUnavailable } from "./shared-meeting-content";
import { SharedMeetingMetadata } from "./shared-meeting-metadata";
import { sharedMeetingViews, type SharedMeetingSnapshot } from "@/lib/shared-meeting";

export function SharedMeetingHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-[900px] items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <div className="flex items-center gap-2 font-semibold">
          <Image src={logo} width={24} height={24} alt="" className="rounded-md" />
          Qingzhou
        </div>
        <Button asChild size="compact">
          <a href="https://qingzhouapp.cn/" target="_blank" rel="noopener noreferrer">
            <SharedTryLabel /> <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </Button>
      </div>
    </header>
  );
}

export function SharedMeetingLayout({ meeting }: { meeting: SharedMeetingSnapshot | null }) {
  const { t } = useLocale();
  const available = meeting && sharedMeetingViews(meeting).length > 0 ? meeting : null;
  return (
    <>
      <SharedMeetingHeader />
      <main>
        <PageContainer layout="document">
          {available ? (
            <>
              <header className="mb-6 space-y-2">
                <h1 className="text-[28px] leading-9 font-semibold tracking-tight [overflow-wrap:anywhere]">{available.title}</h1>
                <SharedMeetingMetadata start={available.start} minutes={available.minutes} />
              </header>
              <SharedMeetingContent meeting={available} />
            </>
          ) : <SharedMeetingUnavailable />}
          <footer className="mt-12 space-y-1 border-t pt-5 text-sm text-muted-foreground">
            <p className="font-medium">{t("sharedView.createdWithQingzhou")}</p>
            <p>{t("sharedView.turnYourMeetingsIntoNotesYouCan")}</p>
          </footer>
        </PageContainer>
      </main>
    </>
  );
}
