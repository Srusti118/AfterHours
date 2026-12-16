import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/db'

const reactionSchema = z.object({
  titleId: z.string().min(1),
  reaction: z.enum(['LIKE', 'DISLIKE']).nullable(),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = reactionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'Invalid reaction payload' }, { status: 400 })
  }

  if (parsed.data.reaction === null) {
    await prisma.titleReaction.deleteMany({
      where: {
        profileId: session.activeProfileId,
        titleId: parsed.data.titleId,
      },
    })
    return NextResponse.json({ data: { reaction: null } })
  }

  const record = await prisma.titleReaction.upsert({
    where: {
      profileId_titleId: {
        profileId: session.activeProfileId,
        titleId: parsed.data.titleId,
      },
    },
    update: { reaction: parsed.data.reaction },
    create: {
      profileId: session.activeProfileId,
      titleId: parsed.data.titleId,
      reaction: parsed.data.reaction,
    },
  })

  return NextResponse.json({ data: { reaction: record.reaction } })
}
