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
    el.scrollBy({ left: dir * 600, behavior: 'smooth' })
  }

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[#f8f6f1] md:text-[26px]">
            {heading}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-[#98a0b3]">{subtitle}</p>}
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${heading} left`}
            className="rounded-full border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition duration-300 hover:border-[#e6c27a]/45 hover:text-[#f3d799]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${heading} right`}
            className="rounded-full border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition duration-300 hover:border-[#e6c27a]/45 hover:text-[#f3d799]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div ref={scrollerRef} className="no-scrollbar flex gap-5 overflow-x-auto pt-1 pb-3">
        {items.map((item, idx) => {
          const progressPct =
            item.progressDuration > 0
              ? Math.min(100, Math.round((item.progressSeconds / item.progressDuration) * 100))
              : 0

          return (
            <article
              key={item.id}
              className="group relative w-68 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0c0e17] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition duration-500 ease-royal hover:-translate-y-1.5 hover:border-[#e6c27a]/45 hover:shadow-[0_20px_50px_rgba(230,194,122,0.12)] md:w-76"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                <img
                  src={variant === 'continue' ? item.backdropUrl : item.posterUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition duration-700 ease-royal group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e17] via-black/15 to-transparent" />

                {variant === 'ranked' && (
                  <span className="font-display absolute top-3 left-3 flex h-8 w-8 items-center justify-center rounded-xl border border-[#e6c27a]/40 bg-[#05060b]/85 text-sm font-bold text-[#f3d799] backdrop-blur-md">
                    {item.trendingRank ?? idx + 1}
                  </span>
                )}

                {item.requiredTier !== 'FREE' && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-[#e6c27a]/40 bg-[#05060b]/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#f3d799] backdrop-blur-md">
                    <Crown className="h-2.5 w-2.5" />
                    {item.requiredTier}
                  </span>
                )}

                <div className="absolute right-3 bottom-3 flex items-center gap-2 opacity-0 transition duration-300 ease-royal group-hover:opacity-100">
                  <Link
                    href={`/watch/${item.slug}`}
                    aria-label={`Play ${item.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f3d799] to-[#c99b44] text-[#07080d] shadow-lg transition hover:scale-105"
                  >
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void onToggleWatchlist(item.id)}
                    aria-label={item.inWatchlist ? 'Remove from My List' : 'Add to My List'}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#05060b]/80 text-white backdrop-blur-md transition hover:border-[#e6c27a]"
                  >
                    {item.inWatchlist ? (
                      <Check className="h-4 w-4 text-[#e6c27a]" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {variant === 'continue' && progressPct > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                    <div
                      style={{ width: `${progressPct}%` }}
                      className="h-full bg-gradient-to-r from-[#f3d799] to-[#c99b44]"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="block w-full p-4 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-[#f8f6f1] transition group-hover:text-[#f3d799]">
                    {item.name}
                  </h3>
                  <span className="shrink-0 rounded-md border border-white/15 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {formatMaturityBadge(item.maturityRating)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-[#98a0b3]">{item.genres.join(' · ')}</p>
                <div className="mt-2.5 flex items-center gap-2.5 text-[11px] text-slate-400">
                  <span className="font-medium text-emerald-300">{item.matchScore}% match</span>
                  {item.hasMultiAudio && (
                    <span className="inline-flex items-center gap-1 text-[#e6c27a]">
                      <Languages className="h-3 w-3" />
                      Multi-Audio
                    </span>
                  )}
                  {item.hasCaptions && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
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
