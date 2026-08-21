import { NextRequest } from 'next/server'
import { hash } from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, paginated } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const departmentId = searchParams.get('departmentId')
  const status = searchParams.get('status')
  const search = searchParams.get('search')

  const where: Record<string, unknown> = {}
  if (departmentId) where.departmentId = departmentId
  if (status) where.status = status
  if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }]

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, phone: true, position: true, status: true, avatar: true,
        department: { select: { id: true, name: true } },
        userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
    }),
    prisma.user.count({ where }),
  ])
  return paginated(users, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()
  const denied = await requirePermission(authUser.id, 'user:create')
  if (denied) return denied

  const body = await req.json()
  const { name, email, password, phone, departmentId, position, roleIds } = body
  if (!name || !email || !password) return badRequest('Name, email, and password are required')
  if (password.length < 6) return badRequest('Password must be at least 6 characters')

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return badRequest('Email already in use')

  // departmentId is NOT NULL → fall back to root department when missing
  let finalDeptId: string = departmentId
  if (!finalDeptId) {
    const root = await prisma.department.findFirst({ where: { parentId: null }, orderBy: { level: 'asc' } })
    if (!root) return badRequest('No department available — please create a department first')
    finalDeptId = root.id
  }

  const newUser = await prisma.user.create({
    data: {
      name, email, passwordHash: await hash(password, 10), phone, departmentId: finalDeptId, position,
      userRoles: roleIds?.length ? { create: roleIds.map((roleId: string) => ({ roleId })) } : undefined,
    },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
    },
  })
  return success(newUser, 'User created')
}
