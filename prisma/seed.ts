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
  { code: 'department:create', name: '创建部门' },
  { code: 'department:edit', name: '编辑部门' },
  { code: 'department:delete', name: '删除部门' },
  { code: 'department:view', name: '查看部门' },
  { code: 'user:create', name: '创建用户' },
  { code: 'user:edit', name: '编辑用户' },
  { code: 'user:disable', name: '停用用户' },
  { code: 'user:view', name: '查看用户' },
  { code: 'role:manage', name: '管理角色' },
  { code: 'project:create', name: '创建项目' },
  { code: 'project:edit', name: '编辑项目' },
  { code: 'project:delete', name: '删除项目' },
  { code: 'project:archive', name: '归档项目' },
  { code: 'project:view', name: '查看项目' },
  { code: 'task:create', name: '创建任务' },
  { code: 'task:edit', name: '编辑任务' },
  { code: 'task:delete', name: '删除任务' },
  { code: 'task:assign', name: '分配任务' },
  { code: 'task:review', name: '审核任务' },
  { code: 'task:view', name: '查看任务' },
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
  await prisma.systemConfig.createMany({
    data: [
      { key: 'default_notification_channel', value: 'both', description: '默认通知渠道' },
      { key: 'app_name', value: 'PM System', description: '应用名称' },
    ],
    skipDuplicates: true,
  })

  for (const role of ROLES) {
    await prisma.role.upsert({ where: { code: role.code }, update: {}, create: role })
  }

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({ where: { code: perm.code }, update: {}, create: perm })
  }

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

  const { hash } = await import('bcryptjs')
  const passwordHash = await hash('admin123', 10)
  const adminRole = await prisma.role.findUnique({ where: { code: 'system_admin' } })

  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: { name: '系统管理员', email: 'admin@company.com', passwordHash, status: 'active' },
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

main().catch(console.error).finally(() => prisma.$disconnect())
