import { ChatsPage } from "@/components/chat/chats-page";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <ChatsPage id={(await params).id} />;
}
