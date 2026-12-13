import type { Metadata } from "next";
import { LocalSharedMeeting } from "@/components/meetings/local-shared-meeting";
import { SharedMeetingLayout } from "@/components/meetings/shared-meeting-layout";
import { sharedDemoSnapshot } from "@/data/shared-meeting-demo";

import { requestLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/messages";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translate(await requestLocale(), "sharedView.sharedMeetingQingzhouDemo"), robots: { index: false, follow: false } };
}

export default async function SharedMeetingDemoPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string | string[] }>;
}) {
  const { sample = "summary" } = await searchParams;
  return sample === "local" ? <LocalSharedMeeting /> :
    <SharedMeetingLayout meeting={typeof sample === "string" ? sharedDemoSnapshot(sample) : null} />;
}
