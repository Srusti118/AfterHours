'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  AudioLines,
  Captions,
  Check,
  Film,
  Gauge,
  Keyboard,
  Play,
  Plus,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { formatDuration } from '@/components/ui/effects'
import { VideoPlayer } from '@/components/VideoPlayer'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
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
  const [copied, setCopied] = useState<boolean>(false)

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

  const shareTitle = async (): Promise<void> => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: title.name, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // user cancelled share sheet
    }
  }

  if (!activeVideo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink-950 px-6 text-center text-zinc-400">
        <Film className="h-8 w-8 text-zinc-600" />
        <p>No playable stream is configured for this title yet.</p>
        <Link href="/" className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-ink-950">
          Back to browse
        </Link>
      </div>
    )
  }

  const isSeries = title.seasons.length > 0
  const seasonOf = (videoId: string): number | null =>
    title.seasons.find((season) => season.episodes.some((e) => e.id === videoId))?.seasonNumber ?? null

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ink-950 text-zinc-100">
      {/* Ambient glow from the title artwork */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[90vh] overflow-hidden">
        <img src={title.backdropUrl} alt="" className="h-full w-full scale-125 object-cover opacity-40 blur-[90px] saturate-150" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink-950/30 via-ink-950/70 to-ink-950" />
      </div>

      <div className="relative mx-auto max-w-[1400px] px-3 pt-4 pb-16 sm:px-6 lg:px-10">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 py-2 pr-4 pl-3 text-[13px] text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Browse
          </Link>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="hidden items-center gap-1.5 text-zinc-500 md:flex">
              <Keyboard className="h-3.5 w-3.5" />
              <kbd className="rounded border border-white/10 px-1 font-mono">Space</kbd> play
              <kbd className="rounded border border-white/10 px-1 font-mono">J</kbd>
              <kbd className="rounded border border-white/10 px-1 font-mono">L</kbd> seek
              <kbd className="rounded border border-white/10 px-1 font-mono">C</kbd> captions
              <kbd className="rounded border border-white/10 px-1 font-mono">F</kbd> fullscreen
            </span>
            <span className="rounded-full border border-white/10 bg-black/30 px-2.5 py-1 font-mono tracking-wider text-zinc-400 backdrop-blur-md">
              {userTier}
            </span>
          </div>
        </div>

        <VideoPlayer
          key={activeVideo.id}
          videoId={activeVideo.id}
          titleId={title.id}
          titleName={title.name}
          episodeLabel={isSeries ? activeVideo.name : undefined}
          posterUrl={activeVideo.thumbnailUrl || title.backdropUrl}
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

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
          <section className="animate-fade-up min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-zinc-400">
              {title.matchScore > 0 && <span className="font-semibold text-emerald-400">{title.matchScore}% match</span>}
              <span>{title.releaseYear}</span>
              <span className="rounded border border-white/25 px-1.5 text-[11px] font-semibold text-zinc-200">
                {formatMaturityBadge(title.maturityRating)}
              </span>
              <span>{formatRuntime(title.runtimeSeconds)}</span>
              {title.requiredTier !== 'FREE' && (
                <span className="rounded-full border border-gold-500/40 bg-gold-500/10 px-2 font-mono text-[10px] tracking-wider text-gold-300">
                  {title.requiredTier}
                </span>
              )}
            </div>

            <h1 className="font-display mt-3 text-4xl leading-[1.02] font-semibold tracking-tight text-white md:text-5xl">
              {title.name}
            </h1>
            {title.tagline && <p className="font-display mt-2 text-lg text-gold-300/90 italic">{title.tagline}</p>}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleWatchlist()}
                aria-pressed={inWatchlist}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition ${
                  inWatchlist
                    ? 'border-gold-500/50 bg-gold-500/10 text-gold-300'
                    : 'border-white/15 bg-white/[0.04] text-white hover:border-white/35'
                }`}
              >
                {inWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {inWatchlist ? 'In My List' : 'My List'}
              </button>
              <div className="flex items-center rounded-full border border-white/15 bg-white/[0.04] p-1">
                <button
                  type="button"
                  onClick={() => void sendReaction(reaction === 'LIKE' ? null : 'LIKE')}
                  aria-label="Like title"
                  aria-pressed={reaction === 'LIKE'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    reaction === 'LIKE' ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void sendReaction(reaction === 'DISLIKE' ? null : 'DISLIKE')}
                  aria-label="Dislike title"
                  aria-pressed={reaction === 'DISLIKE'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    reaction === 'DISLIKE' ? 'bg-rose-500/20 text-rose-300' : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => void shareTitle()}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-white transition hover:border-white/35"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
                {copied ? 'Link copied' : 'Share'}
              </button>
            </div>

            <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-zinc-300">{title.synopsis}</p>

            <dl className="mt-6 grid max-w-3xl gap-4 border-t border-white/[0.07] pt-6 text-[13px] sm:grid-cols-3">
              <div>
                <dt className="text-zinc-500">Director</dt>
                <dd className="mt-1 text-zinc-100">{title.director}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Cast</dt>
                <dd className="mt-1 text-zinc-100">{title.cast.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Genres</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {title.genres.map((g) => (
                    <span key={g} className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[12px] text-zinc-200">
                      {g}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </section>

          <aside className="animate-fade-up space-y-4" style={{ animationDelay: '120ms' }}>
            {isSeries ? (
              <div className="glass rounded-3xl p-3">
                <div className="flex items-baseline justify-between px-2 pt-1 pb-3">
                  <h2 className="text-[15px] font-semibold text-white">Episodes</h2>
                  <span className="text-[12px] text-zinc-500">
                    {activeIndex + 1} of {allVideos.length}
                  </span>
                </div>
                <ol className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
                  {allVideos.map((ep) => {
                    const isCurrent = ep.id === activeVideo.id
                    const pct =
                      ep.progressSeconds && ep.durationSeconds
                        ? Math.min(100, (ep.progressSeconds / ep.durationSeconds) * 100)
                        : 0
                    return (
                      <li key={ep.id}>
                        <Link
                          href={`/watch/${title.slug}?video=${encodeURIComponent(ep.slug)}`}
                          aria-current={isCurrent ? 'true' : undefined}
                          className={`group flex items-center gap-3 rounded-2xl p-2 transition ${
                            isCurrent ? 'bg-gold-500/[0.12] ring-1 ring-gold-500/40' : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-ink-800">
                            <img src={ep.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                            <span
                              className={`absolute inset-0 flex items-center justify-center bg-black/40 transition ${
                                isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {isCurrent ? (
                                <span className="flex items-end gap-0.5" aria-label="Now playing">
                                  <span className="h-3 w-1 animate-pulse rounded-sm bg-gold-300" />
                                  <span className="h-4 w-1 animate-pulse rounded-sm bg-gold-300 [animation-delay:150ms]" />
                                  <span className="h-2.5 w-1 animate-pulse rounded-sm bg-gold-300 [animation-delay:300ms]" />
                                </span>
                              ) : (
                                <Play className="h-5 w-5 fill-white text-white" />
                              )}
                            </span>
                            {pct > 0 && (
                              <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                                <span className="block h-full bg-gold-400" style={{ width: `${pct}%` }} />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            {seasonOf(ep.id) !== null && (
                              <p className="font-mono text-[10px] tracking-wider text-zinc-500">Season {seasonOf(ep.id)}</p>
                            )}
                            <p className={`truncate text-[13px] font-medium ${isCurrent ? 'text-gold-200' : 'text-white'}`}>{ep.name}</p>
                            <p className="font-mono text-[11px] text-zinc-500">{formatDuration(ep.durationSeconds)}</p>
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              </div>
            ) : null}

            <div className="glass rounded-3xl p-5">
              <h2 className="text-[11px] font-semibold tracking-[0.18em] text-zinc-500 uppercase">Stream</h2>
              <ul className="mt-4 space-y-4 text-[13px]">
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-gold-300">
                    <Gauge className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-zinc-400">Adaptive quality</p>
                    <p className="mt-0.5 flex flex-wrap gap-1">
                      {activeVideo.qualities.map((q) => (
                        <span key={q} className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-zinc-100">
                          {q}
                        </span>
                      ))}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-gold-300">
                    <AudioLines className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-zinc-400">Audio</p>
                    <p className="mt-0.5 text-zinc-100">
                      {activeVideo.audioTracks.map((a) => a.label).join(' · ') || 'Original'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-gold-300">
                    <Captions className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-zinc-400">Subtitles</p>
                    <p className="mt-0.5 text-zinc-100">
                      {activeVideo.subtitleTracks.map((s) => s.label).join(' · ') || 'None'}
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
