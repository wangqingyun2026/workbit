# Workbit 项目审查与修改清单

| 项 | 内容 |
|---|---|
| 审查日期 | 2026-06-15 |
| 范围 | 全项目（~90 源文件 / 18 张表 / Next.js 14 + Prisma 5.22 + NextAuth） |
| 分支 | `master`（工作区含未提交改动：`src/lib/auth.ts`、`src/app/page.tsx`） |
| 结论 | 功能面看似完整，**未达可上线标准**；存在结构性安全/正确性缺口与零工程化护栏 |

---

## 一、总体评估（结论先行）

表层 CRUD 与页面齐全，但核心承诺能力存在结构性缺口，必须正视的五点：

1. **细粒度 RBAC 是死代码** —— `checkPermission` / `getUserWithPermissions` 全项目零调用方；权限码不参与鉴权，仅靠硬编码 `roles.includes('system_admin')` 兜底。
2. **`.env` 被 git 跟踪** —— `.gitignore` 未忽略 `.env`；当前为占位符（无实泄露），但真值一旦提交即永久入历史；默认 `NEXTAUTH_SECRET` 部署 = 公开密钥签 JWT → 可伪造身份。
3. **不通过类型检查** —— `tsc --noEmit` 报 5 个错误（2 个在应用代码），`next build` 会失败。
4. **零自动化测试 + 无 CI + README 仍是脚手架默认文**。
5. **组织架构数据权限不一致** —— 列表场景上级看不到下级任务，违反"上级可见下级数据"设计目标。

---

## 二、修改清单

### 🔴 P0 — 安全 / 合规 / 可构建（上线前必须）

- [ ] **P0-1 `.env` 移出 git 跟踪 + 更换密钥**
  - 位置：[.gitignore:29](../.gitignore)、[.env](../.env)
  - 影响：⚠️ 不可逆——真实密钥一旦提交即留存历史；默认 `NEXTAUTH_SECRET` 部署 → JWT 伪造 → 越权登录
  - 动作：`.gitignore` 增加 `.env`；执行 `git rm --cached .env`；生成 ≥32 位随机密钥（仅放部署环境变量/密管，不入库）；保留 `.env.example` 作占位
- [ ] **P0-2 启用细粒度 RBAC 鉴权**
  - 位置：[src/lib/permissions.ts:22](../src/lib/permissions.ts)、各 `src/app/api/v1/**/route.ts`
  - 影响：角色缺少某权限码也不被拦截，权限边界仅靠 `system_admin` 名字硬判定 → 越权风险、审计无依据
  - 动作：封装 `requirePermission(user, code)`，为**每个写操作接口**绑定权限码并调用；移除散落的 `roles.includes('system_admin')` 字符串判定
- [ ] **P0-3 修复 5 处 TypeScript 编译错误**
  - 位置：[src/app/api/v1/dashboard/review-queue/route.ts:14-15](../src/app/api/v1/dashboard/review-queue/route.ts)（`status: string` 非 `TaskStatus`）、[src/app/notifications/page.tsx:25](../src/app/notifications/page.tsx)（`never[]` 状态）、`prisma.config.ts:2`
  - 影响：`next build` 失败，无法产出生产包
  - 动作：状态值用枚举或 `as TaskStatus`；`useState<Notification[]>([])` 明确泛型；删除孤儿文件（见 P0-4）
- [ ] **P0-4 删除 Prisma 6 残留配置**
  - 位置：`prisma.config.ts`
  - 影响：引用 Prisma 5.22 不存在的 `prisma/config`，并指向不存在的 migrations 目录
  - 动作：删除该文件（已 downgrade 到 5.22，配置走 `package.json#prisma`）

### 🟠 P1 — 正确性与一致性

- [ ] **P1-1 任务列表纳入组织层级**
  - 位置：[src/lib/org-scope.ts:27](../src/lib/org-scope.ts) `buildTaskScopeFilter`
  - 影响：只返回 own/created/collaborating，部门负责人看不到下属任务，与 `buildOrgScopeFilter` 及设计目标矛盾
  - 动作：对 leader 角色复用 descendant 部门集合（参照同文件 12-17 行），按 `assignee.departmentId in deptIds` 放行
- [ ] **P1-2 创建任务校验指派对象**
  - 位置：[src/app/api/v1/tasks/route.ts:49](../src/app/api/v1/tasks/route.ts)（POST）
  - 影响：`assigneeId` 直接落库，未调用 `canAssignTo` → 可跨部门越权指派
  - 动作：POST 内对 `assigneeId` 调 `canAssignTo(user.id, assigneeId)`，失败返回 403
- [ ] **P1-3 回退诊断日志**
  - 位置：[src/lib/auth.ts:49,57](../src/lib/auth.ts) `[DIAG session]`（未提交）
  - 影响：每次会话解析打印 token 结构，噪音 + 信息暴露
  - 动作：`git checkout src/lib/auth.ts` 回退该调试改动
- [ ] **P1-4 引入数据库迁移**
  - 位置：`prisma/`（仅 schema + seed，无 `migrations/`）
  - 影响：靠 `db push`，无版本历史，企业/政务环境无法审计 schema 演进与回滚
  - 动作：切换到 `prisma migrate dev/deploy`，提交初始 migration
- [ ] **P1-5 提交已清理的首页**
  - 位置：[src/app/page.tsx](../src/app/page.tsx)
  - 影响：已改为 `redirect('/dashboard')` 的好改动悬在工作区未提交
  - 动作：单独提交该文件

### 🟡 P2 — 代码质量与工程化

- [ ] **P2-1 NextAuth 类型增强，消除 `as any`**
  - 位置：[src/lib/auth.ts](../src/lib/auth.ts)(6 处)、[src/lib/auth-helpers.ts](../src/lib/auth-helpers.ts)(3 处) 等共 14 处
  - 动作：新增 `types/next-auth.d.ts` 扩展 `Session.user` / `JWT`，恢复类型安全
- [ ] **P2-2 删除死代码登录包装路由**
  - 位置：[src/app/api/v1/auth/login/route.ts](../src/app/api/v1/auth/login/route.ts)
  - 动作：该路由仅返回字符串、不做认证（真鉴权在 NextAuth）→ 删除，避免误导
- [ ] **P2-3 重写 README**
  - 位置：[README.md](../README.md)
  - 动作：依赖（PG15/Redis7）、`.env` 配置、`prisma migrate` + `seed`、启动、默认账号、测试命令
- [ ] **P2-4 收敛 `console.*`**
  - 位置：[src/lib/feishu.ts](../src/lib/feishu.ts)、[src/app/analytics/export/page.tsx](../src/app/analytics/export/page.tsx)
  - 动作：统一 logger，移除前端调试输出
- [ ] **P2-5 补全审计哈希链**
  - 位置：[prisma/schema.prisma:286](../prisma/schema.prisma) `OperationLog`
  - 动作：仅有 `prevHash`、缺当前记录 `hash` 字段，链无法自校验。补 `hash` 并在写入时计算 `H(prevHash + 规范化detail)` 才闭环
- [ ] **P2-6 核心表补 `updatedAt`**
  - 位置：`Department/User/Project/...`（仅 Task/SystemConfig 有）
  - 动作：补齐以支持审计与增量同步
- [ ] **P2-7 鉴权 / 部门树缓存**
  - 位置：[src/lib/permissions.ts](../src/lib/permissions.ts)、[src/lib/org-scope.ts](../src/lib/org-scope.ts)
  - 动作：每请求重查 user→roles→permissions 全图、每次列表重查部门树；已引入 Redis 却未用于此 → 缓存权限集与部门 path 树

---

## 三、AI Native 开发工作流优化

**根因：** 绝大多数问题（不编译的代码进仓库、死代码、`.env` 入库、空 README）不是能力问题，而是 **AI 生成与提交之间没有机器可校验的门禁**。superpowers spec→plan→implement 流程已具备，缺的是**收口**。按收益排序：

| 现状 / 问题 | 优化动作 | 直接收益 |
|---|---|---|
| 项目级 [CLAUDE.md](../CLAUDE.md) 仍写"No codebase yet" | 填入 build/lint/`tsc`/`prisma`/seed/test 真实命令；写死约定（API 响应契约、"写操作必须 `requirePermission`"、org-scope 用法、枚举禁传 string） | **最高杠杆**——Agent 不再每次重推约定，正是当前不一致的源头 |
| 非编译代码可被提交 | husky + lint-staged 预提交钩子：`tsc --noEmit` + `next lint` + **gitleaks**（密钥扫描），任一失败拒绝提交 | 5 个 TS 错误、`.env` 入库在提交时即被挡下 |
| 无 CI | GitHub Actions：PR 跑 typecheck + lint + `next build` + e2e 冒烟 | AI 改动有客观回归基线，不靠人肉事后补救 |
| 验证脚本一次性 | 把 [scripts/recon.py](../scripts/recon.py) / [scripts/login_test.py](../scripts/login_test.py) 升级为纳管的 Playwright 冒烟套件，绑定 seed 数据；"验证后再收工"设为默认 | AI 自验可复现，交付前自动跑通登录→看板→审批关键路径 |
| 设计文档有 AC 但无对应测试 | 把[设计文档](superpowers/specs/2026-06-12-project-management-design.md)的验收标准转成可执行测试（优先覆盖任务 7 状态机、审核门禁、org-scope 越权用例） | AI 实现被 AC 评判而非凭感觉；高风险逻辑有回归网 |
| 依赖与版本靠 AI 选定 | 周期性 `npm audit` + `npm outdated`；锁版本策略 | 规避不当/过旧依赖（如已发生的 Prisma 6→5 来回） |

**落地顺序：** 更新项目 CLAUDE.md（堵约定漂移）→ 装预提交钩子（堵烂代码/密钥）→ 修 P0 → 补冒烟测试与 CI（建回归基线）。

---

> 依据说明：`next build` 失败判断基于 `tsc --noEmit` 实测 5 错且 `next.config.js` 未关类型检查；"细粒度 RBAC 未启用"基于全 `src` grep `checkPermission`/`getUserWithPermissions` 仅命中定义处、无调用方。
