'use client'

import Link from 'next/link'
import { Captions, Check, Film, Info, Languages, Play, Plus, Sparkles } from 'lucide-react'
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
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0c0e16]">
      <div className="absolute inset-0">
        <img
          src={title.backdropUrl}
          alt={title.name}
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07080d] via-[#07080d]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07080d] via-transparent to-[#07080d]/40" />
      </div>

      <div className="relative z-10 max-w-3xl px-6 py-12 md:px-12 md:py-20">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-amber-300 ring-1 ring-amber-400/40">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AfterHours Interactive Showcase</span>
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-slate-200">
            {title.matchScore}% Match
          </span>
          <span className="rounded-full border border-white/20 px-2.5 py-1 text-slate-300">
            {formatMaturityBadge(title.maturityRating)}
          </span>
          <span className="text-slate-300">{title.releaseYear}</span>
          <span className="text-slate-400">· {formatRuntime(title.runtimeSeconds)}</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-5xl">
          {title.name}
        </h1>
        <p className="mt-2 text-base font-medium text-amber-200/90">{title.tagline}</p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 md:text-base">
          {title.synopsis}
        </p>

        {/* Live Production OTT Capability Pills */}
        <div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-200">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 backdrop-blur-md">
            <Languages className="h-3.5 w-3.5 text-amber-400" />
            <span>4 Audio Languages (EN / ES / FR / HI)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 backdrop-blur-md">
            <Captions className="h-3.5 w-3.5 text-amber-400" />
            <span>WebVTT Closed Captions</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 backdrop-blur-md">
            <Film className="h-3.5 w-3.5 text-amber-400" />
            <span>1080p ABR + Frame Hover Sprites</span>
          </span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href={`/watch/${title.slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-[0_0_30px_rgba(245,158,11,0.35)] transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{title.progressSeconds > 2 ? 'Resume Showcase' : 'Stream Showcase Now'}</span>
          </Link>

          <button
            type="button"
            onClick={() => onOpenDetail(title)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <Info className="h-4 w-4" />
            <span>More Info</span>
          </button>

          <button
            type="button"
            onClick={() => void onToggleWatchlist(title.id)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-amber-300"
          >
            {title.inWatchlist ? (
              <>
                <Check className="h-4 w-4 text-amber-400" />
                <span>In My List</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>My List</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
