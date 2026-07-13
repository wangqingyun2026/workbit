# Workbit 信源对齐审计报告

> **日期**: 2026-07-06 | **审计人**: Jobs (AI Agent)
> 对照信源: PRD v4.6 · API 设计 v1.1 · 原型 app.js · schema.prisma · 已建代码端点

---

## 0. 审计摘要

| 维度 | 状态 | 说明 |
|------|------|------|
| PRD ↔ API 设计 | 🟡 2 处冲突 | 端点路径命名不一致；pause/resume 归属 P0 未定 |
| PRD ↔ schema | ✅ 已对齐 | 迁移 20260626054055 已应用，24 表全量对齐 |
| API 设计 ↔ 代码 | 🔴 9 个缺失 | 7 P0 端点 + 2 待确认 (pause/resume) |
| 原型 app.js ↔ PRD 业务规则 | ✅ 一致 | FLOW / FLOW_MODAL / 9 态 / 校验规则均一致 |
| 原型页面 ↔ API 端点 | 🟡 无显式映射 | 这是核心问题——原型未声明调哪个 API |
| schema ↔ 代码 | ✅ 一致 | 枚举值/字段名/关系与 Prisma Client 已有实现对齐 |

---

## 1. PRD ↔ API 设计交叉审计

### 1.1 端点冲突

| # | 问题 | PRD / API 设计 | 当前代码 | 影响 | 建议 |
|---|------|---------------|---------|------|------|
| C1 | 审批追踪端点命名 | `initiated-approvals` (API §5) | `my-initiated` | 信源不一致，代码调用方困惑 | 统一为 `my-initiated`（语义更明确），同步改 API 设计 §5 |
| C2 | FR-TASK-026/027 pause/resume 的 P0 归属 | API 设计 §4.2 有定义，PRD §1.3 In-Scope 未列出 F-TASK-02 中显式包含 | CLUADE.md 标注"待确认 scope" | pause 是 9 态之一，不做则 9 态机不完整 | 明确 P0 归属（建议是 P0，属 F-TASK-02 状态机一部分），更新 PRD §1.3 |

### 1.2 端点路径对照（PRD §7 FR → API 设计）

逐 FR 核验结果：

| FR | PRD 定义的接口骨架 | API 设计端点 | 一致性 |
|----|-------------------|-------------|--------|
| FR-AUTH-001~004 | POST /api/auth/* · GET /api/v1/auth/me · PUT /api/v1/auth/password | ✅ 一致 | ✅ |
| FR-ORG-001~005 | GET/POST departments · GET/PATCH/DELETE departments/:id | ✅ 一致 | ✅ |
| FR-ORG-006~010 | GET/POST users · GET/PATCH/DELETE users/:id | ✅ 一致 | ✅ |
| FR-ORG-011~013 | GET roles · PUT roles/:id/permissions · GET roles/permissions | ✅ 一致 | ✅ |
| FR-PROJ-001~006 | 项目 CRUD + 归档/恢复 | ✅ 一致 | ✅ |
| FR-PROJ-016 | POST projects/:id/cancel | ✅ 一致 | ⏳ 代码缺失 |
| FR-PROJ-017 | GET projects/:id/copy | ✅ 一致 | ⏳ 代码缺失 |
| FR-PROJ-013 | POST projects/:id/approval | ✅ 一致 | ✅ |
| FR-PROJ-014 | POST projects/:id/transfer | ✅ 一致 | ✅ |
| FR-TASK-001~005 | 任务 CRUD | ✅ 一致 | ✅ |
| FR-TASK-006~014 | 9 态流转 9 端点 | ✅ 一致 | ✅ |
| FR-TASK-026~027 | POST tasks/:id/pause / resume | ✅ 一致 | ⏳ 代码缺失 |
| FR-TASK-021 | POST tasks/:id/approve / reject（任务审核） | ✅ 一致 | ✅ |
| FR-TASK-022 | GET tasks/assign-check | ✅ 一致 | ⏳ 代码缺失 |
| FR-TASK-023 | POST+GET tasks/:id/progress | ✅ 一致 | ⏳ 代码缺失 |
| FR-TASK-025 | POST/DELETE tasks/:id/tags + POST/DELETE projects/:id/tags | ✅ 一致 | ⏳ 代码缺失 |
| FR-TASK-028~029 | POST/DELETE tasks/:id/watch + GET tasks/:id/watchers + GET dashboard/watched-tasks | ✅ 一致 | ⏳ 代码缺失 |
| FR-DASH-001~004 | 工作台 4 端点 | ✅ 一致 | ✅（C1 命名冲突除外） |
| FR-CAL-001 | GET calendar/events | ✅ 一致 | ✅ |

**结论**: PRD ↔ API 设计之间的接口契约一致。仅 C1 (命名) + C2 (pause 归属) 两处待决。

---

## 2. API 设计 ↔ 已建代码端点审计

### 2.1 P0 端点缺失清单（核心差距）

| # | 端点 | 所属 FR | 所属特性 | 代码状态 | 必须性 |
|---|------|---------|---------|---------|--------|
| G1 | `POST /api/v1/projects/[id]/cancel` | FR-PROJ-016 | F-PROJ-01 | ❌ 缺失 | P0 强制 |
| G2 | `GET /api/v1/projects/[id]/copy` | FR-PROJ-017 | F-PROJ-01 | ❌ 缺失 | P0 强制 |
| G3 | `GET /api/v1/tasks/assign-check` | FR-TASK-022 | F-TASK-09 | ❌ 缺失 | P0 强制 |
| G4 | `POST+GET /api/v1/tasks/[id]/progress` | FR-TASK-023 | F-TASK-10 | ❌ 缺失 | P0 强制 |
| G5 | `POST+DELETE /api/v1/tasks/[id]/tags` | FR-TASK-025 | F-TASK-08 | ❌ 缺失 | P0 强制 |
| G6 | `GET+POST /api/v1/projects/[id]/tags` | FR-TASK-025 | F-TASK-08 | ❌ 缺失 | P0 强制 |
| G7 | `POST+DELETE /api/v1/tasks/[id]/watch` | FR-TASK-028 | F-TASK-11 | ❌ 缺失 | P0 强制 |
| G8 | `GET /api/v1/tasks/[id]/watchers` | FR-TASK-028 | F-TASK-11 | ❌ 缺失 | P0 强制 |
| G9 | `GET /api/v1/dashboard/watched-tasks` | FR-TASK-029 | F-TASK-11 | ❌ 缺失 | P0 强制 |

**合计: 9 个 P0 端点缺失**（打包为 7 组功能：cancel+copy, assign-check, progress, task-tags+project-tags, watch+watchers+watched-tasks）

### 2.2 待确认端点

| # | 端点 | 所属 FR | 状态 | 说明 |
|---|------|---------|------|------|
| ?1 | `POST /api/v1/tasks/[id]/pause` | FR-TASK-026 | ❌ 代码缺失 | §1.3 未显式列出，但 paused 是 9 态之一 |
| ?2 | `POST /api/v1/tasks/[id]/resume` | FR-TASK-027 | ❌ 代码缺失 | 同上 |

### 2.3 部分存在的端点（路径有、但部分方法缺失）

| # | 端点 | 现有代码 | 缺失方法 | 所属 | 影响 |
|---|------|---------|---------|------|------|
| P1 | `projects/[id]/members` | GET + POST | DELETE `members/[userId]` | F-PROJ-02 | 可移除成员 |
| P2 | `tasks/[id]/collaborators` | GET + POST(?) | DELETE `collaborators/[userId]` | F-TASK-05 (P2/v1.2) | 低优 |
| P3 | `tasks/[id]/subtasks` | GET + POST | DELETE(?) | F-TASK-01 | 视 PRD §7 而定 |
| P4 | `notifications` | GET + read-all + read | 缺失 `unread-count` | F-NOTI-01 (P1) | v1.0 非强制 |

### 2.4 代码中有但 API 设计未列出的端点

| 端点 | 用途 | 建议 |
|------|------|------|
| `health/route.ts` | K8s 健康检查 | 保留，补充到 API 设计文档 |
| `ready/route.ts` | 就绪检查 | 保留，补充到 API 设计文档 |

---

## 3. 原型 app.js ↔ PRD 业务规则审计

### 3.1 状态机一致性

| 维度 | app.js | PRD §6.2 / §8.2 | 一致性 |
|------|--------|-----------------|--------|
| 状态枚举 | 9 态（pending_approval 起, cancelled 终） | 9 态（TaskStatus 枚举） | ✅ |
| FLOW 映射表 | 8 条流转边 | §8.2 状态迁移矩阵完全一致 | ✅ |
| FLOW_MODAL 门禁 | 3 个（submit/reject/pause） | FR-TASK-009/011/026 | ✅ |
| illegalReason | 5 条硬编码文案 | §7.4 错误码对应 | ✅ |
| 状态 init 逻辑 | pending_approval→[] (不可直接流转) | 新任务默认 pending_approval（非 owner）| ✅ |

### 3.2 校验规则一致性

| 规则 | app.js | PRD | 一致 |
|------|--------|-----|------|
| actualHours > 0 | `data-validate="hours"` / `parseFloat(v) > 0` | FR-TASK-009 submit 必填 hours | ✅ |
| reject comment 必填 | modal-reject `data-req="驳回原因"` | FR-TASK-011 reject 必填 comment | ✅ |
| pause reason 必填 | modal-pause `data-req="暂停原因"` | FR-TASK-026 pause 必填 pauseReason | ✅ |
| email 格式 | `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` | 前端校验，后端 bcrypt | ✅ |

### 3.3 导航一致性

| 项目 | app.js NAV | Sidebar.tsx | 需要对齐 |
|------|-----------|-------------|---------|
| 10 项导航 | ✅ 10 项全有 | 待验证 | T2 还原时核对 |
| 徽标计数 | approvals=3, notifications=5 | 动态数据 | 需从 API 实时获取 |
| PAGE_TO_NAV 映射 | 32 子页 → 10 主项的映射表 | 从路由派生 | 逻辑一致即可 |

### 3.4 交互契约 → API 调用映射

app.js 定义了行为但未声明 API：

| app.js 交互 | 隐含的 API 调用 | 确认 |
|-------------|---------------|------|
| `setTaskStatus(next)` | `POST /tasks/[id]/move` 或具体流转端点 | ✅ |
| `confirmTask(modalId, next, logTpl)` | 门禁弹窗确认后调对应端点（submit/reject/pause） | ✅ |
| 看板 drop | `POST /tasks/[id]/move { status, sortOrder }` | ✅ |
| `setupLoginPage` | NextAuth signIn('credentials') | ✅ |
| `setupProjectNew` | `POST /projects` → approval-result | ✅ |
| `submitApprove` | `POST /projects/[id]/approval` 或 `POST /tasks/[id]/approve` | ✅ |
| `submitReject` | `POST /projects/[id]/approval { action:'reject' }` 或 `POST /tasks/[id]/reject` | ✅ |
| `appendProgressLog` | `POST /tasks/[id]/progress` | ⏳ 端点缺失 |

---

## 4. schema.prisma ↔ API 设计审计

### 4.1 字段映射完整性

逐表核验 schema 到 API Request/Response body：

| 表 | API 端点 | 缺失字段 | 状态 |
|----|---------|---------|------|
| Department | departments/* | — | ✅ |
| User | users/* | passwordHash 不入 API | ✅ |
| Role | roles/* | — | ✅ |
| Project | projects/* | `currentApproverId`/`currentApprovalLevel` 在 GET 中暴露 | ✅ |
| ProjectMember | /members | — | ✅ |
| Task | tasks/* | `pausedAt`/`pauseReason`/`cancelReason` 在对应端点中暴露 | ✅ |
| TaskReview | /reviews | — | ✅ (post-task-review 已含) |
| TaskProgressLog | /progress | model 有字段，API §4.4 有定义 | ⏳ 代码缺失 |
| Tag/TaskTag | /tags | model 有字段，API §4.4 有定义 | ⏳ 代码缺失 |
| TaskWatcher | /watch | model 有字段，API §4.5 有定义 | ⏳ 代码缺失 |
| TaskCollaborator | /collaborators | — | ✅ |
| TaskProjectLink | /linked-projects | model 存在但 F-TASK-07=v1.1 | — |
| ProjectApproval | /approval | — | ✅ |
| Notification | /notifications | — | ✅ |
| ProductLine | /product-lines | — | ✅ |
| OperationLog | /logs | — | ✅ |
| File | /files | — | ✅ |
| SystemConfig | /configs | — | ✅ |

**结论**: schema ↔ API 设计层面一致。不一致仅在代码实现层面（9 个缺失端点）。

---

## 5. 实现路由矩阵（16 P0 特性 × 5 维度）

### 路由矩阵图例

| 标记 | 含义 |
|------|------|
| ✅ | 已实现且校验通过 |
| 🟡 | 已有但需校验/还原 |
| ❌ | 缺失 |

---

### F-AUTH-01 认证与会话

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-AUTH-001~004 (PRD §7.1) | — |
| **API** | NextAuth login · GET /auth/me · PUT /auth/password · signOut | ✅ |
| **原型页面** | `login.html` | ✅ |
| **交互契约** | `setupLoginPage()` → form submit → loading → dashboard redirect | 🟡 |
| **待补** | 登录 loading 态 · 改密弹窗 UI · 错误提示（密码错误/账号停用） | — |

---

### F-ORG-01 部门树管理

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-ORG-001~005 | — |
| **API** | GET/POST departments · GET/PATCH/DELETE departments/:id | ✅ |
| **原型页面** | `org.html` · `dept-detail.html` | ✅ |
| **交互契约** | 树控件展开/折叠 · 新建/编辑部门弹窗 · 删除确认 | 🟡 |
| **待补** | 树控件组件 1:1 还原 · 弹窗表单校验 · 删除前置校验弹窗 | — |

---

### F-ORG-02 用户管理

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-ORG-006~010 | — |
| **API** | GET/POST users · GET/PATCH/DELETE users/:id | ✅ |
| **原型页面** | `user-detail.html` · `org/users/invite` | ✅ |
| **交互契约** | 邀请用户弹窗 · 用户详情 · 角色分配 · 部门调动 · disable | 🟡 |
| **待补** | 邀请弹窗 1:1 · 角色多选 · disable 确认 | — |

---

### F-ORG-03 角色权限管理

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-ORG-011~013 | — |
| **API** | GET roles · PUT roles/:id/permissions · GET roles/permissions | ✅ |
| **原型页面** | `roles.html` | ✅ |
| **交互契约** | 权限矩阵勾选 · 保存 · 角色计数 | 🟡 |
| **待补** | 权限矩阵 UI 1:1 · 保存交互 | — |

---

### F-PROJ-01 项目 CRUD + 取消 + 复制重提

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-PROJ-001~006, 016, 017 | — |
| **API** | GET/POST projects · GET/PATCH projects/:id · DELETE (archive) · POST restore | ✅ |
| **API** | POST projects/:id/cancel | ❌ **G1** |
| **API** | GET projects/:id/copy | ❌ **G2** |
| **原型页面** | `projects.html` · `project-new.html` · `project-stats.html` · `project-settings.html` · `projects-archived.html` · `approval-result.html` | ✅ |
| **交互契约** | `setupProjectNew()` → form submit → toast → approval-result | 🟡 |
| **待补** | cancel 端点 + 确认弹窗 · copy 端点 + 预填跳转 · 项目列表产品线/状态/进度展示 · 归档/恢复交互 | — |
| **关键业务规则** | cancel：active→cancelled 级联取消在途任务 · copy：仅 rejected + 创建人可调 | — |

---

### F-PROJ-02 项目成员管理

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-PROJ-007~008, 010 | — |
| **API** | GET/POST projects/:id/members · DELETE projects/:id/members/:userId | ✅（DELETE 待确认） |
| **原型页面** | `project-settings.html`（5 弹窗之一） | ✅ |
| **交互契约** | 添加成员弹窗 · 移除成员 · owner 跨部门邀请 | 🟡 |
| **待补** | 成员列表 UI 1:1 · 添加/移除弹窗 · owner 跨部门邀请（`canAssignTo`） | — |

---

### F-PROJ-04 项目创建三级审批

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-PROJ-013 | — |
| **API** | POST projects/:id/approval | ✅ |
| **原型页面** | `approvals.html`（审批中心）· `project-board.html`（审批按钮） | ✅ |
| **交互契约** | 审批通过/驳回弹窗 · 三级进度条 · 审批详情 | 🟡 |
| **待补** | `ApprovalProgress` 组件核实 · 就地审批 Dialog（非跳页） · 审批 Tab 计数 | — |
| **关键业务规则** | L1 直属部门负责人 → L2 上级 → L3 公司最高负责人（去重塌缩） · 非当前级 403 · 并发审批 409 | — |

---

### F-PROJ-05 项目负责人管理

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-PROJ-014 | — |
| **API** | POST projects/:id/transfer | ✅ |
| **原型页面** | `project-settings.html`（转让弹窗） | ✅ |
| **交互契约** | 负责人转让弹窗 · 权限转移确认 | 🟡 |
| **待补** | 转让弹窗 1:1 · 权限说明 · 旧 owner→member 新 owner→owner 提示 | — |

---

### F-TASK-01 任务 CRUD + 子任务 3 层

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-001~005, 016 | — |
| **API** | GET/POST tasks · GET/PATCH/DELETE tasks/:id · GET/POST tasks/:id/subtasks | ✅ |
| **原型页面** | `tasks.html` · `task-detail.html` · `task-new.html` · `tasks-board.html` | ✅ |
| **交互契约** | 任务列表 · 任务详情 · 新建任务 · 子任务内联表单 | 🟡 |
| **待补** | 子任务内联（≤3 层，第 4 层拒绝） · 详情页 1:1 · 任务列表空态/批量 · 新建任务表单 | — |
| **关键业务规则** | 创建人必须是项目成员 · reviewerId = 项目 owner · 非 owner 创建→pending_approval | — |

---

### F-TASK-02 状态机流转 + 审核门禁（9 态）⭐ 核心

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-006~014 (+ 026/027 待确认) | — |
| **API** | assign/claim/start/submit/approve/reject/restart/cancel/reassign → 9 端点全 | ✅ |
| **API** | PATCH tasks/:id/move | ✅ |
| **API** | POST tasks/:id/pause · POST tasks/:id/resume | ❌ **?1/?2** |
| **原型页面** | `project-board.html`（看板 9 列）· `task-detail.html`（状态按钮组） | ✅ |
| **交互契约** | `setTaskStatus()` → `FLOW` + `FLOW_MODAL` → `confirmTask()` → 状态流转 | ❌ **缺失门禁** |
| **原型 JS 逻辑** | `setupBoard()` 看板拖拽门禁 · `illegalReason()` 非法转换文案 · FLOW_MODAL 三种门禁弹窗 | — |
| **待补 (高优)** | ① **KanbanBoard 补 FLOW/FLOW_MODAL/illegalReason 逻辑** ② **@dnd-kit 门禁高亮（仅合法列高亮）** ③ **门禁 Dialog（submit→actualHours / reject→comment / pause→pauseReason / cancel→reason）** ④ **TaskActionBar 按 currentStatus 驱动按钮组** | — |
| **关键业务规则** | 终态不可流转 409 · 乐观锁 `WHERE id=? AND status=?` · submit 必填 actualHours · reject 必填 comment · cancel 必填 reason | — |

---

### F-TASK-06 任务审核（pending_approval→生效）

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-021 | — |
| **API** | tasks/:id/approve + reject（复用 F-TASK-02 的 approve/reject 端点） | ✅ |
| **原型页面** | `approvals.html`（审批中心）· `task-detail.html` | ✅ |
| **交互契约** | pending_approval 状态 → 项目负责人审核弹窗 | 🟡 |
| **待补** | 审批中心中 pending_approval 任务的审核弹窗 · approve→unplanned / reject→cancelled | — |

---

### F-TASK-08 任务标签

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-025 | — |
| **API** | POST/DELETE tasks/:id/tags · GET/POST projects/:id/tags | ❌ **G5 + G6** |
| **原型页面** | `project-settings.html`（标签管理弹窗）· `task-detail.html` | ✅ |
| **交互契约** | 标签选择器 · 新建标签 · 任务打标签 | ❌ |
| **待补** | ① 建 4 个缺失端点 ② 标签选择器组件 ③ project settings 标签 CRUD 弹窗 | — |

---

### F-TASK-09 指派冲突检测

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-022 | — |
| **API** | GET tasks/assign-check?assigneeId=&dueDate=&estimatedHours= | ❌ **G3** |
| **原型页面** | task-new.html / assign 弹窗 | ✅ |
| **交互契约** | 指派时先调 assign-check → 冲突提示 → 确认强指派 | ❌ |
| **待补** | ① 建 assign-check 端点 ② 冲突 UI（时间冲突列表 + 负载风险等级） ③ assign 流程中插入冲突检测步骤 | — |

---

### F-TASK-10 任务进度更新

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-023 | — |
| **API** | POST+GET tasks/:id/progress | ❌ **G4** |
| **原型页面** | `task-detail.html`（进度日志 #progress-log） | ✅ |
| **交互契约** | `appendProgressLog(text)` → 追加进度条目到 DOM | ❌ |
| **待补** | ① 建 progress 端点 ② 进度更新弹窗（hours 必填 + note 选填） ③ 进度日志列表 ④ `actualHours` 累计 | — |
| **关键业务规则** | 仅 assignee 可记 · hours > 0 · 累计驱动 Task.actualHours | — |

---

### F-TASK-11 任务关注

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-TASK-028~029 | — |
| **API** | POST/DELETE tasks/:id/watch · GET tasks/:id/watchers · GET dashboard/watched-tasks | ❌ **G7+G8+G9** |
| **原型页面** | `task-detail.html` · `dashboard.html`（工作台关注列表） | ✅ |
| **交互契约** | 关注/取消按钮 · 工作台"我的关注" Tab | ❌ |
| **待补** | ① 建 3 个 watch 端点 ② 关注按钮组件（star/unstar） ③ 工作台关注列表 Tab + 数据 ④ 状态变更通知关注者 | — |

---

### F-DASH-01 工作台 + 审批中心

| 维度 | 内容 | 状态 |
|------|------|------|
| **FR** | FR-DASH-001~004 | — |
| **API** | GET overview · my-tasks · review-queue · my-initiated · watched-tasks | ✅ (缺 watched) |
| **原型页面** | `dashboard.html` · `approvals.html` | ✅ |
| **交互契约** | 工作台 widget 跳转 · 审批中心 Tab（待我审批 + 我发起的） · 就地审批 Dialog | 🟡 |
| **待补** | ① 审批中心审批 Dialog（非跳页） ② Tab 计数 badge ③ 筛选（all/project/task） ④ 各 widget "查看全部" 跳转正确 ⑤ `my-initiated` 与 `initiated-approvals` 统一命名 | — |

---

## 6. 冲突汇总与修正建议

### 6.1 立即修正（阻塞实现）

| # | 冲突类型 | 修正动作 | 影响范围 |
|---|---------|---------|---------|
| C1 | 命名不一致 | API 设计 §5 把 `initiated-approvals` 改为 `my-initiated`（与代码对齐） | API 文档 1 处 |
| C2 | P0 归属待定 | 确认 FR-TASK-026/027 (pause/resume) 为 P0，更新 PRD §1.3 In-Scope 表 F-TASK-02 覆盖 FR 列 | PRD 1 处 + API 设计已完成 |
| G1-G9 | 端点缺失 | 建 9 个 P0 端点（见 §2.1）| 代码 + seed 权限 |

### 6.2 非阻塞修正（可边实现边改）

| # | 冲突 | 动作 | 优先级 |
|---|------|------|--------|
| P1 | members DELETE 缺失 | 补 `projects/[id]/members/[userId]` DELETE | 中 |
| P4 | notifications/unread-count 缺失 | 补端点 | 低 (v1.1) |
| D1 | health/ready 端点未入 API 设计 | 补注到 API 设计 | 低 |

---

## 7. 审计结论

### 7.1 信源可信度评级

| 信源 | 准确性 | 完备性 | 推荐作为实现依据 |
|------|--------|--------|-----------------|
| PRD §1.3 In-Scope | 🟡 高（缺 pause 显式 P0） | 🟡 | 是（需补 C2） |
| PRD §7 FR | ✅ | ✅ | 是 |
| API 设计文档 | 🟡 高（命名需改 1 处） | ✅ | 是（需修 C1） |
| schema.prisma | ✅ | ✅ | 是 |
| 原型 app.js | ✅ | ✅ | 是（交互契约） |
| 原型 HTML 页面 | ✅ | ✅ | 是（UI 基准） |
| 已建代码 | 🟡 | 🔴 缺 9 端点 | 否（需补全） |
| CLAUDE.md | ✅ | 🟡 | 是（速查） |

### 7.2 致命差距

**从"可部署给团队使用"的角度，以下 3 件事导致不可交付：**

1. **9 个 P0 端点缺失** — 项目 cancel/copy、任务 progress/watch/tags/assign-check 全空
2. **看板无门禁** — 用户可拖拽任务到非法状态，数据会乱
3. **UI 未 1:1 还原** — 审批 Dialog 跳页、无 Tab 计数、无全局 Toast、无门禁弹窗

信源层面的冲突很小（仅 2 处），核心问题在**实现层面**。

### 7.3 建议执行路径

```
Step 1: 修正 2 处 PRD/API 信源冲突 (C1 + C2)  [30 min]
Step 2: 后端横扫 9 个 P0 端点 [2-3 天]
Step 3: 每特性生成实现卡片（脚本化，本报告 §5 即基础）
Step 4: Phase 0 地基 + 逐功能垂直收口
```

---

> **下次审计**: 端点补全后重新交叉核验 · 建议与 Claude Code 结果交叉对比
