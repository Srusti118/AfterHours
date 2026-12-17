'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ChevronDown, LogOut, Plus, Search, Sparkles, User, X } from 'lucide-react'
import type { ProfileSummary, SubscriptionTier, UserRole } from '@/types/ott'

export interface NavbarProps {
  activeNav: 'home' | 'movies' | 'series' | 'mylist' | 'studio'
  onSelectNav?: (nav: 'home' | 'movies' | 'series' | 'mylist') => void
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
  const [searchOpen, setSearchOpen] = useState<boolean>(Boolean(searchQuery))
  const [menuOpen, setMenuOpen] = useState<boolean>(false)

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 md:px-10">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            onClick={() => onSelectNav?.('home')}
            className="text-base font-semibold tracking-tight text-white"
          >
            After<span className="text-[#d9a94e]">Hours</span>
          </Link>

          <nav className="hidden items-center gap-5 md:flex">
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
                  className={`text-xs font-medium transition ${
                    activeNav === item.id ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              ) : (
                <Link
                  key={item.id}
                  href={item.id === 'home' ? '/' : `/?tab=${item.id}`}
                  className="text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
                >
                  {item.label}
                </Link>
              ),
            )}

            <Link
              href="/studio"
              className={`text-xs font-medium transition ${
                activeNav === 'studio' ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Studio
            </Link>

            {userRole === 'ADMIN' && (
              <Link
                href="/admin"
                className="text-xs font-medium text-[#d9a94e] transition hover:text-[#e5ba65]"
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {onSearchChange && (
            <div className="relative flex items-center">
              {searchOpen ? (
                <div className="flex items-center rounded-md border border-white/15 bg-[#111115] px-2.5 py-1">
                  <Search className="h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search titles, directors..."
                    autoFocus
                    className="ml-2 w-36 bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none sm:w-48"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('')
                      setSearchOpen(false)
                    }}
                    aria-label="Clear search"
                    className="ml-1 text-zinc-500 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search catalog"
                  className="rounded-md p-1.5 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSubscription}
            className="hidden rounded-md border border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition hover:border-white/25 hover:text-white sm:inline-block"
          >
            {subscriptionTier}
          </button>

          {userEmail ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-md border border-white/10 bg-[#111115] py-1 pr-2.5 pl-1.5 text-xs text-zinc-200 transition hover:border-white/25"
              >
                <span
                  style={{ backgroundColor: activeProfile?.avatarColor ?? '#d9a94e' }}
                  className="flex h-5 w-5 items-center justify-center rounded text-zinc-950"
                >
                  {activeProfile?.isKids ? (
                    <Sparkles className="h-3 w-3" />
                  ) : (
                    <User className="h-3 w-3" />
                  )}
                </span>
                <span className="hidden sm:inline">{activeProfile?.name ?? 'Profile'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-lg border border-white/10 bg-[#111115] p-1.5 shadow-xl">
                  <div className="border-b border-white/[0.07] px-2.5 py-2">
                    <p className="truncate text-xs font-medium text-white">{userEmail}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                      {subscriptionTier} · {userRole ?? 'VIEWER'}
                    </p>
                  </div>

                  <div className="py-1">
                    {profiles.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false)
                          await onSwitchProfile(prof.id)
                        }}
                        className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition ${
                          prof.id === activeProfile?.id
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            style={{ backgroundColor: prof.avatarColor }}
                            className="h-2 w-2 rounded-full"
                          />
                          <span>{prof.name}</span>
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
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
                      className="mt-0.5 flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>New Profile</span>
                    </button>
                  </div>

                  <div className="border-t border-white/[0.07] pt-1">
                    {userRole === 'ADMIN' && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded px-2.5 py-1.5 text-xs text-[#d9a94e] hover:bg-white/[0.05]"
                      >
                        Admin Console
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenSubscription()
                      }}
                      className="flex w-full items-center rounded px-2.5 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/[0.05]"
                    >
                      Change Plan
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false)
                        await onLogout()
                      }}
                      className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-rose-400 hover:bg-rose-500/10"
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
              className="rounded-md bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
