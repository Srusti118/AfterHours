'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import {
  Activity,
  Captions,
  Check,
  Gauge,
  Languages,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { findSpriteCue, formatTimecode, parseSpriteVtt } from '@/lib/vttSprites'
import type { AudioTrackMeta, SpriteCue, SubtitleTrackMeta } from '@/types/ott'

export interface VideoPlayerProps {
  videoId: string
  titleId: string
  titleName: string
  episodeLabel?: string
  startAtSeconds?: number
  defaultAudioLang?: string
  defaultSubtitleLang?: string
  audioTracksMeta: AudioTrackMeta[]
  subtitleTracksMeta: SubtitleTrackMeta[]
  onProgressSaved?: (positionSeconds: number, durationSeconds: number) => void
  onVideoEnded?: () => void
  upNextTitle?: string | null
  onPlayUpNext?: () => void
}

interface QualityOption {
  index: number
  height: number
  bitrateKbps: number
  label: string
}

interface AudioTrackOption {
  id: number
  lang: string
  name: string
}

interface PlayerTelemetryState {
  ttffMs: number | null
  rebufferCount: number
  rebufferMs: number
  bufferAheadSec: number
  currentBitrateKbps: number | null
  currentHeight: number | null
  droppedFrames: number
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const
type CaptionSize = 'sm' | 'md' | 'lg'
type PanelKind = 'none' | 'audio' | 'captions' | 'speed' | 'quality'

export const VideoPlayer = ({
  videoId,
  titleId,
  titleName,
  episodeLabel,
  startAtSeconds = 0,
  defaultAudioLang = 'en',
  defaultSubtitleLang = 'off',
  audioTracksMeta,
  subtitleTracksMeta,
  onProgressSaved,
  onVideoEnded,
  upNextTitle,
  onPlayUpNext,
}: VideoPlayerProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const timelineRef = useRef<HTMLDivElement>(null)

  const [streamToken, setStreamToken] = useState<string | null>(null)
  const [manifestUrl, setManifestUrl] = useState<string | null>(null)
  const [spriteCues, setSpriteCues] = useState<SpriteCue[]>([])
  const [streamError, setStreamError] = useState<string | null>(null)
  const [loadingStream, setLoadingStream] = useState<boolean>(true)

  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [isBuffering, setIsBuffering] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(startAtSeconds)
  const [duration, setDuration] = useState<number>(0)
  const [bufferedEnd, setBufferedEnd] = useState<number>(0)
  const [volume, setVolume] = useState<number>(0.9)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [playbackRate, setPlaybackRate] = useState<number>(1)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)
  const [controlsVisible, setControlsVisible] = useState<boolean>(true)
  const [activePanel, setActivePanel] = useState<PanelKind>('none')
  const [showHud, setShowHud] = useState<boolean>(false)

  const [qualities, setQualities] = useState<QualityOption[]>([])
  const [selectedQuality, setSelectedQuality] = useState<number>(-1)
  const [audioOptions, setAudioOptions] = useState<AudioTrackOption[]>([])
  const [selectedAudioId, setSelectedAudioId] = useState<number>(0)
  const [selectedSubtitle, setSelectedSubtitle] = useState<string>(defaultSubtitleLang)
  const [captionSize, setCaptionSize] = useState<CaptionSize>('md')
  const [activeCueText, setActiveCueText] = useState<string>('')

  const [hoverX, setHoverX] = useState<number | null>(null)
  const [hoverBarWidth, setHoverBarWidth] = useState<number>(600)
  const [hoverTime, setHoverTime] = useState<number>(0)
  const [upNextCountdown, setUpNextCountdown] = useState<number | null>(null)

  const [telemetry, setTelemetry] = useState<PlayerTelemetryState>({
    ttffMs: null,
    rebufferCount: 0,
    rebufferMs: 0,
    bufferAheadSec: 0,
    currentBitrateKbps: null,
    currentHeight: null,
    droppedFrames: 0,
  })

  const sessionIdRef = useRef<string>('')
  const mountTimeRef = useRef<number>(0)
  const ttffRecordedRef = useRef<boolean>(false)
  const stallStartedAtRef = useRef<number | null>(null)
  const rebufferCountRef = useRef<number>(0)
  const rebufferMsRef = useRef<number>(0)
  const watchedSecondsRef = useRef<number>(0)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastProgressSavedAtRef = useRef<number>(0)

  const activeAudioLang = useMemo(() => {
    const found = audioOptions.find((a) => a.id === selectedAudioId)
    return found?.lang ?? defaultAudioLang
  }, [audioOptions, defaultAudioLang, selectedAudioId])

  const subtitleUrls = useMemo(() => {
    if (!streamToken) return []
    return subtitleTracksMeta.map((sub) => ({
      ...sub,
      url: `/api/stream/${sub.path}?token=${encodeURIComponent(streamToken)}`,
    }))
  }, [streamToken, subtitleTracksMeta])

  const resetHideTimer = useCallback(() => {
    setControlsVisible(true)
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false)
        setActivePanel('none')
      }
    }, 3200)
  }, [])

  // Fetch scoped stream token + sprite VTT on videoId change
  useEffect(() => {
    let cancelled = false
    if (!sessionIdRef.current) {
      sessionIdRef.current = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    }
    mountTimeRef.current = performance.now()
    ttffRecordedRef.current = false
    rebufferCountRef.current = 0
    rebufferMsRef.current = 0
    watchedSecondsRef.current = 0

    const initStream = async (): Promise<void> => {
      setLoadingStream(true)
      setStreamError(null)
      try {
        const res = await fetch(`/api/stream/token?videoId=${encodeURIComponent(videoId)}`)
        const json = (await res.json()) as {
          data?: { token: string; manifestUrl: string; spriteVttUrl: string | null }
          message?: string
        }
        if (!res.ok || !json.data) {
          if (!cancelled) {
            setStreamError(json.message ?? 'Unable to authorize stream')
            setLoadingStream(false)
          }
          return
        }

        if (cancelled) return
        setStreamToken(json.data.token)
        setManifestUrl(json.data.manifestUrl)

        if (json.data.spriteVttUrl) {
          const vttRes = await fetch(json.data.spriteVttUrl)
          if (vttRes.ok && !cancelled) {
            const vttText = await vttRes.text()
            const basePath = json.data.spriteVttUrl.substring(
              0,
              json.data.spriteVttUrl.lastIndexOf('/') + 1,
            )
            const query = json.data.spriteVttUrl.split('?')[1] ?? ''
            const parsedCues = parseSpriteVtt(vttText, query ? `${basePath}?${query}` : basePath)
            setSpriteCues(parsedCues)
          }
        }
      } catch {
        if (!cancelled) {
          setStreamError('Failed to connect to streaming endpoint')
        }
      } finally {
        if (!cancelled) {
          setLoadingStream(false)
        }
      }
    }

    void initStream()
    return () => {
      cancelled = true
    }
  }, [videoId])

  // Attach HLS.js or native HLS
  useEffect(() => {
    const video = videoRef.current
    if (!video || !manifestUrl) return

    let hls: Hls | null = null
    let appliedResume = false

    const applyResumePosition = (): void => {
      if (appliedResume) return
      appliedResume = true
      if (startAtSeconds > 1 && startAtSeconds < (video.duration || Infinity) - 3) {
        video.currentTime = startAtSeconds
      }
    }

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        capLevelToPlayerSize: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 120,
      })
      hlsRef.current = hls

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const levelOpts: QualityOption[] = data.levels.map((lvl, idx) => ({
          index: idx,
          height: lvl.height || 720,
          bitrateKbps: Math.round((lvl.bitrate || 0) / 1000),
          label: `${lvl.height || 720}p`,
        }))
        setQualities(levelOpts)

        const tracks = hls?.audioTracks ?? []
        const mappedAudio: AudioTrackOption[] = tracks.map((t, idx) => {
          const meta = audioTracksMeta.find((m) => m.language === t.lang || m.code === t.lang)
          return {
            id: idx,
            lang: t.lang ?? meta?.language ?? `t${idx}`,
            name: meta?.label ?? t.name ?? `Audio ${idx + 1}`,
          }
        })
        setAudioOptions(mappedAudio)

        const preferredIdx = mappedAudio.findIndex((a) => a.lang === defaultAudioLang)
        if (preferredIdx >= 0 && hls) {
          hls.audioTrack = preferredIdx
          setSelectedAudioId(preferredIdx)
        }
        applyResumePosition()
      })

      hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_evt, data) => {
        setSelectedAudioId(data.id)
      })

      hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
        const level = hls?.levels[data.level]
        if (level) {
          setTelemetry((prev) => ({
            ...prev,
            currentHeight: level.height || null,
            currentBitrateKbps: level.bitrate ? Math.round(level.bitrate / 1000) : null,
          }))
        }
      })

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setStreamError(`Playback interrupted (${data.details})`)
        }
      })

      hls.loadSource(manifestUrl)
      hls.attachMedia(video)
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = manifestUrl
      video.addEventListener('loadedmetadata', applyResumePosition, { once: true })
    } else {
      setStreamError('Your browser does not support HLS adaptive streaming')
    }

    return () => {
      if (hls) {
        hls.destroy()
        hlsRef.current = null
      }
    }
  }, [audioTracksMeta, defaultAudioLang, manifestUrl, startAtSeconds])

  // Sync WebVTT textTracks with active subtitle language & extract active cue text
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const syncTracks = (): void => {
      const tracks = video.textTracks
      for (let i = 0; i < tracks.length; i += 1) {
        const track = tracks[i]
        const matches = selectedSubtitle !== 'off' && track.language === selectedSubtitle
        track.mode = matches ? 'hidden' : 'disabled'
      }
      if (selectedSubtitle === 'off') {
        setActiveCueText('')
      }
    }

    const handleCueChange = (): void => {
      const tracks = video.textTracks
      let text = ''
      for (let i = 0; i < tracks.length; i += 1) {
        const track = tracks[i]
        if (track.language === selectedSubtitle && track.activeCues && track.activeCues.length > 0) {
          const cue = track.activeCues[0] as VTTCue
          text = cue.text
          break
        }
      }
      setActiveCueText(text)
    }

    syncTracks()
    const tracks = video.textTracks
    for (let i = 0; i < tracks.length; i += 1) {
      tracks[i].addEventListener('cuechange', handleCueChange)
    }

    return () => {
      for (let i = 0; i < tracks.length; i += 1) {
        tracks[i].removeEventListener('cuechange', handleCueChange)
      }
    }
  }, [selectedSubtitle, subtitleUrls])

  const persistProgress = useCallback(
    async (pos: number, dur: number): Promise<void> => {
      if (!dur || dur <= 0) return
      const roundedPos = Math.floor(pos)
      const roundedDur = Math.floor(dur)
      onProgressSaved?.(roundedPos, roundedDur)
      try {
        await fetch('/api/watch-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoAssetId: videoId,
            titleId,
            positionSeconds: roundedPos,
            durationSeconds: roundedDur,
          }),
        })
      } catch {
        // Non-blocking progress save
      }
    },
    [onProgressSaved, titleId, videoId],
  )

  const sendTelemetryBeacon = useCallback((): void => {
    const payload = {
      videoAssetId: videoId,
      sessionId: sessionIdRef.current,
      ttffMs: telemetry.ttffMs,
      watchedSeconds: Math.round(watchedSecondsRef.current),
      rebufferCount: rebufferCountRef.current,
      rebufferMs: Math.round(rebufferMsRef.current),
      avgBitrateKbps: telemetry.currentBitrateKbps,
      audioLang: activeAudioLang,
      subtitleLang: selectedSubtitle,
      playbackRate,
    }
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' })
      navigator.sendBeacon('/api/telemetry', blob)
    }
  }, [
    activeAudioLang,
    playbackRate,
    selectedSubtitle,
    telemetry.currentBitrateKbps,
    telemetry.ttffMs,
    videoId,
  ])

  // Telemetry & buffer sampling interval
  useEffect(() => {
    const timer = setInterval(() => {
      const video = videoRef.current
      if (!video) return
      if (!video.paused && !video.ended) {
        watchedSecondsRef.current += 1
      }
      let ahead = 0
      const now = video.currentTime
      for (let i = 0; i < video.buffered.length; i += 1) {
        const start = video.buffered.start(i)
        const end = video.buffered.end(i)
        if (now >= start && now <= end) {
          ahead = Math.max(0, end - now)
          setBufferedEnd(end)
          break
        }
      }
      const playbackQuality = video.getVideoPlaybackQuality?.()
      setTelemetry((prev) => ({
        ...prev,
        bufferAheadSec: Number(ahead.toFixed(1)),
        rebufferCount: rebufferCountRef.current,
        rebufferMs: Math.round(rebufferMsRef.current),
        droppedFrames: playbackQuality?.droppedVideoFrames ?? prev.droppedFrames,
      }))
    }, 1000)

    return () => {
      clearInterval(timer)
      sendTelemetryBeacon()
    }
  }, [sendTelemetryBeacon])

  // Up Next countdown timer
  useEffect(() => {
    if (upNextCountdown === null) return
    if (upNextCountdown <= 0) {
      onPlayUpNext?.()
      return
    }
    const timer = setTimeout(() => {
      setUpNextCountdown((c) => (c !== null ? c - 1 : null))
    }, 1000)
    return () => clearTimeout(timer)
  }, [onPlayUpNext, upNextCountdown])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play()
    } else {
      video.pause()
    }
    resetHideTimer()
  }, [resetHideTimer])

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current
      if (!video) return
      const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + deltaSeconds))
      video.currentTime = target
      setCurrentTime(target)
      resetHideTimer()
    },
    [resetHideTimer],
  )

  const handleTimelineSeek = (clientX: number): void => {
    const bar = timelineRef.current
    const video = videoRef.current
    if (!bar || !video || !duration) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const target = ratio * duration
    video.currentTime = target
    setCurrentTime(target)
    void persistProgress(target, duration)
    resetHideTimer()
  }

  const handleTimelineHover = (clientX: number): void => {
    const bar = timelineRef.current
    if (!bar || !duration) return
    const rect = bar.getBoundingClientRect()
    const clampedX = Math.max(0, Math.min(rect.width, clientX - rect.left))
    setHoverBarWidth(rect.width)
    setHoverX(clampedX)
    setHoverTime((clampedX / rect.width) * duration)
  }

  const changeAudioTrack = (trackId: number): void => {
    if (hlsRef.current) {
      hlsRef.current.audioTrack = trackId
    }
    setSelectedAudioId(trackId)
    setActivePanel('none')
    const chosen = audioOptions.find((a) => a.id === trackId)
    if (chosen) {
      void fetch('/api/profiles', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: 'current', preferredAudio: chosen.lang }),
      }).catch(() => undefined)
    }
  }

  const changeSpeed = (rate: number): void => {
    const video = videoRef.current
    if (video) {
      video.playbackRate = rate
    }
    setPlaybackRate(rate)
    setActivePanel('none')
  }

  const changeQuality = (levelIndex: number): void => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex
    }
    setSelectedQuality(levelIndex)
    setActivePanel('none')
  }

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    const container = containerRef.current
    if (!container) return
    if (!document.fullscreenElement) {
      await container.requestFullscreen()
      setIsFullscreen(true)
    } else {
      await document.exitFullscreen()
      setIsFullscreen(false)
    }
  }, [])

  const togglePip = async (): Promise<void> => {
    const video = videoRef.current
    if (!video || !document.pictureInPictureEnabled) return
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture()
    } else {
      await video.requestPictureInPicture()
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault()
          togglePlay()
          break
        case 'arrowleft':
        case 'j':
          e.preventDefault()
          seekBy(-10)
          break
        case 'arrowright':
        case 'l':
          e.preventDefault()
          seekBy(10)
          break
        case 'm':
          e.preventDefault()
          if (videoRef.current) {
            const nextMuted = !videoRef.current.muted
            videoRef.current.muted = nextMuted
            setIsMuted(nextMuted)
          }
          break
        case 'c':
          e.preventDefault()
          setSelectedSubtitle((prev) =>
            prev === 'off' ? (subtitleTracksMeta[0]?.language ?? 'en') : 'off',
          )
          break
        case 'f':
          e.preventDefault()
          void toggleFullscreen()
          break
        case 'i':
          e.preventDefault()
          setShowHud((prev) => !prev)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [seekBy, subtitleTracksMeta, toggleFullscreen, togglePlay])

  const hoveredCue = useMemo(() => {
    if (hoverX === null) return null
    return findSpriteCue(spriteCues, hoverTime)
  }, [hoverTime, hoverX, spriteCues])

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0

  const captionSizeClass =
    captionSize === 'sm'
      ? 'text-sm md:text-base'
      : captionSize === 'lg'
        ? 'text-xl md:text-2xl'
        : 'text-base md:text-lg'

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onMouseLeave={() => {
        if (isPlaying) {
          setControlsVisible(false)
          setActivePanel('none')
        }
      }}
      className="relative aspect-video w-full overflow-hidden rounded-[24px] border border-[#e6c27a]/22 bg-black shadow-[0_28px_80px_rgba(0,0,0,0.85)] select-none"
    >
      <video
        ref={videoRef}
        playsInline
        crossOrigin="anonymous"
        onClick={togglePlay}
        onDoubleClick={() => void toggleFullscreen()}
        onPlay={() => {
          setIsPlaying(true)
          setUpNextCountdown(null)
          resetHideTimer()
        }}
        onPause={() => {
          setIsPlaying(false)
          setControlsVisible(true)
          if (videoRef.current) {
            void persistProgress(videoRef.current.currentTime, videoRef.current.duration)
          }
        }}
        onPlaying={() => {
          setIsBuffering(false)
          if (!ttffRecordedRef.current) {
            ttffRecordedRef.current = true
            setTelemetry((prev) => ({
              ...prev,
              ttffMs: Math.round(performance.now() - mountTimeRef.current),
            }))
          }
          if (stallStartedAtRef.current !== null) {
            rebufferMsRef.current += performance.now() - stallStartedAtRef.current
            stallStartedAtRef.current = null
          }
        }}
        onWaiting={() => {
          setIsBuffering(true)
          if (videoRef.current && videoRef.current.currentTime > 0 && !videoRef.current.seeking) {
            rebufferCountRef.current += 1
            stallStartedAtRef.current = performance.now()
          }
        }}
        onTimeUpdate={() => {
          const v = videoRef.current
          if (!v) return
          setCurrentTime(v.currentTime)
          const nowMs = Date.now()
          if (nowMs - lastProgressSavedAtRef.current >= 8000 && v.duration > 0) {
            lastProgressSavedAtRef.current = nowMs
            void persistProgress(v.currentTime, v.duration)
          }
        }}
        onLoadedMetadata={() => {
          const v = videoRef.current
          if (!v) return
          setDuration(v.duration)
          v.volume = volume
          v.muted = isMuted
          v.playbackRate = playbackRate
        }}
        onEnded={() => {
          setIsPlaying(false)
          setControlsVisible(true)
          if (videoRef.current) {
            void persistProgress(videoRef.current.duration, videoRef.current.duration)
          }
          if (upNextTitle && onPlayUpNext) {
            setUpNextCountdown(8)
          }
          onVideoEnded?.()
        }}
        className="h-full w-full cursor-pointer object-contain"
      >
        {subtitleUrls.map((sub) => (
          <track
            key={sub.code}
            kind="subtitles"
            label={sub.label}
            srcLang={sub.language}
            src={sub.url}
            default={sub.language === selectedSubtitle}
          />
        ))}
      </video>

      {/* Top Gradient & Title Header */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/85 via-black/40 to-transparent p-5 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#e6c27a]">
            AfterHours Screening Room
          </p>
          <h2 className="font-display mt-0.5 text-xl font-semibold text-[#f8f6f1] md:text-2xl">
            {titleName}
          </h2>
          {episodeLabel && <p className="text-xs text-slate-300">{episodeLabel}</p>}
        </div>
        <button
          type="button"
          onClick={() => setShowHud((prev) => !prev)}
          className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#e6c27a]/30 bg-black/65 px-3.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition duration-300 hover:border-[#e6c27a]/65 hover:text-[#f3d799]"
          title="Stats for Nerds (Shortcut: I)"
        >
          <Activity className="h-3.5 w-3.5 text-[#e6c27a]" />
          <span>Stats</span>
        </button>
      </div>

      {/* Stats for Nerds Telemetry HUD */}
      {showHud && (
        <div className="absolute top-16 right-5 z-30 w-72 rounded-xl border border-amber-500/30 bg-black/85 p-3.5 font-mono text-[11px] text-slate-200 backdrop-blur-lg">
          <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
            <span className="font-semibold text-amber-400">PLAYBACK TELEMETRY</span>
            <button
              type="button"
              onClick={() => setShowHud(false)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Resolution:</span>
              <span>
                {telemetry.currentHeight ? `${telemetry.currentHeight}p` : 'Adaptive'}{' '}
                {selectedQuality === -1 ? '(ABR)' : '(Locked)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Bitrate:</span>
              <span>
                {telemetry.currentBitrateKbps ? `${telemetry.currentBitrateKbps} kbps` : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Buffer Ahead:</span>
              <span className="text-emerald-400">{telemetry.bufferAheadSec}s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">TTFF:</span>
              <span>{telemetry.ttffMs !== null ? `${telemetry.ttffMs} ms` : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Rebuffers:</span>
              <span>
                {telemetry.rebufferCount} ({telemetry.rebufferMs} ms)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Audio / CC:</span>
              <span>
                {activeAudioLang.toUpperCase()} / {selectedSubtitle.toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Speed / Drops:</span>
              <span>
                {playbackRate}x / {telemetry.droppedFrames} frames
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Center Play Overlay or Loading / Error State */}
      {(loadingStream || isBuffering) && !streamError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
        </div>
      )}

      {!loadingStream && !isPlaying && !streamError && upNextCountdown === null && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute top-1/2 left-1/2 flex h-18 w-18 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#f3d799]/60 bg-gradient-to-br from-[#f3d799] via-[#e6c27a] to-[#c99b44] text-[#07080d] shadow-[0_0_50px_rgba(230,194,122,0.45)] transition duration-300 ease-royal hover:scale-105"
        >
          <Play className="ml-0.5 h-7 w-7 fill-current" />
        </button>
      )}

      {streamError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/90 p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-rose-400">
            Stream Access Restricted
          </p>
          <p className="mt-2 max-w-md text-base text-slate-200">{streamError}</p>
        </div>
      )}

      {/* Up Next Autoplay Overlay */}
      {upNextCountdown !== null && upNextTitle && onPlayUpNext && (
        <div className="absolute right-6 bottom-24 z-30 w-80 rounded-2xl border border-white/15 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Up Next in {upNextCountdown}s
          </p>
          <p className="mt-1 font-semibold text-white">{upNextTitle}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={onPlayUpNext}
              className="flex-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Play Now
            </button>
            <button
              type="button"
              onClick={() => setUpNextCountdown(null)}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Custom WebVTT Closed Captions Overlay */}
      {selectedSubtitle !== 'off' && activeCueText && (
        <div
          className={`pointer-events-none absolute inset-x-6 flex justify-center transition-all duration-200 ${
            controlsVisible ? 'bottom-24' : 'bottom-8'
          }`}
        >
          <div
            className={`max-w-2xl rounded-lg bg-black/80 px-4 py-1.5 text-center font-medium leading-snug text-white shadow-lg backdrop-blur-sm ${captionSizeClass}`}
          >
            {activeCueText}
          </div>
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 pt-10 pb-3 transition-opacity duration-300 md:px-6 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Interactive Seekbar with Real Frame Hover Sprite Preview */}
        <div
          ref={timelineRef}
          onMouseMove={(e) => handleTimelineHover(e.clientX)}
          onMouseLeave={() => setHoverX(null)}
          onClick={(e) => handleTimelineSeek(e.clientX)}
          className="group relative mb-3 flex h-5 cursor-pointer items-center"
        >
          {/* Real Timestamp Thumbnail Preview Card */}
          {hoverX !== null && (
            <div
              style={{
                left: `${Math.max(88, Math.min(hoverBarWidth - 88, hoverX))}px`,
              }}
              className="pointer-events-none absolute bottom-7 z-30 -translate-x-1/2 overflow-hidden rounded-lg border border-white/25 bg-slate-950 shadow-2xl"
            >
              {hoveredCue ? (
                <div
                  style={{
                    width: `${hoveredCue.w}px`,
                    height: `${hoveredCue.h}px`,
                    backgroundImage: `url(${hoveredCue.imagePath})`,
                    backgroundPosition: `-${hoveredCue.x}px -${hoveredCue.y}px`,
                    backgroundRepeat: 'no-repeat',
                  }}
                />
              ) : (
                <div className="flex h-20 w-36 items-center justify-center bg-slate-900 text-xs text-slate-400">
                  Preview
                </div>
              )}
              <div className="bg-black/90 py-1 text-center font-mono text-xs font-semibold text-amber-300">
                {formatTimecode(hoverTime)}
              </div>
            </div>
          )}

          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/20 transition-all group-hover:h-2">
            <div
              style={{ width: `${bufferedPct}%` }}
              className="absolute inset-y-0 left-0 bg-white/30"
            />
            <div
              style={{ width: `${progressPct}%` }}
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#f3d799] via-[#e6c27a] to-[#c99b44]"
            />
          </div>
          <div
            style={{ left: `${progressPct}%` }}
            className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-[#f3d799] opacity-0 shadow-[0_0_12px_rgba(230,194,122,0.8)] transition-opacity group-hover:opacity-100"
          />
        </div>

        {/* Control Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 md:gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="rounded-lg p-1.5 text-white hover:bg-white/10"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Rewind 10 seconds"
              className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const v = videoRef.current
                  if (!v) return
                  const next = !v.muted
                  v.muted = next
                  setIsMuted(next)
                }}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  setVolume(val)
                  setIsMuted(val === 0)
                  if (videoRef.current) {
                    videoRef.current.volume = val
                    videoRef.current.muted = val === 0
                  }
                }}
                aria-label="Volume"
                className="hidden h-1 w-16 accent-amber-400 sm:block"
              />
            </div>

            <span className="ml-1 font-mono text-xs text-slate-300">
              {formatTimecode(currentTime)} <span className="text-slate-500">/</span>{' '}
              {formatTimecode(duration)}
            </span>
          </div>

          {/* Right-side OTT Feature Controls: Language, Captions, Speed, Quality, PiP, Fullscreen */}
          <div className="relative flex items-center gap-1 md:gap-2">
            {/* Audio Language Switcher */}
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'audio' ? 'none' : 'audio'))}
              className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                activePanel === 'audio'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
              title="Audio Language"
            >
              <Languages className="h-4 w-4" />
              <span className="hidden sm:inline">{activeAudioLang.toUpperCase()}</span>
            </button>

            {/* Closed Captions / Subtitles */}
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'captions' ? 'none' : 'captions'))}
              className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                activePanel === 'captions' || selectedSubtitle !== 'off'
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
              title="Subtitles / CC (Shortcut: C)"
            >
              <Captions className="h-4 w-4" />
              <span className="hidden sm:inline">
                {selectedSubtitle === 'off' ? 'CC' : selectedSubtitle.toUpperCase()}
              </span>
            </button>

            {/* Playback Speed */}
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'speed' ? 'none' : 'speed'))}
              className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                activePanel === 'speed' || playbackRate !== 1
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
              title="Playback Speed"
            >
              <Gauge className="h-4 w-4" />
              <span>{playbackRate}x</span>
            </button>

            {/* Video Quality (ABR / Manual) */}
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'quality' ? 'none' : 'quality'))}
              className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                activePanel === 'quality'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
              title="Stream Quality"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden md:inline">
                {selectedQuality === -1
                  ? telemetry.currentHeight
                    ? `Auto (${telemetry.currentHeight}p)`
                    : 'Auto'
                  : `${qualities[selectedQuality]?.label ?? 'HD'}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void togglePip()}
              aria-label="Picture in Picture"
              className="hidden rounded-lg p-1.5 text-slate-200 hover:bg-white/10 sm:block"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label="Toggle Fullscreen"
              className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>

            {/* Popover Menus */}
            {activePanel === 'audio' && (
              <div className="absolute right-0 bottom-11 w-56 rounded-xl border border-white/15 bg-slate-950/95 p-2 shadow-2xl backdrop-blur-xl">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Audio Language
                </p>
                {audioOptions.length > 0 ? (
                  audioOptions.map((track) => (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => changeAudioTrack(track.id)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-100 hover:bg-white/10"
                    >
                      <span>{track.name}</span>
                      {selectedAudioId === track.id && <Check className="h-3.5 w-3.5 text-amber-400" />}
                    </button>
                  ))
                ) : (
                  <p className="px-2.5 py-2 text-xs text-slate-400">Original Audio</p>
                )}
              </div>
            )}

            {activePanel === 'captions' && (
              <div className="absolute right-0 bottom-11 w-60 rounded-xl border border-white/15 bg-slate-950/95 p-2 shadow-2xl backdrop-blur-xl">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Subtitles / CC
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubtitle('off')
                    setActivePanel('none')
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-100 hover:bg-white/10"
                >
                  <span>Off</span>
                  {selectedSubtitle === 'off' && <Check className="h-3.5 w-3.5 text-amber-400" />}
                </button>
                {subtitleTracksMeta.map((sub) => (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => {
                      setSelectedSubtitle(sub.language)
                      setActivePanel('none')
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-100 hover:bg-white/10"
                  >
                    <span>{sub.label}</span>
                    {selectedSubtitle === sub.language && (
                      <Check className="h-3.5 w-3.5 text-amber-400" />
                    )}
                  </button>
                ))}
                <div className="mt-1.5 border-t border-white/10 px-2 pt-2">
                  <p className="mb-1 text-[10px] uppercase tracking-wider text-slate-400">
                    Caption Size
                  </p>
                  <div className="flex gap-1">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setCaptionSize(sz)}
                        className={`flex-1 rounded py-1 text-[11px] uppercase ${
                          captionSize === sz
                            ? 'bg-amber-500 font-semibold text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activePanel === 'speed' && (
              <div className="absolute right-0 bottom-11 w-40 rounded-xl border border-white/15 bg-slate-950/95 p-2 shadow-2xl backdrop-blur-xl">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Playback Speed
                </p>
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => changeSpeed(rate)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-100 hover:bg-white/10"
                  >
                    <span>{rate === 1 ? '1x (Normal)' : `${rate}x`}</span>
                    {playbackRate === rate && <Check className="h-3.5 w-3.5 text-amber-400" />}
                  </button>
                ))}
              </div>
            )}

            {activePanel === 'quality' && (
              <div className="absolute right-0 bottom-11 w-48 rounded-xl border border-white/15 bg-slate-950/95 p-2 shadow-2xl backdrop-blur-xl">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Video Quality (ABR)
                </p>
                <button
                  type="button"
                  onClick={() => changeQuality(-1)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-100 hover:bg-white/10"
                >
                  <span>Auto (Adaptive)</span>
                  {selectedQuality === -1 && <Check className="h-3.5 w-3.5 text-amber-400" />}
                </button>
                {qualities.map((q) => (
                  <button
                    key={q.index}
                    type="button"
                    onClick={() => changeQuality(q.index)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-100 hover:bg-white/10"
                  >
                    <span>
                      {q.label}{' '}
                      <span className="text-[10px] text-slate-400">({q.bitrateKbps} kbps)</span>
                    </span>
                    {selectedQuality === q.index && (
                      <Check className="h-3.5 w-3.5 text-amber-400" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
