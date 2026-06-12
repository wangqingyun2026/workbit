import { NextRequest } from 'next/server'
import { hash, compare } from 'bcryptjs'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, error } from '@/lib/api-response'
import { prisma } from '@/lib/prisma'

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { oldPassword, newPassword } = await req.json()
  if (!oldPassword || !newPassword) return badRequest('Missing oldPassword or newPassword')
  if (newPassword.length < 6) return badRequest('Password must be at least 6 characters')

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } })
  if (!dbUser) return unauthorized()

  const valid = await compare(oldPassword, dbUser.passwordHash)
  if (!valid) return error(40001, 'Current password is incorrect', 400)

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(newPassword, 10) },
  })

  return success(null, 'Password updated')
}
