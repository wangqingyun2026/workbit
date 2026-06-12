import { NextRequest } from 'next/server'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { markAsRead } from '@/lib/notifications'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  await markAsRead(params.id, user.id)
  return success(null, 'Marked as read')
}
