import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'

interface RouteContext {
  params: Promise<{ id: string }>
}

const patchUserSchema = z.object({
  role: z.enum(['VIEWER', 'ADMIN']).optional(),
  subscriptionTier: z.enum(['FREE', 'PLUS', 'CINEMA']).optional(),
})

export const PATCH = async (request: NextRequest, context: RouteContext): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const { id } = await context.params
  const body: unknown = await request.json()
  const parsed = patchUserSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'Invalid user update' }, { status: 400 })
  }

  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } })
  if (!target) {
    return NextResponse.json({ error: 'not_found', message: 'User not found' }, { status: 404 })
  }

  if (target.id === auth.session.userId && parsed.data.role === 'VIEWER') {
    return NextResponse.json(
      { error: 'self_demotion_blocked', message: 'Cannot remove your own administrator role' },
      { status: 409 },
    )
  }

  const updated = await prisma.user.update({
    where: { id },
    data: parsed.data,
    select: {
      id: true,
      email: true,
      role: true,
      subscriptionTier: true,
      createdAt: true,
      _count: {
        select: { profiles: true },
      },
    },
  })

  logger.info('admin updated user', { targetUserId: id })
  return NextResponse.json({ data: updated })
}
