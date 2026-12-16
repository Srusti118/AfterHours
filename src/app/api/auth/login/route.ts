import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { setSessionCookie, verifyPassword } from '@/lib/auth'
import { logger } from '@/lib/logger'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  try {
    const body: unknown = await request.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'validation_error', message: 'Valid email and password are required' },
        { status: 400 },
      )
    }

    const email = parsed.data.email.toLowerCase().trim()
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profiles: { orderBy: { createdAt: 'asc' } } },
    })

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return NextResponse.json(
        { error: 'invalid_credentials', message: 'Invalid email or password' },
        { status: 401 },
      )
    }

    const primaryProfile = user.profiles[0]
    if (!primaryProfile) {
      return NextResponse.json(
        { error: 'profile_missing', message: 'Account has no profiles' },
        { status: 500 },
      )
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      subscriptionTier: user.subscriptionTier,
      activeProfileId: primaryProfile.id,
    })

    logger.info('user logged in', { userId: user.id })
    return NextResponse.json({
      data: {
        userId: user.id,
        email: user.email,
        role: user.role,
        subscriptionTier: user.subscriptionTier,
        activeProfileId: primaryProfile.id,
        profiles: user.profiles,
      },
    })
  } catch (err) {
    logger.error('login failed', { error: err instanceof Error ? err.message : 'unknown' })
    return NextResponse.json(
      { error: 'internal_error', message: 'Unable to sign in' },
      { status: 500 },
    )
  }
}
