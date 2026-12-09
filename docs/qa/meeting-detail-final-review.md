# Task 02.QA · Meeting Detail 最终质量检查

2026-12-09 · **建议将累计补丁提交 XD 冻结评审。** 此前累计修复 7 项 P2。本轮另完成静态弹窗标题焦点修复及两组已授权的移动端布局修正。本轮 Chromium 实测未发现未解决的 P0/P1。Lee 头像辨识度按原计划延后；最终冻结由 XD 确认。

## 基线与测试环境

- Codex Cloud 环境 **qingzhou-web-demo**。本轮延续同一云工作区，重新对照了远端 main。
- 仓库 `gexi7n/qingzhou-web-demo`。远端 `refs/heads/main` 和初始干净检出 `HEAD` 均为 **`66d46f220a432ab4801931ce50c80821ce97fc4c`**，提交主题为 “Ship meeting sharing and export prototypes”。云检出分支名为 `work`。用户已确认 02.1–02.8.3 完成，历史、路由、组件和测试均支持这些入口。已审阅 AGENTS.md、设计规范、README、变更日志、Gallery 和测试目录，未检出独立 Roadmap。
- Node 24.22.3、npm 11.19.1、Next 16.5.0、Playwright 1.62.1、Linux Chromium 156.0.8078.79。服务只监听回环地址。空白浏览器配置从受保护入口进入正常密码表单；额外流程从根路径经登录、Meetings 列表进入详情。凭据为本次随机测试配置。
- 实测 1920×1080、1440×900、1280×800、1024×768、390×844，每个尺寸分别切换 Light / Dark 和四个主标签，共 40 个页面组合。断言页面及会议滚动容器宽度、页头操作可达、切换标签前后记录一致。另测侧栏展开/折叠、面板关闭/并排/调宽/覆盖、小窗弹层及长列表。一次性浏览器与合成会议承载写操作，现有用户存储和历史工作区均未参与测试。

## 实际验证

| 项目 | 实际命令或入口 | 结果 |
|---|---|---|
| 基线 | `git ls-remote origin refs/heads/main`、`git rev-parse HEAD`、`git status --short --branch` | SHA 一致，初始检出干净 |
| 安装与静态检查 | `npm ci`、`npm run typecheck`、`npm run lint`、`npm run build` | 初次安装使用独立 npm 缓存；最终累计版本的类型检查、Lint、生产构建均通过 |
| 单元测试 | `npm test` | 22/22，覆盖迁移、引用序列化及标点、转写修订、报告隔离等 |
| 浏览器 | `npm start -- -H 127.0.0.1 -p 3107`；逐个运行仓库的 `tests/*.browser.mjs` | 初次 13/15，两套顾问测试在访问 Gallery 后捕获同一 React 错误。累计补丁的结果见下 |
| 额外浏览器验证 | 从根路径登录，经 Meetings 进入隔离会议 | 原 QA 轮覆盖视口矩阵、编辑、数据保护、来源跳转、极端列表。复核两题澄清、三个入口署名；前轮视觉复核涵盖下表六项，其中包括 320px 长词预览和 390×844 暗色澄清 |
| 补丁 | `git diff --check`、在由基线 SHA 提取的原始文件上执行 `git apply --check` 和 `git apply` | 应用后逐文件与工作区一致 |

累计补丁的生产构建通过全部 16/16 套浏览器脚本（原有 15 套，加本轮移动端回归 1 套），其中包括澄清进度、三个助手入口署名、导出首次打开、引用预览、Collections 焦点及整体分析归属的回归。覆盖分享、接收者视图、导出、主标签、健康、顾问、报告、助手、提案和澄清。QA-03 先单独通过澄清脚本，再合入 QA-04 复测。

### 复现澄清与消息署名回归

在仓库根目录安装锁定依赖，并按 `README.md` 为隔离服务配置测试密码哈希、会话密钥。测试终端需可加载 Playwright 和匹配的 Chromium，并在环境变量 `QINGZHOU_BROWSER_TEST_PASSWORD` 中提供匹配的测试密码。Cloud 实测使用系统 Chromium。

```sh
npm ci
npm run typecheck && npm run lint && npm test && npm run build
npm start -- -H 127.0.0.1 -p 3107
```

在第二个终端运行：

```sh
export QINGZHOU_BROWSER_TEST_URL=http://127.0.0.1:3107
node tests/clarification.browser.mjs && node tests/meeting-chat.browser.mjs
for suite in tests/*.browser.mjs; do node "$suite" || exit 1; done
```

手动复核可在空白浏览器登录测试服务，打开有两道未确认问题的合成会议。进入 Clarify 并跳过第 1 题，第 2 题出现时检查半满进度条；关闭面板查看待确认徽标仍为 2。返回 Previous、重复跳过、刷新或先打开 Ask AI 新会话后再次进入，比例仍为 50%。在暗色 390×844 下查看澄清引导署名，再对照 Ask AI 回复与 Refine 提案的同一署名。

## 前轮六项视觉复核

先回看四张原图和对应拍摄步骤，再从正常登录入口复现。Summary 图拍在 1440×900 引用悬停时，之前用 Escape 关闭过 Collections；Export 图拍在选择 Markdown 后。390×844 暗色助手图拍的是跳过第一题后滚回会话顶部的状态。1280×800 暗色 Insights 图拍的是收起侧栏后、仅有整体评语的 QA 会议。

| 目标 | 结论与复现证据 |
|---|---|
| Export 打开和重开 | **无需修改产品代码。** 从 More actions → Export meeting 打开，初始滚动值为 0，焦点在标题，Context Card 完整。按原截图顺序选择 Markdown 后，正文滚动 55px，64px 高的卡片剩下底部 9px。单独点击 Markdown 未必滚动。1440×900、1024×768、390×844 均验证滚到底后关闭再打开，正文回到顶部。键盘焦点留在弹窗，Escape 返回入口，Header 和 Footer 可达。 |
| Meeting Health | **已修复 QA-06。** Golden 会议有三份既有逐项分析，ROI / CQ / DQ 分别保留 4.3 / 4.5 / 3.8、分数条和相应原文。隔离 QA 会议只有同组三个分数及一段整体评语。新增标题仅用于整体评语，未改动或补写数据。 |
| 共享 SourcePreview | **已修复 QA-07。** 实测保存的 373 字符原段在旧预览中高 180px，160px 的内部滚动框直接切掉最后一行。现保留原有八行容量，超出时显示省略号。390px 和 1280px 的普通长段，以及 320px 下 1,155 字符的连续长词均核对末行实际像素，文字没有横向溢出。View transcript 到达完整原段，播放器保持暂停，可以返回 Summary。 |
| Collections | **已修复 QA-08。** 指针点击开关时无描边；指针打开后按 Escape，浏览器会将返回焦点判为 focus-visible，旧样式出现绿色矩形。现在用 Tab 进入或用 Escape 返回时显示点状文字下划线，指针关闭不加装饰，强制颜色模式有系统轮廓。Meeting Detail 和 Gallery 均实测，原 Underline Tabs 套件通过。 |
| 两个选择器 | **无需修复。** 在 Export 选 Markdown，在 Consultant 选 Lisa；分别记录鼠标移开与悬停时的计算样式。明、暗主题各自的边框色与背景色均完全相同，使用现有 Primary 边框和 Primary Soft 背景。 |
| 窄屏 AI Assistant | **无需修改产品代码。** 390×844 暗色下展开 View more context，核对整段证据；填写 Replacement term 后将会话滚到底。输入框、Previous、Skip、Confirm 均完整可点击，会话视口底边在 y=710，Composer 文本框起点为 y=731。实际返回上一题、再次跳过、确认、关闭；回到 Summary 的 Clarify 入口，焦点恢复，原 Summary 与其他会议数据一致。真实移动软键盘未测。 |

原图留作对照。本轮另外拍摄了 Export 初开（1440×900）、整体健康分析（1280×800 暗色）、澄清卡底部控件（390×844 暗色）和长引用预览（390×844 暗色）。四张均来自正常登录后的隔离演示会议。

## 最新复核 · Dialog 焦点与移动端

| 模块 | 实测结果 |
|---|---|
| 静态弹窗标题与焦点 | **已修复。** Export 初开时，焦点正确位于标题，但 Chromium 给它绘制了 1px 自动轮廓。通过键盘打开 Share 和 Consultant 也能复现。只对共享 DialogTitle 中 tabIndex 为 −1 的程序化焦点目标关闭轮廓，保留焦点管理。实测三个标题都有焦点且无轮廓；Tab 进入交互控件后仍显示键盘焦点，多次 Tab 仍在弹窗内，Escape 返回原入口。 |
| Export 底部滚动 | **无需修改布局。** 1440×900、1280×800、390×667 的初始滚动值均为 0，会议卡片完整。实际滚轮滚到底后，File name 输入框和 .pdf 后缀完整位于滚动容器内、Footer 之上。Header、Cancel 和 Export 可达。两个截图分别保留首次打开与输入框获得焦点的底部状态。 |
| Transcript | **已修复。** 在 320 / 375 / 390 / 430px，进度条可拖动宽度分别为 264 / 319 / 334 / 374px。时间独立成行，播放键实测 44×44px，中心与播放器容器中心误差为 0。演示说明可点开。实测 ±15 秒、播放/暂停、倍速、键盘寻址及浏览器触摸拖动至 80%；倍速变化后按钮位置不动。搜索占满第一行，筛选与编辑在同一水平线；来源返回单独可达。搜索、说话人、取消编辑、长转写末段和返回原摘要均实测。 |
| Meetings 筛选 | **已修复。** 窄屏采用整行搜索，下方左 Filters、右 Sort。复用现有多选 Collection 与单选 Participant、Status。选择两项 Collection、一位 Participant、一个 Status 时显示 3，核对筛出会议的完整 ID 集合。实测关闭放弃草稿、Apply、生效值重开、Reset 后取消、Reset 后应用、单项移除、Clear all、搜索与排序。长标题换行，时间与时长保持同组，集合标签和头像组无行首竖线。 |
| Sheet、Ask AI、安全区 | **已修复。** 新增 32 项合成 Collection，使正文实际超长。浏览器模拟 24px 顶部、34px 底部及 16px 右侧安全区。在 844→510→690px 视口高度下，最后选项可选择，页脚按钮距底 34px。Meetings 原 Ask AI 入口离底 44px；690px 视口下列表底边 y=592、按钮顶边 y=602。最后一行完整可见，Ask AI 可打开并关闭。 |
| 桌面与 Gallery | **Passed with limitations。** 1440×900 和 1280×800 对照修改前后的播放器、Transcript 工具栏、列表筛选栏和会议行，共 8 组局部截图。固定同一演示时钟后，最终对照中 7 组像素完全一致；1280px 工具栏左边缘有 14 个像素差异，边界尺寸相同，独立重复捕获可完全匹配。两档桌面的原有下拉与排序实测通过。Gallery 使用实际组件，在独立夹具上打开 Sheet、应用筛选，并将 Transcript 切换为窄布局。 |

**复用与取舍。** 播放器沿用原模拟控制器、Radix Slider、倍速菜单、Tabler ±15 秒图标和按钮。原 Search、Speaker Filter、编辑和来源返回逻辑继续使用。Meetings 使用现有 Sheet、Button、共享复选框、Badge、会议元数据与头像；单选使用原生 radio。播放器及 Transcript 工具栏按 28rem 内容宽度切换，筛选工具栏和元数据使用 36rem。移动版 Clear all 只清除三个筛选类别，保留独立的搜索和排序。保留一个 Ask AI 入口，列表滚动范围止于按钮之上。

**复现。** 按上文启动隔离服务后，在仓库根目录执行以下命令。移动端脚本使用全新 Chromium 上下文，从正常登录入口进入，再创建独立夹具。

```sh
node tests/export-dialog.browser.mjs
node tests/mobile-responsive.browser.mjs
```

**设备边界。** 宽度、明暗主题、触摸拖动、动态视口和安全区数值均为 Linux Chromium 的浏览器验证。没有连接真实 iPhone 或运行 iOS Safari；地址栏伸缩、系统软键盘与刘海／Home Indicator 的实际组合仍待真机确认。

## 模块结果

| 模块 | 状态 | 实测证据与边界 |
|---|---|---|
| Foundation 与响应式 | Passed | 长中英标题换行，收藏往返、参与者和多 Collection 弹层、面包屑、主题和侧栏切换可操作。主标签的 Lime 下划线与键盘焦点独立，已测强制颜色模式。 |
| Summary | Passed with limitations | 实际编辑中文，验证加粗、斜体、删除线、列表、普通链接、编辑器 Ctrl+B/K、浮动工具栏、保存/取消和离开保护。点选引用后删除、撤销、重做；保存后原始引用 ID 序列一致。表格支持阅读，复杂旧格式按已有保护限制编辑。系统原生 IME 见下。 |
| Transcript | Passed | 播放/暂停、±15 秒、滑块、倍速切换（按钮宽度稳定）、说话人筛选、搜索/无结果、清除和空转写。软文本框草稿拦截离开；仅保存目标段后逐项核对其他段及 Summary，取消草稿后核对原文。 |
| 来源与返回 | Passed with limitations | Summary、任务、报告跳转及返回，报告→原文→报告→列表两级定位；任务过滤器和 Completed 展开状态恢复，直接进 Transcript 或换会后无残留返回。390px 助手回复和澄清证据均收起覆盖层、按 ID 定位原段和时间，播放器暂停。面板来源的现有入口以恢复会话重访，没有专属返回按钮。无效报告引用不可跳转。 |
| Action Items | Passed | 合成夹具 0/1/20 项，长标题换行、进度与数量一致；新增/改名/到期日/完成/过滤/删除整条操作，已完成的过去日期不显示逾期。验证 Today、Unassigned、No due date，操作后已有任务集合逐项一致。 |
| Meeting Health | Passed | 按原始三项分数核对 0–5 雷达坐标、方向、文字、条长；0/无效值、信息弹层、悬停/键盘高亮、宽窄分栏。Ready/Pending/Generating/Unavailable/Failed 可演示，报告仍可访问。暗色截图可见轨道和数值，未做色度仪或全量无障碍认证。 |
| AI Consultant | Passed | 六位顾问目录与对应身份、图片映射、Muted 描述、单选与生成按钮、焦点、取消。独立列表夹具 0/1/4/10/20 篇，滚到底、倒序、定向改名/删除、长报告、复制、来源返回。失败重试沿用 ID，跨会议切换和并发模拟生成未覆盖既有报告。 |
| Assistant、Refine、Clarification | Passed | 面板调宽、独立滚动、窄屏覆盖、Composer 和底部操作可达。首条消息即时移除空态，停止/失败/重试有效。三入口隔离，New chat 保留任务。Current/Proposed、Apply/Discard 和历史 Applied/Discarded/Superseded 重访均实测。确认/跳过/上一步/重开/生成修订相互独立，Discard 保留已确认答案。三个入口均使用 Sparkles＋Qingzhou 署名，面板标题仅含文字。 |
| Share 与 Shared Meeting | Passed | 默认 Summary、分层选择、mixed 状态、权限、预览、隐私提示、剪贴板 Toast、设置恢复和撤销。核对本地快照的字段和排除标记；未选报告及转写未进入接收者数据。未分享转写时无原文入口。单内容无标签，多内容只读；品牌、CTA、报告详情、窄屏、无效链接等已测。另一空白浏览器无法读取该快照。 |
| Export | Passed with limitations | Meeting、Summary 和指定报告入口；实际读取 MD/TXT 下载并核对选中内容、引用标点、时间选项、中文文件名/扩展名。PDF/Word 只提示模拟且下载事件为零。注入本地下载失败后设置保留，可重试。仅转写 TXT 经 Meeting → 仅选 Transcript 导出成功；本 SHA 没有可从 Transcript 工具栏触发的独立导出命令。 |
| Dialog、DS 与 Gallery | Passed with limitations | 分享/预览/导出、顾问选择、重命名、删除及离开保护均实测。代表弹层覆盖键盘焦点、Escape/Cancel、焦点返回、窄窗正文滚动和页脚可达。Gallery 以独立数据渲染真实共享组件，完成态示例已校正。未对每个组件的每种状态逐像素比对。 |
| 数据完整性 | Passed with limitations | 独立夹具操作前后深比其他会议；两标签页编辑同一 Summary，后提交的旧草稿被拦截，先保存的版本可刷新恢复，旧草稿仍在编辑器。另有迁移、已有澄清、历史提案和分享设置测试。结论限于这些场景。 |

## 修复记录与延后事项

| ID / 级别 | 模块与观察 | 预期、原因与处置 | 复测 |
|---|---|---|---|
| QA-01 · P2 | Gallery 在 UTC 服务端与上海时区浏览器组合报 React #418。提案卡首屏同一时间分别为 2:00 AM、10:00 AM。页面能恢复，但 React 重建该树。 | 首次渲染应一致，随后显示浏览器当地时间。共享提案卡以前在两端直接格式化日期；已改为浏览器就绪后显示，无需改时区或存储格式。 | 开发模式同环境无差异；顾问列表/详情原失败用例在生产构建通过。 |
| QA-02 · P2 | Gallery 的 Completed Summary toolbar 只显示 “Clarification completed”，当前 main 的详情页组件及文档已规定可点击的 Neutral Soft Clarify。 | 旧示例没有随基线更新。已用现有 compact Button 校准 Gallery 界面，在原澄清脚本加入已完成与无问题两种夹具断言。 | 实际点击显示本地示例反馈；无澄清夹具不出现入口。 |
| QA-03 · P2，已修复 | 活动题序曾直接驱动条宽与 ARIA，跳过首题后即显示满格。 | 按 XD 确认的规格，从当前会议已保存的题目状态计算确认＋跳过的比例。重复处理同一题只计一次；题序独立，未确认数仍包含跳过的题。 | 实测第 2/2 题、已处理 1、已确认 0、待确认 2，条宽和 ARIA 均 50%。Previous、重复 Skip、Ask AI 新会话和刷新保持比例；三题全部确认后重开一题为 2/3。 |
| QA-04 · P2，已修复 | 澄清引导曾单独渲染文字署名，Ask AI 和 Refine 已使用图标＋Qingzhou。 | 从现有回复提取共用署名，仅替换澄清引导的署名行；卡片仍由原澄清流程渲染。 | 在 Ask AI 实际回复、Refine 提案消息及 Clarification 引导中检查署名和装饰性图标；各入口均检查 AI Assistant 标题无图标。暗色窄屏截图展示澄清署名和半满进度条。 |
| QA-05 · P3，延后 | Lee 的抽象头像纹理辨识度有限。 | 映射和文件正确，按任务要求保留既有素材。 | 无需本轮重选。 |
| QA-06 · P2，已修复 | 只有整体评语时紧邻 DQ，缺乏归属标签。 | 仅给现存整体文字加 Overall assessment 标题。 | 对照 Golden 逐项分析与 QA 整体评语，并在 Gallery 的 Ready 样例复测。 |
| QA-07 · P2，已修复 | SourceCitation 长原文预览的滚动框未提示剩余文字。 | 使用八行 CSS 截断与原生省略号，保留完整原文和原跳转。 | 普通段落和连续长词均有可见省略号，验证完整原段、返回及 Gallery。 |
| QA-08 · P2，已修复 | Collections 在关闭并恢复焦点后继承了通用矩形描边。 | 仅在对应触发器及 Gallery 样例应用既有键盘点状下划线样式。 | 指针开关、Tab、Escape、系统强制颜色，以及标签页原有焦点样式通过。 |
| QA-09 · P2，已修复 | Export、Share、Consultant 的非交互标题在部分入口出现自动描边。 | 仅调整程序化聚焦的共享标题样式。 | 三个标题、键盘焦点、焦点循环与返回均已实测。 |
| QA-10 · 已完成 | 窄屏 Transcript 原先靠桌面控件被动折行。 | 按已确认规格组织播放器和工具栏；模拟播放和编辑逻辑保留。 | 四个宽度、长转写与来源导航通过。 |
| QA-11 · 已完成 | 窄屏 Meetings 筛选折行、元数据分隔线及 Ask AI 遮挡风险。 | 复用现有筛选和浮动入口，增加窄屏 Sheet、chips、语义分组及安全区。 | 四个宽度、上下文组合、长 Sheet 及模拟安全区通过。 |

**冻结建议。** 可对本 SHA 加累计补丁进行 XD 冻结评审。建议最终签收前在最初反馈问题的 iPhone Safari 上核对底部安全区及地址栏伸缩效果。没有新增产品裁决项。转写单独导出继续使用已验证的「Export meeting → 仅选 Transcript」路径。

## Design System、国际化与验证边界

- 规范对照包括 Button/Soft/Icon、Avatar、选择及输入控件、SoftTextarea、Underline Tabs、Dialog/AlertDialog、Menu/Popover/Tooltip、Toast、卡片、Skeleton、进度、引用、Composer 和结构化任务卡。通过业务入口和 Gallery 的代表状态核对 Lime 主色、Muted/Border、尺寸、圆角与布局。Gallery 的样本选择控件是本地夹具控制器；产品示例实际复用共享组件。QA-02 的规范已存在，未增加新的视觉变体。
- DS 04 记录：MeetingStatus 的英文枚举值同时参与逻辑判断和展示；分享与报告日期仍有分散的 `en-US` 格式化。会议、报告、引用和分享范围主要使用稳定 ID。可传标签的共享控件与固定英文业务文案并存。中文内容、长标题、中文文件名、Chromium 输入组合及 Enter 防误发送已有覆盖。本轮未翻译 UI。
- **Not tested**：原生 macOS Command 键、系统中文输入法候选窗、iOS/Android 软键盘、Safari/Firefox、屏幕阅读器、逐像素金图对比、所有控件状态全排列，以及生产身份、真实音频、AI 和公共分享服务。助手、顾问、健康和播放均为原型模拟；真实文件仅 MD/TXT，分享快照仅同源浏览器本地有效。
- 累计补丁包含此前 QA、此次 Dialog 与移动端的实现、Design System 规范、Gallery 和回归脚本，共 26 个文件；本报告另行交付，已在上述 SHA 的原始文件上验证可应用。补丁 SHA-256 为 `601e72e985de3048a9d90f6d8df78bfdb966a6455646fc55492b3eeaf91a2375`。报告路径为 `docs/qa/meeting-detail-final-review.md`。所有改动保留于工作区，未提交、推送、部署或执行冻结。

