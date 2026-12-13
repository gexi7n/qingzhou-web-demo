import type { ChatEvidence, ChatMessage, Meeting, Person } from "@/types";
import type { ChatPromptId } from "./i18n/chat-prompts";
import { dateBounds } from "./chat-scope";
import { summaryPreview } from "./meeting-detail";

export const evidenceKey = (ref: ChatEvidence) => JSON.stringify([ref.meetingId, ref.segmentId ?? null]);

export function globalReply(prompt: ChatPromptId | undefined, question: string, meetings: Meeting[], people: Person[], now: Date) {
  const zh = /\p{Script=Han}/u.test(question);
  const choose = (en: string, cn: string) => zh ? cn : en;
  const parts: string[] = [];
  const claims: NonNullable<ChatMessage["claimSources"]> = [];
  function paragraph(text: string, sources: ChatEvidence[] = []) {
    const block = parts.length;
    parts.push(text.replace(/\n\s*\n/g, "\n"));
    if (sources.length) claims.push({ block, sources });
  }
  const sorted = [...meetings].sort((a,b) => Date.parse(b.start) - Date.parse(a.start));
  if (prompt === "suggestion.outstandingActions" || (!prompt && ["还有哪些未完成的待办事项？", "What action items are still open?"].includes(question.trim()))) {
    paragraph(choose("### Open action items", "### 未完成的待办事项"));
    for (const meeting of sorted) {
      const items = meeting.detail?.actions.filter(item => item.meetingId === meeting.id && !item.completed && item.title.trim()) ?? [];
      if (!items.length) continue;
      paragraph("#### " + meeting.title);
      for (const item of items) {
        const owner = people.find(p => p.id === item.assigneeId)?.name;
        const details = [owner, item.dueDate].filter(Boolean).join(" · ");
        const segments = [...new Set(item.sourceSegmentIds)].filter(id => meeting.detail?.transcript.some(s => s.id === id));
        paragraph(item.title + (details ? " — " + details : "") + (zh ? "。" : "."), segments.length
          ? segments.map(segmentId => ({ meetingId: meeting.id, segmentId })) : [{ meetingId: meeting.id }]);
      }
    }
    if (!claims.length) paragraph(choose("No recorded open action items in this scope.", "此范围内没有已记录的未完成待办事项。"));
  } else if (prompt === "suggestion.thisWeek") {
    const { start, end } = dateBounds({ type: "week" }, now);
    paragraph(choose("### This week’s meetings", "### 本周会议概览"));
    for (const m of sorted.filter(m => start && end && new Date(m.start) >= start && new Date(m.start) < end)) {
      paragraph("#### " + m.title);
      paragraph(m.summary.trim() || choose("No summary recorded.", "尚无会议概述。"), [{ meetingId: m.id }]);
    }
    if (!claims.length) paragraph(choose("No meetings recorded this week.", "本周没有已记录的会议。"));
  } else if (prompt === "suggestion.recentDecisions") {
    paragraph(choose("### Decisions from recent meetings", "### 最近会议的决策"));
    for (const m of sorted.slice(0,3)) {
      paragraph("#### " + m.title);
      const lines = m.detail?.summaryDocument.split(/^#{1,6}\s+/m).find(section => /^(key decisions|核心决策|关键决策)\s*\n/i.test(section))?.split("\n").slice(1).filter(s => s.trim()) ?? [];
      if (!lines.length) paragraph(choose("No separate decision entry in the recorded summary.", "已记录的纪要没有单列决策。"), [{meetingId:m.id}]);
      for (const line of lines) {
        const ids = Array.from(line.matchAll(/\[[^\]]*\]\(#transcript-([^)]+)\)/g), match=>match[1])
          .filter(id=>m.detail?.transcript.some(s=>s.id===id));
        const prose = summaryPreview(line.replace(/\[[^\]]*\]\(#transcript-[^)]+\)/g,"")).trim();
        if (prose) paragraph(prose, ids.length ? [...new Set(ids)].map(segmentId=>({meetingId:m.id,segmentId})) : [{meetingId:m.id}]);
      }
    }
    if (!sorted.length) paragraph(choose("No meetings available.", "此范围内没有会议。"));
  } else return undefined;
  return {content:parts.join("\n\n"), claimSources:claims, referencedMeetingIds:[...new Set(claims.flatMap(c=>c.sources.map(s=>s.meetingId)))]};
}
