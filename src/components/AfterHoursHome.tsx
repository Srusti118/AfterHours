'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { AudioLines, Captions, Film, Gauge, SearchX, Sparkles } from 'lucide-react'
import { Aurora, Reveal, SpotlightCard } from '@/components/ui/effects'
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
  UserRole,
} from '@/types/ott'

export interface AfterHoursHomeProps {
  initialCatalog: TitleCardData[]
  initialUserEmail: string | null
  initialUserRole: UserRole | null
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

  const isBrowsingHome = activeNav === 'home' && !searchQuery && selectedGenre === 'All'
  const openDetailFn = (item: TitleCardData): void => void openDetail(item)

  const pageHeading =
    activeNav === 'mylist'
      ? 'My List'
      : searchQuery
        ? `Results for “${searchQuery}”`
        : `${selectedGenre === 'All' ? '' : `${selectedGenre} `}${
            activeNav === 'series' ? 'Series' : activeNav === 'movies' ? 'Films' : 'Catalog'
          }`

  const genreChips = (
    <div
      className="sticky top-16 z-30 border-b border-white/[0.05] bg-ink-950/80 backdrop-blur-xl"
    >
      <div
        role="toolbar"
        aria-label="Filter by genre"
        className="no-scrollbar mx-auto flex max-w-[1600px] items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-12"
      >
        {GENRE_FILTERS.map((genre) => {
          const active = selectedGenre === genre
          return (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              aria-pressed={active}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-[13px] font-medium transition-all duration-300 ease-cinema ${
                active
                  ? 'border-white bg-white text-ink-950 shadow-[0_6px_24px_-6px_rgba(255,255,255,0.5)]'
                  : 'border-white/10 bg-white/[0.03] text-zinc-300 backdrop-blur-md hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {genre}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="relative min-h-screen bg-ink-950 pb-28 text-zinc-100 md:pb-0">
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
      />

      {isBrowsingHome && heroTitles.length > 0 ? (
        <HeroSpotlight
          titles={heroTitles}
          onOpenDetail={openDetailFn}
          onToggleWatchlist={handleToggleWatchlist}
        />
      ) : (
        <header className="relative overflow-hidden pt-28 pb-6 md:pt-32">
          <Aurora className="opacity-80" />
          <div className="relative mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-12">
            <p className="font-mono text-[11px] tracking-[0.22em] text-gold-400 uppercase">
              {activeNav === 'mylist' ? 'Saved for later' : searchQuery ? 'Search' : 'Browse'}
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight text-white md:text-6xl">
              {pageHeading}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              {filteredCatalog.length} title{filteredCatalog.length === 1 ? '' : 's'}
              {activeProfile ? ` · curated for ${activeProfile.name}` : ''}
            </p>
          </div>
        </header>
      )}

      <div className={isBrowsingHome ? 'relative z-20 -mt-20' : 'relative'}>
        {activeProfile?.isKids && (
          <div className="mx-auto mb-4 max-w-[1600px] px-4 sm:px-6 lg:px-12">
            <div className="flex items-center gap-3 rounded-2xl border border-sky-400/20 bg-sky-500/[0.08] px-4 py-3 text-sm text-sky-100 backdrop-blur-md">
              <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
              <span>
                <strong className="font-semibold">Kids Mode is on.</strong> Showing G and PG titles only.
              </span>
            </div>
          </div>
        )}

        {genreChips}

        <main className="mx-auto max-w-[1600px] space-y-10 pt-4 pb-10 md:space-y-14">
          {!isBrowsingHome ? (
            filteredCatalog.length > 0 ? (
              <MediaRail
                heading={activeNav === 'mylist' ? 'Everything you saved' : 'All matches'}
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
                  heading="Continue Watching"
                  eyebrow={activeProfile ? `For ${activeProfile.name}` : undefined}
                  items={continueWatching}
                  variant="continue"
                  onOpenDetail={openDetailFn}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}

              <MediaRail
                heading="Top 10 Today"
                eyebrow="Trending"
                items={topRanked.slice(0, 10)}
                variant="ranked"
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRail
                heading="Watch in Your Language"
                eyebrow="Multi-audio"
                subtitle="Switch between English, Español, Français and हिन्दी without missing a frame"
                items={multiAudioList}
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <Reveal>
                <section aria-label="Why AfterHours" className="px-4 sm:px-6 lg:px-12">
                  <div className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-900 p-6 md:p-10">
                    <Aurora />
                    <div className="relative grid gap-8 lg:grid-cols-[1.1fr_2fr] lg:items-center">
                      <div>
                        <p className="font-mono text-[11px] tracking-[0.22em] text-gold-400 uppercase">
                          The AfterHours difference
                        </p>
                        <h2 className="font-display mt-3 text-3xl leading-tight font-semibold text-white md:text-5xl">
                          Cinema-grade streaming, <span className="gradient-text">built to feel effortless.</span>
                        </h2>
                        <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
                          Every title adapts to your connection, speaks your language and lets you scrub with
                          real frame previews.
                        </p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[
                          { icon: Gauge, title: 'Adaptive 1080p', body: 'HLS bitrate ladder switches quality instantly as your network changes.' },
                          { icon: AudioLines, title: '4 audio languages', body: 'Swap dubs mid-scene. Playback never restarts.' },
                          { icon: Captions, title: 'Smart captions', body: 'WebVTT subtitles in three sizes, toggled with a single key.' },
                          { icon: Film, title: 'Frame previews', body: 'Hover the timeline to see the exact frame before you jump.' },
                        ].map((f) => (
                          <SpotlightCard key={f.title} className="p-5">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/25 bg-gold-500/10 text-gold-300">
                              <f.icon className="h-5 w-5" />
                            </span>
                            <h3 className="mt-4 text-[15px] font-semibold text-white">{f.title}</h3>
                            <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{f.body}</p>
                          </SpotlightCard>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </Reveal>

              <MediaRail
                heading="Original Series"
                eyebrow="Only on AfterHours"
                items={seriesList}
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRail
                heading="Feature Films"
                items={moviesList}
                onOpenDetail={openDetailFn}
                onToggleWatchlist={handleToggleWatchlist}
              />
            </>
          )}

          {filteredCatalog.length === 0 && (
            <div className="px-4 sm:px-6 lg:px-12">
              <div className="flex flex-col items-center rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-20 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-zinc-400">
                  <SearchX className="h-6 w-6" />
                </span>
                <p className="mt-5 text-lg font-semibold text-white">
                  {activeNav === 'mylist' && !searchQuery ? 'Your list is empty' : 'Nothing matches that yet'}
                </p>
                <p className="mt-1.5 max-w-sm text-sm text-zinc-400">
                  {activeNav === 'mylist' && !searchQuery
                    ? 'Tap the + on any title to save it here for later.'
                    : 'Try another genre, clear your search, or switch to a different profile.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedGenre('All')
                    setActiveNav('home')
                  }}
                  className="mt-6 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-gold-300"
                >
                  Browse everything
                </button>
              </div>
            </div>
          )}
        </main>

        <footer className="border-t border-white/[0.06]">
          <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-10 text-sm text-zinc-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-12">
            <div>
              <p className="text-base font-semibold text-white">
                After<span className="shiny-text">Hours</span>
              </p>
              <p className="mt-1 text-[13px]">Curated cinema, streamed beautifully.</p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
              <button type="button" onClick={() => setSubscriptionOpen(true)} className="transition hover:text-white">
                Plans
              </button>
              <Link href="/studio" className="transition hover:text-white">
                Studio analytics
              </Link>
              <span className="hidden text-zinc-600 md:inline">
                Shortcuts: <kbd className="font-mono">/</kbd> search · <kbd className="font-mono">Space</kbd> play
              </span>
            </nav>
            <p className="text-[12px] text-zinc-600">© {new Date().getFullYear()} AfterHours</p>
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
