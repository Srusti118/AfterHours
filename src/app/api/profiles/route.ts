import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession, setSessionCookie } from '@/lib/auth'
import { prisma } from '@/lib/db'

const createProfileSchema = z.object({
  name: z.string().min(1).max(24),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#f59e0b'),
  avatarIcon: z.string().min(1).max(20).default('film'),
  isKids: z.boolean().default(false),
  maxMaturity: z.enum(['G', 'PG', 'PG13', 'R']).optional(),
})

const updatePreferencesSchema = z.object({
  profileId: z.string().min(1),
  preferredAudio: z.string().min(2).max(10).optional(),
  preferredSubtitle: z.string().min(2).max(10).optional(),
  autoplayNext: z.boolean().optional(),
})

export const GET = async (): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }
  const profiles = await prisma.profile.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ data: profiles })
}

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = createProfileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_error', message: parsed.error.issues[0]?.message ?? 'Invalid profile' },
      { status: 400 },
    )
  }

  const count = await prisma.profile.count({ where: { userId: session.userId } })
  if (count >= 5) {
    return NextResponse.json(
      { error: 'profile_limit', message: 'Maximum of 5 profiles per account' },
      { status: 409 },
    )
  }

  const maxMaturity = parsed.data.isKids ? 'PG' : (parsed.data.maxMaturity ?? 'R')
  const profile = await prisma.profile.create({
    data: {
      userId: session.userId,
      name: parsed.data.name.trim(),
      avatarColor: parsed.data.avatarColor,
      avatarIcon: parsed.data.avatarIcon,
      isKids: parsed.data.isKids,
      maxMaturity,
    },
  })

  await setSessionCookie({
    ...session,
    activeProfileId: profile.id,
  })

  return NextResponse.json({ data: profile }, { status: 201 })
}

export const PATCH = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = updatePreferencesSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_error', message: 'Invalid profile preferences' },
      { status: 400 },
    )
  }

  const targetProfileId =
    parsed.data.profileId === 'current' ? session.activeProfileId : parsed.data.profileId

  const existing = await prisma.profile.findFirst({
    where: { id: targetProfileId, userId: session.userId },
  })
  if (!existing) {
    return NextResponse.json({ error: 'not_found', message: 'Profile not found' }, { status: 404 })
  }

  const updated = await prisma.profile.update({
    where: { id: existing.id },
    data: {
      preferredAudio: parsed.data.preferredAudio ?? existing.preferredAudio,
      preferredSubtitle: parsed.data.preferredSubtitle ?? existing.preferredSubtitle,
      autoplayNext: parsed.data.autoplayNext ?? existing.autoplayNext,
    },
  })

  return NextResponse.json({ data: updated })
}
