import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/db'

const telemetrySchema = z.object({
  videoAssetId: z.string().min(1),
  sessionId: z.string().min(1),
  ttffMs: z.number().int().min(0).nullable().optional(),
  watchedSeconds: z.number().int().min(0).default(0),
  rebufferCount: z.number().int().min(0).default(0),
  rebufferMs: z.number().int().min(0).default(0),
  avgBitrateKbps: z.number().int().min(0).nullable().optional(),
  audioLang: z.string().min(1).max(12).default('en'),
  subtitleLang: z.string().min(1).max(12).default('off'),
  playbackRate: z.number().min(0.25).max(4).default(1),
})

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  const body: unknown = await request.json()
  const parsed = telemetrySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'Invalid telemetry' }, { status: 400 })
  }

  const entry = await prisma.playbackTelemetry.create({
    data: {
      profileId: session?.activeProfileId ?? null,
      videoAssetId: parsed.data.videoAssetId,
      sessionId: parsed.data.sessionId,
      ttffMs: parsed.data.ttffMs ?? null,
      watchedSeconds: parsed.data.watchedSeconds,
      rebufferCount: parsed.data.rebufferCount,
      rebufferMs: parsed.data.rebufferMs,
      avgBitrateKbps: parsed.data.avgBitrateKbps ?? null,
      audioLang: parsed.data.audioLang,
      subtitleLang: parsed.data.subtitleLang,
      playbackRate: parsed.data.playbackRate,
    },
  })

  return NextResponse.json({ data: { id: entry.id } }, { status: 201 })
}
