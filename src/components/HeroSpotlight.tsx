'use client'

import Link from 'next/link'
import { Check, Info, Play, Plus } from 'lucide-react'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export interface HeroSpotlightProps {
  title: TitleCardData
  onOpenDetail: (title: TitleCardData) => void
  onToggleWatchlist: (titleId: string) => Promise<void>
}

export const HeroSpotlight = ({
  title,
  onOpenDetail,
  onToggleWatchlist,
}: HeroSpotlightProps) => {
  return (
    <section className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#0d0d11]">
      <div className="relative aspect-[16/9] max-h-[540px] w-full">
        <img
          src={title.backdropUrl}
          alt={title.name}
          className="h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-transparent to-[#09090b]/30" />

        <div className="absolute inset-x-0 bottom-0 p-6 md:max-w-2xl md:p-12">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#d9a94e]">
            Featured · {title.releaseYear} · {formatMaturityBadge(title.maturityRating)} ·{' '}
            {formatRuntime(title.runtimeSeconds)}
          </p>

          <h1 className="font-display mt-2.5 text-3xl font-semibold tracking-tight text-white md:text-5xl">
            {title.name}
          </h1>

          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-zinc-300 md:text-[15px]">
            {title.synopsis}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/watch/${title.slug}`}
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{title.progressSeconds > 2 ? 'Resume' : 'Watch Now'}</span>
            </Link>

            <button
              type="button"
              onClick={() => onOpenDetail(title)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-black/40 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/10"
            >
              <Info className="h-3.5 w-3.5" />
              <span>Details</span>
            </button>

            <button
              type="button"
              onClick={() => void onToggleWatchlist(title.id)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/35"
            >
              {title.inWatchlist ? (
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
          </div>
        </div>
      </div>
    </section>
  )
}
