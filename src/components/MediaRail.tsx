'use client'

import Link from 'next/link'
import { useRef } from 'react'
import {
  Captions,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Languages,
  Play,
  Plus,
} from 'lucide-react'
import { formatMaturityBadge } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export interface MediaRailProps {
  heading: string
  subtitle?: string
  items: TitleCardData[]
  variant?: 'standard' | 'ranked' | 'continue'
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

export const MediaRail = ({
  heading,
  subtitle,
  items,
  variant = 'standard',
  onOpenDetail,
  onToggleWatchlist,
}: MediaRailProps) => {
  const scrollerRef = useRef<HTMLDivElement>(null)

  if (items.length === 0) return null

  const scrollBy = (dir: -1 | 1): void => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: dir * 560, behavior: 'smooth' })
  }

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white md:text-xl">{heading}</h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${heading} left`}
            className="rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-white/25 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${heading} right`}
            className="rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-white/25 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2"
      >
        {items.map((item, idx) => {
          const progressPct =
            item.progressDuration > 0
              ? Math.min(100, Math.round((item.progressSeconds / item.progressDuration) * 100))
              : 0

          return (
            <article
              key={item.id}
              className="group relative w-64 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#10121a] transition duration-300 hover:-translate-y-1 hover:border-amber-400/40 md:w-72"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                <img
                  src={variant === 'continue' ? item.backdropUrl : item.posterUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#10121a] via-black/20 to-transparent" />

                {variant === 'ranked' && (
                  <span className="absolute top-2.5 left-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-black/80 font-mono text-xs font-bold text-amber-400 ring-1 ring-amber-400/40">
                    #{item.trendingRank ?? idx + 1}
                  </span>
                )}

                {item.requiredTier !== 'FREE' && (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-400/40 backdrop-blur-md">
                    <Crown className="h-2.5 w-2.5" />
                    {item.requiredTier}
                  </span>
                )}

                <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5 opacity-0 transition group-hover:opacity-100">
                  <Link
                    href={`/watch/${item.slug}`}
                    aria-label={`Play ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-slate-950 shadow-lg hover:bg-amber-400"
                  >
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void onToggleWatchlist(item.id)}
                    aria-label={item.inWatchlist ? 'Remove from My List' : 'Add to My List'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white hover:border-amber-400"
                  >
                    {item.inWatchlist ? (
                      <Check className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {variant === 'continue' && progressPct > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                    <div
                      style={{ width: `${progressPct}%` }}
                      className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="block w-full p-3.5 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-white group-hover:text-amber-300">
                    {item.name}
                  </h3>
                  <span className="shrink-0 rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {formatMaturityBadge(item.maturityRating)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-slate-400">{item.genres.join(' · ')}</p>
                <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="text-emerald-400 font-medium">{item.matchScore}% match</span>
                  {item.hasMultiAudio && (
                    <span className="inline-flex items-center gap-0.5 text-amber-300">
                      <Languages className="h-3 w-3" />
                      Multi-Audio
                    </span>
                  )}
                  {item.hasCaptions && (
                    <span className="inline-flex items-center gap-0.5">
                      <Captions className="h-3 w-3" />
                      CC
                    </span>
                  )}
                </div>
              </button>
            </article>
          )
        })}
      </div>
    </section>
  )
}
