import { NextRequest } from 'next/server'
import { NotificationType, NotificationChannel } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const prefs = await prisma.userNotificationPref.findMany({ where: { userId: user.id } })
  return success(prefs)
}

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { prefs } = await req.json()
  if (!Array.isArray(prefs)) return badRequest('prefs must be an array')

  await prisma.$transaction(
    prefs.map((p: { notificationType: NotificationType; channel: NotificationChannel }) =>
      prisma.userNotificationPref.upsert({
        where: {
          userId_notificationType: {
            userId: user.id,
            notificationType: p.notificationType,
          },
        },
        update: { channel: p.channel },
        create: {
          userId: user.id,
          notificationType: p.notificationType,
          channel: p.channel,
        },
      })
    )
  )

  return success(null, 'Notification preferences updated')
}
