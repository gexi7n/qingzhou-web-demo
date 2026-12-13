# 双语资源契约

DS 04.3 · v1.0 · 2026-12-10 UTC · 源码基准 cba895faa399a0fc8ac9e1a8c4d5bfb26bc7deee（工作树增量，未提交）

src/lib/i18n/messages.ts 提供 localeNames、resolveLocale、MessageKey、translate、translator 和 meetingCount。英文资源的字面量定义键集合与占位符参数，中文以 satisfies Record<MessageKey, string> 校验键。两个语言各 48 键，本次静态测试比对了全部占位名。新增词条需同时添加两语，并以语义登记到 DS 04.2 的词表或衍生规格。

服务端与客户端共享纯 formatter。t("account.notice", { name }) 将姓名作为 React 文本插值；t("search.title") 不接受参数。缺中文条目记录包含 locale/key 的诊断并回退英文，两种资源均无该键时显示方括号包裹的 key。调用方不应把运行时自由字符串强转为 MessageKey。Intl.PluralRules 为搜索结果选择 one/other，Intl.NumberFormat 渲染计数。当前只实现该场景需要的两种分支。

nav.aiChats 表示导航「AI 问答」；单场会议 assistant.askAI 仍留在既有未迁移功能中，后续按独立键接入。物理路径、内部枚举、intent、citation、用户姓名、保存的会议和回答不能作为翻译输入。两个选项始终显示 English 与 简体中文，附对应 lang。当前两语资源随所用 shell 客户端模块提供；未宣称已实施命名空间懒加载或测出包体改善。

