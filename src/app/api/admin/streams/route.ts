import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/db'
import { getMediaRoot } from '@/lib/env'

export const GET = async (): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const mediaRoot = getMediaRoot()
  const assets = await prisma.videoAsset.findMany({
    orderBy: [{ isFlagshipDemo: 'desc' }, { createdAt: 'asc' }],
    include: {
      title: {
        select: {
          name: true,
          slug: true,
          requiredTier: true,
          maturityRating: true,
        },
      },
    },
  })

  const enriched = assets.map((asset) => {
    const manifestFile = path.resolve(mediaRoot, asset.hlsManifestPath)
    const spriteFile = asset.spriteVttPath ? path.resolve(mediaRoot, asset.spriteVttPath) : null
    const manifestReady = fs.existsSync(manifestFile)
    const spritesReady = spriteFile ? fs.existsSync(spriteFile) : false

    return {
      id: asset.id,
      slug: asset.slug,
      name: asset.name,
      titleName: asset.title.name,
      titleSlug: asset.title.slug,
      requiredTier: asset.title.requiredTier,
      durationSeconds: asset.durationSeconds,
      hlsManifestPath: asset.hlsManifestPath,
      spriteVttPath: asset.spriteVttPath,
      qualities: asset.qualities,
      audioTracks: asset.audioTracks,
      subtitleTracks: asset.subtitleTracks,
      manifestReady,
      spritesReady,
    }
  })

  return NextResponse.json({ data: enriched })
}
