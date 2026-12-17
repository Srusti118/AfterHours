'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  Captions,
  Check,
  Crown,
  Gauge,
  Image as ImageIcon,
  Languages,
  Layers,
  Play,
  Plus,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { VideoPlayer } from '@/components/VideoPlayer'
import { formatMaturityBadge } from '@/lib/maturity'
import type { EpisodeSummary, ReactionType, SubscriptionTier, TitleDetailData } from '@/types/ott'

export interface WatchExperienceProps {
  title: TitleDetailData
  initialVideoSlug: string | null
  userTier: SubscriptionTier
  isSignedIn: boolean
  preferredAudio: string
  preferredSubtitle: string
}

export const WatchExperience = ({
  title,
  initialVideoSlug,
  userTier,
  isSignedIn,
  preferredAudio,
  preferredSubtitle,
}: WatchExperienceProps) => {
  const router = useRouter()
  const [inWatchlist, setInWatchlist] = useState<boolean>(title.inWatchlist)
  const [reaction, setReaction] = useState<ReactionType | null>(title.reaction)

  const allVideos = useMemo<EpisodeSummary[]>(() => {
    if (title.seasons.length > 0) {
      return title.seasons.flatMap((s) => s.episodes)
    }
    return title.videos
  }, [title.seasons, title.videos])

  const activeIndex = useMemo(() => {
    if (initialVideoSlug) {
      const idx = allVideos.findIndex((v) => v.slug === initialVideoSlug)
      if (idx >= 0) return idx
    }
    return 0
  }, [allVideos, initialVideoSlug])

  const activeVideo = allVideos[activeIndex] ?? allVideos[0]
  const nextVideo = activeIndex + 1 < allVideos.length ? allVideos[activeIndex + 1] : null

  const toggleWatchlist = async (): Promise<void> => {
    if (!isSignedIn) {
      router.push('/')
      return
    }
    const res = await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleId: title.id }),
    })
    if (res.ok) {
      const json = (await res.json()) as { data: { inWatchlist: boolean } }
      setInWatchlist(json.data.inWatchlist)
    }
  }

  const sendReaction = async (next: ReactionType | null): Promise<void> => {
    if (!isSignedIn) {
      router.push('/')
      return
    }
    const res = await fetch('/api/reactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleId: title.id, reaction: next }),
    })
    if (res.ok) {
      const json = (await res.json()) as { data: { reaction: ReactionType | null } }
      setReaction(json.data.reaction)
    }
  }

  if (!activeVideo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080d] text-slate-300">
        No playable video stream configured for this title.
      </div>
    )
  }

  return (
    <div className="min-h-screen text-[#f8f6f1]">
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-6 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition duration-300 hover:border-[#e6c27a]/50 hover:text-[#f3d799]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Salon</span>
          </Link>

          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 text-slate-300">
              Patron Plan: <strong className="text-[#f3d799]">{userTier}</strong>
            </span>
            <span className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 text-slate-300">
              Required: <strong className="text-[#f8f6f1]">{title.requiredTier}</strong>
            </span>
          </div>
        </div>

        {/* Main Cinema Player */}
        <VideoPlayer
          key={activeVideo.id}
          videoId={activeVideo.id}
          titleId={title.id}
          titleName={title.name}
          episodeLabel={title.type === 'SERIES' ? activeVideo.name : undefined}
          startAtSeconds={activeVideo.progressSeconds ?? 0}
          defaultAudioLang={preferredAudio || activeVideo.defaultAudioLang}
          defaultSubtitleLang={preferredSubtitle || 'en'}
          audioTracksMeta={activeVideo.audioTracks}
          subtitleTracksMeta={activeVideo.subtitleTracks}
          upNextTitle={nextVideo?.name ?? null}
          onPlayUpNext={
            nextVideo
              ? () => router.push(`/watch/${title.slug}?video=${encodeURIComponent(nextVideo.slug)}`)
              : undefined
          }
        />

        {/* Interactive Feature Guide Banner */}
        <div className="grid gap-3.5 rounded-2xl border border-[#e6c27a]/20 bg-gradient-to-r from-[#e6c27a]/10 via-[#0c0e17] to-[#0c0e17] p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex items-start gap-2.5">
            <Languages className="mt-0.5 h-4 w-4 shrink-0 text-[#e6c27a]" />
            <div className="text-xs">
              <p className="font-semibold text-[#f8f6f1]">Audio Switching</p>
              <p className="text-[#98a0b3]">
                {activeVideo.audioTracks.length} HLS audio tracks (
                {activeVideo.audioTracks.map((a) => a.language.toUpperCase()).join('/')})
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Captions className="mt-0.5 h-4 w-4 shrink-0 text-[#e6c27a]" />
            <div className="text-xs">
              <p className="font-semibold text-[#f8f6f1]">WebVTT Captions</p>
              <p className="text-[#98a0b3]">
                {activeVideo.subtitleTracks.length} subtitle tracks + size toggle (Shortcut: C)
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#e6c27a]" />
            <div className="text-xs">
              <p className="font-semibold text-[#f8f6f1]">Real Sprite Previews</p>
              <p className="text-[#98a0b3]">Hover seekbar to inspect real 1fps frame thumbnails</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-[#e6c27a]" />
            <div className="text-xs">
              <p className="font-semibold text-[#f8f6f1]">Speed Control</p>
              <p className="text-[#98a0b3]">0.5x to 2.0x pitch-preserved playback</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#e6c27a]" />
            <div className="text-xs">
              <p className="font-semibold text-[#f8f6f1]">Adaptive Bitrate</p>
              <p className="text-[#98a0b3]">
                {activeVideo.qualities.join(' / ')} + Stats HUD (Shortcut: I)
              </p>
            </div>
          </div>
        </div>

        {/* Title Info & Actions + Series Episode Queue */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#10121a] p-6 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-emerald-400">{title.matchScore}% Match</span>
                  <span>· {title.releaseYear}</span>
                  <span className="rounded border border-white/15 px-1.5 py-0.5 text-slate-200">
                    {formatMaturityBadge(title.maturityRating)}
                  </span>
                  {title.requiredTier !== 'FREE' && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Crown className="h-3.5 w-3.5" />
                      {title.requiredTier}
                    </span>
                  )}
                </div>
                <h1 className="font-display mt-2 text-3xl font-semibold text-[#f8f6f1]">{title.name}</h1>
                <p className="mt-1 text-sm text-[#e6c27a]/90">{title.tagline}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleWatchlist()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:border-amber-400"
                >
                  {inWatchlist ? (
                    <>
                      <Check className="h-4 w-4 text-amber-400" />
                      <span>In My List</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>My List</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void sendReaction(reaction === 'LIKE' ? null : 'LIKE')}
                  className={`rounded-xl border p-2 ${
                    reaction === 'LIKE'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void sendReaction(reaction === 'DISLIKE' ? null : 'DISLIKE')}
                  className={`rounded-xl border p-2 ${
                    reaction === 'DISLIKE'
                      ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-300">{title.synopsis}</p>

            <div className="grid gap-3 border-t border-white/10 pt-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-slate-400">Director</p>
                <p className="mt-0.5 text-white">{title.director}</p>
              </div>
              <div>
                <p className="text-slate-400">Cast</p>
                <p className="mt-0.5 text-white">{title.cast.join(', ')}</p>
              </div>
              <div>
                <p className="text-slate-400">Genres</p>
                <p className="mt-0.5 text-white">{title.genres.join(', ')}</p>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#10121a] p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              {title.seasons.length > 0 ? 'Episodes in Series' : 'Stream Specifications'}
            </h2>
            {title.seasons.length > 0 ? (
              <div className="space-y-2">
                {allVideos.map((ep) => {
                  const isCurrent = ep.id === activeVideo.id
                  return (
                    <Link
                      key={ep.id}
                      href={`/watch/${title.slug}?video=${encodeURIComponent(ep.slug)}`}
                      className={`flex items-center gap-3 rounded-xl border p-2.5 text-xs transition ${
                        isCurrent
                          ? 'border-amber-400/60 bg-amber-500/10'
                          : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                      }`}
                    >
                      <Play
                        className={`h-4 w-4 shrink-0 ${
                          isCurrent ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-white">{ep.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{ep.durationSeconds}s HLS</p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-400">Protocol</span>
                  <span className="font-mono text-white">HLS (MPEG-TS / MSE)</span>
                </li>
                <li className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-400">ABR Rungs</span>
                  <span className="font-mono text-white">{activeVideo.qualities.join(', ')}</span>
                </li>
                <li className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-400">Audio Renditions</span>
                  <span className="font-mono text-white">{activeVideo.audioTracks.length}</span>
                </li>
                <li className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-slate-400">Subtitle Format</span>
                  <span className="font-mono text-white">WebVTT</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-slate-400">Token Auth</span>
                  <span className="font-mono text-emerald-400">Scoped HS256 JWT</span>
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
