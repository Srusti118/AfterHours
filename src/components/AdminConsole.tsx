'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  Film,
  HardDrive,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import type { MaturityRating, SubscriptionTier, TitleType, UserRole } from '@/types/ott'

interface AdminTitleRow {
  id: string
  slug: string
  type: TitleType
  name: string
  tagline: string
  synopsis: string
  releaseYear: number
  maturityRating: MaturityRating
  posterUrl: string
  director: string
  genres: string[]
  requiredTier: SubscriptionTier
  isFeatured: boolean
  trendingRank: number | null
  _count: {
    videoAssets: number
    watchProgress: number
    watchlist: number
  }
}

interface AdminUserRow {
  id: string
  email: string
  role: UserRole
  subscriptionTier: SubscriptionTier
  createdAt: string
  _count: {
    profiles: number
  }
}

interface AdminStreamRow {
  id: string
  slug: string
  name: string
  titleName: string
  titleSlug: string
  requiredTier: SubscriptionTier
  durationSeconds: number
  hlsManifestPath: string
  spriteVttPath: string | null
  qualities: string[]
  audioTracks: Array<{ code: string; label: string }>
  subtitleTracks: Array<{ code: string; label: string }>
  manifestReady: boolean
  spritesReady: boolean
}

export interface AdminConsoleProps {
  adminEmail: string
}

type AdminTab = 'catalog' | 'users' | 'streams'

const POSTER_CHOICES = [
  { label: 'Midnight Meridian', url: '/art/midnight-meridian-poster.jpg' },
  { label: 'Ironclad Dawn', url: '/art/ironclad-dawn-poster.jpg' },
  { label: 'Obsidian Protocol', url: '/art/obsidian-protocol-poster.jpg' },
  { label: 'Night Shift', url: '/art/night-shift-poster.jpg' },
  { label: 'Neon Solstice', url: '/art/neon-solstice-poster.jpg' },
  { label: 'Citadel of Ash', url: '/art/citadel-of-ash-poster.jpg' },
  { label: 'Amber Horizon', url: '/art/amber-horizon-poster.jpg' },
  { label: 'Velvet Orbit', url: '/art/velvet-orbit-poster.jpg' },
  { label: 'Wild Tide', url: '/art/wild-tide-poster.jpg' },
  { label: 'Red Planet Diaries', url: '/art/red-planet-diaries-poster.jpg' },
  { label: 'The Last Lighthouse', url: '/art/the-last-lighthouse-poster.jpg' },
  { label: 'Meadow Drift', url: '/art/meadow-drift-poster.jpg' },
  { label: 'Starlight Vale', url: '/art/starlight-vale-poster.jpg' },
  { label: 'Chroma Run', url: '/art/chroma-run-poster.jpg' },
  { label: 'Paper Moon Café', url: '/art/paper-moon-cafe-poster.jpg' },
]

export const AdminConsole = ({ adminEmail }: AdminConsoleProps) => {
  const [tab, setTab] = useState<AdminTab>('catalog')
  const [titles, setTitles] = useState<AdminTitleRow[]>([])
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [streams, setStreams] = useState<AdminStreamRow[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [search, setSearch] = useState<string>('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState<boolean>(false)

  // Create title form state
  const [name, setName] = useState<string>('')
  const [slug, setSlug] = useState<string>('')
  const [type, setType] = useState<TitleType>('MOVIE')
  const [tagline, setTagline] = useState<string>('')
  const [synopsis, setSynopsis] = useState<string>('')
  const [releaseYear, setReleaseYear] = useState<number>(2026)
  const [maturityRating, setMaturityRating] = useState<MaturityRating>('PG13')
  const [requiredTier, setRequiredTier] = useState<SubscriptionTier>('FREE')
  const [director, setDirector] = useState<string>('')
  const [castInput, setCastInput] = useState<string>('Elena Vance, Marcus Thorne')
  const [genresInput, setGenresInput] = useState<string>('Drama, Mystery')
  const [posterUrl, setPosterUrl] = useState<string>('/art/ironclad-dawn-poster.jpg')
  const [streamPreset, setStreamPreset] = useState<'sintel-afterhours' | 'bunny-cosmos'>(
    'sintel-afterhours',
  )
  const [isFeatured, setIsFeatured] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)

  const loadAll = useCallback(async (): Promise<void> => {
    const [tRes, uRes, sRes] = await Promise.all([
      fetch('/api/admin/titles'),
      fetch('/api/admin/users'),
      fetch('/api/admin/streams'),
    ])
    if (tRes.ok) {
      const json = (await tRes.json()) as { data: AdminTitleRow[] }
      setTitles(json.data)
    }
    if (uRes.ok) {
      const json = (await uRes.json()) as { data: AdminUserRow[] }
      setUsers(json.data)
    }
    if (sRes.ok) {
      const json = (await sRes.json()) as { data: AdminStreamRow[] }
      setStreams(json.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    const init = async (): Promise<void> => {
      if (!cancelled) await loadAll()
    }
    void init()
    return () => {
      cancelled = true
    }
  }, [loadAll])

  const filteredTitles = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return titles
    return titles.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.director.toLowerCase().includes(q) ||
        t.genres.some((g) => g.toLowerCase().includes(q)),
    )
  }, [search, titles])

  const showNotice = (msg: string): void => {
    setStatusMessage(msg)
    setTimeout(() => setStatusMessage(null), 3000)
  }

  const updateTitle = async (
    id: string,
    patch: Partial<{
      requiredTier: SubscriptionTier
      maturityRating: MaturityRating
      isFeatured: boolean
    }>,
  ): Promise<void> => {
    const res = await fetch(`/api/admin/titles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (res.ok) {
      await loadAll()
      showNotice('Catalog updated')
    }
  }

  const deleteTitle = async (id: string, titleName: string): Promise<void> => {
    const res = await fetch(`/api/admin/titles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      await loadAll()
      showNotice(`Removed "${titleName}"`)
    }
  }

  const updateUser = async (
    id: string,
    patch: Partial<{ role: UserRole; subscriptionTier: SubscriptionTier }>,
  ): Promise<void> => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (res.ok) {
      await loadAll()
      showNotice('Account permissions updated')
    } else {
      const json = (await res.json()) as { message?: string }
      showNotice(json.message ?? 'Update rejected')
    }
  }

  const handleCreateTitle = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setFormError(null)
    const cleanCast = castInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const cleanGenres = genresInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const res = await fetch('/api/admin/titles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        slug,
        type,
        tagline,
        synopsis,
        releaseYear: Number(releaseYear),
        maturityRating,
        requiredTier,
        director,
        cast: cleanCast.length > 0 ? cleanCast : ['AfterHours Ensemble'],
        genres: cleanGenres.length > 0 ? cleanGenres : ['Drama'],
        posterUrl,
        backdropUrl: posterUrl.replace('-poster.jpg', '-backdrop.jpg'),
        isFeatured,
        streamPreset,
      }),
    })

    const json = (await res.json()) as { message?: string }
    if (!res.ok) {
      setFormError(json.message ?? 'Failed to create title')
      return
    }

    setCreateOpen(false)
    setName('')
    setSlug('')
    setTagline('')
    setSynopsis('')
    setDirector('')
    setIsFeatured(false)
    await loadAll()
    showNotice('Title published to catalog')
  }

  return (
    <div className="min-h-screen bg-ink-950 text-zinc-100">
      <header className="border-b border-white/[0.08] bg-ink-950">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/browse"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition hover:text-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
            <span className="h-4 w-px bg-white/10" />
            <h1 className="text-sm font-semibold tracking-tight text-white">
              AfterHours Admin Console
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {statusMessage && (
              <span className="rounded bg-white/10 px-2.5 py-1 text-xs text-brand-500">
                {statusMessage}
              </span>
            )}
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-white/25 hover:text-white"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>QoE Studio</span>
            </Link>
            <span className="hidden text-xs text-zinc-500 sm:inline">{adminEmail}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[220px_1fr]">
        <aside className="space-y-1">
          {(
            [
              { id: 'catalog', label: 'Catalog', count: titles.length, Icon: Film },
              { id: 'users', label: 'Users & Tiers', count: users.length, Icon: Users },
              { id: 'streams', label: 'HLS Streams', count: streams.length, Icon: HardDrive },
            ] as const
          ).map(({ id, label, count, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition ${
                tab === id
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </span>
              <span className="font-mono text-[11px] text-zinc-500">{count}</span>
            </button>
          ))}
        </aside>

        <main className="min-w-0 space-y-5">
          {tab === 'catalog' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-xs">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter titles by name, slug, genre..."
                    className="w-full rounded-md border border-white/10 bg-[#111114] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-zinc-500 focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-brand-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-brand-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Title</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-ink-850">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.08] text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Title</th>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Tier</th>
                      <th className="px-4 py-3 font-medium">Rating</th>
                      <th className="px-4 py-3 font-medium">Activity</th>
                      <th className="px-4 py-3 font-medium">Featured</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredTitles.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.posterUrl}
                              alt={item.name}
                              className="h-10 w-16 rounded object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/watch/${item.slug}`}
                                className="block truncate font-medium text-white hover:text-brand-500"
                              >
                                {item.name}
                              </Link>
                              <span className="font-mono text-[11px] text-zinc-500">
                                /{item.slug} · {item.releaseYear}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                          {item.type}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Tier for ${item.name}`}
                            value={item.requiredTier}
                            onChange={(e) =>
                              void updateTitle(item.id, {
                                requiredTier: e.target.value as SubscriptionTier,
                              })
                            }
                            className="rounded border border-white/10 bg-[#141419] px-2 py-1 text-xs text-zinc-200"
                          >
                            <option value="FREE">FREE</option>
                            <option value="PLUS">PLUS</option>
                            <option value="CINEMA">CINEMA</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Rating for ${item.name}`}
                            value={item.maturityRating}
                            onChange={(e) =>
                              void updateTitle(item.id, {
                                maturityRating: e.target.value as MaturityRating,
                              })
                            }
                            className="rounded border border-white/10 bg-[#141419] px-2 py-1 text-xs text-zinc-200"
                          >
                            <option value="G">G</option>
                            <option value="PG">PG</option>
                            <option value="PG13">PG-13</option>
                            <option value="R">R</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-zinc-400">
                          {item._count.watchProgress} plays · {item._count.watchlist} saved
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              void updateTitle(item.id, { isFeatured: !item.isFeatured })
                            }
                            aria-label={`Feature ${item.name}`}
                            className={`rounded p-1.5 transition ${
                              item.isFeatured
                                ? 'text-brand-500'
                                : 'text-zinc-600 hover:text-zinc-300'
                            }`}
                          >
                            <Star
                              className={`h-4 w-4 ${item.isFeatured ? 'fill-current' : ''}`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void deleteTitle(item.id, item.name)}
                            aria-label={`Delete ${item.name}`}
                            className="rounded p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!loading && filteredTitles.length === 0 && (
                  <p className="p-8 text-center text-xs text-zinc-500">No titles found.</p>
                )}
              </div>
            </>
          )}

          {tab === 'users' && (
            <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-ink-850">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Account</th>
                    <th className="px-4 py-3 font-medium">Profiles</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Subscription Tier</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium text-white">{u.email}</td>
                      <td className="px-4 py-3 font-mono text-zinc-400">{u._count.profiles}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          onChange={(e) =>
                            void updateUser(u.id, { role: e.target.value as UserRole })
                          }
                          className="rounded border border-white/10 bg-[#141419] px-2 py-1 text-xs text-zinc-200"
                        >
                          <option value="VIEWER">VIEWER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Tier for ${u.email}`}
                          value={u.subscriptionTier}
                          onChange={(e) =>
                            void updateUser(u.id, {
                              subscriptionTier: e.target.value as SubscriptionTier,
                            })
                          }
                          className="rounded border border-white/10 bg-[#141419] px-2 py-1 text-xs text-zinc-200"
                        >
                          <option value="FREE">FREE</option>
                          <option value="PLUS">PLUS</option>
                          <option value="CINEMA">CINEMA</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-zinc-500">
                        {u.createdAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'streams' && (
            <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-ink-850">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Stream Asset</th>
                    <th className="px-4 py-3 font-medium">Manifest</th>
                    <th className="px-4 py-3 font-medium">ABR Ladder</th>
                    <th className="px-4 py-3 font-medium">Audio / VTT</th>
                    <th className="px-4 py-3 font-medium">Disk Health</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {streams.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <Link
                          href={`/watch/${s.titleSlug}`}
                          className="font-medium text-white hover:text-brand-500"
                        >
                          {s.name}
                        </Link>
                        <p className="text-[11px] text-zinc-500">{s.titleName}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                        {s.hlsManifestPath}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                        {s.qualities.join(' · ')}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-zinc-300">
                        {s.audioTracks.length} audio / {s.subtitleTracks.length} VTT
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 font-mono text-[11px]">
                          <span
                            className={s.manifestReady ? 'text-emerald-400' : 'text-rose-400'}
                          >
                            HLS:{s.manifestReady ? 'OK' : 'MISSING'}
                          </span>
                          <span className={s.spritesReady ? 'text-emerald-400' : 'text-zinc-500'}>
                            SPRITE:{s.spritesReady ? 'OK' : 'NONE'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Add Title Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-white/10 bg-ink-850 p-6">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-base font-semibold text-white">Publish New Title</h2>

            <form onSubmit={(e) => void handleCreateTitle(e)} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-zinc-400">Title Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value
                      setName(val)
                      setSlug(
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, ''),
                      )
                    }}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400">URL Slug</label>
                  <input
                    type="text"
                    required
                    pattern="^[a-z0-9-]+$"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400">Tagline</label>
                <input
                  type="text"
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-zinc-400">Synopsis</label>
                <textarea
                  required
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="text-zinc-400">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as TitleType)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-2 py-2 text-white"
                  >
                    <option value="MOVIE">MOVIE</option>
                    <option value="SERIES">SERIES</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400">Year</label>
                  <input
                    type="number"
                    required
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-2 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400">Rating</label>
                  <select
                    value={maturityRating}
                    onChange={(e) => setMaturityRating(e.target.value as MaturityRating)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-2 py-2 text-white"
                  >
                    <option value="G">G</option>
                    <option value="PG">PG</option>
                    <option value="PG13">PG-13</option>
                    <option value="R">R</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400">Tier</label>
                  <select
                    value={requiredTier}
                    onChange={(e) => setRequiredTier(e.target.value as SubscriptionTier)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-2 py-2 text-white"
                  >
                    <option value="FREE">FREE</option>
                    <option value="PLUS">PLUS</option>
                    <option value="CINEMA">CINEMA</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-zinc-400">Director</label>
                  <input
                    type="text"
                    required
                    value={director}
                    onChange={(e) => setDirector(e.target.value)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400">Genres (comma-separated)</label>
                  <input
                    type="text"
                    required
                    value={genresInput}
                    onChange={(e) => setGenresInput(e.target.value)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-zinc-400">Cast (comma-separated)</label>
                  <input
                    type="text"
                    required
                    value={castInput}
                    onChange={(e) => setCastInput(e.target.value)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400">Poster Asset</label>
                  <select
                    value={posterUrl}
                    onChange={(e) => setPosterUrl(e.target.value)}
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-2 py-2 text-white"
                  >
                    {POSTER_CHOICES.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-zinc-400">HLS Stream Package</label>
                  <select
                    value={streamPreset}
                    onChange={(e) =>
                      setStreamPreset(e.target.value as 'sintel-afterhours' | 'bunny-cosmos')
                    }
                    className="mt-1 w-full rounded border border-white/10 bg-ink-950 px-2 py-2 text-white"
                  >
                    <option value="sintel-afterhours">Flagship 1080p ABR (4 Lang + VTT)</option>
                    <option value="bunny-cosmos">720p ABR (English + VTT)</option>
                  </select>
                </div>
                <label className="mt-5 flex items-center gap-2 text-zinc-200">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-brand-500"
                  />
                  <span>Set as Hero Spotlight</span>
                </label>
              </div>

              {formError && <p className="text-rose-400">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-md border border-white/10 px-4 py-2 text-zinc-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-brand-500 px-4 py-2 font-semibold text-zinc-950 hover:bg-brand-400"
                >
                  Publish Title
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
