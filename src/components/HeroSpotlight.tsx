'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Info, Play, Plus, Star } from 'lucide-react'
import { BlurText, formatRating } from '@/components/ui/effects'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export interface HeroSpotlightProps {
  titles: TitleCardData[]
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

const SLIDE_MS = 8000

/** Full-bleed, auto-advancing featured carousel. */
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

  const resumable = title.progressSeconds > 2 && !title.completed
  const eyebrow = `Featured ${title.isFeatured ? 'Original ' : ''}${title.type === 'SERIES' ? 'Series' : 'Film'}`

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="group/hero relative isolate flex min-h-[82svh] w-full flex-col overflow-hidden bg-ink-950 md:min-h-[max(92vh,680px)]"
    >
      {titles.map((t, i) => (
        <div
          key={t.id}
          aria-hidden={i !== safeIndex}
          className={`absolute inset-0 transition-opacity duration-[1200ms] ease-cinema ${
            i === safeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <img
            src={t.backdropUrl}
            alt=""
            className={`h-full w-full object-cover object-[70%_center] ${i === safeIndex ? 'animate-ken-burns' : ''}`}
            fetchPriority={i === 0 ? 'high' : 'low'}
          />
        </div>
      ))}

      <div className="absolute inset-0 bg-gradient-to-r from-ink-950/95 via-ink-950/55 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-black/30" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1920px] flex-1 flex-col justify-end px-4 pt-28 pb-24 sm:px-6 md:pt-32 md:pb-32 lg:px-14">
        <div key={title.id} className="max-w-[min(46rem,60vw)] max-md:max-w-xl">
          <p className="animate-fade-up text-[15px] font-medium text-zinc-200 md:text-[18px] lg:text-[20px]">{eyebrow}</p>

          <h1 className="font-display mt-1.5 pt-1 text-[3.8rem] leading-[0.9] text-balance text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.7)] sm:text-8xl lg:text-[clamp(7rem,8.5vw,11rem)]">
            <BlurText text={title.name.toUpperCase()} delayMs={80} stepMs={90} />
          </h1>

          <div
            className="animate-fade-up mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-zinc-200 md:text-[17px] lg:text-[18px]"
            style={{ animationDelay: '220ms' }}
          >
            {title.genres.slice(0, 3).map((g, i) => (
              <span key={g} className="flex items-center gap-2.5">
                {i > 0 && <span className="h-3.5 w-px bg-zinc-500" />}
                {g}
              </span>
            ))}
            <span className="h-3.5 w-px bg-zinc-500" />
            <span className="flex items-center gap-1 font-semibold text-white">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              {formatRating(title.matchScore)}
            </span>
            <span className="hidden items-center gap-2.5 sm:flex">
              <span className="h-3.5 w-px bg-zinc-500" />
              <span className="rounded border border-white/30 px-2 text-[13px] font-semibold leading-6 text-zinc-100">
                {formatMaturityBadge(title.maturityRating)}
              </span>
              {formatRuntime(title.runtimeSeconds)}
            </span>
          </div>

          <p
            className="animate-fade-up mt-4 max-w-2xl text-[16px] leading-relaxed text-pretty text-zinc-200 md:text-[18px] lg:text-[19px]"
            style={{ animationDelay: '300ms' }}
          >
            {title.tagline ? `${title.tagline} ` : ''}
            <span className="hidden text-zinc-400 sm:inline">{title.synopsis}</span>
          </p>

          <div className="animate-fade-up mt-8 flex items-center gap-2.5 sm:gap-3 lg:gap-4" style={{ animationDelay: '380ms' }}>
            <Link
              href={`/watch/${title.slug}`}
              className="btn-brand inline-flex flex-1 items-center justify-center gap-2.5 rounded-lg px-4 py-3.5 text-[16px] font-semibold whitespace-nowrap sm:flex-none sm:px-7 lg:px-9 lg:py-4 lg:text-[19px] transition duration-300 hover:-translate-y-0.5"
            >
              <Play className="h-5 w-5 fill-current lg:h-6 lg:w-6" />
              {resumable ? 'Resume' : 'Play Now'}
            </Link>
            <button
              type="button"
              onClick={() => onOpenDetail(title)}
              className="inline-flex flex-1 items-center justify-center gap-2.5 rounded-lg bg-zinc-500/40 px-4 py-3.5 text-[16px] font-semibold whitespace-nowrap sm:flex-none sm:px-6 lg:px-8 lg:py-4 lg:text-[19px] text-white backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-zinc-500/55"
            >
              <Info className="h-5 w-5 lg:h-6 lg:w-6" />
              More Info
            </button>
            <button
              type="button"
              onClick={() => void onToggleWatchlist(title.id)}
              aria-label={title.inWatchlist ? 'Remove from My List' : 'Add to My List'}
              aria-pressed={title.inWatchlist}
              className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border-2 backdrop-blur-md lg:h-[60px] lg:w-[60px] transition duration-300 hover:-translate-y-0.5 ${
                title.inWatchlist
                  ? 'border-brand-500 bg-brand-500/20 text-brand-400'
                  : 'border-white/40 bg-black/30 text-white hover:border-white'
              }`}
            >
              {title.inWatchlist ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {count > 1 && (
        <>
          <div
            className="absolute inset-x-0 bottom-8 z-20 flex justify-center gap-2 md:bottom-10"
            role="tablist"
            aria-label="Choose featured title"
          >
            {titles.map((t, i) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={i === safeIndex}
                aria-label={`Show ${t.name}`}
                onClick={() => setIndex(i)}
                className={`relative h-[6px] overflow-hidden rounded-full bg-white/25 transition-all duration-500 ease-cinema hover:bg-white/45 ${
                  i === safeIndex ? 'w-14' : 'w-8'
                }`}
              >
                {i === safeIndex && (
                  <span
                    key={`${t.id}-${paused ? 'p' : 'r'}`}
                    className="absolute inset-0 origin-left rounded-full bg-brand-500"
                    style={{
                      animation: paused ? 'none' : `hero-progress ${SLIDE_MS}ms linear forwards`,
                      transform: paused ? 'scaleX(1)' : undefined,
                    }}
                  />
                )}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous featured title"
            className="absolute top-1/2 left-3 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-md transition group-hover/hero:opacity-100 hover:bg-black/70 lg:flex"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next featured title"
            className="absolute top-1/2 right-3 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-md transition group-hover/hero:opacity-100 hover:bg-black/70 lg:flex"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}
    </section>
  )
}
