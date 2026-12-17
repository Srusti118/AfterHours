'use client'

import { useCallback, useMemo, useState } from 'react'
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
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

      <main className="mx-auto max-w-7xl space-y-10 px-5 py-6 md:px-10 md:py-8">
        {activeProfile?.isKids && (
          <div className="rounded-md border border-sky-400/20 bg-sky-500/[0.06] px-4 py-2 text-xs text-sky-200">
            Kids Mode active — filtered to G and PG titles.
          </div>
        )}

        {activeNav === 'home' && !searchQuery && selectedGenre === 'All' && heroTitle && (
          <HeroSpotlight
            title={heroTitle}
            onOpenDetail={(item) => void openDetail(item)}
            onToggleWatchlist={handleToggleWatchlist}
          />
        )}

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.07] pb-3">
          {GENRE_FILTERS.map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                selectedGenre === genre
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>

        {searchQuery || selectedGenre !== 'All' || activeNav !== 'home' ? (
          <MediaRail
            heading={
              activeNav === 'mylist'
                ? 'My List'
                : searchQuery
                  ? `Results for "${searchQuery}"`
                  : `${selectedGenre === 'All' ? '' : `${selectedGenre} `}${
                      activeNav === 'series' ? 'Series' : activeNav === 'movies' ? 'Films' : 'Catalog'
                    }`
            }
            subtitle={`${filteredCatalog.length} title${filteredCatalog.length === 1 ? '' : 's'}`}
            items={filteredCatalog}
            onOpenDetail={(item) => void openDetail(item)}
            onToggleWatchlist={handleToggleWatchlist}
          />
        ) : (
          <div className="space-y-10">
            {continueWatching.length > 0 && (
              <MediaRail
                heading="Continue Watching"
                items={continueWatching}
                variant="continue"
                onOpenDetail={(item) => void openDetail(item)}
                onToggleWatchlist={handleToggleWatchlist}
              />
            )}

            <MediaRail
              heading="Popular Now"
              items={topRanked}
              variant="ranked"
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <MediaRail
              heading="Multi-Language Audio"
              subtitle="English, Español, Français, and हिन्दी audio tracks"
              items={multiAudioList}
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <MediaRail
              heading="Original Series"
              items={seriesList}
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <MediaRail
              heading="Films"
              items={moviesList}
              onOpenDetail={(item) => void openDetail(item)}
              onToggleWatchlist={handleToggleWatchlist}
            />
          </div>
        )}

        {filteredCatalog.length === 0 && (
          <div className="rounded-lg border border-white/[0.08] bg-[#111115] p-12 text-center">
            <p className="text-sm font-medium text-white">No titles match your filter</p>
            <p className="mt-1 text-xs text-zinc-500">
              Try clearing your search or switching profiles.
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
