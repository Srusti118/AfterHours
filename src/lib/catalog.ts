import { prisma } from '@/lib/db'
import { allowedMaturitiesFor } from '@/lib/maturity'
import type {
  AudioTrackMeta,
  EpisodeSummary,
  MaturityRating,
  ProfileSummary,
  ReactionType,
  SubtitleTrackMeta,
  TitleCardData,
  TitleDetailData,
} from '@/types/ott'

const toAudioTracks = (raw: unknown): AudioTrackMeta[] => {
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (item): item is AudioTrackMeta =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as AudioTrackMeta).code === 'string' &&
      typeof (item as AudioTrackMeta).label === 'string' &&
      typeof (item as AudioTrackMeta).language === 'string',
  )
}

const toSubtitleTracks = (raw: unknown): SubtitleTrackMeta[] => {
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (item): item is SubtitleTrackMeta =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as SubtitleTrackMeta).code === 'string' &&
      typeof (item as SubtitleTrackMeta).label === 'string' &&
      typeof (item as SubtitleTrackMeta).language === 'string' &&
      typeof (item as SubtitleTrackMeta).path === 'string',
  )
}

export const getProfileById = async (profileId: string): Promise<ProfileSummary | null> => {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      name: true,
      avatarColor: true,
      avatarIcon: true,
      isKids: true,
      maxMaturity: true,
      preferredAudio: true,
      preferredSubtitle: true,
      autoplayNext: true,
    },
  })
  return profile
}

export const getCatalogForProfile = async (
  profileId: string | null,
  maxMaturity: MaturityRating = 'R',
): Promise<TitleCardData[]> => {
  const allowedRatings = allowedMaturitiesFor(maxMaturity)

  const titles = await prisma.title.findMany({
    where: {
      maturityRating: { in: allowedRatings },
    },
    include: {
      videoAssets: {
        orderBy: [{ episodeNumber: 'asc' }, { createdAt: 'asc' }],
        take: 1,
        select: { id: true, slug: true },
      },
      watchlist: profileId
        ? {
            where: { profileId },
            select: { id: true },
          }
        : false,
      reactions: profileId
        ? {
            where: { profileId },
            select: { reaction: true },
          }
        : false,
      watchProgress: profileId
        ? {
            where: { profileId },
            orderBy: { updatedAt: 'desc' },
            take: 1,
            select: {
              positionSeconds: true,
              durationSeconds: true,
              completed: true,
            },
          }
        : false,
    },
    orderBy: [{ isFeatured: 'desc' }, { trendingRank: 'asc' }, { releaseYear: 'desc' }],
  })

  return titles.map((t) => {
    const primary = t.videoAssets[0]
    const progress = Array.isArray(t.watchProgress) ? t.watchProgress[0] : undefined
    const reactionEntry = Array.isArray(t.reactions) ? t.reactions[0] : undefined
    const watchlistEntries = Array.isArray(t.watchlist) ? t.watchlist : []

    return {
      id: t.id,
      slug: t.slug,
      type: t.type,
      name: t.name,
      tagline: t.tagline,
      synopsis: t.synopsis,
      releaseYear: t.releaseYear,
      maturityRating: t.maturityRating,
      runtimeSeconds: t.runtimeSeconds,
      posterUrl: t.posterUrl,
      backdropUrl: t.backdropUrl,
      director: t.director,
      cast: t.cast,
      genres: t.genres,
      requiredTier: t.requiredTier,
      isFeatured: t.isFeatured,
      matchScore: t.matchScore,
      hasMultiAudio: t.hasMultiAudio,
      hasCaptions: t.hasCaptions,
      hasSprites: t.hasSprites,
      trendingRank: t.trendingRank,
      primaryVideoId: primary?.id ?? null,
      primaryVideoSlug: primary?.slug ?? null,
      inWatchlist: watchlistEntries.length > 0,
      reaction: (reactionEntry?.reaction as ReactionType | undefined) ?? null,
      progressSeconds: progress?.positionSeconds ?? 0,
      progressDuration: progress?.durationSeconds ?? t.runtimeSeconds,
      completed: progress?.completed ?? false,
    }
  })
}

export const getTitleDetailBySlug = async (
  slug: string,
  profileId: string | null,
): Promise<TitleDetailData | null> => {
  const title = await prisma.title.findUnique({
    where: { slug },
    include: {
      seasons: {
        orderBy: { seasonNumber: 'asc' },
        include: {
          episodes: {
            orderBy: { episodeNumber: 'asc' },
          },
        },
      },
      videoAssets: {
        orderBy: [{ episodeNumber: 'asc' }, { createdAt: 'asc' }],
      },
      watchlist: profileId
        ? {
            where: { profileId },
            select: { id: true },
          }
        : false,
      reactions: profileId
        ? {
            where: { profileId },
            select: { reaction: true },
          }
        : false,
      watchProgress: profileId
        ? {
            where: { profileId },
            orderBy: { updatedAt: 'desc' },
          }
        : false,
    },
  })

  if (!title) return null

  const progressByAsset = new Map<string, { positionSeconds: number; completed: boolean }>()
  if (Array.isArray(title.watchProgress)) {
    for (const wp of title.watchProgress) {
      progressByAsset.set(wp.videoAssetId, {
        positionSeconds: wp.positionSeconds,
        completed: wp.completed,
      })
    }
  }

  const mapAsset = (asset: (typeof title.videoAssets)[number]): EpisodeSummary => {
    const wp = progressByAsset.get(asset.id)
    return {
      id: asset.id,
      slug: asset.slug,
      episodeNumber: asset.episodeNumber,
      name: asset.name,
      synopsis: asset.synopsis,
      durationSeconds: asset.durationSeconds,
      thumbnailUrl: asset.thumbnailUrl,
      hlsManifestPath: asset.hlsManifestPath,
      spriteVttPath: asset.spriteVttPath,
      defaultAudioLang: asset.defaultAudioLang,
      audioTracks: toAudioTracks(asset.audioTracks),
      subtitleTracks: toSubtitleTracks(asset.subtitleTracks),
      qualities: asset.qualities,
      isFlagshipDemo: asset.isFlagshipDemo,
      progressSeconds: wp?.positionSeconds ?? 0,
      completed: wp?.completed ?? false,
    }
  }

  const primary = title.videoAssets[0]
  const latestProgress = Array.isArray(title.watchProgress) ? title.watchProgress[0] : undefined
  const reactionEntry = Array.isArray(title.reactions) ? title.reactions[0] : undefined
  const watchlistEntries = Array.isArray(title.watchlist) ? title.watchlist : []

  return {
    id: title.id,
    slug: title.slug,
    type: title.type,
    name: title.name,
    tagline: title.tagline,
    synopsis: title.synopsis,
    releaseYear: title.releaseYear,
    maturityRating: title.maturityRating,
    runtimeSeconds: title.runtimeSeconds,
    posterUrl: title.posterUrl,
    backdropUrl: title.backdropUrl,
    director: title.director,
    cast: title.cast,
    genres: title.genres,
    requiredTier: title.requiredTier,
    isFeatured: title.isFeatured,
    matchScore: title.matchScore,
    hasMultiAudio: title.hasMultiAudio,
    hasCaptions: title.hasCaptions,
    hasSprites: title.hasSprites,
    trendingRank: title.trendingRank,
    primaryVideoId: primary?.id ?? null,
    primaryVideoSlug: primary?.slug ?? null,
    inWatchlist: watchlistEntries.length > 0,
    reaction: (reactionEntry?.reaction as ReactionType | undefined) ?? null,
    progressSeconds: latestProgress?.positionSeconds ?? 0,
    progressDuration: latestProgress?.durationSeconds ?? title.runtimeSeconds,
    completed: latestProgress?.completed ?? false,
    seasons: title.seasons.map((s) => ({
      id: s.id,
      seasonNumber: s.seasonNumber,
      name: s.name,
      episodes: s.episodes.map(mapAsset),
    })),
    videos: title.videoAssets.map(mapAsset),
  }
}
