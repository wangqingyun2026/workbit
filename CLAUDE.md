# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**当前项目：** 内部项目管理和任务管理 Web 应用（公司内部使用）

**功能范围：**

- 自建组织架构管理（部门、用户、层级关系）
- RBAC 角色权限 + 组织架构数据权限（上级可见下级数据、跨层级指派）
- 项目管理（创建、成员、审核人配置、产品线标签、归档/恢复）
- 任务管理（7 状态机、审核门禁、子任务、协作人、看板拖拽、文件附件、工时预估/实际）
- 工作台（权限驱动的个人数据聚合看板）
- 日历视图（多维度着色筛选）
- 复盘统计（个人/项目/团队三维 + 周报/月报 + 数据导出）
- 站内通知 + 飞书消息推送（用户级偏好配置）
- 操作日志

**技术栈：** Next.js 14 (App Router + API Routes + NextAuth.js) · Tailwind CSS · Prisma ORM + PostgreSQL 15 (18 张表) · Redis 7 · PWA

**用户：** 王青云，产品经理，使用 AI 工具做全栈闭环开发。

**权威规格（单一信源，分层）：**

- 业务规则 / 范围 / 验收标准 → `docs/specs/workbit-prd.md`（PRD v4.5）
- API Request/Response body → `docs/specs/workbit-api-design.md`
- UI 设计令牌 / 组件 → `docs/specs/workbit-design-spec.md`
- 数据模型字段 → `prisma/schema.prisma`

> 旧规格 / 历史 / 参考已归档至 `docs/_archive/`（superpowers 旧方法产物、历史快照、前身「任务编排系统」），**非信源**，勿作实现依据。

## 当前代码 vs PRD 目标（迁移在途，写代码前必读）

代码正按 PRD v4.5 迁移，部分已落地、部分待迁移。**勿把已对齐 PRD 的新代码回退到旧模型。**

| 维度 | 当前代码 | PRD 目标 | 状态 |
| --- | --- | --- | --- |
| 角色 | company_head / system_admin / dept_leader / project_owner / member（已去 team_leader） | 同左 | ✅ 已改 seed/permissions/org-scope；**需 `npm run db:reset` 重灌生效** |
| system_admin | 运维子集（13 码），**非超管**；company_head 才是超管（22 码） | 同左 | ✅ 已移除 `checkPermission` 超管短路 |
| TaskStatus | 7 态 | 9 态（+pending_approval / +paused） | ⏳ 待 schema 迁移 |
| ProjectStatus | 3 态 | 6 态（+pending_approval / +cancelled / +rejected） | ⏳ 待 schema 迁移 |
| NotificationType | 6 类 | 10 类（+项目审批/立项/被加入项目 通知） | ⏳ 待 schema 迁移 |
| 表数 | 18 | 24（+ProjectApproval / TaskProjectLink / Tag / TaskTag / TaskProgressLog / TaskWatcher） | ⏳ 待 schema 迁移 |

**实现护栏**：只实现 PRD §1.3 In-Scope 的 FR；遵守 §4.7 防幻觉护栏（不自增字段/枚举/端点/组件/依赖）。新增写接口必须同步补 `prisma/seed.ts` 的 `PERMISSIONS` / `ROLE_PERMISSION_MAP`。默认账号 `admin@company.com` 同时持 system_admin + company_head（开发期可演练全部功能）。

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

**Lint 策略：** `.eslintrc.json` 继承 `next/core-web-vitals` + `next/typescript`（`no-explicit-any` 为 error）。生产构建经 `next.config.js#eslint.ignoreDuringBuilds` 跳过 lint，门禁交给 husky 预提交钩子（`tsc --noEmit` + `next lint` + 密钥扫描）。`npm run lint` 在开发/CI 仍严格。

**测试覆盖：** 暂无自动化测试。验收标准见设计文档，关键路径（任务 7 状态机、审核门禁、org-scope 越权用例）待补单测。

## Architecture

### 技术栈

Next.js 14 (App Router + API Routes) · NextAuth.js (JWT session) · Tailwind CSS · Prisma 5.22 + PostgreSQL 15（18 表） · Redis 7 (ioredis) · PWA

### 目录结构

- `src/app/api/v1/**/route.ts` — REST API（统一响应契约，见下）
- `src/lib/` — 共享逻辑（`auth` / `auth-helpers` / `permissions` / `org-scope` / `prisma` / `api-response` / `feishu`）
- `src/components/` — React 组件
- `prisma/schema.prisma` — 数据模型；迁移走 `prisma/migrations/`（版本化，baseline = `20260615112853_init`）

### 鉴权与权限（写接口必读）

- 会话：`getAuthUser()`（返回 `SessionUser` | null）/ `requireAuth()`（未登录抛错），见 `src/lib/auth-helpers.ts`
- **写操作接口必须用 `requirePermission(user.id, '<code>')` 做门禁**：返回 `NextResponse | null`，非 null 即 `return denied`。`company_head`（公司最高负责人）持全部 22 权限码自然放行；`system_admin` 仅运维子集、**不再短路放行**业务写；其他角色必须命中权限码
- 权限码 + 角色映射定义在 `prisma/seed.ts`（`PERMISSIONS` / `ROLE_PERMISSION_MAP`）。**新增写接口必须同步补权限码与角色映射**
- 资源所有权类（项目 owner、任务 reviewer/assigner）保留 `company_head` 超管覆盖，属所有权语义，非纯权限门禁

### 组织架构数据权限

`src/lib/org-scope.ts`：`buildOrgScopeFilter`（通用）/ `buildTaskScopeFilter`（任务列表，leader 含下属部门）/ `canAssignTo`（跨部门指派校验）/ `resolveReviewer`（按部门 path 回溯审核人）。原则：**上级可见下级数据**（`system_admin` / `company_head` 全见），列表查询 `where` 必须叠加 scope filter。

### 统一 API 响应契约

所有 `/api/v1/**` 返回 `{ code, data, message }`（`code: 0` 成功）。helper 在 `src/lib/api-response.ts`：`success` / `paginated` / `badRequest`(400) / `unauthorized`(401) / `forbidden`(403) / `notFound`(404) / `conflict`(409)。

### 编码约定（写代码必读）

- **枚举值禁传 string 字面量**：Prisma 枚举字段（`TaskStatus`、`NotificationType` 等）用枚举成员（`TaskStatus.in_review`），不用 `'in_review'`
- **类型显式**：`useState` 等明确泛型，避免 `never[]` 推断
- **`useSearchParams` 必须包 `<Suspense>`**：否则静态预渲染失败（Next.js 14）
- **不提交 `.env`**：已在 `.gitignore`；密钥仅放本地 `.env` 或部署密管，不入库
- **写操作鉴权**：见上「鉴权与权限」
