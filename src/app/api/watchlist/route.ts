import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/db'

const toggleSchema = z.object({
  titleId: z.string().min(1),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ error: 'unauthorized', message: 'Sign in required' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = toggleSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'titleId required' }, { status: 400 })
  }

  const existing = await prisma.watchlistItem.findUnique({
    where: {
      profileId_titleId: {
        profileId: session.activeProfileId,
        titleId: parsed.data.titleId,
      },
    },
  })

  if (existing) {
    await prisma.watchlistItem.delete({ where: { id: existing.id } })
    return NextResponse.json({ data: { inWatchlist: false } })
  }

  await prisma.watchlistItem.create({
    data: {
      profileId: session.activeProfileId,
      titleId: parsed.data.titleId,
    },
  })
  return NextResponse.json({ data: { inWatchlist: true } })
}
