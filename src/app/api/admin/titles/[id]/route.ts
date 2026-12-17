import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'

interface RouteContext {
  params: Promise<{ id: string }>
}

const patchTitleSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  tagline: z.string().min(1).max(200).optional(),
  synopsis: z.string().min(1).max(2000).optional(),
  releaseYear: z.number().int().min(1920).max(2035).optional(),
  maturityRating: z.enum(['G', 'PG', 'PG13', 'R']).optional(),
  requiredTier: z.enum(['FREE', 'PLUS', 'CINEMA']).optional(),
  isFeatured: z.boolean().optional(),
  trendingRank: z.number().int().min(1).max(99).nullable().optional(),
  genres: z.array(z.string().min(1)).min(1).optional(),
})

export const PATCH = async (request: NextRequest, context: RouteContext): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const { id } = await context.params
  const body: unknown = await request.json()
  const parsed = patchTitleSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_error', message: parsed.error.issues[0]?.message ?? 'Invalid update' },
      { status: 400 },
    )
  }

  const existing = await prisma.title.findUnique({ where: { id }, select: { id: true } })
  if (!existing) {
    return NextResponse.json({ error: 'not_found', message: 'Title not found' }, { status: 404 })
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.isFeatured) {
      await tx.title.updateMany({ where: { id: { not: id } }, data: { isFeatured: false } })
    }
    return tx.title.update({
      where: { id },
      data: parsed.data,
      include: {
        _count: {
          select: {
            videoAssets: true,
            watchProgress: true,
            watchlist: true,
          },
        },
      },
    })
  })

  logger.info('admin updated title', { titleId: id })
  return NextResponse.json({ data: updated })
}

export const DELETE = async (_request: NextRequest, context: RouteContext): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const { id } = await context.params
  const existing = await prisma.title.findUnique({ where: { id }, select: { id: true } })
  if (!existing) {
    return NextResponse.json({ error: 'not_found', message: 'Title not found' }, { status: 404 })
  }

  await prisma.title.delete({ where: { id } })
  logger.info('admin deleted title', { titleId: id })
  return new NextResponse(null, { status: 204 })
}
