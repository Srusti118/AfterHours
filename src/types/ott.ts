export type UserRole = 'VIEWER' | 'ADMIN'

export type SubscriptionTier = 'FREE' | 'PLUS' | 'CINEMA'

export type MaturityRating = 'G' | 'PG' | 'PG13' | 'R'

export type TitleType = 'MOVIE' | 'SERIES'

export type ReactionType = 'LIKE' | 'DISLIKE'

export interface AudioTrackMeta {
  code: string
  label: string
  language: string
  isDefault?: boolean
}

export interface SubtitleTrackMeta {
  code: string
  label: string
  language: string
  path: string
}

export interface SessionPayload {
  userId: string
  email: string
  role: UserRole
  subscriptionTier: SubscriptionTier
  activeProfileId: string
}

export interface StreamTokenPayload {
  videoId: string
  slug: string
  profileId: string
  scope: 'stream'
}

export interface SpriteCue {
  startSeconds: number
  endSeconds: number
  imagePath: string
  x: number
  y: number
  w: number
  h: number
}

export interface ProfileSummary {
  id: string
  name: string
  avatarColor: string
  avatarIcon: string
  isKids: boolean
  maxMaturity: MaturityRating
  preferredAudio: string
  preferredSubtitle: string
  autoplayNext: boolean
}

export interface EpisodeSummary {
  id: string
  slug: string
  episodeNumber: number | null
  name: string
  synopsis: string
  durationSeconds: number
  thumbnailUrl: string
  hlsManifestPath: string
  spriteVttPath: string | null
  defaultAudioLang: string
  audioTracks: AudioTrackMeta[]
  subtitleTracks: SubtitleTrackMeta[]
  qualities: string[]
  isFlagshipDemo: boolean
  progressSeconds?: number
  completed?: boolean
}

export interface SeasonSummary {
  id: string
  seasonNumber: number
  name: string
  episodes: EpisodeSummary[]
}

export interface TitleCardData {
  id: string
  slug: string
  type: TitleType
  name: string
  tagline: string
  synopsis: string
  releaseYear: number
  maturityRating: MaturityRating
  runtimeSeconds: number
  posterUrl: string
  backdropUrl: string
  director: string
  cast: string[]
  genres: string[]
  requiredTier: SubscriptionTier
  isFeatured: boolean
  matchScore: number
  hasMultiAudio: boolean
  hasCaptions: boolean
  hasSprites: boolean
  trendingRank: number | null
  primaryVideoId: string | null
  primaryVideoSlug: string | null
  inWatchlist: boolean
  reaction: ReactionType | null
  progressSeconds: number
  progressDuration: number
  completed: boolean
}

export interface TitleDetailData extends TitleCardData {
  seasons: SeasonSummary[]
  videos: EpisodeSummary[]
}
