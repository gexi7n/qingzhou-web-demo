"use client";
import Link from "next/link";
import { useLocale } from "@/providers/locale";
import { AssistantMessageAuthor, UserMessage } from "@/components/chat/chat-content";
import { DocumentContent } from "@/components/shared/document-editor/document-content";
import { prepareReadingDocument } from "@/components/shared/document-editor/markdown";

export function GlobalResponseExample() {
  const {t}=useLocale();
  const doc=prepareReadingDocument("### "+t("chat.sourceMeeting")+"\n\n"+t("chat.newHint"));
  return <div className="max-w-[800px] space-y-3">
    <UserMessage global content={t("suggestion.recentDecisions")}/>
    <AssistantMessageAuthor/>
    {doc && <DocumentContent document={doc} answer={{}}/>}
    <Link href="/chat?new=1" className="text-sm underline">{t("nav.aiChats")}</Link>
  </div>;
}
