# P0 阻断级缺口补齐 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 补齐审计报告 7 个阻断级 P0 缺口，打通「项目创建→三级审批→任务创建→审核→状态流转→审批中心→全局导航」核心闭环。

**Architecture:** 零数据库迁移（schema 已就绪）。复用现有 Sidebar / task-machine / org-scope / 9 个任务状态机端点；本期为「接入 + 补全 + 扩展」。审批链固化用预创建 `ProjectApproval` + `Project.currentApproverId/Level` 推进；审批门禁走运行时匹配（`currentApproverId===user.id` / `reviewerId===user.id`），不新增权限码。

**Tech Stack:** Next.js 14 (App Router) · Prisma + PostgreSQL · shadcn/ui · TypeScript。

**测试策略（适配 CLAUDE.md）：** 项目暂无自动化测试基建，门禁 = `npm run typecheck` + `npm run lint` + 手动验证（页面/curl）。不引入测试框架（超 spec 范围）。

**前端代码约定：** 后端端点/算法给完整代码；前端 React 组件给「字段表 + 骨架 + 关键 fetch/状态逻辑」，布局用 design-spec 令牌 + shadcn 组件，逐行 JSX 由执行者依 [spec](../specs/2026-06-29-p0-blocker-gap-design.md) 字段表补全。

**信源：** PRD §2.3/§7/§8；设计 [docs/superpowers/specs/2026-06-29-p0-blocker-gap-design.md](../specs/2026-06-29-p0-blocker-gap-design.md)。

---

## Phase 0：护栏修复 + 全局导航（基础设施）

> 结束可验证：侧边栏在所有页面可见 + 含「待我审批」与用户区；tasks POST 用枚举成员；POST projects 有权限门禁。

### Task 0.1：修复 tasks POST 枚举字面量（护栏）

**Files:**
- Modify: `src/app/api/v1/tasks/route.ts`

- [ ] **Step 1：替换字面量为枚举成员**

把 `import { TaskStatus } from '@prisma/client'` 加到顶部（若没有）。替换两处字面量：

`route.ts:65`（sortOrder 查询）：
```ts
const lastTask = await prisma.task.findFirst({ where: { projectId, status: TaskStatus.unplanned }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true } })
```

`route.ts:72`（创建 status）：
```ts
status: assigneeId ? TaskStatus.pending : TaskStatus.unplanned,
```

- [ ] **Step 2：验证**

Run: `npm run typecheck`
Expected: PASS（无类型错误）

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/tasks/route.ts
git commit -m "fix(tasks): use TaskStatus enum members instead of string literals"
```

---

### Task 0.2：POST projects 补权限门禁（护栏，FR-PROJ-002）

**Files:**
- Modify: `src/app/api/v1/projects/route.ts`（POST 函数，L44-78）

> 本 task 仅加门禁；审批链逻辑在 Task 1.2 改造。先确保门禁到位。

- [ ] **Step 1：POST 顶部加 requirePermission**

`POST` 函数内在 `if (!user) return unauthorized()` 之后加：
```ts
import { requirePermission } from '@/lib/permissions'  // 顶部 import

// POST 函数内：
const denied = await requirePermission(user.id, 'project:create')
if (denied) return denied
```

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/projects/route.ts
git commit -m "feat(projects): enforce project:create permission on POST"
```

---

### Task 0.3：layout 接入 Sidebar + 补审批入口与用户区（P0-7）

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1：layout.tsx 包裹 Sidebar + 主内容区 margin**

```tsx
import { Sidebar } from '@/components/layout/Sidebar'

// body 内把 {children} 改为：
<div className="min-h-screen">
  <Sidebar />
  <main className="md:ml-[var(--sidebar-width)] min-h-screen">{children}</main>
</div>
```

> 若 `--sidebar-width` 未在 `globals.css` 定义，补 `:root { --sidebar-width: 240px; }`。先 grep 确认。

- [ ] **Step 2：Sidebar 补「待我审批」菜单项**

`NAV_ITEMS` 在「项目」之后插入：
```ts
import { ClipboardCheck } from 'lucide-react'  // 顶部 import 补

{ href: '/approvals', label: '待我审批', icon: ClipboardCheck },
```

- [ ] **Step 3：Sidebar 加底部用户区**

`<aside>` 内 `<nav>` 之后加（`'use client'` 已有，用 useState/useEffect 取 `/api/v1/auth/me`）：
```tsx
import { useState, useEffect } from 'react'
// 组件内：
const [me, setMe] = useState<{ name: string } | null>(null)
useEffect(() => { fetch('/api/v1/auth/me').then(r => r.json()).then(j => setMe(j.data)).catch(() => {}) }, [])

// <aside> 内 nav 之后：
<div className="p-3 border-t border-sidebar-border">
  <div className="flex items-center gap-2 px-2 py-1 text-sm text-sidebar-foreground/80">
    <span className="size-7 rounded-full bg-sidebar-accent grid place-items-center text-xs">{me?.name?.[0] ?? '?'}</span>
    <span className="truncate flex-1">{me?.name ?? '加载中'}</span>
    <button onClick={() => { fetch('/api/v1/auth/logout', { method: 'POST' }).finally(() => window.location.href = '/login') }} className="text-xs text-sidebar-foreground/60 hover:text-sidebar-foreground">登出</button>
  </div>
</div>
```

> 若 `/api/v1/auth/logout` 不存在，改用 `signOut()`（next-auth/react）；执行时先 grep 确认现有登出方式。

- [ ] **Step 4：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS
手动：`npm run dev` → 任一页面左侧应见 240px 侧边栏 + 「待我审批」项 + 底部用户区。

- [ ] **Step 5：Commit**

```bash
git add src/app/layout.tsx src/components/layout/Sidebar.tsx
git commit -m "feat(layout): wire Sidebar into root layout with approvals entry and user zone"
```

---

## Phase 1：项目闭环（P0-1 创建表单 + P0-2 三级审批）

> 结束可验证：普通成员建项目 → 三级审批链生成 → 逐级审批 → active；company_head 免审直接 active。

### Task 1.1：审批链算法 `src/lib/project-approval.ts`（新建，FR-PROJ-013 核心）

**Files:**
- Create: `src/lib/project-approval.ts`

- [ ] **Step 1：实现 generateApprovalChain**

```ts
import { prisma } from './prisma'

export interface ApprovalStep { approverId: string; level: number }

/** 找某部门的 dept_leader（首个 active） */
async function findDeptLeader(deptId: string): Promise<string | null> {
  const leader = await prisma.user.findFirst({
    where: { departmentId: deptId, userRoles: { some: { role: { code: 'dept_leader' } } }, status: 'active' },
    select: { id: true },
  })
  return leader?.id ?? null
}

async function findCompanyHead(): Promise<string | null> {
  const head = await prisma.user.findFirst({
    where: { userRoles: { some: { role: { code: 'company_head' } } }, status: 'active' },
    select: { id: true },
  })
  return head?.id ?? null
}

async function findSystemAdmin(): Promise<string | null> {
  const admin = await prisma.user.findFirst({
    where: { userRoles: { some: { role: { code: 'system_admin' } } }, status: 'active' },
    select: { id: true },
  })
  return admin?.id ?? null
}

/**
 * 生成项目三级审批链（去重塌缩 + 部门快照固化）。
 * creator 非 company_head 时返回 [L1 直属, L2 上级, L3 最高]，缺失级跳过、相邻同人合并。
 * company_head 创建 → 返回 []（免审）。链空时 system_admin 兜底。
 */
export async function generateApprovalChain(
  creatorId: string,
  creatorDepartmentPath: string | null,
  creatorRoles: string[],
): Promise<ApprovalStep[]> {
  if (creatorRoles.includes('company_head')) return []

  const raw: (string | null)[] = []
  if (creatorDepartmentPath) {
    const parts = creatorDepartmentPath.split('/').filter(Boolean)
    // L1 直属部门负责人
    if (parts.length >= 1) raw.push(await findDeptLeader(parts[parts.length - 1]))
    // L2 上级部门负责人
    if (parts.length >= 2) raw.push(await findDeptLeader(parts[parts.length - 2]))
  }
  // L3 公司最高负责人
  raw.push(await findCompanyHead())

  // 去缺失 + 相邻去重塌缩
  const seen = new Set<string>()
  const chain: string[] = []
  for (const uid of raw) {
    if (uid && !seen.has(uid)) { seen.add(uid); chain.push(uid) }
  }

  // 降级：链空 → system_admin 兜底
  if (chain.length === 0) {
    const admin = await findSystemAdmin()
    if (admin) chain.push(admin)
  }
  if (chain.length === 0) return []  // 极端：连 system_admin 都没有

  return chain.map((approverId, i) => ({ approverId, level: i + 1 }))
}
```

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/lib/project-approval.ts
git commit -m "feat(approval): add three-level approval chain generator with dedup + snapshot"
```

---

### Task 1.2：POST `/projects` 接入审批链（FR-PROJ-002/013）

**Files:**
- Modify: `src/app/api/v1/projects/route.ts`（POST）

- [ ] **Step 1：改造 POST 生成审批链 + 预固化**

替换 POST 函数体（保留 Task 0.2 的 requirePermission 门禁）：
```ts
import { ProjectStatus } from '@prisma/client'
import { generateApprovalChain } from '@/lib/project-approval'

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'project:create')
  if (denied) return denied

  const body = await req.json()
  const { name, description, productLineId, startDate, endDate, ownerId, memberIds } = body
  if (!name) return badRequest('Project name is required')

  const leaderId = ownerId || user.id
  // 校验 ownerId/memberIds 均 active（轻校验：存在即放行，详细校验后续可加）
  const leader = await prisma.user.findFirst({ where: { id: leaderId, status: 'active' }, select: { id: true } })
  if (!leader) return badRequest('Invalid owner')

  const chain = await generateApprovalChain(user.id, user.departmentId ? (await prisma.department.findUnique({ where: { id: user.departmentId }, select: { path: true } }))?.path ?? null : null, user.roles)
  const isExempt = chain.length === 0  // company_head 免审 → 空链

  const project = await prisma.project.create({
    data: {
      name, description, ownerId: leaderId, productLineId,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      status: isExempt ? ProjectStatus.active : ProjectStatus.pending_approval,
      currentApproverId: isExempt ? null : chain[0].approverId,
      currentApprovalLevel: isExempt ? null : chain[0].level,
      members: {
        create: [
          { userId: leaderId, role: 'owner' },
          ...(memberIds || []).map((uid: string) => ({ userId: uid, role: 'member' as const })),
        ],
      },
      approvals: isExempt ? undefined : {
        create: chain.map((s) => ({ approverId: s.approverId, level: s.level, action: 'approve' as const, comment: null })),
      },
    },
    include: {
      owner: { select: { id: true, name: true } },
      currentApprover: { select: { id: true, name: true } },
      approvals: { include: { approver: { select: { id: true, name: true } } }, orderBy: { level: 'asc' } },
    },
  })

  // 通知
  if (isExempt) {
    await prisma.notification.create({ data: { userId: leaderId, type: 'project_created', title: '项目已立项', content: `项目「${name}」已创建` } })
  } else {
    await prisma.notification.create({ data: { userId: chain[0].approverId, type: 'project_approval_request', title: '待审批项目', content: `项目「${name}」等待您的审批` } })
  }

  return success(project, isExempt ? 'Project created' : 'Project submitted for approval')
}
```

> `user.departmentId` → path 查询可抽小函数；此处内联清晰。枚举用 `ProjectStatus.*`，禁字面量。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/projects/route.ts
git commit -m "feat(projects): wire three-level approval chain into POST create"
```

---

### Task 1.3：项目审批端点 `POST /projects/[id]/approval`（FR-PROJ-013）

**Files:**
- Create: `src/app/api/v1/projects/[id]/approval/route.ts`

- [ ] **Step 1：实现审批推进/驳回**

```ts
import { NextRequest } from 'next/server'
import { ProjectStatus, ReviewAction } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, forbidden, conflict, badRequest } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { action, comment } = await req.json()

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: { approvals: { orderBy: { level: 'asc' } } },
  })
  if (!project) return notFound('Project not found')
  if (project.status !== ProjectStatus.pending_approval) return conflict('Project is not pending approval')
  // 运行时匹配当前级审批人（非权限码，PRD §FR-PROJ-013）
  if (project.currentApproverId !== user.id && !user.roles.includes('company_head'))
    return forbidden('You are not the current approver')

  const currentLevel = project.currentApprovalLevel ?? 0
  const currentStep = project.approvals.find((a) => a.level === currentLevel)
  if (!currentStep) return conflict('Approval step not found')

  if (action === 'reject') {
    if (!comment) return badRequest('Reject comment is required')
    await prisma.$transaction([
      prisma.projectApproval.update({ where: { id: currentStep.id }, data: { action: ReviewAction.reject, comment } }),
      prisma.project.update({ where: { id: params.id }, data: { status: ProjectStatus.rejected, currentApproverId: null, currentApprovalLevel: null } }),
    ])
    await prisma.notification.create({ data: { userId: project.ownerId, type: 'project_approval_result', title: '项目被驳回', content: `项目「${project.name}」被驳回：${comment}` } })
    return success(null, 'Project rejected')
  }

  // action === 'approve'
  const nextStep = project.approvals.find((a) => a.level === currentLevel + 1)
  if (!nextStep) {
    // 末级通过 → 立项
    await prisma.project.update({ where: { id: params.id }, data: { status: ProjectStatus.active, currentApproverId: null, currentApprovalLevel: null } })
    await prisma.notification.create({ data: { userId: project.ownerId, type: 'project_created', title: '项目已立项', content: `项目「${project.name}」审批通过，已立项` } })
    return success(null, 'Project approved and activated')
  }
  // 推进下一级
  await prisma.project.update({ where: { id: params.id }, data: { currentApproverId: nextStep.approverId, currentApprovalLevel: nextStep.level } })
  await prisma.notification.create({ data: { userId: nextStep.approverId, type: 'project_approval_request', title: '待审批项目', content: `项目「${project.name}」等待您的审批` } })
  return success(null, 'Approved, advanced to next level')
}
```

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/projects/[id]/approval/route.ts
git commit -m "feat(projects): add approval endpoint with level advance/reject"
```

---

### Task 1.4：GET `/projects/[id]` include approvals（详情审批数据）

**Files:**
- Modify: `src/app/api/v1/projects/[id]/route.ts`（GET，L13-39 的 include）

- [ ] **Step 1：include 补 approvals + currentApprover**

在 GET 的 `include` 对象内加：
```ts
currentApprover: { select: { id: true, name: true } },
approvals: { include: { approver: { select: { id: true, name: true } } }, orderBy: { level: 'asc' } },
```

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/projects/[id]/route.ts
git commit -m "feat(projects): include approvals and currentApprover in detail GET"
```

---

### Task 1.5：项目创建表单 `/projects/new`（FR-PROJ-002，重写占位符）

**Files:**
- Modify: `src/app/projects/new/page.tsx`（重写）

- [ ] **Step 1：实现创建表单**

字段表（spec §4.2.1）：name* / description / productLineId(产品线) / startDate / endDate / ownerId(默认自己) / memberIds(多选)。

骨架（`'use client'`，useState 表单 + fetch 提交）：
```tsx
'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

export default function NewProjectPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', description: '', productLineId: '', startDate: '', endDate: '', ownerId: '', memberIds: [] as string[] })
  const [productLines, setProductLines] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetch('/api/v1/settings/product-lines').then(r => r.json()).then(j => setProductLines(j.data || []))
    fetch('/api/v1/users?status=active').then(r => r.json()).then(j => setUsers(j.data || []))
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name) return
    setSubmitting(true)
    const res = await fetch('/api/v1/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const json = await res.json()
    setSubmitting(false)
    if (json.code === 0 && json.data?.id) router.push(`/projects/${json.data.id}`)
    else alert(json.message || '创建失败')
  }

  // JSX：Card 包裹表单，每个字段 Input/Select + Label；提交按钮 "创建项目"；
  // 表单下方提示文案："项目需经直属部门负责人 → 上级部门负责人 → 公司最高负责人三级审批，全部通过后立项"。
  // memberIds 用多个 checkbox 或 multi-select（项目内无现成 multi-select 时用 checkbox 列表）。
  // productLineId/ownerId 用原生 <select>（项目无 shadcn Select 时）。
}
```

> 关键：表单提交后 `router.push(/projects/:id)`（详情页展示审批进度，Task 1.6）。ownerId 留空则后端默认创建人。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS
手动：登录 → `/projects/new` → 填表提交 → 跳详情页。

- [ ] **Step 3：Commit**

```bash
git add src/app/projects/new/page.tsx
git commit -m "feat(projects): implement project creation form with approval notice"
```

---

### Task 1.6：项目详情审批进度区（FR-PROJ-013 UI）

**Files:**
- Modify: `src/app/projects/[id]/page.tsx`

- [ ] **Step 1：详情页加审批进度卡片 + 通过/驳回按钮**

读取 `task.approvals`（现 project.approvals）与 `currentApprover`/`currentApprovalLevel`。当 `status === 'pending_approval'` 且当前用户 === `currentApproverId`（或 company_head）时显示操作按钮。

骨架（在现有详情 JSX 内加卡片）：
```tsx
// 假设 project 数据来自 GET /api/v1/projects/:id，含 approvals[]
{project.status === 'pending_approval' && (
  <Card>
    <CardHeader><CardTitle className="text-base">审批进度</CardTitle></CardHeader>
    <CardContent className="space-y-2">
      {project.approvals?.map((a: any) => (
        <div key={a.id} className="flex items-center gap-2 text-sm">
          <Badge variant={a.level < (project.currentApprovalLevel ?? 0) ? 'secondary' : a.level === project.currentApprovalLevel ? 'default' : 'outline'}>
            L{a.level} {a.approver?.name}
          </Badge>
          {a.action === 'reject' && <span className="text-destructive">已驳回：{a.comment}</span>}
        </div>
      ))}
      {/* 当前级审批人显示通过/驳回按钮；驳回弹 comment 输入（可用 prompt 或 Dialog） */}
      {isCurrentApprover && (
        <div className="flex gap-2 pt-2">
          <Button onClick={() => approve()}>通过</Button>
          <Button variant="destructive" onClick={() => reject()}>驳回</Button>
        </div>
      )}
    </CardContent>
  </Card>
)}

// approve/reject：
async function approve() {
  await fetch(`/api/v1/projects/${project.id}/approval`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'approve' }) })
  location.reload()
}
async function reject() {
  const comment = prompt('驳回原因（必填）'); if (!comment) return
  await fetch(`/api/v1/projects/${project.id}/approval`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reject', comment }) })
  location.reload()
}
```

> `isCurrentApprover = project.currentApproverId === me.id || me.roles.includes('company_head')`；`me` 取 `/api/v1/auth/me`。L1/L2/L3 文案按塌缩后实际级数展示。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS
手动端到端：普通成员建项目 → 部门负责人登录见审批按钮 → 通过 → 最高负责人终审 → 项目 active。

- [ ] **Step 3：Commit**

```bash
git add src/app/projects/[id]/page.tsx
git commit -m "feat(projects): show approval progress and approve/reject actions on detail"
```

---

## Phase 2：任务闭环（P0-3 创建表单 + P0-4 审核 + P0-5 详情按钮）

> 结束可验证：普通成员建任务 → pending_approval → 项目负责人审核通过 → unplanned → assign/start/submit/approve → completed。

### Task 2.1：POST `/tasks` 加 pending_approval 分支（FR-TASK-002/021）

**Files:**
- Modify: `src/app/api/v1/tasks/route.ts`（POST，L49-77）

- [ ] **Step 1：判定项目负责人 + pending_approval 分支**

POST 内（保留 Task 0.1 的枚举修复），status 计算改为：
```ts
import { TaskStatus, NotificationType } from '@prisma/client'

// 成员校验（已有）。判定创建人是否项目负责人：
const ownerMember = await prisma.projectMember.findFirst({ where: { projectId, userId: user.id, role: { in: ['owner', 'manager'] } } })
const isProjectOwner = !!ownerMember || user.roles.includes('company_head')

// status 计算（替换原 status 行）：
let status: TaskStatus
if (isProjectOwner) {
  status = assigneeId ? TaskStatus.pending : TaskStatus.unplanned
} else {
  status = TaskStatus.pending_approval
}

// reviewerId 解析：
let reviewerId: string | null = null
if (isProjectOwner && assigneeId) {
  const { resolveReviewer } = await import('@/lib/org-scope')
  reviewerId = await resolveReviewer(projectId, assigneeId)
} else if (!isProjectOwner) {
  // 普通成员创建 → 项目负责人审核
  const proj = await prisma.project.findUnique({ where: { id: projectId }, select: { ownerId: true } })
  reviewerId = proj?.ownerId ?? null
}
```

`prisma.task.create` 的 data 内 `status` 用上面变量，加 `reviewerId`。

创建后通知（task.create 之后）：
```ts
if (!isProjectOwner && reviewerId) {
  await prisma.notification.create({ data: { userId: reviewerId, type: NotificationType.review_request, title: '任务待审核', content: `任务「${title}」等待您审核` } })
}
```

> 动态 import `resolveReviewer` 避免顶部循环依赖风险；或顶部直接 import（org-scope 无循环）。执行时统一顶部 import。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/tasks/route.ts
git commit -m "feat(tasks): route non-owner task creation through pending_approval"
```

---

### Task 2.2：approve/reject 扩展 pending_approval 分支（FR-TASK-021）

**Files:**
- Modify: `src/app/api/v1/tasks/[id]/approve/route.ts`
- Modify: `src/app/api/v1/tasks/[id]/reject/route.ts`

- [ ] **Step 1：approve 支持两态**

替换 `if (task.status !== 'in_review') return conflict(...)` 与事务为：
```ts
import { TaskStatus, ReviewAction, NotificationType } from '@prisma/client'

if (![TaskStatus.in_review, TaskStatus.pending_approval].includes(task.status)) return conflict('Task is not reviewable')

if (task.status === TaskStatus.in_review) {
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: params.id, status: TaskStatus.in_review }, data: { status: TaskStatus.completed, completedAt: new Date() } }),
    prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.approve } }),
  ])
  await prisma.notification.create({ data: { userId: task.assigneeId ?? task.creatorId, type: NotificationType.review_result, title: '任务审核通过', content: `任务「${task.title}」已通过` } })
  return success(updated, 'Task approved')
} else {
  // pending_approval → unplanned
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: params.id, status: TaskStatus.pending_approval }, data: { status: TaskStatus.unplanned } }),
    prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.approve } }),
  ])
  await prisma.notification.create({ data: { userId: task.creatorId, type: NotificationType.review_result, title: '任务审核通过', content: `任务「${task.title}」已通过审核，可继续分配` } })
  return success(updated, 'Task approved (pending_approval → unplanned)')
}
```

- [ ] **Step 2：reject 支持两态**

reject 路由同理，`pending_approval → cancelled`：
```ts
if (![TaskStatus.in_review, TaskStatus.pending_approval].includes(task.status)) return conflict('Task is not reviewable')

if (task.status === TaskStatus.in_review) {
  // 原 rejected 逻辑（保留）
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: params.id, status: TaskStatus.in_review }, data: { status: TaskStatus.rejected } }),
    prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.reject, comment } }),
  ])
  await prisma.notification.create({ data: { userId: task.assigneeId ?? task.creatorId, type: NotificationType.review_result, title: '任务被驳回', content: `任务「${task.title}」被驳回：${comment}` } })
  return success(updated, 'Task rejected')
} else {
  // pending_approval → cancelled
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: params.id, status: TaskStatus.pending_approval }, data: { status: TaskStatus.cancelled, cancelledAt: new Date(), cancelReason: comment } }),
    prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.reject, comment } }),
  ])
  await prisma.notification.create({ data: { userId: task.creatorId, type: NotificationType.task_cancelled, title: '任务被驳回取消', content: `任务「${task.title}」审核未通过：${comment}` } })
  return success(updated, 'Task rejected and cancelled')
}
```

> 门禁 `task.reviewerId !== user.id && !company_head` 保持不变（pending_approval 任务 reviewerId 已 = ownerId，Task 2.1）。

- [ ] **Step 3：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 4：Commit**

```bash
git add src/app/api/v1/tasks/[id]/approve/route.ts src/app/api/v1/tasks/[id]/reject/route.ts
git commit -m "feat(tasks): extend approve/reject to handle pending_approval state"
```

---

### Task 2.3：任务创建表单 `/tasks/new`（FR-TASK-002，新建路由）

**Files:**
- Create: `src/app/tasks/new/page.tsx`

- [ ] **Step 1：实现任务创建表单**

字段表（spec §4.3.1）：projectId* / title* / description / priority(low/medium/high/urgent) / assigneeId / dueDate / estimatedHours / parentTaskId。

骨架（同 Task 1.5 模式）：
```tsx
'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
// shadcn: Card, Input, Label, Button, Textarea

export default function NewTaskPage() {
  const router = useRouter()
  const [form, setForm] = useState({ projectId: '', title: '', description: '', priority: '', assigneeId: '', dueDate: '', estimatedHours: '', parentTaskId: '' })
  const [projects, setProjects] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/v1/projects?status=active').then(r => r.json()).then(j => setProjects(j.data || []))
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.projectId || !form.title) return
    const body = { ...form, estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null }
    const res = await fetch('/api/v1/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const json = await res.json()
    if (json.code === 0 && json.data?.id) router.push(`/tasks/${json.data.id}`)
    else alert(json.message || '创建失败')
  }
  // JSX：projectId/title 必填校验；priority 用 select；提交后跳任务详情。
}
```

> `?status=active` 过滤仅可建任务的项目（GET projects 已支持 status 参数）。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/tasks/new/page.tsx
git commit -m "feat(tasks): add task creation form page"
```

---

### Task 2.4：任务详情操作栏（FR-TASK-006~014，前端核心）

**Files:**
- Create: `src/components/task/TaskActionBar.tsx`
- Modify: `src/app/tasks/[id]/page.tsx`（引入操作栏）

- [ ] **Step 1：实现操作栏组件**

按「当前 status + 用户角色/权限」动态渲染按钮（spec §4.3.4 矩阵）。组件 props：`{ task, me, onRefresh }`。

```tsx
'use client'
import { Button } from '@/components/ui/button'

interface Props { task: any; me: any; onRefresh: () => void }

export function TaskActionBar({ task, me, onRefresh }: Props) {
  const isAssignee = task.assigneeId === me.id
  const isReviewer = task.reviewerId === me.id || me.roles.includes('company_head')
  const isProjectManager = me.roles.includes('company_head')  // 简化：上级/company_head 可 assign/reassign；可按项目成员角色细化

  async function call(endpoint: string, body?: any) {
    const res = await fetch(`/api/v1/tasks/${task.id}/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    const json = await res.json()
    if (json.code === 0) onRefresh(); else alert(json.message)
  }

  const s = task.status
  return (
    <div className="flex flex-wrap gap-2">
      {s === 'unplanned' && isProjectManager && <Button onClick={() => call('assign', { assigneeId: prompt('指派给（userId）') })}>分配</Button>}
      {s === 'unplanned' && <Button onClick={() => call('claim')}>认领</Button>}
      {s === 'pending' && isAssignee && <Button onClick={() => call('start')}>开始</Button>}
      {s === 'in_progress' && isAssignee && <Button onClick={() => call('submit', { actualHours: Number(prompt('实际工时') || 0) })}>提交</Button>}
      {s === 'in_review' && isReviewer && <Button onClick={() => call('approve')}>通过</Button>}
      {s === 'in_review' && isReviewer && <Button variant="destructive" onClick={() => call('reject', { comment: prompt('驳回意见') })}>驳回</Button>}
      {s === 'rejected' && isAssignee && <Button onClick={() => call('restart')}>重启</Button>}
      {s === 'pending_approval' && isReviewer && <Button onClick={() => call('approve')}>审核通过</Button>}
      {s === 'pending_approval' && isReviewer && <Button variant="destructive" onClick={() => call('reject', { comment: prompt('驳回原因') })}>审核驳回</Button>}
      {['unplanned', 'pending', 'in_progress', 'rejected'].includes(s) && (isAssignee || isProjectManager) && <Button variant="outline" onClick={() => call('cancel', { reason: prompt('取消原因') })}>取消</Button>}
      {['pending', 'in_progress'].includes(s) && isProjectManager && <Button variant="outline" onClick={() => call('reassign', { assigneeId: prompt('重新指派给（userId）') })}>重分配</Button>}
    </div>
  )
}
```

> `assign/reassign` 的 assigneeId 输入用 prompt 是 MVP 简化；生产级应弹成员选择 Dialog。执行者可改为 Dialog，但逻辑端点不变。

- [ ] **Step 2：tasks/[id]/page.tsx 引入操作栏**

详情页取 `me`（`/api/v1/auth/me`），在状态徽章下渲染：
```tsx
import { TaskActionBar } from '@/components/task/TaskActionBar'
// const [me, setMe] = useState<any>(null) + useEffect fetch /api/v1/auth/me
// const refresh = () => fetch task 重新加载
{me && !['completed', 'cancelled'].includes(task.status) && <TaskActionBar task={task} me={me} onRefresh={refresh} />}
```

- [ ] **Step 3：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS
手动端到端：建任务 → 详情页按状态见对应按钮 → 走完 pending_approval→unplanned→pending→in_progress→in_review→completed。

- [ ] **Step 4：Commit**

```bash
git add src/components/task/TaskActionBar.tsx src/app/tasks/[id]/page.tsx
git commit -m "feat(tasks): add state-driven action bar on task detail"
```

---

## Phase 3：审批中心 `/approvals`（P0-6）

> 结束可验证：`/approvals` 聚合显示当前用户待审的项目立项 + 任务审核；Tab 计数正确；点击跳详情审批。

### Task 3.1：扩展 review-queue API 聚合两类（FR-DASH-003）

**Files:**
- Modify: `src/app/api/v1/dashboard/review-queue/route.ts`

- [ ] **Step 1：聚合项目立项 + 任务审核**

重写 GET：
```ts
import { NextRequest } from 'next/server'
import { ProjectStatus, TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const type = searchParams.get('type')  // 'project' | 'task' | undefined

  const [projects, tasks] = await Promise.all([
    prisma.project.findMany({
      where: { currentApproverId: user.id, status: ProjectStatus.pending_approval },
      select: { id: true, name: true, createdAt: true, currentApprovalLevel: true, owner: { select: { id: true, name: true } }, productLine: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.task.findMany({
      where: { reviewerId: user.id, status: { in: [TaskStatus.pending_approval, TaskStatus.in_review] } },
      select: { id: true, title: true, priority: true, status: true, createdAt: true, assignee: { select: { id: true, name: true } }, project: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  const projectItems = projects.map((p) => ({ type: 'project' as const, id: p.id, title: p.name, createdAt: p.createdAt, meta: p }))
  const taskItems = tasks.map((t) => ({ type: 'task' as const, id: t.id, title: t.title, createdAt: t.createdAt, meta: t }))
  let all = [...projectItems, ...taskItems].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
  if (type === 'project') all = projectItems
  if (type === 'task') all = taskItems

  const total = all.length
  const items = all.slice((page - 1) * pageSize, page * pageSize)
  return paginated(items, total, page, pageSize)  // 注：额外 projectCount/taskCount 可放 header 或改返回结构
}
```

> 若前端需 `projectCount/taskCount`，可在响应 message 或自定义结构返回；执行者按 paginated 契约处理（或前端用 type=project/type=task 两次轻量请求取 count）。MVP 可前端从「全部」结果算 count。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/api/v1/dashboard/review-queue/route.ts
git commit -m "feat(dashboard): aggregate project approvals and task reviews in review-queue"
```

---

### Task 3.2：审批中心前端页 `/approvals`（FR-DASH-003）

**Files:**
- Create: `src/app/approvals/page.tsx`

- [ ] **Step 1：实现审批中心页**

```tsx
'use client'
import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
// shadcn: Card, Badge, Button

function ApprovalsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [items, setItems] = useState<any[]>([])
  const [type, setType] = useState<string>(searchParams.get('type') || 'all')

  async function load(t: string) {
    const url = t === 'all' ? '/api/v1/dashboard/review-queue' : `/api/v1/dashboard/review-queue?type=${t}`
    const json = await (await fetch(url)).json()
    setItems(json.data || [])
  }
  useEffect(() => { load(type) }, [type])

  // Tab：全部 / 项目立项 / 任务审核（计数从 items 推算或省略）
  // 列表项：type 图标 + title + 发起人/项目 + createdAt + 「去审批」按钮
  // 点击 → type==='project' ? router.push(`/projects/${id}`) : router.push(`/tasks/${id}`)
}
export default function Page() {
  return <Suspense><ApprovalsContent /></Suspense>
}
```

> `useSearchParams` 必须包 `<Suspense>`（CLAUDE.md 编码约定）。

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS
手动：`/approvals` 显示当前用户待审项；Tab 切换；点击跳详情。

- [ ] **Step 3：Commit**

```bash
git add src/app/approvals/page.tsx
git commit -m "feat(approvals): add approval center page with type tabs"
```

---

### Task 3.3：工作台审批卡片链接（FR-DASH-003 收尾）

**Files:**
- Modify: `src/app/dashboard/page.tsx`

- [ ] **Step 1：审批卡片「查看全部」跳 `/approvals`**

找到工作台「待我审批」卡片（若已有 review-queue 调用），其「查看全部」链接改为 `/approvals`。若卡片未实现，加一个简单卡片：
```tsx
<Link href="/approvals" className="text-sm text-primary">查看全部 →</Link>
```

- [ ] **Step 2：验证**

Run: `npm run typecheck && npm run lint`
Expected: PASS

- [ ] **Step 3：Commit**

```bash
git add src/app/dashboard/page.tsx
git commit -m "feat(dashboard): link approvals card to /approvals center"
```

---

## Phase 4：整体验收

### Task 4.1：端到端验证 + 防幻觉自检

- [ ] **Step 1：全量门禁**

Run: `npm run typecheck && npm run lint && npm run build`
Expected: 全 PASS

- [ ] **Step 2：核心闭环手动验证（用 `admin@company.com` + 普通成员账号）**

1. 普通成员建项目 → `pending_approval` + 审批链生成 → 部门负责人/最高负责人逐级通过 → `active`
2. company_head 建项目 → 直接 `active`
3. 项目任意级驳回 → `rejected`
4. 普通成员建任务 → `pending_approval` → 项目负责人通过 → `unplanned` → assign → start → submit → approve → `completed`
5. `/approvals` 聚合两类 + Tab + 跳转
6. 所有页面侧边栏可见 + 登出可用

- [ ] **Step 3：防幻觉自检（PRD §4.7）**

- 无新增 Prisma 字段/枚举（确认 schema 未改）
- 无 §1.3 之外的端点（新增仅 `projects/[id]/approval`，FR-PROJ-013 要求）
- 无新增依赖（package.json 未动）
- 枚举字段全用成员（grep 排查 `'pending'`/`'active'` 等字面量在 status 赋值处）

- [ ] **Step 4：最终 Commit**

```bash
git add -A
git commit -m "test(p0): end-to-end verification of project+task approval closed loop"
```
> 若 Phase 0-3 每个 task 已 commit，此步仅验收，无代码则跳过 commit。

---

## Self-Review（计划自检）

**Spec coverage（§6 文件清单逐项对应）：**
- src/lib/project-approval.ts → Task 1.1 ✅
- POST /projects 改造 → Task 1.2 ✅
- POST /projects/[id]/approval → Task 1.3 ✅
- GET /projects/[id] include → Task 1.4 ✅
- projects/new 表单 → Task 1.5 ✅
- projects/[id] 审批区 → Task 1.6 ✅
- layout + Sidebar → Task 0.3 ✅
- POST /tasks 改造 → Task 0.1 + 2.1 ✅
- approve/reject 扩展 → Task 2.2 ✅
- tasks/new → Task 2.3 ✅
- tasks/[id] 操作栏 → Task 2.4 ✅
- review-queue 扩展 → Task 3.1 ✅
- approvals 页 → Task 3.2 ✅
- dashboard 卡片链接 → Task 3.3 ✅
- 枚举字面量修复 → Task 0.1 ✅
- 权限门禁 → Task 0.2 ✅

**Placeholder 扫描：** 前端 JSX 用「字段表 + 骨架 + 关键逻辑」标注（已在 header 声明约定），后端逻辑全完整代码；无 TBD/TODO。assigneeId prompt 输入为 MVP 明示简化（非占位）。

**Type 一致性：** `requirePermission(userId, code) → NextResponse|null`（Task 0.2/1.2 一致）；`generateApprovalChain → ApprovalStep[]`（1.1 定义、1.2 消费一致）；`NotificationType/ProjectStatus/TaskStatus/ReviewAction` 枚举成员全程一致；`SessionUser.{id,roles,departmentId}` 用法一致。

**已知简化（执行者留意）：**
1. assign/reassign 的 assigneeId 用 `prompt()` 输入（MVP）；生产级改成员选择 Dialog。
2. review-queue count：MVP 前端从全部结果推算，或接受无精确 Tab 计数。
3. 审批 approve 记录 `createdAt` = 提交时刻（spec §5.2 权衡）。
4. 侧边栏全显无角色裁剪（用户已确认）。
