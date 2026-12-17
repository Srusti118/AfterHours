'use client'

import { useCallback, useMemo, useState } from 'react'
import { Film, Flame, Layers, Sparkles } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { HeroSpotlight } from '@/components/HeroSpotlight'
import { MediaRail } from '@/components/MediaRail'
import {
  AuthModal,
  CreateProfileModal,
  SubscriptionModal,
  TitleDetailModal,
} from '@/components/Modals'
import type {
  ProfileSummary,
  ReactionType,
  SubscriptionTier,
  TitleCardData,
  TitleDetailData,
} from '@/types/ott'

export interface AfterHoursHomeProps {
  initialCatalog: TitleCardData[]
  initialUserEmail: string | null
  initialTier: SubscriptionTier
  initialProfiles: ProfileSummary[]
  initialActiveProfileId: string | null
  initialTab?: 'home' | 'movies' | 'series' | 'mylist'
}

const GENRE_FILTERS = [
  'All',
  'Sci-Fi',
  'Thriller',
  'Fantasy',
  'Noir',
  'Drama',
  'Animation',
  'Documentary',
] as const

export const AfterHoursHome = ({
  initialCatalog,
  initialUserEmail,
  initialTier,
  initialProfiles,
  initialActiveProfileId,
  initialTab = 'home',
}: AfterHoursHomeProps) => {
  const [catalog, setCatalog] = useState<TitleCardData[]>(initialCatalog)
  const [userEmail, setUserEmail] = useState<string | null>(initialUserEmail)
  const [tier, setTier] = useState<SubscriptionTier>(initialTier)
  const [profiles, setProfiles] = useState<ProfileSummary[]>(initialProfiles)
  const [activeProfileId, setActiveProfileId] = useState<string | null>(initialActiveProfileId)

  const [activeNav, setActiveNav] = useState<'home' | 'movies' | 'series' | 'mylist'>(initialTab)
  const [selectedGenre, setSelectedGenre] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState<string>('')

  const [detailTitle, setDetailTitle] = useState<TitleDetailData | null>(null)
  const [authOpen, setAuthOpen] = useState<boolean>(false)
  const [createProfileOpen, setCreateProfileOpen] = useState<boolean>(false)
  const [subscriptionOpen, setSubscriptionOpen] = useState<boolean>(false)

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null,
    [activeProfileId, profiles],
  )

  const refreshAll = useCallback(async (): Promise<void> => {
    const [meRes, catRes] = await Promise.all([fetch('/api/auth/me'), fetch('/api/catalog')])
    if (meRes.ok) {
      const meJson = (await meRes.json()) as {
        data: {
          email: string
          subscriptionTier: SubscriptionTier
          activeProfileId: string
          profiles: ProfileSummary[]
        } | null
      }
      if (meJson.data) {
        setUserEmail(meJson.data.email)
        setTier(meJson.data.subscriptionTier)
        setProfiles(meJson.data.profiles)
        setActiveProfileId(meJson.data.activeProfileId)
      } else {
        setUserEmail(null)
        setTier('FREE')
        setProfiles([])
        setActiveProfileId(null)
      }
    }
    if (catRes.ok) {
      const catJson = (await catRes.json()) as { data: TitleCardData[] }
      setCatalog(catJson.data)
    }
  }, [])

  const openDetail = async (item: TitleCardData): Promise<void> => {
    const res = await fetch(`/api/titles/${encodeURIComponent(item.slug)}`)
    if (res.ok) {
      const json = (await res.json()) as { data: TitleDetailData }
      setDetailTitle(json.data)
    }
  }

  const handleToggleWatchlist = async (titleId: string): Promise<void> => {
    if (!userEmail) {
      setAuthOpen(true)
      return
    }
    const res = await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleId }),
    })
    if (res.ok) {
      const json = (await res.json()) as { data: { inWatchlist: boolean } }
      setCatalog((prev) =>
        prev.map((t) => (t.id === titleId ? { ...t, inWatchlist: json.data.inWatchlist } : t)),
      )
      setDetailTitle((prev) =>
        prev && prev.id === titleId ? { ...prev, inWatchlist: json.data.inWatchlist } : prev,
      )
    }
  }

  const handleReact = async (titleId: string, reaction: ReactionType | null): Promise<void> => {
    if (!userEmail) {
      setAuthOpen(true)
      return
    }
    const res = await fetch('/api/reactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleId, reaction }),
    })
    if (res.ok) {
      const json = (await res.json()) as { data: { reaction: ReactionType | null } }
      setCatalog((prev) =>
        prev.map((t) => (t.id === titleId ? { ...t, reaction: json.data.reaction } : t)),
      )
      setDetailTitle((prev) =>
        prev && prev.id === titleId ? { ...prev, reaction: json.data.reaction } : prev,
      )
    }
  }

  const handleSwitchProfile = async (profileId: string): Promise<void> => {
    const res = await fetch('/api/profiles/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId }),
    })
    if (res.ok) {
      await refreshAll()
    }
  }

  const handleLogout = async (): Promise<void> => {
    await fetch('/api/auth/logout', { method: 'POST' })
    await refreshAll()
  }

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return catalog.filter((item) => {
      if (activeNav === 'movies' && item.type !== 'MOVIE') return false
      if (activeNav === 'series' && item.type !== 'SERIES') return false
      if (activeNav === 'mylist' && !item.inWatchlist) return false
      if (
        selectedGenre !== 'All' &&
        !item.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
      ) {
        return false
      }
      if (q) {
        const hay = [item.name, item.tagline, item.director, ...item.cast, ...item.genres]
          .join(' ')
          .toLowerCase()
        return hay.includes(q)
      }
      return true
    })
  }, [activeNav, catalog, searchQuery, selectedGenre])

  const heroTitle = useMemo(
    () => catalog.find((c) => c.isFeatured) ?? catalog[0] ?? null,
    [catalog],
  )

  const continueWatching = useMemo(
    () => catalog.filter((c) => c.progressSeconds > 0 && !c.completed),
    [catalog],
  )

  const topRanked = useMemo(
    () =>
      [...filteredCatalog]
        .filter((c) => c.trendingRank !== null)
        .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99)),
    [filteredCatalog],
  )

  const seriesList = useMemo(
    () => filteredCatalog.filter((c) => c.type === 'SERIES'),
    [filteredCatalog],
  )

  const moviesList = useMemo(
    () => filteredCatalog.filter((c) => c.type === 'MOVIE'),
    [filteredCatalog],
  )

  const multiAudioList = useMemo(
    () => filteredCatalog.filter((c) => c.hasMultiAudio),
    [filteredCatalog],
  )

  return (
    <div className="min-h-screen text-[#f8f6f1]">
      <Navbar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        userEmail={userEmail}
        subscriptionTier={tier}
        profiles={profiles}
        activeProfile={activeProfile}
        onSwitchProfile={handleSwitchProfile}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCreateProfile={() => setCreateProfileOpen(true)}
        onOpenSubscription={() => setSubscriptionOpen(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl space-y-12 px-5 py-7 md:px-10 md:py-10">
        {!userEmail && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6c27a]/25 bg-gradient-to-r from-[#e6c27a]/10 via-[#2c1635]/20 to-transparent px-5 py-3.5 text-xs backdrop-blur-md">
            <div className="flex items-center gap-3 text-slate-200">
              <Sparkles className="h-4 w-4 shrink-0 text-[#e6c27a]" />
              <span>
                Browsing as <strong className="text-[#f8f6f1]">Guest (FREE tier)</strong>. Sign in
                with one click to explore <strong className="text-[#f3d799]">Kids Mode</strong>,{' '}
                <strong className="text-[#f3d799]">Resume Playback</strong>, and{' '}
                <strong className="text-[#f3d799]">PLUS / CINEMA</strong> stream entitlements.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="rounded-full bg-gradient-to-r from-[#f3d799] to-[#c99b44] px-4 py-1.5 font-semibold text-[#07080d] transition duration-300 hover:brightness-105"
            >
              Demo Sign In
            </button>
          </div>
        )}

        {activeProfile?.isKids && (
          <div className="flex items-center gap-2 rounded-2xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
            <Sparkles className="h-4 w-4 text-sky-400" />
            <span>
              <strong>Kids Profile Active:</strong> Catalog filtered to G &amp; PG titles only.
            </span>
          </div>
        )}

        {activeNav === 'home' && !searchQuery && selectedGenre === 'All' && heroTitle && (
          <HeroSpotlight
            title={heroTitle}
            onOpenDetail={(item) => void openDetail(item)}
            onToggleWatchlist={handleToggleWatchlist}
          />
        )}

        {/* Genre Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {GENRE_FILTERS.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition duration-300 ease-royal ${
                  selectedGenre === genre
                    ? 'bg-gradient-to-r from-[#f3d799] to-[#c99b44] text-[#07080d] shadow-[0_4px_16px_rgba(230,194,122,0.28)]'
                    : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:border-[#e6c27a]/40 hover:text-[#f3d799]'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-5 text-xs text-[#98a0b3] lg:flex">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#e6c27a]" />
              ABR HLS
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-[#e6c27a]" />
              4-Lang Dubs + VTT
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Film className="h-3.5 w-3.5 text-[#e6c27a]" />
              Sprite Scrubbing
            </span>
          </div>
        </div>

        {/* Filtered / Search / My List View vs Curated Home Rails */}
        {searchQuery || selectedGenre !== 'All' || activeNav !== 'home' ? (
          <MediaRail
            heading={
              activeNav === 'mylist'
                ? 'My List'
                : searchQuery
                  ? `Search results for "${searchQuery}"`
                  : `${selectedGenre === 'All' ? '' : `${selectedGenre} `}${
                      activeNav === 'series' ? 'Series' : activeNav === 'movies' ? 'Films' : 'Catalog'
                    }`
            }
            subtitle={`${filteredCatalog.length} title${filteredCatalog.length === 1 ? '' : 's'} matched`}
            items={filteredCatalog}
            onOpenDetail={(item) => void openDetail(item)}
            onToggleWatchlist={handleToggleWatchlist}
          />
        ) : (
          <div className="space-y-10">
            {continueWatching.length > 0 && (
              <MediaRail
                heading="Continue Watching"
                subtitle="Synced across devices with timestamp resume"
                items={continueWatching}
                variant="continue"
                onOpenDetail={(item) => void openDetail(item)}
                onToggleWatchlist={handleToggleWatchlist}
              />
            )}

            <MediaRail
              heading="Top Tonight on AfterHours"
              subtitle="Most streamed adaptive titles right now"
              items={topRanked}
              variant="ranked"
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <MediaRail
              heading="Multi-Audio & Interactive Showcase"
              subtitle="Switch between English, Español, Français, and हिन्दी mid-stream"
              items={multiAudioList}
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <MediaRail
              heading="Original Series"
              subtitle="Multi-season episodes with Up Next autoplay"
              items={seriesList}
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <MediaRail
              heading="Midnight Cinema Films"
              subtitle="Curated feature presentations & family picks"
              items={moviesList}
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />
          </div>
        )}

        {filteredCatalog.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-12 text-center">
            <p className="text-base font-semibold text-white">No titles match your current filter</p>
            <p className="mt-1 text-xs text-slate-400">
              Try clearing search or switching out of Kids Mode to view mature titles.
            </p>
          </div>
        )}
      </main>

      <TitleDetailModal
        title={detailTitle}
        onClose={() => setDetailTitle(null)}
        onToggleWatchlist={handleToggleWatchlist}
        onReact={handleReact}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={refreshAll}
      />

      <CreateProfileModal
        open={createProfileOpen}
        onClose={() => setCreateProfileOpen(false)}
        onCreated={refreshAll}
      />

      <SubscriptionModal
        open={subscriptionOpen}
        currentTier={tier}
        isSignedIn={Boolean(userEmail)}
        onClose={() => setSubscriptionOpen(false)}
        onTierChanged={refreshAll}
        onRequestAuth={() => setAuthOpen(true)}
      />
    </div>
  )
}
