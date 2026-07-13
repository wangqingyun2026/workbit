# Workbit 页面级接口映射表（Page ↔ API Map）

> **文档版本**: v1.0 | **状态**: 生效 | **作者**: 王青云 | **创建日期**: 2026-07-13
> **关联**: [workbit-api-design.md](./workbit-api-design.md)（v1.1，端点契约信源）· [workbit-prd.md](./workbit-prd.md)（v4.6，业务规则信源）· `docs/prototype/*.html` + `app.js`（视觉/交互基准）
> **定位**: 信源分层的缺口补位——PRD 管业务规则、api-design 管单端点契约、design-spec 管视觉、`app.js` 管交互行为，**「一个页面由哪些端点喂数据」由本表唯一定义**。每个功能实现会话只装载对应页面的一张小表（3~10 行），不现场推导。
> **维护约定**: 端点增删改时同步本表对应行，**与 api-design 同一 PR 修改**；页面区块增删（改原型）时同步本表。
>
> **标记说明**: `❌缺失` = 原型有此交互、api-design 未定义端点（自动成为后端横扫核对清单）· `（v1.1）` = 端点已定义但特性降级 v1.1，v1.0 隐藏入口或置灰 · 「纯前端」= 无需端点。

---

## 1. AUTH / 个人

### login.html · `/login`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 登录表单提交 | `POST /api/auth/callback/credentials` | 提交（req+email 校验通过后） | 401 → 表单错误「邮箱或密码错误，或账号已被停用」；按钮 loading 态 |
| 登录成功跳转 | `GET /api/v1/auth/me` | 登录成功后 | 拉不到会话 → 停留登录页 toast danger |

### profile.html · `/profile`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 基本信息表单 | `GET /api/v1/profile` / `PUT /api/v1/profile` | 挂载 / 保存 | 保存成功 toast success；仅姓名/手机/职位/头像可改，邮箱部门只读 |
| 修改密码卡片 | `PUT /api/v1/auth/password` | 提交 | 400「当前密码错误」「密码至少 6 位」→ 字段错误文案 |
| 账号信息卡片 | `GET /api/v1/auth/me`（角色/部门） | 挂载 | — |
| 通知偏好卡片 | `GET/PUT /api/v1/profile/notification-prefs` | 挂载 / 切换开关即保存 | toast success「偏好已更新」 |

---

## 2. DASH 工作台 / 审批中心

### dashboard.html · `/dashboard`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 指标条（待处理/待我审核/已逾期/活跃项目） | `GET /api/v1/dashboard/overview` | 挂载 | skeleton → 全 0 展示 |
| 我的任务（Tab：待我处理/进行中/已结束） | `GET /api/v1/dashboard/my-tasks` | 挂载 + Tab 切换 | 空态插画 +「去认领任务」 |
| 我的任务（Tab：我关注的） | `GET /api/v1/dashboard/watched-tasks` | Tab 激活时懒加载 | 「还没有关注任务」 |
| 待我审批卡片 | `GET /api/v1/dashboard/review-queue`（前 5 + 总数） | 挂载 | 「暂无待审批」 |
| 待我审批 →「审批」按钮 | 跳转 `/approvals`（不在工作台就地审批） | 点击 | — |
| 我发起的审批 widget（三级进度条） | `GET /api/v1/dashboard/my-initiated` | 挂载 | 「暂无发起中的审批」；进度条复用 `ApprovalProgress` |
| 即将到期卡片 | `GET /api/v1/dashboard/overview`（待办焦点子集） | 挂载 | 「近期无到期任务」 |
| 工时概览卡片（本周预估/实际/进度） | `GET /api/v1/analytics/personal`（周窗口） | 挂载 | 全 0 + 提示「本周暂无工时记录」 |
| 团队动态时间线 | `GET /api/v1/dashboard/overview`（团队动态字段） | 挂载 | 「暂无动态」 |
| widget 配置弹窗（modal-dashboard-widget-config） | 纯前端（localStorage 偏好；api-design 无契约） | 保存 | toast success「widget 配置已保存」 |

### approvals.html · `/approvals`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| Tab「待我审批」列表（子筛选 全部/项目立项/任务审核） | `GET /api/v1/dashboard/review-queue?type=all\|project\|task` | 挂载 + 子 Tab 切换 | 「暂无待审批」空态 |
| Tab「我发起的」列表（子筛选同上） | `GET /api/v1/dashboard/my-initiated?type=all\|project\|task` | Tab 激活时懒加载 | 「暂无发起中的审批」 |
| 立项通过弹窗（modal-approve-proj，意见选填） | `POST /api/v1/projects/:id/approval`（`{action:'approve',comment?}`） | 弹窗确认 | 403「未轮到您审批」/ 409 并发冲突 → toast danger + 刷新列表 |
| 立项驳回弹窗（modal-reject-proj，原因必填） | `POST /api/v1/projects/:id/approval`（`{action:'reject',comment}`） | 弹窗确认（必填校验先行） | 400「驳回原因必填」被前端拦截；成功 toast warning「已驳回」 |
| 任务验收通过弹窗（modal-approve-task） | `POST /api/v1/tasks/:id/approve` | 弹窗确认 | 409 状态已变 → toast danger + 刷新 |
| 任务驳回弹窗（modal-reject-task，意见必填） | `POST /api/v1/tasks/:id/reject`（`{comment}`） | 弹窗确认 | 400「comment is required」被前端拦截 |
| 立项/任务详情弹窗（modal-approval-detail-*） | `GET /api/v1/projects/:id`（含 approvals 链）/ `GET /api/v1/tasks/:id` | 点「详情」 | 弹窗内 skeleton |
| 批量审批（batch-bar + modal-batch-approval） | 前端循环逐项调用单项审批端点（api-design §3.3「批量审批」注记，无批量端点），逐项推进各自审批链 | 弹窗确认 | 部分失败 → toast warning「N 成功 / M 失败」+ 保留失败项 |
| 高级筛选弹窗（modal-approval-filter：类型/状态/发起人/时间） | 同列表端点 + Query `initiatorId=&startDate=&endDate=`（api-design v1.2 已定义） | 应用筛选 | — |

### approval-result.html · `/approvals`（立项追踪详情视图）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 三级审批进度卡（chain 节点态） | `GET /api/v1/projects/:id`（含 approvals，按 level 升序） | 挂载 | 已驳回 → 链上标红 + 「复制并重新提交」入口 |
| 审批记录时间线 | 同上（approvals[].action/comment/时间） | 挂载 | 「等待 L1 审批」单节点 |
| 「复制并重新提交」（rejected 时） | `GET /api/v1/projects/:id/copy` → 预填 `/projects/new` | 点击 | 403「仅创建人可复制」/ 400「仅 rejected 项目可复制」 |

---

## 3. ORG 组织架构

### org.html · `/org`（Tab：部门架构/用户管理/角色权限）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 部门树卡片 | `GET /api/v1/departments`（含 `_count`） | 挂载 | 「暂无部门」+ 新建入口（有权者） |
| 部门详情侧卡 | `GET /api/v1/departments/:id` | 点树节点 | skeleton |
| 新建部门弹窗（modal-new-dept） | `POST /api/v1/departments` | 弹窗提交 | 403 无 `department:create` → 按钮不可见；400 → 字段错误 |
| 用户列表 Tab | `GET /api/v1/users?page=&departmentId=&status=&search=` | Tab 激活 + 筛选/翻页 | 「未找到用户」 |
| 邀请用户弹窗（modal-invite-user） | `POST /api/v1/users` | 弹窗提交 | 400「邮箱已存在」→ 字段错误文案 |
| 角色权限 Tab | 跳转 `/org/roles` | Tab 点击 | — |

### dept-detail.html · `/org/departments/[id]`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 部门信息 + 成员列表 + 子部门 | `GET /api/v1/departments/:id`（含 parent/children/users） | 挂载 | 子部门空 → 「暂无子部门」 |
| 编辑部门弹窗（modal-edit-dept） | `PATCH /api/v1/departments/:id`（不可改 parentId） | 弹窗提交 | 403 → 入口隐藏 |
| 数据权限说明卡 | 纯前端（静态说明） | — | — |

### user-detail.html · `/org/users/[id]`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 基本信息 + 权限说明 | `GET /api/v1/users/:id` | 挂载 | 404 → 「用户不存在」页 |
| 编辑用户弹窗（modal-edit-user：信息/角色/部门调动） | `PATCH /api/v1/users/:id` | 弹窗提交 | 403 无 `user:edit` → 入口隐藏 |
| 停用账号 | `DELETE /api/v1/users/:id`（软删除） | 确认弹窗 | toast success「已停用」 |
| 参与项目卡片 | `GET /api/v1/projects?memberId=`（api-design v1.2 已定义） | 挂载 | 「未参与项目」 |
| 最近操作卡片 | `GET /api/v1/logs?userId=` | 挂载 | 「暂无操作记录」 |

### roles.html · `/org/roles`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 角色列表（含人数） | `GET /api/v1/roles` | 挂载 | — |
| 权限码矩阵（22 码勾选） | `GET /api/v1/roles/permissions` + `PUT /api/v1/roles/:id/permissions`（全量替换） | 挂载 / 保存 | 403 无 `role:manage` → 矩阵只读；保存 toast success |

---

## 4. PROJ 项目

### projects.html · `/projects`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 项目卡片列表（状态筛选 全部/进行中/待审批/已完成/已驳回） | `GET /api/v1/projects?status=`（org-scope，默认排除 archived） | 挂载 + 筛选切换 | 「未找到匹配的项目」+ 清空筛选 |
| 新建项目按钮 | 跳转 `/projects/new` | 点击 | — |
| 归档项目入口 | 跳转 `/projects/archived` | 点击 | — |
| 卡片点击 | 跳转 `/projects/[id]`（详情/看板） | 点击 | — |

### project-new.html · `/projects/new`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 创建表单（名称必填/产品线/日期/负责人/成员） | `POST /api/v1/projects` | 提交（req 校验通过） | 400 逐条映射字段错误；成功 toast「已提交，待三级审批」→ 跳审批追踪 |
| 产品线下拉 | `GET /api/v1/settings/product-lines` | 挂载 | 空 → 「暂无产品线，联系管理员配置」 |
| 成员选择器 | `GET /api/v1/users`（org-scope） | 挂载/搜索 | — |
| 立项审批链预览卡 | 前端静态文案（api-design §3.1「审批链预览」注记，无端点）：三级链固定文案，不预取人名 | 挂载 | company_head 创建 → 显示「免审直接立项」 |
| 复制重提预填（?copyFrom=:id） | `GET /api/v1/projects/:id/copy` | 带参挂载 | 显示 rejectionReason 横幅「上次驳回原因」 |

### project-board.html · `/projects/[id]/board`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 项目头（名称/状态/负责人/成员数/任务数） | `GET /api/v1/projects/:id` | 挂载 | 404/无权 → 「项目不存在或不可见」 |
| 进度概览条 | `GET /api/v1/tasks?projectId=&fields=`（状态聚合） | 挂载 | 0 任务 → 进度 0% |
| 9 列看板卡片 | `GET /api/v1/tasks?projectId=`（按 status 分组渲染 9 列） | 挂载 | 各列空态；卡片点击 → `/tasks/[id]` |
| 拖拽流转（无门禁转换，如 pending→in_progress） | 对应状态端点（`start`/`claim` 等，按 `FLOW` 表）+ `PATCH /api/v1/tasks/:id/move`（列内排序） | drop 到合法列（合法列高亮） | 非法列 → 不高亮，drop 无效 + toast danger（`illegalReason` 文案） |
| 拖拽流转（门禁转换：submit/reject/pause） | GatedDialog 收必填字段 → `POST /api/v1/tasks/:id/submit`（actualHours）/ `reject`（comment）/ `pause`（pauseReason）——**非裸 move** | drop → 先弹窗后提交 | 弹窗空提交被必填校验拦；409 → toast + 刷新看板 |
| 列头「+」新建任务 | 跳转/弹窗 `POST /api/v1/tasks`（预选 projectId） | 点击 | — |
| 负责人变更弹窗（modal-transfer-owner） | `POST /api/v1/projects/:id/transfer` | 弹窗确认 | 400「新负责人须为项目成员」；成功 toast + 刷新头部 |
| 工具条筛选（负责人/优先级/标签/搜索） | 同看板端点 + Query（assigneeId/priority/search） | 筛选变更 | — |

### project-settings.html · `/projects/[id]/settings`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 成员管理卡 + 添加成员弹窗（modal-members） | `GET/POST /api/v1/projects/:id/members`（owner 跨部门邀请不受 org-scope） | 挂载 / 弹窗提交 | 重复添加 → 409 toast |
| 移除成员 | `DELETE /api/v1/projects/:id/members/:userId` | 行内操作确认 | 移除 owner → 400「需先转让」 |
| 审核人配置卡（modal-reviewer-config） | `GET/PUT /api/v1/projects/:id/reviewers`（v1.1，FR-PROJ-011/012） | v1.0 置灰 +「v1.1 规划中」 | — |
| 产品线卡 | `PATCH /api/v1/projects/:id`（productLineId）+ `GET /api/v1/settings/product-lines` | 保存 | — |
| 负责人变更弹窗（modal-transfer-owner） | `POST /api/v1/projects/:id/transfer` | 弹窗确认 | 同 board 页 |
| 归档确认弹窗（modal-archive-confirm） | `DELETE /api/v1/projects/:id`（completed→archived） | 弹窗确认 | 400 非 completed → toast「仅已完成项目可归档」 |
| 取消项目弹窗（modal-cancel-project：原因必填 + 确认文字） | `POST /api/v1/projects/:id/cancel`（`{reason,confirmText}`，级联取消在途任务） | 弹窗确认 | 400「确认文字不匹配」/「已完成项目不可取消」 |

### project-stats.html · `/projects/[id]/stats`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 任务状态分布 / 成员工时排行 / 工时趋势 | `GET /api/v1/analytics/projects?projectId=` | 挂载 | 「暂无统计数据」 |
| 项目健康度卡 | `GET /api/v1/projects/:id/health`（v1.1，FR-PROJ-015） | v1.0 卡片隐藏或「v1.1 规划中」横幅 | — |

### projects-archived.html · `/projects/archived`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 归档项目卡片列表 | `GET /api/v1/projects?status=archived` | 挂载 | 「暂无归档项目」 |
| 恢复按钮 | `POST /api/v1/projects/:id/restore`（archived→active） | 确认弹窗 | 403 非 `project:archive` → 按钮隐藏 |

---

## 5. TASK 任务

### tasks.html · `/tasks`（Tab：待我处理/进行中/已结束；看板视图入口）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 任务列表（三 Tab 按状态组过滤） | `GET /api/v1/tasks?status=&assigneeId=me&page=`（org-scope） | 挂载 + Tab 切换 + 翻页 | 空态插画 +「新建任务」 |
| 看板视图切换 | 跳转 `/tasks`（看板 Tab，见 tasks-board） | 点击 | — |
| 新建任务按钮 | 跳转 `/tasks/new` | 点击 | — |

### tasks-board.html · `/tasks`（我的任务看板视图）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 9 列看板（跨项目，卡片标项目名） | `GET /api/v1/tasks?assigneeId=me`（按 status 分组渲染） | 挂载 | 各列空态 |
| 拖拽流转（无门禁/门禁两类） | 同 project-board 拖拽两行（`FLOW`/`FLOW_MODAL` + GatedDialog：modal-submit/modal-pause/modal-reject） | drop | 同 project-board |

### task-new.html · `/tasks/new`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 创建表单（projectId/title 必填，优先级/负责人/截止/预估） | `POST /api/v1/tasks` | 提交 | 400「Not a project member」等 → 字段/toast；非 owner 创建成功 → toast「已提交，待项目负责人审核」 |
| 所属项目下拉 | `GET /api/v1/projects`（我可见的 active 项目） | 挂载 | 空 → 「暂无可选项目」 |
| 负责人选择 + 冲突检测面板 | `GET /api/v1/tasks/assign-check?assigneeId=&dueDate=&estimatedHours=` | 选择负责人/改截止日时 | busy/saturated → 黄色风险面板 + 红色「仍要指派」确认（`confirm` 语义） |
| 创建规则/字段约束说明卡 | 纯前端（静态） | — | — |

### task-detail.html · `/tasks/[id]`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 任务头 + 字段属性卡 | `GET /api/v1/tasks/:id`（含 assignee/reviewer/project/childTasks/collaborators/reviews） | 挂载 | 404/无权 → 「任务不存在或不可见」 |
| 状态流转操作条（按当前态显示按钮组，`data-actions` 同构） | 排期/认领 `POST assign`/`claim` · 开始 `POST start` · 恢复 `POST resume` · 重启 `POST restart`（均 `/api/v1/tasks/:id/*`） | 按钮点击（无门禁类直调） | 409 乐观锁冲突 → toast「状态已变化，请刷新」 |
| 提交审核弹窗（modal-submit-t，actualHours 必填） | `POST /api/v1/tasks/:id/submit` | 弹窗确认 | 400 被前端必填校验拦 |
| 通过验收弹窗（modal-approve-t，含工时对比） | `POST /api/v1/tasks/:id/approve` | 弹窗确认 | 403 非 reviewer → 按钮不可见 |
| 驳回弹窗（modal-reject-t，comment 必填） | `POST /api/v1/tasks/:id/reject` | 弹窗确认 | 同上 |
| 暂停弹窗（modal-pause-t，pauseReason 必填） | `POST /api/v1/tasks/:id/pause` | 弹窗确认 | 暂停后操作条切 paused 组、进度冻结 |
| 取消弹窗（modal-cancel-t，reason 必填 + 不可逆警示） | `POST /api/v1/tasks/:id/cancel` | 弹窗确认 | 终态不可再流转 |
| 记录工时弹窗（modal-log-time，hours>0） | `POST /api/v1/tasks/:id/progress` | 弹窗确认 | 400 hours≤0 前端拦；成功追加进度日志 |
| 进度日志 Tab | `GET /api/v1/tasks/:id/progress`（时间倒序） | Tab 激活 | 「暂无进度记录」 |
| 审核历史 Tab | `GET /api/v1/tasks/:id/reviews` | Tab 激活 | 「尚无审核记录」 |
| 关联项目 Tab | `GET /api/v1/tasks/:id/linked-projects`（v1.1，F-TASK-07） | v1.0 Tab 隐藏或只展示主项目 | — |
| 标签 Tab + 打标 | `GET /api/v1/projects/:id/tags`（可选池）+ `POST /api/v1/tasks/:id/tags` / `DELETE .../tags/:tagId` | Tab 激活 / 选择器操作 | 「项目暂无标签」 |
| 子任务卡（≤3 层）+ 添加弹窗（modal-subtask） | `GET/POST /api/v1/tasks/:id/subtasks` | 挂载 / 弹窗提交 | 第 4 层 → 400 拒绝 |
| 关注按钮（星标）+ 关注者卡 | `POST/DELETE /api/v1/tasks/:id/watch` + `GET /api/v1/tasks/:id/watchers` | 点击 / 挂载 | 重复关注 409 → 按已关注态处理 |
| 协作人卡 + 添加弹窗（modal-collaborator） | `POST /api/v1/tasks/:id/collaborators` / `DELETE .../collaborators/:userId` | 弹窗提交 / 行内移除 | — |
| 编辑弹窗（modal-task-edit） | `PATCH /api/v1/tasks/:id` | 弹窗保存 | 终态编辑 → 409「须 restart 后再编辑」toast |
| 指派弹窗（modal-task-assign，含冲突检测面板） | `GET /api/v1/tasks/assign-check` → `POST /api/v1/tasks/:id/assign` 或 `reassign`（`{assigneeId,confirm?}`） | 选人时检测 / 确认提交 | 403「Cannot assign to this user」（org-scope）；冲突未 confirm → 400 |

---

## 6. CAL 日历

### calendar.html / calendar-week.html / calendar-day.html · `/calendar`（月/周/日视图）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 事件网格（多维着色） | `GET /api/v1/calendar/events?startDate=&endDate=&projectId=&assigneeId=&mine=1` | 挂载 + 视图/区间切换 + 「只看我的」 | 「本区间无任务」 |
| 任务快视弹窗（modal-calendar-task-quickview） | `GET /api/v1/tasks/:id` | 点事件块 | 弹窗 skeleton |
| 改期弹窗（modal-calendar-reschedule，仅月视图原型） | `PATCH /api/v1/tasks/:id`（dueDate） | 弹窗确认 | 终态任务 → 409 toast |

---

## 7. ANALYTICS 复盘统计

### analytics.html · `/analytics`（Tab：个人效率/项目统计/团队统计/报表导出）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 个人效率 Tab（工时趋势/状态分布） | `GET /api/v1/analytics/personal` | 挂载/Tab 激活 | 「暂无数据」 |
| 项目统计 Tab（项目进度对比） | `GET /api/v1/analytics/projects` | Tab 激活 | 同上 |
| 团队统计 Tab（成员工时排行） | `GET /api/v1/analytics/team`（leader+，org-scope） | Tab 激活 | 403 → Tab 隐藏（member 不可见） |
| 周报/月报卡 | 跳转 `/analytics/reports/weekly` `/analytics/reports/monthly` | 点击 | — |
| 下钻弹窗（modal-analytics-drilldown） | `GET /api/v1/tasks?`（按下钻维度过滤） | 点图表元素 | — |
| 导出弹窗（modal-analytics-export） | `GET /api/v1/analytics/export?type=&format=csv\|json`（leader+；页面属 v1.2，v1.0 移除入口） | 弹窗确认 | 403 → 入口隐藏 |

### analytics-personal.html · `/analytics`（个人 Tab）· analytics-team.html ·（团队 Tab）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 个人页三卡（工时趋势/状态分布/完成趋势） | `GET /api/v1/analytics/personal` | 挂载 | 「暂无数据」 |
| 团队页两卡（成员工时排行/部门完成率对比） | `GET /api/v1/analytics/team` | 挂载 | 403 member → 页面不可达 |

### analytics-projects.html · `/analytics/projects` · analytics-project-detail.html ·（项目下钻）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 项目进度对比 + 项目明细表 | `GET /api/v1/analytics/projects` | 挂载 | 「暂无项目数据」 |
| 单项目下钻（状态分布/成员工时/完成率趋势） | `GET /api/v1/analytics/projects?projectId=` | 点明细行 | — |

### analytics-report-weekly.html · `/analytics/reports/weekly` · analytics-report-monthly.html · `/analytics/reports/monthly`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 周报（本周完成/工时与偏差/每日工时） | `GET /api/v1/analytics/reports/weekly` | 挂载 | 「本周暂无记录」 |
| 月报（交付率/工时趋势/交付分布） | `GET /api/v1/analytics/reports/monthly` | 挂载 | 同上 |
| 导出弹窗 | 同 analytics 导出行（v1.2 隐藏入口） | — | — |

---

## 8. NOTI 通知 / SYS 设置 / 日志

### notifications.html · `/notifications`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 通知列表（筛选 全部/项目审批/任务审核/任务指派/系统） | `GET /api/v1/notifications?type=&isRead=&page=` | 挂载 + 筛选 | 「暂无通知」 |
| 单条已读 / 全部已读 | `PATCH /api/v1/notifications/:id/read` / `PATCH /api/v1/notifications/read-all` | 点击 | 乐观更新，失败回滚 + toast |
| 顶栏铃铛未读数（全局壳） | `GET /api/v1/notifications/unread-count` | 挂载 + 轮询 | 0 → 不显示红点 |
| 推送通道卡（站内/飞书开关） | `GET/PUT /api/v1/profile/notification-prefs` | 切换即保存 | toast success |
| 按类型订阅卡 | 同上（逐 notificationType × channel） | 切换即保存 | — |

### settings.html · `/settings`（Tab：产品线/系统配置/通知偏好）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 产品线标签卡 | `GET /api/v1/settings/product-lines` + 跳转产品线管理 | 挂载 | 「暂无产品线」 |
| 系统配置卡 + 编辑弹窗（modal-sysconfig-edit） | `GET/PUT /api/v1/settings/configs`（`system:config`） | 挂载 / 弹窗保存 | 403 → Tab 隐藏 |
| 飞书推送卡（webhook 配置） | `GET/PUT /api/v1/settings/configs`（feishu 键） | 保存 | — |
| 任务标签管理卡（modal-tag-manage/modal-tag-create） | `GET /api/v1/tags`（跨项目聚合只读，api-design v1.2 新增）；增删改跳转对应项目设置（标签为项目级，`Tag.projectId` 必填不改 schema） | 挂载 / 行内跳转 | 「暂无标签」 |
| 按类型订阅卡 | `GET/PUT /api/v1/profile/notification-prefs` | 切换即保存 | — |

### settings-product-lines.html · `/settings`（产品线管理）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 产品线列表 | `GET /api/v1/settings/product-lines` | 挂载 | 「暂无产品线」+ 新建 |
| 新建/编辑弹窗（modal-productline-create/edit） | `POST` / `PATCH /api/v1/settings/product-lines(/:id)`（`system:config`） | 弹窗提交 | 403 → 按钮隐藏 |
| 删除确认弹窗（modal-productline-delete） | `DELETE /api/v1/settings/product-lines/:id` | 弹窗确认 | 400「存在关联项目不允删」→ toast danger |

### settings-files.html · `/settings`（文件管理）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 文件列表（按任务关联） | `GET /api/v1/files?taskId=` | 挂载 + 筛选 | 「暂无文件」 |
| 上传 | `POST /api/v1/files`（multipart，关联 taskId） | 选择文件 | 超限/类型错 → toast danger |
| 下载 / 删除 | `GET /api/v1/files/:id/download` / `DELETE /api/v1/files/:id`（上传者/admin） | 行内操作 | 403 → 按钮隐藏 |

### logs.html · `/logs`

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 日志表格 | `GET /api/v1/logs?userId=&entityType=&action=&startDate=&endDate=`（`logs:view`，哈希链校验） | 挂载 + 筛选/翻页 | 403 → 页面不可达（导航隐藏）；「暂无日志」 |
| 详情弹窗（modal-log-detail） | 纯前端（列表行内数据展开，无单独端点） | 点行 | — |
| 筛选弹窗（modal-log-filter） | 同列表端点 Query | 应用 | — |
| 导出弹窗（modal-log-export) | `GET /api/v1/logs/export`（csv 流，api-design v1.2 新增，`logs:view`） | 弹窗确认 | 403 → 入口隐藏 |

### 全局壳（Sidebar + 顶栏，全页面共享）

| 区块/交互 | 端点 | 触发时机 | 空态/失败表现 |
| --- | --- | --- | --- |
| 侧边栏徽标（审批中心/通知计数） | `GET /api/v1/dashboard/review-queue`（总数）+ `GET /api/v1/notifications/unread-count` | 挂载 + 轮询 | 0 → 无徽标 |
| 顶栏全局搜索 | `GET /api/v1/search?q=&entity=`（org-scope） | 输入回车（`/` 快捷键聚焦） | 「无结果」 |
| 顶栏面包屑 / 通知铃 | 纯前端路由生成 / 同未读数端点 | — | — |
| 当前用户区（头像/角色/登出） | `GET /api/v1/auth/me` + `POST /api/auth/signout` | 挂载 / 点登出 | — |

---

> **口径**: 本表覆盖 `docs/prototype/` 全部 34 个产品页（`ui-comparison-shadcn-vs-handwritten.html` 为方案对比文档、非产品页，不入表）。原 `❌缺失` 6 项已随 api-design v1.2（2026-07-13）全部决策清零：批量审批与审批链预览=前端实现（api-design §3.3/§3.1 注记）；审批高级筛选、参与项目过滤=Query 补齐；日志导出、标签聚合=新端点（`GET /logs/export`、`GET /tags`）。端点增删改仍与 api-design 同 PR 同步本表，禁止实现会话现场发明。
