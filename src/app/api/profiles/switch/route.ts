import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession, setSessionCookie } from '@/lib/auth'
import { prisma } from '@/lib/db'

const switchSchema = z.object({
  profileId: z.string().min(1),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = switchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'profileId required' }, { status: 400 })
  }

  const profile = await prisma.profile.findFirst({
    where: { id: parsed.data.profileId, userId: session.userId },
  })
  if (!profile) {
    return NextResponse.json({ error: 'not_found', message: 'Profile not found' }, { status: 404 })
  }

  await setSessionCookie({
    ...session,
    activeProfileId: profile.id,
  })

  return NextResponse.json({ data: profile })
}
