import { getServerSession } from 'next-auth'
import { authOptions } from './auth'

interface SessionUser { id: string; name: string; email: string; departmentId: string | null; roles: string[] }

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
