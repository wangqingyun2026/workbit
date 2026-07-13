---
date: 2026-06-29
status: 待审阅
范围: 审计报告 7 个阻断级 P0 + 护栏修复（11 项重要差距留待下一 plan）
关联信源:
  - docs/specs/workbit-prd.md（PRD v4.5 §1.3 / §2.3 / §2.5 / §7 / §8）
  - docs/specs/workbit-api-design.md（API body）
  - docs/specs/workbit-design-spec.md（令牌/组件）
  - prisma/schema.prisma（数据模型，单一信源）
  - docs/reviews/审计报告.md（Gap 来源，3 处描述已校准为过时）
---

# P0 阻断级缺口补齐 —— 实现设计

## 1. 背景与审计校准

`docs/reviews/审计报告.md` 列出 18 项 P0 缺口（7 阻断 + 11 重要）。逐项校准现状后发现**审计报告 3 处描述过时**，实际工作量小于报告暗示：

| 审计项 | 报告描述 | 校准后实际 |
|---|---|---|
| P0-6 审批队列 | "`/dashboard/review-queue` 路由缺失" | API `GET /api/v1/dashboard/review-queue` **已存在**（仅查 `in_review`）；缺的是前端页 + 查询逻辑扩展（聚合 `pending_approval`） |
| P0-7 全局导航 | "侧边栏缺失，各页面是孤岛" | `src/components/layout/Sidebar.tsx` **已存在**（240px / sidebar 令牌 / 9 菜单），根因是 `layout.tsx` 未引用 + 缺审批入口与用户区 |
| 路由信源 | 报告沿用 `/dashboard/review-queue` | PRD §2.3 信源规定审批中心路由为 **`/approvals`**；以 PRD 为准 |

**数据层结论**：schema 已全量对齐 PRD（迁移 `20260626054055` 已应用），24 表含 `ProjectApproval` / `Project.currentApproverId` / `currentApprovalLevel` / `Task.reviewerId` / `pausedAt` / `cancelReason` 等全部就绪。**本设计零数据库迁移。**

**状态机结论**：`src/lib/task-machine.ts` 已支持 `pending_approval → ['unplanned','cancelled']`，任务审核只需在 `approve/reject` 端点加分支，无需改 machine。

## 2. 范围

### In-Scope（本次实现）
- **P0-1** 项目创建表单（FR-PROJ-002）
- **P0-2** 项目三级审批（FR-PROJ-013）
- **P0-3** 任务创建表单（FR-TASK-002）
- **P0-4** 任务审核 pending_approval（FR-TASK-021）
- **P0-5** 任务详情状态流转按钮（FR-TASK-006~014）
- **P0-6** 审批中心 `/approvals`（FR-DASH-003）
- **P0-7** 全局导航接入（§2.5 IA）
- **护栏修复**：枚举字面量 → 成员；POST projects 补权限门禁

### Out-of-Scope（下一 plan，11 项重要差距）
项目取消/复制重提（FR-PROJ-016/017）、任务暂停/恢复（FR-TASK-026/027）、指派冲突检测（FR-TASK-022）、进度日志（FR-TASK-023）、多项目关联 CRUD（FR-TASK-024）、标签 CRUD（FR-TASK-025）、关注（FR-TASK-028/029）、成员移除任务重分配（FR-PROJ-010）。

> 注：pause/resume 端点不在本次，但任务详情按钮矩阵预留 `paused` 态展示（不渲染 pause/resume 操作按钮，留待下一 plan）。

## 3. 总原则

1. **信源优先**：路由、字段、状态转换、文案全部以 PRD §2.3/§7/§8 为准；审计报告过时描述不采信。
2. **零迁移**：不动 schema；审批链固化方案复用现有 `ProjectApproval` + `Project.currentApproverId/Level`。
3. **复用优先**：Sidebar / task-machine / org-scope / 9 个任务状态机端点均已存在 → 本期是「接入 + 补全 + 扩展」。
4. **防幻觉（PRD §4.7）**：枚举禁传字面量（顺手修 [tasks/route.ts](src/app/api/v1/tasks/route.ts) 既有 bug）；不新增字段/枚举；审批门禁按 PRD 走 `currentApproverId` 运行时匹配，**不新增权限码**（`project:create` / `task:review` / `task:assign` 已在 seed 定义）。
5. **侧边栏全显**（已与用户确认）：菜单对所有角色可见，安全性由 `org-scope` 数据过滤兜底；权限码裁剪留待后续精细化。

## 4. 模块设计

### 4.1 全局导航（P0-7）

**根因**：`src/app/layout.tsx` 仅渲染 `{children}`，未引用已存在的 `<Sidebar>`。

| 改动 | 文件 | 内容 |
|---|---|---|
| 接入侧边栏 | `src/app/layout.tsx` | 包裹结构：`<Sidebar/>` + 主内容区 `<main className="md:ml-[var(--sidebar-width)]">`；底部保留 SessionProvider/Providers（若已有） |
| 补审批入口 | `src/components/layout/Sidebar.tsx` | `NAV_ITEMS` 增加 `{ href: '/approvals', label: '待我审批', icon: ClipboardCheck }`，置于「项目」之后 |
| 底部用户区 | `src/components/layout/Sidebar.tsx` | `<aside>` 底部增用户区：头像 + 姓名（`GET /api/v1/auth/me`）+ 登出按钮（`POST /api/v1/auth/logout` → 跳登录） |
| 移动端 | `src/components/layout/MobileTabBar.tsx` | 已存在，确认在 `<1024px` 渲染且含核心入口（工作台/项目/任务/审批/我的） |
| 令牌 | `src/app/globals.css` | 确认 `--sidebar-width: 240px` 已定义；侧边栏背景用 `bg-sidebar`（design-spec §2 令牌） |

**菜单结构（全显，无角色裁剪）**：工作台 `/dashboard` · 组织架构 `/org` · 项目 `/projects` · **待我审批 `/approvals`（新增）** · 任务 `/tasks` · 日历 `/calendar` · 复盘统计 `/analytics` · 通知 `/notifications` · 设置 `/settings` · 操作日志 `/logs`。

### 4.2 项目闭环（P0-1 创建表单 + P0-2 三级审批）

#### 4.2.1 创建表单 `/projects/new`（FR-PROJ-002）

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| name | text | ✅ | 项目名称 |
| description | textarea | — | 描述 |
| productLineId | select | — | 产品线（`GET /api/v1/settings/product-lines`） |
| startDate / endDate | date | — | 起止日期 |
| ownerId | select | ✅(默认自己) | 项目负责人；不填默认创建人 |
| memberIds | multi-select | — | 初始成员（`GET /api/v1/users?status=active`） |

- 提交按钮文案 "创建项目"；表单下方提示 "项目需经直属部门负责人 → 上级部门负责人 → 公司最高负责人三级审批，全部通过后立项"。
- 提交后：非最高负责人 → 跳转项目详情展示审批进度；最高负责人 → 直接立项跳详情。
- 组件：shadcn `Input/Textarea/Select/Button/Card` + design-spec 令牌；max-w-2xl（PRD §2.5 模板）。

#### 4.2.2 POST `/api/v1/projects` 改造

当前 [route.ts](src/app/api/v1/projects/route.ts) POST 直接创建为 `active`、无审批、无权限门禁。改造：

```
1. requirePermission(user.id, 'project:create') → 非空 return denied
2. 校验 name；校验 ownerId/memberIds 均 active 用户
3. 生成审批链 chain = generateApprovalChain(creator)  // §5
4. 事务创建：
   - Project: ownerId, productLineId, dates, members[]
     · status = chain.length===0 ? active : pending_approval   // company_head 免审 → 空链
     · currentApproverId = chain[0]?.approverId ?? null
     · currentApprovalLevel = chain[0]?.level ?? null
     · 预创建 chain.length 条 ProjectApproval（固化 approverId/level，action=approve, comment=null）  // §5 固化方案
5. 通知：
   - 免审（active）：通知 owner —— type=project_created
   - 待审（pending_approval）：通知 chain[0].approverId —— type=project_approval_request
6. 返回 project（include approvals + currentApprover）
```

#### 4.2.3 新端点 `POST /api/v1/projects/[id]/approval`（FR-PROJ-013）

| 项 | 内容 |
|---|---|
| 门禁 | `project.currentApproverId === user.id`（运行时匹配，**非权限码**，PRD §FR-DASH-003/§FR-PROJ-013 明确）；不匹配 → `forbidden` |
| 入参 | `{ action: 'approve' 或 'reject', comment?: string }`；reject 必填 comment |
| approve | `level < N` → `currentApprovalLevel++`、`currentApproverId=chain[level+1].approverId`、通知下一级 `project_approval_request`；`level===N`（末级） → `status=active`、`currentApproverId=null`、通知 owner `project_created` |
| reject | 更新当前 level 的 ProjectApproval 记录 `action=reject, comment`；`status=rejected`、`currentApproverId=null`；通知 creator `project_approval_result` |
| 记录 | 操作日志（OperationLog） |

#### 4.2.4 项目详情审批区（`src/app/projects/[id]/page.tsx`）

- `GET /api/v1/projects/[id]` include 补 `approvals: { include: approver } orderBy level` + `currentApprover`。
- 详情页新增「审批进度」卡片：三级进度条（L1 直属 / L2 上级部门 / L3 最高负责人，按塌缩后实际级数），标记当前级；当前级审批人显示「通过 / 驳回」按钮（驳回弹 reason Modal）。

### 4.3 任务闭环（P0-3 创建表单 + P0-4 审核 + P0-5 详情按钮）

#### 4.3.1 创建表单 `/tasks/new`（FR-TASK-002）

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| projectId | select | ✅ | 所属项目（仅 `active` 项目；`GET /api/v1/projects?status=active`） |
| title | text | ✅ | 任务标题 |
| description | textarea | — | |
| priority | select | — | low/medium/high/urgent |
| assigneeId | select | — | 负责人（项目成员；跨部门经 canAssignTo 校验） |
| dueDate | date | — | 截止日期 |
| estimatedHours | number | — | 预估工时 |
| parentTaskId | select | — | 父任务（可选） |

- 提交调 `POST /api/v1/tasks`。

#### 4.3.2 POST `/api/v1/tasks` 改造

当前 [route.ts](src/app/api/v1/tasks/route.ts) POST 用字符串字面量 `status: 'pending'`/`'unplanned'`（违反护栏），且无 pending_approval 分支。改造：

```
1. 校验 projectId/title；校验创建人是项目成员（已有逻辑）
2. assigneeId 调 canAssignTo（已有）
3. 判定创建人是否项目负责人（项目内 role in ['owner','manager']）或 company_head
4. status 计算（用枚举成员 TaskStatus.*，禁字面量）：
   - 创建人是 owner/manager/company_head → assigneeId ? pending : unplanned
   - 否则（普通成员创建/指派）→ pending_approval（无论是否指定 assignee）
5. 普通成员创建 → status=pending_approval 且 reviewerId=project.ownerId（项目负责人为审核人），通知其 type=review_request（任务待审）
6. owner/manager 创建 + 指派 → reviewerId = resolveReviewer(projectId, assigneeId)（org-scope 已有）；通知 assignee type=assign
```

#### 4.3.3 扩展 `/approve` `/reject` 处理 pending_approval（FR-TASK-021）

现有 [approve](src/app/api/v1/tasks/[id]/approve/route.ts) / [reject](src/app/api/v1/tasks/[id]/reject/route.ts) 仅处理 `in_review`。增加分支（task-machine 已允许转换）：

| 当前态 | approve | reject |
|---|---|---|
| in_review（现有） | → completed，记录 TaskReview，通知 assignee `review_result` | → rejected，记录 TaskReview(comment)，通知 assignee `review_result` |
| **pending_approval（新增）** | → unplanned，记录 TaskReview，通知 creator `review_result`（通过） | → cancelled，记 cancelledAt+cancelReason，通知 creator `task_cancelled` |

- 门禁：`task:review` 权限码（已有）+ 资源所有权 `task.reviewerId===user.id`（或 company_head 超管覆盖）。in_review 审核人 = submit 时 resolveReviewer 解析结果；pending_approval 审核人 = project.ownerId（创建时已写入 reviewerId，故 review-queue `reviewerId===user` 可正确聚合）。
- reject 必填 comment/reason（task-machine §8.2 强制）。

#### 4.3.4 任务详情操作栏（FR-TASK-006~014）— 前端核心

`src/app/tasks/[id]/page.tsx` 新增「操作栏」组件，按**当前 status + 当前用户角色/权限**动态渲染按钮，调已有端点：

| 当前态 | 按钮（权限/角色） | 端点 | 目标态 |
|---|---|---|---|
| unplanned | 分配 assign（上级/admin） | `POST /tasks/:id/assign` | pending |
| unplanned | 认领 claim（项目成员本人） | `POST /tasks/:id/claim` | pending |
| pending | 开始 start（任务负责人） | `POST /tasks/:id/start` | in_progress |
| in_progress | 提交 submit（负责人，弹 actualHours） | `POST /tasks/:id/submit` | in_review |
| in_review | 通过 approve（审核人） | `POST /tasks/:id/approve` | completed |
| in_review | 驳回 reject（审核人，弹 comment） | `POST /tasks/:id/reject` | rejected |
| rejected | 重启 restart（负责人） | `POST /tasks/:id/restart` | in_progress |
| **pending_approval** | 通过 / 驳回（项目负责人，`task:review`） | approve/reject | unplanned / cancelled |
| unplanned/pending/in_progress/rejected | 取消 cancel（负责人/上级，弹 reason） | `POST /tasks/:id/cancel` | cancelled |
| pending/in_progress | 重分配 reassign（上级/admin，`task:assign`） | `POST /tasks/:id/reassign` | 不变 |

- 按钮显隐规则：根据 `task.status` + `user.roles` + 所有权（assignee/reviewer/owner）+ 权限码判定；终态（completed/cancelled）无按钮。
- 带入参的动作（submit/cancel/reject/reassign）用 shadcn Dialog 收集后提交。
- 操作后刷新任务详情（re-fetch）。

### 4.4 审批中心 `/approvals`（P0-6）

#### 4.4.1 扩展 `GET /api/v1/dashboard/review-queue`

当前 [route.ts](src/app/api/v1/dashboard/review-queue/route.ts) 仅 `where={reviewerId:user.id, status:in_review}`。改为聚合两类：

```
type = searchParams.get('type')  // 'project' | 'task' | undefined(全部)
projectItems = Project.where(currentApproverId===user.id AND status===pending_approval)
              select {id,name,productLine,createdAt,owner,currentApprovalLevel}
taskItems    = Task.where(reviewerId===user.id AND status IN [pending_approval, in_review])
              select {id,title,priority,project,assignee,createdAt}
按 createdAt desc 合并；分页；返回 {items:[{type, ...}], total, projectCount, taskCount}
```

- 工作台卡片复用本 API（pageSize=5）；审批中心完整分页。

#### 4.4.2 前端页 `src/app/approvals/page.tsx`（新建）

- 类型 Tab：全部 / 项目立项(`projectCount`) / 任务审核(`taskCount`)，带计数徽章。
- 卡片列表：每项显示 type 图标 + 标题 + 发起人 + 提交时间 + 「去审批」按钮（跳项目详情审批区 / 任务详情操作栏）。
- 分页；Tab 切换无刷新（客户端筛选或带 `?type=` 请求）。
- `useSearchParams` 包 `<Suspense>`（Next.js 14 要求）。

### 4.5 护栏修复

| 文件 | 问题 | 修复 |
|---|---|---|
| [tasks/route.ts](src/app/api/v1/tasks/route.ts) | `status: 'pending'`/`'unplanned'` 字面量 | 改 `TaskStatus.pending` / `TaskStatus.unplanned`（含 sortOrder 查询处的 `'unplanned'`） |
| [projects/route.ts](src/app/api/v1/projects/route.ts) | POST 无权限门禁 | 加 `requirePermission(user.id, 'project:create')` |
| seed.ts | — | **无需改动**（`project:create`/`task:review`/`task:assign` 已定义；审批用运行时匹配） |

## 5. 关键算法：三级审批链生成（`src/lib/project-approval.ts` 新建）

### 5.1 generateApprovalChain(creator)

输入：creator（含 `department.path`、`roles`）。输出：`[{approverId, level}]`（去重塌缩，level 从 1 起）。

```
若 creator.roles 含 company_head → 返回 []（免审）

pathParts = creator.department.path.split('/').filter(Boolean)  // 例 ['root','deptA','deptB']
L1 = findDeptLeader(pathParts[last])        // 直属部门负责人
L2 = findDeptLeader(pathParts[last-1])      // 上级部门负责人（无上级则 null）
L3 = findCompanyHead()                       // company_head 角色用户（首个 active）

rawChain = [L1, L2, L3].filter(Boolean)     // 去掉缺失级
// 去重塌缩：相邻同一人合并（保留首次出现）
chain = dedupeAdjacent(rawChain)

// 降级：链为空且 creator 非 company_head → system_admin 兜底
if chain.length===0: chain = [{approverId: findSystemAdmin(), level:1}]

return chain.map((uid,i) => ({approverId:uid, level:i+1}))
```

- `findDeptLeader(deptId)` = `User.where(departmentId=deptId AND userRoles.role.code='dept_leader' AND status='active')` 取首个。
- `findCompanyHead()` = `User.where(userRoles.role.code='company_head' AND status='active')` 取首个。
- 复用 `src/lib/org-scope.ts` 的 `getDescendantDeptIds` 思路（部门 path 解析）；`resolveReviewer` 不直接复用（那是任务 reviewer 解析，语义不同）。

### 5.2 固化快照方案（不改 schema）

提交时**预创建** `chain.length` 条 `ProjectApproval` 记录固化审批人身份：
- 每条 `{projectId, approverId, level, action: 'approve', comment: null}`。
- 审批推进靠 `Project.currentApproverId` / `currentApprovalLevel` 单步前进。
- **语义区分**：`level < currentApprovalLevel` 的 approve 记录 = 已通过；`level === currentApprovalLevel` 对应 `currentApproverId` = 待审；`level > currentApprovalLevel` 的 approve 记录 = 未来级（占位）。
- 驳回时 `update` 当前 level 记录为 `action:'reject', comment:reason`，终止链。
- **已知权衡**：approve 记录的 `createdAt` 为链固化（提交）时间，非实际审批时刻；可接受（ProjectApproval 语义为"每级审批人固化 + 结果"）。如需精确审批时刻，下一 plan 可考虑补字段（本期不动 schema）。

## 6. 受影响文件清单

### 新增
| 文件 | 内容 |
|---|---|
| `src/lib/project-approval.ts` | `generateApprovalChain` / `advanceApproval`（推进逻辑） |
| `src/app/approvals/page.tsx` | 审批中心前端页 |
| `src/app/projects/new/page.tsx` | **重写**（当前为占位符）→ 创建表单 |
| `src/app/tasks/new/page.tsx` | **新建** 任务创建表单 |
| `src/app/api/v1/projects/[id]/approval/route.ts` | 项目审批端点 |
| `src/components/task/TaskActionBar.tsx`（或内联详情页） | 任务状态流转操作栏 |

### 修改
| 文件 | 改动 |
|---|---|
| `src/app/layout.tsx` | 引入 `<Sidebar>` + 主内容区 margin |
| `src/components/layout/Sidebar.tsx` | 补 `/approvals` 菜单 + 底部用户区 |
| `src/app/api/v1/projects/route.ts` | POST 加审批链 + 权限门禁 |
| `src/app/api/v1/projects/[id]/route.ts` | GET include approvals/currentApprover |
| `src/app/api/v1/tasks/route.ts` | POST 枚举成员化 + pending_approval 分支 |
| `src/app/api/v1/tasks/[id]/approve/route.ts` | 加 pending_approval 分支 |
| `src/app/api/v1/tasks/[id]/reject/route.ts` | 加 pending_approval 分支 |
| `src/app/api/v1/dashboard/review-queue/route.ts` | 聚合两类 + type 筛选 + 计数 |
| `src/app/tasks/[id]/page.tsx` | 加操作栏 + 审核记录（pending_approval） |
| `src/app/projects/[id]/page.tsx` | 加审批进度条 + 审批按钮 |
| `src/app/dashboard/page.tsx` | 审批卡片链接改 `/approvals` |

## 7. 接口契约变更摘要

| 端点 | 变更 |
|---|---|
| `POST /api/v1/projects` | 入参不变；响应 status 改为 `pending_approval`/`active`（原恒 active）；返回含 approvals |
| `POST /api/v1/projects/:id/approval`（新） | `{action, comment?}` → 推进/驳回 |
| `POST /api/v1/tasks` | 入参不变；普通成员创建 status=`pending_approval` |
| `POST /api/v1/tasks/:id/approve` / `reject` | 支持 pending_approval 态（原仅 in_review） |
| `GET /api/v1/dashboard/review-queue` | 聚合项目立项 + 任务审核两类，加 `type` 筛选与计数 |

> Request/Response body 细节以 `docs/specs/workbit-api-design.md` 为准；本设计不引入 §1.3 之外的端点。

## 8. DoD 与验收 AC

**DoD**：
- `npm run typecheck` + `npm run lint` 通过。
- 核心闭环可端到端走通（见 AC-1）。
- `admin@company.com`（持 system_admin + company_head）可演练全链路。
- PRD §4.7 防幻觉自检通过（无新增字段/枚举/越界端点/依赖）。

**验收 AC**：
- **AC-1 核心闭环**：普通成员登录 → 创建项目（status=pending_approval，审批链生成）→ 部门负责人/最高负责人逐级审批通过 → 项目 active → 普通成员在项目内建任务（pending_approval）→ 项目负责人审核通过（unplanned）→ assign/claim → start → submit（带工时）→ approve → completed。全链路按钮可见可点。
- **AC-2 免审**：company_head 创建项目直接 active；company_head/项目负责人创建任务直接 pending/unplanned。
- **AC-3 驳回**：项目任一级驳回 → rejected（不可恢复）；任务 pending_approval 驳回 → cancelled + reason。
- **AC-4 审批中心**：`/approvals` 聚合显示当前用户待审的项目立项 + 任务审核；Tab 计数正确；点击跳详情可审批。
- **AC-5 导航**：所有页面左侧固定 240px 侧边栏，含「待我审批」入口与底部用户区登出；移动端折叠为图标条。
- **AC-6 护栏**：tasks POST 用枚举成员；POST projects 有 `project:create` 门禁（无权限角色被 403）。
- **AC-7 越权**：非当前级审批人对项目审批项无操作按钮/接口 403；非项目负责人不能审核他人任务。

## 9. 依赖与风险

| 项 | 说明 | 缓解 |
|---|---|---|
| L3 终审依赖 company_head 角色已指派 | seed 中 `admin@company.com` 持 company_head，开发期可演练；生产需确保已指派 | 降级：链全缺时 system_admin 兜底（§5.1） |
| 审批链按部门快照固化 | 调动后不重算（PRD 要求） | 预创建 ProjectApproval 固化 approverId（§5.2） |
| approve 记录时间戳为提交时间 | 非实际审批时刻 | 本期接受；下 plan 可补字段 |
| 现有任务状态机端点的鉴权一致性 | assign/start/submit 等端点鉴权强度需复核 | writing-plans 阶段逐端点核对，必要时补门禁 |
| 不触 P1/P2 代码 | 避免回归 | 仅改 §6 列出文件；不动通知/日历/分析等模块 |

## 10. 后续 plan（11 项重要差距，本次不做）

项目 cancel/copy（FR-PROJ-016/017）、任务 pause/resume（FR-TASK-026/027）、指派冲突检测（FR-TASK-022）、进度日志（FR-TASK-023）、多项目关联 CRUD（FR-TASK-024）、标签 CRUD（FR-TASK-025）、关注（FR-TASK-028/029）、成员移除任务重分配（FR-PROJ-010）。任务详情按钮矩阵已为 pause/resume 预留态展示位。
