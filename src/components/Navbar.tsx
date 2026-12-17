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
    FREE: 'border-white/15 bg-white/[0.04] text-slate-300',
    PLUS: 'border-sky-300/30 bg-sky-500/10 text-sky-200',
    CINEMA: 'border-[#e6c27a]/45 bg-[#e6c27a]/12 text-[#f3d799]',
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#e6c27a]/12 bg-[#05060b]/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 md:px-10">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            onClick={() => onSelectNav?.('home')}
            className="group flex items-center gap-3 text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e6c27a]/40 bg-gradient-to-br from-[#f3d799] via-[#d4af37] to-[#8a6220] text-[#07080d] shadow-[0_0_28px_rgba(230,194,122,0.28)] transition duration-300 ease-royal group-hover:scale-105">
              <Moon className="h-4.5 w-4.5 fill-current" />
            </span>
            <div className="leading-none">
              <span className="font-display text-xl font-semibold tracking-wide text-[#f8f6f1]">
                After<span className="text-[#e6c27a]">Hours</span>
              </span>
              <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.28em] text-[#98a0b3]">
                Private Cinema
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {(
              [
                { id: 'home', label: 'Salon' },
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
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition duration-300 ease-royal ${
                    activeNav === item.id
                      ? 'bg-[#e6c27a]/15 text-[#f3d799] ring-1 ring-[#e6c27a]/35'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-[#f8f6f1]'
                  }`}
                >
                  {item.label}
                </button>
              ) : (
                <Link
                  key={item.id}
                  href={item.id === 'home' ? '/' : `/?tab=${item.id}`}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide text-slate-400 transition duration-300 ease-royal hover:bg-white/[0.04] hover:text-[#f8f6f1]"
                >
                  {item.label}
                </Link>
              ),
            )}

            <Link
              href="/studio"
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition duration-300 ease-royal ${
                activeNav === 'studio'
                  ? 'bg-[#e6c27a]/15 text-[#f3d799] ring-1 ring-[#e6c27a]/35'
                  : 'text-slate-400 hover:bg-white/[0.04] hover:text-[#f8f6f1]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Studio</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {onSearchChange && (
            <div className="relative flex items-center">
              {searchOpen ? (
                <div className="flex items-center rounded-full border border-[#e6c27a]/25 bg-[#0c0e17]/90 px-3.5 py-1.5 shadow-inner transition-all duration-300">
                  <Search className="h-3.5 w-3.5 text-[#e6c27a]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Titles, directors, genres..."
                    autoFocus
                    className="ml-2 w-36 bg-transparent text-xs text-[#f8f6f1] placeholder:text-slate-500 focus:outline-none sm:w-52"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('')
                      setSearchOpen(false)
                    }}
                    aria-label="Clear search"
                    className="ml-1 text-slate-400 transition hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search catalog"
                  className="rounded-full border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition duration-300 hover:border-[#e6c27a]/40 hover:text-[#f3d799]"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSubscription}
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-wider transition duration-300 hover:brightness-110 sm:flex ${tierColors[subscriptionTier]}`}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>{subscriptionTier}</span>
          </button>

          {userEmail ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] py-1 pr-3 pl-1.5 text-xs font-medium text-[#f8f6f1] transition duration-300 hover:border-[#e6c27a]/45"
              >
                <span
                  style={{ backgroundColor: activeProfile?.avatarColor ?? '#e6c27a' }}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-950 shadow-sm"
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
                <div className="absolute right-0 mt-2.5 w-68 rounded-2xl border border-[#e6c27a]/20 bg-[#0c0e17]/98 p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <p className="truncate text-xs font-medium text-[#f8f6f1]">{userEmail}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#e6c27a]">
                      <ShieldCheck className="h-3 w-3" />
                      <span>{subscriptionTier} Patron</span>
                    </p>
                  </div>

                  <div className="py-2">
                    <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Household Profiles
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
                            ? 'bg-[#e6c27a]/15 text-[#f3d799]'
                            : 'text-slate-200 hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            style={{ backgroundColor: prof.avatarColor }}
                            className="h-2.5 w-2.5 rounded-full"
                          />
                          <span>{prof.name}</span>
                        </span>
                        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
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
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#e6c27a]" />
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
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                    >
                      <Crown className="h-3.5 w-3.5 text-[#e6c27a]" />
                      <span>Membership Tiers</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false)
                        await onLogout()
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-rose-300 transition hover:bg-rose-500/10"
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
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f3d799] to-[#c99b44] px-4 py-1.5 text-xs font-semibold text-[#07080d] shadow-[0_0_24px_rgba(230,194,122,0.28)] transition duration-300 hover:brightness-110"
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
