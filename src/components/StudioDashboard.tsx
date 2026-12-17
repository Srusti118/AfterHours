'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Activity, ArrowLeft, Clock, Film, Gauge, Languages, RefreshCw } from 'lucide-react'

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
    <div className="min-h-screen text-[#f8f6f1]">
      <div className="mx-auto max-w-7xl space-y-8 px-5 py-7 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#e6c27a] transition hover:text-[#f3d799]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Salon</span>
            </Link>
            <h1 className="font-display mt-2 text-3xl font-semibold tracking-wide text-[#f8f6f1] md:text-4xl">
              AfterHours Studio &amp; QoE Telemetry
            </h1>
            <p className="mt-1 text-xs text-[#98a0b3]">
              Real-time PostgreSQL playback telemetry, Time-to-First-Frame (TTFF), ABR bitrates,
              and multi-language adoption.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-2 rounded-full border border-[#e6c27a]/30 bg-white/[0.04] px-5 py-2 text-xs font-semibold text-[#f3d799] transition duration-300 hover:bg-[#e6c27a]/15"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#10121a] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Catalog / Playable Assets</span>
                  <Film className="h-4 w-4 text-amber-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.catalogStats.titleCount}{' '}
                  <span className="text-sm font-normal text-slate-400">
                    ({data.catalogStats.assetCount} streams)
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#10121a] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Avg Time to First Frame</span>
                  <Gauge className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-emerald-400">
                  {data.catalogStats.avgTtffMs} ms
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#10121a] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total Watch Time</span>
                  <Clock className="h-4 w-4 text-sky-400" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-white">
                  {data.catalogStats.totalWatchSeconds}s
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#10121a] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Recorded Rebuffers</span>
                  <Activity className="h-4 w-4 text-rose-400" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-white">
                  {data.catalogStats.totalRebuffers}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    across {data.catalogStats.sessionCount} sessions
                  </span>
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#10121a] p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Languages className="h-4 w-4 text-amber-400" />
                  <span>Audio Language Distribution</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  {Object.entries(data.languageCounts).map(([lang, count]) => (
                    <div key={lang} className="flex items-center justify-between text-xs">
                      <span className="font-mono uppercase text-slate-200">{lang}</span>
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300">
                        {count} sessions
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#10121a] p-5 lg:col-span-2">
                <h2 className="text-sm font-bold text-white">Recent Playback Telemetry Sessions</h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-slate-400">
                      <tr>
                        <th className="pb-2 font-medium">Stream</th>
                        <th className="pb-2 font-medium">TTFF</th>
                        <th className="pb-2 font-medium">Bitrate</th>
                        <th className="pb-2 font-medium">Audio / CC</th>
                        <th className="pb-2 font-medium">Speed</th>
                        <th className="pb-2 font-medium">Watched</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-200">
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
