import { redirect } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  redirect("/collections/" + encodeURIComponent((await params).id));
}
