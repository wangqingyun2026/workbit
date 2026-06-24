> ⚠️ **SUPERSEDED（2026-06-24）**：本文件已被 [docs/specs/workbit-prd.md](../../../specs/workbit-prd.md)（PRD v4.5）取代，仅作历史归档，**勿作为实现依据**。

# 企业内部项目管理系统 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack internal project/task management web app with org-structure data permissions, 7-state task machine, Kanban, analytics, Feishu notifications, and mobile PWA.

**Architecture:** Next.js 14 App Router monolith — React SSR pages + `/api/v1` API Routes sharing Prisma ORM. PostgreSQL 15 for primary data, Redis 7 for session cache and dashboard aggregation cache. JWT Bearer Token auth via NextAuth.js. Permission enforcement at API layer via RBAC + org-scope data filtering with Department.path materialized paths.

**Tech Stack:** Next.js 14 · TypeScript · Tailwind CSS · Prisma ORM · PostgreSQL 15 · Redis 7 · NextAuth.js + JWT · Feishu Webhook API · next-pwa

---

## Phase 1: Project Scaffolding & Database

### Task 1.1: Initialize Next.js project with dependencies

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.js`, `tailwind.config.ts`, `postcss.config.js`, `.env.example`

- [ ] **Step 1: Create Next.js project**

```bash
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

- [ ] **Step 2: Install additional dependencies**

```bash
npm install @prisma/client next-auth@4 jose bcryptjs ioredis date-fns
npm install -D prisma @types/bcryptjs @types/node
```

- [ ] **Step 3: Create `.env.example`**

```
DATABASE_URL="postgresql://postgres:password@localhost:5432/pm_system"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="generate-a-random-secret-here"
FEISHU_WEBHOOK_URL=""
NEXT_PUBLIC_APP_NAME="Workbit"
```

- [ ] **Step 4: Configure `next.config.js`**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', 'bcryptjs'],
  },
}
module.exports = nextConfig
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: scaffold Next.js 14 project with dependencies"
```

### Task 1.2: Write Prisma schema (18 tables)

**Files:**
- Create: `prisma/schema.prisma`

- [ ] **Step 1: Write complete Prisma schema**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserStatus { active disabled }
enum ProjectStatus { active archived completed }
enum ProjectMemberRole { owner manager member }
enum TaskStatus { unplanned pending in_progress in_review completed rejected cancelled }
enum TaskPriority { low medium high urgent }
enum ReviewAction { approve reject }
enum NotificationType { assign review_request review_result collaborator_added deadline_reminder task_cancelled }
enum NotificationChannel { in_app feishu both none }
enum SentVia { in_app feishu }

model Department {
  id        String    @id @default(uuid()) @db.Uuid
  name      String
  parentId  String?   @db.Uuid
  path      String
  level     Int       @default(0)
  sort      Int       @default(0)
  createdAt DateTime  @default(now())
  parent    Department?  @relation("DeptHierarchy", fields: [parentId], references: [id])
  children  Department[] @relation("DeptHierarchy")
  users     User[]
}

model User {
  id           String     @id @default(uuid()) @db.Uuid
  name         String
  email        String     @unique
  phone        String?
  departmentId String?    @db.Uuid
  position     String?
  passwordHash String
  status       UserStatus @default(active)
  avatar       String?
  createdAt    DateTime   @default(now())
  department   Department?  @relation(fields: [departmentId], references: [id])
  userRoles    UserRole[]
  projectMembers ProjectMember[]
  assignedTasks   Task[]  @relation("Assignee")
  createdTasks    Task[]  @relation("Creator")
  reviewingTasks  Task[]  @relation("Reviewer")
  reviewerConfigs ProjectReviewerConfig[] @relation("ReviewedMember")
  reviewerOf      ProjectReviewerConfig[] @relation("ReviewerOverride")
  taskReviews     TaskReview[]
  notifications   Notification[]
  notificationPrefs UserNotificationPref[]
  operationLogs   OperationLog[]
  uploadedFiles   File[]
  taskCollaborations TaskCollaborator[]
}

model Role {
  id          String       @id @default(uuid()) @db.Uuid
  name        String
  code        String       @unique
  userRoles   UserRole[]
  permissions RolePermission[]
}

model UserRole {
  id     String @id @default(uuid()) @db.Uuid
  userId String @db.Uuid
  roleId String @db.Uuid
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  role   Role   @relation(fields: [roleId], references: [id], onDelete: Cascade)
  @@unique([userId, roleId])
}

model Permission {
  id          String           @id @default(uuid()) @db.Uuid
  name        String
  code        String           @unique
  description String?
  roles       RolePermission[]
}

model RolePermission {
  id           String     @id @default(uuid()) @db.Uuid
  roleId       String     @db.Uuid
  permissionId String     @db.Uuid
  role         Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission   Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)
  @@unique([roleId, permissionId])
}

model ProductLine {
  id          String    @id @default(uuid()) @db.Uuid
  name        String
  description String?
  sort        Int       @default(0)
  createdAt   DateTime  @default(now())
  projects    Project[]
}

model Project {
  id            String        @id @default(uuid()) @db.Uuid
  name          String
  description   String?
  leaderId      String        @db.Uuid
  productLineId String?       @db.Uuid
  startDate     DateTime?
  endDate       DateTime?
  status        ProjectStatus @default(active)
  createdAt     DateTime      @default(now())
  leader        User          @relation(fields: [leaderId], references: [id])
  productLine   ProductLine?  @relation(fields: [productLineId], references: [id])
  members       ProjectMember[]
  reviewerConfigs ProjectReviewerConfig[]
  tasks         Task[]
  files         File[]
}

model ProjectMember {
  id        String            @id @default(uuid()) @db.Uuid
  projectId String            @db.Uuid
  userId    String            @db.Uuid
  role      ProjectMemberRole @default(member)
  joinedAt  DateTime          @default(now())
  project   Project           @relation(fields: [projectId], references: [id], onDelete: Cascade)
  user      User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([projectId, userId])
}

model ProjectReviewerConfig {
  id         String @id @default(uuid()) @db.Uuid
  projectId  String @db.Uuid
  memberId   String @db.Uuid
  reviewerId String @db.Uuid
  project    Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  member     User    @relation("ReviewedMember", fields: [memberId], references: [id])
  reviewer   User    @relation("ReviewerOverride", fields: [reviewerId], references: [id])
  @@unique([projectId, memberId])
}

model Task {
  id             String       @id @default(uuid()) @db.Uuid
  projectId      String       @db.Uuid
  parentTaskId   String?      @db.Uuid
  title          String
  description    String?
  status         TaskStatus   @default(unplanned)
  priority       TaskPriority?
  assigneeId     String?      @db.Uuid
  creatorId      String       @db.Uuid
  reviewerId     String?      @db.Uuid
  estimatedHours Float?
  actualHours    Float?
  startDate      DateTime?
  dueDate        DateTime?
  sortOrder      Float        @default(0)
  completedAt    DateTime?
  cancelledAt    DateTime?
  cancelReason   String?
  createdAt      DateTime     @default(now())
  project        Project      @relation(fields: [projectId], references: [id])
  parentTask     Task?        @relation("Subtasks", fields: [parentTaskId], references: [id])
  childTasks     Task[]       @relation("Subtasks")
  assignee       User?        @relation("Assignee", fields: [assigneeId], references: [id])
  creator        User         @relation("Creator", fields: [creatorId], references: [id])
  reviewer       User?        @relation("Reviewer", fields: [reviewerId], references: [id])
  collaborators  TaskCollaborator[]
  reviews        TaskReview[]
  files          File[]
}

model TaskCollaborator {
  id     String   @id @default(uuid()) @db.Uuid
  taskId String   @db.Uuid
  userId String   @db.Uuid
  addedAt DateTime @default(now())
  task   Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user   User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([taskId, userId])
}

model TaskReview {
  id         String       @id @default(uuid()) @db.Uuid
  taskId     String       @db.Uuid
  reviewerId String       @db.Uuid
  action     ReviewAction
  comment    String?
  createdAt  DateTime     @default(now())
  task       Task         @relation(fields: [taskId], references: [id], onDelete: Cascade)
  reviewer   User         @relation(fields: [reviewerId], references: [id])
}

model Notification {
  id                 String           @id @default(uuid()) @db.Uuid
  userId             String           @db.Uuid
  type               NotificationType
  title              String
  content            String
  isRead             Boolean          @default(false)
  relatedEntityType  String?
  relatedEntityId    String?          @db.Uuid
  sentVia            SentVia          @default(in_app)
  createdAt          DateTime         @default(now())
  user               User             @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model UserNotificationPref {
  id               String            @id @default(uuid()) @db.Uuid
  userId           String            @db.Uuid
  notificationType NotificationType
  channel          NotificationChannel @default(both)
  user             User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([userId, notificationType])
}

model OperationLog {
  id         String   @id @default(uuid()) @db.Uuid
  userId     String   @db.Uuid
  action     String
  entityType String
  entityId   String   @db.Uuid
  detail     Json
  prevHash   String?
  createdAt  DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id])
}

model File {
  id                 String   @id @default(uuid()) @db.Uuid
  filename           String
  originalName       String
  size               Int
  mimeType           String
  path               String
  uploaderId         String   @db.Uuid
  relatedEntityType  String
  relatedEntityId    String   @db.Uuid
  createdAt          DateTime @default(now())
  uploader           User     @relation(fields: [uploaderId], references: [id])
  task               Task?    @relation(fields: [relatedEntityId], references: [id])
  project            Project? @relation(fields: [relatedEntityId], references: [id])
}

model SystemConfig {
  id          String    @id @default(uuid()) @db.Uuid
  key         String    @unique
  value       String
  description String?
  updatedAt   DateTime  @updatedAt
}
```

- [ ] **Step 2: Generate Prisma client and run initial migration**

```bash
npx prisma migrate dev --name init
```

- [ ] **Step 3: Commit**

```bash
git add prisma/ && git commit -m "feat: add Prisma schema with 18 tables"
```

### Task 1.3: Create Prisma client singleton

**Files:**
- Create: `src/lib/prisma.ts`

- [ ] **Step 1: Write singleton**

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/prisma.ts && git commit -m "feat: add Prisma client singleton"
```

### Task 1.4: Create Redis client

**Files:**
- Create: `src/lib/redis.ts`

- [ ] **Step 1: Write Redis client**

```typescript
import Redis from 'ioredis'

const globalForRedis = globalThis as unknown as { redis: Redis }

export const redis = globalForRedis.redis || new Redis(process.env.REDIS_URL!)

if (process.env.NODE_ENV !== 'production') globalForRedis.redis = redis
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/redis.ts && git commit -m "feat: add Redis client singleton"
```

### Task 1.5: Create API response helpers

**Files:**
- Create: `src/lib/api-response.ts`

- [ ] **Step 1: Write response helpers**

```typescript
import { NextResponse } from 'next/server'

interface ApiResponse<T = unknown> {
  code: number
  data: T | null
  message: string
}

interface PaginatedData<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export function success<T>(data: T, message = 'ok'): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ code: 0, data, message })
}

export function paginated<T>(list: T[], total: number, page: number, pageSize: number): NextResponse<ApiResponse<PaginatedData<T>>> {
  return NextResponse.json({ code: 0, data: { list, total, page, pageSize }, message: 'ok' })
}

export function error(code: number, message: string, status = 400): NextResponse<ApiResponse<null>> {
  return NextResponse.json({ code, data: null, message }, { status })
}

export function badRequest(message: string): NextResponse<ApiResponse<null>> {
  return error(40001, message, 400)
}

export function unauthorized(message = 'Unauthorized'): NextResponse<ApiResponse<null>> {
  return error(40101, message, 401)
}

export function forbidden(message = 'Forbidden'): NextResponse<ApiResponse<null>> {
  return error(40301, message, 403)
}

export function notFound(message = 'Not found'): NextResponse<ApiResponse<null>> {
  return error(40401, message, 404)
}

export function conflict(message: string): NextResponse<ApiResponse<null>> {
  return error(40901, message, 409)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/api-response.ts && git commit -m "feat: add API response helpers"
```

### Task 1.6: Seed database with roles and permissions

**Files:**
- Create: `prisma/seed.ts`

- [ ] **Step 1: Write seed script**

```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const ROLES = [
  { name: '系统管理员', code: 'system_admin' },
  { name: '部门负责人', code: 'dept_leader' },
  { name: '项目负责人', code: 'project_owner' },
  { name: '组长', code: 'team_leader' },
  { name: '普通成员', code: 'member' },
]

const PERMISSIONS = [
  // Org
  { code: 'department:create', name: '创建部门' },
  { code: 'department:edit', name: '编辑部门' },
  { code: 'department:delete', name: '删除部门' },
  { code: 'department:view', name: '查看部门' },
  { code: 'user:create', name: '创建用户' },
  { code: 'user:edit', name: '编辑用户' },
  { code: 'user:disable', name: '停用用户' },
  { code: 'user:view', name: '查看用户' },
  { code: 'role:manage', name: '管理角色' },
  // Project
  { code: 'project:create', name: '创建项目' },
  { code: 'project:edit', name: '编辑项目' },
  { code: 'project:delete', name: '删除项目' },
  { code: 'project:archive', name: '归档项目' },
  { code: 'project:view', name: '查看项目' },
  // Task
  { code: 'task:create', name: '创建任务' },
  { code: 'task:edit', name: '编辑任务' },
  { code: 'task:delete', name: '删除任务' },
  { code: 'task:assign', name: '分配任务' },
  { code: 'task:review', name: '审核任务' },
  { code: 'task:view', name: '查看任务' },
  // System
  { code: 'system:config', name: '系统配置' },
  { code: 'logs:view', name: '查看日志' },
]

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  system_admin: PERMISSIONS.map(p => p.code),
  dept_leader: ['department:view', 'user:view', 'user:create', 'user:edit', 'project:view', 'project:create', 'task:view', 'task:create', 'task:assign', 'task:review', 'logs:view'],
  project_owner: ['project:view', 'project:edit', 'project:archive', 'task:create', 'task:edit', 'task:delete', 'task:assign', 'task:review', 'task:view'],
  team_leader: ['department:view', 'user:view', 'project:view', 'task:create', 'task:edit', 'task:assign', 'task:review', 'task:view'],
  member: ['department:view', 'user:view', 'project:view', 'task:create', 'task:edit', 'task:view'],
}

async function main() {
  // Create system config defaults
  await prisma.systemConfig.createMany({
    data: [
      { key: 'default_notification_channel', value: 'both', description: '默认通知渠道' },
      { key: 'app_name', value: 'Workbit', description: '应用名称' },
    ],
    skipDuplicates: true,
  })

  // Create roles
  for (const role of ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: {},
      create: role,
    })
  }

  // Create permissions
  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: perm,
    })
  }

  // Assign permissions to roles
  for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSION_MAP)) {
    const role = await prisma.role.findUnique({ where: { code: roleCode } })
    if (!role) continue
    for (const permCode of permCodes) {
      const perm = await prisma.permission.findUnique({ where: { code: permCode } })
      if (!perm) continue
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
        update: {},
        create: { roleId: role.id, permissionId: perm.id },
      })
    }
  }

  // Create default admin user (password: admin123)
  const { hash } = await import('bcryptjs')
  const passwordHash = await hash('admin123', 10)
  const adminRole = await prisma.role.findUnique({ where: { code: 'system_admin' } })

  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: {
      name: '系统管理员',
      email: 'admin@company.com',
      passwordHash,
      status: 'active',
    },
  })

  if (adminRole) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: admin.id, roleId: adminRole.id } },
      update: {},
      create: { userId: admin.id, roleId: adminRole.id },
    })
  }

  console.log('Seed completed.')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

- [ ] **Step 2: Add seed to package.json**

```json
"prisma": { "seed": "tsx prisma/seed.ts" }
```

```bash
npm install -D tsx
```

- [ ] **Step 3: Run seed**

```bash
npx prisma db seed
```

- [ ] **Step 4: Commit**

```bash
git add prisma/seed.ts package.json && git commit -m "feat: add database seed with roles and permissions"
```

### Task 1.7: Create base layout shell

**Files:**
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/components/layout/Sidebar.tsx`
- Create: `src/components/layout/MobileTabBar.tsx`

- [ ] **Step 1: Write globals.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --sidebar-width: 240px;
  }
}
```

- [ ] **Step 2: Write root layout**

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Workbit',
  description: 'Internal project management system',
  manifest: '/manifest.json',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  )
}
```

- [ ] **Step 3: Write Sidebar component**

```tsx
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { href: '/dashboard', label: '工作台', icon: '📊' },
  { href: '/org', label: '组织架构', icon: '🏢' },
  { href: '/projects', label: '项目', icon: '📁' },
  { href: '/tasks', label: '任务', icon: '✅' },
  { href: '/calendar', label: '日历', icon: '📅' },
  { href: '/analytics', label: '复盘统计', icon: '📝' },
  { href: '/notifications', label: '通知', icon: '📢' },
  { href: '/settings', label: '设置', icon: '⚙️' },
  { href: '/logs', label: '操作日志', icon: '📋' },
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="hidden md:flex flex-col w-[var(--sidebar-width)] h-screen bg-white border-r border-gray-200 fixed left-0 top-0">
      <div className="p-4 border-b border-gray-100">
        <h1 className="text-lg font-bold">Workbit</h1>
      </div>
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
              pathname.startsWith(item.href) ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}
```

- [ ] **Step 4: Write MobileTabBar component**

```tsx
'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/dashboard', label: '工作台', icon: '📊' },
  { href: '/projects', label: '项目', icon: '📁' },
  { href: '/tasks', label: '任务', icon: '✅' },
  { href: '/calendar', label: '日历', icon: '📅' },
  { href: '/profile', label: '我的', icon: '👤' },
]

export default function MobileTabBar() {
  const pathname = usePathname()
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="flex">
        {TABS.map(tab => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex-1 flex flex-col items-center py-2 text-xs transition-colors ${
              pathname.startsWith(tab.href) ? 'text-blue-600' : 'text-gray-500'
            }`}
          >
            <span className="text-lg">{tab.icon}</span>
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/layout.tsx src/app/globals.css src/components/ && git commit -m "feat: add base layout with Sidebar and MobileTabBar"
```

---

## Phase 2: Auth & Permission System

### Task 2.1: Configure NextAuth.js with JWT credentials provider

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/middleware.ts`

- [ ] **Step 1: Write auth configuration**

```typescript
// src/lib/auth.ts
import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { compare } from 'bcryptjs'
import { prisma } from './prisma'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: { userRoles: { include: { role: true } }, department: true },
        })

        if (!user || user.status === 'disabled') return null

        const isValid = await compare(credentials.password, user.passwordHash)
        if (!isValid) return null

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          departmentId: user.departmentId,
          roles: user.userRoles.map(ur => ur.role.code),
          department: user.department,
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.departmentId = (user as any).departmentId
        token.roles = (user as any).roles
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id
        (session.user as any).departmentId = token.departmentId
        (session.user as any).roles = token.roles
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.JWT_SECRET,
}
```

- [ ] **Step 2: Write NextAuth route handler**

```typescript
// src/app/api/auth/[...nextauth]/route.ts
import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth'

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
```

- [ ] **Step 3: Write middleware for API route protection**

```typescript
// src/middleware.ts
import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname
        if (pathname.startsWith('/api/v1/auth/login') || pathname.startsWith('/login')) return true
        if (pathname.startsWith('/api/v1/health') || pathname.startsWith('/api/v1/ready')) return true
        return !!token
      },
    },
  }
)

export const config = {
  matcher: ['/api/v1/:path*', '/dashboard/:path*', '/org/:path*', '/projects/:path*', '/tasks/:path*', '/calendar/:path*', '/analytics/:path*', '/notifications/:path*', '/settings/:path*', '/logs/:path*', '/profile/:path*'],
}
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/auth.ts src/app/api/auth/ src/middleware.ts && git commit -m "feat: configure NextAuth.js with JWT credentials provider"
```

### Task 2.2: Create permission checking library

**Files:**
- Create: `src/lib/permissions.ts`

- [ ] **Step 1: Write permission utilities**

```typescript
// src/lib/permissions.ts
import { prisma } from './prisma'
import { cache } from 'react'

interface AuthUser {
  id: string
  departmentId: string | null
  roles: string[]
}

export async function getUserWithPermissions(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userRoles: {
        include: {
          role: {
            include: { permissions: { include: { permission: true } } },
          },
        },
      },
    },
  })
  if (!user) return null

  const permissionCodes = new Set<string>()
  for (const ur of user.userRoles) {
    for (const rp of ur.role.permissions) {
      permissionCodes.add(rp.permission.code)
    }
  }

  return { user, permissions: Array.from(permissionCodes) }
}

export function hasPermission(userRoles: string[], permissionCode: string): boolean {
  // system_admin has all permissions
  if (userRoles.includes('system_admin')) return true
  return false // checked against DB in actual check
}

export async function checkPermission(
  userId: string,
  permissionCode: string
): Promise<boolean> {
  const result = await getUserWithPermissions(userId)
  if (!result) return false
  return result.permissions.includes(permissionCode) || result.user.userRoles.some(ur => ur.role.code === 'system_admin')
}

export function requirePermission(permissionCode: string) {
  return async function (userId: string): Promise<boolean> {
    return checkPermission(userId, permissionCode)
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/permissions.ts && git commit -m "feat: add permission checking library"
```

### Task 2.3: Create org-scope data filtering library

**Files:**
- Create: `src/lib/org-scope.ts`

- [ ] **Step 1: Write org-scope filtering utilities**

```typescript
// src/lib/org-scope.ts
import { prisma } from './prisma'

/**
 * Build a Prisma WHERE filter for org-scope visibility.
 * Rule: user can see data from their own department + all descendant departments.
 * system_admin sees everything (returns empty filter).
 */
export async function buildOrgScopeFilter(
  userId: string,
  userDepartmentId: string | null,
  userRoles: string[]
): Promise<Record<string, any>> {
  // Admin bypass
  if (userRoles.includes('system_admin')) return {}

  // No department = can only see own data
  if (!userDepartmentId) return { assigneeId: userId }

  // Get all descendant department IDs via materialized path
  const descendants = await prisma.department.findMany({
    where: {
      OR: [
        { id: userDepartmentId },
        { path: { startsWith: (await prisma.department.findUnique({ where: { id: userDepartmentId } }))?.path + '/' } },
      ],
    },
    select: { id: true },
  })

  const deptIds = descendants.map(d => d.id)

  return {
    OR: [
      { departmentId: { in: deptIds } },     // user belongs to visible dept
      { assigneeId: userId },                 // user is the assignee
      { creatorId: userId },                  // user created it
    ],
  }
}

/**
 * Build scope filter for tasks based on org hierarchy.
 */
export async function buildTaskScopeFilter(
  userId: string,
  userDepartmentId: string | null,
  userRoles: string[]
): Promise<Record<string, any>> {
  if (userRoles.includes('system_admin')) return {}

  const deptScope = await buildOrgScopeFilter(userId, userDepartmentId, userRoles)

  return {
    OR: [
      { assigneeId: userId },
      { creatorId: userId },
      { collaborators: { some: { userId } } },
      ...(deptScope.OR ? deptScope.OR.map((condition: any) => ({
        assignee: { departmentId: condition.departmentId ? { in: condition.departmentId.in } : undefined },
      })).filter((c: any) => c.assignee?.departmentId) : []),
    ],
  }
}

/**
 * Check if assigner can assign to target user (cross-level assignment).
 * Assigner must be in a higher or equal org level than the target.
 */
export async function canAssignTo(
  assignerId: string,
  targetUserId: string
): Promise<boolean> {
  const [assigner, target] = await Promise.all([
    prisma.user.findUnique({ where: { id: assignerId }, include: { department: true, userRoles: { include: { role: true } } } }),
    prisma.user.findUnique({ where: { id: targetUserId }, include: { department: true } }),
  ])

  if (!assigner || !target) return false

  // Admin can assign to anyone
  if (assigner.userRoles.some(ur => ur.role.code === 'system_admin')) return true

  // Both must have departments
  if (!assigner.department || !target.department) return false

  // Assigner's path must be a prefix of target's path (assigner is higher or same level)
  return target.department.path.startsWith(assigner.department.path)
}

/**
 * Find the reviewer for a given user. Priority:
 * 1. ProjectReviewerConfig override
 * 2. Org chart: direct superior (parent department's users with dept_leader/team_leader role)
 */
export async function resolveReviewer(
  projectId: string,
  assigneeId: string
): Promise<string | null> {
  // Check project-level override first
  const override = await prisma.projectReviewerConfig.findUnique({
    where: { projectId_memberId: { projectId, memberId: assigneeId } },
    select: { reviewerId: true },
  })
  if (override) return override.reviewerId

  // Find direct superior from org chart
  const assignee = await prisma.user.findUnique({
    where: { id: assigneeId },
    include: { department: true },
  })
  if (!assignee?.department) return null

  // Walk up the path to find parent department leader
  const pathParts = assignee.department.path.split('/').filter(Boolean)
  for (let i = pathParts.length - 1; i >= 0; i--) {
    const deptId = pathParts[i]
    const leader = await prisma.user.findFirst({
      where: {
        departmentId: deptId,
        userRoles: {
          some: {
            role: {
              code: { in: ['dept_leader', 'team_leader'] },
            },
          },
        },
        status: 'active',
      },
      orderBy: {
        userRoles: {
          _count: 'asc', // prefer team_leader over dept_leader
        },
      },
    })
    if (leader) return leader.id
  }

  return null
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/org-scope.ts && git commit -m "feat: add org-scope data filtering library"
```

### Task 2.4: Create login page

**Files:**
- Create: `src/app/login/page.tsx`
- Create: `src/components/auth/LoginForm.tsx`

- [ ] **Step 1: Write LoginForm component**

```tsx
'use client'
// src/components/auth/LoginForm.tsx
import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError('邮箱或密码错误，或账号已被停用')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <h1 className="text-xl font-bold text-center mb-6">Workbit</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-md">{error}</div>
          )}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              邮箱
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="admin@company.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              密码
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '登录中...' : '登录'}
          </button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write login page**

```tsx
// src/app/login/page.tsx
import LoginForm from '@/components/auth/LoginForm'

export default function LoginPage() {
  return <LoginForm />
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/login/ src/components/auth/ && git commit -m "feat: add login page with credentials auth"
```

### Task 2.5: Create auth API endpoints (login/logout/me/password)

**Files:**
- Create: `src/app/api/v1/auth/login/route.ts`
- Create: `src/app/api/v1/auth/logout/route.ts`
- Create: `src/app/api/v1/auth/me/route.ts`
- Create: `src/app/api/v1/auth/password/route.ts`
- Create: `src/lib/auth-helpers.ts`

- [ ] **Step 1: Write auth helper for getting current user from request**

```typescript
// src/lib/auth-helpers.ts
import { getServerSession } from 'next-auth'
import { authOptions } from './auth'

interface SessionUser {
  id: string
  name: string
  email: string
  departmentId: string | null
  roles: string[]
}

export async function getAuthUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null
  return {
    id: (session.user as any).id,
    name: session.user.name || '',
    email: session.user.email || '',
    departmentId: (session.user as any).departmentId || null,
    roles: (session.user as any).roles || [],
  }
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getAuthUser()
  if (!user) throw new Error('Unauthorized')
  return user
}
```

- [ ] **Step 2: Write login endpoint**

```typescript
// src/app/api/v1/auth/login/route.ts
import { NextRequest } from 'next/server'
import { success, badRequest, unauthorized } from '@/lib/api-response'

export async function POST(req: NextRequest) {
  // Login is handled by NextAuth.js credentials provider
  // This endpoint is the API-friendly wrapper returning JWT
  const body = await req.json().catch(() => null)
  if (!body?.email || !body?.password) {
    return badRequest('Missing email or password')
  }
  // Delegated to [...nextauth] route — this is a thin wrapper for API consumers
  return success({ redirect: '/api/auth/callback/credentials' }, 'Use NextAuth.js callback')
}
```

- [ ] **Step 3: Write me/profile endpoint**

```typescript
// src/app/api/v1/auth/me/route.ts
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
    },
  })

  return success({
    id: profile?.id,
    name: profile?.name,
    email: profile?.email,
    phone: profile?.phone,
    position: profile?.position,
    department: profile?.department,
    roles: profile?.userRoles.map(ur => ur.role),
    avatar: profile?.avatar,
    status: profile?.status,
  })
}
```

- [ ] **Step 4: Write password change endpoint**

```typescript
// src/app/api/v1/auth/password/route.ts
import { NextRequest } from 'next/server'
import { hash, compare } from 'bcryptjs'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, error } from '@/lib/api-response'
import { prisma } from '@/lib/prisma'

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { oldPassword, newPassword } = await req.json()

  if (!oldPassword || !newPassword) {
    return badRequest('Missing oldPassword or newPassword')
  }

  if (newPassword.length < 6) {
    return badRequest('Password must be at least 6 characters')
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } })
  if (!dbUser) return unauthorized()

  const valid = await compare(oldPassword, dbUser.passwordHash)
  if (!valid) return error(40001, 'Current password is incorrect', 400)

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(newPassword, 10) },
  })

  return success(null, 'Password updated')
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/api/v1/auth/ src/lib/auth-helpers.ts && git commit -m "feat: add auth API endpoints (me, password)"
```

---

## Phase 3: Organization Management

### Task 3.1: Department CRUD API

**Files:**
- Create: `src/app/api/v1/departments/route.ts`
- Create: `src/app/api/v1/departments/[id]/route.ts`

- [ ] **Step 1: Write departments list + create endpoint**

```typescript
// src/app/api/v1/departments/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest, notFound } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const parentId = searchParams.get('parentId')
  const fields = searchParams.get('fields')

  const where: any = {}
  if (parentId !== null) {
    where.parentId = parentId || null
  }

  const departments = await prisma.department.findMany({
    where,
    orderBy: { sort: 'asc' },
    include: {
      _count: { select: { users: true, children: true } },
    },
  })

  // Transform to tree structure if fields not requested
  if (fields === 'id,name') {
    return success(departments.map(d => ({ id: d.id, name: d.name })))
  }

  return success(departments.map(d => ({
    id: d.id,
    name: d.name,
    parentId: d.parentId,
    path: d.path,
    level: d.level,
    sort: d.sort,
    userCount: d._count.users,
    childCount: d._count.children,
    createdAt: d.createdAt,
  })))
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only system admin can create departments')

  const body = await req.json()
  const { name, parentId, sort = 0 } = body

  if (!name) return badRequest('Department name is required')

  // Compute path and level
  let path = ''
  let level = 0
  if (parentId) {
    const parent = await prisma.department.findUnique({ where: { id: parentId } })
    if (!parent) return notFound('Parent department not found')
    path = `${parent.path}/${parentId}`
    level = parent.level + 1
  } else {
    // Root department — generate simple path
    const count = await prisma.department.count({ where: { parentId: null } })
    path = `/${count + 1}`
    level = 0
  }

  const dept = await prisma.department.create({
    data: { name, parentId, path, level, sort },
  })

  return success(dept, 'Department created')
}
```

- [ ] **Step 2: Write department detail endpoint**

```typescript
// src/app/api/v1/departments/[id]/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, badRequest } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const dept = await prisma.department.findUnique({
    where: { id: params.id },
    include: {
      parent: { select: { id: true, name: true } },
      children: { select: { id: true, name: true, _count: { select: { users: true } } } },
      users: {
        select: { id: true, name: true, email: true, position: true, avatar: true, status: true },
        orderBy: { name: 'asc' },
      },
    },
  })

  if (!dept) return notFound('Department not found')

  return success({
    id: dept.id,
    name: dept.name,
    parentId: dept.parentId,
    parentName: dept.parent?.name,
    path: dept.path,
    level: dept.level,
    sort: dept.sort,
    children: dept.children.map(c => ({ id: c.id, name: c.name, userCount: c._count.users })),
    users: dept.users,
    createdAt: dept.createdAt,
  })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only system admin can edit departments')

  const body = await req.json()
  const dept = await prisma.department.update({
    where: { id: params.id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.sort !== undefined && { sort: body.sort }),
    },
  })

  return success(dept, 'Department updated')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only system admin can delete departments')

  // Check for children and users
  const [childCount, userCount] = await Promise.all([
    prisma.department.count({ where: { parentId: params.id } }),
    prisma.user.count({ where: { departmentId: params.id } }),
  ])

  if (childCount > 0) return badRequest('Cannot delete department with child departments')
  if (userCount > 0) return badRequest('Cannot delete department with active users')

  await prisma.department.delete({ where: { id: params.id } })
  return success(null, 'Department deleted')
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/departments/ && git commit -m "feat: add department CRUD API with tree structure"
```

### Task 3.2: User management API

**Files:**
- Create: `src/app/api/v1/users/route.ts`
- Create: `src/app/api/v1/users/[id]/route.ts`

- [ ] **Step 1: Write users list + create endpoint**

```typescript
// src/app/api/v1/users/route.ts
import { NextRequest } from 'next/server'
import { hash } from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest, paginated } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const departmentId = searchParams.get('departmentId')
  const status = searchParams.get('status')
  const search = searchParams.get('search')

  const where: any = {}
  if (departmentId) where.departmentId = departmentId
  if (status) where.status = status
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ]
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, phone: true, position: true,
        status: true, avatar: true,
        department: { select: { id: true, name: true } },
        userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ])

  return paginated(users, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()
  if (!authUser.roles.includes('system_admin') && !authUser.roles.includes('dept_leader')) {
    return forbidden('Insufficient permissions')
  }

  const body = await req.json()
  const { name, email, password, phone, departmentId, position, roleIds } = body

  if (!name || !email || !password) return badRequest('Name, email, and password are required')
  if (password.length < 6) return badRequest('Password must be at least 6 characters')

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return badRequest('Email already in use')

  const newUser = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hash(password, 10),
      phone,
      departmentId,
      position,
      userRoles: roleIds?.length
        ? { create: roleIds.map((roleId: string) => ({ roleId })) }
        : undefined,
    },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
    },
  })

  return success(newUser, 'User created')
}
```

- [ ] **Step 2: Write user detail endpoint (GET/PATCH/DISABLE)**

```typescript
// src/app/api/v1/users/[id]/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, badRequest } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()

  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
    },
  })

  if (!user) return notFound('User not found')

  return success({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    departmentId: user.departmentId,
    department: user.department,
    position: user.position,
    status: user.status,
    avatar: user.avatar,
    roles: user.userRoles.map(ur => ur.role),
    createdAt: user.createdAt,
  })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()
  if (!authUser.roles.includes('system_admin') && !authUser.roles.includes('dept_leader')) {
    return forbidden('Insufficient permissions')
  }

  const body = await req.json()
  const updateData: any = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.phone !== undefined) updateData.phone = body.phone
  if (body.position !== undefined) updateData.position = body.position
  if (body.departmentId !== undefined) updateData.departmentId = body.departmentId
  if (body.status !== undefined) updateData.status = body.status

  const user = await prisma.user.update({
    where: { id: params.id },
    data: updateData,
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: true } },
    },
  })

  // Update roles if provided
  if (body.roleIds) {
    await prisma.userRole.deleteMany({ where: { userId: params.id } })
    await prisma.userRole.createMany({
      data: body.roleIds.map((roleId: string) => ({ userId: params.id, roleId })),
    })
  }

  return success(user, 'User updated')
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/users/ && git commit -m "feat: add user management API"
```

### Task 3.3: Role management API

**Files:**
- Create: `src/app/api/v1/roles/route.ts`
- Create: `src/app/api/v1/roles/[id]/route.ts`
- Create: `src/app/api/v1/roles/[id]/permissions/route.ts`

- [ ] **Step 1: Write roles list and permissions endpoint**

```typescript
// src/app/api/v1/roles/route.ts
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden } from '@/lib/api-response'
import { NextRequest } from 'next/server'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only system admin can manage roles')

  const roles = await prisma.role.findMany({
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { userRoles: true } },
    },
    orderBy: { name: 'asc' },
  })

  return success(roles.map(r => ({
    id: r.id,
    name: r.name,
    code: r.code,
    permissions: r.permissions.map(rp => ({ id: rp.permission.id, code: rp.permission.code, name: rp.permission.name })),
    userCount: r._count.userRoles,
  })))
}

// src/app/api/v1/roles/[id]/permissions/route.ts — PUT to update role permissions
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only system admin can manage roles')

  const { permissionIds } = await req.json()
  if (!Array.isArray(permissionIds)) return badRequest('permissionIds must be an array')

  await prisma.rolePermission.deleteMany({ where: { roleId: params.id } })
  await prisma.rolePermission.createMany({
    data: permissionIds.map((pid: string) => ({ roleId: params.id, permissionId: pid })),
  })

  return success(null, 'Role permissions updated')
}

// GET /api/v1/roles/permissions — list all available permissions
export async function GET_permissions() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const permissions = await prisma.permission.findMany({
    orderBy: { code: 'asc' },
  })

  return success(permissions)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/roles/ && git commit -m "feat: add role management API with permission assignment"
```

### Task 3.4: Organization pages (department tree + user list)

**Files:**
- Create: `src/app/org/layout.tsx`
- Create: `src/app/org/page.tsx`
- Create: `src/components/org/DeptTree.tsx`
- Create: `src/components/org/UserTable.tsx`
- Create: `src/app/org/departments/[id]/page.tsx`
- Create: `src/app/org/users/[id]/page.tsx`

- [ ] **Step 1: Write org layout with desktop shell**

```tsx
// src/app/org/layout.tsx
import Sidebar from '@/components/layout/Sidebar'
import MobileTabBar from '@/components/layout/MobileTabBar'

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <Sidebar />
      <div className="md:ml-[var(--sidebar-width)] pb-16 md:pb-0">{children}</div>
      <MobileTabBar />
    </div>
  )
}
```

- [ ] **Step 2: Write DeptTree component**

```tsx
'use client'
// src/components/org/DeptTree.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface DeptNode {
  id: string
  name: string
  userCount: number
  childCount: number
  children?: DeptNode[]
}

async function fetchDeptTree(): Promise<DeptNode[]> {
  const res = await fetch('/api/v1/departments')
  const json = await res.json()
  const list = json.data
  const map = new Map<string, DeptNode>()
  list.forEach((d: any) => map.set(d.id, { id: d.id, name: d.name, userCount: d.userCount, childCount: d.childCount, children: [] }))
  const roots: DeptNode[] = []
  list.forEach((d: any) => {
    const node = map.get(d.id)!
    if (d.parentId) map.get(d.parentId)?.children?.push(node)
    else roots.push(node)
  })
  return roots
}

export default function DeptTree() {
  const [tree, setTree] = useState<DeptNode[]>([])
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => { fetchDeptTree().then(setTree) }, [])

  function toggle(id: string) {
    setExpanded(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }

  function renderNode(node: DeptNode, depth: number) {
    const isOpen = expanded.has(node.id)
    const hasKids = (node.children?.length || 0) > 0
    return (
      <div key={node.id}>
        <div className="flex items-center gap-2 py-1 px-2 hover:bg-gray-50 rounded cursor-pointer" style={{ paddingLeft: `${12 + depth * 16}px` }}>
          {hasKids && (
            <button onClick={() => toggle(node.id)} className="text-gray-400 text-xs w-4">{isOpen ? '▼' : '▶'}</button>
          )}
          {!hasKids && <span className="w-4" />}
          <Link href={`/org/departments/${node.id}`} className="flex-1 text-sm text-gray-700 hover:text-blue-600">
            {node.name}
          </Link>
          <span className="text-xs text-gray-400">{node.userCount}人</span>
        </div>
        {isOpen && node.children?.map(child => renderNode(child, depth + 1))}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-800">部门结构</h2>
        <Link href="/org/departments/new" className="text-sm text-blue-600 hover:text-blue-800">+ 新建</Link>
      </div>
      {tree.map(node => renderNode(node, 0))}
    </div>
  )
}
```

- [ ] **Step 3: Write UserTable component**

```tsx
'use client'
// src/components/org/UserTable.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface User {
  id: string; name: string; email: string; department?: { id: string; name: string }
  position?: string; status: string; avatar?: string
  userRoles: { role: { id: string; name: string; code: string } }[]
}

export default function UserTable() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/v1/users?page=${page}&pageSize=20`)
      .then(r => r.json())
      .then(json => { setUsers(json.data.list); setTotal(json.data.total); setLoading(false) })
  }, [page])

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-semibold text-gray-800">人员列表</h2>
        <Link href="/org/users/invite" className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">+ 新增人员</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">姓名</th>
              <th className="text-left px-4 py-3 font-medium">邮箱</th>
              <th className="text-left px-4 py-3 font-medium">部门</th>
              <th className="text-left px-4 py-3 font-medium">职位</th>
              <th className="text-left px-4 py-3 font-medium">角色</th>
              <th className="text-left px-4 py-3 font-medium">状态</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-t border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/org/users/${u.id}`} className="text-blue-600 hover:underline font-medium">{u.name}</Link>
                </td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3 text-gray-600">{u.department?.name || '-'}</td>
                <td className="px-4 py-3 text-gray-600">{u.position || '-'}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    {u.userRoles.map(r => (
                      <span key={r.role.id} className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">{r.role.name}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-1.5 py-0.5 rounded text-xs ${u.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {u.status === 'active' ? '活跃' : '停用'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
        <span>共 {total} 人</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border rounded disabled:opacity-30">上一页</button>
          <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border rounded disabled:opacity-30">下一页</button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Write org page**

```tsx
// src/app/org/page.tsx
import DeptTree from '@/components/org/DeptTree'
import UserTable from '@/components/org/UserTable'

export default function OrgPage() {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">组织架构</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1"><DeptTree /></div>
        <div className="lg:col-span-2"><UserTable /></div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/org/ src/components/org/ && git commit -m "feat: add organization pages (dept tree + user list)"
```

---

## Phase 4: Project Management

### Task 4.1: Project CRUD API

**Files:**
- Create: `src/app/api/v1/projects/route.ts`
- Create: `src/app/api/v1/projects/[id]/route.ts`
- Create: `src/app/api/v1/projects/[id]/restore/route.ts`

- [ ] **Step 1: Write projects list + create endpoint**

```typescript
// src/app/api/v1/projects/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized, badRequest } from '@/lib/api-response'
import { buildOrgScopeFilter } from '@/lib/org-scope'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const status = searchParams.get('status')
  const productLineId = searchParams.get('productLineId')
  const search = searchParams.get('search')

  const where: any = {}
  if (status) where.status = status
  else where.status = { not: 'archived' } // default: hide archived
  if (productLineId) where.productLineId = productLineId
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ]
  }

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      include: {
        leader: { select: { id: true, name: true, avatar: true } },
        productLine: { select: { id: true, name: true } },
        _count: { select: { members: true, tasks: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.project.count({ where }),
  ])

  return paginated(projects, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const body = await req.json()
  const { name, description, productLineId, startDate, endDate, memberIds } = body

  if (!name) return badRequest('Project name is required')

  const project = await prisma.project.create({
    data: {
      name,
      description,
      leaderId: user.id,
      productLineId,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      members: {
        create: [
          { userId: user.id, role: 'owner' },
          ...(memberIds || []).map((uid: string) => ({ userId: uid, role: 'member' as const })),
        ],
      },
    },
    include: {
      leader: { select: { id: true, name: true } },
      members: { include: { user: { select: { id: true, name: true } } } },
    },
  })

  return success(project, 'Project created')
}
```

- [ ] **Step 2: Write project detail + update endpoint**

```typescript
// src/app/api/v1/projects/[id]/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      leader: { select: { id: true, name: true, avatar: true } },
      productLine: { select: { id: true, name: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, avatar: true, department: { select: { id: true, name: true } } } } },
      },
      reviewerConfigs: {
        include: {
          member: { select: { id: true, name: true } },
          reviewer: { select: { id: true, name: true } },
        },
      },
      _count: { select: { tasks: true, files: true } },
    },
  })

  if (!project) return notFound('Project not found')

  return success(project)
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const project = await prisma.project.findUnique({ where: { id: params.id } })
  if (!project) return notFound('Project not found')

  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: { in: ['owner', 'manager'] } },
  })
  if (!isOwner && !user.roles.includes('system_admin')) return forbidden('Only project owner/manager can edit')

  const body = await req.json()
  const updateData: any = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.description !== undefined) updateData.description = body.description
  if (body.productLineId !== undefined) updateData.productLineId = body.productLineId
  if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null
  if (body.endDate !== undefined) updateData.endDate = body.endDate ? new Date(body.endDate) : null

  const updated = await prisma.project.update({ where: { id: params.id }, data: updateData })
  return success(updated, 'Project updated')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('system_admin')) return forbidden('Only project owner can delete')

  await prisma.project.update({ where: { id: params.id }, data: { status: 'archived' } })
  return success(null, 'Project archived')
}
```

- [ ] **Step 3: Write restore endpoint**

```typescript
// src/app/api/v1/projects/[id]/restore/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, badRequest } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const project = await prisma.project.findUnique({ where: { id: params.id } })
  if (!project) return notFound('Project not found')
  if (project.status !== 'archived') return badRequest('Project is not archived')

  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('system_admin')) return forbidden('Only project owner can restore')

  await prisma.project.update({ where: { id: params.id }, data: { status: 'active' } })
  return success(null, 'Project restored')
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/v1/projects/ && git commit -m "feat: add project CRUD API with archive/restore"
```

### Task 4.2: Project members and reviewer config API

**Files:**
- Create: `src/app/api/v1/projects/[id]/members/route.ts`
- Create: `src/app/api/v1/projects/[id]/reviewers/route.ts`

- [ ] **Step 1: Write members management endpoint**

```typescript
// src/app/api/v1/projects/[id]/members/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const members = await prisma.projectMember.findMany({
    where: { projectId: params.id },
    include: { user: { select: { id: true, name: true, email: true, avatar: true, department: { select: { id: true, name: true } } } } },
    orderBy: { joinedAt: 'asc' },
  })

  return success(members)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const isManager = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: { in: ['owner', 'manager'] } },
  })
  if (!isManager) return forbidden('Only owner/manager can manage members')

  const { userId, role = 'member' } = await req.json()
  if (!userId) return badRequest('userId is required')

  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: params.id, userId } },
  })
  if (existing) return badRequest('User is already a member')

  const member = await prisma.projectMember.create({
    data: { projectId: params.id, userId, role },
    include: { user: { select: { id: true, name: true } } },
  })

  return success(member, 'Member added')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { userId } = await req.json()
  const isManager = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: { in: ['owner', 'manager'] } },
  })
  if (!isManager) return forbidden('Only owner/manager can remove members')

  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId: params.id, userId } },
  })

  return success(null, 'Member removed')
}
```

- [ ] **Step 2: Write reviewer config endpoint**

```typescript
// src/app/api/v1/projects/[id]/reviewers/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const configs = await prisma.projectReviewerConfig.findMany({
    where: { projectId: params.id },
    include: {
      member: { select: { id: true, name: true } },
      reviewer: { select: { id: true, name: true } },
    },
  })

  return success(configs)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('system_admin')) return forbidden('Only project owner can configure reviewers')

  const { memberId, reviewerId } = await req.json()
  if (!memberId || !reviewerId) return badRequest('memberId and reviewerId are required')

  const config = await prisma.projectReviewerConfig.upsert({
    where: { projectId_memberId: { projectId: params.id, memberId } },
    update: { reviewerId },
    create: { projectId: params.id, memberId, reviewerId },
  })

  return success(config, 'Reviewer config saved')
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/projects/ && git commit -m "feat: add project members and reviewer config API"
```

### Task 4.3: ProductLine CRUD API

**Files:**
- Create: `src/app/api/v1/settings/product-lines/route.ts`
- Create: `src/app/api/v1/settings/product-lines/[id]/route.ts`

- [ ] **Step 1: Write product lines CRUD**

```typescript
// src/app/api/v1/settings/product-lines/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest, notFound } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const lines = await prisma.productLine.findMany({
    orderBy: { sort: 'asc' },
    include: { _count: { select: { projects: true } } },
  })

  return success(lines)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only admin can manage product lines')

  const { name, description, sort = 0 } = await req.json()
  if (!name) return badRequest('Product line name is required')

  const line = await prisma.productLine.create({ data: { name, description, sort } })
  return success(line, 'Product line created')
}

// [id] route — PATCH/DELETE
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()

  const body = await req.json()
  const line = await prisma.productLine.update({
    where: { id: params.id },
    data: { ...body },
  })
  return success(line, 'Product line updated')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()

  const projectCount = await prisma.project.count({ where: { productLineId: params.id } })
  if (projectCount > 0) return badRequest('Cannot delete product line with associated projects')

  await prisma.productLine.delete({ where: { id: params.id } })
  return success(null, 'Product line deleted')
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/settings/product-lines/ && git commit -m "feat: add product line CRUD API"
```

### Task 4.4: Project pages

**Files:**
- Create: `src/app/projects/page.tsx`
- Create: `src/app/projects/new/page.tsx`
- Create: `src/app/projects/[id]/page.tsx`
- Create: `src/components/project/ProjectCard.tsx`
- Create: `src/components/project/ProjectForm.tsx`

- [ ] **Step 1: Write ProjectCard component**

```tsx
'use client'
// src/components/project/ProjectCard.tsx
import Link from 'next/link'

interface ProjectCardProps {
  id: string
  name: string
  description?: string
  status: string
  leader: { id: string; name: string; avatar?: string }
  productLine?: { id: string; name: string } | null
  _count: { members: number; tasks: number }
}

const STATUS_LABELS: Record<string, string> = { active: '进行中', archived: '已归档', completed: '已完成' }
const STATUS_COLORS: Record<string, string> = { active: 'bg-green-50 text-green-700', archived: 'bg-gray-100 text-gray-500', completed: 'bg-blue-50 text-blue-700' }

export default function ProjectCard({ id, name, description, status, leader, productLine, _count }: ProjectCardProps) {
  return (
    <Link href={`/projects/${id}`} className="block bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-gray-900">{name}</h3>
        <span className={`px-2 py-0.5 rounded text-xs ${STATUS_COLORS[status]}`}>{STATUS_LABELS[status]}</span>
      </div>
      {description && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{description}</p>}
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span>👤 {leader.name}</span>
        {productLine && <span>📦 {productLine.name}</span>}
        <span>👥 {_count.members}人</span>
        <span>✅ {_count.tasks}任务</span>
      </div>
    </Link>
  )
}
```

- [ ] **Step 2: Write project list page**

```tsx
'use client'
// src/app/projects/page.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'
import ProjectCard from '@/components/project/ProjectCard'

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [status, setStatus] = useState('')

  useEffect(() => {
    fetch(`/api/v1/projects?${status ? `status=${status}` : ''}`)
      .then(r => r.json())
      .then(json => setProjects(json.data.list || []))
  }, [status])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">项目</h1>
        <Link href="/projects/new" className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">+ 新建项目</Link>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'active', 'completed', 'archived'].map(s => (
          <button key={s} onClick={() => setStatus(s)}
            className={`px-3 py-1.5 text-sm rounded-md ${status === s ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}>
            {s === '' ? '全部' : s === 'active' ? '进行中' : s === 'completed' ? '已完成' : '已归档'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p: any) => <ProjectCard key={p.id} {...p} />)}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write project detail page**

```tsx
// src/app/projects/[id]/page.tsx
import Link from 'next/link'

async function getProject(id: string) {
  const res = await fetch(`http://localhost:3000/api/v1/projects/${id}`, { cache: 'no-store' })
  return (await res.json()).data
}

export default async function ProjectDetail({ params }: { params: { id: string } }) {
  const project = await getProject(params.id)

  return (
    <div className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/projects" className="text-gray-400 hover:text-gray-600">← 返回</Link>
        <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
        <span className={`px-2 py-0.5 rounded text-xs ${project.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
          {project.status === 'active' ? '进行中' : project.status}
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white rounded-lg border border-gray-200 p-5">
            <h2 className="font-semibold mb-3">项目描述</h2>
            <p className="text-sm text-gray-600">{project.description || '暂无描述'}</p>
          </section>
        </div>
        <div className="space-y-4">
          <section className="bg-white rounded-lg border border-gray-200 p-5">
            <h2 className="font-semibold mb-3">项目信息</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">负责人</dt><dd>{project.leader?.name}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">产品线</dt><dd>{project.productLine?.name || '-'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">成员</dt><dd>{project._count.members}人</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">任务</dt><dd>{project._count.tasks}</dd></div>
            </dl>
          </section>
          <div className="flex gap-2">
            <Link href={`/projects/${params.id}/board`} className="flex-1 text-center px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">看板</Link>
            <Link href={`/projects/${params.id}/settings`} className="flex-1 text-center px-4 py-2 border border-gray-300 text-sm rounded-md hover:bg-gray-50">设置</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/projects/ src/components/project/ && git commit -m "feat: add project pages (list, detail, card)"
```

---

## Phase 5: Task Management

### Task 5.1: Task state machine library

**Files:**
- Create: `src/lib/task-machine.ts`

- [ ] **Step 1: Write task state machine with transition validation**

```typescript
// src/lib/task-machine.ts
import { TaskStatus } from '@prisma/client'

const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  unplanned: ['pending', 'cancelled'],
  pending: ['in_progress', 'cancelled'],
  in_progress: ['in_review', 'cancelled'],
  in_review: ['completed', 'rejected'],
  rejected: ['in_progress'],
  completed: [],
  cancelled: [],
}

const TRANSITION_ACTIONS: Record<string, string> = {
  'unplanned->pending': 'assign',
  'pending->in_progress': 'start',
  'in_progress->in_review': 'submit',
  'in_review->completed': 'approve',
  'in_review->rejected': 'reject',
  'rejected->in_progress': 'restart',
  'unplanned->cancelled': 'cancel',
  'pending->cancelled': 'cancel',
  'in_progress->cancelled': 'cancel',
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function getTransitionAction(from: TaskStatus, to: TaskStatus): string | null {
  return TRANSITION_ACTIONS[`${from}->${to}`] || null
}

export interface TransitionPayload {
  userId: string
  taskId: string
  from: TaskStatus
  to: TaskStatus
  extra?: {
    actualHours?: number
    cancelReason?: string
    reviewComment?: string
    newAssigneeId?: string
    sortOrder?: number
  }
}

export function validateTransition(payload: TransitionPayload): { valid: boolean; error?: string } {
  if (!canTransition(payload.from, payload.to)) {
    return { valid: false, error: `Cannot transition from ${payload.from} to ${payload.to}` }
  }

  // submit: must provide actual hours
  if (payload.from === 'in_progress' && payload.to === 'in_review') {
    if (payload.extra?.actualHours === undefined) {
      return { valid: false, error: 'Actual hours required when submitting for review' }
    }
  }

  // reject: must provide comment
  if (payload.from === 'in_review' && payload.to === 'rejected') {
    if (!payload.extra?.reviewComment) {
      return { valid: false, error: 'Review comment required when rejecting' }
    }
  }

  // cancel: reason required
  if (payload.to === 'cancelled') {
    if (!payload.extra?.cancelReason) {
      return { valid: false, error: 'Cancel reason required' }
    }
  }

  return { valid: true }
}

export function isTerminalState(status: TaskStatus): boolean {
  return ['completed', 'cancelled'].includes(status)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/task-machine.ts && git commit -m "feat: add task state machine with transition validation"
```

### Task 5.2: Task CRUD API

**Files:**
- Create: `src/app/api/v1/tasks/route.ts`
- Create: `src/app/api/v1/tasks/[id]/route.ts`

- [ ] **Step 1: Write tasks list + create endpoint**

```typescript
// src/app/api/v1/tasks/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized, badRequest } from '@/lib/api-response'
import { buildTaskScopeFilter } from '@/lib/org-scope'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const projectId = searchParams.get('projectId')
  const status = searchParams.get('status')
  const assigneeId = searchParams.get('assigneeId')
  const priority = searchParams.get('priority')
  const search = searchParams.get('search')
  const fields = searchParams.get('fields')

  const where: any = {}
  if (projectId) where.projectId = projectId
  if (status) where.status = status
  if (assigneeId) where.assigneeId = assigneeId
  if (priority) where.priority = priority
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ]
  }

  // Apply org-scope data filter
  const scopeFilter = await buildTaskScopeFilter(user.id, user.departmentId, user.roles)
  if (Object.keys(scopeFilter).length > 0) {
    where.AND = [scopeFilter]
  }

  const select = fields === 'id,title,status,assigneeId,sortOrder'
    ? { id: true, title: true, status: true, assigneeId: true, sortOrder: true }
    : {
        id: true, title: true, status: true, priority: true,
        assignee: { select: { id: true, name: true, avatar: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        sortOrder: true, dueDate: true, estimatedHours: true,
        _count: { select: { childTasks: true, collaborators: true, files: true } },
        createdAt: true,
      }

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      select: select as any,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.task.count({ where }),
  ])

  return paginated(tasks, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const body = await req.json()
  const { projectId, title, description, priority, assigneeId, dueDate, estimatedHours, parentTaskId } = body

  if (!projectId || !title) return badRequest('projectId and title are required')

  // Verify user can create tasks in this project
  const member = await prisma.projectMember.findFirst({
    where: { projectId, userId: user.id },
  })
  if (!member && !user.roles.includes('system_admin')) {
    return badRequest('You are not a member of this project')
  }

  // Get max sortOrder for the column (unplanned tasks)
  const lastTask = await prisma.task.findFirst({
    where: { projectId, status: 'unplanned' },
    orderBy: { sortOrder: 'desc' },
    select: { sortOrder: true },
  })
  const sortOrder = (lastTask?.sortOrder || 0) + 1000

  // If assigning directly, set status to pending
  const initialStatus = assigneeId ? 'pending' : 'unplanned'

  const task = await prisma.task.create({
    data: {
      projectId,
      title,
      description,
      priority,
      assigneeId,
      creatorId: user.id,
      dueDate: dueDate ? new Date(dueDate) : null,
      estimatedHours,
      parentTaskId,
      sortOrder,
      status: initialStatus,
    },
    include: {
      assignee: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  })

  return success(task, 'Task created')
}
```

- [ ] **Step 2: Write task detail endpoint (GET/PATCH)**

```typescript
// src/app/api/v1/tasks/[id]/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, badRequest } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    include: {
      project: { select: { id: true, name: true } },
      creator: { select: { id: true, name: true, avatar: true } },
      assignee: { select: { id: true, name: true, avatar: true, department: { select: { id: true, name: true } } } },
      reviewer: { select: { id: true, name: true, avatar: true } },
      parentTask: { select: { id: true, title: true } },
      childTasks: {
        select: { id: true, title: true, status: true, assignee: { select: { id: true, name: true } } },
        orderBy: { sortOrder: 'asc' },
      },
      collaborators: { include: { user: { select: { id: true, name: true, avatar: true } } } },
      reviews: {
        include: { reviewer: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      files: {
        select: { id: true, filename: true, originalName: true, size: true, mimeType: true, uploaderId: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!task) return notFound('Task not found')

  return success(task)
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const body = await req.json()
  const updateData: any = {}
  if (body.title !== undefined) updateData.title = body.title
  if (body.description !== undefined) updateData.description = body.description
  if (body.priority !== undefined) updateData.priority = body.priority
  if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null
  if (body.estimatedHours !== undefined) updateData.estimatedHours = body.estimatedHours

  const task = await prisma.task.update({
    where: { id: params.id },
    data: updateData,
  })

  return success(task, 'Task updated')
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/tasks/route.ts src/app/api/v1/tasks/\[id\]/route.ts && git commit -m "feat: add task CRUD API"
```

### Task 5.3: Task state transition API endpoints

**Files:**
- Create: `src/app/api/v1/tasks/[id]/assign/route.ts`
- Create: `src/app/api/v1/tasks/[id]/claim/route.ts`
- Create: `src/app/api/v1/tasks/[id]/start/route.ts`
- Create: `src/app/api/v1/tasks/[id]/submit/route.ts`
- Create: `src/app/api/v1/tasks/[id]/approve/route.ts`
- Create: `src/app/api/v1/tasks/[id]/reject/route.ts`
- Create: `src/app/api/v1/tasks/[id]/restart/route.ts`
- Create: `src/app/api/v1/tasks/[id]/cancel/route.ts`
- Create: `src/app/api/v1/tasks/[id]/reassign/route.ts`

- [ ] **Step 1: Write transition helper and generic transition endpoint pattern**

```typescript
// src/app/api/v1/tasks/[id]/assign/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, conflict } from '@/lib/api-response'
import { canAssignTo, resolveReviewer } from '@/lib/org-scope'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { assigneeId } = await req.json()
  if (!assigneeId) return badRequest('assigneeId is required')

  // Check assign permission
  if (!user.roles.includes('system_admin') && !user.roles.includes('dept_leader') && !user.roles.includes('team_leader')) {
    const canAssign = await canAssignTo(user.id, assigneeId)
    if (!canAssign) return forbidden('Cannot assign to this user — you are not their superior')
  }

  // Optimistic lock: transition only from unplanned
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.status !== 'unplanned') return conflict('Task is not in unplanned status')

  // Resolve reviewer
  const reviewerId = await resolveReviewer(task.projectId, assigneeId)

  const updated = await prisma.task.update({
    where: { id: params.id, status: 'unplanned' },
    data: { assigneeId, reviewerId, status: 'pending' },
  })

  return success(updated, 'Task assigned')
}
```

```typescript
// src/app/api/v1/tasks/[id]/claim/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict } from '@/lib/api-response'
import { resolveReviewer } from '@/lib/org-scope'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.status !== 'unplanned') return conflict('Task is not claimable')

  // Verify user is a member of the project
  const member = await prisma.projectMember.findFirst({
    where: { projectId: task.projectId, userId: user.id },
  })
  if (!member) return forbidden('You are not a member of this project')

  const reviewerId = await resolveReviewer(task.projectId, user.id)

  const updated = await prisma.task.update({
    where: { id: params.id, status: 'unplanned' },
    data: { assigneeId: user.id, reviewerId, status: 'pending' },
  })

  return success(updated, 'Task claimed')
}
```

```typescript
// src/app/api/v1/tasks/[id]/start/route.ts (pending → in_progress)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.assigneeId !== user.id) return forbidden('Only the assignee can start this task')
  if (task.status !== 'pending') return conflict('Task is not in pending status')

  const updated = await prisma.task.update({
    where: { id: params.id, status: 'pending' },
    data: { status: 'in_progress' },
  })

  return success(updated, 'Task started')
}
```

```typescript
// src/app/api/v1/tasks/[id]/submit/route.ts (in_progress → in_review)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { actualHours } = await req.json()
  if (actualHours === undefined) return badRequest('actualHours is required when submitting for review')

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.assigneeId !== user.id) return forbidden('Only the assignee can submit this task')
  if (task.status !== 'in_progress') return conflict('Task is not in progress')

  const updated = await prisma.task.update({
    where: { id: params.id, status: 'in_progress' },
    data: { status: 'in_review', actualHours },
  })

  return success(updated, 'Task submitted for review')
}
```

```typescript
// src/app/api/v1/tasks/[id]/approve/route.ts (in_review → completed)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.reviewerId !== user.id && !user.roles.includes('system_admin')) {
    return forbidden('Only the assigned reviewer can approve')
  }
  if (task.status !== 'in_review') return conflict('Task is not in review')

  const [updated] = await prisma.$transaction([
    prisma.task.update({
      where: { id: params.id, status: 'in_review' },
      data: { status: 'completed', completedAt: new Date() },
    }),
    prisma.taskReview.create({
      data: {
        taskId: params.id,
        reviewerId: user.id,
        action: 'approve',
        comment: null,
      },
    }),
  ])

  return success(updated, 'Task approved')
}
```

```typescript
// src/app/api/v1/tasks/[id]/reject/route.ts (in_review → rejected)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { comment } = await req.json()
  if (!comment) return badRequest('Review comment is required when rejecting')

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.reviewerId !== user.id && !user.roles.includes('system_admin')) {
    return forbidden('Only the assigned reviewer can reject')
  }
  if (task.status !== 'in_review') return conflict('Task is not in review')

  const [updated] = await prisma.$transaction([
    prisma.task.update({
      where: { id: params.id, status: 'in_review' },
      data: { status: 'rejected' },
    }),
    prisma.taskReview.create({
      data: {
        taskId: params.id,
        reviewerId: user.id,
        action: 'reject',
        comment,
      },
    }),
  ])

  return success(updated, 'Task rejected')
}
```

```typescript
// src/app/api/v1/tasks/[id]/restart/route.ts (rejected → in_progress)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.assigneeId !== user.id) return forbidden('Only the assignee can restart this task')
  if (task.status !== 'rejected') return conflict('Task is not rejected')

  const updated = await prisma.task.update({
    where: { id: params.id, status: 'rejected' },
    data: { status: 'in_progress' },
  })

  return success(updated, 'Task restarted')
}
```

```typescript
// src/app/api/v1/tasks/[id]/cancel/route.ts (unplanned|pending|in_progress → cancelled)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'

const CANCELLABLE: string[] = ['unplanned', 'pending', 'in_progress']

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { reason } = await req.json()
  if (!reason) return badRequest('Cancel reason is required')

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (!CANCELLABLE.includes(task.status)) return conflict(`Cannot cancel task in ${task.status} status`)

  const canCancel = task.assigneeId === user.id || task.creatorId === user.id ||
    user.roles.includes('system_admin') || user.roles.includes('dept_leader')
  if (!canCancel) return forbidden('Only assignee, creator, or superior can cancel this task')

  const updated = await prisma.task.update({
    where: { id: params.id },
    data: { status: 'cancelled', cancelledAt: new Date(), cancelReason: reason },
  })

  return success(updated, 'Task cancelled')
}
```

```typescript
// src/app/api/v1/tasks/[id]/reassign/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, forbidden, badRequest } from '@/lib/api-response'
import { canAssignTo, resolveReviewer } from '@/lib/org-scope'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { newAssigneeId } = await req.json()
  if (!newAssigneeId) return badRequest('newAssigneeId is required')

  const canAssign = await canAssignTo(user.id, newAssigneeId)
  if (!canAssign && !user.roles.includes('system_admin')) return forbidden('Cannot assign to this user')

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')

  // Re-resolve reviewer for new assignee
  const reviewerId = await resolveReviewer(task.projectId, newAssigneeId)

  const updated = await prisma.task.update({
    where: { id: params.id },
    data: { assigneeId: newAssigneeId, reviewerId },
  })

  return success(updated, 'Task reassigned')
}
```

```typescript
// src/app/api/v1/tasks/[id]/move/route.ts — Kanban drag-sort
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, badRequest } from '@/lib/api-response'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { status, previousSortOrder, nextSortOrder } = await req.json()

  // Insert-at-midpoint strategy
  let sortOrder: number
  if (previousSortOrder === undefined && nextSortOrder === undefined) {
    sortOrder = 1000 // first in column
  } else if (previousSortOrder === undefined) {
    sortOrder = Number(nextSortOrder) / 2
  } else if (nextSortOrder === undefined) {
    sortOrder = Number(previousSortOrder) + 1000
  } else {
    sortOrder = (Number(previousSortOrder) + Number(nextSortOrder)) / 2
  }

  const updated = await prisma.task.update({
    where: { id: params.id },
    data: {
      ...(status && { status }),
      sortOrder,
    },
  })

  return success(updated, 'Task moved')
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/tasks/\[id\]/ && git commit -m "feat: add 10 task state transition API endpoints"
```

### Task 5.4: Task collaborators and subtasks API

**Files:**
- Create: `src/app/api/v1/tasks/[id]/collaborators/route.ts`
- Create: `src/app/api/v1/tasks/[id]/subtasks/route.ts`

- [ ] **Step 1: Write collaborators endpoint**

```typescript
// src/app/api/v1/tasks/[id]/collaborators/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const collaborators = await prisma.taskCollaborator.findMany({
    where: { taskId: params.id },
    include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
  })

  return success(collaborators)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { userId } = await req.json()
  if (!userId) return badRequest('userId is required')

  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')

  const existing = await prisma.taskCollaborator.findUnique({
    where: { taskId_userId: { taskId: params.id, userId } },
  })
  if (existing) return badRequest('User is already a collaborator')

  const collaborator = await prisma.taskCollaborator.create({
    data: { taskId: params.id, userId },
    include: { user: { select: { id: true, name: true } } },
  })

  return success(collaborator, 'Collaborator added')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { userId } = await req.json()
  await prisma.taskCollaborator.delete({
    where: { taskId_userId: { taskId: params.id, userId } },
  })

  return success(null, 'Collaborator removed')
}
```

- [ ] **Step 2: Write subtasks endpoint**

```typescript
// src/app/api/v1/tasks/[id]/subtasks/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const subtasks = await prisma.task.findMany({
    where: { parentTaskId: params.id },
    select: {
      id: true, title: true, status: true, priority: true,
      assignee: { select: { id: true, name: true } },
      sortOrder: true, dueDate: true,
    },
    orderBy: { sortOrder: 'asc' },
  })

  return success(subtasks)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const parentTask = await prisma.task.findUnique({ where: { id: params.id } })
  if (!parentTask) return notFound('Parent task not found')

  const body = await req.json()
  const { title, description, priority, assigneeId, dueDate } = body
  if (!title) return badRequest('Subtask title is required')

  const lastSub = await prisma.task.findFirst({
    where: { parentTaskId: params.id },
    orderBy: { sortOrder: 'desc' },
    select: { sortOrder: true },
  })

  const task = await prisma.task.create({
    data: {
      projectId: parentTask.projectId,
      parentTaskId: params.id,
      title,
      description,
      priority,
      assigneeId,
      creatorId: user.id,
      dueDate: dueDate ? new Date(dueDate) : null,
      sortOrder: (lastSub?.sortOrder || 0) + 1000,
      status: 'unplanned',
    },
  })

  return success(task, 'Subtask created')
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/tasks/\[id\]/collaborators/ src/app/api/v1/tasks/\[id\]/subtasks/ && git commit -m "feat: add task collaborators and subtasks API"
```

### Task 5.5: Task pages (list, detail, Kanban board)

**Files:**
- Create: `src/app/tasks/page.tsx`
- Create: `src/app/tasks/[id]/page.tsx`
- Create: `src/components/task/TaskCard.tsx`
- Create: `src/components/task/TaskForm.tsx`
- Create: `src/components/task/KanbanBoard.tsx`
- Create: `src/components/task/StateBadge.tsx`

- [ ] **Step 1: Write StateBadge component**

```tsx
'use client'
// src/components/task/StateBadge.tsx

const STATE_MAP: Record<string, { label: string; color: string }> = {
  unplanned: { label: '未排期', color: 'bg-gray-100 text-gray-600' },
  pending: { label: '待处理', color: 'bg-yellow-50 text-yellow-700' },
  in_progress: { label: '进行中', color: 'bg-blue-50 text-blue-700' },
  in_review: { label: '待审核', color: 'bg-purple-50 text-purple-700' },
  completed: { label: '已完成', color: 'bg-green-50 text-green-700' },
  rejected: { label: '已驳回', color: 'bg-red-50 text-red-700' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-500 line-through' },
}

const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  urgent: { label: '紧急', color: 'text-red-600' },
  high: { label: '高', color: 'text-orange-600' },
  medium: { label: '中', color: 'text-yellow-600' },
  low: { label: '低', color: 'text-gray-400' },
}

export function StateBadge({ status }: { status: string }) {
  const s = STATE_MAP[status] || { label: status, color: 'bg-gray-100' }
  return <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${s.color}`}>{s.label}</span>
}

export function PriorityBadge({ priority }: { priority?: string | null }) {
  if (!priority) return null
  const p = PRIORITY_MAP[priority] || { label: priority, color: 'text-gray-400' }
  return <span className={`text-xs ${p.color}`}>● {p.label}</span>
}
```

- [ ] **Step 2: Write KanbanBoard component**

```tsx
'use client'
// src/components/task/KanbanBoard.tsx
import { useState, useEffect, useCallback } from 'react'
import { StateBadge, PriorityBadge } from './StateBadge'
import Link from 'next/link'

const COLUMNS = [
  { status: 'unplanned', label: '未排期', color: 'bg-gray-50' },
  { status: 'pending', label: '待处理', color: 'bg-yellow-50' },
  { status: 'in_progress', label: '进行中', color: 'bg-blue-50' },
  { status: 'in_review', label: '待审核', color: 'bg-purple-50' },
  { status: 'completed', label: '已完成', color: 'bg-green-50' },
  { status: 'rejected', label: '已驳回', color: 'bg-red-50' },
  { status: 'cancelled', label: '已取消', color: 'bg-gray-50' },
]

export default function KanbanBoard({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<Record<string, any[]>>({})
  const [draggedTask, setDraggedTask] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=100`)
      .then(r => r.json())
      .then(json => {
        const grouped: Record<string, any[]> = {}
        COLUMNS.forEach(c => { grouped[c.status] = [] })
        ;(json.data?.list || []).forEach((t: any) => {
          grouped[t.status]?.push(t)
        })
        setTasks(grouped)
      })
  }, [projectId])

  function handleDragStart(task: any) {
    setDraggedTask(task)
  }

  async function handleDrop(targetStatus: string) {
    if (!draggedTask || draggedTask.status === targetStatus) return

    const tasksInCol = tasks[targetStatus] || []
    const prevOrder = tasksInCol.length > 0 ? tasksInCol[tasksInCol.length - 1].sortOrder : undefined

    await fetch(`/api/v1/tasks/${draggedTask.id}/move`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: targetStatus, previousSortOrder: prevOrder }),
    })

    // Refresh
    const res = await fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=100`)
    const json = await res.json()
    const grouped: Record<string, any[]> = {}
    COLUMNS.forEach(c => { grouped[c.status] = [] })
    ;(json.data?.list || []).forEach((t: any) => { grouped[t.status]?.push(t) })
    setTasks(grouped)
    setDraggedTask(null)
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[60vh]">
      {COLUMNS.map(col => (
        <div
          key={col.status}
          className={`flex-shrink-0 w-72 rounded-lg ${col.color} border border-gray-200 p-3`}
          onDragOver={e => e.preventDefault()}
          onDrop={() => handleDrop(col.status)}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-sm text-gray-700">{col.label}</h3>
            <span className="text-xs text-gray-400">{(tasks[col.status] || []).length}</span>
          </div>
          <div className="space-y-2">
            {(tasks[col.status] || []).map(task => (
              <div
                key={task.id}
                draggable
                onDragStart={() => handleDragStart(task)}
                className="bg-white rounded-md border border-gray-200 p-3 cursor-grab hover:shadow-sm transition-shadow"
              >
                <Link href={`/tasks/${task.id}`} className="text-sm font-medium text-gray-800 hover:text-blue-600 line-clamp-2">
                  {task.title}
                </Link>
                <div className="flex items-center gap-2 mt-2 text-xs">
                  {task.priority && <PriorityBadge priority={task.priority} />}
                  {task.assignee && (
                    <span className="text-gray-400">{task.assignee.name}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Write tasks list page**

```tsx
'use client'
// src/app/tasks/page.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { StateBadge, PriorityBadge } from '@/components/task/StateBadge'

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [filters, setFilters] = useState({ status: '', priority: '' })

  useEffect(() => {
    const params = new URLSearchParams()
    if (filters.status) params.set('status', filters.status)
    if (filters.priority) params.set('priority', filters.priority)
    params.set('pageSize', '50')
    fetch(`/api/v1/tasks?${params}`)
      .then(r => r.json())
      .then(json => setTasks(json.data?.list || []))
  }, [filters])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">任务</h1>
      <div className="flex gap-2 mb-4">
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="px-3 py-1.5 border border-gray-300 rounded-md text-sm">
          <option value="">全部状态</option>
          <option value="unplanned">未排期</option>
          <option value="pending">待处理</option>
          <option value="in_progress">进行中</option>
          <option value="in_review">待审核</option>
          <option value="completed">已完成</option>
          <option value="rejected">已驳回</option>
          <option value="cancelled">已取消</option>
        </select>
        <select value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}
          className="px-3 py-1.5 border border-gray-300 rounded-md text-sm">
          <option value="">全部优先级</option>
          <option value="urgent">紧急</option>
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>
      </div>
      <div className="bg-white rounded-lg border border-gray-200">
        {tasks.map((task: any) => (
          <div key={task.id} className="flex items-center gap-4 px-4 py-3 border-b border-gray-50 hover:bg-gray-50">
            <StateBadge status={task.status} />
            <Link href={`/tasks/${task.id}`} className="flex-1 text-sm font-medium text-gray-800 hover:text-blue-600">
              {task.title}
            </Link>
            <PriorityBadge priority={task.priority} />
            <span className="text-xs text-gray-400">{task.assignee?.name || '未分配'}</span>
            <span className="text-xs text-gray-400">{task.project?.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Write task detail page**

```tsx
'use client'
// src/app/tasks/[id]/page.tsx
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { StateBadge, PriorityBadge } from '@/components/task/StateBadge'

export default function TaskDetailPage() {
  const params = useParams()
  const [task, setTask] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/v1/tasks/${params.id}`)
      .then(r => r.json())
      .then(json => setTask(json.data))
  }, [params.id])

  if (!task) return <div className="p-6">Loading...</div>

  async function handleTransition(action: string, extra: any = {}) {
    const res = await fetch(`/api/v1/tasks/${params.id}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(extra),
    })
    if (res.ok) {
      const json = await res.json()
      setTask(json.data)
    } else {
      const err = await res.json()
      alert(err.message)
    }
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <StateBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">{task.title}</h1>
        {task.description && <p className="text-sm text-gray-600 mb-6 whitespace-pre-wrap">{task.description}</p>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-3 text-sm">
            <h3 className="font-semibold mb-2">任务信息</h3>
            <div className="flex justify-between"><span className="text-gray-500">负责人</span><span>{task.assignee?.name || '未分配'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">审核人</span><span>{task.reviewer?.name || '未确定'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">创建人</span><span>{task.creator?.name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">所属项目</span><span>{task.project?.name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">预估工时</span><span>{task.estimatedHours ? `${task.estimatedHours}h` : '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">实际工时</span><span>{task.actualHours ? `${task.actualHours}h` : '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">截止日期</span><span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('zh-CN') : '-'}</span></div>
          </div>
          <div className="lg:col-span-2 space-y-6">
            {/* Transition buttons */}
            <div className="bg-white rounded-lg border border-gray-200 p-5">
              <h3 className="font-semibold mb-3">操作</h3>
              <div className="flex flex-wrap gap-2">
                {task.status === 'unplanned' && (
                  <>
                    <button onClick={() => handleTransition('start')} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md">认领任务</button>
                    <button onClick={() => { const uid = prompt('输入负责人ID'); if (uid) handleTransition('assign', { assigneeId: uid }) }} className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-md">分配任务</button>
                    <button onClick={() => { const reason = prompt('取消原因'); if (reason) handleTransition('cancel', { reason }) }} className="px-3 py-1.5 bg-gray-500 text-white text-sm rounded-md">取消</button>
                  </>
                )}
                {task.status === 'pending' && task.assigneeId === task.creator?.id && (
                  <button onClick={() => handleTransition('start')} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md">开始执行</button>
                )}
                {task.status === 'in_progress' && (
                  <button onClick={() => { const h = prompt('实际工时(h)'); if (h) handleTransition('submit', { actualHours: parseFloat(h) }) }} className="px-3 py-1.5 bg-purple-600 text-white text-sm rounded-md">提交审核</button>
                )}
                {task.status === 'in_review' && (
                  <>
                    <button onClick={() => handleTransition('approve')} className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-md">审核通过</button>
                    <button onClick={() => { const c = prompt('驳回意见'); if (c) handleTransition('reject', { comment: c }) }} className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-md">驳回</button>
                  </>
                )}
                {task.status === 'rejected' && (
                  <button onClick={() => handleTransition('restart')} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md">重启任务</button>
                )}
              </div>
            </div>

            {/* Review history */}
            {task.reviews?.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-5">
                <h3 className="font-semibold mb-3">审核记录</h3>
                <div className="space-y-3">
                  {task.reviews.map((r: any) => (
                    <div key={r.id} className="flex items-start gap-3 text-sm border-b border-gray-50 pb-2">
                      <span className={`px-1.5 py-0.5 rounded text-xs ${r.action === 'approve' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {r.action === 'approve' ? '通过' : '驳回'}
                      </span>
                      <span className="text-gray-500">{r.reviewer?.name}</span>
                      {r.comment && <span className="text-gray-600">— {r.comment}</span>}
                      <span className="text-gray-400 text-xs">{new Date(r.createdAt).toLocaleString('zh-CN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Subtasks */}
            {task.childTasks?.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-5">
                <h3 className="font-semibold mb-3">子任务</h3>
                {task.childTasks.map((st: any) => (
                  <div key={st.id} className="flex items-center gap-2 py-1 text-sm">
                    <StateBadge status={st.status} />
                    <span>{st.title}</span>
                    <span className="text-gray-400 text-xs">{st.assignee?.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/tasks/ src/components/task/ && git commit -m "feat: add task pages (list, detail, kanban board, state badges)"
```

---

## Phase 6: Dashboard & Calendar

### Task 6.1: Dashboard API endpoints

**Files:**
- Create: `src/app/api/v1/dashboard/overview/route.ts`
- Create: `src/app/api/v1/dashboard/my-tasks/route.ts`
- Create: `src/app/api/v1/dashboard/review-queue/route.ts`

- [ ] **Step 1: Write dashboard overview endpoint**

```typescript
// src/app/api/v1/dashboard/overview/route.ts
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { redis } from '@/lib/redis'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const cacheKey = `dashboard:${user.id}`
  const cached = await redis.get(cacheKey)
  if (cached) return success(JSON.parse(cached))

  const now = new Date()

  const [myTasks, reviewTasks, overdueTasks, activeProjects] = await Promise.all([
    prisma.task.count({ where: { assigneeId: user.id, status: { notIn: ['completed', 'cancelled'] } } }),
    prisma.task.count({ where: { reviewerId: user.id, status: 'in_review' } }),
    prisma.task.count({ where: { assigneeId: user.id, dueDate: { lt: now }, status: { notIn: ['completed', 'cancelled'] } } }),
    prisma.project.count({ where: { members: { some: { userId: user.id } }, status: 'active' } }),
  ])

  const recentTasks = await prisma.task.findMany({
    where: { assigneeId: user.id },
    orderBy: { updatedAt: 'desc' },
    take: 5,
    select: { id: true, title: true, status: true, priority: true, project: { select: { id: true, name: true } } },
  })

  const data = { myTasks, reviewTasks, overdueTasks, activeProjects, recentTasks }
  await redis.set(cacheKey, JSON.stringify(data), 'EX', 60) // cache 60s

  return success(data)
}
```

```typescript
// src/app/api/v1/dashboard/my-tasks/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const status = searchParams.get('status')

  const where: any = { assigneeId: user.id }
  if (status) where.status = status

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      select: { id: true, title: true, status: true, priority: true, dueDate: true,
        project: { select: { id: true, name: true } } },
      orderBy: { dueDate: { sort: 'asc', nulls: 'last' } },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.task.count({ where }),
  ])

  return paginated(tasks, total, page, pageSize)
}
```

```typescript
// src/app/api/v1/dashboard/review-queue/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)

  const where = { reviewerId: user.id, status: 'in_review' }

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      select: { id: true, title: true, priority: true, createdAt: true,
        assignee: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.task.count({ where }),
  ])

  return paginated(tasks, total, page, pageSize)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/dashboard/ && git commit -m "feat: add dashboard API endpoints (overview, my-tasks, review-queue)"
```

### Task 6.2: Calendar API endpoint

**Files:**
- Create: `src/app/api/v1/calendar/events/route.ts`

- [ ] **Step 1: Write calendar events endpoint**

```typescript
// src/app/api/v1/calendar/events/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'
import { buildTaskScopeFilter } from '@/lib/org-scope'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const start = searchParams.get('start')
  const end = searchParams.get('end')

  if (!start || !end) return badRequest('start and end query params required (ISO dates)')

  const where: any = {
    dueDate: { gte: new Date(start), lte: new Date(end) },
    status: { notIn: ['cancelled'] },
  }

  const scopeFilter = await buildTaskScopeFilter(user.id, user.departmentId, user.roles)
  if (Object.keys(scopeFilter).length > 0) {
    where.AND = [scopeFilter]
  }

  const tasks = await prisma.task.findMany({
    where,
    select: {
      id: true, title: true, status: true, priority: true, dueDate: true,
      assignee: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { dueDate: 'asc' },
  })

  return success(tasks.map(t => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    date: t.dueDate,
    assignee: t.assignee,
    project: t.project,
  })))
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/calendar/ && git commit -m "feat: add calendar events API endpoint"
```

### Task 6.3: Dashboard and calendar pages

**Files:**
- Create: `src/app/dashboard/page.tsx`
- Create: `src/app/calendar/page.tsx`
- Create: `src/components/dashboard/StatCard.tsx`

- [ ] **Step 1: Write StatCard component**

```tsx
// src/components/dashboard/StatCard.tsx
import Link from 'next/link'

interface StatCardProps {
  title: string; value: number; href?: string; color?: string; icon: string
}

export default function StatCard({ title, value, href, color = 'bg-blue-500', icon }: StatCardProps) {
  const card = (
    <div className={`${color} rounded-lg p-5 text-white`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-3xl font-bold">{value}</div>
      <div className="text-sm opacity-90">{title}</div>
    </div>
  )
  return href ? <Link href={href}>{card}</Link> : card
}
```

- [ ] **Step 2: Write dashboard page**

```tsx
'use client'
// src/app/dashboard/page.tsx
import { useState, useEffect } from 'react'
import StatCard from '@/components/dashboard/StatCard'
import Link from 'next/link'
import { StateBadge } from '@/components/task/StateBadge'

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch('/api/v1/dashboard/overview')
      .then(r => r.json())
      .then(json => setData(json.data))
  }, [])

  if (!data) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">工作台</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="待处理任务" value={data.myTasks} href="/tasks?status=pending" color="bg-blue-500" icon="📋" />
        <StatCard title="待审核" value={data.reviewTasks} href="/dashboard/review-queue" color="bg-purple-500" icon="✅" />
        <StatCard title="已逾期" value={data.overdueTasks} href="/tasks?status=in_progress" color="bg-red-500" icon="⚠️" />
        <StatCard title="活跃项目" value={data.activeProjects} href="/projects" color="bg-green-500" icon="📁" />
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">最近的任务</h2>
        {data.recentTasks?.map((task: any) => (
          <div key={task.id} className="flex items-center gap-3 py-2 border-b border-gray-50 text-sm">
            <StateBadge status={task.status} />
            <Link href={`/tasks/${task.id}`} className="text-gray-800 hover:text-blue-600">{task.title}</Link>
            <span className="text-gray-400 ml-auto">{task.project?.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write calendar page**

```tsx
'use client'
// src/app/calendar/page.tsx
import { useState, useEffect } from 'react'
import { StateBadge } from '@/components/task/StateBadge'
import Link from 'next/link'

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<any[]>([])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startPad = firstDay.getDay()
  const daysInMonth = lastDay.getDate()

  useEffect(() => {
    const start = new Date(year, month, 1).toISOString()
    const end = new Date(year, month + 1, 0).toISOString()
    fetch(`/api/v1/calendar/events?start=${start}&end=${end}`)
      .then(r => r.json())
      .then(json => setEvents(json.data || []))
  }, [year, month])

  const eventsByDay: Record<number, any[]> = {}
  events.forEach(e => {
    if (e.date) {
      const d = new Date(e.date).getDate()
      eventsByDay[d] = eventsByDay[d] || []
      eventsByDay[d].push(e)
    }
  })

  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">日历</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setCurrentDate(new Date(year, month - 1))} className="px-3 py-1 border rounded text-sm">← 上月</button>
          <span className="font-medium">{year}年{month + 1}月</span>
          <button onClick={() => setCurrentDate(new Date(year, month + 1))} className="px-3 py-1 border rounded text-sm">下月 →</button>
        </div>
      </div>
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="grid grid-cols-7 border-b border-gray-200">
          {WEEKDAYS.map(d => (
            <div key={d} className="p-2 text-center text-sm font-medium text-gray-500">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} className="p-2 min-h-[80px] bg-gray-50 border-b border-r border-gray-100" />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1
            const dayEvents = eventsByDay[day] || []
            return (
              <div key={day} className="p-1 min-h-[80px] border-b border-r border-gray-100 hover:bg-gray-50">
                <div className="text-xs text-gray-500 mb-1">{day}</div>
                {dayEvents.slice(0, 3).map((e: any) => (
                  <Link key={e.id} href={`/tasks/${e.id}`}
                    className={`block text-xs px-1 py-0.5 rounded mb-0.5 truncate ${
                      e.status === 'completed' ? 'bg-green-100 text-green-800' :
                      e.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      e.status === 'in_review' ? 'bg-purple-100 text-purple-800' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                    {e.title}
                  </Link>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/ src/app/calendar/ src/components/dashboard/ && git commit -m "feat: add dashboard and calendar pages"
```

---

## Phase 7: Analytics & Reports

### Task 7.1: Analytics API endpoints

**Files:**
- Create: `src/app/api/v1/analytics/personal/route.ts`
- Create: `src/app/api/v1/analytics/projects/route.ts`
- Create: `src/app/api/v1/analytics/team/route.ts`
- Create: `src/app/api/v1/analytics/reports/weekly/route.ts`
- Create: `src/app/api/v1/analytics/reports/monthly/route.ts`
- Create: `src/app/api/v1/analytics/export/route.ts`

- [ ] **Step 1: Write personal analytics endpoint**

```typescript
// src/app/api/v1/analytics/personal/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const userId = searchParams.get('userId') || user.id
  const start = searchParams.get('start') ? new Date(searchParams.get('start')!) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const end = searchParams.get('end') ? new Date(searchParams.get('end')!) : new Date()

  const where = {
    assigneeId: userId,
    createdAt: { gte: start, lte: end },
  }

  const [totalTasks, completedTasks, cancelledTasks, tasksByStatus, overdueTasks] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.count({ where: { ...where, status: 'completed' } }),
    prisma.task.count({ where: { ...where, status: 'cancelled' } }),
    prisma.task.groupBy({ by: ['status'], where, _count: true }),
    prisma.task.count({ where: { ...where, dueDate: { lt: new Date() }, status: { notIn: ['completed', 'cancelled'] } } }),
  ])

  const completionRate = totalTasks > 0 ? (completedTasks / (totalTasks - cancelledTasks)) * 100 : 0

  return success({
    totalTasks,
    completedTasks,
    cancelledTasks,
    overdueTasks,
    completionRate: Math.round(completionRate * 100) / 100,
    tasksByStatus: tasksByStatus.map(s => ({ status: s.status, count: s._count })),
    period: { start, end },
  })
}
```

```typescript
// src/app/api/v1/analytics/projects/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const projects = await prisma.project.findMany({
    where: { status: { not: 'archived' } },
    select: {
      id: true, name: true, status: true,
      _count: { select: { tasks: true } },
      tasks: {
        select: { status: true },
      },
    },
  })

  return success(projects.map(p => {
    const completed = p.tasks.filter(t => t.status === 'completed').length
    const cancelled = p.tasks.filter(t => t.status === 'cancelled').length
    const total = p.tasks.length
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      totalTasks: total,
      completedTasks: completed,
      cancelledTasks: cancelled,
      completionRate: total > 0 ? Math.round((completed / (total - cancelled || 1)) * 10000) / 100 : 0,
    }
  }))
}
```

```typescript
// src/app/api/v1/analytics/team/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin') && !user.roles.includes('dept_leader') && !user.roles.includes('team_leader')) {
    return forbidden('Insufficient permissions to view team analytics')
  }

  const { searchParams } = new URL(req.url)
  const departmentId = searchParams.get('departmentId') || user.departmentId

  const where: any = {}
  if (departmentId) {
    const dept = await prisma.department.findUnique({ where: { id: departmentId } })
    if (dept) {
      const members = await prisma.user.findMany({
        where: { department: { path: { startsWith: dept.path } } },
        select: { id: true },
      })
      where.assigneeId = { in: members.map(m => m.id) }
    }
  }

  const stats = await prisma.task.groupBy({
    by: ['assigneeId'],
    where,
    _count: true,
  })

  const userIds = stats.map(s => s.assigneeId).filter(Boolean)
  const users = await prisma.user.findMany({
    where: { id: { in: userIds as string[] } },
    select: { id: true, name: true, department: { select: { id: true, name: true } } },
  })

  return success(stats.map(s => ({
    userId: s.assigneeId,
    user: users.find(u => u.id === s.assigneeId),
    taskCount: s._count,
  })))
}
```

```typescript
// src/app/api/v1/analytics/reports/weekly/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - now.getDay())
  weekStart.setHours(0, 0, 0, 0)

  const where = {
    assigneeId: user.id,
    updatedAt: { gte: weekStart },
  }

  const [completed, created, inProgress] = await Promise.all([
    prisma.task.findMany({ where: { ...where, status: 'completed' },
      select: { id: true, title: true, project: { select: { name: true } } } }),
    prisma.task.findMany({ where: { ...where, createdAt: { gte: weekStart } },
      select: { id: true, title: true, project: { select: { name: true } } } }),
    prisma.task.count({ where: { assigneeId: user.id, status: { in: ['in_progress', 'in_review'] } } }),
  ])

  return success({
    weekStart,
    completedThisWeek: completed,
    createdThisWeek: created,
    inProgressNow: inProgress,
    summary: `本周完成 ${completed.length} 个任务，新增 ${created.length} 个任务，当前进行中 ${inProgress} 个`,
  })
}
```

```typescript
// src/app/api/v1/analytics/reports/monthly/route.ts — similar to weekly but month range
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const where = { assigneeId: user.id, updatedAt: { gte: monthStart } }

  const [completed, created, total] = await Promise.all([
    prisma.task.count({ where: { ...where, status: 'completed' } }),
    prisma.task.count({ where: { ...where, createdAt: { gte: monthStart } } }),
    prisma.task.count({ where: { assigneeId: user.id, createdAt: { gte: monthStart } } }),
  ])

  const projects = await prisma.project.findMany({
    where: { tasks: { some: { assigneeId: user.id, updatedAt: { gte: monthStart } } } },
    select: {
      id: true, name: true,
      tasks: { where: { assigneeId: user.id }, select: { status: true } },
    },
  })

  return success({
    monthStart,
    completedThisMonth: completed,
    createdThisMonth: created,
    totalThisMonth: total,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    projects: projects.map(p => ({
      name: p.name,
      completed: p.tasks.filter(t => t.status === 'completed').length,
      total: p.tasks.length,
    })),
  })
}
```

```typescript
// src/app/api/v1/analytics/export/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { unauthorized } from '@/lib/api-response'
import { NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const format = searchParams.get('format') || 'csv'

  const tasks = await prisma.task.findMany({
    where: { assigneeId: user.id },
    include: {
      project: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  if (format === 'csv') {
    const headers = 'ID,标题,状态,优先级,项目,预估工时,实际工时,创建时间,完成时间\n'
    const rows = tasks.map(t =>
      `${t.id},"${t.title}",${t.status},${t.priority || ''},${t.project.name},${t.estimatedHours || ''},${t.actualHours || ''},${t.createdAt.toISOString()},${t.completedAt?.toISOString() || ''}`
    ).join('\n')

    return new NextResponse(headers + rows, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tasks-export-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    })
  }

  // Excel export deferred — use a library like exceljs in production
  return NextResponse.json(tasks)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/analytics/ && git commit -m "feat: add analytics API endpoints (personal, projects, team, reports, export)"
```

### Task 7.2: Analytics pages

**Files:**
- Create: `src/app/analytics/page.tsx`
- Create: `src/app/analytics/projects/page.tsx`
- Create: `src/app/analytics/team/page.tsx`
- Create: `src/app/analytics/reports/weekly/page.tsx`
- Create: `src/app/analytics/reports/monthly/page.tsx`
- Create: `src/components/analytics/CompletionRateChart.tsx`

- [ ] **Step 1: Write personal analytics page**

```tsx
'use client'
// src/app/analytics/page.tsx
import { useState, useEffect } from 'react'
import CompletionRateChart from '@/components/analytics/CompletionRateChart'

export default function PersonalAnalyticsPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch('/api/v1/analytics/personal')
      .then(r => r.json())
      .then(json => setData(json.data))
  }, [])

  if (!data) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">个人效率分析</h1>
        <a href="/api/v1/analytics/export?format=csv" className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">导出 CSV</a>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center">
          <div className="text-3xl font-bold text-blue-600">{data.totalTasks}</div>
          <div className="text-sm text-gray-500">总任务</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center">
          <div className="text-3xl font-bold text-green-600">{data.completedTasks}</div>
          <div className="text-sm text-gray-500">已完成</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center">
          <div className="text-3xl font-bold text-red-600">{data.overdueTasks}</div>
          <div className="text-sm text-gray-500">已逾期</div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center">
          <div className="text-3xl font-bold text-purple-600">{data.completionRate}%</div>
          <div className="text-sm text-gray-500">完成率</div>
        </div>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">任务状态分布</h2>
        <div className="flex gap-4">
          {data.tasksByStatus?.map((s: any) => (
            <div key={s.status} className="flex items-center gap-2">
              <span className="text-sm text-gray-500">{s.status}</span>
              <span className="font-medium">{s.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write CompletionRateChart placeholder**

```tsx
// src/components/analytics/CompletionRateChart.tsx
export default function CompletionRateChart({ rate }: { rate: number }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <h3 className="font-semibold text-sm text-gray-500 mb-2">完成率</h3>
      <div className="flex items-end gap-2">
        <div className="text-3xl font-bold text-gray-900">{rate}%</div>
        <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
          <div className="bg-green-500 h-full rounded-full transition-all" style={{ width: `${Math.min(rate, 100)}%` }} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write weekly/monthly report pages**

```tsx
'use client'
// src/app/analytics/reports/weekly/page.tsx
import { useState, useEffect } from 'react'

export default function WeeklyReportPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch('/api/v1/analytics/reports/weekly')
      .then(r => r.json())
      .then(json => setData(json.data))
  }, [])

  if (!data) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">周报</h1>
      <p className="text-sm text-gray-500">周期：{new Date(data.weekStart).toLocaleDateString('zh-CN')} — {new Date().toLocaleDateString('zh-CN')}</p>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="font-semibold text-lg mb-4">📝 本周总结</h2>
        <p className="text-gray-700">{data.summary}</p>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="font-semibold mb-3">✅ 本周完成 ({data.completedThisWeek?.length})</h2>
        <ul className="space-y-1 text-sm">
          {data.completedThisWeek?.map((t: any) => (
            <li key={t.id} className="text-gray-700">• {t.title} <span className="text-gray-400">({t.project?.name})</span></li>
          ))}
        </ul>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="font-semibold mb-3">📌 本周新建 ({data.createdThisWeek?.length})</h2>
        <ul className="space-y-1 text-sm">
          {data.createdThisWeek?.map((t: any) => (
            <li key={t.id} className="text-gray-700">• {t.title} <span className="text-gray-400">({t.project?.name})</span></li>
          ))}
        </ul>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/analytics/ src/components/analytics/ && git commit -m "feat: add analytics pages (personal, weekly report, charts)"
```

---

## Phase 8: Notifications & Feishu Integration

### Task 8.1: Notification service library

**Files:**
- Create: `src/lib/notifications.ts`

- [ ] **Step 1: Write notification creation and delivery service**

```typescript
// src/lib/notifications.ts
import { prisma } from './prisma'
import { NotificationType, NotificationChannel } from '@prisma/client'

interface CreateNotificationParams {
  userId: string
  type: NotificationType
  title: string
  content: string
  relatedEntityType?: string
  relatedEntityId?: string
}

export async function createNotification(params: CreateNotificationParams) {
  // Check user preference
  const pref = await prisma.userNotificationPref.findUnique({
    where: { userId_notificationType: { userId: params.userId, notificationType: params.type } },
  })

  const globalDefault = await prisma.systemConfig.findUnique({
    where: { key: 'default_notification_channel' },
  })

  const channel = pref?.channel || globalDefault?.value || 'both'

  const notifications: { sentVia: 'in_app' | 'feishu' }[] = []

  if (channel === 'in_app' || channel === 'both') {
    notifications.push({ sentVia: 'in_app' })
  }
  if (channel === 'feishu' || channel === 'both') {
    notifications.push({ sentVia: 'feishu' })
  }

  return prisma.$transaction(
    notifications.map(n =>
      prisma.notification.create({
        data: {
          ...params,
          sentVia: n.sentVia,
        },
      })
    )
  )
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } })
}

export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true },
  })
}

export async function markAllAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  })
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/notifications.ts && git commit -m "feat: add notification service library"
```

### Task 8.2: Feishu webhook integration

**Files:**
- Create: `src/lib/feishu.ts`

- [ ] **Step 1: Write Feishu message sender**

```typescript
// src/lib/feishu.ts

const FEISHU_WEBHOOK_URL = process.env.FEISHU_WEBHOOK_URL || ''

export async function sendFeishuMessage(params: {
  title: string
  content: string
  recipients?: string[] // feishu open IDs, for future SSO
}): Promise<boolean> {
  if (!FEISHU_WEBHOOK_URL) {
    console.warn('FEISHU_WEBHOOK_URL not configured, skipping feishu notification')
    return false
  }

  try {
    const response = await fetch(FEISHU_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msg_type: 'interactive',
        card: {
          header: {
            title: { tag: 'plain_text', content: params.title },
            template: 'blue',
          },
          elements: [
            { tag: 'div', text: { tag: 'lark_md', content: params.content } },
          ],
        },
      }),
    })

    const result = await response.json()
    return result.code === 0
  } catch (error) {
    console.error('Feishu webhook failed:', error)
    return false
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/feishu.ts && git commit -m "feat: add Feishu webhook integration"
```

### Task 8.3: Notification API endpoints and page

**Files:**
- Create: `src/app/api/v1/notifications/route.ts`
- Create: `src/app/api/v1/notifications/[id]/read/route.ts`
- Create: `src/app/api/v1/notifications/read-all/route.ts`
- Create: `src/app/api/v1/profile/notification-prefs/route.ts`
- Create: `src/app/notifications/page.tsx`

- [ ] **Step 1: Write notification API**

```typescript
// src/app/api/v1/notifications/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const unreadOnly = searchParams.get('unread') === 'true'

  const where: any = { userId: user.id }
  if (unreadOnly) where.isRead = false

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.notification.count({ where }),
  ])

  return paginated(notifications, total, page, pageSize)
}
```

```typescript
// src/app/api/v1/notifications/[id]/read/route.ts
import { NextRequest } from 'next/server'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { markAsRead } from '@/lib/notifications'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  await markAsRead(params.id, user.id)
  return success(null, 'Marked as read')
}
```

```typescript
// src/app/api/v1/notifications/read-all/route.ts
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { markAllAsRead } from '@/lib/notifications'

export async function POST() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  await markAllAsRead(user.id)
  return success(null, 'All notifications marked as read')
}
```

```typescript
// src/app/api/v1/profile/notification-prefs/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const prefs = await prisma.userNotificationPref.findMany({
    where: { userId: user.id },
  })

  return success(prefs)
}

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { prefs } = await req.json()
  if (!Array.isArray(prefs)) return badRequest('prefs must be an array')

  await prisma.$transaction(
    prefs.map((p: { notificationType: string; channel: string }) =>
      prisma.userNotificationPref.upsert({
        where: { userId_notificationType: { userId: user.id, notificationType: p.notificationType as any } },
        update: { channel: p.channel as any },
        create: { userId: user.id, notificationType: p.notificationType as any, channel: p.channel as any },
      })
    )
  )

  return success(null, 'Notification preferences updated')
}
```

- [ ] **Step 2: Write notification page**

```tsx
'use client'
// src/app/notifications/page.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'

const TYPE_LABELS: Record<string, string> = {
  assign: '任务分配', review_request: '审核请求', review_result: '审核结果',
  collaborator_added: '添加协作', deadline_reminder: '到期提醒', task_cancelled: '任务取消',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/v1/notifications?pageSize=50')
      .then(r => r.json())
      .then(json => { setNotifications(json.data?.list || []); setLoading(false) })
  }, [])

  async function markRead(id: string) {
    await fetch(`/api/v1/notifications/${id}/read`, { method: 'POST' })
    setNotifications(prev => prev.map((n: any) => n.id === id ? { ...n, isRead: true } : n))
  }

  async function markAllRead() {
    await fetch('/api/v1/notifications/read-all', { method: 'POST' })
    setNotifications(prev => prev.map((n: any) => ({ ...n, isRead: true })))
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">通知</h1>
        <button onClick={markAllRead} className="text-sm text-blue-600 hover:underline">全部已读</button>
      </div>
      <div className="space-y-2">
        {notifications.map((n: any) => (
          <div key={n.id}
            className={`flex items-start gap-3 p-4 rounded-lg border ${n.isRead ? 'bg-white border-gray-200' : 'bg-blue-50 border-blue-200'}`}
            onClick={() => !n.isRead && markRead(n.id)}>
            <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
              {TYPE_LABELS[n.type] || n.type}
            </span>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-gray-900">{n.title}</h4>
              <p className="text-sm text-gray-500 truncate">{n.content}</p>
            </div>
            <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(n.createdAt).toLocaleString('zh-CN')}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/notifications/ src/app/api/v1/profile/ src/app/notifications/ && git commit -m "feat: add notification API, preferences, and notification page"
```

---

## Phase 9: Files, Logs, Settings

### Task 9.1: File upload API

**Files:**
- Create: `src/app/api/v1/files/route.ts`
- Create: `src/app/api/v1/files/[id]/route.ts`
- Create: `src/lib/upload.ts`

- [ ] **Step 1: Write file upload helper**

```typescript
// src/lib/upload.ts
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuid } from 'uuid'

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'
const MAX_FILE_SIZE = 20 * 1024 * 1024 // 20MB

export async function saveUpload(file: File): Promise<{ filename: string; path: string; size: number }> {
  if (file.size > MAX_FILE_SIZE) throw new Error('File too large (max 20MB)')

  const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '/')
  const dir = join(UPLOAD_DIR, dateStr)
  await mkdir(dir, { recursive: true })

  const ext = file.name.split('.').pop() || 'bin'
  const savedName = `${uuid()}.${ext}`
  const filePath = join(dir, savedName)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(filePath, buffer)

  return { filename: savedName, path: filePath, size: file.size }
}
```

```typescript
// src/app/api/v1/files/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'
import { saveUpload } from '@/lib/upload'

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const formData = await req.formData()
  const file = formData.get('file') as File
  const relatedEntityType = formData.get('relatedEntityType') as string
  const relatedEntityId = formData.get('relatedEntityId') as string

  if (!file) return badRequest('No file uploaded')
  if (!relatedEntityType || !relatedEntityId) return badRequest('relatedEntityType and relatedEntityId required')

  try {
    const { filename, path, size } = await saveUpload(file)
    const record = await prisma.file.create({
      data: {
        filename,
        originalName: file.name,
        size,
        mimeType: file.type || 'application/octet-stream',
        path,
        uploaderId: user.id,
        relatedEntityType,
        relatedEntityId,
      },
    })

    return success(record, 'File uploaded')
  } catch (e: any) {
    return badRequest(e.message || 'Upload failed')
  }
}
```

```typescript
// src/app/api/v1/files/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { notFound, unauthorized } from '@/lib/api-response'
import { readFile } from 'fs/promises'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const file = await prisma.file.findUnique({ where: { id: params.id } })
  if (!file) return notFound('File not found')

  try {
    const buffer = await readFile(file.path)
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `inline; filename="${encodeURIComponent(file.originalName)}"`,
        'Content-Length': String(file.size),
      },
    })
  } catch {
    return notFound('File not found on disk')
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/files/ src/lib/upload.ts && git commit -m "feat: add file upload and download API"
```

### Task 9.2: Operation log API and logs page

**Files:**
- Create: `src/app/api/v1/logs/route.ts`
- Create: `src/app/logs/page.tsx`

- [ ] **Step 1: Write logs API**

```typescript
// src/app/api/v1/logs/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized, forbidden } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin') && !user.roles.includes('dept_leader')) {
    return forbidden('Insufficient permissions to view logs')
  }

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const entityType = searchParams.get('entityType')
  const entityId = searchParams.get('entityId')
  const userId = searchParams.get('userId')

  const where: any = {}
  if (entityType) where.entityType = entityType
  if (entityId) where.entityId = entityId
  if (userId) where.userId = userId

  const [logs, total] = await Promise.all([
    prisma.operationLog.findMany({
      where,
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.operationLog.count({ where }),
  ])

  return paginated(logs, total, page, pageSize)
}
```

- [ ] **Step 2: Write logs page**

```tsx
'use client'
// src/app/logs/page.tsx
import { useState, useEffect } from 'react'

export default function LogsPage() {
  const [logs, setLogs] = useState([])

  useEffect(() => {
    fetch('/api/v1/logs')
      .then(r => r.json())
      .then(json => setLogs(json.data?.list || []))
  }, [])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">操作日志</h1>
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">时间</th>
              <th className="text-left px-4 py-3 font-medium">操作人</th>
              <th className="text-left px-4 py-3 font-medium">操作</th>
              <th className="text-left px-4 py-3 font-medium">对象类型</th>
              <th className="text-left px-4 py-3 font-medium">详情</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log: any) => (
              <tr key={log.id} className="border-t border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{new Date(log.createdAt).toLocaleString('zh-CN')}</td>
                <td className="px-4 py-3">{log.user?.name}</td>
                <td className="px-4 py-3">
                  <span className="px-1.5 py-0.5 rounded text-xs bg-gray-100 text-gray-700">{log.action}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{log.entityType} · {log.entityId?.substring(0, 8)}...</td>
                <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{JSON.stringify(log.detail)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/logs/ src/app/logs/ && git commit -m "feat: add operation log API and page"
```

### Task 9.3: System settings API and pages

**Files:**
- Create: `src/app/api/v1/settings/configs/route.ts`
- Create: `src/app/settings/product-lines/page.tsx`
- Create: `src/app/settings/system/page.tsx`
- Create: `src/app/profile/page.tsx`

- [ ] **Step 1: Write system config API**

```typescript
// src/app/api/v1/settings/configs/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()

  const configs = await prisma.systemConfig.findMany()
  return success(configs)
}

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()

  const { key, value } = await req.json()
  if (!key || value === undefined) return badRequest('key and value required')

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value, description: '' },
  })

  return success(null, 'Config updated')
}
```

- [ ] **Step 2: Write profile page**

```tsx
'use client'
// src/app/profile/page.tsx
import { useState, useEffect } from 'react'

const NOTIFICATION_TYPES = [
  { value: 'assign', label: '任务分配' },
  { value: 'review_request', label: '审核请求' },
  { value: 'review_result', label: '审核结果' },
  { value: 'collaborator_added', label: '添加协作人' },
  { value: 'deadline_reminder', label: '到期提醒' },
  { value: 'task_cancelled', label: '任务取消' },
]

const CHANNELS = [
  { value: 'both', label: '站内+飞书' },
  { value: 'in_app', label: '仅站内' },
  { value: 'feishu', label: '仅飞书' },
  { value: 'none', label: '不通知' },
]

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null)
  const [prefs, setPrefs] = useState<any[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/v1/auth/me').then(r => r.json()).then(json => setProfile(json.data))
    fetch('/api/v1/profile/notification-prefs').then(r => r.json()).then(json => setPrefs(json.data || []))
  }, [])

  function updatePref(type: string, channel: string) {
    setPrefs(prev => {
      const existing = prev.findIndex((p: any) => p.notificationType === type)
      if (existing >= 0) {
        const next = [...prev]
        next[existing] = { ...next[existing], channel }
        return next
      }
      return [...prev, { notificationType: type, channel }]
    })
  }

  async function savePrefs() {
    setSaving(true)
    await fetch('/api/v1/profile/notification-prefs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefs }),
    })
    setSaving(false)
  }

  if (!profile) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">个人设置</h1>
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">基本信息</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-gray-500">姓名</dt><dd>{profile.name}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-500">邮箱</dt><dd>{profile.email}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-500">部门</dt><dd>{profile.department?.name || '-'}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-500">角色</dt><dd>{profile.roles?.map((r: any) => r.name).join(', ')}</dd></div>
        </dl>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">通知偏好</h2>
        <div className="space-y-3">
          {NOTIFICATION_TYPES.map(nt => {
            const pref = prefs.find((p: any) => p.notificationType === nt.value)
            return (
              <div key={nt.value} className="flex items-center justify-between text-sm">
                <span>{nt.label}</span>
                <select
                  value={pref?.channel || 'both'}
                  onChange={e => updatePref(nt.value, e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                >
                  {CHANNELS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            )
          })}
        </div>
        <button onClick={savePrefs} disabled={saving}
          className="mt-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50">
          {saving ? '保存中...' : '保存偏好'}
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/v1/settings/configs/ src/app/profile/ && git commit -m "feat: add system config API, profile page with notification preferences"
```

### Task 9.4: Search API endpoint

**Files:**
- Create: `src/app/api/v1/search/route.ts`

- [ ] **Step 1: Write cross-entity search endpoint**

```typescript
// src/app/api/v1/search/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')
  const type = searchParams.get('type') // project | task | user

  if (!q || q.length < 1) return badRequest('Search query q is required')

  const results: any = {}

  if (!type || type === 'task') {
    results.tasks = await prisma.task.findMany({
      where: {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: { id: true, title: true, status: true, project: { select: { id: true, name: true } } },
      take: 10,
    })
  }

  if (!type || type === 'project') {
    results.projects = await prisma.project.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, status: true },
      take: 10,
    })
  }

  if (!type || type === 'user') {
    results.users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, email: true, department: { select: { name: true } } },
      take: 10,
    })
  }

  return success(results)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/search/ && git commit -m "feat: add cross-entity search API endpoint"
```

### Task 9.5: Health check and ready endpoints

**Files:**
- Create: `src/app/api/v1/health/route.ts`
- Create: `src/app/api/v1/ready/route.ts`

- [ ] **Step 1: Write ops probe endpoints**

```typescript
// src/app/api/v1/health/route.ts
import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString() })
}
```

```typescript
// src/app/api/v1/ready/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redis } from '@/lib/redis'

export async function GET() {
  const checks: Record<string, boolean> = {}

  try {
    await prisma.$queryRaw`SELECT 1`
    checks.database = true
  } catch {
    checks.database = false
  }

  try {
    await redis.ping()
    checks.redis = true
  } catch {
    checks.redis = false
  }

  const allReady = Object.values(checks).every(Boolean)
  return NextResponse.json({ ready: allReady, checks }, { status: allReady ? 200 : 503 })
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/v1/health/ src/app/api/v1/ready/ && git commit -m "feat: add health and readiness probe endpoints"
```

---

## Phase 10: PWA, Mobile Polish & Final Integration

### Task 10.1: PWA configuration

**Files:**
- Create: `public/manifest.json`
- Modify: `next.config.js`

- [ ] **Step 1: Write manifest.json**

```json
{
  "name": "Workbit",
  "short_name": "PMS",
  "description": "Internal project management system",
  "start_url": "/dashboard",
  "display": "standalone",
  "background_color": "#f9fafb",
  "theme_color": "#2563eb",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

- [ ] **Step 2: Add PWA config to next.config.js**

In `next.config.js`, add:

```js
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
})
module.exports = withPWA(nextConfig)
```

```bash
npm install next-pwa
```

- [ ] **Step 3: Commit**

```bash
git add public/manifest.json next.config.js && git commit -m "feat: add PWA configuration"
```

### Task 10.2: Responsive layout refinement

**Files:**
- Modify: `src/app/layout.tsx` — add auth session provider and layout shell
- Create: `src/components/layout/AppShell.tsx`

- [ ] **Step 1: Create AppShell with SessionProvider and responsive layout**

```tsx
'use client'
// src/components/layout/AppShell.tsx
'use client'
import { SessionProvider } from 'next-auth/react'
import Sidebar from './Sidebar'
import MobileTabBar from './MobileTabBar'
import { usePathname } from 'next/navigation'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isLoginPage = pathname === '/login'

  if (isLoginPage) return <>{children}</>

  return (
    <SessionProvider>
      <div className="min-h-screen bg-gray-50">
        <Sidebar />
        <main className="md:ml-[var(--sidebar-width)] pb-16 md:pb-0 min-h-screen">
          {children}
        </main>
        <MobileTabBar />
      </div>
    </SessionProvider>
  )
}
```

- [ ] **Step 2: Update root layout to use AppShell**

```tsx
// src/app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'
import AppShell from '@/components/layout/AppShell'

export const metadata: Metadata = {
  title: 'Workbit',
  description: 'Internal project management system',
  manifest: '/manifest.json',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-gray-50 text-gray-900 antialiased overflow-x-hidden">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/AppShell.tsx src/app/layout.tsx && git commit -m "feat: add responsive AppShell with SessionProvider"
```

### Task 10.3: Notification hook into task transitions

**Files:**
- Modify: Each task transition endpoint to trigger notifications
- Create: `src/lib/transition-hooks.ts`

- [ ] **Step 1: Write transition notification hook**

```typescript
// src/lib/transition-hooks.ts
import { createNotification } from './notifications'
import { sendFeishuMessage } from './feishu'
import { NotificationType } from '@prisma/client'

interface TransitionContext {
  task: { id: string; title: string; project: { name: string } }
  operator: { id: string; name: string }
  targetUser: { id: string; name: string }
}

export async function notifyTransition(
  type: NotificationType,
  context: TransitionContext,
  extra?: { comment?: string; reason?: string }
) {
  const titleMap: Record<string, string> = {
    assign: '任务分配',
    review_request: '审核请求',
    review_result: '审核结果',
    collaborator_added: '协作邀请',
    deadline_reminder: '到期提醒',
    task_cancelled: '任务已取消',
  }

  const contentMap: Record<string, string> = {
    assign: `${context.operator.name} 将任务「${context.task.title}」分配给你`,
    review_request: `${context.operator.name} 提交了任务「${context.task.title}」等待审核`,
    review_result: `任务「${context.task.title}」审核${extra?.comment ? `驳回：${extra.comment}` : '通过'}`,
    task_cancelled: `任务「${context.task.title}」已取消，原因：${extra?.reason || '未说明'}`,
    collaborator_added: `${context.operator.name} 将你添加为任务「${context.task.title}」的协作人`,
    deadline_reminder: `任务「${context.task.title}」即将到期`,
  }

  const title = titleMap[type] || '通知'
  const content = contentMap[type] || ''

  await createNotification({
    userId: context.targetUser.id,
    type,
    title,
    content,
    relatedEntityType: 'task',
    relatedEntityId: context.task.id,
  })
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/transition-hooks.ts && git commit -m "feat: add notification hooks for task transitions"
```

### Task 10.4: Create .env.example and first-run script

**Files:**
- Modify: `.env.example`
- Create: `scripts/setup.ps1`

- [ ] **Step 1: Write complete .env.example**

```
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/pm_system"

# Redis
REDIS_URL="redis://localhost:6379"

# Auth
JWT_SECRET="change-me-to-a-random-string-at-least-32-chars"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="change-me-to-another-random-string"

# Feishu
FEISHU_WEBHOOK_URL=""

# File Upload
UPLOAD_DIR="./uploads"

# App
NEXT_PUBLIC_APP_NAME="Workbit"
```

- [ ] **Step 2: Write PowerShell setup script**

```powershell
# scripts/setup.ps1
Write-Host "=== Workbit Setup ===" -ForegroundColor Cyan

Write-Host "1. Installing dependencies..." -ForegroundColor Yellow
npm install

Write-Host "2. Setting up database..." -ForegroundColor Yellow
Copy-Item .env.example .env -ErrorAction SilentlyContinue
Write-Host "   Edit .env with your database credentials, then run:" -ForegroundColor Gray
Write-Host "   npx prisma migrate dev --name init" -ForegroundColor White
Write-Host "   npx prisma db seed" -ForegroundColor White

Write-Host "3. Creating uploads directory..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path uploads

Write-Host "4. Setup complete! Run: npm run dev" -ForegroundColor Green
Write-Host "   Default login: admin@company.com / admin123" -ForegroundColor Gray
```

- [ ] **Step 3: Commit**

```bash
git add .env.example scripts/ && git commit -m "feat: add setup script and env template"
```

---

