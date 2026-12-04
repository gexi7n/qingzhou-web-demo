# Qingzhou Web Demo Changelog

## 2026-12-04 · Asia/Shanghai

### Task 02.2.4 — Meeting Detail Final Polish

提交 [`d5886b6`](https://github.com/gexi7n/qingzhou-web-demo/commit/d5886b6734ef78d8dd7fd66630bc0b763c4cdc5b)。

- 调整会议详情页的 Ask AI、分享、收藏和更多操作层级。Summary 工具栏将 Refine summary 与 Clarify 放在左侧，文档操作放在右侧。
- 单个 Collection 直接展示名称，多个 Collection 通过只读弹层查看。收藏星标和柔和按钮沿用共享语义颜色。

### Task DS 01、DS 02 与 Task 02.3.1–02.3.4

提交 [`d20e162`](https://github.com/gexi7n/qingzhou-web-demo/commit/d20e1624d1e83592a2f3ea17c994d86aee12133d)。

- **Task DS 01 · Design System Foundation & UI Consistency** — 统一工作区页面标题、按钮、图标操作、收藏、参与者头像和会议状态样式。
- **Task DS 02 · Component Gallery** — 新增受工作区密码保护的内部 `/design-system`，用独立示例展示主题、共享组件和交互。
- **Task 02.3.1 · Transcript Layout & Compact Audio Player** — 加入紧凑播放器和左右分组的转写工具栏，保留模拟播放、倍速及搜索筛选。
- **Task 02.3.2 · Transcript Segments Refinement / Audio Player Final Polish** — 统一说话人头像和段落排版，使用共享播放位置区分播放与暂停状态。固定倍速和时间占位，快进快退采用 Tabler 15 秒图标。
- **Task 02.3.3 · Transcript Editing / Transcript Editor Visual Refinement** — 支持原位编辑多段转写、未保存草稿确认、仅保存转写或保存后模拟生成纪要。编辑框使用共享 SoftTextarea。
- **Task 02.3.4 · Source Reference & Citation / Source Preview Action Polish / Citation Return Navigation Fix** — Summary 的时间戳引用支持预览最新转写及定位播放位置。返回按钮和 Summary 标签页都可回到原引用附近，原位置无法定位时使用保存的滚动位置。

### Task 02.4.1、02.4.2、02.2.1 与 02.2.2

发布提交主题 `Ship action item management and Summary document editing`。

- **Task 02.4.1 · Meeting Action Items Layout** — 新增动态完成进度和 All / Open / Completed 筛选。统一圆形完成控件、负责人头像、日期和来源入口，已完成任务默认折叠。
- **Task 02.4.2 · Action Item Management / Inline Action Item Editor Polish** — 支持原位新增、编辑和确认删除，复用会议内任务存储。新增负责人搜索、日期快捷选项和未保存草稿保护。标题与描述共用一个内容框，编辑工具栏允许窄屏换行。
- **Task 02.2.1 · Summary Document Editor Foundation** — 用 Tiptap 原位文档编辑器替代原始 Markdown 文本框，继续使用现有 Markdown 存储。保存前验证格式往返，保护转写引用、行动项链接和版本关联。无法安全转换的旧格式保留原文并暂停编辑。
- **Task 02.2.2 · Document Editing Interactions / Keyboard Shortcut Conflict Fix** — 加入浮动格式栏、标题与列表转换、普通链接编辑、撤销重做和吸顶的保存工具栏。编辑器内的 Mod+B、Mod+K 分别用于加粗和编辑链接，编辑区域外沿用 Sidebar 与全局搜索快捷键。
- **Task 02.2.2 · Toolbar Runtime Fix** — 修复跨来源 iframe 中点击格式工具栏时的开发模式 `SecurityError`，并将弹层关闭后的编辑器焦点恢复移到下一帧。普通页面及跨来源 iframe 回归中均未出现 `flushSync` 警告。
