'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Info, Languages, Lock, Play, Plus } from 'lucide-react'
import { Reveal, useTilt } from '@/components/ui/effects'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export type RailVariant = 'standard' | 'ranked' | 'continue'

export interface MediaRailProps {
  heading: string
  subtitle?: string
  eyebrow?: string
  items: TitleCardData[]
  variant?: RailVariant
  layout?: 'rail' | 'grid'
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

/* --------------------------------------------------------------- TitleCard */

interface TitleCardProps {
  item: TitleCardData
  variant: RailVariant
  rank?: number
  fluid?: boolean
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

export const TitleCard = ({
  item,
  variant,
  rank,
  fluid = false,
  onOpenDetail,
  onToggleWatchlist,
}: TitleCardProps) => {
  const { ref: tiltRef, style: tiltStyle, onMouseMove: onTiltMove, onMouseLeave: onTiltLeave } = useTilt(6)
  const isContinue = variant === 'continue'
  const progressPct =
    item.progressDuration > 0
      ? Math.min(100, Math.round((item.progressSeconds / item.progressDuration) * 100))
      : 0
  const remaining = Math.max(0, item.progressDuration - item.progressSeconds)

  const widthCls = fluid
    ? 'w-full'
    : variant === 'ranked'
      ? 'w-[82vw] max-w-[400px] sm:w-[380px]'
      : isContinue
        ? 'w-[78vw] max-w-[380px] sm:w-[360px]'
        : 'w-[68vw] max-w-[320px] sm:w-[300px]'

  return (
    <article className={`group/card relative shrink-0 snap-start ${widthCls}`}>
      <div className={variant === 'ranked' ? 'flex items-end' : ''}>
        {variant === 'ranked' && (
          <span
            aria-hidden="true"
            className="rank-numeral font-display relative z-0 -mr-3 shrink-0 text-[8.5rem] leading-[0.72] font-bold tracking-tighter select-none sm:text-[10.5rem]"
          >
            {rank}
          </span>
        )}

        <div
          ref={tiltRef}
          data-ranked={variant === 'ranked' ? '' : undefined}
          onMouseMove={onTiltMove}
          onMouseLeave={onTiltLeave}
          style={tiltStyle}
          className="relative z-10 aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-ink-800 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)] transition-[transform,box-shadow,border-color] duration-500 ease-cinema will-change-transform group-hover/card:border-white/25 group-hover/card:shadow-[0_30px_60px_-20px_rgba(0,0,0,0.95),0_0_0_1px_rgba(217,169,78,0.15)]"
        >
          <button
            type="button"
            onClick={() => onOpenDetail(item)}
            aria-label={`Details for ${item.name}`}
            className="absolute inset-0 z-0 h-full w-full"
          >
            <img
              src={isContinue ? item.backdropUrl : item.posterUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 ease-cinema group-hover/card:scale-[1.06]"
            />
          </button>

          {/* Glare following the pointer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
            style={{
              background:
                'radial-gradient(500px circle at var(--glare-x, 50%) var(--glare-y, 50%), rgba(255,255,255,0.12), transparent 45%)',
            }}
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent" />

          {/* Badges */}
          <div className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
            <div className="flex gap-1.5">
              {item.type === 'SERIES' && (
                <span className="rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-md">
                  Series
                </span>
              )}
              {item.hasMultiAudio && (
                <span className="flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-md">
                  <Languages className="h-3 w-3" /> Dubs
                </span>
              )}
            </div>
            {item.requiredTier !== 'FREE' && (
              <span
                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider backdrop-blur-md ${
                  item.requiredTier === 'CINEMA'
                    ? 'bg-gold-500/90 text-ink-950'
                    : 'bg-sky-400/85 text-ink-950'
                }`}
              >
                <Lock className="h-2.5 w-2.5" />
                {item.requiredTier}
              </span>
            )}
          </div>

          {/* Title + meta */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5">
            <h3 className="font-display line-clamp-1 text-xl leading-tight font-semibold text-white drop-shadow-lg sm:text-[22px]">
              {item.name}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-300 transition-all duration-500 ease-cinema">
              {isContinue ? (
                <span>{remaining > 0 ? `${formatRuntime(remaining)} left` : 'Finish watching'}</span>
              ) : (
                <>
                  {item.matchScore > 0 && (
                    <span className="font-semibold text-emerald-400">{item.matchScore}%</span>
                  )}
                  <span>{item.releaseYear}</span>
                  <span className="rounded border border-white/25 px-1 text-[10px] leading-4">
                    {formatMaturityBadge(item.maturityRating)}
                  </span>
                  <span className="truncate">{item.genres.slice(0, 2).join(' · ')}</span>
                </>
              )}
            </div>
          </div>

          {/* Hover actions */}
          <div className="absolute right-3 bottom-3 z-10 flex translate-y-2 items-center gap-1.5 opacity-0 transition duration-300 ease-cinema group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100 group-hover/card:translate-y-0 group-hover/card:opacity-100">
            <button
              type="button"
              onClick={() => void onToggleWatchlist(item.id)}
              aria-label={item.inWatchlist ? `Remove ${item.name} from My List` : `Add ${item.name} to My List`}
              className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition hover:scale-110 ${
                item.inWatchlist
                  ? 'border-gold-400/70 bg-gold-500/20 text-gold-300'
                  : 'border-white/30 bg-black/60 text-white hover:border-white'
              }`}
            >
              {item.inWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              aria-label={`More about ${item.name}`}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/60 text-white backdrop-blur-md transition hover:scale-110 hover:border-white sm:flex"
            >
              <Info className="h-4 w-4" />
            </button>
            <Link
              href={`/watch/${item.slug}`}
              aria-label={`Play ${item.name}`}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-950 shadow-[0_6px_24px_-4px_rgba(255,255,255,0.6)] transition hover:scale-110 hover:bg-gold-300"
            >
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </Link>
          </div>

          {isContinue && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-gold-500 to-gold-300 shadow-[0_0_12px_rgba(233,190,106,0.8)]"
              />
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

/* ---------------------------------------------------------------- MediaRail */

export const MediaRail = ({
  heading,
  subtitle,
  eyebrow,
  items,
  variant = 'standard',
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
    updateArrows()
    const el = scrollerRef.current
    if (!el) return
    el.addEventListener('scroll', updateArrows, { passive: true })
    window.addEventListener('resize', updateArrows)
    return () => {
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

  const header = (
    <div className="mb-4 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-12">
      <div>
        {eyebrow && (
          <p className="mb-1 font-mono text-[10px] tracking-[0.22em] text-gold-400/90 uppercase">{eyebrow}</p>
        )}
        <h2 className="text-lg font-semibold tracking-tight text-white sm:text-xl md:text-2xl">{heading}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-zinc-500">{subtitle}</p>}
      </div>
      {layout === 'rail' && (canPrev || canNext) && (
        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            disabled={!canPrev}
            aria-label={`Scroll ${heading} left`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            disabled={!canNext}
            aria-label={`Scroll ${heading} right`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-white/30 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )

  if (layout === 'grid') {
    return (
      <section aria-label={heading}>
        {header}
        <div className="grid grid-cols-1 gap-x-5 gap-y-7 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-12 2xl:grid-cols-4">
          {items.map((item, idx) => (
            <Reveal key={item.id} delayMs={Math.min(idx, 8) * 50}>
              <TitleCard
                item={item}
                variant={variant}
                fluid
                onOpenDetail={onOpenDetail}
                onToggleWatchlist={onToggleWatchlist}
              />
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
            className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6 sm:scroll-px-6 sm:gap-5 sm:px-6 lg:scroll-px-12 lg:px-12"
          >
            {items.map((item, idx) => (
              <TitleCard
                key={item.id}
                item={item}
                variant={variant}
                rank={item.trendingRank ?? idx + 1}
                onOpenDetail={onOpenDetail}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
          </div>

          {/* Edge paddles */}
          {canPrev && (
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label={`Scroll ${heading} left`}
              tabIndex={-1}
              className="absolute top-2 bottom-6 left-0 z-20 hidden w-12 items-center justify-center bg-gradient-to-r from-ink-950 to-transparent text-white opacity-0 transition-opacity duration-300 group-hover/rail:opacity-100 sm:flex lg:w-16"
            >
              <ChevronLeft className="h-7 w-7 drop-shadow-lg" />
            </button>
          )}
          {canNext && (
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label={`Scroll ${heading} right`}
              tabIndex={-1}
              className="absolute top-2 right-0 bottom-6 z-20 hidden w-12 items-center justify-center bg-gradient-to-l from-ink-950 to-transparent text-white opacity-0 transition-opacity duration-300 group-hover/rail:opacity-100 sm:flex lg:w-16"
            >
              <ChevronRight className="h-7 w-7 drop-shadow-lg" />
            </button>
          )}
        </div>
      </section>
    </Reveal>
  )
}
