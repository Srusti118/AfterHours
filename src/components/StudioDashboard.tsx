'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowLeft, RefreshCw } from 'lucide-react'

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

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-8 px-6 py-7 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-white">
              QoE Telemetry Studio
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              Time-to-First-Frame, rebuffer counts, ABR bitrates, and language selection metrics.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5">
                <p className="text-xs text-zinc-500">Catalog / Streams</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-white">
                  {data.catalogStats.titleCount}{' '}
                  <span className="text-xs font-normal text-zinc-500">
                    / {data.catalogStats.assetCount} assets
                  </span>
                </p>
              </div>

              <div className="rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5">
                <p className="text-xs text-zinc-500">Avg TTFF</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400">
                  {data.catalogStats.avgTtffMs} ms
                </p>
              </div>

              <div className="rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5">
                <p className="text-xs text-zinc-500">Watch Time</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-white">
                  {data.catalogStats.totalWatchSeconds}s
                </p>
              </div>

              <div className="rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5">
                <p className="text-xs text-zinc-500">Rebuffers ({data.catalogStats.sessionCount} sessions)</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-white">
                  {data.catalogStats.totalRebuffers}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Audio Track Usage
                </h2>
                <div className="mt-4 space-y-2.5">
                  {Object.entries(data.languageCounts).map(([lang, count]) => (
                    <div key={lang} className="flex items-center justify-between text-xs">
                      <span className="font-mono uppercase text-zinc-200">{lang}</span>
                      <span className="font-mono text-zinc-400">{count} sessions</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0e0e12] p-5 lg:col-span-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Recent Sessions
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] text-zinc-500">
                      <tr>
                        <th className="pb-2 font-medium">Stream</th>
                        <th className="pb-2 font-medium">TTFF</th>
                        <th className="pb-2 font-medium">Bitrate</th>
                        <th className="pb-2 font-medium">Audio / CC</th>
                        <th className="pb-2 font-medium">Speed</th>
                        <th className="pb-2 font-medium">Watched</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                      {data.recentSessions.map((sess) => (
                        <tr key={sess.id}>
                          <td className="py-2.5 pr-3 font-medium text-white">{sess.videoName}</td>
                          <td className="py-2.5 pr-3 font-mono text-emerald-400">
                            {sess.ttffMs !== null ? `${sess.ttffMs}ms` : '—'}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">
                            {sess.avgBitrateKbps ? `${sess.avgBitrateKbps} kbps` : 'Auto'}
                          </td>
                          <td className="py-2.5 pr-3 font-mono uppercase">
                            {sess.audioLang} / {sess.subtitleLang}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">{sess.playbackRate}x</td>
                          <td className="py-2.5 font-mono">{sess.watchedSeconds}s</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
