'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { Check, ChevronLeft, ChevronRight, Play, Plus } from 'lucide-react'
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
    el.scrollBy({ left: dir * 520, behavior: 'smooth' })
  }

  const isContinue = variant === 'continue'

  return (
    <section className="space-y-3.5">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-white md:text-lg">
            {heading}
          </h2>
          {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${heading} left`}
            className="rounded-md border border-white/10 p-1.5 text-zinc-400 transition hover:border-white/25 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${heading} right`}
            className="rounded-md border border-white/10 p-1.5 text-zinc-400 transition hover:border-white/25 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div ref={scrollerRef} className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
        {items.map((item, idx) => {
          const progressPct =
            item.progressDuration > 0
              ? Math.min(100, Math.round((item.progressSeconds / item.progressDuration) * 100))
              : 0

          return (
            <article
              key={item.id}
              className={`group shrink-0 ${isContinue ? 'w-68 md:w-76' : 'w-42 md:w-48'}`}
            >
              <div
                className={`relative overflow-hidden rounded-md border border-white/[0.08] bg-[#111115] transition duration-300 ease-cinema group-hover:border-white/25 ${
                  isContinue ? 'aspect-video' : 'aspect-[2/3]'
                }`}
              >
                <img
                  src={isContinue ? item.backdropUrl : item.posterUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition duration-500 ease-cinema group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80" />

                {variant === 'ranked' && (
                  <span className="absolute top-2 left-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100">
                    {item.trendingRank ?? idx + 1}
                  </span>
                )}

                {item.requiredTier !== 'FREE' && (
                  <span className="absolute top-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-[#d9a94e]">
                    {item.requiredTier}
                  </span>
                )}

                <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5 opacity-0 transition duration-200 group-hover:opacity-100">
                  <Link
                    href={`/watch/${item.slug}`}
                    aria-label={`Play ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-zinc-950 shadow transition hover:scale-105"
                  >
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void onToggleWatchlist(item.id)}
                    aria-label={item.inWatchlist ? 'Remove from My List' : 'Add to My List'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white transition hover:border-white"
                  >
                    {item.inWatchlist ? (
                      <Check className="h-3.5 w-3.5 text-[#d9a94e]" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {isContinue && progressPct > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/20">
                    <div
                      style={{ width: `${progressPct}%` }}
                      className="h-full bg-[#d9a94e]"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="mt-2 block w-full text-left"
              >
                <h3 className="truncate text-xs font-medium text-zinc-100 transition group-hover:text-white">
                  {item.name}
                </h3>
                <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                  {item.releaseYear} · {formatMaturityBadge(item.maturityRating)} ·{' '}
                  {item.genres[0] ?? item.type}
                </p>
              </button>
            </article>
          )
        })}
      </div>
    </section>
  )
}
