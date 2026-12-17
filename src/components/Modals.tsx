'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  Check,
  Crown,
  Play,
  Plus,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
import type {
  MaturityRating,
  ReactionType,
  SubscriptionTier,
  TitleDetailData,
} from '@/types/ott'

export interface TitleDetailModalProps {
  title: TitleDetailData | null
  onClose: () => void
  onToggleWatchlist: (titleId: string) => Promise<void>
  onReact: (titleId: string, reaction: ReactionType | null) => Promise<void>
}

export const TitleDetailModal = ({
  title,
  onClose,
  onToggleWatchlist,
  onReact,
}: TitleDetailModalProps) => {
  const [selectedSeasonNum, setSelectedSeasonNum] = useState<number>(1)

  if (!title) return null

  const activeSeason =
    title.seasons.find((s) => s.seasonNumber === selectedSeasonNum) ?? title.seasons[0]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[28px] border border-[#e6c27a]/25 bg-[#0c0e17] shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-20 rounded-full bg-black/70 p-2 text-slate-200 hover:bg-black hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative aspect-video w-full overflow-hidden">
          <img
            src={title.backdropUrl}
            alt={title.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e17] via-[#0c0e17]/40 to-transparent" />
          <div className="absolute inset-x-7 bottom-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="rounded-full border border-[#e6c27a]/40 bg-[#e6c27a]/15 px-3 py-0.5 text-[11px] font-semibold tracking-wider text-[#f3d799]">
                {title.type} · {title.requiredTier} TIER
              </span>
              <h2 className="font-display mt-2 text-3xl font-semibold text-[#f8f6f1] md:text-4xl">
                {title.name}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/watch/${title.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f3d799] to-[#c99b44] px-6 py-2.5 text-sm font-semibold text-[#07080d] shadow-lg transition hover:brightness-105"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Play</span>
              </Link>
              <button
                type="button"
                onClick={() => void onToggleWatchlist(title.id)}
                className="rounded-xl border border-white/20 bg-black/60 p-2.5 text-white hover:border-amber-400"
                title="My List"
              >
                {title.inWatchlist ? (
                  <Check className="h-4 w-4 text-amber-400" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  void onReact(title.id, title.reaction === 'LIKE' ? null : 'LIKE')
                }
                className={`rounded-xl border p-2.5 transition ${
                  title.reaction === 'LIKE'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : 'border-white/20 bg-black/60 text-slate-200 hover:border-white/40'
                }`}
                title="Like"
              >
                <ThumbsUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  void onReact(title.id, title.reaction === 'DISLIKE' ? null : 'DISLIKE')
                }
                className={`rounded-xl border p-2.5 transition ${
                  title.reaction === 'DISLIKE'
                    ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                    : 'border-white/20 bg-black/60 text-slate-200 hover:border-white/40'
                }`}
                title="Dislike"
              >
                <ThumbsDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="font-semibold text-emerald-400">{title.matchScore}% Match</span>
            <span>{title.releaseYear}</span>
            <span className="rounded border border-white/20 px-1.5 py-0.5">
              {formatMaturityBadge(title.maturityRating)}
            </span>
            <span>{formatRuntime(title.runtimeSeconds)}</span>
            {title.hasMultiAudio && (
              <span className="rounded bg-white/10 px-2 py-0.5 text-amber-300">Multi-Audio</span>
            )}
            {title.hasCaptions && (
              <span className="rounded bg-white/10 px-2 py-0.5">WebVTT CC</span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-slate-200">{title.synopsis}</p>

          <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-slate-400">Director</p>
              <p className="mt-0.5 font-medium text-white">{title.director}</p>
            </div>
            <div>
              <p className="text-slate-400">Cast</p>
              <p className="mt-0.5 font-medium text-white">{title.cast.join(', ')}</p>
            </div>
            <div>
              <p className="text-slate-400">Genres</p>
              <p className="mt-0.5 font-medium text-white">{title.genres.join(', ')}</p>
            </div>
          </div>

          {title.seasons.length > 0 && activeSeason && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Episodes</h3>
                <div className="flex gap-1.5">
                  {title.seasons.map((season) => (
                    <button
                      key={season.id}
                      type="button"
                      onClick={() => setSelectedSeasonNum(season.seasonNumber)}
                      className={`rounded-lg px-3 py-1 text-xs font-medium ${
                        activeSeason.seasonNumber === season.seasonNumber
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/10 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      Season {season.seasonNumber}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {activeSeason.episodes.map((ep) => (
                  <Link
                    key={ep.id}
                    href={`/watch/${title.slug}?video=${encodeURIComponent(ep.slug)}`}
                    className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-amber-400/40 hover:bg-white/[0.06]"
                  >
                    <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                      <img
                        src={ep.thumbnailUrl}
                        alt={ep.name}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                        <Play className="h-5 w-5 fill-white text-white" />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{ep.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{ep.synopsis}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-slate-400">
                      {ep.durationSeconds}s
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export interface AuthModalProps {
  open: boolean
  onClose: () => void
  onAuthenticated: () => Promise<void>
}

export const AuthModal = ({ open, onClose, onAuthenticated }: AuthModalProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [profileName, setProfileName] = useState<string>('Main')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)

  if (!open) return null

  const submitCredentials = async (targetEmail: string, targetPassword: string): Promise<void> => {
    setError(null)
    setSubmitting(true)
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'register'
            ? { email: targetEmail, password: targetPassword, profileName }
            : { email: targetEmail, password: targetPassword },
        ),
      })
      const json = (await res.json()) as { message?: string }
      if (!res.ok) {
        setError(json.message ?? 'Authentication failed')
        return
      }
      await onAuthenticated()
      onClose()
    } catch {
      setError('Network error while signing in')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl">
      <div className="relative w-full max-w-md rounded-[28px] border border-[#e6c27a]/25 bg-[#0c0e17] p-7 shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close auth dialog"
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-bold text-white">
          {mode === 'login' ? 'Sign In to AfterHours' : 'Create AfterHours Account'}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Sync profiles, Continue Watching progress, My List, and tier access.
        </p>

        {/* Instant Demo Accounts */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setMode('login')
              void submitCredentials('demo@afterhours.tv', 'AfterHours!2026')
            }}
            className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-left text-xs text-amber-200 hover:bg-amber-500/25"
          >
            <p className="font-bold">Cinema Demo</p>
            <p className="text-[10px] text-amber-300/80">All tiers + 3 profiles</p>
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setMode('login')
              void submitCredentials('free@afterhours.tv', 'AfterHours!2026')
            }}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/10"
          >
            <p className="font-bold">Free Tier</p>
            <p className="text-[10px] text-slate-400">Tests 403 gating</p>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void submitCredentials(email, password)
          }}
          className="mt-5 space-y-3"
        >
          {mode === 'register' && (
            <div>
              <label className="text-xs text-slate-300">Primary Profile Name</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="text-xs text-slate-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-slate-300">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gradient-to-r from-[#f3d799] to-[#c99b44] py-2.5 text-sm font-semibold text-[#07080d] transition hover:brightness-105 disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setMode((m) => (m === 'login' ? 'register' : 'login'))}
          className="mt-4 w-full text-center text-xs text-slate-400 hover:text-amber-300"
        >
          {mode === 'login' ? 'Need an account? Register here' : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  )
}

export interface CreateProfileModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => Promise<void>
}

export const CreateProfileModal = ({ open, onClose, onCreated }: CreateProfileModalProps) => {
  const [name, setName] = useState<string>('')
  const [isKids, setIsKids] = useState<boolean>(false)
  const [maxMaturity, setMaxMaturity] = useState<MaturityRating>('R')
  const [avatarColor, setAvatarColor] = useState<string>('#f59e0b')
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    const res = await fetch('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, isKids, maxMaturity, avatarColor }),
    })
    const json = (await res.json()) as { message?: string }
    if (!res.ok) {
      setError(json.message ?? 'Could not create profile')
      return
    }
    setName('')
    await onCreated()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl">
      <div className="relative w-full max-w-md rounded-[28px] border border-[#e6c27a]/25 bg-[#0c0e17] p-7 shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-lg font-bold text-white">Add Household Profile</h2>
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div>
            <label className="text-xs text-slate-300">Profile Name</label>
            <input
              type="text"
              required
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
            <div>
              <p className="text-xs font-semibold text-white">Kids Mode</p>
              <p className="text-[11px] text-slate-400">Restricts catalog to G / PG titles</p>
            </div>
            <input
              type="checkbox"
              checked={isKids}
              onChange={(e) => setIsKids(e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </div>

          {!isKids && (
            <div>
              <label className="text-xs text-slate-300">Max Maturity Rating</label>
              <select
                value={maxMaturity}
                onChange={(e) => setMaxMaturity(e.target.value as MaturityRating)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
              >
                <option value="G">G</option>
                <option value="PG">PG</option>
                <option value="PG13">PG-13</option>
                <option value="R">R (All Titles)</option>
              </select>
            </div>
          )}

          <div>
            <label className="text-xs text-slate-300">Avatar Accent</label>
            <div className="mt-2 flex gap-2">
              {['#f59e0b', '#e11d48', '#38bdf8', '#10b981', '#a855f7'].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  style={{ backgroundColor: color }}
                  className={`h-7 w-7 rounded-full ${
                    avatarColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-[#10121a]' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Create Profile
          </button>
        </form>
      </div>
    </div>
  )
}

export interface SubscriptionModalProps {
  open: boolean
  currentTier: SubscriptionTier
  isSignedIn: boolean
  onClose: () => void
  onTierChanged: () => Promise<void>
  onRequestAuth: () => void
}

export const SubscriptionModal = ({
  open,
  currentTier,
  isSignedIn,
  onClose,
  onTierChanged,
  onRequestAuth,
}: SubscriptionModalProps) => {
  const [updating, setUpdating] = useState<boolean>(false)

  if (!open) return null

  const tiers: Array<{ id: SubscriptionTier; name: string; price: string; perks: string }> = [
    {
      id: 'FREE',
      name: 'Free Showcase',
      price: '$0/mo',
      perks: 'Access flagship multi-audio HLS showcase & family titles',
    },
    {
      id: 'PLUS',
      name: 'AfterHours Plus',
      price: '$9/mo',
      perks: 'Unlocks Original Series & Indie Documentaries in 1080p ABR',
    },
    {
      id: 'CINEMA',
      name: 'AfterHours Cinema',
      price: '$16/mo',
      perks: 'Full catalog, 4K-ready ABR, multi-language dubs & 5 profiles',
    },
  ]

  const selectTier = async (tier: SubscriptionTier): Promise<void> => {
    if (!isSignedIn) {
      onClose()
      onRequestAuth()
      return
    }
    setUpdating(true)
    try {
      const res = await fetch('/api/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      })
      if (res.ok) {
        await onTierChanged()
        onClose()
      }
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl">
      <div className="relative w-full max-w-2xl rounded-[28px] border border-[#e6c27a]/25 bg-[#0c0e17] p-7 shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-amber-400">
          <Crown className="h-5 w-5" />
          <h2 className="text-xl font-bold text-white">Membership & Entitlement Tiers</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Switch tiers anytime to test server-enforced entitlement checks on gated streams.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {tiers.map((tier) => {
            const active = currentTier === tier.id
            return (
              <div
                key={tier.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 ${
                  active
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-white">{tier.name}</p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-400">{tier.price}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{tier.perks}</p>
                </div>
                <button
                  type="button"
                  disabled={updating || active}
                  onClick={() => void selectTier(tier.id)}
                  className={`mt-4 w-full rounded-xl py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  {active ? 'Current Plan' : `Switch to ${tier.id}`}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
