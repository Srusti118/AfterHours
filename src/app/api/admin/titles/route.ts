import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'

const createTitleSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens'),
  type: z.enum(['MOVIE', 'SERIES']).default('MOVIE'),
  tagline: z.string().min(1).max(200),
  synopsis: z.string().min(1).max(2000),
  releaseYear: z.number().int().min(1920).max(2035),
  maturityRating: z.enum(['G', 'PG', 'PG13', 'R']),
  requiredTier: z.enum(['FREE', 'PLUS', 'CINEMA']),
  director: z.string().min(1).max(120),
  cast: z.array(z.string().min(1)).min(1),
  genres: z.array(z.string().min(1)).min(1),
  posterUrl: z.string().min(1).default('/art/ironclad-dawn-poster.jpg'),
  backdropUrl: z.string().min(1).default('/art/ironclad-dawn-backdrop.jpg'),
  isFeatured: z.boolean().default(false),
  trendingRank: z.number().int().min(1).max(99).nullable().default(null),
  streamPreset: z.enum(['sintel-afterhours', 'bunny-cosmos']).default('sintel-afterhours'),
})

const SINTEL_AUDIO = [
  { code: 'en', label: 'English (Original Mix)', language: 'en', isDefault: true },
  { code: 'es', label: 'Español (Spanish Dub)', language: 'es' },
  { code: 'fr', label: 'Français (French Dub)', language: 'fr' },
  { code: 'hi', label: 'हिन्दी (Hindi Dub)', language: 'hi' },
]

const SINTEL_SUBS = [
  { code: 'en', label: 'English (CC)', language: 'en', path: 'sintel-afterhours/subtitles/en.vtt' },
  { code: 'es', label: 'Español', language: 'es', path: 'sintel-afterhours/subtitles/es.vtt' },
  { code: 'fr', label: 'Français', language: 'fr', path: 'sintel-afterhours/subtitles/fr.vtt' },
  { code: 'hi', label: 'हिन्दी', language: 'hi', path: 'sintel-afterhours/subtitles/hi.vtt' },
]

const BUNNY_AUDIO = [{ code: 'en', label: 'English (Original)', language: 'en', isDefault: true }]
const BUNNY_SUBS = [
  { code: 'en', label: 'English (CC)', language: 'en', path: 'bunny-cosmos/subtitles/en.vtt' },
]

export const GET = async (): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const titles = await prisma.title.findMany({
    orderBy: [{ isFeatured: 'desc' }, { trendingRank: 'asc' }, { createdAt: 'desc' }],
    include: {
      _count: {
        select: {
          videoAssets: true,
          watchProgress: true,
          watchlist: true,
        },
      },
    },
  })

  return NextResponse.json({ data: titles })
}

export const POST = async (request: NextRequest): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const body: unknown = await request.json()
  const parsed = createTitleSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_error', message: parsed.error.issues[0]?.message ?? 'Invalid title' },
      { status: 400 },
    )
  }

  const data = parsed.data
  const existing = await prisma.title.findUnique({ where: { slug: data.slug }, select: { id: true } })
  if (existing) {
    return NextResponse.json(
      { error: 'slug_conflict', message: 'A title with this slug already exists' },
      { status: 409 },
    )
  }

  const isSintel = data.streamPreset === 'sintel-afterhours'
  const runtimeSeconds = isSintel ? 52 : 33

  const created = await prisma.$transaction(async (tx) => {
    if (data.isFeatured) {
      await tx.title.updateMany({ data: { isFeatured: false } })
    }

    return tx.title.create({
      data: {
        slug: data.slug,
        type: data.type,
        name: data.name.trim(),
        tagline: data.tagline.trim(),
        synopsis: data.synopsis.trim(),
        releaseYear: data.releaseYear,
        maturityRating: data.maturityRating,
        runtimeSeconds,
        posterUrl: data.posterUrl,
        backdropUrl: data.backdropUrl,
        director: data.director.trim(),
        cast: data.cast,
        genres: data.genres,
        requiredTier: data.requiredTier,
        isFeatured: data.isFeatured,
        matchScore: 95,
        hasMultiAudio: isSintel,
        hasCaptions: true,
        hasSprites: true,
        trendingRank: data.trendingRank,
        videoAssets: {
          create: {
            slug: `${data.slug}-main`,
            name: `${data.name.trim()} — Master`,
            synopsis: data.synopsis.trim(),
            durationSeconds: runtimeSeconds,
            thumbnailUrl: data.backdropUrl,
            hlsManifestPath: `${data.streamPreset}/master.m3u8`,
            spriteVttPath: `${data.streamPreset}/thumbnails.vtt`,
            defaultAudioLang: 'en',
            audioTracks: isSintel ? SINTEL_AUDIO : BUNNY_AUDIO,
            subtitleTracks: isSintel ? SINTEL_SUBS : BUNNY_SUBS,
            qualities: isSintel ? ['1080p', '720p', '480p'] : ['720p', '480p'],
          },
        },
      },
      include: {
        _count: {
          select: {
            videoAssets: true,
            watchProgress: true,
            watchlist: true,
          },
        },
      },
    })
  })

  logger.info('admin created title', { titleId: created.id, slug: created.slug })
  return NextResponse.json({ data: created }, { status: 201 })
}
