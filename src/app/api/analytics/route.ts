import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export const GET = async (): Promise<NextResponse> => {
  const [titleCount, assetCount, telemetryRows, recentSessions] = await Promise.all([
    prisma.title.count(),
    prisma.videoAsset.count(),
    prisma.playbackTelemetry.findMany({
      select: {
        ttffMs: true,
        watchedSeconds: true,
        rebufferCount: true,
        rebufferMs: true,
        avgBitrateKbps: true,
        audioLang: true,
        subtitleLang: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.playbackTelemetry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 12,
      include: {
        videoAsset: {
          select: { name: true, slug: true },
        },
      },
    }),
  ])

  const ttffValues = telemetryRows.map((r) => r.ttffMs).filter((v): v is number => v !== null)
  const avgTtffMs =
    ttffValues.length > 0
      ? Math.round(ttffValues.reduce((a, b) => a + b, 0) / ttffValues.length)
      : 0

  const totalWatchSeconds = telemetryRows.reduce((a, b) => a + b.watchedSeconds, 0)
  const totalRebuffers = telemetryRows.reduce((a, b) => a + b.rebufferCount, 0)

  const languageCounts: Record<string, number> = {}
  for (const row of telemetryRows) {
    languageCounts[row.audioLang] = (languageCounts[row.audioLang] ?? 0) + 1
  }

  return NextResponse.json({
    data: {
      catalogStats: {
        titleCount,
        assetCount,
        sessionCount: telemetryRows.length,
        avgTtffMs,
        totalWatchSeconds,
        totalRebuffers,
      },
      languageCounts,
      recentSessions: recentSessions.map((s) => ({
        id: s.id,
        videoName: s.videoAsset.name,
        ttffMs: s.ttffMs,
        watchedSeconds: s.watchedSeconds,
        rebufferCount: s.rebufferCount,
        avgBitrateKbps: s.avgBitrateKbps,
        audioLang: s.audioLang,
        subtitleLang: s.subtitleLang,
        playbackRate: s.playbackRate,
        createdAt: s.createdAt.toISOString(),
      })),
    },
  })
}
