import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { isTierEntitled } from '@/lib/maturity'
import { signStreamToken } from '@/lib/streamToken'

const tokenQuerySchema = z.object({
  videoId: z.string().min(1),
})

export const GET = async (request: NextRequest): Promise<NextResponse> => {
  const { searchParams } = new URL(request.url)
  const parsed = tokenQuerySchema.safeParse({
    videoId: searchParams.get('videoId') ?? '',
  })

  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_error', message: 'videoId is required' }, { status: 400 })
  }

  const asset = await prisma.videoAsset.findUnique({
    where: { id: parsed.data.videoId },
    include: {
      title: {
        select: {
          requiredTier: true,
          maturityRating: true,
        },
      },
    },
  })

  if (!asset) {
    return NextResponse.json({ error: 'not_found', message: 'Video asset not found' }, { status: 404 })
  }

  const session = await getServerSession()
  const effectiveTier = session?.subscriptionTier ?? 'FREE'

  if (!isTierEntitled(effectiveTier, asset.title.requiredTier)) {
    return NextResponse.json(
      {
        error: 'tier_upgrade_required',
        message: `Requires ${asset.title.requiredTier} membership`,
        requiredTier: asset.title.requiredTier,
      },
      { status: 403 },
    )
  }

  const folderSlug = asset.hlsManifestPath.split('/')[0]
  const token = await signStreamToken({
    videoId: asset.id,
    slug: folderSlug,
    profileId: session?.activeProfileId ?? 'guest',
  })

  const manifestUrl = `/api/stream/${asset.hlsManifestPath}?token=${encodeURIComponent(token)}`
  const spriteVttUrl = asset.spriteVttPath
    ? `/api/stream/${asset.spriteVttPath}?token=${encodeURIComponent(token)}`
    : null

  return NextResponse.json({
    data: {
      token,
      manifestUrl,
      spriteVttUrl,
      expiresInSeconds: 3600,
    },
  })
}
