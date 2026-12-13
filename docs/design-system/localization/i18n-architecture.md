# 语言解析与切换

DS 04.3 · v1.0 · 2026-12-10 UTC · 源码基准 cba895faa399a0fc8ac9e1a8c4d5bfb26bc7deee（工作树增量，未提交）

根布局在每个请求上通过 src/lib/i18n/server.ts 的 requestLocale() 等待 cookies()，只接受 zh-CN 和 en-US。缺失、损坏、其他值均解析为 en-US。服务端用同一结果设置 html.lang 和 LocaleProvider.initialLocale。语言不读取浏览器首选项；最终验收后的默认策略尚未启用。既有 suppressHydrationWarning 用于主题及扩展，未增加新的抑制。

Settings 的两个按钮与账户菜单的单选项均调用 selectLocale，即使当前默认已经是英文也允许显式保存英文。独立 qingzhou_locale Cookie 只存枚举值，Path=/，SameSite=Lax，Max-Age=31536000，HTTPS 加 Secure。它是供浏览器写读的偏好，不承载权限；认证 Cookie 和 workspace 存储键独立。写后回读确认，更新文档 lang 与 React 状态，成功时 router.refresh() 刷新 RSC；没有 pathname 替换或整页导航。读取或写入抛错、回读不符时，临时使用所选语言并显示状态提示，刷新恢复服务端可见偏好。

src/app/layout.tsx 的请求级 cookie 使登录、公开共享和工作区页面均为动态渲染；构建输出已核对。现有 URL、proxy、受保护工作区二次校验与公开 shared-meeting/demo 放行逻辑沿用。服务端登录页可直接使用 translator(await requestLocale())。客户端通过 useLocale() 读同一初值。LocaleProvider 位于 ThemeProvider 内，主题状态、后台业务数据、会议正文、草稿及引用不参与 locale 保存。

本批接入共享导航和面包屑、账户菜单、设置标题和语言区、搜索按钮/对话框/结果计数、账户提示 Toast、登录主要字段及共享页 CTA。会议正文、聊天标题与建议、设置中的其他 demo 控件、个别全局辅助文本及元数据仍可显示英文。下一批依据术语清单按真实语义接入。现存 Ask AI / refine-summary 意图与英文建议词匹配代码原样保留；后续翻译建议文案前先分离显示文本与稳定 intent。

