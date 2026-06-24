> ⚠️ **SUPERSEDED（2026-06-24）**：本文件已被 [docs/specs/workbit-prd.md](../../../specs/workbit-prd.md)（PRD v4.5）取代，仅作历史归档，**勿作为实现依据**。

# PRD: Workbit 项目任务管理系统

> **文档版本**: v1.0d | **状态**: 草稿 | **作者**: 王青云
> **创建日期**: 2026-06-15 | **输入模式**: from-text（多文档整合）

---

## 1. 元信息

| 属性 | 值 |
|------|-----|
| PRD 编号 | PRD-WBT-001 |
| 所属产品 | Workbit（内部项目管理和任务管理 Web 应用） |
| 优先级 | P0 |
| 预计版本 | v1.0 |
| 技术栈 | Next.js 14 (App Router) · Tailwind CSS · Prisma + PostgreSQL 15 · Redis 7 · NextAuth.js |

---

## 2. 背景与目标

### 2.1 业务背景

公司内部缺乏统一的任务编排平台，任务分配和进度信息分散在各个沟通渠道（口头、Excel、IM），导致三个核心痛点：

1. **信息孤岛**：项目经理无法实时掌握全局任务状态，管理层缺乏数据支撑决策
2. **协作效率低**：任务指派依赖人工沟通，缺乏标准化的创建-执行-审核-验收流程，易出现遗漏和责任不清
3. **统计困难**：员工任务完成情况缺乏系统记录，绩效评估缺少客观数据，项目复盘无法追溯任务执行过程

当前系统（Workbit）已完成基础架构搭建（Next.js + PostgreSQL + Prisma ORM + NextAuth.js），核心表已就绪，需按完整产品规格推进功能实现。

### 2.2 产品目标

构建一套公司级任务编排系统，实现：统一任务管理入口、标准化 7 状态工作流（含审核门禁）、数据驱动的复盘统计、RBAC + 组织架构双层权限控制、PWA 响应式多端适配。

### 2.3 成功指标

| 指标 | 目标值 | 度量方式 |
|------|--------|----------|
| 功能覆盖率 | 90 个 API 全部实现并通过联调 | API 接口清单对照 |
| 核心流程可用 | 任务从创建到完成全链路无阻断 | 手工走查 + 关键路径 AC 验收 |
| 页面覆盖 | 30+ 页面全部可访问 | 路由清单逐项确认 |
| 权限安全 | 无越权漏洞，数据隔离正确 | 按角色/数据权限维度手工渗透测试 |
| 性能基准 | 列表查询 < 500ms，首屏加载 < 2s | Lighthouse + API 响应时间打点 |

---

## 3. 已有能力识别

| 已有能力 | 能力范围 | 与本需求关系 | 建议 | 来源 |
|----------|---------|-------------|------|------|
| NextAuth.js 认证 | JWT session, 登录/登出/密码修改 | 复用 | 已有 `/api/v1/auth/*` | `src/lib/auth-helpers.ts` |
| RBAC 权限框架 | 权限码 + 角色映射，`requirePermission()` 门禁 | 复用 | 新增写接口必须同步补权限码 | `src/lib/permissions.ts`, `prisma/seed.ts` |
| 组织架构数据权限 | `buildOrgScopeFilter`，上级可见下级，基于 Team → Department 链路 | 需改造 | 团队模型从部门树迁移到部门-小组二级，需调整数据权限查询逻辑 | `src/lib/org-scope.ts` |
| 统一 API 响应契约 | `{ code, data, message }`，helper 函数 | 复用 | 所有新接口遵循此契约 | `src/lib/api-response.ts` |
| Prisma Schema + 迁移 | 19 张表（新增 Team），baseline 迁移 `20260615112853_init` | 需改造 | 新增 Team 表，废弃 Department.parentId/path/level；Task 枚举新增 pending_approval | `prisma/schema.prisma` |
| Redis 缓存 | Session 缓存，ioredis | 复用 | Dashboard 聚合后续引入 Redis 缓存 | `src/lib/` |
| 操作日志哈希链 | `OperationLog.prevHash` 字段预留 | 扩展 | v1 预留字段，v2 启用审计哈希链 | `prisma/schema.prisma` |
| 飞书消息推送 | 飞书 API 集成基础 | 复用 | 通知渠道支持站内+飞书双通道 | `src/lib/feishu.ts` |
| PWA 支持 | manifest.json + service worker | 复用 | 确保离线可用和移动端安装 | `public/manifest.json` |
| 前端设计规范 | Industrial Serenity 深色主题 | 复用 | 所有新页面遵循此规范 | `docs/design-spec.md` |

---

## 4. 范围

### 4.1 范围内（本期实现）

| 模块 | 功能范围 |
|------|----------|
| 账号与认证 | 邮箱密码登录/登出、JWT token、修改密码、个人资料编辑 |
| 组织架构管理 | 部门树 CRUD（物化路径）、用户管理、角色与权限配置 |
| 项目管理 | 项目 CRUD、成员管理（owner/manager/member）、审核人配置、产品线标签、归档/恢复、项目模板 |
| 任务管理 | 任务 CRUD、7 状态机流转（分配/认领/执行/提交审核/通过/驳回/重启/取消/重分配）、子任务（1层）、协作人、看板拖拽排序、审核记录 |
| 工作台 Dashboard | 权限驱动的个人数据聚合：今日待办、任务统计、待审核队列、负责项目概览、团队动态 |
| 日历视图 | 月/周视图，按项目/负责人/产品线着色筛选，到期红色高亮 |
| 复盘统计 | 个人效率分析、项目维度统计、团队统计（管理者）、周报/月报生成、数据导出（CSV/Excel） |
| 通知系统 | 站内通知 + 飞书推送，7 个触发场景，用户级通知偏好配置 |
| 操作日志 | 全操作审计，按人/类型/时间查询，prevHash 预留 |
| 文件附件 | 任务附件上传/下载/删除，按关联实体权限控制 |
| 系统配置 | 产品线管理、标签管理、系统参数配置 |
| 全局搜索 | 跨实体全文搜索（任务/项目/用户） |

### 4.2 范围外（明确不做）

| 功能 | 原因 |
|------|------|
| 任务依赖关系（FS/FF/SS/SF） | v1 复杂度高，需求说明书中有定义但 brainstorm 设计文件已裁剪，延后至 v2 |
| 任务暂停/恢复状态 | brainstorm v3 状态机未包含 paused 状态，需求说明书中 paused 状态暂不实现 |
| 多人共同负责（多 assignee） | brainstorm 数据模型为单 assigneeId，多人场景通过协作人 + 子任务拆分覆盖 |
| 手机短信验证码登录 | v1 仅邮箱密码登录 |
| 微信小程序/H5 | v1 仅 Web 响应式 + PWA |
| 子任务 3 层嵌套 | v1 仅支持 1 层（Task.parentTaskId 自引用） |
| 甘特图视图 | 页面路由中 `/projects/[id]/timeline` 列出但标注为 P0 待实现，v1 优先看板 |
| 邮件通知渠道 | v1 仅站内通知 + 飞书推送（内网部署场景，邮件服务器不可用） |
| 外部成员邀请 | v1 用户由管理员创建，不开放自助注册和外部邀请 |

---

## 5. 用户与场景

### 5.1 目标用户

| 角色 | 说明 | 核心场景 |
|------|------|----------|
| 系统管理员 | 系统配置、组织架构管理、权限分配 | 初始化公司组织架构、分配角色权限、查看操作日志 |
| 部门负责人 | 管理本部门下的项目和人员，跨层级指派 | 查看部门数据看板、跨层级指派任务、审批部门资源 |
| 项目负责人/组长 | 创建项目、拆解任务、指派、审核 | 管理项目成员、配置审核人、审核任务、查看项目统计 |
| 普通成员 | 执行任务、更新状态、认领任务 | 查看我的任务、执行/提交任务、认领未分配任务 |

> 一个用户可同时拥有多个角色。

### 5.2 用户旅程（任务全生命周期主流程）

```mermaid
flowchart TD
    A[项目经理创建项目] --> B[添加项目成员 + 配置审核人]
    B --> C[创建任务]
    C --> D{创建人角色?}
    D -->|经理/组长| E{是否指定负责人?}
    D -->|普通员工| F[状态: pending_approval 待审批]
    E -->|是| G[状态: pending 待处理]
    E -->|否| H[状态: unplanned 未排期]
    F --> I{直属组长审批}
    I -->|通过| G
    I -->|驳回| J[状态: rejected 审批驳回]
    J --> K{员工操作}
    K -->|修改重提| F
    K -->|放弃| L[状态: cancelled 已取消]
    H --> M{分配方式}
    M -->|上级指派| G
    M -->|成员认领| G
    G --> N[负责人点击"执行"]
    N --> O[状态: in_progress 进行中]
    O --> P[负责人点击"完成任务"]
    P --> Q[状态: in_review 待验收]
    Q --> R{审核人操作}
    R -->|通过| S[状态: completed 已完成]
    R -->|驳回| T[状态: rejected 验收驳回]
    T --> U[负责人点击"重启"]
    U --> O
    H --> L
    F --> L
    G --> L
    O --> L
```

### 5.3 异常流程

| 异常场景 | 触发条件 | 处理方式 | 用户感知 |
|----------|----------|----------|----------|
| 并发状态冲突 | 两人同时操作同一任务状态 | 乐观锁：`WHERE status=当前状态`，影响0行返回 40900 | "任务状态已变更，请刷新后重试" |
| 非法状态转换 | 从 completed 直接拖到 in_progress | 服务端拒绝，返回 40900 | 操作失败提示 + 状态不变 |
| 删除非空部门/小组 | 部门下有小组或成员 | 服务端拒绝 | "该部门下存在小组或成员，无法删除" |
| 归档有未完成任务的项目 | 项目下有未完成任务 | 提示确认对话框 | "该项目还有 N 个未完成任务，确认归档？" |
| 审核人未配置 | 项目未配审核人，且组织架构上级为空 | submit 时返回错误 | "未找到审核人，请联系项目负责人配置" |
| 搜索无结果 | 关键词无匹配 | 返回空列表 + 建议 | "未找到匹配结果，请尝试其他关键词" |

---

## 6. 功能需求

### 6.1 账号与认证（Auth）

#### 功能描述
基于 NextAuth.js 的 JWT 认证体系，支持邮箱密码登录、登出、修改密码、获取当前用户信息。

#### 业务规则
- 账号由管理员在后台创建，不支持自助注册
- JWT token 有效期 7 天，Redis 缓存 session
- 连续输错密码 5 次，账号锁定 30 分钟
- 修改密码需验证旧密码

#### 接口清单
| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/auth/login` | 登录，返回 JWT + 用户信息 + 角色列表 | 无需 |
| POST | `/api/v1/auth/logout` | 登出，清除 Redis session | 需要 |
| GET | `/api/v1/auth/me` | 当前用户信息（角色、部门、项目列表） | 需要 |
| PATCH | `/api/v1/auth/password` | 修改密码 | 需要 |

---

### 6.2 组织架构管理（Organization）

> **模型变更说明**：最终采用需求说明书的「部门 → 小组」二级扁平模型，替代 brainstorm 中的部门树嵌套模型。部门之间为平级关系，小组挂载在部门下，每个小组有且仅有一个组长。

```
公司
├── 部门 A（部门负责人）
│   ├── 小组 A-1（组长）
│   │   ├── 员工 1
│   │   └── 员工 2
│   └── 小组 A-2（组长）
│       └── 员工 3
├── 部门 B（部门负责人）
│   └── 小组 B-1（组长）
│       ├── 员工 4
│       └── 员工 5
└── ...
```

#### 6.2.1 部门管理

##### 功能描述
部门为平级结构，不支持嵌套。每个部门有且仅有一个部门负责人。部门可包含多个小组。部门负责人自动拥有该部门下所有小组的管理权限。

##### 业务规则

| 规则编号 | 规则描述 |
|----------|----------|
| ORG-001 | 部门之间为平级关系，不支持部门嵌套 |
| ORG-002 | 每个部门有且仅有一个部门负责人（leaderId） |
| ORG-003 | 删除部门前置条件：部门下无小组、无成员、无关联项目 |
| ORG-004 | 停用部门后，部门下所有小组和成员变为"未分配"状态，不可创建新任务 |
| ORG-005 | 部门负责人变更后，新负责人自动获得该部门的数据权限和管理权限 |

##### 接口清单（5 个）
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/departments` | 部门列表（含小组数量、成员数量统计），支持 `?fields=` 轻量返回 | 需要 |
| GET | `/api/v1/departments/:id` | 部门详情（含下属小组列表、成员数量） | 需要 |
| POST | `/api/v1/departments` | 创建部门。Body: { name, code?, leaderId, description? } | 管理员 |
| PATCH | `/api/v1/departments/:id` | 编辑部门（名称、负责人、描述） | 管理员 |
| DELETE | `/api/v1/departments/:id` | 删除部门（仅限无小组、无成员、无关联项目时） | 管理员 |

#### 6.2.2 小组管理

##### 功能描述
小组挂载在部门下，每个小组有且仅有一个组长。部门负责人可管理本部门下的小组。小组组长仅管理本小组内成员。

##### 业务规则

| 规则编号 | 规则描述 |
|----------|----------|
| TM-001 | 小组必须属于一个部门，小组名在部门内唯一 |
| TM-002 | 每个小组有且仅有一个组长（leaderId），组长必须是该部门下的成员 |
| TM-003 | 删除小组前置条件：小组下无成员、无关联任务 |
| TM-004 | 停用小组后，组内成员变为"未分配"状态，不可创建新项目 |
| TM-005 | 组长变更后，新组长自动获得该小组的任务审批权限 |

##### 接口清单（5 个）
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/teams` | 小组列表。支持 `?departmentId=&fields=` 筛选 | 需要 |
| GET | `/api/v1/teams/:id` | 小组详情（含成员列表） | 需要 |
| POST | `/api/v1/teams` | 创建小组。Body: { name, departmentId, leaderId, description? } | 管理员/部门负责人 |
| PATCH | `/api/v1/teams/:id` | 编辑小组（名称、组长、描述） | 管理员/部门负责人 |
| DELETE | `/api/v1/teams/:id` | 删除小组（仅限无成员、无关联任务时） | 管理员/部门负责人 |

#### 6.2.3 用户管理

##### 功能描述
用户 CRUD，支持按部门/小组/关键字/状态/角色筛选，按数据权限过滤。用户停用为软删除（status=disabled），保留任务关联。用户必须属于一个小组（主属），可兼岗多个小组。

##### 业务规则

| 规则编号 | 规则描述 |
|----------|----------|
| USR-001 | 用户必须有一个主属小组（teamId），部门通过小组关联推导 |
| USR-002 | 用户停用后不可登录，历史任务数据保留，未完成任务自动标记供项目经理处理 |
| USR-003 | 用户删除仅限无关联任务记录的用户 |
| USR-004 | 用户调岗（变更小组）后，原有项目关联不受影响，数据权限按新归属重新计算 |
| USR-005 | 用户可属于多个角色 |
| USR-006 | 账号由管理员或部门负责人在后台创建，不支持自助注册 |

##### 接口清单（5 个）
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/users` | 用户列表。支持 `?departmentId=&teamId=&keyword=&status=&role=&fields=` | 需要 |
| GET | `/api/v1/users/:id` | 用户详情（小组、部门、角色、参与项目、任务统计概览） | 需要 |
| POST | `/api/v1/users` | 创建用户。Body: { name, email, password, phone?, teamId, position?, roleIds[] } | 管理员/部门负责人 |
| PATCH | `/api/v1/users/:id` | 编辑用户信息、小组调动、角色变更。部门变更记录操作日志 | 管理员/部门负责人 |
| DELETE | `/api/v1/users/:id` | 停用用户（软删除），不物理删除 | 管理员 |

#### 6.2.3 角色与权限

##### 功能描述
RBAC 模型：Role（角色）→ RolePermission（角色-权限关联）→ Permission（权限项）。预设 5 种角色（system_admin / dept_leader / project_owner / team_leader / member）。管理员可配置角色权限。

##### 预设角色功能矩阵

| 权限项 | 系统管理员 | 部门负责人 | 项目负责人 | 组长 | 普通成员 |
|--------|:---:|:---:|:---:|:---:|:---:|
| 组织架构管理 | ✓ | — | — | — | — |
| 用户账号管理 | ✓ | 本部门 | — | — | — |
| 角色权限配置 | ✓ | — | — | — | — |
| 创建项目 | ✓ | ✓ | ✓ | — | — |
| 管理项目成员 | ✓ | ✓ | 本部门项目 | 自己项目 | — |
| 创建任务 | ✓ | ✓ | ✓ | ✓ | ✓（项目成员） |
| 指派任务 | ✓ | 跨层级 | ✓ | 组内 | — |
| 审核任务 | ✓ | — | — | ✓ | — |
| 认领任务 | ✓ | ✓ | ✓ | ✓ | ✓（项目成员） |
| 查看操作日志 | ✓ | 本部门 | — | — | — |
| 全局搜索 | ✓ | ✓ | ✓ | ✓ | ✓ |

##### 接口清单（3 个）
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/roles` | 角色列表（含关联权限项） | 需要 |
| PUT | `/api/v1/roles/:id/permissions` | 配置角色权限（全量替换） | 管理员 |
| GET | `/api/v1/permissions` | 全部权限项列表 | 管理员 |

---

### 6.3 项目管理（Projects）

#### 功能描述
项目 CRUD、成员管理（owner/manager/member）、审核人配置、产品线关联、归档/恢复。支持从模板创建项目。

#### 项目状态
3 状态：`active`（进行中）/ `archived`（已归档）/ `completed`（已完成）

#### 业务规则

| 规则编号 | 规则描述 |
|----------|----------|
| PRJ-001 | 归档项目时如有未完成任务，提示确认（不阻塞） |
| PRJ-002 | 项目恢复：archived → active，仅 Owner + 管理员可操作 |
| PRJ-003 | 项目成员角色：owner（最高权限）/ manager（管理成员）/ member（创建任务） |
| PRJ-004 | 审核人配置：项目负责人可为特定成员指定审核人，未配置则默认取组织架构直属上级 |
| PRJ-005 | 删除项目仅限 active 状态且无任务记录 |

#### 接口清单（15 个）

**项目 CRUD（6 个）**
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/projects` | 项目列表（筛选 + 分页 + 数据权限） | 需要 |
| POST | `/api/v1/projects` | 创建项目（支持 templateId） | 管理员/部门负责人 |
| GET | `/api/v1/projects/:id` | 项目详情总览（含任务统计） | 项目成员+上级 |
| PATCH | `/api/v1/projects/:id` | 编辑项目信息 | Owner/Manager |
| DELETE | `/api/v1/projects/:id` | 归档项目 | Owner+管理员 |
| POST | `/api/v1/projects/:id/restore` | 恢复已归档项目 | Owner+管理员 |

**项目成员（4 个）**
| GET | `/api/v1/projects/:id/members` | 成员列表 | 项目成员 |
| POST | `/api/v1/projects/:id/members` | 添加成员 | Owner/Manager |
| PATCH | `/api/v1/projects/:id/members/:userId` | 修改成员角色 | Owner/Manager |
| DELETE | `/api/v1/projects/:id/members/:userId` | 移除成员 | Owner/Manager |

**审核人配置（2 个）**
| GET | `/api/v1/projects/:id/reviewers` | 审核人配置列表 | Owner/Manager |
| PUT | `/api/v1/projects/:id/reviewers` | 批量更新审核人配置（全量替换） | Owner/Manager |

**项目模板（2 个）**
| GET | `/api/v1/project-templates` | 模板列表 | 需要 |
| POST | `/api/v1/project-templates` | 创建模板（从现有项目另存） | 管理员 |

**项目统计（1 个）**
| GET | `/api/v1/projects/:id/stats` | 项目统计（完成率趋势/工时/延期率/审核通过率） | 项目成员 |

---

### 6.4 任务管理（Tasks）—— 核心模块

#### 6.4.1 任务 8 状态机

> **v1 final**：合并 brainstorm 7 状态 + 需求说明书审批流 → **8 状态**。新增 `pending_approval`（员工自建任务审批）。`rejected` 为统一驳回状态（含审批驳回和验收驳回两种语义，通过出入口上下文区分）。

```
                    ┌── 员工创建任务 ──→ pending_approval（待审批）
                    │                        │                   
                    │                  ┌─────┴─────┐
                    │             审批通过      审批驳回
                    │                 │            │
                    │                 ↓            ↓
  unplanned（未排期）               pending（待处理）    rejected（已驳回）
       │                               │               ↗        ↖
       │  分配/指派/认领               │   审批驳回重提 ↙   验收驳回重启
       │                               ↓            ↙            ↘
       └──────────────────────────→ pending      rejected ←── in_review（待验收）
                                       │            ↑              ↑
                                       │  执行       │   点击完成任务  │
                                       ↓            │              │
                                 in_progress（进行中）─→ in_review ──┘
                                       │                            │
                                       │                            │
                                       └── cancelled（已取消）←─────┘
                                       （unplanned/pending_approval/
                                        pending/in_progress 均可取消）
```

#### 状态转换规则表

| 当前状态 | 目标状态 | 操作按钮 | 操作者 | 说明 |
|----------|----------|----------|--------|------|
| **【审批流】员工自建任务审批** | | | | |
| — | pending_approval | 创建任务 | 普通员工 | 员工在项目中创建任务，进入待审批。Body: { ..., createdByRole: "member" } |
| pending_approval | pending | 审批通过 | 直属组长/上级 | 审批通过后任务进入待处理，可开始执行 |
| pending_approval | rejected | 审批驳回 | 直属组长/上级 | 必须填写驳回原因，通知创建人 |
| pending_approval | cancelled | 取消任务 | 创建人 | 放弃审批中的任务 |
| rejected | pending_approval | 修改重提 | 创建人（员工） | 修改任务后重新提交审批 |
| rejected | cancelled | 放弃任务 | 创建人 | 放弃被驳回的任务 |
| **【执行流】任务执行与验收** | | | | |
| unplanned | pending | 分配/指派 | 上级/组长 | 上级（经理/组长）直接创建并指派的任务，跳过审批 |
| unplanned | pending | 认领 | 成员本人 | 从任务池主动认领 |
| unplanned | cancelled | 取消任务 | 上级/管理员 | 需求变更等原因 |
| pending | in_progress | 执行 | 任务负责人 | 记录实际开始时间 |
| pending | cancelled | 取消任务 | 负责人/上级/管理员 | 任务不再需要 |
| in_progress | in_review | 点击完成任务 | 任务负责人 | 提交验收审核，填写实际耗时 |
| in_progress | cancelled | 取消任务 | 负责人/上级/管理员 | 需求变更/项目暂停 |
| in_review | completed | 验收通过 | 审核人 | 任务关闭，记录完成时间 |
| in_review | rejected | 验收驳回 | 审核人 | 必须填写驳回意见 |
| rejected | in_progress | 重启任务 | 任务负责人 | 保留历史审核记录；仅限"验收驳回"场景（入口判断：检查是否有 TaskReview 记录） |
| **【通用操作】** | | | | |
| pending/in_progress | — | 重新分配 | 组长/上级 | 更换负责人，reviewer 按新 assignee 审核链路重算 |

#### 禁止的状态转换

| 禁止 | 原因 |
|------|------|
| pending_approval → in_progress | 必须先通过审批 |
| in_review → cancelled | 审核中需先驳回再取消 |
| completed → 任何状态 | 已完成任务不可逆 |
| rejected（验收驳回）→ cancelled | 驳回后应重启修改或重新分配，不可直接取消 |
| cancelled → 任何状态 | 已取消为终态 |
| pending_approval → pending_approval | 不可自循环 |

#### 审批流 vs 执行流切换判断

| 任务创建人角色 | 初始状态 | 后续流程 |
|---------------|----------|----------|
| 项目经理 / 组长 / 部门负责人 | unplanned / pending（有指派人时） | 跳过审批，直接进入执行流 |
| 普通员工（member） | pending_approval | 需直属组长审批通过后 → pending，再进入执行流 |

#### 并发控制
所有状态流转接口使用乐观锁：`UPDATE ... WHERE id=? AND status=?`，影响行数 = 0 返回 `40900`。

#### 6.4.2 任务操作

##### 业务规则

| 规则编号 | 规则描述 |
|----------|----------|
| TSK-001 | 创建任务时根据创建人角色分流：角色为 member → pending_approval；角色为 manager/leader/admin 且指定了 assigneeId → pending；角色为 manager/leader/admin 且未指定 assigneeId → unplanned |
| TSK-002 | reviewerId 为空时自动按审核链路计算：优先取 ProjectReviewerConfig，否则取组织架构直属上级（小组组长） |
| TSK-003 | assignee 变更（reassign）后，reviewerId 按新 assignee 的审核链路自动重算 |
| TSK-004 | projectId / parentTaskId / assigneeId 不可通过 PATCH 编辑接口修改（assignee 走 reassign 专用接口） |
| TSK-005 | 删除任务：仅 unplanned / pending_approval / pending / cancelled 状态可删；有子任务时需先删除子任务 |
| TSK-006 | 子任务 v1 仅支持 1 层（parentTaskId 自引用），子任务不独立走审核和审批流程 |
| TSK-007 | 看板排序：sortOrder 使用 float 类型，插入时取相邻两条中间值，极端精度耗尽（间隔 < 0.001）触发整列重排 |
| TSK-008 | 已取消任务不计入完成率，但计入总任务数 |
| TSK-009 | 全局任务列表按数据权限自动过滤：普通成员仅看自己负责/参与的任务；上级看下级；管理员看全部 |
| TSK-010 | rejected 状态为统一驳回态：从 pending_approval 进入的是审批驳回（可重提/放弃），从 in_review 进入的是验收驳回（可重启）。API 通过 TaskReview 记录存在与否判断驳回类型 |

##### 接口清单（27 个）

**任务 CRUD（5 个）**
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/tasks` | 全局任务列表（高级筛选） | 需要 |
| POST | `/api/v1/tasks` | 创建任务。根据创建人角色自动分流：member → pending_approval，manager/leader/admin → unplanned/pending | 项目成员 |
| GET | `/api/v1/tasks/:id` | 任务详情（子任务/协作人/审核记录/附件/操作日志） | 相关人员 |
| PATCH | `/api/v1/tasks/:id` | 编辑任务（部分更新，不含 assignee/projectId/parentTaskId） | 负责人/上级 |
| DELETE | `/api/v1/tasks/:id` | 删除任务（仅 unplanned/pending_approval/pending/cancelled） | 负责人/上级 |

**状态流转（11 个）—— 每个接口对应一个确切按钮操作，服务端乐观锁**

**审批流（3 个）** 🆕
| POST | `/api/v1/tasks/:id/approve-creation` | **【审批通过】** pending_approval → pending。Body: { comment? }。直属组长审批员工自建任务 | 直属组长/上级 |
| POST | `/api/v1/tasks/:id/reject-creation` | **【审批驳回】** pending_approval → rejected。Body: { comment }（驳回原因必填）。通知创建人 | 直属组长/上级 |
| POST | `/api/v1/tasks/:id/resubmit` | **【修改重提】** rejected → pending_approval。仅限审批驳回场景（无 TaskReview 记录时合法）。创建人修改任务后重新提交审批 | 创建人（员工） |

**执行流（8 个）**
| POST | `/api/v1/tasks/:id/assign` | 分配/指派：unplanned → pending | 组长/上级 |
| POST | `/api/v1/tasks/:id/claim` | 认领：unplanned → pending | 项目成员 |
| POST | `/api/v1/tasks/:id/start` | 执行：pending → in_progress | 任务负责人 |
| POST | `/api/v1/tasks/:id/submit` | 点击完成任务：in_progress → in_review | 任务负责人 |
| POST | `/api/v1/tasks/:id/approve` | 验收通过：in_review → completed | 审核人 |
| POST | `/api/v1/tasks/:id/reject` | 验收驳回：in_review → rejected。Body: { comment }（必填） | 审核人 |
| POST | `/api/v1/tasks/:id/restart` | 重启：rejected → in_progress。仅限验收驳回场景（有 TaskReview 记录时合法） | 任务负责人 |
| POST | `/api/v1/tasks/:id/cancel` | 取消：unplanned/pending_approval/pending/in_progress → cancelled。Body: { reason? } | 负责人/上级/管理员 |
| POST | `/api/v1/tasks/:id/reassign` | 重新分配：更换负责人（状态不变），仅 pending/in_progress。reviewerId 按新 assignee 审核链路重算 | 组长/上级 |

**看板排序（1 个）**
| PATCH | `/api/v1/tasks/:id/move` | 看板拖拽（切换状态列 / 同列排序 / 跨列移动） | 项目成员 |

**子任务（2 个）**
| GET | `/api/v1/tasks/:id/subtasks` | 子任务列表 | 相关人员 |
| POST | `/api/v1/tasks/:id/subtasks` | 创建子任务 | 项目成员 |

**协作人（2 个）**
| POST | `/api/v1/tasks/:id/collaborators` | 添加协作人 | 任务负责人 |
| DELETE | `/api/v1/tasks/:id/collaborators/:userId` | 移除协作人 | 任务负责人 |

**审核记录（1 个）**
| GET | `/api/v1/tasks/:id/reviews` | 审核历史记录列表 | 相关人员 |

**任务模板（2 个）**
| GET | `/api/v1/task-templates` | 任务模板列表 | 需要 |
| POST | `/api/v1/task-templates` | 创建任务模板 | 管理员/组长 |

---

### 6.5 工作台 Dashboard

#### 功能描述
登录后首页，按当前用户权限聚合展示个人工作数据。v1 直查 DB，后续引入 Redis 缓存（按 userId 维度，5min TTL）。

#### 接口清单（3 个）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/dashboard/overview` | 聚合数据：今日待办焦点、任务按状态统计、待审核队列（前5+总数）、负责项目概览、团队动态（最近10条）、快捷统计 |
| GET | `/api/v1/dashboard/my-tasks` | 我的任务列表（分状态 Tab，分页） |
| GET | `/api/v1/dashboard/review-queue` | 待我审核队列（分页） |

#### 页面组件
- 今日待办焦点（到期今天/已逾期，按优先级排列）
- 我的任务按状态分组（进行中/待审核/待处理数量）
- 待我审核队列（前 5 条 + 总数，支持一键审批）
- 我负责的项目（进度概览：总任务数/完成率）
- 团队动态（近期完成/新增任务时间线，最近 10 条）
- 快捷操作：创建任务 / 创建项目 / 指派任务

---

### 6.6 日历视图（Calendar）

#### 功能描述
月/周网格视图，按时间范围展示所有有起止日期的任务。多维度着色：按项目/负责人/产品线区分颜色；到期日红色高亮；已完成任务半透明；已取消任务不显示。

#### 接口清单（1 个）
| GET | `/api/v1/calendar/events` | 日历事件查询（?startDate=&endDate=&projectId=&assigneeId=&productLineId=） |

---

### 6.7 复盘统计（Analytics）

#### 功能描述
三维度统计（个人/项目/团队）+ 周报/月报生成 + 数据导出。

#### 接口清单（6 个）
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/analytics/personal` | 个人效率：预估 vs 实际工时 / 状态分布 / 月度趋势 / 审核通过率 / 平均任务周期 | 需要 |
| GET | `/api/v1/analytics/projects` | 项目统计：进度/工时/成员贡献/延期率，支持 ?projectId= 单项目钻取 | 需要 |
| GET | `/api/v1/analytics/team` | 团队统计（管理者）：人均负载/部门完成率排名/审核通过率/成员效率排行 | 组长/部门负责人 |
| GET | `/api/v1/analytics/reports/weekly` | 周报（?weekStart=） | 需要 |
| GET | `/api/v1/analytics/reports/monthly` | 月报（?month=） | 需要 |
| GET | `/api/v1/analytics/export` | 数据导出（?type=tasks\|projects\|users&format=csv\|excel） | 需要 |

---

### 6.8 通知系统（Notifications）

#### 功能描述
站内通知 + 飞书消息推送，用户可逐类型配置通知渠道偏好。

#### 通知触发场景（7 个）

| 场景 | 触发 | 通知对象 | 渠道 |
|------|------|----------|------|
| 任务提交审批 | 员工创建任务 → pending_approval | 直属组长/上级 | 站内 + 飞书 |
| 审批通过 | pending_approval → pending | 任务创建人 | 站内 + 飞书 |
| 审批驳回 | pending_approval → rejected | 任务创建人（附驳回原因） | 站内 + 飞书 |
| 任务分配/认领 | unplanned → pending | 被指派人 | 站内 + 飞书 |
| 提交验收 | in_progress → in_review | 审核人/组长 | 站内 + 飞书 |
| 验收通过 | in_review → completed | 任务负责人 | 站内 + 飞书 |
| 验收驳回 | in_review → rejected | 任务负责人（附驳回意见） | 站内 + 飞书 |
| 任务取消 | → cancelled | 任务负责人 + 协作人 | 站内 + 飞书 |
| 添加协作人 | 协作人变更 | 被添加的协作人 | 站内 + 飞书 |
| 任务即将到期 | 到期前 24h/1h | 任务负责人 | 站内 + 飞书 |

#### 通知偏好
按用户 + 通知类型维度存储，channel 取值：`in_app` / `feishu` / `both` / `none`。未配置时回退到 SystemConfig 全局默认设置。

#### 接口清单（6 个）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/notifications` | 通知列表（筛选 + 分页） |
| GET | `/api/v1/notifications/unread-count` | 未读数量（顶部红点徽标） |
| PATCH | `/api/v1/notifications/:id/read` | 标记单条已读 |
| PATCH | `/api/v1/notifications/read-all` | 全部标记已读 |
| GET | `/api/v1/profile/notification-prefs` | 获取个人通知偏好 |
| PUT | `/api/v1/profile/notification-prefs` | 更新个人通知偏好（全量替换） |

---

### 6.9 文件附件（Files）

#### 功能描述
任务附件上传/下载/删除。文件存储于本地磁盘（内网部署），路径按日期分目录。按关联实体权限控制访问。

#### 接口清单（4 个）
| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/api/v1/files/upload` | 上传文件（multipart: file + relatedEntityType + relatedEntityId） | 需要 |
| GET | `/api/v1/files/:id/download` | 下载/预览 | 相关人员 |
| DELETE | `/api/v1/files/:id` | 删除 | 上传者/管理员 |
| GET | `/api/v1/files` | 查询文件列表（?relatedEntityType=&relatedEntityId=） | 相关人员 |

---

### 6.10 系统设置与其他

#### 功能描述
产品线管理、标签管理、系统配置、操作日志查询、个人中心。

#### 接口清单

**产品线（4 个）**
| GET/POST | `/api/v1/product-lines` | 列表/创建 |
| PATCH/DELETE | `/api/v1/product-lines/:id` | 编辑/删除 |

**标签（4 个）**
| GET/POST | `/api/v1/tags` | 列表/创建 |
| PATCH/DELETE | `/api/v1/tags/:id` | 编辑/删除 |

**系统配置（2 个）**
| GET | `/api/v1/system-configs` | 全部配置项 |
| PATCH | `/api/v1/system-configs/:key` | 更新单项配置 |

**操作日志（1 个）**
| GET | `/api/v1/logs` | 操作日志查询（多维度筛选 + 分页） |

**个人中心（2 个）**
| GET/PATCH | `/api/v1/profile` | 获取/更新个人资料 |

**运维（2 个）**
| GET | `/api/v1/health` | 存活检查（返回 200） |
| GET | `/api/v1/ready` | 就绪检查（DB + Redis 状态） |

**全局搜索（1 个）**
| GET | `/api/v1/search` | 跨实体全文搜索（?q=&type=task,project,user） |

---

## 7. 页面路由结构

### 7.1 导航结构（7 大分组）

| 分组 | 路由前缀 | 核心页面 |
|------|----------|----------|
| 📊 工作台 | `/dashboard` | 工作台首页（登录后默认） |
| 🏢 组织架构 | `/org` | 部门列表+小组列表+人员列表、部门/小组详情、用户详情、角色权限配置 |
| 📁 项目 | `/projects` | 项目列表、项目新建、项目详情总览、看板、时间线/甘特图、创建任务、项目统计、项目设置、项目模板库、已归档项目 |
| ✅ 任务 | `/tasks` | 全局任务列表、任务详情、任务日历、任务模板库 |
| 📅 日历 | `/calendar` | 全局日历（月/周/日切换） |
| 📝 复盘统计 | `/analytics` | 个人效率、项目统计、团队统计、周报、月报、数据导出 |
| ⚙️ 系统 | `/settings`, `/notifications`, `/logs` | 消息中心、产品线、标签、模板、系统配置、操作日志、个人资料 |

### 7.2 响应式适配策略

| 断点 | 布局 | 关键适配 |
|------|------|----------|
| 手机端（<768px） | 底部 Tab Bar | 导航→Tab、详情→全屏模态、看板→横向滑动、日历→纵向列表 |
| PC/平板（≥768px） | 左侧固定侧边栏（可折叠） | 快捷键 ⌘K 搜索、项目详情左右分栏、看板多列拖拽、日历标准网格 |

---

## 8. 数据概念

### 8.1 实体关系（19 张表，5 域）

```mermaid
erDiagram
    Department ||--o{ Team : "包含"
    Team ||--o{ User : "主属"
    User ||--o{ UserRole : ""
    UserRole }o--|| Role : ""
    Role ||--o{ RolePermission : ""
    RolePermission }o--|| Permission : ""
    User ||--o{ ProjectMember : ""
    ProjectMember }o--|| Project : ""
    Project }o--|| ProductLine : "关联"
    Project ||--o{ ProjectReviewerConfig : ""
    Project ||--o{ Task : "包含"
    Task ||--o{ Task : "parentTaskId 子任务"
    Task ||--o{ TaskCollaborator : ""
    Task ||--o{ TaskReview : ""
    User ||--o{ Notification : "接收"
    User ||--o{ UserNotificationPref : "偏好"
    User ||--o{ OperationLog : "操作"
    User ||--o{ File : "上传"
```

### 8.2 五域划分

| 域 | 表 | 数量 |
|------|-----|:---:|
| 🏢 组织架构域 | Department, Team, User | 3 |
| 🔐 权限域 | Role, UserRole, Permission, RolePermission | 4 |
| 📁 项目域 | ProductLine, Project, ProjectMember, ProjectReviewerConfig | 4 |
| ✅ 任务域 | Task, TaskCollaborator, TaskReview | 3 |
| 🔧 通用服务域 | Notification, UserNotificationPref, OperationLog, File, SystemConfig | 5 |

### 8.3 新增实体

#### Team（小组）🆕

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| name | String | 小组名称，部门内唯一 |
| departmentId | String (FK) | 所属部门 |
| leaderId | String (FK) | 小组组长，关联 User |
| description | String? | 小组描述 |
| status | Enum | active / disabled |
| sort | Int | 排序序号 |
| createdAt | DateTime | 创建时间 |

### 8.4 核心枚举

#### 任务状态（8 个）🆕
`unplanned` | `pending_approval` | `pending` | `in_progress` | `in_review` | `completed` | `rejected` | `cancelled`

> v1 final：`pending_approval` 为员工自建任务审批状态（新增），`rejected` 为统一驳回态（审批驳回 + 验收驳回）。

#### 任务优先级（4 个）
| 值 | 文案 | 色标 |
|------|------|------|
| urgent | 紧急 | `#EF4444` |
| high | 高 | `#F59E0B` |
| medium | 中 | `#3B82F6` |
| low | 低 | `#9CA3AF` |

#### 项目状态（3 个）
`active` | `archived` | `completed`

#### 项目成员角色（3 个）
`owner` | `manager` | `member`

#### 用户角色（5 个）
`system_admin` | `dept_leader` | `project_owner` | `team_leader` | `member`

#### 通知类型
`approval_request` | `approval_result` | `assign` | `review_request` | `review_result` | `collaborator_added` | `deadline_reminder` | `task_cancelled`

> 🆕 `approval_request`（员工提交审批）/ `approval_result`（审批通过或驳回）为本次新增。

#### 通知渠道
`in_app` | `feishu` | `both` | `none`

---

## 9. 权限模型（三层叠加）

### 第一层：功能权限（RBAC）
基于角色的功能权限码检查，所有写操作接口必须调用 `requirePermission(user.id, '<code>')`。`system_admin` 短路放行。

### 第二层：数据权限（组织架构）
**上级可见下级**。基于部门-小组二级模型：
- 部门负责人 → 可查看本部门下所有小组的项目、任务和成员数据
- 小组组长 → 可查看本小组内成员数据
- 普通成员 → 仅查看自己负责或参与的任务数据

查询时通过 `User.teamId → Team.departmentId` 关联链路确定数据范围。

### 第三层：项目级权限
项目内角色（owner/manager/member）决定在该项目中的操作权限。独立于组织架构角色。

### 权限判断流程

```
用户请求 → ① 功能权限检查（角色能否执行此操作？） → ✗ 拒绝
         → ② 项目权限检查（在该项目中的角色？） → ✗ 拒绝
         → ③ 数据权限过滤（按组织架构范围过滤查询结果） → 返回
```

> ①② 是门禁（不通过直接拒绝），③ 是查询过滤（不拒绝请求，但限定可见范围）。

---

## 10. 设计规范

### 设计哲学：Industrial Serenity（工业宁静）

| 维度 | 规范 |
|------|------|
| 主背景 | `#0f1117` → `#1a1d26` |
| 侧边栏 | `#0a0c12`，右侧 1px 边框 `#1e2130` |
| 卡片 | 圆角 12px，背景 `#1a1d26`，边框 `#252833` |
| 强调色 | 蓝紫渐变 `#6366f1 → #8b5cf6` |
| 功能色 | 绿 `#22c55e`（完成）、黄 `#eab308`（进行中）、红 `#ef4444`（紧急） |
| 文字 | 主 `#f1f5f9`、次要 `#94a3b8`、禁用 `#64748b` |
| 按钮 | 圆角 8px，px-4 py-2，hover:scale-[1.02]，active:scale-95 |
| 看板列 | 宽 320px，背景 `#13151f`，圆角 12px，gap-3 |
| 字体 | 系统字体栈（Geist/Inter），mono 用于代码/ID |

---

## 11. API 设计规范

| 约定 | 说明 |
|------|------|
| Base URL | `/api/v1` |
| 认证 | `Authorization: Bearer <token>` |
| 统一响应 | `{ code: 0, data: {...}, message: "ok" }` |
| 分页请求 | `?page=1&pageSize=20&sort=createdAt&order=desc`（默认 20，max 100） |
| 分页响应 | `{ list: [...], total: 150, page: 1, pageSize: 20 }` |
| 轻量返回 | `?fields=id,name` 仅返回指定字段 |
| 错误码分段 | 400xx 参数 / 401xx 认证 / 403xx 数据权限 / 404xx 不存在 / 409xx 状态冲突 / 500xx 服务端 |
| HTTP 方法 | GET 查询 / POST 创建+动作 / PATCH 部分更新 / PUT 全量替换 / DELETE 删除 |
| 并发控制 | 状态流转使用乐观锁，冲突返回 40900 |

### 接口汇总

| 模块 | 接口数 |
|------|:---:|
| 运维 | 2 |
| 全局搜索 | 1 |
| 认证 | 4 |
| 组织架构 | 18 |
| 项目 | 15 |
| 任务（含流转） | 27 |
| 工作台 | 3 |
| 日历 | 1 |
| 复盘统计 | 6 |
| 通知/文件/系统 | 20 |
| **总计** | **97** |

---

## 12. 非功能需求

| 维度 | 要求 |
|------|------|
| 性能 | 列表查询 P99 < 500ms，首屏加载 < 2s（4G） |
| 安全 | 全站 HTTPS，密码 bcrypt 加密，敏感操作二次确认 |
| 兼容 | Chrome 90+, Edge 90+, Firefox 88+, Safari 14+ |
| 可用性 | ≥ 99.5% |
| 数据备份 | 数据库每日自动备份，保留 30 天 |
| 并发 | 支持 500 人同时在线 |
| PWA | 离线可用，移动端可安装 |

---

## 13. 验收标准（核心流程）

### AC-001: 任务全生命周期 Happy Path
- [ ] Given 项目已创建且有成员和审核人，When 项目经理创建任务并指派负责人 → 任务状态 pending → 负责人执行 → in_progress → 负责人提交完成 → in_review → 审核人通过 → completed，Then 全程无阻断，通知正确发送

### AC-002: 任务认领
- [ ] Given 任务状态为 unplanned，When 项目成员点击"认领"，Then 任务状态变为 pending，assignee 设为当前用户

### AC-003: 审核驳回 + 重启
- [ ] Given 任务状态为 in_review，When 审核人驳回并填写原因，Then 任务状态变为 rejected → When 负责人重启，Then 状态变为 in_progress，历史审核记录保留

### AC-004: 任务取消
- [ ] Given 任务状态为 pending 或 in_progress，When 负责人取消任务并填写原因，Then 状态变为 cancelled，通知发送给协作人；Given 任务状态为 in_review，Then 取消按钮不可见

### AC-005: 并发状态冲突
- [ ] Given 两个用户同时操作同一任务状态，When 后提交者执行流转操作，Then 返回 40900 并提示"任务状态已变更，请刷新后重试"

### AC-006: 数据权限隔离
- [ ] Given 普通成员 A 属于部门 X，When A 查询任务列表，Then 仅返回 A 负责或参与的任务，不返回部门 X 其他成员的任务

### AC-007: 跨层级指派
- [ ] Given 部门负责人 B 管理部门 X（含子部门 Y），When B 将任务指派给子部门 Y 的成员 C，Then 操作成功，C 收到通知

### AC-008: 看板拖拽排序
- [ ] Given 同列有任务 A（sortOrder=1.0）和 B（sortOrder=2.0），When 将任务 C 拖到 A 和 B 之间，Then C.sortOrder = 1.5

### AC-009: Dashboard 数据聚合
- [ ] Given 用户登录，When 访问工作台 /dashboard，Then 显示今日待办、任务统计、待审核队列、负责项目概览、团队动态——数据全部按权限范围正确过滤

### AC-010: 操作日志可审计
- [ ] Given 某任务经历了创建→指派→执行→提交→审核→完成全流程，When 管理员查看操作日志，Then 可追溯每一步的操作人、时间、变更前后对比

---

## 14. 实现优先级

| 优先级 | 模块 | 说明 |
|:---:|------|------|
| P0 | 认证、组织架构、权限 | 基础设施，无此无法进行 |
| P0 | 项目 CRUD + 成员管理 | 任务依附于项目 |
| P0 | 任务核心 CRUD + 8 状态机（含审批流） | 核心业务流程 |
| P0 | 工作台 Dashboard | 登录后首页，核心体验 |
| P1 | 看板拖拽排序 | 核心交互方式 |
| P1 | 通知系统 | 协作闭环 |
| P1 | 日历视图 | 时间维度管理 |
| P2 | 复盘统计 | 数据驱动管理 |
| P2 | 文件附件 | 辅助功能 |
| P2 | 操作日志 | 审计合规 |
| P3 | 全局搜索 | 效率提升 |
| P3 | 项目/任务模板 | 效率提升 |
| P3 | 数据导出 | 外部消费 |

---

## 15. 风险与待澄清

| 风险/问题 | 影响 | 缓解/确认方向 |
|-----------|------|-------------|
| 审批流（pending_approval + rejected 统一驳回态）增加状态机复杂度 | 中 | rejected 统一驳回态通过 TaskReview 记录存在与否区分审批驳回/验收驳回；核心流转 API 已明确定义 |
| 部门-小组 schema 迁移（已有数据库使用部门树 parentId） | 高 | 需新建 migration：新增 Team 表，废弃 Department.parentId/path/level，User.departmentId → User.teamId。**建议评估数据迁移成本后制定回滚方案** |
| 任务依赖关系（FS/FF/SS/SF）本期不做，可能影响复杂项目编排 | 中 | v1 通过子任务和看板手动管理依赖，v2 补齐甘特图+依赖 |
| 子任务仅 1 层，多层嵌套需求暂不满足 | 低 | v1 限制 1 层，v2 按需扩展（数据模型支持自引用，主要是 UI 和业务规则） |
| 多人共同负责（多 assignee）不做，协作人仅查看评论不能更新进度 | 中 | 协作人模式覆盖大部分协作场景；真正需要多人负责时通过子任务拆分 |
| 操作日志哈希链 v1 仅预留 prevHash 字段 | 低 | v1 满足基本审计需求，v2 按政务要求启用哈希链防篡改 |
| Dashboard 性能 | 中 | v1 直查 DB，需关注 SQL 效率；后续引入 Redis 缓存 |
| 状态数量从 7 → 8（含 pending_approval）增加前端和测试复杂度 | 低 | 看板列设计时 pending_approval 和 pending 可合并展示为"待处理"分组，rejected 统一展示但通过标签区分驳回类型 |

---

## 附录

### A. 来源文档

| 文档 | 版本 | 用途 |
|------|------|------|
| `任务编排系统-需求说明书.md` | v1.0 | 原始业务需求（更详细、更广的范围） |
| `.superpowers/brainstorm/.../architecture-v2.html` | v2 | 系统架构（9 模块） |
| `.superpowers/brainstorm/.../api-design-v2.html` | v2 | API 设计（90 接口） |
| `.superpowers/brainstorm/.../data-model-v3.html` | v3 | 数据模型（18 表 + v3 变更） |
| `.superpowers/brainstorm/.../task-state-machine-v3.html` | v3 | 任务状态机（7 状态 + cancelled） |
| `.superpowers/brainstorm/.../pages-routes-v2.html` | v2 | 页面路由（7 分组，30+ 页面） |
| `.superpowers/brainstorm/.../permission-model-v2.html` | v2 | 权限模型（三层叠加） |
| `docs/design-spec.md` | — | 前端设计规范（Industrial Serenity） |

### B. 术语表

| 术语 | 定义 |
|------|------|
| 物化路径 | Department.path 字段，存储从根到当前节点的 ID 路径（如 `/1/3/5`），用于高效子树查询 |
| 乐观锁 | 状态流转时 `UPDATE WHERE id=? AND status=当前状态`，冲突返回 40900 |
| 审核链路 | 任务审核人的自动计算规则：优先取项目级审核人配置，否则取组织架构直属上级 |
| 跨层级指派 | 上级可将任务直接指派给组织架构树下任意层级的下级，不受直属汇报链限制 |
| sortOrder | 看板卡片排序字段（float），插入取中值减少重排 |
| prevHash | 操作日志表中指向上一条日志 SHA-256 的字段，v1 预留，v2 启用审计哈希链 |
