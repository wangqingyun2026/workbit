import { prisma } from './prisma'
import { NotificationType } from '@prisma/client'

interface CreateNotificationParams {
  userId: string
  type: NotificationType
  title: string
  content: string
  relatedEntityType?: string
  relatedEntityId?: string
}

export async function createNotification(params: CreateNotificationParams) {
  const pref = await prisma.userNotificationPref.findUnique({
    where: { userId_notificationType: { userId: params.userId, notificationType: params.type } },
  })
  const globalDefault = await prisma.systemConfig.findUnique({ where: { key: 'default_notification_channel' } })
  const channel = pref?.channel || globalDefault?.value || 'both'

  const notifications: { sentVia: 'in_app' | 'feishu' }[] = []
  if (channel === 'in_app' || channel === 'both') notifications.push({ sentVia: 'in_app' })
  if (channel === 'feishu' || channel === 'both') notifications.push({ sentVia: 'feishu' })

  return prisma.$transaction(
    notifications.map((n) =>
      prisma.notification.create({
        data: {
          userId: params.userId,
          type: params.type,
          title: params.title,
          content: params.content,
          relatedEntityType: params.relatedEntityType,
          relatedEntityId: params.relatedEntityId,
          sentVia: n.sentVia,
        },
      })
    )
  )
}

export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true },
  })
}

export async function markAllAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  })
}
