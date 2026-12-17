'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Play, Plus, ThumbsDown, ThumbsUp } from 'lucide-react'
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
      <div className="flex min-h-screen items-center justify-center bg-[#09090b] text-zinc-400">
        No playable video stream configured for this title.
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100">
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-5 md:px-8">
        <div className="flex items-center justify-between text-xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-zinc-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Browse</span>
          </Link>

          <span className="font-mono text-[11px] text-zinc-500">
            Plan: {userTier} · Title Tier: {title.requiredTier}
          </span>
        </div>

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

        <div className="grid gap-6 pt-2 lg:grid-cols-3">
          <div className="space-y-4 rounded-lg border border-white/[0.08] bg-[#0e0e12] p-6 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] text-zinc-400">
                  {title.releaseYear} · {formatMaturityBadge(title.maturityRating)} ·{' '}
                  {title.genres.join(', ')}
                </p>
                <h1 className="font-display mt-1.5 text-2xl font-semibold text-white md:text-3xl">
                  {title.name}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleWatchlist()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/35"
                >
                  {inWatchlist ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#d9a94e]" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>My List</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void sendReaction(reaction === 'LIKE' ? null : 'LIKE')}
                  aria-label="Like title"
                  className={`rounded-md border p-1.5 transition ${
                    reaction === 'LIKE'
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/15 text-zinc-400 hover:text-white'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void sendReaction(reaction === 'DISLIKE' ? null : 'DISLIKE')}
                  aria-label="Dislike title"
                  className={`rounded-md border p-1.5 transition ${
                    reaction === 'DISLIKE'
                      ? 'border-rose-400/60 bg-rose-500/15 text-rose-300'
                      : 'border-white/15 text-zinc-400 hover:text-white'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-zinc-300">{title.synopsis}</p>

            <div className="grid gap-3 border-t border-white/[0.07] pt-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-zinc-500">Directed by </span>
                <span className="text-zinc-200">{title.director}</span>
              </div>
              <div>
                <span className="text-zinc-500">Cast </span>
                <span className="text-zinc-200">{title.cast.join(', ')}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              {title.seasons.length > 0 ? 'Episodes' : 'Stream Details'}
            </h2>
            {title.seasons.length > 0 ? (
              <div className="space-y-2">
                {allVideos.map((ep) => {
                  const isCurrent = ep.id === activeVideo.id
                  return (
                    <Link
                      key={ep.id}
                      href={`/watch/${title.slug}?video=${encodeURIComponent(ep.slug)}`}
                      className={`flex items-center gap-3 rounded-md border p-2.5 text-xs transition ${
                        isCurrent
                          ? 'border-[#d9a94e]/50 bg-[#d9a94e]/10'
                          : 'border-white/[0.07] hover:bg-white/[0.04]'
                      }`}
                    >
                      <Play
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isCurrent ? 'fill-[#d9a94e] text-[#d9a94e]' : 'text-zinc-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-white">{ep.name}</p>
                        <p className="font-mono text-[11px] text-zinc-500">{ep.durationSeconds}s</p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-white/[0.06] pb-2">
                  <dt className="text-zinc-500">Qualities</dt>
                  <dd className="font-mono text-zinc-200">{activeVideo.qualities.join(' · ')}</dd>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2">
                  <dt className="text-zinc-500">Audio</dt>
                  <dd className="font-mono text-zinc-200">
                    {activeVideo.audioTracks.map((a) => a.language.toUpperCase()).join(', ')}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2">
                  <dt className="text-zinc-500">Captions</dt>
                  <dd className="font-mono text-zinc-200">
                    {activeVideo.subtitleTracks.map((s) => s.language.toUpperCase()).join(', ')}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Timeline Preview</dt>
                  <dd className="font-mono text-zinc-200">WebVTT Sprites</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
