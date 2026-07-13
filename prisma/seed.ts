import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const ROLES = [
  { name: '公司最高负责人', code: 'company_head' },
  { name: '系统管理员', code: 'system_admin' },
  { name: '部门负责人', code: 'dept_leader' },
  { name: '项目负责人', code: 'project_owner' },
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
  // 公司最高负责人 = 超管：持全部 22 权限码（PRD §4.1）
  company_head: PERMISSIONS.map(p => p.code),
  // 系统管理员 = 运维子集（13 码），不含任何业务写权限（project:* / task:* 写），仅各实体 view 供审计
  system_admin: ['department:create', 'department:edit', 'department:delete', 'department:view', 'user:create', 'user:edit', 'user:disable', 'user:view', 'role:manage', 'project:view', 'task:view', 'system:config', 'logs:view'],
  dept_leader: ['department:view', 'user:view', 'user:create', 'user:edit', 'project:view', 'project:create', 'task:view', 'task:create', 'task:assign', 'task:review', 'logs:view'],
  project_owner: ['project:view', 'project:create', 'project:edit', 'project:delete', 'project:archive', 'task:create', 'task:edit', 'task:delete', 'task:assign', 'task:review', 'task:view'],
  member: ['department:view', 'user:view', 'project:view', 'project:create', 'task:create', 'task:edit', 'task:view'],
}

async function main() {
  await prisma.systemConfig.createMany({
    data: [
      { key: 'default_notification_channel', value: 'both', description: '默认通知渠道' },
      { key: 'app_name', value: 'Workbit', description: '应用名称' },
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

  // 默认根部门：admin 归属，满足 User.departmentId 必填（§6.1 成员必须归属部门）
  const ROOT_DEPT_ID = '00000000-0000-0000-0000-000000000001'
  const rootDept = await prisma.department.upsert({
    where: { id: ROOT_DEPT_ID },
    update: { name: '总公司', path: '/', level: 0 },
    create: { id: ROOT_DEPT_ID, name: '总公司', path: '/', level: 0, sort: 0 },
  })

  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: { name: '系统管理员', email: 'admin@company.com', passwordHash, status: 'active', departmentId: rootDept.id },
  })

  // 默认账号同时持系统管理员（运维）+ 公司最高负责人（业务超管），便于开发期演练全部功能
  for (const code of ['system_admin', 'company_head']) {
    const role = await prisma.role.findUnique({ where: { code } })
    if (!role) continue
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: admin.id, roleId: role.id } },
      update: {},
      create: { userId: admin.id, roleId: role.id },
    })
  }

  console.log('Seed completed.')
}

main().catch(console.error).finally(() => prisma.$disconnect())
