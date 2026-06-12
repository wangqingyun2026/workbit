import { NextRequest } from 'next/server'
import { success, badRequest } from '@/lib/api-response'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body?.email || !body?.password) return badRequest('Missing email or password')
  // Login is handled by NextAuth.js credentials provider; this is an API-friendly wrapper
  return success({ redirect: '/api/auth/callback/credentials' }, 'Use NextAuth.js callback')
}
