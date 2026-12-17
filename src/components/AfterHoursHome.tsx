'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { SearchX, Sparkles } from 'lucide-react'
import { BrandLogo, Navbar, type NavId } from '@/components/Navbar'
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
  UserRole,
} from '@/types/ott'

export interface AfterHoursHomeProps {
  initialCatalog: TitleCardData[]
  initialUserEmail: string | null
  initialUserRole: UserRole | null
  initialTier: SubscriptionTier
  initialProfiles: ProfileSummary[]
  initialActiveProfileId: string | null
  initialTab?: NavId
}

const GENRE_FILTERS = [
  'All',
  'Action',
  'Sci-Fi',
  'Thriller',
  'Drama',
  'Crime',
  'Comedy',
  'Fantasy',
  'Animation',
  'Family',
  'Documentary',
] as const

export const AfterHoursHome = ({
  initialCatalog,
  initialUserEmail,
  initialUserRole,
  initialTier,
  initialProfiles,
  initialActiveProfileId,
  initialTab = 'home',
}: AfterHoursHomeProps) => {
  const [catalog, setCatalog] = useState<TitleCardData[]>(initialCatalog)
  const [userEmail, setUserEmail] = useState<string | null>(initialUserEmail)
  const [userRole, setUserRole] = useState<UserRole | null>(initialUserRole)
  const [tier, setTier] = useState<SubscriptionTier>(initialTier)
  const [profiles, setProfiles] = useState<ProfileSummary[]>(initialProfiles)
  const [activeProfileId, setActiveProfileId] = useState<string | null>(initialActiveProfileId)

  const [activeNav, setActiveNav] = useState<NavId>(initialTab)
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
          role: UserRole
          subscriptionTier: SubscriptionTier
          activeProfileId: string
          profiles: ProfileSummary[]
        } | null
      }
      if (meJson.data) {
        setUserEmail(meJson.data.email)
        setUserRole(meJson.data.role)
        setTier(meJson.data.subscriptionTier)
        setProfiles(meJson.data.profiles)
        setActiveProfileId(meJson.data.activeProfileId)
      } else {
        setUserEmail(null)
        setUserRole(null)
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
    const list = catalog.filter((item) => {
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
    if (activeNav === 'new') {
      return [...list].sort(
        (a, b) => b.releaseYear - a.releaseYear || (a.trendingRank ?? 99) - (b.trendingRank ?? 99),
      )
    }
    return list
  }, [activeNav, catalog, searchQuery, selectedGenre])

  const heroTitles = useMemo(() => {
    const featured = catalog.filter((c) => c.isFeatured)
    const trending = [...catalog]
      .filter((c) => !c.isFeatured && c.trendingRank !== null)
      .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99))
    const picks = [...featured, ...trending].slice(0, 5)
    return picks.length > 0 ? picks : catalog.slice(0, 5)
  }, [catalog])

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

  const originalsList = useMemo(
    () => filteredCatalog.filter((c) => c.type === 'SERIES' || c.isFeatured),
    [filteredCatalog],
  )

  const familyList = useMemo(
    () => filteredCatalog.filter((c) => c.genres.some((g) => g === 'Animation' || g === 'Family' || g === 'Nature')),
    [filteredCatalog],
  )

  const newArrivals = useMemo(
    () =>
      [...catalog]
        .sort((a, b) => b.releaseYear - a.releaseYear || (a.trendingRank ?? 99) - (b.trendingRank ?? 99))
        .slice(0, 5),
    [catalog],
  )

  const isBrowsingHome = activeNav === 'home' && !searchQuery && selectedGenre === 'All'
  const openDetailFn = (item: TitleCardData): void => void openDetail(item)

  const pageHeading = searchQuery
    ? `Results for “${searchQuery}”`
    : activeNav === 'mylist'
      ? 'My List'
      : activeNav === 'new'
        ? 'New & Popular'
        : `${selectedGenre === 'All' ? '' : `${selectedGenre} `}${
            activeNav === 'series' ? 'Series' : activeNav === 'movies' ? 'Films' : 'Titles'
          }`

  const genreChips = (
    <div
      role="toolbar"
      aria-label="Filter by genre"
      className="no-scrollbar flex items-center gap-2.5 overflow-x-auto px-4 sm:px-6 lg:px-14"
    >
      {GENRE_FILTERS.map((genre) => {
        const active = selectedGenre === genre
        return (
          <button
            key={genre}
            type="button"
            onClick={() => setSelectedGenre(genre)}
            aria-pressed={active}
            className={`shrink-0 rounded-full border px-5 py-2 text-[14px] font-medium transition-all duration-300 lg:text-[15px] ${
              active
                ? 'border-brand-500 bg-brand-500 text-white shadow-[0_6px_20px_-6px_rgba(255,106,26,0.7)]'
                : 'border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35 hover:text-white'
            }`}
          >
            {genre}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="relative min-h-screen bg-ink-950 pb-20 text-zinc-100 md:pb-0">
      <Navbar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        userEmail={userEmail}
        userRole={userRole}
        subscriptionTier={tier}
        profiles={profiles}
        activeProfile={activeProfile}
        onSwitchProfile={handleSwitchProfile}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCreateProfile={() => setCreateProfileOpen(true)}
        onOpenSubscription={() => setSubscriptionOpen(true)}
        onLogout={handleLogout}
        newArrivals={newArrivals}
        onOpenTitle={openDetailFn}
      />

      {isBrowsingHome && heroTitles.length > 0 ? (
        <HeroSpotlight titles={heroTitles} onOpenDetail={openDetailFn} onToggleWatchlist={handleToggleWatchlist} />
      ) : (
        <header className="relative overflow-hidden pt-28 pb-6 md:pt-32">
          <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/4 h-80 w-[40rem] rounded-full bg-brand-500/15 blur-[120px]" />
          <div className="relative mx-auto max-w-[1920px] px-4 sm:px-6 lg:px-14">
            <h1 className="font-display text-6xl leading-none text-white md:text-8xl lg:text-[8.5rem]">{pageHeading.toUpperCase()}</h1>
            <p className="mt-2 text-[15px] text-zinc-400 lg:text-[17px]">
              {filteredCatalog.length} title{filteredCatalog.length === 1 ? '' : 's'}
              {activeProfile ? ` · picked for ${activeProfile.name}` : ''}
            </p>
          </div>
        </header>
      )}

      <div className="relative">
        {activeProfile?.isKids && (
          <div className="mx-auto mt-4 max-w-[1920px] px-4 sm:px-6 lg:px-14">
            <div className="flex items-center gap-3 rounded-lg border border-sky-400/20 bg-sky-500/[0.08] px-4 py-3 text-sm text-sky-100">
              <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
              <span>
                <strong className="font-semibold">Kids Mode is on.</strong> Showing G and PG titles only.
              </span>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-[1920px] space-y-12 pt-8 pb-14 md:space-y-16">
          {!isBrowsingHome && <div className="mx-auto max-w-[1920px]">{genreChips}</div>}

          {!isBrowsingHome ? (
            filteredCatalog.length > 0 ? (
              <MediaRail
                heading={activeNav === 'new' ? 'Fresh this season' : activeNav === 'mylist' ? 'Saved for later' : 'All matches'}
                items={filteredCatalog}
                layout="grid"
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />
            ) : null
          ) : (
            <>
              {continueWatching.length > 0 && (
                <MediaRail
                  heading={`Continue Watching${activeProfile ? ` for ${activeProfile.name}` : ''}`}
                  items={continueWatching}
                  variant="continue"
                  onOpenDetail={openDetailFn}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}

              <MediaRail
                heading="Trending Now"
                items={topRanked}
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRail
                heading="AfterHours Originals"
                items={originalsList}
                variant="landscape"
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRail
                heading="Top 10 Today"
                items={topRanked.slice(0, 10)}
                variant="ranked"
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <section aria-label="Browse by genre" className="space-y-3.5">
                <h2 className="px-4 text-[21px] font-bold tracking-tight text-white sm:px-6 sm:text-[26px] lg:px-14 lg:text-[30px]">
                  Browse by Genre
                </h2>
                {genreChips}
              </section>

              <MediaRail
                heading="Watch in Your Language"
                subtitle="English, Español, Français and हिन्दी audio"
                items={multiAudioList}
                variant="landscape"
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRail
                heading="Blockbuster Films"
                items={moviesList}
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRail
                heading="Family & Feel-Good"
                items={familyList}
                variant="landscape"
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              {seriesList.length > 0 && (
                <MediaRail
                  heading="Bingeworthy Series"
                  items={seriesList}
                  onOpenDetail={openDetailFn}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}
            </>
          )}

          {filteredCatalog.length === 0 && (
            <div className="px-4 sm:px-6 lg:px-14">
              <div className="flex flex-col items-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-20 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.05] text-zinc-400">
                  <SearchX className="h-6 w-6" />
                </span>
                <p className="mt-5 text-lg font-semibold text-white">
                  {activeNav === 'mylist' && !searchQuery ? 'Your list is empty' : 'Nothing matches that yet'}
                </p>
                <p className="mt-1.5 max-w-sm text-sm text-zinc-400">
                  {activeNav === 'mylist' && !searchQuery
                    ? 'Tap + on any title to save it here for later.'
                    : 'Try another genre, clear your search, or switch profiles.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedGenre('All')
                    setActiveNav('home')
                  }}
                  className="btn-brand mt-6 rounded-md px-5 py-2.5 text-sm font-semibold"
                >
                  Browse everything
                </button>
              </div>
            </div>
          )}
        </main>

        <footer className="mx-auto max-w-[1920px] px-4 pb-12 sm:px-6 lg:px-14">
          <div className="flex flex-col gap-6 border-t border-white/[0.08] pt-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <BrandLogo />
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] text-zinc-400">
              <button type="button" onClick={() => setSubscriptionOpen(true)} className="transition hover:text-white">
                Plans
              </button>
              <Link href="/studio" className="transition hover:text-white">
                Studio
              </Link>
              <button type="button" onClick={() => setActiveNav('new')} className="transition hover:text-white">
                New & Popular
              </button>
              <span className="hidden text-zinc-600 md:inline">
                Press <kbd className="rounded border border-white/10 px-1 font-mono text-[11px]">/</kbd> to search
              </span>
            </nav>
            <p className="text-[14px] text-zinc-500">© {new Date().getFullYear()} AfterHours. All rights reserved.</p>
          </div>
        </footer>
      </div>

      <TitleDetailModal
        title={detailTitle}
        onClose={() => setDetailTitle(null)}
        onToggleWatchlist={handleToggleWatchlist}
        onReact={handleReact}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={refreshAll} />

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
