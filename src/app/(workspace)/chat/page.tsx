import { ChatsPage } from "@/components/chat/chats-page";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  return <ChatsPage draftKey={(await searchParams).new} />;
}
