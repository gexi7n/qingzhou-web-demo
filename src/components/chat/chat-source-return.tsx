"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChatEvidence, Meeting } from "@/types";
import { useChatHistory } from "./chat-layout";
import { useWorkspace } from "@/providers/workspace";
import { useLocale } from "@/providers/locale";
import { Button } from "@/components/ui/button";

export type ChatSourceVisit = {
  token: string; conversationId: string; messageId: string; source: ChatEvidence;
  listPath?: string; triggerId: string; scrollTop: number; expanded: boolean;
};

export function ChatSourceReturn({meeting}: {meeting: Meeting}) {
  const router = useRouter();
  const query = useSearchParams();
  const {visit} = useChatHistory();
  const {data} = useWorkspace();
  const {t} = useLocale();
  if (!visit || query.get("chatVisit") !== visit.token || visit.source.meetingId !== meeting.id) return null;
  if (visit.source.segmentId && (!meeting.detail?.transcript.some(s=>s.id===visit.source.segmentId) ||
      query.get("source") !== visit.source.segmentId || query.get("tab") !== "transcript")) return null;
  const origin = data.conversations.find(c=>c.id===visit.conversationId);
  if (!origin?.messages.some(m=>m.id===visit.messageId)) return null;
  return <Button asChild size="sm" variant="ghost" className="mb-2"><Link href={visit.listPath ?? "/chat/"+encodeURIComponent(origin.id)} onNavigate={event=>{ event.preventDefault(); router.back(); }}>{t("chat.returnSource")}</Link></Button>;
}
