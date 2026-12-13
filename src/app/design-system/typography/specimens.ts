export const specimens = {
  mixed: {
    title: "第四季度 Qingzhou Web Demo 产品设计评审与跨团队交付计划",
    meta: "2026年12月10日 · 21:40 · 270 min · 6 位参会人",
    summary: "Meeting Summary · 会议纪要",
    paragraph: "团队决定在 Q4 保留 API v2，并将 P95 延迟目标设为 120 ms。上线前，陈思远会复核 12.5% 的抽样结果。",
    transcript: "Transcript · 逐字稿",
    quote: "陈思远：“P95 的统计区间覆盖重试吗？请在下一版 report 中补足说明。”",
    report: "Consultant Report · 顾问报告", bold: "结论与建议",
    point: "保留 API v2 的现有接口。", nested: "将 error rate 与上次样本并列复核。",
    button: "导出 Q4 Report", nav: "会议 Meetings", tab: "摘要 Summary", other: "逐字稿 Transcript",
    placeholder: "搜索 API latency（P95）", check: "附上 Q4 逐字稿", select: "导出格式",
    option: "摘要 PDF", altOption: "纯文本 TXT", badge: "已确认 Ready", tip: "查看来源 · View source",
    user: "请总结这次会议的决定。", reply: "保留 API v2，下一轮复核 P95 与 12.5% 的抽样结果。",
  },
  zh: {
    title: "第四季度产品设计评审：顾问报告、行动项与跨团队交付时间确认",
    meta: "2026年12月10日 · 21:40 · 270 分钟 · 6 位参会人",
    summary: "会议纪要", paragraph: "团队决定保留现有接口，并将延迟目标设为一百二十毫秒。上线前，陈思远会复核抽样结果。会议还讨论了重试策略、无障碍交互与下一次交付时间，所有改动将在评审后确认。",
    transcript: "逐字稿", quote: "陈思远：“如果第一次请求没有成功，统计结果是否包含重试？请在下一版报告中补足说明。”",
    report: "顾问报告", bold:"结论与建议", point:"保留已验收的接口和交互方式。", nested:"单独复核重试造成的延迟。",
    button:"导出会议纪要", nav:"我的会议", tab:"会议摘要", other:"会议逐字稿", placeholder:"搜索参会人或关键词",
    check:"包含会议逐字稿", select:"导出格式", option:"会议纪要", altOption:"纯文本", badge:"已确认", tip:"查看原始逐字稿",
    user:"请总结这次会议的决定。", reply:"团队保留了现有接口；下一轮重点复核延迟和抽样结果。",
  },
  en: {
    title:"Fourth-quarter product design review and cross-team delivery decisions",
    meta:"Dec 10, 2026 · 21:40 · 270 min · 6 participants", summary:"Meeting summary",
    paragraph:"The team will keep API v2 in Q4 and target a P95 latency of 120 ms. Before release, Siyuan Chen will review the 12.5% sample.",
    transcript:"Transcript", quote:"Siyuan Chen: “Does the P95 interval include retries? Please clarify this in the next report.”",
    report:"Consultant report", bold:"Recommendations", point:"Keep the current API.", nested:"Compare the error rate with the previous sample.",
    button:"Export Q4 report", nav:"My meetings", tab:"Summary", other:"Transcript", placeholder:"Search people or keywords",
    check:"Include transcript", select:"Export format", option:"Summary PDF", altOption:"Plain text", badge:"Ready", tip:"View transcript source",
    user:"Summarize the decision.", reply:"Keep API v2. Review P95 and the 12.5% sample in the next round.",
  },
} as const;

export type Language = keyof typeof specimens;
export type Specimen = (typeof specimens)[Language];
export type Candidate = "A" | "B" | "C";
export const candidateLabels = { A: "Current", B: "Geist + Noto Sans SC", C: "Geist + system CJK" } as const;
export const widths = [840, 640, 420, 358, 288] as const;
export const probes = { latin: "API", chinese: "青舟会议", digits: "0123456789", ascii: ":%", punctuation: "，。（）" } as const;
