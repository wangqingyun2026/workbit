> ⚠️ **SUPERSEDED（2026-06-24）**：本文件已被 [docs/specs/workbit-prd.md](../../../specs/workbit-prd.md)（PRD v4.5）取代，仅作历史归档，**勿作为实现依据**。

# Workbit 产品需求文档（PRD）v1.0

> **Workbit —— 内部项目与任务管理平台**
> 面向公司内部团队的项目协作、任务流转审核、复盘统计一体化工具。

---

## 文档信息

| 项 | 内容 |
|---|---|
| 文档名称 | Workbit 产品需求文档（PRD） |
| 版本 | v1.0（基线版） |
| 日期 | 2026-06-15 |
| 作者 | 王青云 |
| 状态 | Draft |
| 受众 | 技术团队（研发 / 架构 / QA） |
| 文档定位 | v1.0 产品基线 PRD——定义产品应有形态，明确标注「已交付 / 部分实现 / 待实现」 |

### 变更记录

| 版本 | 日期 | 变更摘要 | 作者 |
|---|---|---|---|
| v1.0 | 2026-06-15 | 首版基线 PRD，覆盖 9 大功能模块、核心业务规则、11 个核心流程 User Story | 王青云 |

### 关联文档

- 设计文档（架构与接口契约）：[2026-06-12-project-management-design.md](2026-06-12-project-management-design.md)
- 实现计划（工程拆解）：[../plans/2026-06-12-project-management-plan.md](../plans/2026-06-12-project-management-plan.md)
- 代码评审（缺陷与风险）：[../../2026-06-15-workbit-code-review.md](../../2026-06-15-workbit-code-review.md)
- 数据模型：[prisma/schema.prisma](../../../prisma/schema.prisma)
- 权限与种子数据：[prisma/seed.ts](../../../prisma/seed.ts)

### 实现状态标记说明

功能需求章节统一使用以下标记区分当前交付状态：

| 标记 | 含义 |
|---|---|
| ✅ 已实现 | 后端 API + 前端页面均就绪，可端到端使用 |
| ⚠️ 部分实现 | API 就绪但前端缺失，或前端就绪但 API 缺失，或功能被裁剪 |
| ❌ 待实现 | 设计规划中存在，代码中未实现或仅为占位 |

---

## 1. 执行摘要

**Workbit 是为公司内部团队构建的项目管理与任务管理 Web 应用**，服务对象为承担项目协作、任务执行、审核把关的内部员工（产品、研发、测试、部门管理者），用于解决任务流转缺乏标准化审核闭环、跨层级任务可见性缺失、复盘数据依赖手工汇总等问题。

当前产品已完成核心闭环建设：**18 张数据表、71 个 REST API 端点、29 个页面路由**，覆盖组织架构管理、RBAC 权限、项目全生命周期、任务 7 状态机审核、工作台、日历、三维复盘统计、双通道通知、操作日志审计九大模块。

Workbit 的核心差异化在于 **三层权限模型**（功能权限 RBAC × 项目权限 × 组织架构数据权限，「上级可见下级数据」+「跨层级指派」+「审核人沿部门树自动解析」）与 **7 状态审核任务机**（提交审核强制登记实际工时、驳回强制登记意见，形成可追溯的质量闭环）。

本 PRD 锁定 v1.0 基线形态：将「已稳定交付的能力」「部分实现的缺口」「明确不做的边界」三者分层记录，作为后续补齐（新建项目表单、任务创建/编辑前端、PWA 完整化、自动化测试）与第二、三阶段演进的依据。

---

## 2. 问题陈述

### 2.1 问题框架（共情视角）

#### 管理者视角（部门负责人 / 组长）

- **I am**：公司某业务部门的负责人，管理 2-4 个下级团队，同时承担多个项目的进度责任。
- **Trying to**：实时掌握本部门及下属团队的任务进展与人力负载，确保审核不被阻塞，按周/月量化复盘团队产出。
- **But**：下属任务状态散落在飞书群、个人文档、口头汇报中；审核靠人工 @ 催办；周报靠每周末手工汇总 Excel，耗时且常滞后。
- **Because**：缺乏一套以组织架构为骨架、把任务状态与审核流程结构化的统一系统，跨层级数据可见性无从保证。
- **Which makes me feel**：对团队真实进度缺乏掌控感，复盘时数据不可信、不及时。

#### 执行者视角（普通成员）

- **I am**：一线执行成员，同时参与 2-3 个项目，承担多个任务的开发与提交。
- **Trying to**：清楚知道自己当前待办、进行中、待审核的任务有哪些，截止日期是什么，工时花了多少，审核结果如何。
- **But**：任务在多个项目和群里来回切换，容易遗漏；提交审核后不知道该催谁；预估工时与实际工时从不被记录对比。
- **Because**：没有一个统一的「我的工作台」聚合个人任务全貌，也没有强制登记工时与审核意见的闭环机制。
- **Which makes me feel**：被动、容易漏事，对自身效率缺乏量化认知。

### 2.2 证据与置信度

> ⚠️ **置信度标注**：以下痛点基于产品负责人对公司内部协作现状的内部观察与假设，**暂无外部用户研究、问卷或埋点数据支撑**。Workbit 本身即是验证这些假设的载体，上线后应以采纳率与核心流程使用率作为假设检验依据。

### 2.3 最终问题陈述

**公司内部的项目与任务协作，缺乏一套以组织架构为权限骨架、以审核门禁为质量保障、以结构化数据为复盘基础的统一平台**——导致跨层级任务可见性差、审核闭环靠人工催办、复盘数据靠手工汇总，最终使管理者对进度失控、执行者对自身效率无感知。

---

## 3. 目标用户与角色

### 3.1 五大系统角色（proto-persona）

系统通过 RBAC 定义 5 个内置角色，权限码与角色映射权威定义于 [prisma/seed.ts:5-44](../../../prisma/seed.ts)。共 **22 个权限码**（`<资源>:<动作>` 格式）。

#### 系统管理员 `system_admin`（22 权限，全量）

- **定位**：平台运维与全局配置的唯一责任人。
- **目标**：维护组织架构、配置权限、保障系统可用、查看全量操作日志。
- **痛点**：缺乏统一的人员/权限管理入口；操作无审计追溯。
- **典型场景**：新员工入职建账号分部门、调整部门层级、配置全局通知渠道、追溯敏感操作。
- **特殊机制**：`checkPermission` 中 `isSystemAdmin` 短路放行，等效全权限（[src/lib/permissions.ts](../../../src/lib/permissions.ts)）；org-scope 不过滤，可见全部数据。

#### 部门负责人 `dept_leader`（11 权限）

- **权限码**：`department:view`、`user:view`、`user:create`、`user:edit`、`project:view`、`project:create`、`task:view`、`task:create`、`task:assign`、`task:review`、`logs:view`。
- **定位**：部门级任务调度与审核把关者。
- **目标**：管理本部门及下级部门的人员、查看下属全部任务、跨层级指派任务、审核任务、查看团队统计。
- **痛点**：看不到下属团队任务；指派受限于直属下级。
- **数据范围**：本部门 + 所有下级部门全部数据（`buildOrgScopeFilter` / `buildTaskScopeFilter`）。

#### 项目负责人 `project_owner`（9 权限）

- **权限码**：`project:view`、`project:edit`、`project:archive`、`task:create`、`task:edit`、`task:delete`、`task:assign`、`task:review`、`task:view`。
- **定位**：单个项目的全生命周期责任人。
- **目标**：搭建项目成员、配置审核人、创建并管理任务、归档项目。
- **典型场景**：立项后拉人进项目、为关键成员指定审核人、把控项目任务质量。

#### 组长 `team_leader`（8 权限）

- **权限码**：`department:view`、`user:view`、`project:view`、`task:create`、`task:edit`、`task:assign`、`task:review`、`task:view`。
- **定位**：一线小组的任务审核与分配者。
- **目标**：审核组员任务、分配任务、查看组内数据。
- **数据范围**：本组 + 下级组成员的任务。

#### 普通成员 `member`（6 权限）

- **权限码**：`department:view`、`user:view`、`project:view`、`task:create`、`task:edit`、`task:view`。
- **定位**：任务的主要执行者。
- **目标**：创建/认领任务、执行并提交审核、查看个人统计。
- **数据范围**：仅自己负责 / 参与 / 协作的任务。

### 3.2 项目内二级角色

项目成员通过 `ProjectMember.role` 获得项目级权限，与系统角色叠加生效（[prisma/schema.prisma](../../../prisma/schema.prisma)，`ProjectMemberRole` 枚举）：

| 项目角色 | 项目内权限 |
|---|---|
| `owner` | 项目全权限：编辑信息、管理成员、配置审核人、归档/恢复 |
| `manager` | 成员管理、任务管理（不可归档、不可删项目） |
| `member` | 查看、创建/编辑任务 |

### 3.3 角色-权限码完整矩阵

> 数据源：[prisma/seed.ts:38-44](../../../prisma/seed.ts)。✅ 表示该角色拥有此权限码。

| 权限码 | system_admin | dept_leader | project_owner | team_leader | member |
|---|:---:|:---:|:---:|:---:|:---:|
| department:create | ✅ | | | | |
| department:edit | ✅ | | | | |
| department:delete | ✅ | | | | |
| department:view | ✅ | ✅ | | ✅ | ✅ |
| user:create | ✅ | ✅ | | | |
| user:edit | ✅ | ✅ | | | |
| user:disable | ✅ | | | | |
| user:view | ✅ | ✅ | | ✅ | ✅ |
| role:manage | ✅ | | | | |
| project:create | ✅ | ✅ | | | |
| project:edit | ✅ | | ✅ | | |
| project:delete | ✅ | | ✅ | | |
| project:archive | ✅ | | ✅ | | |
| project:view | ✅ | ✅ | ✅ | ✅ | ✅ |
| task:create | ✅ | ✅ | ✅ | ✅ | ✅ |
| task:edit | ✅ | | ✅ | ✅ | ✅ |
| task:delete | ✅ | | ✅ | | |
| task:assign | ✅ | ✅ | ✅ | ✅ | |
| task:review | ✅ | ✅ | ✅ | ✅ | |
| task:view | ✅ | ✅ | ✅ | ✅ | ✅ |
| system:config | ✅ | | | | |
| logs:view | ✅ | ✅ | | | |

---

## 4. 战略背景

### 4.1 业务目标

| 目标 | 衡量方式 |
|---|---|
| 项目协作标准化 | 所有内部项目纳入 Workbit 统一管理，任务有标准生命周期 |
| 任务审核闭环 | 提交-审核-驳回-重试全流程线上化，工时与意见强制留痕 |
| 跨层级数据可见 | 管理者可按组织架构看到下属全部任务，零越权 |
| 量化复盘 | 个人/项目/团队三维统计 + 周报月报自动生成，取代手工 Excel |

### 4.2 三阶段部署路线

> 来源：[2026-06-12-project-management-design.md:27-30](2026-06-12-project-management-design.md)

| 阶段 | 部署形态 | 关键能力 |
|---|---|---|
| 第一阶段（v1.0，当前） | 公司内网自建（PostgreSQL + Redis + 本地文件存储），邮箱密码登录 | 全部核心功能 |
| 第二阶段 | 云服务器 + OSS/S3 文件存储 + 飞书 SSO | 弹性、单点登录 |
| 第三阶段 | 微信小程序移动端，复用 `/api/v1` 接口 | 移动办公 |

### 4.3 技术选型理由

| 选型 | 理由 |
|---|---|
| Next.js 14（App Router） | 前后端同栈，API Routes 与页面共享类型，降低全栈闭环成本 |
| Prisma + PostgreSQL 15 | 强类型 ORM + 关系型事务，支撑权限与状态机的复杂查询 |
| Redis 7 | 权限集（60s TTL）、部门树（60s TTL）、Dashboard 聚合缓存，缓解高频鉴权查询 |
| NextAuth（JWT 7 天） | 内网自建登录，无需外部 IdP 依赖 |
| PWA | PC/平板/手机响应式 + 可安装，兼顾移动办公 |

### 4.4 为什么是现在

代码已覆盖核心业务闭环（组织-权限-项目-任务-审核-统计-通知-审计），但代码评审暴露若干 P0/P1 缺陷，且部分前端表单仍为占位。**必须以基线 PRD 锁定 v1.0 应有形态**，才能明确「上线前必须补齐什么」「什么可以延后」，避免在半成品状态继续叠加功能导致范围失焦。

---

## 5. 解决方案概览

Workbit 的核心价值由五大能力承载，每项均对应明确的代码实现位置：

### 5.1 三层权限模型（核心差异化）

区别于通用项目管理工具的扁平权限，Workbit 采用三层叠加模型：

1. **功能权限层（RBAC）**：22 权限码 × 5 角色映射，写接口经 `requirePermission(user.id, '<code>')` 门禁，`system_admin` 短路放行。实现：[src/lib/permissions.ts](../../../src/lib/permissions.ts)。
2. **项目权限层**：基于 `ProjectMember.role`（owner/manager/member）的项目内细粒度控制。
3. **组织架构数据权限层**：基于部门物化路径（`Department.path`，如 `/1/3/15`）的行级数据过滤。实现：[src/lib/org-scope.ts](../../../src/lib/org-scope.ts)：
   - `buildOrgScopeFilter`：通用列表过滤（admin 全见；有部门者见本部门+下级 或 自己 assigned/created）。
   - `buildTaskScopeFilter`：任务列表专用，leader 额外可见本部门+下级成员被分配的任务。
   - `canAssignTo`：跨部门指派校验（被指派人 dept.path 须以指派人 dept.path 为前缀）。
   - `resolveReviewer`：审核人自动解析（项目级覆盖 → 沿部门树向上找 leader）。

**设计原则**：列表查询 `where` 必须叠加 scope filter；上级可见下级数据；指派不限于直属下级。

### 5.2 7 状态审核任务机

任务生命周期由 [src/lib/task-machine.ts](../../../src/lib/task-machine.ts) 定义，含两个终态（`completed` / `cancelled`，不可逆）：

```mermaid
stateDiagram-v2
    [*] --> unplanned: 创建任务(无 assignee)
    unplanned --> pending: assign / claim
    pending --> in_progress: start
    in_progress --> in_review: submit(强制登记 actualHours)
    in_review --> completed: approve
    in_review --> rejected: reject(强制登记 comment)
    rejected --> in_progress: restart
    unplanned --> cancelled: cancel(强制登记 reason)
    pending --> cancelled: cancel
    in_progress --> cancelled: cancel
    completed --> [*]
    cancelled --> [*]
```

**质量门禁**：提交审核强制 `actualHours`、驳回强制 `comment`、取消强制 `reason`；`in_review` 与 `completed` 不可取消；状态流转用乐观锁（`WHERE id=? AND status=?`）防并发；非法转换返回 HTTP 409。

### 5.3 三维复盘统计

- **个人维度**：总任务/已完成/已取消/逾期/完成率/状态分布（默认近 30 天）。
- **项目维度**：各项目任务数/完成数/完成率 + 排行。
- **团队维度**：按成员汇总任务负载（限 leader 及以上）。
- **报表**：周报/月报自动生成文字摘要；支持 CSV 导出。

实现：`/api/v1/analytics/*`（6 端点）。

### 5.4 双通道通知 + 用户级偏好

- **6 种通知类型**（`NotificationType` 枚举）：`assign`、`review_request`、`review_result`、`collaborator_added`、`deadline_reminder`、`task_cancelled`。
- **双渠道**：站内通知 + 飞书 Webhook 交互卡片。
- **渠道决策**（[src/lib/notifications.ts](../../../src/lib/notifications.ts)）：用户个人偏好 → 系统默认（`default_notification_channel=both`）→ 兜底 `both`。用户可按通知类型独立配置 `in_app / feishu / both / none`。

### 5.5 操作日志审计哈希链

每条操作日志链入前一条的 SHA-256 哈希（`OperationLog.prevHash` + `hash`），支持 `verifyAuditChain()` 完整性校验。实现：[src/lib/audit-log.ts](../../../src/lib/audit-log.ts)。这是为政务/合规场景预留的不可篡改审计能力。

### 5.6 系统架构

```mermaid
flowchart TB
    subgraph Client["客户端"]
        WB["Web / PWA<br/>Next.js App Router + Tailwind"]
    end
    subgraph API["API 层 /api/v1（71 端点）"]
        REST["REST Controllers"]
        AUTH["NextAuth<br/>JWT 7d"]
    end
    subgraph Biz["业务逻辑层 src/lib"]
        PERM["permissions<br/>RBAC + Redis 缓存"]
        ORG["org-scope<br/>数据权限 + 部门树缓存"]
        TM["task-machine<br/>7 状态机"]
        AUDIT["audit-log<br/>SHA-256 哈希链"]
        NOTIFY["notifications<br/>渠道决策 + 飞书"]
    end
    subgraph Data["数据层"]
        PG[("PostgreSQL 15<br/>18 表")]
        RD[("Redis 7<br/>缓存")]
        FS["本地文件存储"]
    end
    WB --> REST
    REST --> AUTH
    REST --> PERM & ORG & TM & AUDIT & NOTIFY
    PERM --> RD
    ORG --> RD
    PERM & ORG & TM & AUDIT & NOTIFY --> PG
    NOTIFY -.Webhook.-> FS2["飞书开放平台"]
    REST --> FS
```

> 上述五大能力在后续迭代中需持续强化，但 v1.0 基线已具备完整的业务闭环支撑。

---

## 6. 功能需求

### 6.1 认证与会话模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 邮箱密码登录 | NextAuth Credentials Provider，JWT 策略，有效期 7 天 | ✅ |
| 当前用户信息 | `GET /api/v1/auth/me`，返回用户含部门、角色 | ✅ |
| 修改密码 | `PUT /api/v1/auth/password`，校验旧密码，新密码 ≥6 位 | ⚠️ |
| 登出 | NextAuth 标准登出 | ✅ |

- **业务规则**：密码使用 bcryptjs 哈希；Session 注入 `id` / `departmentId` / `roles`；默认管理员 `admin@company.com` / `admin123`（仅 seed）。
- **缺口**：⚠️ 修改密码 API 已就绪，但 `/profile` 页面**无密码修改入口**。

### 6.2 组织架构管理模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 部门树管理 | 物化路径（`path` 如 `/1/3/15`）+ `level`，支持多层级 CRUD | ✅ |
| 创建部门 | 自动计算 path/level，支持上级选择与排序 | ✅ |
| 部门详情 | 含父部门、子部门、部门用户 | ✅ |
| 删除部门约束 | 有子部门或活跃用户时禁止删除 | ✅ |
| 部门树组件 | 递归树展示，展开/折叠，显示人数 | ✅ |
| 用户管理 | CRUD，分配邮箱/手机/职位/部门/角色 | ✅ |
| 用户邀请表单 | 含姓名/邮箱/密码生成/部门/角色分配 | ✅ |

- **关键 API**：`/api/v1/departments`（5 端点）、`/api/v1/users`（4 端点）。
- **业务规则**：部门 `path` 前缀匹配是 org-scope 与 `canAssignTo` 的基础；删除前校验子部门与活跃用户。

### 6.3 RBAC 权限管理模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 角色管理 | 创建/删除角色，有用户时禁止删除 | ✅ |
| 权限分配 | 按权限码 checkbox 编辑角色权限 | ✅ |
| 写接口权限门禁 | `requirePermission(user.id, '<code>')`，`system_admin` 短路 | ✅ |
| 权限缓存 | Redis 缓存权限集（60s TTL），降级直查 DB | ✅ |
| 权限码/角色清单 | 22 权限码 × 5 角色，seed 初始化 | ✅ |

- **关键 API**：`/api/v1/roles`（5 端点）。
- **业务规则**：新增写接口必须同步补权限码与角色映射（见 [CLAUDE.md](../../../CLAUDE.md) 鉴权约定）；权限码格式 `<资源>:<动作>`。

### 6.4 项目管理模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 项目列表 | 状态筛选（进行中/已完成/已归档），默认排除 archived | ✅ |
| 项目详情 | 描述/负责人/产品线/成员数/任务数 | ✅ |
| 新建项目表单 | —— | ❌ |
| 项目编辑 | owner/manager 或 admin 可编辑 | ✅ |
| 项目归档/恢复 | soft delete（改状态），归档后不可新增任务 | ✅ |
| 项目成员管理 | 添加/移除成员，角色 owner/manager/member | ✅ |
| 审核人覆盖配置 | `ProjectReviewerConfig`，按成员指定审核人 | ✅ |
| 产品线标签 | `ProductLine` CRUD，项目关联产品线 | ✅ |
| 项目看板 | dnd-kit 拖拽，7 列，乐观更新，搜索 | ✅ |
| 项目甘特图 | 纯 SVG，3 级缩放（月/双周/周），今天线，优先级标记 | ✅ |
| 项目统计 | 环形图/柱状图/Sparkline/成员负载/工时对比 | ✅ |
| 项目模板 | 基于产品线的模板页 | ✅ |

- **关键 API**：`/api/v1/projects`（10 端点）。
- **缺口**：❌ **新建项目表单**（`/projects/new`）仅为占位文字，项目创建前端流程断裂（API 已就绪，需补前端表单）。

### 6.5 任务管理模块（核心）

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 任务列表 | 按项目/状态/执行人/优先级/搜索过滤，应用 org-scope | ✅ |
| 任务详情 | 展示信息/审核记录/子任务 | ⚠️ |
| 任务创建 | 含 `canAssignTo` 跨部门校验，自动算 sortOrder | ✅ |
| 任务编辑前端 | —— | ❌ |
| 任务创建前端 | —— | ❌ |
| 状态流转 API | assign/claim/start/submit/approve/reject/restart/cancel/reassign | ✅ |
| 任务移动（拖拽） | `move`，sortOrder 中值插值 | ✅ |
| 子任务 | 一层子任务（`parentTaskId` 自引用），继承项目 | ✅ |
| 协作人 | 多协作人（`TaskCollaborator`），增删查 | ✅ |
| 审核记录 | `TaskReview`，approve/reject + comment | ✅ |
| 工时管理 | 预估 `estimatedHours` + 实际 `actualHours` | ✅ |
| 优先级 | low/medium/high/urgent | ✅ |
| 任务模板 | 前端硬编码 6 模板（Bug/功能/审核/文档/部署/会议） | ✅ |
| 文件附件 | 本地磁盘按日期分目录，最大 20MB | ✅ |

- **关键 API**：`/api/v1/tasks`（19 端点）。
- **业务规则**：详见 [6.14 核心业务规则](#614-核心业务规则)。
- **缺口**：⚠️ 任务详情页**只读**，无编辑 UI；❌ **任务创建/编辑前端表单缺失**（API 全部就绪）——这是 v1.0 最大的功能缺口。

### 6.6 工作台（Dashboard）模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 概览统计卡 | 待处理/待审核/已逾期/活跃项目 四张卡 | ✅ |
| 我的任务 | 按状态筛选本人负责任务，按截止日排序 | ✅ |
| 审核队列 | 本人作为审核人、状态 `in_review` 的任务 | ✅ |
| 最近动态 | 最近 5 条操作任务 | ✅ |

- **关键 API**：`/api/v1/dashboard`（3 端点）。
- **业务规则**：聚合数据 Redis 缓存 60s；权限驱动（仅见 scope 内数据）。

### 6.7 日历视图模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 月历视图 | CSS Grid，按月切换，展示任务到期事件 | ✅ |
| 多维度着色 | 按状态着色（completed 绿/in_progress 蓝/in_review 紫/其他灰） | ✅ |
| 周视图/日视图 | —— | ❌ |

- **关键 API**：`/api/v1/calendar/events`。
- **业务规则**：基于 `dueDate`，排除 `cancelled`，应用 org-scope。

### 6.8 复盘统计模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 个人效率分析 | 总任务/完成/逾期/完成率/状态分布，默认近 30 天 | ✅ |
| 项目分析 | KPI + 项目排行 + 进度条 + 排序 | ✅ |
| 团队分析 | 成员负载分布，限 leader 及以上 | ✅ |
| 周报 | 本周完成/新增/进行中 + 文字摘要 | ✅ |
| 月报 | 本月完成/新增/完成率/项目分布 | ⚠️ |
| 数据导出 | 6 种导出（我的任务/项目任务/周报/月报/团队/全量），CSV+JSON | ✅ |

- **关键 API**：`/api/v1/analytics`（6 端点）。
- **业务规则**：完成率 = `completed / (total - cancelled)`，已取消不计入分母。
- **缺口**：⚠️ 月报 API 已就绪，但**无月报前端页面**（仅有周报页）。

### 6.9 通知与飞书推送模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 站内通知列表 | 按类型标签展示，单条/全部已读 | ✅ |
| 飞书 Webhook | 交互卡片（lark_md 格式） | ✅ |
| 用户级偏好 | 按通知类型配置渠道（in_app/feishu/both/none） | ✅ |
| 渠道决策 | 个人偏好 → 系统默认 → 兜底 both | ✅ |
| 截止日期提醒 | `deadline_reminder` 类型 | ⚠️ |
| 实时推送 | WebSocket/SSE | ❌ |

- **关键 API**：`/api/v1/notifications`（5 端点，含偏好）。
- **缺口**：⚠️ `deadline_reminder` 通知类型已定义，但**无定时任务触发**（到期前 24h/1h）；❌ 通知与任务更新均为轮询模式，无实时推送。

### 6.10 操作日志审计模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 操作记录 | 用户/操作/实体类型/ID/变更前后 detail(JSON) | ✅ |
| 哈希链 | `prevHash` + `hash`（SHA-256），`verifyAuditChain` 校验 | ✅ |
| 日志展示 | 表格展示时间/操作人/操作/对象 | ✅ |

- **关键 API**：`/api/v1/logs`（需 `logs:view`）。
- **业务规则**：哈希输入为 `prevHash + canonical(detail)`；链断裂可定位篡改点。

### 6.11 系统设置与个人资料模块

| 功能点 | 描述 | 状态 |
|---|---|:---:|
| 产品线管理 | CRUD，有关联项目时禁止删除 | ✅ |
| 系统配置 | KV 配置（app_name、默认通知渠道等），需 `system:config` | ✅ |
| 个人资料页 | 展示基本信息 + 修改通知偏好 | ⚠️ |
| 密码修改入口 | —— | ❌ |
| 头像上传 | —— | ❌ |
| 标签管理 | —— | ❌ |

- **关键 API**：`/api/v1/settings`（5 端点）、`/api/v1/profile/notification-prefs`。
- **缺口**：❌ 个人资料页无密码修改入口、无头像上传、无标签管理 UI。

### 6.12 数据模型概览（18 张表 / 5 域）

> 数据源：[prisma/schema.prisma](../../../prisma/schema.prisma)

| 数据域 | 表 | 职责 |
|---|---|---|
| 组织架构 | `Department`、`User` | 部门树（物化路径）+ 用户 |
| 权限 | `Role`、`UserRole`、`Permission`、`RolePermission` | RBAC 模型 |
| 项目 | `ProductLine`、`Project`、`ProjectMember`、`ProjectReviewerConfig` | 产品线 + 项目 + 成员 + 审核人覆盖 |
| 任务 | `Task`、`TaskCollaborator`、`TaskReview` | 任务（7 状态）+ 协作人 + 审核记录 |
| 通用服务 | `Notification`、`UserNotificationPref`、`OperationLog`、`File`、`SystemConfig` | 通知 + 日志 + 文件 + 配置 |

**核心枚举**：

| 枚举 | 值 |
|---|---|
| `UserStatus` | `active`、`disabled` |
| `ProjectStatus` | `active`、`archived`、`completed` |
| `ProjectMemberRole` | `owner`、`manager`、`member` |
| `TaskStatus` | `unplanned`、`pending`、`in_progress`、`in_review`、`completed`、`rejected`、`cancelled`（7 值） |
| `TaskPriority` | `low`、`medium`、`high`、`urgent` |
| `ReviewAction` | `approve`、`reject` |
| `NotificationType` | `assign`、`review_request`、`review_result`、`collaborator_added`、`deadline_reminder`、`task_cancelled`（6 值） |
| `NotificationChannel` | `in_app`、`feishu`、`both`、`none` |

### 6.13 API 端点清单（71 端点 / 15 模块）

> 前缀统一 `/api/v1`；响应契约 `{ code, data, message }`（`code:0` 成功）；分页默认 20 条、最大 100 条。

| 模块 | 端点数 | 代表端点 |
|---|:---:|---|
| 认证 Auth | 2 | `/auth/me`、`/auth/password` |
| 角色权限 Roles | 5 | `/roles`、`/roles/[id]/permissions`、`/roles/permissions` |
| 部门 Departments | 5 | `/departments`、`/departments/[id]` |
| 用户 Users | 4 | `/users`、`/users/[id]` |
| 项目 Projects | 10 | `/projects`、`/projects/[id]/members`、`/projects/[id]/reviewers`、`/projects/[id]/restore` |
| 任务 Tasks | 19 | `/tasks`、`/tasks/[id]/{assign,claim,start,submit,approve,reject,restart,cancel,reassign,move,collaborators,subtasks}` |
| 工作台 Dashboard | 3 | `/dashboard/{overview,my-tasks,review-queue}` |
| 日历 Calendar | 1 | `/calendar/events` |
| 统计 Analytics | 6 | `/analytics/{personal,projects,team}`、`/analytics/reports/{weekly,monthly}`、`/analytics/export` |
| 通知 Notifications | 5 | `/notifications`、`/notifications/[id]/read`、`/notifications/read-all`、`/profile/notification-prefs` |
| 文件 Files | 2 | `/files`、`/files/[id]` |
| 搜索 Search | 1 | `/search` |
| 设置 Settings | 5 | `/settings/{configs,product-lines}` |
| 日志 Logs | 1 | `/logs` |
| 健康 Health | 2 | `/health`、`/ready` |

### 6.14 核心业务规则

#### R-1 任务 7 状态机流转表

> 实现：[src/lib/task-machine.ts](../../../src/lib/task-machine.ts)。终态：`completed`、`cancelled`（不可逆）。

| 当前状态 | 目标状态 | 操作 | 操作者 | 必填字段 | API |
|---|---|---|---|---|---|
| `unplanned` | `pending` | 分配 assign | leader/上级/admin | — | `POST /tasks/[id]/assign` |
| `unplanned` | `pending` | 认领 claim | 项目成员本人 | — | `POST /tasks/[id]/claim` |
| `pending` | `in_progress` | 开始 start | 任务负责人 | — | `POST /tasks/[id]/start` |
| `in_progress` | `in_review` | 提交审核 submit | 任务负责人 | **actualHours** | `POST /tasks/[id]/submit` |
| `in_review` | `completed` | 审核通过 approve | 审核人/admin | — | `POST /tasks/[id]/approve` |
| `in_review` | `rejected` | 审核驳回 reject | 审核人/admin | **comment** | `POST /tasks/[id]/reject` |
| `rejected` | `in_progress` | 重启 restart | 任务负责人 | — | `POST /tasks/[id]/restart` |
| `unplanned`/`pending`/`in_progress` | `cancelled` | 取消 cancel | assignee/creator/admin/dept_leader | **reason** | `POST /tasks/[id]/cancel` |
| `in_review`/`completed` | — | **不可取消** | — | — | — |

- 非法转换返回 **HTTP 409 Conflict**；并发用乐观锁（`WHERE id=? AND status=?`）。
- 创建任务时若指定 `assigneeId` 则初始为 `pending`，否则 `unplanned`。

#### R-2 审核人三级优先级解析（`resolveReviewer`）

1. **项目级覆盖**：`ProjectReviewerConfig` 中为该成员指定的 reviewer。
2. **组织架构直属上级**：从被分配人所在部门沿 `Department.path` 向上回溯，找到首个持有 `dept_leader` 或 `team_leader` 角色的活跃用户。
3. **reassign 重算**：重新分配执行人后，reviewerId 按新 assignee 的审核链路重新计算。

#### R-3 组织架构数据权限矩阵

| 角色 | 可见数据范围 |
|---|---|
| `system_admin` | 全部数据（不过滤） |
| `dept_leader` | 本部门 + 所有下级部门全部数据 |
| `team_leader` | 本组 + 下级组成员的任务 |
| `member` | 仅自己 assigned / created / collaborator 的任务 |

#### R-4 跨层级指派规则（`canAssignTo`）

- `system_admin` 可指派给任何人。
- 被指派人的 `Department.path` 必须以指派人的 `Department.path` 为前缀（即下级或同部门）。
- 无部门信息者不可被指派、不可指派。

#### R-5 其他工程规则

| 规则 | 说明 |
|---|---|
| 完成率计算 | `completed / (total - cancelled)`，已取消不计入分母 |
| 看板排序 | 中值插值策略，新建任务 `sortOrder + 1000` |
| API 响应契约 | `{ code: 0, data, message }`；分页默认 20、最大 100 |
| 非法状态转换 | HTTP 409 Conflict |
| Session | JWT 7 天有效 |
| 权限缓存 | Redis 60s TTL，降级直查 |

---

## 7. 成功指标

Workbit 为内部工具，指标偏 **质量 / 可用性 / 采纳率**，非传统 SaaS 的留存与转化。

### 7.1 主要指标（必须达标）

| 指标 | 定义 | 目标 | 衡量方式 |
|---|---|---|---|
| 任务状态流转合法率 | 状态转换命中状态机合法路径的比例 | **100%** | 非法转换应被拦截返回 409，生产环境零越权流转 |
| 数据隔离零越权 | 用户访问 scope 外数据被拦截率 | **100%** | org-scope 覆盖所有列表/详情查询，越权用例测试通过 |
| 审核门禁字段必填率 | submit 带工时、reject 带意见、cancel 带原因的比例 | **100%** | 接口层强制校验，缺字段返回 400 |

> 三项均为**正确性底线**，非可优化指标——失败即视为 P0 缺陷。

### 7.2 次要指标（监控采纳与健康度）

| 指标 | 目标 | 衡量方式 |
|---|---|---|
| 周活跃用户 WAU | 占目标用户 80%+ | 登录埋点 |
| 活跃项目数 | 全部在研项目纳入管理 | `Project.status=active` 计数 |
| 周任务创建量 | 随团队规模线性增长 | `Task` 创建时间分布 |
| 复盘统计使用率 | leader 月报/周报页周访问 ≥1 次 | 页面访问埋点 |
| 飞书通知送达成功率 | ≥99% | Webhook 调用成功/失败计数 |

### 7.3 护栏指标（不可回退）

| 指标 | 阈值 | 说明 |
|---|---|---|
| 系统可用性 | ≥99%（月度） | 内网部署，排除计划维护 |
| 审计哈希链完整性 | 可校验通过 | `verifyAuditChain()` 定期跑 |
| 页面 P95 加载 | <2s | 工作台/任务列表/看板 |
| 权限缓存命中率 | >90% | Redis 监控 |

---

## 8. 核心流程 User Stories

### Epic Hypothesis

> **我们相信**，为内部团队提供以组织架构为权限骨架、以 7 状态审核门禁为质量保障的项目任务平台，能将跨层级任务可见性、审核闭环、复盘数据从「手工+人工」转为「结构化+自动化」。**我们将通过**核心流程正确率 100%、WAU 占目标用户 80%+、复盘统计使用率这三项指标，在上线后 30 天内验证。

### US-01 任务创建并分配（含跨部门校验）

- **Summary**：项目负责人创建任务并分配给合规下级，确保指派不越权
- **Use Case**：
  - **As a** 项目负责人（拥有 `task:create` + `task:assign`）
  - **I want to** 创建任务并指定执行人
  - **so that** 任务进入待处理状态且分配给可合法指派的人

- **Acceptance Criteria**：
  - **Scenario**：合法指派
    - **Given** 我是项目 owner，我的部门 path 为 `/1/3`
    - **and Given** 目标执行人部门 path 为 `/1/3/5`（我的下级）
    - **When** 我调用 `POST /tasks` 指定 assigneeId 为该执行人
    - **Then** 任务创建成功，状态为 `pending`，reviewerId 按链路自动解析
  - **Scenario**：跨部门越权指派被拦截
    - **Given** 目标执行人部门 path 为 `/2/4`（非我下级）
    - **When** 我调用 `POST /tasks` 指定该 assigneeId
    - **Then** 返回 403/400，任务未创建

### US-02 任务执行流转（pending → in_progress → in_review）

- **Summary**：执行人开始任务并在提交审核时强制登记实际工时
- **Use Case**：
  - **As a** 任务负责人
  - **I want to** 推进任务状态并提交审核
  - **so that** 任务进入审核队列并留有工时记录

- **Acceptance Criteria**：
  - **Scenario**：开始任务
    - **Given** 任务状态为 `pending`，我是 assignee
    - **When** 我调用 `POST /tasks/[id]/start`
    - **Then** 状态变为 `in_progress`
  - **Scenario**：提交审核但未填工时被拒
    - **Given** 任务状态为 `in_progress`
    - **When** 我调用 `POST /tasks/[id]/submit` 未提供 actualHours
    - **Then** 返回 400，状态不变
  - **Scenario**：提交审核并填工时
    - **Given** 任务状态为 `in_progress`
    - **When** 我调用 submit 且提供 actualHours=4
    - **Then** 状态变为 `in_review`，actualHours 落库

### US-03 审核通过/驳回闭环

- **Summary**：审核人对任务做出通过或驳回决定，驳回强制留意见
- **Use Case**：
  - **As a** 审核人（拥有 `task:review` 或被指定为 reviewer）
  - **I want to** 审核待审任务
  - **so that** 形成可追溯的质量闭环

- **Acceptance Criteria**：
  - **Scenario**：审核通过
    - **Given** 任务状态为 `in_review`，我是其 reviewer
    - **When** 我调用 `POST /tasks/[id]/approve`
    - **Then** 状态变为 `completed`（终态），TaskReview 记录 action=approve
  - **Scenario**：驳回未填意见被拒
    - **Given** 任务状态为 `in_review`
    - **When** 我调用 `POST /tasks/[id]/reject` 未提供 comment
    - **Then** 返回 400，状态不变
  - **Scenario**：驳回并填意见
    - **When** 我调用 reject 且提供 comment="需补充单测"
    - **Then** 状态变为 `rejected`，TaskReview 记录 action=reject + comment

### US-04 驳回后重启

- **Summary**：执行人对被驳回的任务重新开工
- **Use Case**：
  - **As a** 任务负责人
  - **I want to** 重启被驳回的任务
  - **so that** 在修改后重新提交审核

- **Acceptance Criteria**：
  - **Scenario**：重启任务
    - **Given** 任务状态为 `rejected`，我是 assignee
    - **When** 我调用 `POST /tasks/[id]/restart`
    - **Then** 状态变为 `in_progress`
  - **Scenario**：终态任务不可审核操作
    - **Given** 任务状态为 `completed`
    - **When** 我调用 approve/reject/restart
    - **Then** 返回 409 Conflict

### US-05 任务取消（原因必填 + 终态约束）

- **Summary**：授权人员取消任务，强制登记取消原因
- **Use Case**：
  - **As a** assignee/creator/部门负责人
  - **I want to** 取消不再需要的任务
  - **so that** 任务进入 cancelled 终态并留有原因记录

- **Acceptance Criteria**：
  - **Scenario**：取消并填原因
    - **Given** 任务状态为 `pending`，我是 assignee
    - **When** 我调用 `POST /tasks/[id]/cancel` 提供 reason="需求变更"
    - **Then** 状态变为 `cancelled`（终态），cancelReason 落库
  - **Scenario**：审核中/已完成不可取消
    - **Given** 任务状态为 `in_review`（或 `completed`）
    - **When** 我调用 cancel
    - **Then** 返回 409 Conflict
  - **Scenario**：取消未填原因被拒
    - **Given** 任务状态为 `in_progress`
    - **When** 我调用 cancel 未提供 reason
    - **Then** 返回 400，状态不变

### US-06 领导查看下级任务（数据隔离）

- **Summary**：部门负责人查看本部门及所有下级部门的任务
- **Use Case**：
  - **As a** 部门负责人（dept_leader）
  - **I want to** 在任务列表看到下属团队的任务
  - **so that** 掌握跨层级任务进展

- **Acceptance Criteria**：
  - **Scenario**：leader 可见下级任务
    - **Given** 我是 dept_leader，部门 path 为 `/1`
    - **and Given** 存在 path 为 `/1/3/5` 的下级成员任务
    - **When** 我调用 `GET /tasks`
    - **Then** 响应包含下级成员被分配的任务
  - **Scenario**：member 不可见他人任务
    - **Given** 我是普通 member
    - **When** 我调用 `GET /tasks`
    - **Then** 响应仅含我 assigned/created/collaborator 的任务

### US-07 跨部门指派被拦截（`canAssignTo` 失败路径）

- **Summary**：非上下级关系之间的指派被系统拒绝
- **Use Case**：
  - **As a** 部门负责人
  - **I want to** 系统阻止我指派给非下属
  - **so that** 避免越权调度

- **Acceptance Criteria**：
  - **Scenario**：同级部门指派被拒
    - **Given** 我的部门 path 为 `/1/3`，目标人 path 为 `/1/4`（同级非下级）
    - **When** 我调用 `POST /tasks/[id]/assign` 指定该 assigneeId
    - **Then** 返回 403，任务 assignee 不变
  - **Scenario**：admin 无限制
    - **Given** 我是 system_admin
    - **When** 我指派给任意活跃用户
    - **Then** 指派成功

### US-08 审核人自动解析（沿部门树回溯）

- **Summary**：未配置项目级审核人时，系统沿部门树向上找到默认审核人
- **Use Case**：
  - **As a** 系统
  - **I want to** 在任务分配时自动确定审核人
  - **so that** 审核流程不因缺配置而阻塞

- **Acceptance Criteria**：
  - **Scenario**：无项目覆盖，回溯找 leader
    - **Given** 任务 assignee 部门为 `/1/3/5`，无 ProjectReviewerConfig
    - **and Given** `/1/3` 部门有一名活跃 `dept_leader`
    - **When** 任务被 assign
    - **Then** reviewerId 解析为该 dept_leader
  - **Scenario**：链路无人时 reviewerId 为空
    - **Given** assignee 沿路径向上均无 leader 角色用户
    - **When** 任务被 assign
    - **Then** reviewerId 为 null（需人工指定或转交 admin）

### US-09 项目级审核人覆盖配置

- **Summary**：项目负责人为特定成员在项目内指定专属审核人
- **Use Case**：
  - **As a** 项目 owner
  - **I want to** 为成员配置审核人覆盖
  - **so that** 审核走我指定的链路而非默认组织架构

- **Acceptance Criteria**：
  - **Scenario**：配置覆盖优先于组织架构
    - **Given** 项目 P 中成员 M 的 ProjectReviewerConfig 指定 reviewer=R
    - **When** M 的任务在项目 P 内被 assign
    - **Then** reviewerId 解析为 R（覆盖组织架构回溯）
  - **Scenario**：仅 owner/admin 可配置
    - **Given** 我是项目 manager（非 owner）
    - **When** 我调用 `PUT /projects/[id]/reviewers`
    - **Then** 返回 403

### US-10 看板拖拽排序

- **Summary**：用户在看板上拖拽任务调整顺序或跨状态列
- **Use Case**：
  - **As a** 项目成员
  - **I want to** 拖拽任务调整看板顺序
  - **so that** 直观管理任务优先级与状态

- **Acceptance Criteria**：
  - **Scenario**：拖拽更新 sortOrder
    - **Given** 我在看板拖动任务 A 到任务 B 与 C 之间
    - **When** 前端调用 `PATCH /tasks/[id]/move`
    - **Then** A 的 sortOrder 更新为 B 与 C 的中值，列表顺序正确
  - **Scenario**：乐观更新失败回滚
    - **Given** move 接口返回错误
    - **When** 前端收到失败响应
    - **Then** 看板恢复拖拽前位置（DragOverlay 回滚）

### US-11 通知按用户偏好双通道送达

- **Summary**：系统按用户为每种通知类型配置的渠道送达
- **Use Case**：
  - **As a** 用户
  - **I want to** 按类型选择通知渠道
  - **so that** 关键通知到飞书、次要通知只留站内

- **Acceptance Criteria**：
  - **Scenario**：用户偏好优先
    - **Given** 用户为 `review_request` 类型配置 channel=feishu
    - **and Given** 系统默认 default_notification_channel=both
    - **When** 触发一条 review_request 通知
    - **Then** 仅通过飞书发送（sentVia=feishu），不写站内
  - **Scenario**：无偏好回退默认
    - **Given** 用户未为 `assign` 类型配置偏好
    - **When** 触发一条 assign 通知
    - **Then** 按系统默认 both 渠道，站内 + 飞书均送达
  - **Scenario**：none 静默
    - **Given** 用户为 `task_cancelled` 配置 channel=none
    - **When** 触发该通知
    - **Then** 不发送任何渠道

---

## 9. 范围边界

### 9.1 v1.0 明确不做（Out of Scope）

| 项 | 延后至 | 原因 |
|---|---|---|
| 飞书 SSO 单点登录 | 第二阶段 | 内网自建登录已满足 v1.0 |
| 云服务器部署 / OSS 文件存储 | 第二阶段 | v1.0 内网本地存储 |
| 微信小程序移动端 | 第三阶段 | PC/PWA 已覆盖核心移动场景 |
| Excel 导出 | 后续迭代 | v1.0 仅 CSV/JSON |
| 实时推送（WebSocket / SSE） | 后续评估 | 当前轮询满足基本时效 |
| deadline 定时提醒触发 | 后续迭代 | 需引入 cron/外部调度 |
| 富文本任务描述 | 后续迭代 | v1.0 纯文本描述 |
| 周视图/日视图日历 | 后续迭代 | v1.0 仅月视图 |

### 9.2 v1.0 基线待补齐（属于应有形态，当前缺失，须在 v1.0 收口）

| 缺口 | 影响 | 优先级 |
|---|---|:---:|
| 新建项目表单（`/projects/new` 占位） | 项目创建前端流程断裂 | P0 |
| 任务创建/编辑前端表单 | 核心流程无法在前端发起 | P0 |
| PWA 完整化（Service Worker + 图标） | manifest 存在但不可安装 | P1 |
| 自动化测试 | 状态机/org-scope/权限无回归保护 | P1 |
| 密码修改前端入口 | API 就绪但无 UI | P2 |
| 月报前端页面 | API 就绪但无页面 | P2 |

### 9.3 未来阶段（第三阶段及以后）

- 飞书 SSO + 云部署 + OSS（第二阶段）
- 微信小程序，复用 `/api/v1`（第三阶段）
- 实时推送、富文本、高级数据分析（按需）

---

## 10. 依赖与风险

### 10.1 依赖

| 依赖 | 说明 |
|---|---|
| PostgreSQL 15 | 主数据库，18 张表 |
| Redis 7 | 权限集 / 部门树 / Dashboard 缓存 |
| 飞书开放平台 Webhook | 消息推送渠道 |
| Node.js 运行时 | Next.js 14 运行环境 |

### 10.2 风险与缓解

| 编号 | 风险 | 影响 | 缓解 |
|---|---|---|---|
| R1 | **零自动化测试**——状态机、org-scope、权限校验无回归保护 | 改动易引入越权/状态错乱 | 优先补关键路径单测（task-machine、org-scope、permissions）；框架 Vitest（待定） |
| R2 | **PWA 仅为壳子**（manifest 无 SW/图标） | 移动端不可安装、离线不可用 | 若 v1.0 需移动安装则补 SW + 图标资源 |
| R3 | **通知与任务更新为轮询** | 时效性差，体验受限 | 评估 SSE 引入时机，列为后续迭代 |
| R4 | **deadline_reminder 无触发机制** | 到期提醒功能名存实亡 | 引入定时任务（Node cron / 外部调度） |
| R5 | **类型不彻底 + 无统一表单校验** | 运行时错误风险、输入校验散落 | 渐进收紧类型（消除 `any`）+ 引入 zod 做服务端校验 |
| R6 | **`.env` 历史曾被跟踪**（代码评审 P0-1） | NEXTAUTH_SECRET 泄露可伪造 JWT | 确保 `.env` 不入库 + 轮换密钥（生产用密管） |
| R7 | **部分核心前端表单缺失**（见 9.2） | 核心创建流程断裂 | v1.0 收口前补齐新建项目 + 任务表单 |

> **反模式提示**：本 PRD 定义「问题与方案」，不规定 UI 像素级细节或充当瀑布合同。设计细节交由设计/前端协作，PRD 随交付演进。若 PRD 膨胀为实现规格，即视为偏离用途。

---

## 11. 待解决问题（Open Questions）

| # | 问题 | 待决策方 | 备注 |
|---|---|---|---|
| Q1 | 是否在 v1.0 引入实时推送（SSE/WS）？ | 产品 + 技术 | 影响通知时效与架构复杂度 |
| Q2 | deadline 定时提醒的触发机制（Node cron / 外部调度 / 飞书定时）？ | 技术 | 关联 R4 |
| Q3 | PWA 完整实现在 v1.0 是否必须？ | 产品 | 影响移动端可用性定位 |
| Q4 | 用户头像、富文本描述是否纳入 v1.0？ | 产品 | 当前均缺失 |
| Q5 | 单测框架选型（Vitest / Jest）与覆盖范围？ | 技术 | 关联 R1 |
| Q6 | 修改密码、月报前端入口的优先级？ | 产品 | 见 9.2 |

---

## 附录 A：术语表

| 术语 | 含义 |
|---|---|
| RBAC | Role-Based Access Control，基于角色的功能权限控制 |
| org-scope | 组织架构数据权限，按部门物化路径过滤可见数据 |
| 物化路径 | 部门 `path` 字段（如 `/1/3/15`），前缀匹配实现层级查询 |
| 审核门禁 | submit/reject/cancel 强制必填字段的约束 |
| 乐观锁 | `WHERE id=? AND status=?` 防并发状态覆盖 |
| 哈希链审计 | 操作日志通过 SHA-256 串联 prevHash，支持完整性校验 |
| 三层权限 | 功能权限(RBAC) × 项目权限 × 组织架构数据权限 |

## 附录 B：实现状态汇总速查

- **✅ 已实现（核心闭环）**：认证、组织架构、RBAC、项目 CRUD/设置/看板/甘特/统计、任务全状态 API、工作台、日历月视图、个人/项目/团队统计、周报、通知双通道、飞书推送、审计哈希链、系统设置、文件上传、全局搜索、CI、husky、Prisma 迁移。
- **⚠️ 部分实现**：PWA（仅 manifest）、任务详情（只读）、月报（无前端）、deadline_reminder（无触发）、密码修改（无入口）。
- **❌ 待实现**：新建项目表单、任务创建/编辑前端、自动化测试、实时推送、头像上传、富文本描述、周/日历视图。

---

> 本 PRD 为 v1.0 基线版本，随交付与验证持续演进。后续迭代以本文件「范围边界」「待解决问题」为输入。
