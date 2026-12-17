'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  BarChart3,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  Clapperboard,
  Crown,
  Flame,
  Home,
  LogOut,
  Plus,
  Search,
  Shield,
  Sparkles,
  Tv,
  X,
} from 'lucide-react'
import { useScrolled } from '@/components/ui/effects'
import type { ProfileSummary, SubscriptionTier, TitleCardData, UserRole } from '@/types/ott'

export type NavId = 'home' | 'series' | 'movies' | 'new' | 'mylist'

export interface NavbarProps {
  activeNav: NavId | 'studio'
  onSelectNav?: (nav: NavId) => void
  searchQuery?: string
  onSearchChange?: (q: string) => void
  userEmail: string | null
  userRole?: UserRole | null
  subscriptionTier: SubscriptionTier
  profiles: ProfileSummary[]
  activeProfile: ProfileSummary | null
  onSwitchProfile: (profileId: string) => Promise<void>
  onOpenAuth: () => void
  onOpenCreateProfile: () => void
  onOpenSubscription: () => void
  onLogout: () => Promise<void>
  /** Latest titles shown in the notifications panel. */
  newArrivals?: TitleCardData[]
  onOpenTitle?: (title: TitleCardData) => void
}

const NAV_ITEMS: ReadonlyArray<{ id: NavId; label: string; short: string; icon: typeof Home }> = [
  { id: 'home', label: 'Browse', short: 'Home', icon: Home },
  { id: 'series', label: 'Series', short: 'Series', icon: Tv },
  { id: 'movies', label: 'Films', short: 'Films', icon: Clapperboard },
  { id: 'new', label: 'New & Popular', short: 'New', icon: Flame },
  { id: 'mylist', label: 'My List', short: 'My List', icon: Bookmark },
]

/** Brand mark: play glyph + condensed wordmark. */
export const BrandLogo = ({ compact = false }: { compact?: boolean }) => (
  <span className="flex items-center gap-2">
    <span className="relative flex h-8 w-8 items-center justify-center lg:h-9 lg:w-9">
      <svg viewBox="0 0 32 32" className="h-8 w-8 lg:h-9 lg:w-9 drop-shadow-[0_0_12px_rgba(255,106,26,0.6)]" aria-hidden="true">
        <defs>
          <linearGradient id="ah-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb27a" />
            <stop offset="0.5" stopColor="#ff6a1a" />
            <stop offset="1" stopColor="#e5530a" />
          </linearGradient>
        </defs>
        <path d="M7 4.5c0-1.6 1.7-2.5 3-1.7l17.4 11.5c1.2.8 1.2 2.6 0 3.4L10 29.2c-1.3.8-3-.1-3-1.7z" fill="url(#ah-logo)" />
        <path d="M12 11l8.5 5L12 21z" fill="#0e0e10" opacity="0.85" />
      </svg>
    </span>
    {!compact && (
      <span className="font-display text-[28px] leading-none tracking-wide text-white lg:text-[34px]">
        AFTER<span className="text-brand-500">HOURS</span>
      </span>
    )}
  </span>
)

export const Navbar = ({
  activeNav,
  onSelectNav,
  searchQuery = '',
  onSearchChange,
  userEmail,
  userRole = null,
  subscriptionTier,
  profiles,
  activeProfile,
  onSwitchProfile,
  onOpenAuth,
  onOpenCreateProfile,
  onOpenSubscription,
  onLogout,
  newArrivals = [],
  onOpenTitle,
}: NavbarProps) => {
  const scrolled = useScrolled(24)
  const [searchOpen, setSearchOpen] = useState<boolean>(Boolean(searchQuery))
  const [menu, setMenu] = useState<'none' | 'profile' | 'bell'>('none')
  const [seenArrivals, setSeenArrivals] = useState<boolean>(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // "/" or Cmd/Ctrl+K focuses search
  useEffect(() => {
    if (!onSearchChange) return
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        Boolean(target?.isContentEditable)
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault()
        setSearchOpen(true)
        requestAnimationFrame(() => searchInputRef.current?.focus())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onSearchChange])

  // Close menus on outside click / Escape
  useEffect(() => {
    if (menu === 'none') return
    const onDown = (e: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu('none')
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setMenu('none')
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [menu])

  const closeSearch = (): void => {
    onSearchChange?.('')
    setSearchOpen(false)
  }

  const selectNav = (id: NavId): void => {
    onSelectNav?.(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navHref = (id: NavId): string => (id === 'home' ? '/browse' : `/browse?tab=${id}`)

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          scrolled
            ? 'bg-ink-950/90 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl'
            : 'bg-gradient-to-b from-black/85 via-black/40 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1920px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-14">
          <div className="flex min-w-0 items-center gap-8 xl:gap-10">
            <Link href="/" onClick={() => onSelectNav?.('home')} aria-label="AfterHours home" className="shrink-0">
              <BrandLogo />
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-6 md:flex xl:gap-9">
              {NAV_ITEMS.map((item) => {
                const active = activeNav === item.id
                const cls = `relative py-2 text-[15px] font-medium transition-colors lg:text-[17px] ${
                  active ? 'text-brand-500' : 'text-zinc-300 hover:text-white'
                }`
                const inner = (
                  <>
                    {item.label}
                    <span
                      className={`absolute -bottom-0.5 left-0 h-[2px] rounded-full bg-brand-500 transition-all duration-300 ${
                        active ? 'w-full opacity-100' : 'w-0 opacity-0'
                      }`}
                    />
                  </>
                )
                return onSelectNav ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cls}
                  >
                    {inner}
                  </button>
                ) : (
                  <Link key={item.id} href={navHref(item.id)} className={cls}>
                    {inner}
                  </Link>
                )
              })}
            </nav>
          </div>

          <div ref={menuRef} className="flex items-center gap-1.5 sm:gap-3">
            {onSearchChange && (
              <div
                className={`flex h-11 items-center overflow-hidden rounded-md border transition-all duration-500 ease-cinema ${
                  searchOpen
                    ? 'w-[min(52vw,340px)] border-white/20 bg-black/60 pr-1.5 pl-3'
                    : 'w-10 border-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(true)
                    requestAnimationFrame(() => searchInputRef.current?.focus())
                  }}
                  aria-label="Search catalog"
                  className={`flex shrink-0 items-center justify-center text-zinc-200 transition hover:text-white ${
                    searchOpen ? 'h-6 w-6' : 'h-11 w-11 rounded-full hover:bg-white/10'
                  }`}
                >
                  <Search className="h-[22px] w-[22px]" />
                </button>
                {searchOpen && (
                  <>
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => onSearchChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') closeSearch()
                      }}
                      onBlur={() => {
                        if (!searchQuery) setSearchOpen(false)
                      }}
                      placeholder="Titles, people, genres"
                      aria-label="Search titles"
                      className="ml-2.5 min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-zinc-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={closeSearch}
                        aria-label="Clear search"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-zinc-400 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Notifications: new arrivals */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenu((m) => (m === 'bell' ? 'none' : 'bell'))
                  setSeenArrivals(true)
                }}
                aria-label="New arrivals"
                aria-expanded={menu === 'bell'}
                className="relative flex h-11 w-11 items-center justify-center rounded-full text-zinc-200 transition hover:bg-white/10 hover:text-white"
              >
                <Bell className="h-[22px] w-[22px]" />
                {!seenArrivals && newArrivals.length > 0 && (
                  <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-ink-950" />
                )}
              </button>
              {menu === 'bell' && (
                <div className="animate-scale-in absolute right-0 mt-2 w-[min(88vw,22rem)] origin-top-right overflow-hidden rounded-xl border border-white/10 bg-ink-900/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                    <p className="text-sm font-semibold text-white">New on AfterHours</p>
                    <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-[11px] font-semibold text-brand-400">
                      {newArrivals.length} new
                    </span>
                  </div>
                  <ul className="max-h-[60vh] overflow-y-auto py-1">
                    {newArrivals.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setMenu('none')
                            onOpenTitle?.(t)
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/[0.05]"
                        >
                          <img src={t.backdropUrl} alt="" className="aspect-video w-24 shrink-0 rounded-md object-cover" />
                          <span className="min-w-0">
                            <span className="block text-[11px] font-semibold tracking-wide text-brand-400 uppercase">
                              {t.type === 'SERIES' ? 'New series' : 'New film'}
                            </span>
                            <span className="block text-sm leading-snug font-medium text-white">{t.name}</span>
                            <span className="block text-[12px] text-zinc-500">
                              {t.releaseYear} · {t.genres.slice(0, 2).join(', ')}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                    {newArrivals.length === 0 && (
                      <li className="px-4 py-6 text-center text-sm text-zinc-500">You&apos;re all caught up.</li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            {userEmail ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenu((m) => (m === 'profile' ? 'none' : 'profile'))}
                  aria-haspopup="menu"
                  aria-expanded={menu === 'profile'}
                  className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1 text-sm text-zinc-200 transition hover:text-white sm:pr-2"
                >
                  <span
                    style={{ backgroundColor: activeProfile?.avatarColor ?? '#ff6a1a' }}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-ink-950 ring-2 ring-white/15 lg:h-10 lg:w-10"
                  >
                    {activeProfile?.isKids ? (
                      <Sparkles className="h-4 w-4" />
                    ) : (
                      <span className="text-[13px] font-bold">
                        {(activeProfile?.name ?? 'P').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span title={activeProfile?.name} className="hidden max-w-[180px] truncate text-[15px] font-medium sm:inline lg:text-[16px]">
                    {activeProfile?.name ?? 'Profile'}
                  </span>
                  <ChevronDown
                    className={`hidden h-4 w-4 text-zinc-400 transition-transform duration-300 sm:block ${
                      menu === 'profile' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {menu === 'profile' && (
                  <div
                    role="menu"
                    className="animate-scale-in absolute right-0 mt-2 w-[19rem] origin-top-right overflow-hidden rounded-xl border border-white/10 bg-ink-900/95 p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
                  >
                    <div className="px-3 pt-2 pb-3">
                      <p className="text-sm font-medium break-all text-white">{userEmail}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-[12px] text-zinc-400">
                        <span className="rounded bg-brand-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-brand-400">
                          {subscriptionTier}
                        </span>
                        {userRole === 'ADMIN' ? 'Administrator' : 'Member'}
                      </p>
                    </div>

                    <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                      Switch profile
                    </p>
                    <div className="grid grid-cols-4 gap-1 px-1 pb-2">
                      {profiles.map((prof) => {
                        const active = prof.id === activeProfile?.id
                        return (
                          <button
                            key={prof.id}
                            type="button"
                            role="menuitem"
                            onClick={async () => {
                              setMenu('none')
                              if (!active) await onSwitchProfile(prof.id)
                            }}
                            className="group flex flex-col items-center gap-1.5 rounded-lg p-1.5 transition hover:bg-white/[0.05]"
                            title={`${prof.name} · ${prof.isKids ? 'Kids' : prof.maxMaturity}`}
                          >
                            <span
                              style={{ backgroundColor: prof.avatarColor }}
                              className={`relative flex h-11 w-11 items-center justify-center rounded-lg text-ink-950 transition duration-300 group-hover:scale-105 ${
                                active ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-ink-900' : 'opacity-75 group-hover:opacity-100'
                              }`}
                            >
                              {prof.isKids ? (
                                <Sparkles className="h-4 w-4" />
                              ) : (
                                <span className="text-sm font-bold">{prof.name.slice(0, 1).toUpperCase()}</span>
                              )}
                              {active && (
                                <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-white">
                                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                </span>
                              )}
                            </span>
                            <span className="w-full text-center text-[11px] leading-tight break-words text-zinc-300">{prof.name}</span>
                          </button>
                        )
                      })}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenu('none')
                          onOpenCreateProfile()
                        }}
                        className="group flex flex-col items-center gap-1.5 rounded-lg p-1.5 transition hover:bg-white/[0.05]"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed border-white/20 text-zinc-400 transition group-hover:border-white/50 group-hover:text-white">
                          <Plus className="h-4 w-4" />
                        </span>
                        <span className="text-[11px] text-zinc-500">Add</span>
                      </button>
                    </div>

                    <div className="space-y-0.5 border-t border-white/[0.07] pt-2">
                      <Link
                        href="/studio"
                        onClick={() => setMenu('none')}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                      >
                        <BarChart3 className="h-4 w-4 text-zinc-500" />
                        Studio analytics
                      </Link>
                      {userRole === 'ADMIN' && (
                        <Link
                          href="/admin"
                          onClick={() => setMenu('none')}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                        >
                          <Shield className="h-4 w-4 text-zinc-500" />
                          Admin console
                        </Link>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenu('none')
                          onOpenSubscription()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                      >
                        <Crown className="h-4 w-4 text-zinc-500" />
                        Membership & plan
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setMenu('none')
                          await onLogout()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                      >
                        <LogOut className="h-4 w-4 text-zinc-500" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="btn-brand rounded-md px-4 py-2 text-[14px] font-semibold transition"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-around border-t border-white/[0.07] bg-ink-950/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeNav === item.id
          const cls = `flex flex-1 flex-col items-center gap-0.5 py-1 transition active:scale-95 ${
            active ? 'text-brand-500' : 'text-zinc-500'
          }`
          const inner = (
            <>
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
              <span className="text-[10px] font-medium">{item.short}</span>
            </>
          )
          return onSelectNav ? (
            <button key={item.id} type="button" onClick={() => selectNav(item.id)} className={cls}>
              {inner}
            </button>
          ) : (
            <Link key={item.id} href={navHref(item.id)} className={cls}>
              {inner}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
