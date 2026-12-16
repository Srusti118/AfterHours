import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { hashPassword, setSessionCookie } from '@/lib/auth'
import { logger } from '@/lib/logger'

const registerSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(8).max(100),
  profileName: z.string().min(1).max(32).default('Main'),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  try {
    const body: unknown = await request.json()
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'validation_error', message: parsed.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 },
      )
    }

    const email = parsed.data.email.toLowerCase().trim()
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } })
    if (existing) {
      return NextResponse.json(
        { error: 'email_exists', message: 'An account with this email already exists' },
        { status: 409 },
      )
    }

    const passwordHash = await hashPassword(parsed.data.password)
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: 'VIEWER',
        subscriptionTier: 'CINEMA',
        profiles: {
          create: [
            {
              name: parsed.data.profileName.trim(),
              avatarColor: '#f59e0b',
              avatarIcon: 'moon',
              isKids: false,
              maxMaturity: 'R',
            },
            {
              name: 'Kids',
              avatarColor: '#38bdf8',
              avatarIcon: 'sparkles',
              isKids: true,
              maxMaturity: 'PG',
            },
          ],
        },
      },
      include: {
        profiles: { orderBy: { createdAt: 'asc' } },
      },
    })

    const primaryProfile = user.profiles[0]
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      subscriptionTier: user.subscriptionTier,
      activeProfileId: primaryProfile.id,
    })

    logger.info('user registered', { userId: user.id })
    return NextResponse.json(
      {
        data: {
          userId: user.id,
          email: user.email,
          role: user.role,
          subscriptionTier: user.subscriptionTier,
          activeProfileId: primaryProfile.id,
          profiles: user.profiles,
        },
      },
      { status: 201 },
    )
  } catch (err) {
    logger.error('register failed', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { error: 'internal_error', message: 'Unable to create account' },
      { status: 500 },
    )
  }
}
