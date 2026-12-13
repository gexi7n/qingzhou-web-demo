# Collection Detail

Task 04.2 · 2026-12-13 · v1.0

入口为 /collections/[id]，沿用 AppShell 的资料集面包屑、工作区页宽与既有详情路由。页头显示资料集原名、文件夹图标、有效会议数、关联人员数与实体数。默认会议页签使用原会议列表的日期分组、搜索、筛选、排序与详情链接。切换标签不写入工作区，刷新默认展示会议。人员和实体的搜索分别限于当前标签；姓名与用户数据沿用原值。

CollectionDetail 复用 RadixTabs、ParticipantAvatar、AssistantPanel、EditDialog 和 ConfirmDialog。成员会议由 resolveScope 按资料集 ID 解析；按每场会议唯一的参与者、实体 ID 聚合，再与实际工作区记录匹配。每个身份单独计数，同名不合并。名称、头像和实体类型取自实际对象。无关联时显示相应空态。Gallery 示例 /design-system#collection-detail 使用本地只读示例数据。

页头问答沿用列表助手的同一会话、草稿及展开流程，初始为本资料集与不限时间。资料集删除只移除关联，返回资料集首页。失效的直接链接提供首页入口。冻结会议列表与资料集首页沿用各自布局。
