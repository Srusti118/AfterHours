'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Info, Lock, Play, Plus, Star } from 'lucide-react'
import { Reveal, formatRating } from '@/components/ui/effects'
import { formatRuntime } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export type RailVariant = 'poster' | 'ranked' | 'continue' | 'landscape'

export interface MediaRailProps {
  heading: string
  subtitle?: string
  items: TitleCardData[]
  variant?: RailVariant
  layout?: 'rail' | 'grid'
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

/* ---------------------------------------------------------------- helpers */

const Meta = ({ item }: { item: TitleCardData }) => (
  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-zinc-400 lg:text-[14px]">
    <span>{item.releaseYear}</span>
    <span className="h-3 w-px bg-zinc-700" />
    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
    <span className="text-zinc-300">{formatRating(item.matchScore)}</span>
    <span className="h-3 w-px bg-zinc-700" />
    <span>{formatRuntime(item.runtimeSeconds)}</span>
  </p>
)

const TierBadge = ({ item }: { item: TitleCardData }) =>
  item.requiredTier === 'FREE' ? null : (
    <span
      className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold tracking-wider shadow ${
        item.requiredTier === 'CINEMA' ? 'bg-brand-500 text-white' : 'bg-white/90 text-ink-950'
      }`}
    >
      <Lock className="h-2.5 w-2.5" />
      {item.requiredTier}
    </span>
  )

interface CardProps {
  item: TitleCardData
  rank?: number
  fluid?: boolean
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

const HoverActions = ({ item, onOpenDetail, onToggleWatchlist }: CardProps) => (
  <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/45 opacity-0 transition duration-300 group-focus-within/card:opacity-100 group-hover/card:opacity-100">
    <Link
      href={`/watch/${item.slug}`}
      aria-label={`Play ${item.name}`}
      className="btn-brand flex h-14 w-14 scale-75 items-center justify-center rounded-full transition duration-300 group-hover/card:scale-100"
    >
      <Play className="ml-0.5 h-6 w-6 fill-current" />
    </Link>
    <button
      type="button"
      onClick={() => void onToggleWatchlist(item.id)}
      aria-label={item.inWatchlist ? `Remove ${item.name} from My List` : `Add ${item.name} to My List`}
      className={`flex h-11 w-11 scale-75 items-center justify-center rounded-full border-2 bg-black/50 transition delay-75 duration-300 group-hover/card:scale-100 ${
        item.inWatchlist ? 'border-brand-500 text-brand-400' : 'border-white/60 text-white hover:border-white'
      }`}
    >
      {item.inWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
    </button>
    <button
      type="button"
      onClick={() => onOpenDetail(item)}
      aria-label={`More about ${item.name}`}
      className="flex h-11 w-11 scale-75 items-center justify-center rounded-full border-2 border-white/60 bg-black/50 text-white transition delay-100 duration-300 group-hover/card:scale-100 hover:border-white"
    >
      <Info className="h-4 w-4" />
    </button>
  </div>
)

/* ------------------------------------------------------------------ cards */

/** Portrait key-art card (Trending, Films, search results). */
export const PosterCard = ({ item, rank, fluid, onOpenDetail, onToggleWatchlist }: CardProps) => (
  <article
    className={`group/card relative shrink-0 snap-start ${
      fluid ? 'w-full' : rank !== undefined ? 'w-[64vw] sm:w-[clamp(270px,22vw,400px)]' : 'w-[42vw] sm:w-[clamp(190px,16vw,290px)]'
    }`}
  >
    <div className="flex items-end">
      {rank !== undefined && (
        <span
          aria-hidden="true"
          className="rank-numeral font-display relative z-0 -mr-3 shrink-0 text-[9rem] leading-[0.72] select-none sm:text-[clamp(10rem,11vw,15rem)]"
        >
          {rank}
        </span>
      )}
      <div className="relative z-10 aspect-[2/3] w-full overflow-hidden rounded-lg bg-ink-800 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.06] transition duration-500 ease-cinema group-hover/card:-translate-y-1.5 group-hover/card:shadow-[0_24px_50px_-18px_rgba(255,106,26,0.45)] group-hover/card:ring-brand-500/70">
        <img
          src={item.posterUrl}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 ease-cinema group-hover/card:scale-105"
        />
        <div className="pointer-events-none absolute top-2 right-2 z-20">
          <TierBadge item={item} />
        </div>
        <HoverActions item={item} onOpenDetail={onOpenDetail} onToggleWatchlist={onToggleWatchlist} />
      </div>
    </div>
    <button type="button" onClick={() => onOpenDetail(item)} className={`mt-3 block w-full text-left ${rank !== undefined ? 'pl-16 sm:pl-[clamp(4.5rem,5.5vw,7rem)]' : ''}`}>
      <h3 className="text-[16px] leading-snug font-semibold text-balance break-words text-white transition group-hover/card:text-brand-400 lg:text-[18px]">
        {item.name}
      </h3>
      <Meta item={item} />
    </button>
  </article>
)

/** Landscape card with title lettering (Originals, Continue Watching). */
export const LandscapeCard = ({
  item,
  fluid,
  progress = false,
  onOpenDetail,
  onToggleWatchlist,
}: CardProps & { progress?: boolean }) => {
  const pct =
    item.progressDuration > 0 ? Math.min(100, Math.round((item.progressSeconds / item.progressDuration) * 100)) : 0
  return (
    <article className={`group/card relative shrink-0 snap-start ${fluid ? 'w-full' : 'w-[80vw] sm:w-[clamp(300px,26vw,480px)]'}`}>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-ink-800 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.06] transition duration-500 ease-cinema group-hover/card:-translate-y-1.5 group-hover/card:shadow-[0_24px_50px_-18px_rgba(255,106,26,0.45)] group-hover/card:ring-brand-500/70">
        <img
          src={item.backdropUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 ease-cinema group-hover/card:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center px-3 pb-3">
          <span className="font-display px-1 pt-1 text-center text-[clamp(28px,2.4vw,46px)] leading-[0.95] text-balance text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]">
            {item.name.toUpperCase()}
          </span>
        </div>
        <div className="pointer-events-none absolute top-2 right-2 z-20">
          <TierBadge item={item} />
        </div>
        <HoverActions item={item} onOpenDetail={onOpenDetail} onToggleWatchlist={onToggleWatchlist} />
        {progress && (
          <div className="absolute inset-x-0 bottom-0 z-20 h-[6px] bg-zinc-700/80">
            <div style={{ width: `${Math.max(pct, 4)}%` }} className="h-full bg-brand-500" />
          </div>
        )}
      </div>
      <button type="button" onClick={() => onOpenDetail(item)} className="mt-3 block w-full text-left">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <h3 className="text-[16px] leading-snug font-semibold text-balance break-words text-white transition group-hover/card:text-brand-400 lg:text-[18px]">
            {item.name}
          </h3>
          {progress && <span className="shrink-0 text-[13px] text-zinc-400 lg:text-[14px]">{pct}% complete</span>}
        </div>
        {progress ? (
          <p className="mt-1 text-[13px] text-zinc-400 lg:text-[14px]">
            {item.type === 'SERIES' ? 'Series · ' : ''}
            {formatRuntime(Math.max(0, item.progressDuration - item.progressSeconds))} left
          </p>
        ) : (
          <Meta item={item} />
        )}
      </button>
    </article>
  )
}

/* -------------------------------------------------------------- MediaRail */

export const MediaRail = ({
  heading,
  subtitle,
  items,
  variant = 'poster',
  layout = 'rail',
  onOpenDetail,
  onToggleWatchlist,
}: MediaRailProps) => {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState<boolean>(false)
  const [canNext, setCanNext] = useState<boolean>(false)

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanPrev(el.scrollLeft > 8)
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }, [])

  useEffect(() => {
    if (layout !== 'rail') return
    const el = scrollerRef.current
    if (!el) return
    const frame = requestAnimationFrame(updateArrows)
    el.addEventListener('scroll', updateArrows, { passive: true })
    window.addEventListener('resize', updateArrows)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', updateArrows)
      window.removeEventListener('resize', updateArrows)
    }
  }, [items.length, layout, updateArrows])

  if (items.length === 0) return null

  const scrollBy = (dir: -1 | 1): void => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  const renderCard = (item: TitleCardData, idx: number, fluid = false) => {
    const common = { item, fluid, onOpenDetail, onToggleWatchlist }
    if (variant === 'continue') return <LandscapeCard key={item.id} {...common} progress />
    if (variant === 'landscape') return <LandscapeCard key={item.id} {...common} />
    if (variant === 'ranked') return <PosterCard key={item.id} {...common} rank={idx + 1} />
    return <PosterCard key={item.id} {...common} />
  }

  const header = (
    <div className="mb-4 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-14">
      <div className="min-w-0">
        <h2 className="text-[21px] font-bold tracking-tight text-white sm:text-[26px] lg:text-[30px]">{heading}</h2>
        {subtitle && <p className="mt-1 text-[14px] text-zinc-400 lg:text-[15px]">{subtitle}</p>}
      </div>
      {layout === 'rail' && (canPrev || canNext) && (
        <div className="hidden items-center gap-1 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            disabled={!canPrev}
            aria-label={`Scroll ${heading} left`}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/10 disabled:text-zinc-600 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            disabled={!canNext}
            aria-label={`Scroll ${heading} right`}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/10 disabled:text-zinc-600 disabled:hover:bg-transparent"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  )

  if (layout === 'grid') {
    const gridCols =
      variant === 'continue' || variant === 'landscape'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'
    return (
      <section aria-label={heading}>
        {header}
        <div className={`grid gap-x-4 gap-y-9 px-4 sm:gap-x-6 sm:px-6 lg:px-14 ${gridCols}`}>
          {items.map((item, idx) => (
            <Reveal key={item.id} delayMs={Math.min(idx, 10) * 40}>
              {renderCard(item, idx, true)}
            </Reveal>
          ))}
        </div>
      </section>
    )
  }

  return (
    <Reveal>
      <section aria-label={heading} className="group/rail relative">
        {header}
        <div className="relative">
          <div
            ref={scrollerRef}
            className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-4 sm:scroll-px-6 sm:gap-5 sm:px-6 lg:scroll-px-14 lg:gap-6 lg:px-14"
          >
            {items.map((item, idx) => renderCard(item, idx))}
          </div>
          {canPrev && (
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label={`Scroll ${heading} left`}
              tabIndex={-1}
              className="absolute top-2 bottom-16 left-0 z-20 hidden w-12 items-center justify-center bg-gradient-to-r from-ink-950/95 to-transparent text-white opacity-0 transition-opacity duration-300 group-hover/rail:opacity-100 sm:flex"
            >
              <ChevronLeft className="h-8 w-8" />
            </button>
          )}
          {canNext && (
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label={`Scroll ${heading} right`}
              tabIndex={-1}
              className="absolute top-2 right-0 bottom-16 z-20 hidden w-12 items-center justify-center bg-gradient-to-l from-ink-950/95 to-transparent text-white opacity-0 transition-opacity duration-300 group-hover/rail:opacity-100 sm:flex"
            >
              <ChevronRight className="h-8 w-8" />
            </button>
          )}
        </div>
      </section>
    </Reveal>
  )
}
