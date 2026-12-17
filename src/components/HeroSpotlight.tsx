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
    <section className="group relative overflow-hidden rounded-[28px] border border-[#e6c27a]/20 bg-[#0a0c14] shadow-[0_32px_90px_rgba(0,0,0,0.7)]">
      <div className="absolute inset-0">
        <img
          src={title.backdropUrl}
          alt={title.name}
          className="h-full w-full object-cover opacity-55 transition duration-1000 ease-royal group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#05060b] via-[#05060b]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05060b] via-transparent to-[#05060b]/35" />
      </div>

      <div className="relative z-10 max-w-3xl px-7 py-14 md:px-14 md:py-22">
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-medium tracking-wider">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e6c27a]/40 bg-[#e6c27a]/15 px-3 py-1 text-[#f3d799] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Royal Premiere Showcase</span>
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-emerald-300">
            {title.matchScore}% Match
          </span>
          <span className="rounded-full border border-white/20 px-2.5 py-1 text-slate-200">
            {formatMaturityBadge(title.maturityRating)}
          </span>
          <span className="text-slate-300">{title.releaseYear}</span>
          <span className="text-slate-400">· {formatRuntime(title.runtimeSeconds)}</span>
        </div>

        <h1 className="font-display mt-5 text-4xl font-semibold tracking-tight text-[#f8f6f1] md:text-6xl">
          {title.name}
        </h1>
        <p className="mt-2.5 text-base font-medium text-[#e6c27a]/90">{title.tagline}</p>
        <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-slate-300/95 md:text-[15px]">
          {title.synopsis}
        </p>

        <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-200">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#05060b]/65 px-3 py-1.5 backdrop-blur-md">
            <Languages className="h-3.5 w-3.5 text-[#e6c27a]" />
            <span>4 Audio Dubs (EN / ES / FR / HI)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#05060b]/65 px-3 py-1.5 backdrop-blur-md">
            <Captions className="h-3.5 w-3.5 text-[#e6c27a]" />
            <span>WebVTT Closed Captions</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#05060b]/65 px-3 py-1.5 backdrop-blur-md">
            <Film className="h-3.5 w-3.5 text-[#e6c27a]" />
            <span>1080p ABR + Frame Hover Previews</span>
          </span>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3.5">
          <Link
            href={`/watch/${title.slug}`}
            className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#f3d799] via-[#e6c27a] to-[#c99b44] px-7 py-3.5 text-sm font-semibold text-[#07080d] shadow-[0_12px_36px_rgba(230,194,122,0.3)] transition duration-300 ease-royal hover:-translate-y-0.5 hover:brightness-105"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{title.progressSeconds > 2 ? 'Resume Showcase' : 'Enter Screening Room'}</span>
          </Link>

          <button
            type="button"
            onClick={() => onOpenDetail(title)}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-5 py-3.5 text-sm font-medium text-[#f8f6f1] backdrop-blur-md transition duration-300 ease-royal hover:border-[#e6c27a]/45 hover:bg-white/[0.12]"
          >
            <Info className="h-4 w-4 text-[#e6c27a]" />
            <span>Details</span>
          </button>

          <button
            type="button"
            onClick={() => void onToggleWatchlist(title.id)}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#05060b]/55 px-5 py-3.5 text-sm font-medium text-slate-200 backdrop-blur-md transition duration-300 ease-royal hover:border-[#e6c27a]/50 hover:text-[#f3d799]"
          >
            {title.inWatchlist ? (
              <>
                <Check className="h-4 w-4 text-[#e6c27a]" />
                <span>Saved</span>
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
