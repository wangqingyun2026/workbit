# Workbit API 设计文档

> **文档版本**: v1.2 | **状态**: 草稿 | **作者**: 王青云
> **创建日期**: 2026-06-17 | **最后更新**: 2026-07-13（v1.2：+logs/export、+tags 聚合端点；review-queue/my-initiated/projects/tasks query 补齐；批量审批/审批链预览「前端实现」注记——配合 UI 1:1 计划范围决策）
> **关联 PRD**: [workbit-prd.md](./workbit-prd.md)（v4.7）
> **页面视角**: [workbit-page-api-map.md](./workbit-page-api-map.md)（页面 ↔ 端点映射，与本文档同 PR 维护）
> **数据信源**: [prisma/schema.prisma](../../../prisma/schema.prisma)（实体/字段/枚举）+ PRD 业务规则
> **维护原则**: 本文档是 **API Request/Response body 的单一信源**；PRD 各 FR 接口段仅保留 `METHOD + path + 权限码` 骨架供评审，body 权威定义在此。业务规则变更先改 PRD，再同步本文档。
>
> ✅ **schema 已对齐**：`schema.prisma` 为 24 表（项目 6 态 / 任务 9 态），`ReviewAction` 含 `pending` 初始态，`seed.ts` 已含 `company_head` 角色（迁移 `20260626054055_align_schema_prd` / `20260701000000_add_review_action_pending` / `20260703000000_add_project_creator` 已应用）。本文档 Request/Response body 与 schema + PRD §6.1 单一信源对齐。

---

## 0. 全局约定

### 0.1 鉴权

- 会话：NextAuth JWT（7 天有效期），`getAuthUser()` / `requireAuth()`（见 PRD §4 鉴权与权限）
- **写接口必鉴权**：handler 首行 `requirePermission(userId, '<权限码>')`，返回非 null 即 `return denied`
- **角色（5 个，PRD §3）**：`company_head`（公司最高负责人，22 权限码全持）/ `system_admin`（运维子集，不短路）/ `dept_leader` / `project_owner` / `member`。`system_admin` 按权限码严格校验，仅运维子集；`company_head` 持全量权限码自然放行
- 权限码全集与角色映射见 PRD §4.1

### 0.2 统一响应契约（引用 PRD §4.3）

所有 `/api/v1/**` 返回 `{ code, data, message }`（`code: 0` 成功）。

| helper | HTTP | code | 用途 |
| --- | --- | --- | --- |
| `success(data, msg?)` | 200 | 0 | 成功返回 |
| `paginated(list, total, page, pageSize)` | 200 | 0 | 分页返回 `{ list, total, page, pageSize }` |
| `badRequest(msg)` | 400 | 40001 | 参数错误 |
| `unauthorized(msg?)` | 401 | 40101 | 未登录 |
| `forbidden(msg?)` | 403 | 40301 | 权限不足 |
| `notFound(msg?)` | 404 | 40401 | 资源不存在 |
| `conflict(msg)` | 409 | 40901 | 状态冲突 |

**分页**：`?page=1&pageSize=20`（默认 20，max 100）；轻量返回 `?fields=id,name`。

### 0.3 错误码表（引用 PRD §4.4）

完整错误码见 PRD §4.4。常用：参数缺失/超长分页 400·40001、未登录 401·40101、权限不足/越权指派 403·40301、资源不存在 404·40401、非法状态转换/并发冲突 409·40901。

### 0.4 通用约束（引用 PRD §4.5）

- 时区：服务端 UTC，前端本地时区渲染
- 软删除：用户 `disabled`、项目 `archived`、任务终态 `cancelled`
- 乐观锁：任务状态流转 `WHERE id=? AND status=?`，冲突 409
- 枚举值：禁传 string 字面量，用枚举成员（见 PRD §6.4）

---

## 1. AUTH 认证与会话

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/callback/credentials` | — | NextAuth 内置登录 | FR-AUTH-001 |
| GET | `/api/v1/auth/me` | 登录 | 当前用户信息（含部门/角色） | FR-AUTH-002 |
| PUT | `/api/v1/auth/password` | 登录（本人） | 修改密码 | FR-AUTH-003 |
| * | `/api/auth/signout` | 登录 | NextAuth 内置登出 | FR-AUTH-004 |

### POST /api/auth/callback/credentials
- **Request**: `{ email: string, password: string }`
- **Response**: JWT session token（设置 cookie）
- **错误**: 401 "邮箱或密码错误，或账号已被停用"

### GET /api/v1/auth/me
- **Response**: `{ id, name, email, phone, position, department: { id, name }, roles: [{ id, name, code }], avatar, status }`（不含 passwordHash）

### PUT /api/v1/auth/password
- **Request**: `{ oldPassword: string, newPassword: string }`
- **错误**: 400 "密码至少 6 位" / 400 "当前密码错误"

---

## 2. ORG 组织架构

### 2.1 部门 Department

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/departments` | `department:view` | 部门列表（含 `_count: { users, children }`） | FR-ORG-001 |
| POST | `/api/v1/departments` | `department:create` | 创建部门（仅 system_admin） | FR-ORG-002 |
| GET | `/api/v1/departments/:id` | `department:view` | 部门详情（含 parent/children/users） | FR-ORG-003 |
| PATCH | `/api/v1/departments/:id` | `department:edit` | 编辑部门（不可改 parentId） | FR-ORG-004 |
| DELETE | `/api/v1/departments/:id` | `department:delete` | 删除部门（前置校验：无子部门/成员/项目） | FR-ORG-005 |

- **POST /api/v1/departments** Request: `{ name: string, parentId?: string, sort?: int }`；自动计算 path/level
- **DELETE 前置校验失败**: 400 "该部门下存在成员/子部门/关联项目，无法删除"

### 2.2 用户 User

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/users` | `user:view` | 用户列表（org-scope 过滤） | FR-ORG-006 |
| POST | `/api/v1/users` | `user:create` | 创建用户（departmentId 必填） | FR-ORG-007 |
| GET | `/api/v1/users/:id` | `user:view` | 用户详情 | FR-ORG-008 |
| PATCH | `/api/v1/users/:id` | `user:edit` | 编辑用户信息与角色 | FR-ORG-009 |
| DELETE | `/api/v1/users/:id` | `user:disable` | 停用用户（软删除 status=disabled） | FR-ORG-010 |

- **GET /api/v1/users** Query: `?page=&pageSize=&departmentId=&status=&search=`（search 模糊姓名/邮箱）
- **POST /api/v1/users** Request: `{ name, email, password, phone?, departmentId（必填）, position?, roleIds[] }`
- **错误**: 400 "邮箱已存在" / 400 "密码至少 6 位"

### 2.3 角色权限 Role

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/roles` | 登录 | 角色列表（含 permissions + userCount） | FR-ORG-011 |
| PUT | `/api/v1/roles/:id/permissions` | `role:manage` | 角色权限配置（全量替换） | FR-ORG-012 |
| GET | `/api/v1/roles/permissions` | 登录 | 全部权限项列表（22 项） | FR-ORG-013 |

---

## 3. PROJ 项目管理

### 3.1 项目 CRUD

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/projects` | `project:view` | 项目列表（org-scope，默认排除 archived；Query: `status=&memberId=&page=`，`memberId` 过滤某成员参与的项目——用户详情「参与项目」卡用） | FR-PROJ-001 |
| POST | `/api/v1/projects` | `project:create`（全员） | 创建项目（非 company_head→pending_approval 三级审批；company_head→active 免审） | FR-PROJ-002 |
| GET | `/api/v1/projects/:id` | 项目成员/上级可见 | 项目详情 | FR-PROJ-003 |
| PATCH | `/api/v1/projects/:id` | `project:edit` | 编辑项目（不可改 status） | FR-PROJ-004 |
| DELETE | `/api/v1/projects/:id` | `project:archive` | 归档项目（completed→archived） | FR-PROJ-005 |
| POST | `/api/v1/projects/:id/restore` | `project:archive` | 恢复归档（archived→active） | FR-PROJ-006 |
| POST | `/api/v1/projects/:id/cancel` | `project:archive`（owner） | 取消项目（active→cancelled，级联取消在途任务） | FR-PROJ-016 |
| GET | `/api/v1/projects/:id/copy` | 原创建人 | 复制 rejected 项目表单数据（预填新建） | FR-PROJ-017 |

### POST /api/v1/projects ⭐
- **Request**: `{ name: string, description?: string, productLineId?: string, startDate?: date, endDate?: date, ownerId?: string（项目负责人，默认创建人）, memberIds[]?: string, linkedProjectIds[]?: string, tagIds[]?: string }`
- **Response**: 非 company_head 创建 → `{ ..., status: 'pending_approval' }`；company_head 创建 → `{ ..., status: 'active' }`
- **副作用**: 非 company_head 创建→生成三级审批链（L1 直属部门负责人 → L2 上级部门负责人 → L3 公司最高负责人，去重塌缩）→ 通知 L1（project_approval_request）；company_head 创建→免审立项→通知 owner（project_created）
- **错误**: 400 "name is required" / 400 "ownerId 用户不存在或已停用" / 400 "创建人未归属部门"
- **审批链预览（前端实现，无预览端点）**：新建页「立项审批链」卡按固定三级文案静态展示（L1 直属部门负责人 → L2 上级部门负责人 → L3 公司最高负责人，去重塌缩），不预取具体人名；company_head 创建显示「免审直接立项」

### 3.2 项目成员

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/projects/:id/members` | 项目成员可见 | 成员列表 | FR-PROJ-007 |
| POST | `/api/v1/projects/:id/members` | `project:edit`（owner） | 添加成员（**owner 跨部门邀请不受 org-scope**，通知被加成员） | FR-PROJ-008 |
| DELETE | `/api/v1/projects/:id/members/:userId` | `project:edit`（owner） | 移除成员（不可移除 owner，需先 FR-PROJ-014 转让） | FR-PROJ-010 |

- **POST members** Request: `{ userId: string }`（角色固定 `member`；负责人由创建时指定或 FR-PROJ-014 转让，不经此接口）

### 3.3 审核人配置 / 审批 / 负责人 / 健康度

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/projects/:id/reviewers` | 项目成员可见 | 审核人配置列表（默认=owner 终审） | FR-PROJ-011 |
| PUT | `/api/v1/projects/:id/reviewers` | `project:edit`（owner） | 全量替换审核人配置（代审人覆盖，终审权归 owner） | FR-PROJ-012 |
| POST | `/api/v1/projects/:id/approval` | 当前级审批人（`currentApproverId`） | 三级审批（body `{action}`：approve 当前级→下一级 / 末级→active；reject→rejected） | FR-PROJ-013 |
| POST | `/api/v1/projects/:id/transfer` | 当前项目负责人（`company_head` 覆盖） | 变更项目负责人（权限转移） | FR-PROJ-014 |
| GET | `/api/v1/projects/:id/health` | `project:view` | 项目健康度（v1.1） | FR-PROJ-015 |

- **POST approval** 运行时校验 `operator == Project.currentApproverId`（非固定权限码）；三级链 L1 直属部门负责人 → L2 上级部门负责人 → L3 公司最高负责人，去重塌缩；非当前级 403「未轮到您审批」；并发审批乐观锁 409
- **POST approval** Request: `{ action: 'approve'|'reject', comment?: string }`；`action=reject` 时 `comment` 必填
- **批量审批（前端实现，无批量端点）**：审批中心多选后前端循环逐项调用本端点 / 任务 `approve`/`reject` 端点，逐项推进各自审批链；部分失败逐项提示（「N 成功 / M 失败」），失败项保留列表
- **POST cancel** Request: `{ reason: string（必填）, confirmText: '确认取消' }`；级联取消非终态任务（含 in_review 例外）
- **GET copy** Response: 原项目可复制字段 `{ name, description, productLineId, startDate, endDate, ownerId, memberIds, rejectionReason }`（rejectionReason 来自最后一次 reject.comment）；仅 rejected + 创建人可调
- **POST transfer** Request: `{ newOwnerId: string }`；旧 owner 降 member，新 owner 升 owner（唯一）；仅当前 owner 或 `company_head` 可调
- **GET health** Response: `{ progressRate: float, memberLoads: [{ userId, inProgressTasks, estimatedHours }], riskLevel: 'normal'|'approaching'|'overdue', overdueTasks: [...] }`
- **错误（审批）**: 403「未轮到您审批」/ 409 并发冲突 / 400「驳回原因必填」
- **错误（取消）**: 400「已完成项目不可取消」/ 400「取消原因必填」/ 400「确认文字不匹配」
- **错误（复制）**: 403「仅创建人可复制」/ 400「仅 rejected 项目可复制」

---

## 4. TASK 任务管理

### 4.1 任务 CRUD

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/tasks` | `task:view` | 任务列表（org-scope，Query: projectId/status/assigneeId/priority/**tagId**/search/fields） | FR-TASK-001 |
| POST | `/api/v1/tasks` | `task:create`（全员） | 创建任务（owner→unplanned/pending，非 owner→pending_approval） | FR-TASK-002 |
| GET | `/api/v1/tasks/:id` | `task:view` | 任务详情（含 assignee/creator/reviewer/project/childTasks/collaborators/reviews） | FR-TASK-003 |
| PATCH | `/api/v1/tasks/:id` | `task:edit` | 编辑任务 | FR-TASK-004 |
| DELETE | `/api/v1/tasks/:id` | `task:delete` | 删除任务（状态校验） | FR-TASK-005 |

### POST /api/v1/tasks ⭐
- **Request**: `{ projectId: string（主项目，必填）, title: string, description?: string, priority?: 'urgent'|'high'|'medium'|'low', assigneeId?: string, dueDate?: date, estimatedHours?: float, parentTaskId?: string, linkedProjectIds[]?: string, tagIds[]?: string }`
- **Response**: owner 创建 → `{ status: 'unplanned'|'pending' }`；非 owner 创建 → `{ status: 'pending_approval' }`
- **校验**: 创建人必须是项目成员；指定 assignee 调 canAssignTo；reviewerId = 项目 owner
- **错误**: 400 "projectId/title 缺失" / 400 "Not a project member" / 403 "Cannot assign to this user"

### 4.2 状态机流转（9 态）

| METHOD | path | 权限码 | 转换 | FR |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/tasks/:id/assign` | `task:assign`（owner 直接 / 非 owner→pending_approval） | assign | FR-TASK-006 |
| POST | `/api/v1/tasks/:id/claim` | 项目成员本人 | claim | FR-TASK-007 |
| POST | `/api/v1/tasks/:id/start` | 任务负责人 | start | FR-TASK-008 |
| POST | `/api/v1/tasks/:id/submit` | 任务负责人（⚑必填 actualHours） | submit | FR-TASK-009 |
| POST | `/api/v1/tasks/:id/approve` | `task:review`（owner 终审） | approve | FR-TASK-010 |
| POST | `/api/v1/tasks/:id/reject` | `task:review`（⚑必填 comment） | reject | FR-TASK-011 |
| POST | `/api/v1/tasks/:id/restart` | 任务负责人 | restart | FR-TASK-012 |
| POST | `/api/v1/tasks/:id/cancel` | 负责人/上级（⚑必填 reason） | cancel | FR-TASK-013 |
| POST | `/api/v1/tasks/:id/reassign` | `task:assign`（状态不变，reviewer 重算） | reassign | FR-TASK-014 |
| POST | `/api/v1/tasks/:id/pause` | 任务负责人/owner（⚑必填 pauseReason） | pause | FR-TASK-026 |
| POST | `/api/v1/tasks/:id/resume` | 任务负责人/owner | resume | FR-TASK-027 |
| PATCH | `/api/v1/tasks/:id/move` | 任务可见 | 看板拖拽（sortOrder 中值插值） | FR-TASK-015 |

- **POST submit** Request: `{ actualHours: float（必填） }`
- **POST reject** Request: `{ comment: string（必填） }`
- **POST cancel** Request: `{ reason: string（必填） }`
- **POST pause** Request: `{ pauseReason: string（必填） }`；暂停后进度冻结、不计逾期扫描
- **POST assign/reassign** Request: `{ assigneeId: string, confirm?: bool（冲突时强指派） }`
- **PATCH move** Request: `{ status?: string, previousSortOrder?: float, nextSortOrder?: float }`
- **乐观锁**: 所有流转 `WHERE id=? AND status=?`，冲突 409 "Task status has changed, please refresh"
- **错误**: 409「Cannot transition from {status}」/ 400「actualHours is required for submit」/ 400「comment is required for reject」/ 400「cancelReason is required」/ 400「pauseReason is required」

### 4.3 子任务 / 协作人 / 审核记录 / 任务审核

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/tasks/:id/subtasks` | `task:view` | 子任务列表 | FR-TASK-016 |
| POST | `/api/v1/tasks/:id/subtasks` | `task:create` | 创建子任务（入参同 FR-TASK-002，projectId 继承；**最大 3 层**） | FR-TASK-016 |
| GET | `/api/v1/tasks/:id/reviews` | `task:view` | 审核历史（时间倒序） | FR-TASK-017~018 |
| POST | `/api/v1/tasks/:id/collaborators` | 任务负责人/上级 | 添加协作人 | FR-TASK-019 |
| DELETE | `/api/v1/tasks/:id/collaborators/:userId` | 任务负责人/上级 | 移除协作人 | FR-TASK-020 |
| POST | `/api/v1/tasks/:id/approve` | 项目 owner（非 owner 创建/指派审批） | 任务审核通过（pending_approval→生效） | FR-TASK-021 |
| POST | `/api/v1/tasks/:id/reject` | 项目 owner | 任务审核驳回（→cancelled） | FR-TASK-021 |

### 4.4 指派冲突 / 进度 / 关联项目 / 标签

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/tasks/assign-check` | `task:assign` | 指派冲突检测（Query: assigneeId/dueDate/estimatedHours） | FR-TASK-022 |
| POST | `/api/v1/tasks/:id/progress` | 任务 assignee | 进度更新（⚑hours 必填、note 选填） | FR-TASK-023 |
| GET | `/api/v1/tasks/:id/progress` | `task:view` | 工时流水（时间倒序） | FR-TASK-023 |
| POST | `/api/v1/tasks/:id/linked-projects` | 项目 owner / 任务创建人 | 添加关联项目 | FR-TASK-024 |
| DELETE | `/api/v1/tasks/:id/linked-projects/:pid` | 项目 owner / 任务创建人 | 取消关联 | FR-TASK-024 |
| GET | `/api/v1/tasks/:id/linked-projects` | `task:view` | 关联项目列表 | FR-TASK-024 |
| POST | `/api/v1/projects/:id/tags` | `project:edit`（owner） | 创建项目标签 | FR-TASK-025 |
| GET | `/api/v1/projects/:id/tags` | 项目成员可见 | 项目标签列表 | FR-TASK-025 |
| POST | `/api/v1/tasks/:id/tags` | `task:edit` | 任务打标签（多标签） | FR-TASK-025 |
| DELETE | `/api/v1/tasks/:id/tags/:tagId` | `task:edit` | 移除标签 | FR-TASK-025 |
| GET | `/api/v1/tags` | 登录 | **跨项目标签聚合（只读）**：org-scope 内可见项目的标签列表（含所属项目/使用计数）；标签为项目级（`Tag.projectId` 必填），增删改仍走 `/projects/:id/tags`——设置页「标签管理」聚合视图用（v1.2 新增） | FR-TASK-025 |

- **GET assign-check** Response: `{ timeConflicts: Task[], workloadLevel: 'normal'|'busy'|'saturated', risks: string[] }`
- **POST progress** Request: `{ hours: float（必填）, note?: string }`；记入 TaskProgressLog，累计 actualHours
- **POST linked-projects** Request: `{ projectIds: string[] }`
- **POST projects/:id/tags** Request: `{ name: string, color?: string }`
- **POST tasks/:id/tags** Request: `{ tagIds: string[] }`

### 4.5 任务关注

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/tasks/:id/watch` | `task:view`（org-scope 可见） | 关注任务 | FR-TASK-028 |
| DELETE | `/api/v1/tasks/:id/watch` | `task:view` | 取消关注 | FR-TASK-028 |
| GET | `/api/v1/tasks/:id/watchers` | `task:view` | 关注者列表 | FR-TASK-028 |

- 关注后任务 submit/approve/reject/cancel/reassign 状态变更通知关注者（站内，去重）
- **错误**: 409「已关注」/ 403 任务不可见 / 404 任务不存在

---

## 5. DASH 工作台 / CAL 日历

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/dashboard/overview` | 登录 | 概览（待办焦点/状态统计/待审核队列前5+总数/项目概览/团队动态） | FR-DASH-001 |
| GET | `/api/v1/dashboard/my-tasks` | 登录 | 我的任务（分状态 Tab） | FR-DASH-002 |
| GET | `/api/v1/dashboard/review-queue` | 登录（审批人） | 待我审批队列，聚合项目立项 + 任务审核（Query: `type=all\|project\|task&initiatorId=&startDate=&endDate=&page=&pageSize=`，后三项供审批中心高级筛选） | FR-DASH-003 |
| GET | `/api/v1/dashboard/my-initiated` | 登录 | 我发起的审批追踪，项目立项 + 任务审核（Query: `type=all\|project\|task&startDate=&endDate=&page=&pageSize=`，按 `creatorId` 过滤） | FR-DASH-004 |
| GET | `/api/v1/dashboard/watched-tasks` | 登录 | 我关注的任务（按最后更新倒序，不可见标注） | FR-TASK-029 |
| GET | `/api/v1/calendar/events` | 登录 | 日历事件（Query: startDate/endDate/projectId/assigneeId/mine=1） | FR-CAL-001 |

---

## 6. ANALYTICS 复盘统计

| METHOD | path | 权限 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/analytics/personal` | 登录（仅自己） | 个人效率（完成率口径：completed/(total-cancelled)） | FR-ANALYTICS-001 |
| GET | `/api/v1/analytics/projects` | 项目成员 | 项目统计 | FR-ANALYTICS-002 |
| GET | `/api/v1/analytics/team` | leader+ | 团队统计（org-scope） | FR-ANALYTICS-003 |
| GET | `/api/v1/analytics/reports/weekly` | 登录 | 周报 | FR-ANALYTICS-004 |
| GET | `/api/v1/analytics/reports/monthly` | 登录 | 月报 | FR-ANALYTICS-005 |
| GET | `/api/v1/analytics/export` | leader+ | 数据导出（Query: type/format=csv|json/startDate/endDate） | FR-ANALYTICS-006 |

---

## 7. NOTI 通知

| METHOD | path | 权限 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/notifications` | 登录 | 通知列表（Query: type/isRead/page） | FR-NOTI-001 |
| PATCH | `/api/v1/notifications/:id/read` | 登录（本人） | 标记已读 | FR-NOTI-002 |
| PATCH | `/api/v1/notifications/read-all` | 登录 | 全部已读 | FR-NOTI-003 |
| GET | `/api/v1/notifications/unread-count` | 登录 | 未读计数 | FR-NOTI-004 |
| * | （飞书 Webhook） | — | 飞书推送（lark_md 模板，v1.0 失败不重试） | FR-NOTI-005 |
| GET | `/api/v1/profile/notification-prefs` | 登录 | 获取通知偏好 | FR-NOTI-006 |
| PUT | `/api/v1/profile/notification-prefs` | 登录 | 更新通知偏好（全量替换） | FR-NOTI-007 |

**通知类型（10 种，见 PRD §6.4）**：assign / review_request / review_result / collaborator_added / deadline_reminder / task_cancelled / project_approval_request / project_approval_result / project_created / project_member_added

---

## 8. SYS 系统设置

| METHOD | path | 权限码 | 说明 | FR |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/settings/product-lines` | 登录 | 产品线列表 | FR-SYS-001 |
| POST | `/api/v1/settings/product-lines` | `system:config` | 创建产品线 | FR-SYS-002 |
| PATCH | `/api/v1/settings/product-lines/:id` | `system:config` | 编辑产品线 | FR-SYS-003 |
| DELETE | `/api/v1/settings/product-lines/:id` | `system:config` | 删除产品线（关联项目不允删） | FR-SYS-004 |
| GET | `/api/v1/settings/configs` | `system:config` | 系统配置列表（KV） | FR-SYS-005 |
| PUT | `/api/v1/settings/configs` | `system:config` | 更新系统配置（全量替换） | FR-SYS-006 |
| GET | `/api/v1/logs` | `logs:view` | 操作日志（Query: userId/entityType/entityId/action/startDate/endDate，哈希链校验） | FR-SYS-007 |
| GET | `/api/v1/logs/export` | `logs:view` | 日志导出（csv 流式下载，Query 同上；v1.2 新增，logs 页导出弹窗用） | FR-SYS-007 |
| GET | `/api/v1/files` | 登录 | 文件列表（Query: taskId） | FR-SYS-008 |
| POST | `/api/v1/files` | 登录 | 上传文件（multipart/form-data，关联 taskId） | FR-SYS-009 |
| GET | `/api/v1/files/:id/download` | 登录 | 下载文件（流式） | FR-SYS-010 |
| DELETE | `/api/v1/files/:id` | 上传者/admin | 删除文件 | FR-SYS-011 |
| GET | `/api/v1/search` | 登录 | 全局搜索（Query: q/entity，org-scope 过滤） | FR-SYS-012 |
| GET | `/api/v1/profile` | 登录 | 获取个人资料 | FR-SYS-013 |
| PUT | `/api/v1/profile` | 登录 | 更新个人资料（仅姓名/手机/职位/头像，不可改邮箱部门） | FR-SYS-014 |

---

## 9. 待 AI 补全（实现阶段）

以下在 PRD 评审阶段不阻塞，由 AI 从 `prisma/schema.prisma` + PRD 字段属性表推导生成：

- 完整 OpenAPI 3.0 spec（每端点完整的 request/response JSON Schema）
- TypeScript 类型定义（Prisma Client types → API DTO）
- 字段级校验规则（长度/范围/格式）的 Zod schema
- 接口集成测试用例（从 PRD Gherkin AC 推导）

> **维护约定**：PRD 业务规则变更 → 先改 PRD FR → 同步本文档对应端点的 Request/Response + 权限码。字段变更走 schema.prisma 迁移。本文档与 PRD §4.3/§4.4 单一信源对齐，不重复定义全局契约。

---

> **文档版本**: v1.2 | **作者**: 王青云 | **创建日期**: 2026-06-17 | 关联 PRD: [workbit-prd.md](./workbit-prd.md)（v4.7）
