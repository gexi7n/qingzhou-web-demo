import { chineseReviewId } from "../data/chinese-design-review";
import { defaultMeetingDetail } from "@/data/meeting-detail";
import { preserveSummaryReferences } from "./summary-proposal";
import type { Meeting, MeetingIntent } from "@/types";

export type { MeetingIntent } from "@/types";

function isChineseReview(meeting: Meeting) {
  return meeting.id === chineseReviewId && meeting.detail?.transcript.some(segment => segment.id === chineseReviewId + "-s-0");
}

export function clarificationReply(meeting: Meeting) {
  const detail = meeting.detail ?? defaultMeetingDetail(meeting);
  const confirmed = detail.clarifications.filter(item => item.status === "confirmed" && item.answer?.trim());
  if (!confirmed.length) throw new Error("No confirmed clarifications");
  const plain = (value: string) => value.replace(/\s+/g, " ").replace(/[\\`*_{}\[\]()<>#+!|]/g, "\\$&");
  const lines = confirmed.map(item => "- **" + plain(item.originalValue) + "** — " + plain(item.answer ?? ""));
  return {
    content: isChineseReview(meeting) ? "已根据确认的答案生成新版纪要，请查看修改。" : "I prepared a revised summary using the confirmed clarification answers.",
    summaryProposal: detail.summaryDocument.trimEnd() + (isChineseReview(meeting) ? "\n\n## 已确认的澄清答案\n" : "\n\n## Confirmed clarification answers\n") + lines.join("\n"),
    summaryProposalChanges: confirmed.length >= 2
      ? confirmed.slice(0, 3).map(item => item.originalValue + ": " + item.answer)
      : [confirmed[0].originalValue + ": " + confirmed[0].answer, isChineseReview(meeting) ? "保留当前纪要及来源引用。" : "Kept the existing summary and its source references."],
  };
}

export function meetingReply(
  meeting: Meeting,
  question: string,
  intent: MeetingIntent,
) {
  const detail = meeting.detail ?? defaultMeetingDetail(meeting);
  if (intent === "ask" && ["还有哪些未完成的待办事项？", "What action items are still open?"].includes(question.trim())) {
    const open = detail.actions.filter(item => item.meetingId === meeting.id && !item.completed && item.title.trim());
    const ids = new Set(open.flatMap(item => item.sourceSegmentIds));
    return {
      content: open.map(item => "- " + item.title).join("\n") || (question.includes("待办") ? "此范围内没有已记录的未完成待办事项。" : "No recorded open action items in this scope."),
      referencedSegments: detail.transcript.filter(segment => ids.has(segment.id)).map(segment => ({meetingId: meeting.id, segmentId: segment.id})),
    };
  }
  if (isChineseReview(meeting)) {
    const prompt = question.trim().replace(/[。？！?!.]+$/u, "");
    const decisions = ["本次会议有哪些核心决策", "What were the key decisions"].includes(prompt);
    const actions = ["有哪些待办事项", "What are the follow-up actions"].includes(prompt);
    const pending = ["哪些问题尚未达成一致", "Which points needed more discussion"].includes(prompt);
    const brief = ["将纪要整理成管理层汇报", "Rewrite as an executive brief"].includes(prompt);
    const concise = ["精简会议纪要", "Make it more concise", "Make the summary more concise"].includes(prompt);
    const clarify = prompt === "澄清后生成新版纪要";
    const sources = actions ? detail.actions.flatMap(a => a.sourceSegmentIds)
      : (pending || clarify ? [4, 7] : [3, 8]).map(n => chineseReviewId + "-s-" + n);
    const referencedSegments = [...new Set(sources)].filter(id => detail.transcript.some(s => s.id === id))
      .map(segmentId => ({ meetingId: meeting.id, segmentId }));
    if (intent === "ask" && (brief || concise || clarify)) {
      return {content: clarify ? "请打开本次会议的「澄清」，确认答案后生成新版纪要。" : "请打开本次会议的「定制纪要」，生成并审阅新版纪要。", referencedSegments: []};
    }
    if (clarify && detail.clarifications.some(q => q.status === "confirmed" && q.answer?.trim())) {
      return { ...clarificationReply(meeting), referencedSegments };
    }
    if (!clarify && (brief || concise || intent === "refine-summary")) {
      const decision = detail.summaryDocument.split("## 核心决策\n")[1]?.split("\n## ")[0]?.trim() || meeting.summary;
      const body = brief ? "## 管理层汇报\n" + meeting.summary + "\n\n" + decision + "\n\n## 交付跟进\n" + detail.actions.map(a => "- " + a.title).join("\n")
        : "## 纪要精简版\n" + decision;
      const refs = [...new Set(detail.summaryDocument.match(/\[[^\]\n]+\]\(#(?:transcript|action)-[^\s)]+\)/g) ?? [])].filter(ref => !body.includes(ref));
      return { content: "新版纪要已准备好，请查看修改。", summaryProposal: body + (refs.length ? "\n\n## 来源引用\n" + refs.join(" · ") : ""), summaryProposalChanges: [brief ? "按管理层关注的决策与交付整理。" : "提炼核心决策。", "保留原有来源引用。"], referencedSegments };
    }
    const content = clarify ? "请先在澄清卡中确认至少一个答案，再生成新版纪要。"
      : actions ? detail.actions.map(a=>"- " + a.title).join("\n")
      : pending ? detail.clarifications.filter(q=>q.status!=="confirmed").map(q=>"- " + q.originalValue).join("\n") || "两个问题均已确认。"
      : decisions ? "先验证读纪要、查来源、返回原位；新版纪要须先审阅，本轮只使用本地 mock，试点邀请等待验收。" : meeting.summary;
    return { content, referencedSegments, summaryProposal: undefined, summaryProposalChanges: undefined };
  }
  const matches = detail.transcript.filter((line) =>
    question
      .toLowerCase()
      .split(/\W+/)
      .some(
        (word) => word.length > 4 && line.text.toLowerCase().includes(word),
      ),
  );
  const sources = (matches.length ? matches : detail.transcript).slice(0, 2);
  const actionText = detail.actions
    .map((item) => "- " + item.title + (item.completed ? " (Complete)" : ""))
    .join("\n");
  const decisions = detail.summaryDocument
    .match(/## Key decisions\n([\s\S]*?)(?=\n## |$)/i)?.[1]
    ?.trim();
  const compact = detail.summaryDocument
    .split("\n")
    .filter((line) => line.trim() && !/^#/.test(line))
    .slice(0, 4)
    .join("\n");
  let content = meeting.summary;
  if (/follow.up|action item|outstanding/i.test(question))
    content = actionText || "This meeting has no recorded action items.";
  else if (/decision/i.test(question)) content = decisions || meeting.summary;
  else if (/concise/i.test(question)) content = compact || meeting.summary;
  else if (/brief|executive/i.test(question))
    content = meeting.summary + (decisions ? "\n\n" + decisions : "");
  else if (matches.length)
    content = matches
      .slice(0, 2)
      .map((line) => line.text)
      .join("\n\n");
  const format = /email/i.test(question) ? "Follow-up email"
    : /decision|next steps|action/i.test(question) ? "Decisions and next steps"
    : /brief|executive/i.test(question) ? "Executive brief" : "Meeting highlights";
  const takeaways = /brief|email|decision|next steps/i.test(question) ? decisions || compact : compact;
  const body = "## " + format + "\n" +
    (format === "Follow-up email" ? "Hi team,\n\nHere is the follow-up from **" + meeting.title + "**.\n\n" : "") +
    (takeaways || meeting.summary) +
    (format !== "Meeting highlights" && actionText ? "\n\n## Follow-up actions\n" + actionText : "") +
    (format === "Follow-up email" ? "\n\nThanks, everyone." : "");
  const proposal = intent === "refine-summary" ? preserveSummaryReferences(body, detail.summaryDocument) : undefined;
  return {
    content: proposal ? "I prepared a revised summary for your review." : content,
    summaryProposal: proposal,
    summaryProposalChanges: proposal ? [
      "Reorganized the summary as " + (format === "Meeting highlights" ? "meeting highlights" : "a " + format.toLowerCase()) + ".",
      format !== "Meeting highlights" && actionText
        ? "Grouped the meeting’s recorded follow-up actions."
        : "Focused the draft on key points from the saved summary.",
    ] : undefined,
    referencedSegments: sources.map((line) => ({
      meetingId: meeting.id,
      segmentId: line.id,
    })),
  };
}
