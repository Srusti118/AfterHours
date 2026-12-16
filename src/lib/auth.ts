import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { getEnv } from '@/lib/env'
import { prisma } from '@/lib/db'
import type { SessionPayload, SubscriptionTier, UserRole } from '@/types/ott'

export const SESSION_COOKIE_NAME = 'afterhours_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

const getJwtSecretKey = (): Uint8Array => {
  const env = getEnv()
  return new TextEncoder().encode(env.JWT_SECRET)
}

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 10)
}

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash)
}

export const signSessionToken = async (payload: SessionPayload): Promise<string> => {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    subscriptionTier: payload.subscriptionTier,
    activeProfileId: payload.activeProfileId,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecretKey())
}

export const verifySessionToken = async (token: string): Promise<SessionPayload | null> => {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey())
    if (
      typeof payload.userId !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.subscriptionTier !== 'string' ||
      typeof payload.activeProfileId !== 'string'
    ) {
      return null
    }
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role as UserRole,
      subscriptionTier: payload.subscriptionTier as SubscriptionTier,
      activeProfileId: payload.activeProfileId,
    }
  } catch {
    return null
  }
}

export const setSessionCookie = async (payload: SessionPayload): Promise<void> => {
  const token = await signSessionToken(payload)
  const cookieStore = await cookies()
  const isHttps = getEnv().NEXT_PUBLIC_APP_URL.startsWith('https://')
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export const clearSessionCookie = async (): Promise<void> => {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export const getServerSession = async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!rawToken) return null
  const session = await verifySessionToken(rawToken)
  if (!session) return null

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      role: true,
      subscriptionTier: true,
      profiles: {
        select: { id: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  if (!user || user.profiles.length === 0) return null

  const validProfile = user.profiles.some((p) => p.id === session.activeProfileId)
  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    subscriptionTier: user.subscriptionTier,
    activeProfileId: validProfile ? session.activeProfileId : user.profiles[0].id,
  }
}
