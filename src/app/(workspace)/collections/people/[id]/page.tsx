import { MeetingsPage } from "@/components/meetings/meetings-page";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <MeetingsPage personId={(await params).id} />;
}
