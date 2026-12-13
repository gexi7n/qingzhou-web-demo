# Qingzhou Product Terminology v1.0
Task DS 04.2 · v1.0 · 2026-12-10 UTC · cba895faa399a0fc8ac9e1a8c4d5bfb26bc7deee


Gate A 已通过。表中资源键是 DS 04.2 的规格；产品尚未实现字典。按语义匹配，已有审计 ID、所有关联位置及例外见 terminology.json。

## XD-approved core

| 英文 | 简体中文 | 资源键 | 场景 |
|---|---|---|---|
| Meetings | 会议 | nav.meetings | 会议列表入口 |
| Collections | 资料集 | nav.collections | 资料集入口；区别于收藏及传统文件夹 |
| AI Chats | AI 问答 | nav.aiChats | 跨会话导航 |
| Action Items | 待办事项 | meeting.actionItems | 待办事项列表或页签 |
| Insights | 会议洞察 | meeting.insights | 洞察页或页签 |
| Summary | 会议纪要 | meeting.summary | 纪要文档或页签 |
| Transcript | 原文转写 | meeting.transcript | 转写文档或页签 |
| Meeting Health | 会议健康度 | meeting.health | 会议评估区域 |
| AI Consultant | AI 顾问 | consultant.role | 顾问角色 |
| Consultant Reports | 顾问报告 | consultant.reports | 报告集合 |
| Refine summary | 定制纪要 | assistant.refineSummary | 定制纪要意图 |
| Clarify | 澄清 | assistant.clarify | 发起澄清操作 |
| AI Assistant | AI 助手 | assistant.title | 助手面板标题 |
| Proposed summary | 新版纪要 | proposal.title | 提案对象；草稿需同时显示尚未应用，历史记录依实际状态 |
| Source Citation | 来源引用 | citation.term | 引用概念；实际行内控件保留时码 |
| Share | 分享 | action.share | 发起分享 |
| Export | 导出 | action.export | 发起导出 |
| Shared with me | 与我共享 | nav.sharedWithMe | 接收者列表 |
| Ask AI | AI 问答 | assistant.askAI | 单场会议提问动作 |
| Review changes | 查看修改 | proposal.review | 打开修改预览 |
| Apply changes | 应用修改 | proposal.apply | 应用已预览的修改 |
| Discard | 暂不采用 | proposal.discard | 审阅提案时暂不采用，不能表示删除业务对象 |

## derived copy

| 英文 | 简体中文 | 资源键 | 场景 |
|---|---|---|---|
| Settings | 设置 | nav.settings | 导航 |
| Current | 当前纪要 | proposal.current | 纪要版本切换 |
| Proposed | 新版纪要 | proposal.proposed | 与当前纪要对照 |
| Previewing an AI-generated revision. Your current summary hasn't changed. | 正在预览 AI 生成的新版纪要，尚未应用。当前纪要未变。 | proposal.previewNotice | 未应用确认提示 |
| Viewing your current saved summary. | 正在查看已保存的当前纪要。 | proposal.currentNotice | 当前版本提示 |
| View transcript | 查看原文 | citation.viewTranscript | 跳转动作 |
| Needs Clarification | 待澄清 | meeting.status.needsClarification | 状态展示；内部枚举保持原值 |
| Share meeting | 分享会议 | share.dialogTitle | 对话框标题 |
| Delete meeting? | 删除会议？ | meeting.deleteConfirmTitle | 删除确认标题 |
| This report will be permanently deleted. This action cannot be undone. | 顾问报告将被永久删除，无法恢复。 | consultant.confirmDelete | 确认消息 |
| No meetings yet | 暂无会议 | meeting.empty | 空状态 |
| No matching people. | 未找到匹配的人员。 | people.noMatch | 筛选空状态 |
| Generating report... | 正在生成顾问报告… | consultant.generating | 加载状态 |
| Generation interrupted | 生成已中断 | consultant.interrupted | 中断状态 |
| Generation failed | 生成失败 | consultant.failed | 错误状态 |
| Response copied. | 已复制回答。 | assistant.copied | Toast 反馈 |
| Could not copy the response. | 未能复制回答。 | assistant.copyError | 失败反馈 |
| Active filters | 已启用的筛选条件 | filters.activeLabel | 无障碍组名 |
| Summary review toolbar | 纪要审阅工具栏 | proposal.toolbarLabel | 无障碍标签 |
| Clear due date | 清除截止日期 | action.clearDueDate | 按钮 |
| What were the key decisions? | 会议作出了哪些关键决定？ | assistant.question.decisions | 建议问题 |
| What are the follow-up actions? | 有哪些后续待办事项？ | assistant.question.followup | 建议问题 |
| Summarize this meeting | 总结这场会议 | assistant.question.summarize | 建议问题 |
| Which points needed more discussion? | 哪些问题还需讨论？ | assistant.question.discussion | 建议问题 |
| What still needs an owner? | 哪些事项还没有负责人？ | assistant.question.owner | 建议问题 |
| What should we revisit next time? | 下次会议应再讨论什么？ | assistant.question.revisit | 建议问题 |
| Rewrite as an executive brief | 改写成管理层简报 | assistant.refine.brief | 建议改写 |
| Make it more concise | 让纪要更简洁 | assistant.refine.concise | 建议改写 |
| Focus on decisions and next steps | 突出决定和下一步安排 | assistant.refine.nextSteps | 建议改写 |
| Rewrite as a follow-up email | 改写成会后跟进邮件 | assistant.refine.email | 建议改写 |
| Summarize the decisions and next steps | 归纳决定和下一步安排 | assistant.refine.decisions | 建议改写 |
| Turn the discussion into a status update | 将讨论整理成进展说明 | assistant.refine.status | 建议改写 |
| Condense the outstanding questions | 精简尚待解决的问题 | assistant.refine.questions | 建议改写 |

## Pending
本轮未发现需要改变核心概念的待决术语。未覆盖的其他 UI 原文留待相应迁移批次编写。
