'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  Captions,
  Check,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  Play,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from 'lucide-react'
import { ModalClose, ModalShell, formatDuration } from '@/components/ui/effects'
import { formatMaturityBadge, formatRuntime } from '@/lib/maturity'
import type {
  MaturityRating,
  ReactionType,
  SubscriptionTier,
  TitleDetailData,
} from '@/types/ott'

const inputCls =
  'mt-1.5 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-white placeholder:text-zinc-600 transition focus:border-brand-500/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-brand-500/10 focus:outline-none'

const labelCls = 'text-[14px] font-medium text-zinc-300'

/* ======================================================== TitleDetailModal */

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
  const resumable = title.progressSeconds > 2 && !title.completed

  return (
    <ModalShell open onClose={onClose} labelledBy="detail-title" className="max-w-5xl">
      <ModalClose onClose={onClose} />

      <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]">
        <img src={title.backdropUrl} alt="" className="animate-ken-burns h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900/80 via-transparent to-transparent" />
        <div className="absolute inset-x-5 bottom-5 sm:inset-x-8 sm:bottom-7">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 font-medium tracking-wider text-zinc-200 uppercase backdrop-blur">
              {title.type === 'SERIES' ? 'Series' : 'Film'}
            </span>
            {title.requiredTier !== 'FREE' && (
              <span className="rounded-full border border-brand-500/40 bg-brand-500/15 px-2.5 py-0.5 font-mono tracking-wider text-brand-300 backdrop-blur">
                {title.requiredTier}
              </span>
            )}
          </div>
          <h2
            id="detail-title"
            className="font-display mt-2 text-5xl leading-[0.9] text-white drop-shadow-xl sm:text-7xl"
          >
            {title.name}
          </h2>
          {title.tagline && (
            <p className="mt-2 text-base text-zinc-200 sm:text-lg">{title.tagline}</p>
          )}
        </div>
      </div>

      <div className="space-y-7 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/watch/${title.slug}`}
            className="btn-brand inline-flex items-center gap-2 rounded-md py-2.5 pr-6 pl-5 text-[15px] font-semibold transition hover:-translate-y-px"
          >
            <Play className="h-4 w-4 fill-current" />
            {resumable ? 'Resume' : 'Play'}
          </Link>
          <button
            type="button"
            onClick={() => void onToggleWatchlist(title.id)}
            aria-pressed={title.inWatchlist}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-medium transition ${
              title.inWatchlist
                ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                : 'border-white/15 bg-white/[0.04] text-white hover:border-white/35'
            }`}
          >
            {title.inWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {title.inWatchlist ? 'In My List' : 'My List'}
          </button>
          <div className="flex items-center rounded-full border border-white/15 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => void onReact(title.id, title.reaction === 'LIKE' ? null : 'LIKE')}
              aria-label="I like this"
              aria-pressed={title.reaction === 'LIKE'}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                title.reaction === 'LIKE'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ThumbsUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void onReact(title.id, title.reaction === 'DISLIKE' ? null : 'DISLIKE')}
              aria-label="Not for me"
              aria-pressed={title.reaction === 'DISLIKE'}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                title.reaction === 'DISLIKE'
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ThumbsDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-[1.7fr_1fr]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px] text-zinc-400">
              {title.matchScore > 0 && (
                <span className="font-semibold text-emerald-400">{title.matchScore}% match</span>
              )}
              <span>{title.releaseYear}</span>
              <span className="rounded border border-white/25 px-1.5 text-[12px] font-semibold text-zinc-200">
                {formatMaturityBadge(title.maturityRating)}
              </span>
              <span>{formatRuntime(title.runtimeSeconds)}</span>
              {title.hasMultiAudio && (
                <span className="inline-flex items-center gap-1 rounded border border-white/15 px-1.5 text-[12px]">
                  <AudioLines className="h-3 w-3" /> Multi-audio
                </span>
              )}
              {title.hasCaptions && (
                <span className="inline-flex items-center gap-1 rounded border border-white/15 px-1.5 text-[12px]">
                  <Captions className="h-3 w-3" /> CC
                </span>
              )}
            </div>
            <p className="text-[17px] leading-relaxed text-zinc-200">{title.synopsis}</p>
          </div>

          <dl className="space-y-3 text-[15px]">
            <div>
              <dt className="text-zinc-500">Director</dt>
              <dd className="mt-0.5 text-zinc-100">{title.director}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Cast</dt>
              <dd className="mt-0.5 text-zinc-100">{title.cast.join(', ')}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Genres</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {title.genres.map((g) => (
                  <span key={g} className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[14px] text-zinc-200">
                    {g}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </div>

        {title.seasons.length > 0 && activeSeason && (
          <section className="space-y-4 border-t border-white/[0.07] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-white">Episodes</h3>
              <div className="flex gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
                {title.seasons.map((season) => (
                  <button
                    key={season.id}
                    type="button"
                    onClick={() => setSelectedSeasonNum(season.seasonNumber)}
                    className={`rounded-full px-3.5 py-1 text-[14px] font-medium transition ${
                      activeSeason.seasonNumber === season.seasonNumber
                        ? 'bg-white text-ink-950'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Season {season.seasonNumber}
                  </button>
                ))}
              </div>
            </div>

            <ol className="space-y-2">
              {activeSeason.episodes.map((ep, i) => {
                const pct =
                  ep.progressSeconds && ep.durationSeconds
                    ? Math.min(100, (ep.progressSeconds / ep.durationSeconds) * 100)
                    : 0
                return (
                  <li key={ep.id}>
                    <Link
                      href={`/watch/${title.slug}?video=${encodeURIComponent(ep.slug)}`}
                      className="group flex items-center gap-4 rounded-2xl border border-transparent p-2.5 transition hover:border-white/10 hover:bg-white/[0.04]"
                    >
                      <span className="hidden w-6 shrink-0 text-center font-display text-2xl text-zinc-500 group-hover:text-brand-400 sm:block">
                        {ep.episodeNumber ?? i + 1}
                      </span>
                      <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-xl bg-ink-800 sm:w-40">
                        <img
                          src={ep.thumbnailUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink-950">
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </span>
                        </span>
                        {pct > 0 && (
                          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                            <span className="block h-full bg-brand-400" style={{ width: `${pct}%` }} />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3 [&>p]:min-w-0">
                          <p className="text-[15px] leading-snug font-semibold text-white">{ep.name}</p>
                          <span className="shrink-0 font-mono text-[12px] text-zinc-500">
                            {formatDuration(ep.durationSeconds)}
                          </span>
                        </div>
                        <p className="mt-1 text-[15px] leading-snug text-zinc-400">{ep.synopsis}</p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        )}
      </div>
    </ModalShell>
  )
}

/* ================================================================ AuthModal */

export interface AuthModalProps {
  open: boolean
  onClose: () => void
  onAuthenticated: () => Promise<void>
  /** Opens on the sign-up form instead of sign-in. */
  initialMode?: 'login' | 'register'
  /** Prefills the email field (e.g. from a landing-page capture). */
  initialEmail?: string
}

export const AuthModal = ({
  open,
  onClose,
  onAuthenticated,
  initialMode = 'login',
  initialEmail = '',
}: AuthModalProps) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [email, setEmail] = useState<string>(initialEmail)
  const [password, setPassword] = useState<string>('')
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const [profileName, setProfileName] = useState<string>('Main')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)

  if (!open) return null

  const submitCredentials = async (
    targetEmail: string,
    targetPassword: string,
    forceMode?: 'login' | 'register',
  ): Promise<void> => {
    const effectiveMode = forceMode ?? mode
    setError(null)
    setSubmitting(true)
    try {
      const endpoint = effectiveMode === 'register' ? '/api/auth/register' : '/api/auth/login'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          effectiveMode === 'register'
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
    <ModalShell open onClose={onClose} labelledBy="auth-title" className="max-w-4xl">
      <ModalClose onClose={onClose} />
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        {/* Art panel */}
        <div className="relative hidden min-h-[560px] overflow-hidden md:block">
          <img src="/art/ironclad-dawn-backdrop.jpg" alt="" className="animate-ken-burns absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/10" />
          <div className="absolute inset-x-8 bottom-8">
            <p className="font-mono text-[10px] tracking-[0.22em] text-brand-400 uppercase">AfterHours</p>
            <p className="font-display mt-2 text-5xl leading-none text-white">
              Your seat is waiting.
            </p>
            <ul className="mt-5 space-y-2 text-[15px] text-zinc-300">
              {['Profiles for the whole household', 'Pick up exactly where you left off', 'Watch in 4 languages'].map(
                (t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-brand-400" /> {t}
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>

        {/* Form panel */}
        <div className="p-6 sm:p-9">
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <h2 id="auth-title" className="text-2xl font-semibold tracking-tight text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1.5 text-[15px] text-zinc-400">
            {mode === 'login'
              ? 'Sign in to sync profiles, progress and My List.'
              : 'Start watching in under a minute.'}
          </p>

          <div className="mt-6">
            <p className="text-[12px] font-semibold tracking-[0.16em] text-zinc-500 uppercase">One-click demo</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setMode('login')
                  void submitCredentials('demo@afterhours.tv', 'AfterHours!2026', 'login')
                }}
                className="group relative overflow-hidden rounded-2xl border border-brand-500/35 bg-gradient-to-br from-brand-500/20 to-brand-500/5 p-3 text-left transition hover:border-brand-400/70 disabled:opacity-60"
              >
                <Crown className="h-4 w-4 text-brand-300" />
                <p className="mt-2 text-[15px] font-semibold text-white">Cinema demo</p>
                <p className="text-[12px] text-brand-200/70">All access · 3 profiles</p>
                <ArrowRight className="absolute top-3 right-3 h-4 w-4 -translate-x-1 text-brand-300 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setMode('login')
                  void submitCredentials('free@afterhours.tv', 'AfterHours!2026', 'login')
                }}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-white/30 disabled:opacity-60"
              >
                <Zap className="h-4 w-4 text-zinc-300" />
                <p className="mt-2 text-[15px] font-semibold text-white">Free tier</p>
                <p className="text-[12px] text-zinc-500">See plan gating</p>
                <ArrowRight className="absolute top-3 right-3 h-4 w-4 -translate-x-1 text-zinc-300 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
              </button>
            </div>
          </div>

          <div className="my-6 flex items-center gap-3 text-[12px] tracking-wider text-zinc-600 uppercase">
            <span className="h-px flex-1 bg-white/10" /> or with email <span className="h-px flex-1 bg-white/10" />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submitCredentials(email, password)
            }}
            className="space-y-4"
          >
            {mode === 'register' && (
              <div className="animate-fade-up">
                <label htmlFor="auth-profile" className={labelCls}>
                  Profile name
                </label>
                <input
                  id="auth-profile"
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className={labelCls}>
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="auth-password" className={labelCls}>
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 mt-[3px] flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="animate-fade-in rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[15px] text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-brand flex w-full items-center justify-center gap-2 rounded-md py-3 text-[15px] font-semibold transition disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing in…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="mt-5 text-center text-[15px] text-zinc-500">
            {mode === 'login' ? 'New to AfterHours? ' : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setError(null)
                setMode((m) => (m === 'login' ? 'register' : 'login'))
              }}
              className="font-medium text-brand-400 hover:text-brand-300"
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </ModalShell>
  )
}

/* ======================================================= CreateProfileModal */

export interface CreateProfileModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => Promise<void>
}

const AVATAR_COLORS = ['#f59e0b', '#e11d48', '#38bdf8', '#10b981', '#a855f7', '#f472b6']

const MATURITY_OPTIONS: Array<{ value: MaturityRating; label: string }> = [
  { value: 'G', label: 'G' },
  { value: 'PG', label: 'PG' },
  { value: 'PG13', label: 'PG-13' },
  { value: 'R', label: 'All' },
]

export const CreateProfileModal = ({ open, onClose, onCreated }: CreateProfileModalProps) => {
  const [name, setName] = useState<string>('')
  const [isKids, setIsKids] = useState<boolean>(false)
  const [maxMaturity, setMaxMaturity] = useState<MaturityRating>('R')
  const [avatarColor, setAvatarColor] = useState<string>('#f59e0b')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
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
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalShell open onClose={onClose} labelledBy="profile-title" className="max-w-md">
      <ModalClose onClose={onClose} />
      <form onSubmit={(e) => void handleSubmit(e)} className="p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span
            style={{ backgroundColor: avatarColor, boxShadow: `0 20px 50px -12px ${avatarColor}` }}
            className="flex h-20 w-20 items-center justify-center rounded-3xl text-ink-950 transition-all duration-500 ease-spring"
          >
            {isKids ? (
              <Sparkles className="h-8 w-8" />
            ) : (
              <span className="text-3xl font-bold">{(name || '?').slice(0, 1).toUpperCase()}</span>
            )}
          </span>
          <h2 id="profile-title" className="mt-5 text-xl font-semibold text-white">
            Add a profile
          </h2>
          <p className="mt-1 text-[15px] text-zinc-400">Separate recommendations, progress and My List.</p>
        </div>

        <div className="mt-7 space-y-5">
          <div>
            <label htmlFor="profile-name" className={labelCls}>
              Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={24}
              placeholder="e.g. Movie Night"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <p className={labelCls}>Colour</p>
            <div className="mt-2 flex gap-2.5">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  aria-label={`Avatar colour ${color}`}
                  aria-pressed={avatarColor === color}
                  style={{ backgroundColor: color }}
                  className={`h-8 w-8 rounded-full transition duration-300 ease-spring hover:scale-110 ${
                    avatarColor === color ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-ink-900' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isKids}
            onClick={() => setIsKids((k) => !k)}
            className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
              isKids ? 'border-sky-400/40 bg-sky-500/10' : 'border-white/10 bg-white/[0.03] hover:border-white/20'
            }`}
          >
            <span>
              <span className="block text-[15px] font-semibold text-white">Kids profile</span>
              <span className="block text-[14px] text-zinc-400">Only G and PG titles</span>
            </span>
            <span
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${isKids ? 'bg-sky-400' : 'bg-white/15'}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ease-spring ${
                  isKids ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </span>
          </button>

          {!isKids && (
            <div className="animate-fade-up">
              <p className={labelCls}>Maturity limit</p>
              <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                {MATURITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMaxMaturity(opt.value)}
                    aria-pressed={maxMaturity === opt.value}
                    className={`rounded-lg py-1.5 text-[14px] font-medium transition ${
                      maxMaturity === opt.value ? 'bg-white text-ink-950' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[15px] text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-brand flex w-full items-center justify-center gap-2 rounded-md py-3 text-[15px] font-semibold transition disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create profile
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

/* ======================================================= SubscriptionModal */

export interface SubscriptionModalProps {
  open: boolean
  currentTier: SubscriptionTier
  isSignedIn: boolean
  onClose: () => void
  onTierChanged: () => Promise<void>
  onRequestAuth: () => void
}

export const PLAN_TIERS: Array<{
  id: SubscriptionTier
  name: string
  price: string
  blurb: string
  perks: string[]
  highlight?: boolean
}> = [
  {
    id: 'FREE',
    name: 'Showcase',
    price: '$0',
    blurb: 'A taste of AfterHours',
    perks: ['Flagship multi-audio showcase', 'Family titles', 'Adaptive HLS streaming'],
  },
  {
    id: 'PLUS',
    name: 'Plus',
    price: '$9',
    blurb: 'For regular viewers',
    perks: ['Original series', 'Indie documentaries', '1080p adaptive streaming'],
  },
  {
    id: 'CINEMA',
    name: 'Cinema',
    price: '$16',
    blurb: 'The full experience',
    perks: ['Entire catalog', 'All language dubs', '5 household profiles', '4K-ready adaptive streaming'],
    highlight: true,
  },
]

export const SubscriptionModal = ({
  open,
  currentTier,
  isSignedIn,
  onClose,
  onTierChanged,
  onRequestAuth,
}: SubscriptionModalProps) => {
  const [updating, setUpdating] = useState<SubscriptionTier | null>(null)

  if (!open) return null

  const selectTier = async (tier: SubscriptionTier): Promise<void> => {
    if (!isSignedIn) {
      onClose()
      onRequestAuth()
      return
    }
    setUpdating(tier)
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
      setUpdating(null)
    }
  }

  return (
    <ModalShell open onClose={onClose} labelledBy="plans-title" className="max-w-4xl">
      <ModalClose onClose={onClose} />
      <div className="relative overflow-hidden p-6 sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[100px]" />
        <div className="relative text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-[12px] font-medium tracking-wider text-brand-300 uppercase">
            <Crown className="h-3.5 w-3.5" /> Membership
          </span>
          <h2 id="plans-title" className="font-display mt-4 text-5xl text-white sm:text-6xl">
            Choose how you watch
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-zinc-400">
            Switch any time. Access is enforced on the server, so plan changes apply to streams instantly.
          </p>
        </div>

        <div className="relative mt-8 grid gap-4 md:grid-cols-3">
          {PLAN_TIERS.map((tier) => {
            const active = currentTier === tier.id
            return (
              <div
                key={tier.id}
                className={`relative flex flex-col rounded-3xl border p-6 transition duration-500 ease-cinema hover:-translate-y-1 ${
                  tier.highlight
                    ? 'border-brand-500/50 bg-gradient-to-b from-brand-500/[0.12] to-transparent shadow-[0_30px_80px_-30px_rgba(255,106,26,0.5)]'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                {tier.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                    Most popular
                  </span>
                )}
                <p className="text-[15px] font-semibold text-white">{tier.name}</p>
                <p className="text-[14px] text-zinc-500">{tier.blurb}</p>
                <p className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight text-white">{tier.price}</span>
                  <span className="text-[15px] text-zinc-500">/month</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5 text-[15px] text-zinc-300">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${tier.highlight ? 'text-brand-400' : 'text-zinc-500'}`} />
                      {perk}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={updating !== null || active}
                  onClick={() => void selectTier(tier.id)}
                  className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[15px] font-semibold transition ${
                    active
                      ? 'cursor-default border border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                      : tier.highlight
                        ? 'btn-brand'
                        : 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
                  } disabled:opacity-100`}
                >
                  {updating === tier.id && <Loader2 className="h-4 w-4 animate-spin" />}
                  {active ? (
                    <>
                      <Check className="h-4 w-4" /> Current plan
                    </>
                  ) : (
                    `Switch to ${tier.name}`
                  )}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </ModalShell>
  )
}
