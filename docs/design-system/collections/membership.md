# Meeting association management

Task 04.3 · v1.0 · 2026-12-13 UTC

Collection Detail 的会议页签使用添加会议、导入、新建会议三个动作。添加已有会议时显示名称、实际开始日和时长。已添加项禁选；搜索与暂选独立。进入会议列表的更多菜单，或使用会议详情的资料集入口，打开同一个 MembershipDialog。保存前仅修改临时勾选；关闭、取消或 Escape 放弃暂选。会议详情保留单个资料集链接及多个资料集的展开入口。

唯一业务键为 meetingId 和 collectionId 的组合。保存以打开时状态与实际编辑之差为准，向 WorkspaceProvider 请求最新可持久化状态。changeMemberships 校验两个端点、去重并仅编辑指定关联。列表内移除只针对当前 pair；十秒反馈内的撤销尝试恢复该条原关联及原 addedAt。若任一端点消失则跳过；若别处重建过则沿用当前关联。相同还原操作可重复执行。

共享 Theme、Locale、Dialog、SelectionCheckbox、Toast 与输入原语；列表独立滚动，Dialog 按 visualViewport 的可用高度约束。Gallery 使用独立示例 /design-system#collection-membership。历史问答继续以原消息快照显示；后续有效范围由现有解析器实时计算。
