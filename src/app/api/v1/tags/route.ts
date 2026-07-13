import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

// FR-TASK-025 跨项目标签聚合（api-design v1.2，只读）：
// - 标签为项目级（Tag.projectId 必填），增删改仍走 /projects/:id/tags
// - 可见范围：company_head / system_admin 全量；其他用户 = 本人所属项目的标签
export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const seeAll = user.roles.includes('company_head') || user.roles.includes('system_admin')

  const tags = await prisma.tag.findMany({
    where: seeAll ? {} : { project: { members: { some: { userId: user.id } } } },
    include: {
      project: { select: { id: true, name: true, status: true } },
      _count: { select: { taskTags: true } },
    },
    orderBy: [{ project: { name: 'asc' } }, { name: 'asc' }],
  })

  return success(
    tags.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      project: t.project,
      taskCount: t._count.taskTags,
      createdAt: t.createdAt,
    })),
  )
}
