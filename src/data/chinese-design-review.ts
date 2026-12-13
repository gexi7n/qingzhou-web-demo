import type { Meeting, WorkspaceV2 } from "../types";
import type { MeetingDetailRecord } from "../types/meeting-detail";

export const chineseReviewId = "qz-cn-review-v1";
const start = "2026-12-09T14:00:00+08:00";
const id = (kind: string, n: number) => chineseReviewId + "-" + kind + "-" + n;
const names = ["林澈", "许知遥", "周亦辰", "沈禾"];
const lines: [number, number, string][] = [
  [0, 0, "今天用 45 分钟把试点范围定下来。我们先看一场中文会议能不能在英文界面找到原话，再看 AI 写的纪要能不能安全地改。"],
  [248, 1, "我用 358 px 宽的屏幕试过，中英混排标题会折行。别靠缩字号解决，我来整理长标题、数字加单位和行尾引用的对照样张。"],
  [368, 2, "界面语言和会议数据要分开。Cookie 只保存界面偏好，切到 English 也不能翻译用户输入。我负责比对切换前后的记录和 ID。"],
  [602, 0, "范围就定这三步：读纪要、点来源、回到原位置。AI 的新版纪要先审阅，再决定是否应用。我来写这三步的验收脚本。"],
  [907, 3, "邀请先控制在 8 人。大家说的 RC 是 release candidate，还是这次的 rehearsal check？我先记作待澄清，别把缩写写成已确认结论。"],
  [1240, 1, "字体要同时看 PM、中文标点和 4.3 / 5 这些数字。英文 UI 下也要测中文，不然容易漏掉回退问题。"],
  [1558, 2, "AI 的输出先走本地 mock，每条判断都能回到对应转写。导出选 Markdown 或纯文本。我会验证中文文件、时间戳以及未选内容不会带出去。"],
  [1890, 3, "12 月 18 日只是演练窗口，试点发布日期还没定。我负责收齐 QA 结果再约评审，请不要先发邀请。"],
  [2315, 0, "所以这次不联外部 LLM，也不承诺发布日期。前面的三步全部通过，再决定要不要扩大人群。"],
  [2580, 3, "我核对一下：产品写脚本，设计交样张，研发做数据比对和导出检查。五项工作都先按 12 月 17 日交付。我汇总证据，下一次评审再决定是否邀请。"],
];
const tasks: [number, number, string][] = [
  [3, 0, "编写从会议纪要跳到来源引用并返回原位置的试点验收脚本"],
  [1, 1, "整理窄屏长标题、中英混排、数字与单位以及行尾来源引用的对照样张"],
  [2, 2, "比对语言切换前后的会议正文、用户输入和稳定 ID"],
  [6, 2, "核验 Markdown 与纯文本导出的中文编码、来源时码和选中范围"],
  [7, 3, "汇总 QA 证据并安排演练窗口，等待评审后再邀请试点成员"],
];
function citation(n: number) {
  const s = lines[n][0];
  return "[" + Math.floor(s / 60) + ":" + String(s % 60).padStart(2,"0") + "](#transcript-" + id("s", n) + ")";
}
function makeMeeting(): Meeting {
  const summary = "团队同意用中文会议检验双语界面的来源回溯和 AI 纪要审阅，先完成演练，再决定是否邀请 8 人试点。";
  const detail: MeetingDetailRecord = {
    summaryDocument: [
      "## 概述\n" + summary + " " + citation(0),
      "## 目标\n在英文界面保留中文原文与 ID，检查 358 px 宽度下的阅读体验。 " + citation(1) + " " + citation(2),
      "## 核心决策\n- 先验收读纪要、查来源、返回原位。新版纪要须先审阅。 " + citation(3) + "\n- 本轮只用本地 mock。 " + citation(8),
      "## 讨论\n混排样张包含 PM、中文标点及 4.3 / 5；文件导出核对时间戳和内容范围。 " + citation(5) + " " + citation(6),
      "## 待确认\nRC 的含义及正式邀请日期尚待确认。12 月 18 日仅为演练窗口。 " + citation(4) + " " + citation(7),
      "## 后续\n" + tasks.map(([n, owner, title]) => "- " + names[owner] + "：" + title + " " + citation(n)).join("\n"),
    ].join("\n\n"),
    summaryRevision: 1, transcriptRevision: 1, summarySourceTranscriptRevision: 1,
    speakers: names.map((_, n) => ({ id: id("sp",n), personId: id("p",n) })),
    transcript: lines.map(([seconds,who,text], n) => ({ id: id("s",n), speakerId: id("sp",who), startSeconds: seconds, endSeconds: lines[n+1]?.[0] ?? 2700, text })),
    actions: tasks.map(([n,owner,title], i) => ({ id: id("a",i), meetingId: chineseReviewId, title, assigneeId: id("p",owner), dueDate: "2026-12-17", completed: false, sourceSegmentIds: [id("s",n)] })),
    health: { source: "demo", scores: [4.3,3.8,4.1], assessment: "验收路径和五项分工已明确；RC 的含义与邀请日期仍有分歧。评分为演示评估。" },
    reports: [
      { consultantId:"lisa", title:"试点范围与投入判断", content:"## 判断\n先验证三步阅读路径比扩大邀请更符合本轮目标。 " + citation(3) + "\n\n建议以演练结果作为扩大试点的依据。 " + citation(8) },
      { consultantId:"tony", title:"交付依赖与日期风险", content:"## 判断\n导出边界和中文编码需要单独核验。 " + citation(6) + "\n\n12 月 18 日是演练窗口，仍需 QA 汇总后决定邀请时间。 " + citation(7) },
    ].map((report,n) => ({...report,id:id("r",n),meetingId:chineseReviewId,createdAt:"2026-12-09T14:45:00+08:00",status:"ready"})),
    clarifications: [
      { id:id("q",0), type:"term", originalValue:"RC", suggestedValues:["release candidate（候选版本）","rehearsal check（演练检查）"], sourceSegmentIds:[id("s",4)],status:"pending" },
      { id:id("q",1), type:"decision", originalValue:"12 月 18 日的安排",suggestedValues:["仅安排演练，正式邀请待评审后决定"],sourceSegmentIds:[id("s",7)],status:"pending" },
    ],
  };
  return { id:chineseReviewId,title:"Qingzhou Web 产品设计评审",start,minutes:45,participants:names.map((_,n)=>id("p",n)),summary,detail,status:"Needs Clarification",isFavorite:false,entityIds:[] };
}

export function withChineseReview(data: WorkspaceV2): WorkspaceV2 {
  if (data.chineseReviewSeeded) return data;
  const people = names.map((name,n)=>({ id:id("p",n),name,tone:n,aliases:[],avatar:null,mergedIntoId:null,createdAt:start,updatedAt:start }));
  const collections = ["双语产品设计","试点交付"].map((name,n)=>({id:id("c",n),name,tone:n,description:"",coverType:"preset" as const,cover:"preset-"+n,createdAt:start,updatedAt:start}));
  if (data.meetings.some(m=>m.id===chineseReviewId) || people.some(p=>data.people.some(old=>old.id===p.id)) || collections.some(c=>data.collections.some(old=>old.id===c.id))) return data;
  return {...data,chineseReviewSeeded:true, meetings:[...data.meetings,makeMeeting()],people:[...data.people,...people],collections:[...data.collections,...collections],memberships:[...data.memberships,...collections.map(c=>({meetingId:chineseReviewId,collectionId:c.id,addedAt:start}))]};
}
