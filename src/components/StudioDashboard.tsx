'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Activity, ArrowLeft, Clock, Film, Gauge, RefreshCw, Users } from 'lucide-react'
import { Aurora, CountUp, Reveal, SpotlightCard } from '@/components/ui/effects'

interface AnalyticsPayload {
  catalogStats: {
    titleCount: number
    assetCount: number
    sessionCount: number
    avgTtffMs: number
    totalWatchSeconds: number
    totalRebuffers: number
  }
  languageCounts: Record<string, number>
  recentSessions: Array<{
    id: string
    videoName: string
    ttffMs: number | null
    watchedSeconds: number
    rebufferCount: number
    avgBitrateKbps: number | null
    audioLang: string
    subtitleLang: string
    playbackRate: number
    createdAt: string
  }>
}

export const StudioDashboard = () => {
  const [data, setData] = useState<AnalyticsPayload | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const fetchAnalytics = async (): Promise<AnalyticsPayload | null> => {
    const res = await fetch('/api/analytics')
    if (!res.ok) return null
    const json = (await res.json()) as { data: AnalyticsPayload }
    return json.data
  }

  const loadAnalytics = async (): Promise<void> => {
    setLoading(true)
    try {
      const payload = await fetchAnalytics()
      if (payload) setData(payload)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    const run = async (): Promise<void> => {
      try {
        const payload = await fetchAnalytics()
        if (!cancelled && payload) setData(payload)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  const totalLangSessions = data
    ? Object.values(data.languageCounts).reduce((sum, n) => sum + n, 0)
    : 0
  const maxTtff = data ? Math.max(1, ...data.recentSessions.map((s) => s.ttffMs ?? 0)) : 1

  const kpis = data
    ? [
        {
          label: 'Catalog',
          value: data.catalogStats.titleCount,
          suffix: '',
          note: `${data.catalogStats.assetCount} stream assets`,
          icon: Film,
          tone: 'text-white',
        },
        {
          label: 'Avg time to first frame',
          value: data.catalogStats.avgTtffMs,
          suffix: ' ms',
          note: data.catalogStats.avgTtffMs < 1000 ? 'Healthy startup' : 'Investigate startup',
          icon: Gauge,
          tone: data.catalogStats.avgTtffMs < 1000 ? 'text-emerald-400' : 'text-amber-300',
        },
        {
          label: 'Watch time',
          value: data.catalogStats.totalWatchSeconds,
          suffix: 's',
          note: `${data.catalogStats.sessionCount} sessions`,
          icon: Clock,
          tone: 'text-white',
        },
        {
          label: 'Rebuffers',
          value: data.catalogStats.totalRebuffers,
          suffix: '',
          note: 'Across all sessions',
          icon: Activity,
          tone: data.catalogStats.totalRebuffers === 0 ? 'text-emerald-400' : 'text-rose-300',
        },
      ]
    : []

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-950 text-zinc-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px]">
        <Aurora />
      </div>

      <div className="relative mx-auto max-w-[1400px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/"
              className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 py-1.5 pr-3.5 pl-2.5 text-[12px] text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Storefront
            </Link>
            <p className="mt-6 font-mono text-[11px] tracking-[0.22em] text-gold-400 uppercase">Studio</p>
            <h1 className="font-display mt-1 text-4xl font-semibold tracking-tight text-white md:text-5xl">
              Quality of Experience
            </h1>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Startup time, rebuffering, adaptive bitrate and language choices from real playback sessions.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink-950 transition hover:bg-gold-300 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </header>

        {!data && loading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-36 rounded-3xl" />
            ))}
            <div className="skeleton h-72 rounded-3xl sm:col-span-2 lg:col-span-4" />
          </div>
        )}

        {!data && !loading && (
          <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center text-sm text-zinc-400">
            Analytics are unavailable right now. Try refreshing.
          </div>
        )}

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kpis.map((k, i) => (
                <Reveal key={k.label} delayMs={i * 70}>
                  <SpotlightCard className="h-full rounded-3xl p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[12px] text-zinc-400">{k.label}</p>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.05] text-gold-300">
                        <k.icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className={`mt-4 text-3xl font-semibold tracking-tight md:text-4xl ${k.tone}`}>
                      <CountUp to={k.value} suffix={k.suffix} />
                    </p>
                    <p className="mt-1 text-[12px] text-zinc-500">{k.note}</p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Reveal>
                <div className="glass h-full rounded-3xl p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-white">Audio language mix</h2>
                    <Users className="h-4 w-4 text-zinc-500" />
                  </div>
                  <div className="mt-5 space-y-4">
                    {Object.entries(data.languageCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([lang, count]) => {
                        const pct = totalLangSessions > 0 ? Math.round((count / totalLangSessions) * 100) : 0
                        return (
                          <div key={lang}>
                            <div className="flex items-center justify-between text-[13px]">
                              <span className="font-mono font-semibold text-zinc-100 uppercase">{lang}</span>
                              <span className="text-zinc-400">
                                {count} · {pct}%
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300 transition-[width] duration-1000 ease-cinema"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    {Object.keys(data.languageCounts).length === 0 && (
                      <p className="text-[13px] text-zinc-500">No sessions recorded yet.</p>
                    )}
                  </div>
                </div>
              </Reveal>

              <Reveal className="lg:col-span-2" delayMs={80}>
                <div className="glass h-full overflow-hidden rounded-3xl">
                  <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h2 className="text-[15px] font-semibold text-white">Recent sessions</h2>
                    <span className="text-[12px] text-zinc-500">{data.recentSessions.length} latest</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-[13px]">
                      <thead className="text-[11px] tracking-wider text-zinc-500 uppercase">
                        <tr className="border-y border-white/[0.06]">
                          <th className="px-5 py-2.5 font-medium">Stream</th>
                          <th className="px-3 py-2.5 font-medium">Startup</th>
                          <th className="px-3 py-2.5 font-medium">Bitrate</th>
                          <th className="px-3 py-2.5 font-medium">Audio / CC</th>
                          <th className="px-3 py-2.5 font-medium">Speed</th>
                          <th className="px-5 py-2.5 text-right font-medium">Watched</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-zinc-300">
                        {data.recentSessions.map((sess) => (
                          <tr key={sess.id} className="transition hover:bg-white/[0.03]">
                            <td className="max-w-[220px] truncate px-5 py-3 font-medium text-white">{sess.videoName}</td>
                            <td className="px-3 py-3">
                              {sess.ttffMs !== null ? (
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.06]">
                                    <div
                                      className={`h-full rounded-full ${sess.ttffMs < 1000 ? 'bg-emerald-400' : 'bg-amber-300'}`}
                                      style={{ width: `${Math.max(6, (sess.ttffMs / maxTtff) * 100)}%` }}
                                    />
                                  </div>
                                  <span className="font-mono text-[12px]">{sess.ttffMs}ms</span>
                                </div>
                              ) : (
                                <span className="text-zinc-600">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3 font-mono text-[12px]">
                              {sess.avgBitrateKbps ? `${sess.avgBitrateKbps} kbps` : 'Auto'}
                            </td>
                            <td className="px-3 py-3">
                              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] uppercase">
                                {sess.audioLang}
                              </span>
                              <span className="mx-1 text-zinc-600">/</span>
                              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] uppercase">
                                {sess.subtitleLang}
                              </span>
                            </td>
                            <td className="px-3 py-3 font-mono text-[12px]">{sess.playbackRate}x</td>
                            <td className="px-5 py-3 text-right font-mono text-[12px]">{sess.watchedSeconds}s</td>
                          </tr>
                        ))}
                        {data.recentSessions.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                              Play something to see sessions appear here.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Reveal>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
