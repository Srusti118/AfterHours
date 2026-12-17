'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Captions, Check, ChevronLeft, ChevronRight, Info, Languages, Play, Plus } from 'lucide-react'
import { BlurText } from '@/components/ui/effects'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export interface HeroSpotlightProps {
  titles: TitleCardData[]
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

const SLIDE_MS = 9000

/** Full-bleed, auto-advancing cinematic hero carousel. */
export const HeroSpotlight = ({ titles, onOpenDetail, onToggleWatchlist }: HeroSpotlightProps) => {
  const [index, setIndex] = useState<number>(0)
  const [paused, setPaused] = useState<boolean>(false)
  const count = titles.length
  const safeIndex = count > 0 ? index % count : 0
  const title = titles[safeIndex]

  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (count > 0 ? (i + dir + count) % count : 0)),
    [count],
  )

  useEffect(() => {
    if (paused || count < 2) return
    const timer = setTimeout(() => go(1), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [count, go, paused, safeIndex])

  if (!title) return null

  const progressPct =
    title.progressDuration > 0
      ? Math.min(100, Math.round((title.progressSeconds / title.progressDuration) * 100))
      : 0
  const resumable = title.progressSeconds > 2 && !title.completed

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="grain relative isolate h-[92svh] min-h-[640px] md:min-h-[680px] w-full overflow-hidden bg-ink-950 md:h-[92vh] md:max-h-[900px]"
    >
      {/* Backdrops (cross-fade) */}
      {titles.map((t, i) => (
        <div
          key={t.id}
          aria-hidden={i !== safeIndex}
          className={`absolute inset-0 transition-opacity duration-[1400ms] ease-cinema ${
            i === safeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <img
            src={t.backdropUrl}
            alt=""
            className={`h-full w-full object-cover object-center ${i === safeIndex ? 'animate-ken-burns' : ''}`}
            fetchPriority={i === 0 ? 'high' : 'low'}
          />
        </div>
      ))}

      {/* Cinematic scrims */}
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/70 to-transparent md:via-ink-950/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/10 to-black/40" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />

      {/* Content */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pt-24 pb-36 sm:px-6 md:pb-52 lg:px-12">
        <div key={title.id} className="max-w-2xl">
          <div className="animate-fade-up flex flex-wrap items-center gap-2 text-[11px] font-medium">
            <span className="rounded-full border border-gold-500/40 bg-gold-500/10 px-2.5 py-1 font-mono tracking-[0.18em] text-gold-300 uppercase">
              {title.isFeatured ? 'Featured' : `#${title.trendingRank ?? safeIndex + 1} Trending`}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 tracking-wide text-zinc-200 uppercase backdrop-blur">
              {title.type === 'SERIES' ? 'Series' : 'Film'}
            </span>
            {title.requiredTier !== 'FREE' && (
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-mono tracking-wider text-zinc-300 backdrop-blur">
                {title.requiredTier}
              </span>
            )}
          </div>

          <h1 className="font-display mt-4 line-clamp-3 text-[2.4rem] leading-[0.98] font-semibold tracking-tight text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.6)] sm:text-6xl lg:text-7xl">
            <BlurText text={title.name} delayMs={120} />
          </h1>

          {title.tagline && (
            <p
              className="animate-fade-up mt-3 line-clamp-1 font-display text-lg text-gold-300/90 italic sm:line-clamp-none md:mt-4 md:text-2xl"
              style={{ animationDelay: '260ms' }}
            >
              {title.tagline}
            </p>
          )}

          <div
            className="animate-fade-up mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-zinc-300"
            style={{ animationDelay: '340ms' }}
          >
            {title.matchScore > 0 && (
              <span className="font-semibold text-emerald-400">{title.matchScore}% match</span>
            )}
            <span>{title.releaseYear}</span>
            <span className="rounded border border-white/25 px-1.5 py-px text-[11px] font-semibold text-zinc-100">
              {formatMaturityBadge(title.maturityRating)}
            </span>
            <span>{formatRuntime(title.runtimeSeconds)}</span>
            <span className="hidden text-zinc-500 sm:inline">•</span>
            <span className="hidden sm:inline">{title.genres.slice(0, 3).join(' · ')}</span>
            {title.hasMultiAudio && (
              <span className="inline-flex items-center gap-1 text-zinc-400">
                <Languages className="h-3.5 w-3.5" /> 4 audio
              </span>
            )}
            {title.hasCaptions && (
              <span className="inline-flex items-center gap-1 text-zinc-400">
                <Captions className="h-3.5 w-3.5" /> CC
              </span>
            )}
          </div>

          <p
            className="animate-fade-up mt-4 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-zinc-300/90 sm:line-clamp-3 md:text-base"
            style={{ animationDelay: '420ms' }}
          >
            {title.synopsis}
          </p>

          <div
            className="animate-fade-up mt-7 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '500ms' }}
          >
            <Link
              href={`/watch/${title.slug}`}
              className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-white py-3 pr-7 pl-5 text-sm font-semibold text-ink-950 shadow-[0_10px_40px_-10px_rgba(255,255,255,0.6)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_50px_-10px_rgba(233,190,106,0.8)]"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gold-300/60 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-ink-950 text-white">
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </span>
              <span className="relative">{resumable ? 'Resume' : 'Play now'}</span>
            </Link>

            <button
              type="button"
              onClick={() => onOpenDetail(title)}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/[0.14]"
            >
              <Info className="h-4 w-4" />
              More info
            </button>

            <button
              type="button"
              onClick={() => void onToggleWatchlist(title.id)}
              aria-label={title.inWatchlist ? 'Remove from My List' : 'Add to My List'}
              aria-pressed={title.inWatchlist}
              className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md transition duration-300 hover:-translate-y-0.5 ${
                title.inWatchlist
                  ? 'border-gold-500/60 bg-gold-500/15 text-gold-300'
                  : 'border-white/20 bg-white/[0.08] text-white hover:border-white/40'
              }`}
            >
              {title.inWatchlist ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            </button>
          </div>

          {resumable && progressPct > 0 && (
            <div className="animate-fade-up mt-6 hidden max-w-xs items-center gap-3 sm:flex" style={{ animationDelay: '560ms' }}>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-gold-400" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="font-mono text-[11px] text-zinc-400">{progressPct}% watched</span>
            </div>
          )}
        </div>
      </div>

      {/* Slide controls */}
      {count > 1 && (
        <div className="absolute inset-x-0 bottom-24 z-20 mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 md:bottom-36 lg:px-12">
          <div className="flex flex-1 items-center gap-2" role="tablist" aria-label="Choose featured title">
            {titles.map((t, i) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={i === safeIndex}
                aria-label={`Show ${t.name}`}
                onClick={() => setIndex(i)}
                className={`group relative h-1 overflow-hidden rounded-full bg-white/20 transition-all duration-500 ease-cinema hover:bg-white/35 ${
                  i === safeIndex ? 'w-14 md:w-20' : 'w-6 md:w-8'
                }`}
              >
                {i === safeIndex && (
                  <span
                    key={`${t.id}-${paused ? 'p' : 'r'}`}
                    className="absolute inset-0 origin-left rounded-full bg-gold-400"
                    style={{
                      animation: paused ? 'none' : `hero-progress ${SLIDE_MS}ms linear forwards`,
                      transform: paused ? 'scaleX(1)' : undefined,
                    }}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {titles.map((t, i) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Preview ${t.name}`}
                className={`relative h-14 w-24 overflow-hidden rounded-lg border transition-all duration-500 ease-cinema ${
                  i === safeIndex
                    ? 'scale-105 border-gold-400/80 opacity-100 shadow-[0_0_30px_-6px_rgba(217,169,78,0.7)]'
                    : 'border-white/10 opacity-50 hover:opacity-90'
                }`}
              >
                <img src={t.backdropUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
              </button>
            ))}
            <div className="ml-2 flex gap-1.5">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous featured title"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next featured title"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/10"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
