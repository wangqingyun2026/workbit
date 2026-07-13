import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

/**
 * GET /api/v1/notifications/unread-count
 * 返回当前用户未读通知计数（FR-NOTI-004）
 * 供顶栏通知铃轮询使用
 */
export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const count = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  })

  return success({ count })
}
