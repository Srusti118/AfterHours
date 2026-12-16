import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/db'

const progressSchema = z.object({
  videoAssetId: z.string().min(1),
  titleId: z.string().min(1),
  positionSeconds: z.number().int().min(0),
  durationSeconds: z.number().int().min(1),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ data: { saved: false, guest: true } })
  }

  const body: unknown = await request.json()
  const parsed = progressSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'Invalid progress payload' }, { status: 400 })
  }

  const clampedPos = Math.min(parsed.data.positionSeconds, parsed.data.durationSeconds)
  const completed = clampedPos / parsed.data.durationSeconds >= 0.92

  const saved = await prisma.watchProgress.upsert({
    where: {
      profileId_videoAssetId: {
        profileId: session.activeProfileId,
        videoAssetId: parsed.data.videoAssetId,
      },
    },
    update: {
      positionSeconds: clampedPos,
      durationSeconds: parsed.data.durationSeconds,
      completed,
    },
    create: {
      profileId: session.activeProfileId,
      videoAssetId: parsed.data.videoAssetId,
      titleId: parsed.data.titleId,
      positionSeconds: clampedPos,
      durationSeconds: parsed.data.durationSeconds,
      completed,
    },
  })

  return NextResponse.json({ data: saved })
}
