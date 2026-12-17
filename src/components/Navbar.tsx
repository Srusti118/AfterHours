'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  BarChart3,
  Bookmark,
  Check,
  ChevronDown,
  Clapperboard,
  Crown,
  Home,
  LogOut,
  Plus,
  Search,
  Shield,
  Sparkles,
  Tv,
  User,
  X,
} from 'lucide-react'
import { useScrolled } from '@/components/ui/effects'
import type { ProfileSummary, SubscriptionTier, UserRole } from '@/types/ott'

type NavId = 'home' | 'movies' | 'series' | 'mylist'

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
}

const NAV_ITEMS: ReadonlyArray<{ id: NavId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'series', label: 'Series', icon: Tv },
  { id: 'movies', label: 'Films', icon: Clapperboard },
  { id: 'mylist', label: 'My List', icon: Bookmark },
]

const TIER_STYLES: Record<SubscriptionTier, string> = {
  FREE: 'border-white/15 text-zinc-300',
  PLUS: 'border-sky-400/30 text-sky-200 bg-sky-400/[0.06]',
  CINEMA: 'border-gold-500/40 text-gold-300 bg-gold-500/[0.08]',
}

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
}: NavbarProps) => {
  const scrolled = useScrolled(24)
  const [searchOpen, setSearchOpen] = useState<boolean>(Boolean(searchQuery))
  const [menuOpen, setMenuOpen] = useState<boolean>(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null)

  // Sliding pill indicator behind the active nav item
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const update = (): void => {
      const el = nav.querySelector<HTMLElement>(`[data-nav="${activeNav}"]`)
      setIndicator(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [activeNav])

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

  // Close profile menu on outside click / Escape
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const closeSearch = (): void => {
    onSearchChange?.('')
    setSearchOpen(false)
  }

  const selectNav = (id: NavId): void => {
    onSelectNav?.(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-cinema ${
          scrolled
            ? 'border-b border-white/[0.06] bg-ink-950/80 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl'
            : 'border-b border-transparent bg-gradient-to-b from-black/70 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-12">
          <div className="flex min-w-0 items-center gap-6 lg:gap-8">
            <Link
              href="/"
              onClick={() => onSelectNav?.('home')}
              className="group flex shrink-0 items-center gap-2.5"
              aria-label="AfterHours home"
            >
              <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 via-gold-500 to-gold-600 shadow-[0_0_24px_-4px_rgba(217,169,78,0.7)] transition-transform duration-500 ease-spring group-hover:-rotate-12">
                <span className="font-display text-xl leading-none font-bold text-ink-950">A</span>
              </span>
              <span className="hidden text-[17px] font-semibold tracking-tight text-white min-[380px]:inline">
                After<span className="shiny-text">Hours</span>
              </span>
            </Link>

            <nav
              ref={navRef}
              aria-label="Primary"
              className="relative hidden items-center rounded-full border border-white/[0.08] bg-black/30 p-1 backdrop-blur-md md:flex"
            >
              {indicator && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 bottom-1 rounded-full bg-white shadow-[0_4px_20px_-4px_rgba(255,255,255,0.45)] transition-all duration-500 ease-cinema"
                  style={{ left: indicator.left, width: indicator.width }}
                />
              )}
              {NAV_ITEMS.map((item) => {
                const active = activeNav === item.id
                const cls = `relative z-10 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-300 ${
                  active ? 'text-ink-950' : 'text-zinc-300 hover:text-white'
                }`
                return onSelectNav ? (
                  <button
                    key={item.id}
                    data-nav={item.id}
                    type="button"
                    onClick={() => selectNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cls}
                  >
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={item.id}
                    data-nav={item.id}
                    href={item.id === 'home' ? '/' : `/?tab=${item.id}`}
                    className={cls}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            <div className="hidden items-center gap-1 lg:flex">
              <Link
                href="/studio"
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                  activeNav === 'studio'
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Studio
              </Link>
              {userRole === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-gold-400 transition hover:bg-gold-500/10"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {onSearchChange && (
              <div
                className={`flex h-10 items-center overflow-hidden rounded-full border transition-all duration-500 ease-cinema ${
                  searchOpen
                    ? 'w-[min(56vw,300px)] border-white/15 bg-ink-850/90 pr-1.5 pl-3.5 shadow-[0_0_0_4px_rgba(217,169,78,0.08)]'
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
                  className={`flex shrink-0 items-center justify-center text-zinc-300 transition hover:text-white ${
                    searchOpen ? 'h-5 w-5' : 'h-10 w-10 rounded-full hover:bg-white/[0.08]'
                  }`}
                >
                  <Search className="h-[18px] w-[18px]" />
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
                      className="ml-2.5 min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={closeSearch}
                        aria-label="Clear search"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <kbd className="mr-1.5 hidden shrink-0 rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:block">
                        /
                      </kbd>
                    )}
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenSubscription}
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] tracking-wider transition hover:brightness-125 sm:flex ${TIER_STYLES[subscriptionTier]}`}
            >
              {subscriptionTier === 'CINEMA' && <Crown className="h-3 w-3" />}
              {subscriptionTier}
            </button>

            {userEmail ? (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 p-1 pr-2.5 text-sm text-zinc-200 backdrop-blur-md transition hover:border-white/25 hover:bg-white/[0.08]"
                >
                  <span
                    style={{ backgroundColor: activeProfile?.avatarColor ?? '#d9a94e' }}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-ink-950"
                  >
                    {activeProfile?.isKids ? (
                      <Sparkles className="h-4 w-4" />
                    ) : (
                      <span className="text-[13px] font-bold">
                        {(activeProfile?.name ?? 'P').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="hidden max-w-[110px] truncate text-[13px] font-medium sm:inline">
                    {activeProfile?.name ?? 'Profile'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-zinc-500 transition-transform duration-300 ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="glass-strong animate-scale-in absolute right-0 mt-3 w-[19rem] origin-top-right overflow-hidden rounded-2xl p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
                  >
                    <div className="flex items-center gap-3 rounded-xl px-3 py-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300">
                        <User className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{userEmail}</p>
                        <p className="mt-0.5 font-mono text-[10px] tracking-wider text-zinc-500">
                          {subscriptionTier} · {userRole ?? 'VIEWER'}
                        </p>
                      </div>
                    </div>

                    <p className="px-3 pt-2 pb-1.5 text-[10px] font-semibold tracking-[0.16em] text-zinc-500 uppercase">
                      Who&apos;s watching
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
                              setMenuOpen(false)
                              if (!active) await onSwitchProfile(prof.id)
                            }}
                            className="group flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition hover:bg-white/[0.05]"
                            title={`${prof.name} · ${prof.isKids ? 'Kids' : prof.maxMaturity}`}
                          >
                            <span
                              style={{ backgroundColor: prof.avatarColor }}
                              className={`relative flex h-11 w-11 items-center justify-center rounded-xl text-ink-950 transition duration-300 group-hover:scale-105 ${
                                active ? 'ring-2 ring-white ring-offset-2 ring-offset-ink-900' : 'opacity-75 group-hover:opacity-100'
                              }`}
                            >
                              {prof.isKids ? (
                                <Sparkles className="h-4 w-4" />
                              ) : (
                                <span className="text-sm font-bold">{prof.name.slice(0, 1).toUpperCase()}</span>
                              )}
                              {active && (
                                <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-ink-950">
                                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                </span>
                              )}
                            </span>
                            <span className="w-full truncate text-center text-[11px] text-zinc-300">
                              {prof.name}
                            </span>
                          </button>
                        )
                      })}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          onOpenCreateProfile()
                        }}
                        className="group flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition hover:bg-white/[0.05]"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-dashed border-white/20 text-zinc-400 transition group-hover:border-white/50 group-hover:text-white">
                          <Plus className="h-4 w-4" />
                        </span>
                        <span className="text-[11px] text-zinc-500">Add</span>
                      </button>
                    </div>

                    <div className="mt-1 space-y-0.5 border-t border-white/[0.07] pt-2">
                      <Link
                        href="/studio"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-zinc-300 transition hover:bg-white/[0.05] hover:text-white lg:hidden"
                      >
                        <BarChart3 className="h-4 w-4 text-zinc-500" />
                        Studio analytics
                      </Link>
                      {userRole === 'ADMIN' && (
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-gold-400 transition hover:bg-gold-500/10"
                        >
                          <Shield className="h-4 w-4" />
                          Admin console
                        </Link>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          onOpenSubscription()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                      >
                        <Crown className="h-4 w-4 text-zinc-500" />
                        Membership & plan
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setMenuOpen(false)
                          await onLogout()
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-rose-300 transition hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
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
                className="rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-ink-950 shadow-[0_8px_30px_-8px_rgba(255,255,255,0.5)] transition hover:-translate-y-px hover:bg-gold-300"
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
        className="glass-strong fixed inset-x-3 bottom-3 z-50 flex items-center justify-around rounded-2xl px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_20px_60px_-10px_rgba(0,0,0,0.9)] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeNav === item.id
          const inner = (
            <>
              {active && <span className="absolute -top-1.5 h-[3px] w-6 rounded-full bg-gold-400" />}
              <Icon className={`h-5 w-5 ${active ? 'text-gold-400' : ''}`} strokeWidth={active ? 2.4 : 1.8} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </>
          )
          const cls = `relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 transition active:scale-95 ${
            active ? 'text-white' : 'text-zinc-500'
          }`
          return onSelectNav ? (
            <button key={item.id} type="button" onClick={() => selectNav(item.id)} className={cls}>
              {inner}
            </button>
          ) : (
            <Link key={item.id} href={item.id === 'home' ? '/' : `/?tab=${item.id}`} className={cls}>
              {inner}
            </Link>
          )
        })}
        <Link
          href="/studio"
          className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 transition active:scale-95 ${
            activeNav === 'studio' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          {activeNav === 'studio' && <span className="absolute -top-1.5 h-[3px] w-6 rounded-full bg-gold-400" />}
          <BarChart3 className={`h-5 w-5 ${activeNav === 'studio' ? 'text-gold-400' : ''}`} strokeWidth={1.8} />
          <span className="text-[10px] font-medium">Studio</span>
        </Link>
      </nav>
    </>
  )
}
