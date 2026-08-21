import { NextRequest } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuid } from 'uuid'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'
const MAX_SIZE = 20 * 1024 * 1024

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const formData = await req.formData()
  const file = formData.get('file') as File
  const relatedEntityType = formData.get('relatedEntityType') as string
  const relatedEntityId = formData.get('relatedEntityId') as string

  if (!file) return badRequest('No file uploaded')
  if (!relatedEntityType || !relatedEntityId)
    return badRequest('relatedEntityType and relatedEntityId required')
  if (file.size > MAX_SIZE) return badRequest('File too large (max 20MB)')

  try {
    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '/')
    const dir = join(UPLOAD_DIR, dateStr)
    await mkdir(dir, { recursive: true })

    const ext = file.name.split('.').pop() || 'bin'
    const savedName = `${uuid()}.${ext}`
    const filePath = join(dir, savedName)

    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(filePath, buffer)

    const record = await prisma.file.create({
      data: {
        filename: savedName,
        originalName: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        path: filePath,
        uploaderId: user.id,
        relatedEntityType,
        relatedEntityId,
      },
    })

    return success(record, 'File uploaded')
  } catch (e: unknown) {
    const err = e as Error
    return badRequest(err.message || 'Upload failed')
  }
}
