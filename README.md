# Qingzhou Web App Demo

Qingzhou 的本地 AI 会议助理 Demo。Task 01 实现可复用的应用外壳、Meetings 会议列表和本地模拟交互。应用界面使用英文。

## 本地启动

项目使用 npm 和 package-lock.json。建议使用 Node.js 22.13 或更高版本。

```sh
npm ci
npm run dev
```

打开 [Meetings](http://localhost:3000/meetings)。根路径会跳转到会议列表。

```sh
npm run typecheck
npm run lint
npm run build
npm start
```

## 技术栈与设计

Next.js 16 App Router、React 19、TypeScript、Tailwind CSS 4、shadcn/ui（Radix）、Lucide React、Geist 和 next-themes。Geist 随 npm 包本地提供。官方 new-york-v4 组件源码位于 `src/components/ui`。桌面侧栏宽 256px，页头高 56px，内容阅读宽度上限为 960px。窄屏支持工具栏换行与移动侧栏。

Neutral 基础色与 Lime 主色、浅深主题、状态、头像和文件夹颜色集中在 `globals.css`。主色取自 shadcn 官方 Lime 配置，按钮前景加深以提高可读性。会议列表以小尺寸 Lucide 图标标注所属 Collection。账户菜单的 Appearance 和页头主题菜单均支持 Light、Dark 和 System。

## 项目结构

| 路径 | 职责 |
| --- | --- |
| `src/app` | 路由、根布局、字体、主题变量 |
| `src/components/layout` | Sidebar、Header、账户菜单、工作区搜索 |
| `src/components/meetings` | 列表、日期分组、筛选排序、操作、详情和状态 |
| `src/components/assistant`、`src/components/chat` | Ask AI 侧面板与共享对话界面 |
| `src/components/collections` | Collections 与 Smart Lists |
| `src/components/shared` | 表单、确认对话框和占位页 |
| `src/components/ui` | shadcn/ui 基础组件 |
| `src/data`、`src/types` | 模拟数据、参与者与类型 |
| `src/providers`、`src/lib`、`src/hooks` | 工作区状态、持久化、日期和响应式工具 |
| `docs/screenshots` | Meetings 的 1440px 和 1024px 浅深主题截图 |

## 数据与操作

- 新工作区按浏览器本地日期生成示例会议。当天和前一天分别显示 Today 和 Yesterday，更早的日期使用星期和日历日期。
- 搜索匹配标题和摘要，可与 Collection、参与者及状态筛选组合使用。日期排序同时决定组间和组内顺序。
- 会议菜单支持重命名、调整 Collection 归属、收藏、复制本地 Demo 链接及确认删除。Import 和 New Meeting 使用样本生成本地记录。
- 通过 **账户菜单 → Settings → Restore demo data → Restore defaults** 恢复默认数据，并以恢复当天重新生成会议日期。
- **Ask AI** 按会话上下文使用本地模拟会议生成回复，并将对话保存到 AI Chats。搜索快捷键为 Cmd/Ctrl + K，侧栏折叠快捷键为 Cmd/Ctrl + B。

## 工作区访问密码

所有工作区页面现在都经过服务端会话验证。未登录时跳转至独立的 `/login` 页面，登录成功后回到原目标页面。账户菜单中的 **Sign Out** 会清除访问会话。

- 密码使用带随机盐的 scrypt 哈希存储，服务端变量为 `QINGZHOU_PASSWORD_HASH`，格式为 `salt:hash`。客户端代码与 LocalStorage 均不保存密码。
- `QINGZHOU_SESSION_SECRET` 保存随机签名密钥。会话通过 HttpOnly、SameSite=Lax Cookie 保存 7 天，HTTPS 下启用 Secure。修改密码哈希或签名密钥会让现有 Cookie 失效。
- 本机开发配置位于被忽略的 `.env.development.local`。Vercel 正式环境通过项目的 Secret 环境变量配置。新环境必须提供上述两个变量，缺少配置时无法登录。
- 认证接口位于 `src/app/api/auth`，请求拦截位于 `src/proxy.ts`，受保护页面统一放在 `src/app/(workspace)` 路由组。路由组名称不影响现有 URL。

## Task 01.2 · Information Architecture V2

侧栏从上到下为 New Chat、Search、Meetings、Collections、AI Chats、Action Items、Insights、Shared with me、Usage、Meeting Activity 和 Account。New Chat 进入草稿，第一次发送消息才保存会话。原版 AI Assistant 已接入相同会话历史，继续使用既有的右侧 Sheet。

| 入口 | 路由和用途 |
| --- | --- |
| Meetings | `/meetings`、`/meetings/[id]`。热力图链接携带 `date` 和 `scope=activity` |
| Collections | `/collections`、`/collections/[id]`。列表包含搜索、统计、新建、重命名和删除 |
| Smart Lists | `/collections/favorites`、`/collections/people[/id]`、`/collections/entities[/id]` |
| AI Chats | `/chat`、`/chat/[id]`。历史按更新时间排序，支持搜索、重命名和删除 |
| Insights | `/insights`、`/insights/weekly-reports[/id]`、`/insights/meeting-health` |
| 其他 | `/action-items`、`/shared`、`/settings` |
| 旧链接 | `/folders/[id]` 跳转至相同 ID 的 Collection，`/memory` 跳转至 Collections |

Collection 是扁平会议集合。会议归属由唯一的 CollectionMembership 记录表示。删除 Collection 只清理关联。删除会议也会清理其关联。会议筛选对多个 Collection 采用 OR，对不同类型的条件采用 AND。Favorites 使用会议上的收藏属性，People 和 Entities 从会议关联动态统计。

LocalStorage 保留原键 `qingzhou.workspace.v1`，记录内用 `version: 2` 区分数据结构。迁移沿用 Meeting 和 Folder ID，保留修改后的名称、现存记录和分类。无效关联会被剔除，重复迁移不会增加成员。无法读取的原始数据会保留，临时修改只在内存中生效。Settings 中的显式重置可以恢复新版示例数据。新版预置数据扩展到 13 周，已有工作区保留原会议数量。旧聊天保留标题和 ID，打开后显示空消息状态。

热力图从周一开始，覆盖当前周和前 12 个自然周。会议按浏览器本地开始日期累计时长，计入 Completed 和 Needs Clarification 的有效正时长记录。活动日期筛选使用同一统计口径。Usage 使用独立的模拟 Subscription 数据。Free 用量、低额度、耗尽和 Pro 场景可在 Settings 的 Demo Controls 切换。Pro 展示本月模拟时长和有效期。

后续阶段包括封面选择和上传、人物及实体合并和纠错、完整会议详情、真实 AI、周报生成和订阅计费。运行 `npm test` 验证数据迁移、唯一归属、额度计算和活动统计。Task 01.2 截图位于 `docs/screenshots/task-01-2`。
