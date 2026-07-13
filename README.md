# Workbit

内部项目管理与任务管理 Web 应用（公司内部使用）。

## 功能

- 组织架构管理（部门、用户、层级）
- RBAC 角色权限 + 组织架构数据权限（上级可见下级数据、跨层级指派）
- 项目管理（成员、审核人、产品线、归档/恢复）
- 任务管理（9 状态机含 pending_approval/paused、审核门禁、看板拖拽、子任务、协作人、附件、工时）
- 工作台 / 日历视图 / 复盘统计（个人/项目/团队 + 周报月报 + 导出）
- 站内通知 + 飞书消息推送（用户级偏好）
- 操作日志（审计哈希链）

## 技术栈

- Next.js 14（App Router + API Routes + NextAuth.js）
- Tailwind CSS
- Prisma 5.22 + PostgreSQL 15（24 表）
- Redis 7（ioredis）
- PWA

## 前置环境

- Node.js 18+
- PostgreSQL 15
- Redis 7

## 快速开始

1. 安装依赖：`npm install`
2. 配置环境变量：`cp .env.example .env`，按需修改：
   - `DATABASE_URL` — PostgreSQL 连接串
   - `REDIS_URL` — Redis 连接串
   - `NEXTAUTH_URL` — 访问地址（本地默认 `http://localhost:3000`）
   - `NEXTAUTH_SECRET` — ≥32 字节随机值，生成命令：

     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
     ```

3. 初始化数据库：`npm run db:migrate && npm run db:seed`
4. 启动：`npm run dev`，访问 <http://localhost:3000>

> ⚠️ `.env` 不入库（已在 `.gitignore`）；密钥仅放本地或部署密管。

## 默认账号

| 邮箱 | 密码 | 角色 |
| --- | --- | --- |
| `admin@company.com` | `admin123` | system_admin + company_head（开发期可演练全部功能） |

## 常用命令

| 操作 | 命令 |
| --- | --- |
| 开发服务器 | `npm run dev` |
| 生产构建 | `npm run build` |
| 类型检查 | `npm run typecheck` |
| Lint | `npm run lint` |
| 生成 Prisma Client | `npm run db:generate` |
| 迁移（开发） | `npm run db:migrate` |
| 迁移（生产） | `npm run db:deploy` |
| 灌种子数据 | `npm run db:seed` |
| 重置数据库 | `npm run db:reset`（⚠️ 不可逆） |

## 项目结构

```text
src/app/         页面与 API Routes（App Router）
src/lib/         共享逻辑（鉴权 / 权限 / org-scope / Prisma / API 响应 / 飞书）
src/components/  React 组件
prisma/          schema + migrations + seed
docs/            设计文档与审查记录
```

## 鉴权与权限

- 会话：NextAuth.js（JWT），Credentials Provider
- 写操作接口用 `requirePermission(user.id, '<权限码>')` 做细粒度 RBAC 门禁；`company_head`（公司最高负责人）持全部 22 权限码超管放行，`system_admin` 仅运维子集、**不再短路**业务写
- 组织架构数据权限：上级可见下级数据（`src/lib/org-scope.ts`）
- 权限码与角色映射定义见 `prisma/seed.ts`

## 测试

暂无自动化测试。验收标准见设计文档，关键路径（任务 9 状态机、审核门禁、org-scope 越权）待补单测。

提交门禁：husky pre-commit 钩子运行 `tsc --noEmit` + `eslint` + `.env` 入库防御。

## 文档

- 需求：[workbit-prd.md](docs/specs/workbit-prd.md)（PRD v4.5，业务规则 / 范围 / AC / 状态机唯一信源）
- API 契约：[workbit-api-design.md](docs/specs/workbit-api-design.md)（Request/Response body 唯一信源）
- 设计规范：[workbit-design-spec.md](docs/specs/workbit-design-spec.md)（设计令牌 / 组件唯一信源）
- AI 实现 SOP：[ai-sop.md](docs/ai-sop.md)（高保真 UI / 可交互 HTML 原型 / 前后端代码工作流）
- 开发约定：见 [CLAUDE.md](CLAUDE.md)
- 历史与参考：`docs/_archive/`（非信源）
