# Workbit 本地开发指南

## 前置环境

- **PostgreSQL 15**（需运行中）
- **Redis 7**（需运行中）
- **Node.js** ≥ 18

## 首次启动

```bash
# 1. 安装依赖
npm install

# 2. 复制环境变量模板并修改
cp .env.example .env
```

`.env` 中必须修改的三项：

| 变量 | 说明 |
|------|------|
| `DATABASE_URL` | PostgreSQL 连接串，默认 `postgresql://postgres:password@localhost:5432/pm_system` |
| `REDIS_URL` | Redis 连接串，默认 `redis://localhost:6379` |
| `NEXTAUTH_SECRET` | ≥32 字节随机值，生成命令：`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |

```bash
# 3. 生成 Prisma Client
npm run db:generate

# 4. 执行迁移（创建表结构）
npm run db:migrate

# 5. 灌种子数据
npm run db:seed

# 6. 启动开发服务器
npm run dev
```

访问 <http://localhost:3000>

**默认账号：** `admin@company.com` / `admin123`（同时持有 system_admin + company_head 角色）

## 日常启动（非首次）

```bash
npm run dev
```

## 停止开发服务器

在终端按 `Ctrl+C` 即可停止。

如果端口 3000 被占用（下次启动报 `EADDRINUSE`），释放端口：

```powershell
# 查找占用 3000 端口的进程
netstat -ano | findstr :3000

# 记下最后一列的 PID，然后结束它（替换 <PID>）
taskkill /PID <PID> /F
```

## 数据库重置

⚠️ **不可逆操作** — drop 库 → migrate → seed，数据全量丢失。

```bash
npm run db:reset
```

## 命令速查

| 命令 | 用途 |
|------|------|
| `npm run dev` | 启动开发服务器（localhost:3000） |
| `npm run build` | 生产构建 |
| `npm run start` | 生产模式启动（需先 build） |
| `npm run typecheck` | TypeScript 类型检查（`tsc --noEmit`） |
| `npm run lint` | ESLint 检查（`next lint`） |
| `npm run db:generate` | 修改 `prisma/schema.prisma` 后重新生成 Prisma Client |
| `npm run db:migrate` | 生成并应用新迁移（开发环境） |
| `npm run db:deploy` | 应用已有迁移（生产环境，不生成新迁移文件） |
| `npm run db:seed` | 灌种子数据 |
| `npm run db:reset` | 重置数据库（drop + migrate + seed） |
