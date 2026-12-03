import { MeetingDetail } from "@/components/meetings/meeting-detail";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <MeetingDetail id={(await params).id} />;
}
