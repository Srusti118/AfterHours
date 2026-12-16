'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  BarChart3,
  ChevronDown,
  Crown,
  LogIn,
  LogOut,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import type { ProfileSummary, SubscriptionTier } from '@/types/ott'

export interface NavbarProps {
  activeNav: 'home' | 'movies' | 'series' | 'mylist' | 'studio'
  onSelectNav?: (nav: 'home' | 'movies' | 'series' | 'mylist') => void
  searchQuery?: string
  onSearchChange?: (q: string) => void
  userEmail: string | null
  subscriptionTier: SubscriptionTier
  profiles: ProfileSummary[]
  activeProfile: ProfileSummary | null
  onSwitchProfile: (profileId: string) => Promise<void>
  onOpenAuth: () => void
  onOpenCreateProfile: () => void
  onOpenSubscription: () => void
  onLogout: () => Promise<void>
}

export const Navbar = ({
  activeNav,
  onSelectNav,
  searchQuery = '',
  onSearchChange,
  userEmail,
  subscriptionTier,
  profiles,
  activeProfile,
  onSwitchProfile,
  onOpenAuth,
  onOpenCreateProfile,
  onOpenSubscription,
  onLogout,
}: NavbarProps) => {
  const [searchOpen, setSearchOpen] = useState<boolean>(Boolean(searchQuery))
  const [menuOpen, setMenuOpen] = useState<boolean>(false)

  const tierColors: Record<SubscriptionTier, string> = {
    FREE: 'border-slate-500/40 bg-slate-800/70 text-slate-200',
    PLUS: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
    CINEMA: 'border-amber-400/50 bg-amber-500/15 text-amber-300',
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07080d]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 md:px-8">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            onClick={() => onSelectNav?.('home')}
            className="flex items-center gap-2.5 text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-rose-600 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.4)]">
              <Moon className="h-5 w-5 fill-current" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              After<span className="text-amber-400">Hours</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {(
              [
                { id: 'home', label: 'Browse' },
                { id: 'series', label: 'Series' },
                { id: 'movies', label: 'Films' },
                { id: 'mylist', label: 'My List' },
              ] as const
            ).map((item) =>
              onSelectNav ? (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    activeNav === item.id
                      ? 'bg-white/10 text-white'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ) : (
                <Link
                  key={item.id}
                  href={item.id === 'home' ? '/' : `/?tab=${item.id}`}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-slate-100"
                >
                  {item.label}
                </Link>
              ),
            )}

            <Link
              href="/studio"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeNav === 'studio'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Studio</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {onSearchChange && (
            <div className="relative flex items-center">
              {searchOpen ? (
                <div className="flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1.5">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Titles, directors, genres..."
                    autoFocus
                    className="ml-2 w-36 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none sm:w-52"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('')
                      setSearchOpen(false)
                    }}
                    aria-label="Clear search"
                    className="ml-1 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search catalog"
                  className="rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/25 hover:text-white"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSubscription}
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:brightness-110 sm:flex ${tierColors[subscriptionTier]}`}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>{subscriptionTier}</span>
          </button>

          {userEmail ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pr-2.5 pl-1.5 text-xs font-medium text-white transition hover:border-amber-400/40"
              >
                <span
                  style={{ backgroundColor: activeProfile?.avatarColor ?? '#f59e0b' }}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-950"
                >
                  {activeProfile?.isKids ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="hidden sm:inline">{activeProfile?.name ?? 'Profile'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-white/15 bg-[#10121a]/95 p-2 shadow-2xl backdrop-blur-xl">
                  <div className="border-b border-white/10 px-3 py-2">
                    <p className="truncate text-xs font-medium text-white">{userEmail}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-400">
                      <ShieldCheck className="h-3 w-3" />
                      <span>{subscriptionTier} Membership</span>
                    </p>
                  </div>

                  <div className="py-1.5">
                    <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Switch Profile
                    </p>
                    {profiles.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false)
                          await onSwitchProfile(prof.id)
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          prof.id === activeProfile?.id
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'text-slate-200 hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            style={{ backgroundColor: prof.avatarColor }}
                            className="h-2.5 w-2.5 rounded-full"
                          />
                          <span>{prof.name}</span>
                        </span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {prof.isKids ? 'KIDS' : prof.maxMaturity}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenCreateProfile()
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5 text-amber-400" />
                      <span>Add Household Profile</span>
                    </button>
                  </div>

                  <div className="border-t border-white/10 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenSubscription()
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5 hover:text-white"
                    >
                      <Crown className="h-3.5 w-3.5 text-amber-400" />
                      <span>Change Subscription Tier</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false)
                        await onLogout()
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
