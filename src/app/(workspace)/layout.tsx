import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accessCookie, validSession } from "@/lib/access";
import { WorkspaceProvider } from "@/providers/workspace";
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
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}
