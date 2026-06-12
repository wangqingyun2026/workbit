import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { notFound, unauthorized } from '@/lib/api-response'
import { readFile } from 'fs/promises'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const file = await prisma.file.findUnique({ where: { id: params.id } })
  if (!file) return notFound('File not found')

  try {
    const buffer = await readFile(file.path)
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `inline; filename="${encodeURIComponent(file.originalName)}"`,
        'Content-Length': String(file.size),
      },
    })
  } catch {
    return notFound('File not found on disk')
  }
}
