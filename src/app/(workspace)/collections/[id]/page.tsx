import { MeetingsPage } from "@/components/meetings/meetings-page";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MeetingsPage key={id} collectionId={id} />;
}
