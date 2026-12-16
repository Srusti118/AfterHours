import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession, setSessionCookie } from '@/lib/auth'
import { prisma } from '@/lib/db'

const tierSchema = z.object({
  tier: z.enum(['FREE', 'PLUS', 'CINEMA']),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = tierSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'Invalid tier' }, { status: 400 })
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: { subscriptionTier: parsed.data.tier },
    select: { id: true, subscriptionTier: true },
  })

  await setSessionCookie({
    ...session,
    subscriptionTier: user.subscriptionTier,
  })

  return NextResponse.json({ data: user })
}
