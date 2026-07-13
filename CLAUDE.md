# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**当前项目：** 内部项目管理和任务管理 Web 应用（公司内部使用）

**功能范围：**

- 自建组织架构管理（部门、用户、层级关系）
- RBAC 角色权限 + 组织架构数据权限（上级可见下级数据、跨层级指派）
- 项目管理（创建、成员、审核人配置、产品线标签、归档/恢复）
- 任务管理（9 状态机含 pending_approval/paused、审核门禁、子任务、协作人、看板拖拽、文件附件、工时预估/实际）
- 工作台（权限驱动的个人数据聚合看板）
- 日历视图（多维度着色筛选）
- 复盘统计（个人/项目/团队三维 + 周报/月报 + 数据导出）
- 站内通知 + 飞书消息推送（用户级偏好配置）
- 操作日志

**技术栈：** Next.js 14 (App Router + API Routes + NextAuth.js) · Tailwind CSS · Prisma ORM + PostgreSQL 15 (24 张表) · Redis 7 · PWA

**用户：** 王青云，产品经理，使用 AI 工具做全栈闭环开发。

**权威规格（单一信源，分层）：**

- 业务规则 / 范围 / 验收标准 → `docs/specs/workbit-prd.md`（PRD v4.7：v1.0 = 16 P0 + §1.3 扩展范围表）
- API Request/Response body → `docs/specs/workbit-api-design.md`（v1.2）
- 页面 ↔ 端点映射（每页调哪些接口）→ `docs/specs/workbit-page-api-map.md`（34 页，与 api-design 同 PR 维护）
- UI 设计令牌 / 组件 → `docs/specs/workbit-design-spec.md`
- 数据模型字段 → `prisma/schema.prisma`
- 交付批次 / 验收 → `docs/superpowers/plans/2026-07-13-ui-1to1-plan.md`（Phase A~E）

> 旧规格 / 历史 / 参考已归档至 `docs/_archive/`（superpowers 旧方法产物、历史快照、前身「任务编排系统」），**非信源**，勿作实现依据。

## 当前代码 vs PRD 目标（schema 已对齐）

schema 与 PRD 已全量对齐（迁移 `20260626054055_align_schema_prd` 已应用；增量迁移 `20260701000000_add_review_action_pending`（ReviewAction.pending）、`20260703000000_add_project_creator`（Project.creatorId，「我发起的」按发起人过滤）已应用）。**勿把已对齐 PRD 的新代码回退到旧模型。**

| 维度 | 当前代码 | PRD 目标 | 状态 |
| --- | --- | --- | --- |
| 角色 | company_head / system_admin / dept_leader / project_owner / member（已去 team_leader） | 同左 | ✅ 已改 seed/permissions/org-scope；**需 `npm run db:reset` 重灌生效** |
| ProjectMemberRole | owner / member（已去 manager） | 同左 | ✅ 已同步 schema/prisma-client/seed + 全仓 `'manager'` 引用 |
| system_admin | 运维子集（13 码），**非超管**；company_head 才是超管（22 码） | 同左 | ✅ 已移除 `checkPermission` 超管短路 |
| system_admin 审批兜底 | ~~链空时 system_admin 兜底终审~~ → 链空阻断创建 400（审批是业务决策，运维角色不应代劳，PRD §FR-PROJ-013 修订） | 同左 | ✅ 已移除 `project-approval.ts` `findSystemAdmin()` + 空链 fallback |
| TaskStatus | 9 态（含 pending_approval / paused） | 9 态 | ✅ 已迁移 |
| ProjectStatus | 6 态（含 pending_approval / cancelled / rejected） | 6 态 | ✅ 已迁移 |
| NotificationType | 10 类（含项目审批/立项/被加入项目） | 11 类（+password_reset，P2 FR-AUTH-005） | ⏳ 待迁移（v1.1） |
| FR-DASH-004 我发起的审批追踪 | 后端 `GET /dashboard/my-initiated`（按 `creatorId` 过滤）+ `/approvals` 页 | §7.6 审批中心独立模块（待我审批 + 我发起的 Tab）+ 工作台 widget「查看全部」跳转（P0） | 🟡 后端已建，前端 1:1 收口待交付计划 Phase 3.2 |
| SprintStatus | 无 | 3 态（active/completed/cancelled，P1 FR-PROJ-018~021） | ⏳ 待迁移（v1.1） |
| 表数 | 24（含 ProjectApproval / TaskProjectLink / Tag / TaskTag / TaskProgressLog / TaskWatcher） | 25（+Sprint，P1 FR-PROJ-018~021） | ⏳ Sprint 待迁移（v1.1）；**TaskProjectLink 功能已随 PRD v4.7 提前 v1.0 扩展范围（FR-TASK-024，linked-projects 端点待 ui-1to1 计划 D2 实现）** |
| ProjectReviewerConfig | 表存在，无数据 | FR-PROJ-011~012 已随 PRD v4.7 提前 v1.0 扩展范围 | ⏳ reviewers 端点待 ui-1to1 计划 D2 实现 |
| Project 负责人字段 | `ownerId`（已由 `leaderId` 重命名，保数据） | ownerId | ✅ 已迁移 |
| Task 暂停字段 | `pausedAt` / `pauseReason`（paused 态，FR-TASK-026/027） | 同左 | ✅ 已迁移 |
| User.departmentId | 必填（NOT NULL，空值回填根部门） | 必填 | ✅ 已迁移 |
| 看板列数 | 9 列（对应 9 态 TaskStatus） | 9 列 | ✅ PRD §2.3/§2.5/FR-TASK-015 已统一 |
| FR-TASK-004 终态编辑 | 终态编辑返回 409（须 restart 后再编辑） | 同左 | ✅ PRD FMT 已修正 |
| FR-PROJ-009 修改成员角色 | FR 整段删除（去掉 manager 后无操作空间；角色变更走 FR-PROJ-014 转让） | 同左 | ✅ PRD 已删 |

**实现护栏**：只实现 PRD §1.3 In-Scope 的 FR；遵守 §4.7 防幻觉护栏（不自增字段/枚举/端点/组件/依赖）。新增写接口必须同步补 `prisma/seed.ts` 的 `PERMISSIONS` / `ROLE_PERMISSION_MAP`。默认账号 `admin@company.com` 同时持 system_admin + company_head（开发期可演练全部功能）。

## AI 实现 SOP

详细工作流见 [docs/ai-sop.md](docs/ai-sop.md)（信源查阅速查表 + 高保真 UI / 可交互 HTML 原型 / 前后端代码三场景）。三条硬护栏速记：

- **信源分层**：业务规则→PRD §7；API body→`docs/specs/workbit-api-design.md`；页面调哪些端点→`docs/specs/workbit-page-api-map.md`（每页一张表，实现会话只装载该页）；令牌/组件→`docs/specs/workbit-design-spec.md`；语义色→PRD §6.4；数据模型→`prisma/schema.prisma`。跨信源只引用不粘贴，避免 drift。
- **防幻觉**（PRD §4.7）：不自增字段/枚举/端点/组件/依赖；只实现 §1.3 In-Scope FR；新增写接口补 `seed.ts` 权限码与角色映射。
- **枚举禁传字面量**：Prisma 枚举字段用枚举成员（`TaskStatus.in_review`），不用 `'in_review'`。

## Build / Test / Lint

| 操作 | 命令 |
| --- | --- |
| 安装依赖 | `npm install` |
| 开发服务器 | `npm run dev` → <http://localhost:3000> |
| 生产构建 | `npm run build` |
| 类型检查 | `npm run typecheck`（= `tsc --noEmit`） |
| Lint | `npm run lint`（= `next lint`） |
| 生成 Prisma Client | `npm run db:generate` |
| 迁移（开发） | `npm run db:migrate`（= `prisma migrate dev`） |
| 迁移（生产） | `npm run db:deploy`（= `prisma migrate deploy`） |
| 灌种子数据 | `npm run db:seed`（默认账号 `admin@company.com` / `admin123`） |
| 重置数据库 | `npm run db:reset`（⚠️ 不可逆：drop + migrate + seed） |

**前置环境：** PostgreSQL 15（`DATABASE_URL`）+ Redis 7（`REDIS_URL`）。配置见 `.env`（本地，不入库）/ `.env.example`（模板）。`NEXTAUTH_SECRET` 必须 ≥32 字节随机值，生成：`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`。

**Lint 策略：** `.eslintrc.json` 继承 `next/core-web-vitals` + `next/typescript`（`no-explicit-any` 当前降为 warn——收口期存量约百处，待交付计划 Phase 2.2 四铁律横扫收敛后再升回 error）。生产构建经 `next.config.js#eslint.ignoreDuringBuilds` 跳过 lint，门禁交给 husky 预提交钩子（`tsc --noEmit` + `next lint` + 密钥扫描）。`npm run lint` 在开发/CI 仍严格。

**测试覆盖：** 暂无自动化测试。验收标准见设计文档，关键路径（任务 9 状态机、审核门禁、org-scope 越权用例）待补单测。

## Architecture

### 技术栈

Next.js 14 (App Router + API Routes) · NextAuth.js (JWT session) · Tailwind CSS · Prisma 5.22 + PostgreSQL 15（24 表） · Redis 7 (ioredis) · PWA

### 目录结构

- `src/app/api/v1/**/route.ts` — REST API（统一响应契约，见下）
- `src/lib/` — 共享逻辑（`auth` / `auth-helpers` / `permissions` / `org-scope` / `prisma` / `api-response` / `feishu`）
- `src/components/` — React 组件
- `prisma/schema.prisma` — 数据模型；迁移走 `prisma/migrations/`（版本化，baseline = `20260615062806_init`）

### 鉴权与权限（写接口必读）

- 会话：`getAuthUser()`（返回 `SessionUser` | null）/ `requireAuth()`（未登录抛错），见 `src/lib/auth-helpers.ts`
- **写操作接口必须用 `requirePermission(user.id, '<code>')` 做门禁**：返回 `NextResponse | null`，非 null 即 `return denied`。`company_head`（公司最高负责人）持全部 22 权限码自然放行；`system_admin` 仅运维子集、**不再短路放行**业务写；其他角色必须命中权限码
- 权限码 + 角色映射定义在 `prisma/seed.ts`（`PERMISSIONS` / `ROLE_PERMISSION_MAP`）。**新增写接口必须同步补权限码与角色映射**
- 资源所有权类（项目 owner、任务 reviewer/assigner）保留 `company_head` 超管覆盖，属所有权语义，非纯权限门禁

### 组织架构数据权限

`src/lib/org-scope.ts`：`buildOrgScopeFilter`（通用）/ `buildTaskScopeFilter`（任务列表；普通成员可见本人所属项目内全部任务——项目组内互相可见；部门负责人含下属部门）/ `canAssignTo`（跨部门指派校验）/ `resolveReviewer`（按部门 path 回溯审核人）。原则：**上级可见下级数据**（`system_admin` / `company_head` 全见），列表查询 `where` 必须叠加 scope filter。

### 统一 API 响应契约

所有 `/api/v1/**` 返回 `{ code, data, message }`（`code: 0` 成功）。helper 在 `src/lib/api-response.ts`：`success` / `paginated` / `badRequest`(400) / `unauthorized`(401) / `forbidden`(403) / `notFound`(404) / `conflict`(409)。

### 编码约定（写代码必读）

- **枚举值禁传 string 字面量**：Prisma 枚举字段（`TaskStatus`、`NotificationType` 等）用枚举成员（`TaskStatus.in_review`），不用 `'in_review'`
- **类型显式**：`useState` 等明确泛型，避免 `never[]` 推断
- **`useSearchParams` 必须包 `<Suspense>`**：否则静态预渲染失败（Next.js 14）
- **不提交 `.env`**：已在 `.gitignore`；密钥仅放本地 `.env` 或部署密管，不入库
- **写操作鉴权**：见上「鉴权与权限」
- **UI 组件优先 shadcn/ui**：`npx shadcn@latest add <component>` 生成源码到 `src/components/ui/`，用 `cn()`（`src/lib/utils.ts`）组合类；语义色用 shadcn token（`bg-background`/`text-foreground`/`bg-primary`），不写裸色；视觉令牌见 design-spec §2
