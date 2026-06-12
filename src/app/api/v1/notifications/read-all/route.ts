import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { markAllAsRead } from '@/lib/notifications'

export async function POST() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  await markAllAsRead(user.id)
  return success(null, 'All notifications marked as read')
}
