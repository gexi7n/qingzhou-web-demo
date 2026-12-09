import type { Metadata } from "next";
import { LocalSharedMeeting } from "@/components/meetings/local-shared-meeting";
import { SharedMeetingLayout } from "@/components/meetings/shared-meeting-layout";
import { sharedDemoSnapshot } from "@/data/shared-meeting-demo";

export const metadata: Metadata = {
  title: "Shared meeting · Qingzhou Demo",
  robots: { index: false, follow: false },
};

export default async function SharedMeetingDemoPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string | string[] }>;
}) {
  const { sample = "summary" } = await searchParams;
  return sample === "local" ? <LocalSharedMeeting /> :
    <SharedMeetingLayout meeting={typeof sample === "string" ? sharedDemoSnapshot(sample) : null} />;
}
