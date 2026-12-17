'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  AudioLines,
  Captions,
  Check,
  ChevronDown,
  Film,
  Gauge,
  Keyboard,
  Laptop,
  ListVideo,
  MonitorPlay,
  PictureInPicture2,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
} from 'lucide-react'
import { BrandLogo } from '@/components/Navbar'
import { AuthModal, PLAN_TIERS } from '@/components/Modals'
import { Reveal, SpotlightCard, formatRating, useScrolled } from '@/components/ui/effects'
import { formatRuntime } from '@/lib/maturity'
import type { TitleCardData } from '@/types/ott'

export interface LandingPageProps {
  catalog: TitleCardData[]
}

const LANGUAGES = [
  { label: 'English', code: 'EN' },
  { label: 'Español', code: 'ES' },
  { label: 'Français', code: 'FR' },
  { label: 'हिन्दी', code: 'HI' },
]

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'What is AfterHours?',
    a: 'AfterHours is a streaming service for original films and series. Every title streams in adaptive HD, and our flagship originals come with audio in English, Español, Français and हिन्दी plus captions in all four.',
  },
  {
    q: 'How much does it cost?',
    a: 'Showcase is free and includes our flagship originals and family titles. Plus is $9/month and adds original series and documentaries in 1080p. Cinema is $16/month for the entire catalog, every language dub and up to 5 household profiles.',
  },
  {
    q: 'Where can I watch?',
    a: 'In any modern browser on your laptop, desktop, tablet or phone. Your progress is saved to your profile, so you can pick up exactly where you left off on another screen.',
  },
  {
    q: 'Can I change the language while watching?',
    a: 'Yes. Open the audio menu in the player and choose a language. Playback keeps going without restarting, and your choice is remembered for next time. Captions switch the same way, in three sizes.',
  },
  {
    q: 'Is AfterHours good for kids?',
    a: 'Create a Kids profile and the catalog is limited to G and PG titles. That filter is enforced on our servers, not just hidden in the app. Every other profile can set its own maturity limit too.',
  },
  {
    q: 'Can I switch plans later?',
    a: 'Any time, from your account menu. Upgrades unlock new titles instantly, and you can move back to the free Showcase plan whenever you like.',
  },
]

/* ------------------------------------------------------------------ pieces */

const EmailCapture = ({ onSubmit, id }: { onSubmit: (email: string) => void; id: string }) => {
  const [email, setEmail] = useState<string>('')
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        onSubmit(email)
      }}
      className="mx-auto flex w-full max-w-2xl flex-col gap-3 sm:flex-row"
    >
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <input
        id={id}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        className="h-16 w-full min-w-0 shrink-0 rounded-lg border sm:w-auto sm:flex-1 border-white/20 bg-black/50 px-5 text-[17px] text-white placeholder:text-zinc-400 backdrop-blur-md transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 focus:outline-none"
      />
      <button
        type="submit"
        className="btn-brand group inline-flex h-16 shrink-0 items-center justify-center gap-2 rounded-lg px-8 text-[19px] font-semibold transition hover:-translate-y-0.5"
      >
        Get started
        <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
      </button>
    </form>
  )
}

const BrowserFrame = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) => (
  <div
    className={`overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-[0_50px_120px_-30px_rgba(0,0,0,0.95),0_0_90px_-40px_rgba(255,106,26,0.55)] ${className}`}
  >
    <div className="flex h-9 items-center gap-2 border-b border-white/[0.06] bg-ink-850 px-4">
      <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
      <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
      <span className="h-3 w-3 rounded-full bg-[#28c840]" />
    </div>
    <img src={src} alt={alt} loading="lazy" className="block w-full" />
  </div>
)

const PhoneFrame = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) => (
  <div
    className={`rounded-[2.6rem] bg-black p-2.5 shadow-[0_40px_100px_-25px_rgba(0,0,0,0.95),0_0_0_2px_#2c2c31,0_0_80px_-30px_rgba(255,106,26,0.6)] ${className}`}
  >
    <span className="relative block">
      <span className="absolute top-2 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
      <img src={src} alt={alt} loading="lazy" className="block w-full rounded-[2.1rem]" />
    </span>
  </div>
)

const SectionHeading = ({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) => (
  <div className="mx-auto max-w-3xl text-center">
    <p className="text-[14px] font-semibold tracking-[0.22em] text-brand-500 uppercase">{eyebrow}</p>
    <h2 className="font-display mt-3 text-6xl leading-[0.92] text-balance text-white md:text-7xl lg:text-8xl">{title}</h2>
    {body && <p className="mx-auto mt-5 max-w-2xl text-[18px] leading-relaxed text-zinc-400 md:text-[20px]">{body}</p>}
  </div>
)

const Bullet = ({ children }: { children: React.ReactNode }) => (
  <li className="flex items-start gap-3 text-[17px] text-zinc-300">
    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
      <Check className="h-3.5 w-3.5" strokeWidth={3} />
    </span>
    {children}
  </li>
)

/* ------------------------------------------------------------------- page */

export const LandingPage = ({ catalog }: LandingPageProps) => {
  const router = useRouter()
  const scrolled = useScrolled(30)
  const [auth, setAuth] = useState<{ open: boolean; mode: 'login' | 'register'; email: string; key: number }>({
    open: false,
    mode: 'register',
    email: '',
    key: 0,
  })
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const openAuth = (mode: 'login' | 'register', email = ''): void =>
    setAuth((a) => ({ open: true, mode, email, key: a.key + 1 }))

  const ranked = useMemo(
    () => [...catalog].sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99)),
    [catalog],
  )
  const seriesCount = catalog.filter((t) => t.type === 'SERIES').length
  const filmCount = catalog.length - seriesCount
  const newestSeries = useMemo(
    () => [...catalog].filter((t) => t.type === 'SERIES').sort((a, b) => b.releaseYear - a.releaseYear)[0] ?? null,
    [catalog],
  )
  const spotlight = ranked.find((t) => t.isFeatured && t.type === 'MOVIE') ?? ranked[0] ?? null
  const originals = ranked.filter((t) => t.id !== spotlight?.id).slice(0, 4)
  const rowA = ranked.slice(0, Math.ceil(ranked.length / 2))
  const rowB = ranked.slice(Math.ceil(ranked.length / 2))
  const wall = ranked.length > 0 ? Array.from({ length: 40 }, (_, i) => ranked[(i * 7) % ranked.length]) : []

  const navLinks = [
    { href: '#features', label: 'Features' },
    { href: '#devices', label: 'Devices' },
    { href: '#plans', label: 'Plans' },
    { href: '#faq', label: 'FAQ' },
  ]

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ink-950 text-zinc-100">
      {/* ------------------------------------------------------------- nav */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          scrolled ? 'bg-ink-950/90 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl' : 'bg-gradient-to-b from-black/80 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-6 px-5 lg:px-10">
          <Link href="/" aria-label="AfterHours home">
            <BrandLogo />
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-9 lg:flex">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="text-[16px] font-medium text-zinc-300 transition hover:text-white">
                {l.label}
              </a>
            ))}
            <Link href="/browse" className="text-[16px] font-medium text-zinc-300 transition hover:text-white">
              Browse
            </Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="rounded-lg px-4 py-2.5 text-[16px] font-semibold text-white transition hover:bg-white/10"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openAuth('register')}
              className="btn-brand hidden rounded-lg px-5 py-2.5 text-[16px] font-semibold transition hover:-translate-y-0.5 sm:inline-flex"
            >
              Start free
            </button>
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------ hero */}
      <section className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden pt-24 pb-20">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <div
            className="absolute top-1/2 left-1/2 grid w-[2600px] grid-cols-10 gap-5 opacity-80"
            style={{ transform: 'translate(-50%,-50%) perspective(1600px) rotateX(24deg) rotateZ(-9deg) scale(1.08)' }}
          >
            {wall.map((t, i) => (
              <img key={`${t.id}-${i}`} src={t.posterUrl} alt="" className="aspect-[2/3] w-full rounded-xl object-cover" />
            ))}
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(14,14,16,0.72),rgba(14,14,16,0.9)_70%)]" />
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink-950 to-transparent" />
          <div className="absolute top-1/3 left-1/2 h-[40rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/15 blur-[140px]" />
        </div>

        <div className="mx-auto max-w-6xl px-5 text-center">
          {newestSeries && (
            <Link
              href={`/watch/${newestSeries.slug}`}
              className="animate-fade-up group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 py-1.5 pr-4 pl-1.5 text-[14px] text-zinc-200 backdrop-blur-md transition hover:border-brand-500/60"
            >
              <span className="rounded-full bg-brand-500 px-2.5 py-0.5 text-[12px] font-bold tracking-wider text-white">NEW</span>
              <span>
                <strong className="font-semibold text-white">{newestSeries.name}</strong> is now streaming
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}

          <h1 className="font-display animate-fade-up mt-7 text-[3.6rem] leading-[0.88] text-white drop-shadow-[0_8px_40px_rgba(0,0,0,0.7)] sm:text-8xl lg:text-[7.4rem] xl:text-[8rem]" style={{ animationDelay: '80ms' }}>
            Unlimited originals.
            <br />
            <span className="text-brand-500">Streamed after dark.</span>
          </h1>

          <p className="animate-fade-up mx-auto mt-7 max-w-2xl text-[19px] leading-relaxed text-zinc-200 md:text-[22px]" style={{ animationDelay: '160ms' }}>
            Films and series in English, Español, Français and हिन्दी, on every screen you own. Plans start at $0.
          </p>

          <div className="animate-fade-up mt-10" style={{ animationDelay: '240ms' }}>
            <p className="mb-4 text-[16px] text-zinc-300">Ready to watch? Enter your email to create your account.</p>
            <EmailCapture id="hero-email" onSubmit={(email) => openAuth('register', email)} />
            <p className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[15px] text-zinc-400">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-500" /> No card needed for Showcase</span>
              <span className="flex items-center gap-2"><Check className="h-4 w-4 text-brand-500" /> Switch plans anytime</span>
              <Link href="/browse" className="flex items-center gap-1.5 font-medium text-white underline-offset-4 hover:underline">
                Browse the catalog <ArrowRight className="h-4 w-4" />
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- marquee */}
      <section aria-label="Now streaming" className="relative py-10">
        <p className="mb-6 text-center text-[14px] font-semibold tracking-[0.22em] text-zinc-500 uppercase">Now streaming on AfterHours</p>
        {[rowA, rowB].map((row, r) => (
          <div key={r} className="group mask-fade-x mb-5 flex overflow-hidden">
            <div
              className="flex shrink-0 gap-5 pr-5 group-hover:[animation-play-state:paused]"
              style={{ animation: `marquee ${r ? 70 : 60}s linear infinite ${r ? 'reverse' : ''}` }}
            >
              {[...row, ...row, ...row].map((t, i) => (
                <Link
                  key={`${t.id}-${i}`}
                  href={`/watch/${t.slug}`}
                  className="group/p relative w-[170px] shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10 transition duration-500 hover:-translate-y-1.5 hover:ring-brand-500/70 md:w-[210px]"
                  aria-label={`Watch ${t.name}`}
                  tabIndex={i < row.length ? 0 : -1}
                >
                  <img src={t.posterUrl} alt="" loading="lazy" className="aspect-[2/3] w-full object-cover transition duration-700 group-hover/p:scale-105" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover/p:opacity-100">
                    <span className="btn-brand flex h-14 w-14 items-center justify-center rounded-full">
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* ---------------------------------------------------------- stats */}
      <section aria-label="AfterHours at a glance" className="mx-auto max-w-[1440px] px-5 py-14 lg:px-10">
        <Reveal>
          <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-900 md:grid-cols-4">
            {[
              { value: `${catalog.length}`, label: 'Original titles', sub: `${filmCount} films · ${seriesCount} series` },
              { value: '4', label: 'Audio languages', sub: 'EN · ES · FR · HI' },
              { value: '1080p', label: 'Adaptive streaming', sub: 'Quality adjusts to your connection' },
              { value: '$0', label: 'To get started', sub: 'Plans from free to $16/mo' },
            ].map((s, i) => (
              <div key={s.label} className={`p-7 md:p-9 ${i % 2 ? 'border-l' : ''} ${i >= 2 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''} border-white/[0.08]`}>
                <p className="font-display text-6xl leading-none text-white md:text-7xl">{s.value}</p>
                <p className="mt-3 text-[17px] font-semibold text-white">{s.label}</p>
                <p className="mt-1 text-[15px] text-zinc-500">{s.sub}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------------------- features */}
      <section id="features" className="scroll-mt-24 space-y-28 py-20 md:space-y-36 md:py-28">
        <SectionHeading
          eyebrow="Why AfterHours"
          title="Made for the way you watch."
          body="Everything you expect from a premium streaming service, plus a few things you didn't know you wanted."
        />

        {/* 1. Languages */}
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 lg:grid-cols-[1fr_1.25fr] lg:gap-20 lg:px-10">
          <Reveal>
            <p className="flex items-center gap-2 text-[15px] font-semibold text-brand-500"><AudioLines className="h-5 w-5" /> Multi-language audio</p>
            <h3 className="font-display mt-3 text-[3.4rem] leading-[0.92] text-balance text-white md:text-6xl xl:text-7xl">Switch language mid-scene.</h3>
            <p className="mt-5 text-[19px] leading-relaxed text-zinc-400">
              Start in English, finish in हिन्दी. Swap dubs from the player at any moment and playback keeps rolling without a reload.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {LANGUAGES.map((l, i) => (
                <span
                  key={l.code}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[16px] font-medium ${
                    i === 0 ? 'border-brand-500 bg-brand-500/15 text-white' : 'border-white/15 bg-white/[0.04] text-zinc-300'
                  }`}
                >
                  <span className="font-mono text-[12px] text-zinc-500">{l.code}</span> {l.label}
                </span>
              ))}
            </div>
            <ul className="mt-8 space-y-3">
              <Bullet>Captions in all four languages, in three sizes</Bullet>
              <Bullet>Your language choice is remembered per profile</Bullet>
            </ul>
          </Reveal>
          <Reveal delayMs={120}>
            <BrowserFrame src="/marketing/player.jpg" alt="AfterHours player with captions and a timeline frame preview" />
          </Reveal>
        </div>

        {/* 2. Home */}
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 lg:grid-cols-[1.25fr_1fr] lg:gap-20 lg:px-10">
          <Reveal className="order-2 lg:order-1" delayMs={120}>
            <BrowserFrame src="/marketing/rails.jpg" alt="AfterHours home with Continue Watching and Trending Now" />
          </Reveal>
          <Reveal className="order-1 lg:order-2">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-brand-500"><ListVideo className="h-5 w-5" /> Personal home</p>
            <h3 className="font-display mt-3 text-[3.4rem] leading-[0.92] text-balance text-white md:text-6xl xl:text-7xl">Pick up right where you left off.</h3>
            <p className="mt-5 text-[19px] leading-relaxed text-zinc-400">
              Your progress is saved every few seconds. Continue Watching, Trending, Top 10 and My List are always one click from play.
            </p>
            <ul className="mt-8 space-y-3">
              <Bullet>Up Next counts down to the following episode</Bullet>
              <Bullet>Search across titles, cast, directors and genres</Bullet>
              <Bullet>New &amp; Popular keeps you on top of fresh releases</Bullet>
            </ul>
          </Reveal>
        </div>

        {/* 3. Profiles */}
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 lg:grid-cols-[1fr_1.25fr] lg:gap-20 lg:px-10">
          <Reveal>
            <p className="flex items-center gap-2 text-[15px] font-semibold text-brand-500"><Sparkles className="h-5 w-5" /> Profiles &amp; Kids Mode</p>
            <h3 className="font-display mt-3 text-[3.4rem] leading-[0.92] text-balance text-white md:text-6xl xl:text-7xl">One account. Everyone&apos;s own picks.</h3>
            <p className="mt-5 text-[19px] leading-relaxed text-zinc-400">
              Every profile gets its own list, progress and language. Kids profiles only ever see G and PG titles, enforced on our servers.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
              {[
                { n: 'Alex', c: '#f59e0b' },
                { n: 'Sam', c: '#38bdf8' },
                { n: 'Late Night', c: '#a855f7' },
                { n: 'Kids', c: '#10b981', kids: true },
              ].map((p) => (
                <div key={p.n} className="flex flex-col items-center gap-2">
                  <span style={{ backgroundColor: p.c }} className="flex h-16 w-16 items-center justify-center rounded-2xl text-ink-950 shadow-lg sm:h-20 sm:w-20 md:h-24 md:w-24">
                    {p.kids ? <Sparkles className="h-9 w-9" /> : <span className="text-3xl font-bold">{p.n[0]}</span>}
                  </span>
                  <span className="text-[15px] text-zinc-300">{p.n}</span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delayMs={120}>
            <BrowserFrame src="/marketing/detail.jpg" alt="Title details with episodes" />
          </Reveal>
        </div>

        {/* feature grid */}
        <div className="mx-auto grid max-w-[1440px] gap-5 px-5 sm:grid-cols-2 lg:grid-cols-3 lg:px-10">
          {[
            { icon: Gauge, t: 'Adaptive HD', d: 'Quality shifts between 480p and 1080p as your connection changes, so the picture never freezes.' },
            { icon: Film, t: 'Real frame previews', d: 'Hover the timeline and see the exact frame before you jump to it.' },
            { icon: Captions, t: 'Captions your way', d: 'Four caption languages in three sizes, on or off with a single key.' },
            { icon: PictureInPicture2, t: 'Picture-in-picture', d: 'Keep watching in a floating window while you do everything else.' },
            { icon: Keyboard, t: 'Keyboard shortcuts', d: 'Space to pause, J and L to skip, C for captions, F for fullscreen.' },
            { icon: MonitorPlay, t: 'Speed control', d: 'Watch at anything from 0.5x to 2x, right from the player.' },
          ].map((f, i) => (
            <Reveal key={f.t} delayMs={i * 60}>
              <SpotlightCard className="h-full rounded-2xl p-7" spotlightColor="rgba(255,106,26,0.14)">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500/15 text-brand-400">
                  <f.icon className="h-6 w-6" />
                </span>
                <h4 className="mt-5 text-[20px] font-semibold text-white">{f.t}</h4>
                <p className="mt-2 text-[16px] leading-relaxed text-zinc-400">{f.d}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------ spotlight */}
      {spotlight && (
        <section aria-label="Featured original" className="mx-auto max-w-[1440px] px-5 py-10 lg:px-10">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-white/10">
              <img src={spotlight.backdropUrl} alt="" className="h-[560px] w-full object-cover md:h-[620px]" />
              <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/70 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent" />
              <div className="absolute inset-y-0 left-0 flex max-w-2xl flex-col justify-center p-8 md:p-14">
                <p className="text-[15px] font-semibold tracking-[0.2em] text-brand-500 uppercase">An AfterHours Original</p>
                <h2 className="font-display mt-3 text-7xl leading-[0.88] text-white md:text-9xl">{spotlight.name}</h2>
                <p className="mt-4 flex flex-wrap items-center gap-3 text-[17px] text-zinc-300">
                  <span className="flex items-center gap-1 font-semibold text-white"><Star className="h-5 w-5 fill-amber-400 text-amber-400" />{formatRating(spotlight.matchScore)}</span>
                  <span>{spotlight.releaseYear}</span>
                  <span>{formatRuntime(spotlight.runtimeSeconds)}</span>
                  <span>{spotlight.genres.slice(0, 2).join(' · ')}</span>
                </p>
                <p className="mt-4 text-[18px] leading-relaxed text-zinc-300">{spotlight.synopsis}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href={`/watch/${spotlight.slug}`} className="btn-brand inline-flex items-center gap-2.5 rounded-lg px-7 py-4 text-[18px] font-semibold transition hover:-translate-y-0.5">
                    <Play className="h-5 w-5 fill-current" /> Watch now
                  </Link>
                  <Link href="/browse" className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-7 py-4 text-[18px] font-semibold text-white backdrop-blur-md transition hover:bg-white/20">
                    See all titles
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
          <div className="mt-5 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {originals.map((t, i) => (
              <Reveal key={t.id} delayMs={i * 70}>
                <Link href={`/watch/${t.slug}`} className="group relative block overflow-hidden rounded-2xl ring-1 ring-white/10 transition hover:ring-brand-500/70">
                  <img src={t.backdropUrl} alt="" loading="lazy" className="aspect-video w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <p className="font-display text-[34px] leading-none text-white">{t.name.toUpperCase()}</p>
                    <p className="mt-1 text-[14px] text-zinc-400">{t.type === 'SERIES' ? 'Series' : 'Film'} · {t.genres[0]}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* -------------------------------------------------------- devices */}
      <section id="devices" className="scroll-mt-24 py-24 md:py-32">
        <SectionHeading
          eyebrow="Watch anywhere"
          title="Every screen. One account."
          body="Stream in your browser on a laptop, desktop, tablet or phone. Start on one screen and finish on another. Your place is saved."
        />
        <Reveal className="relative mx-auto mt-16 max-w-[1240px] px-5 lg:px-10">
          <BrowserFrame src="/marketing/home.jpg" alt="AfterHours on desktop" className="w-[88%]" />
          <PhoneFrame src="/marketing/mobile-home.jpg" alt="AfterHours on a phone" className="absolute right-5 bottom-[-8%] w-[26%] max-w-[300px] rotate-[4deg] lg:right-10" />
        </Reveal>
        <div className="mx-auto mt-24 flex max-w-3xl flex-wrap items-center justify-center gap-x-12 gap-y-5 px-5 text-zinc-300">
          {[
            { icon: Laptop, t: 'Laptop & desktop' },
            { icon: Tablet, t: 'Tablet' },
            { icon: Smartphone, t: 'Phone' },
          ].map((d) => (
            <span key={d.t} className="flex items-center gap-3 text-[18px] font-medium">
              <d.icon className="h-7 w-7 text-brand-500" /> {d.t}
            </span>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------- plans */}
      <section id="plans" className="scroll-mt-24 py-24 md:py-32">
        <SectionHeading eyebrow="Plans" title="Pick your plan. Change it anytime." body="Start free and upgrade when you're ready. Prices in USD." />
        <div className="mx-auto mt-16 grid max-w-[1240px] gap-6 px-5 md:grid-cols-3 lg:px-10">
          {PLAN_TIERS.map((tier, i) => (
            <Reveal key={tier.id} delayMs={i * 90}>
              <div
                className={`relative flex h-full flex-col rounded-3xl border p-8 transition duration-500 hover:-translate-y-1.5 ${
                  tier.highlight
                    ? 'border-brand-500/60 bg-gradient-to-b from-brand-500/[0.14] to-ink-900 shadow-[0_40px_100px_-40px_rgba(255,106,26,0.7)]'
                    : 'border-white/10 bg-ink-900'
                }`}
              >
                {tier.highlight && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-4 py-1 text-[12px] font-bold tracking-wider text-white uppercase">
                    Most popular
                  </span>
                )}
                <p className="text-[20px] font-semibold text-white">{tier.name}</p>
                <p className="text-[15px] text-zinc-500">{tier.blurb}</p>
                <p className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-display text-7xl leading-none text-white">{tier.price}</span>
                  <span className="text-[16px] text-zinc-500">/month</span>
                </p>
                <ul className="mt-7 flex-1 space-y-3.5">
                  {tier.perks.map((perk) => (
                    <Bullet key={perk}>{perk}</Bullet>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className={`mt-9 w-full rounded-xl py-4 text-[17px] font-semibold transition ${
                    tier.highlight ? 'btn-brand' : 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
                  }`}
                >
                  {tier.id === 'FREE' ? 'Start free' : `Choose ${tier.name}`}
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ FAQ */}
      <section id="faq" className="scroll-mt-24 py-24 md:py-32">
        <SectionHeading eyebrow="FAQ" title="Questions, answered." />
        <div className="mx-auto mt-14 max-w-4xl space-y-3 px-5">
          {FAQS.map((f, i) => {
            const open = openFaq === i
            return (
              <div key={f.q} className={`overflow-hidden rounded-2xl border transition ${open ? 'border-white/15 bg-ink-850' : 'border-white/[0.07] bg-ink-900 hover:bg-ink-850'}`}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : i)}
                  aria-expanded={open}
                  aria-controls={`faq-${i}`}
                  className="flex w-full items-center justify-between gap-6 px-7 py-6 text-left"
                >
                  <span className="text-[19px] font-semibold text-white md:text-[21px]">{f.q}</span>
                  <ChevronDown className={`h-6 w-6 shrink-0 text-brand-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                </button>
                <div id={`faq-${i}`} role="region" className={`grid transition-all duration-500 ease-cinema ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <p className="overflow-hidden px-7 text-[17px] leading-relaxed text-zinc-400">
                    <span className="block pb-7">{f.a}</span>
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ------------------------------------------------------ final CTA */}
      <section className="relative overflow-hidden py-28 md:py-36">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 h-[36rem] w-[64rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/20 blur-[150px]" />
        </div>
        <Reveal className="mx-auto max-w-4xl px-5 text-center">
          <h2 className="font-display text-7xl leading-[0.9] text-white md:text-9xl">
            Ready when the <span className="text-brand-500">lights go down.</span>
          </h2>
          <p className="mx-auto mt-6 mb-10 max-w-xl text-[19px] text-zinc-400">Create your account in under a minute and start with the free Showcase plan.</p>
          <EmailCapture id="cta-email" onSubmit={(email) => openAuth('register', email)} />
        </Reveal>
      </section>

      {/* --------------------------------------------------------- footer */}
      <footer className="border-t border-white/[0.08] bg-ink-900/60">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-10">
          <div>
            <BrandLogo />
            <p className="mt-4 max-w-xs text-[16px] leading-relaxed text-zinc-400">
              Original films and series, streamed in four languages on every screen.
            </p>
          </div>
          {[
            { h: 'Product', links: [['Features', '#features'], ['Devices', '#devices'], ['Plans', '#plans'], ['FAQ', '#faq']] },
            { h: 'Watch', links: [['Browse all', '/browse'], ['New & Popular', '/browse?tab=new'], ['Series', '/browse?tab=series'], ['Films', '/browse?tab=movies']] },
          ].map((col) => (
            <div key={col.h}>
              <p className="text-[14px] font-semibold tracking-[0.18em] text-zinc-500 uppercase">{col.h}</p>
              <ul className="mt-5 space-y-3">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    {href.startsWith('#') ? (
                      <a href={href} className="text-[16px] text-zinc-300 transition hover:text-white">{label}</a>
                    ) : (
                      <Link href={href} className="text-[16px] text-zinc-300 transition hover:text-white">{label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-[14px] font-semibold tracking-[0.18em] text-zinc-500 uppercase">Account</p>
            <ul className="mt-5 space-y-3">
              <li><button type="button" onClick={() => openAuth('login')} className="text-[16px] text-zinc-300 transition hover:text-white">Sign in</button></li>
              <li><button type="button" onClick={() => openAuth('register')} className="text-[16px] text-zinc-300 transition hover:text-white">Create account</button></li>
              <li><Link href="/studio" className="text-[16px] text-zinc-300 transition hover:text-white">Studio analytics</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/[0.06]">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-5 py-6 text-[14px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between lg:px-10">
            <p>© {new Date().getFullYear()} AfterHours. All rights reserved.</p>
            <p>Made for late nights. 🍿</p>
          </div>
        </div>
      </footer>

      <AuthModal
        key={auth.key}
        open={auth.open}
        initialMode={auth.mode}
        initialEmail={auth.email}
        onClose={() => setAuth((a) => ({ ...a, open: false }))}
        onAuthenticated={async () => {
          router.push('/browse')
          router.refresh()
        }}
      />
    </div>
  )
}
