import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accessCookie, validSession } from "@/lib/access";
import { WorkspaceProvider } from "@/providers/workspace";
import ChatLayout from "@/components/chat/chat-layout";
import { AppShell } from "@/components/layout/app-shell";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!validSession((await cookies()).get(accessCookie)?.value))
    redirect("/login");
  return (
    <WorkspaceProvider>
      <ChatLayout><AppShell>{children}</AppShell></ChatLayout>
    </WorkspaceProvider>
  );
}
