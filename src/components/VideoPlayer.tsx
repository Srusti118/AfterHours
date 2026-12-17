'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import Link from 'next/link'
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
  Lock,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { findSpriteCue, formatTimecode, parseSpriteVtt } from '@/lib/vttSprites'
import type { AudioTrackMeta, SpriteCue, SubtitleTrackMeta } from '@/types/ott'

export interface VideoPlayerProps {
  videoId: string
  titleId: string
  titleName: string
  episodeLabel?: string
  /** Still frame shown before playback starts. */
  posterUrl?: string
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
  posterUrl,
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
  const [seekFlash, setSeekFlash] = useState<{ id: number; delta: number } | null>(null)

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

  // Clear the seek flash shortly after it appears
  useEffect(() => {
    if (!seekFlash) return
    const t = setTimeout(() => setSeekFlash(null), 650)
    return () => clearTimeout(t)
  }, [seekFlash])

  // Keep fullscreen state in sync when the user exits with Escape
  useEffect(() => {
    const onChange = (): void => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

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
      setSeekFlash({ id: Date.now(), delta: deltaSeconds })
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
      ? 'text-xs sm:text-sm md:text-base'
      : captionSize === 'lg'
        ? 'text-base sm:text-xl md:text-2xl'
        : 'text-[13px] sm:text-base md:text-lg'

  const panelCls =
    'glass-strong animate-scale-in absolute right-0 bottom-14 z-40 origin-bottom-right overflow-hidden rounded-2xl p-1.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)]'
  const panelTitleCls = 'px-3 pt-2 pb-1.5 text-[10px] font-semibold tracking-[0.18em] text-zinc-500 uppercase'
  const optionCls = (selected: boolean): string =>
    `flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition ${
      selected ? 'bg-white/[0.08] text-white' : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
    }`
  const iconBtnCls =
    'flex h-10 w-10 items-center justify-center rounded-full text-zinc-100 transition hover:bg-white/[0.12] hover:text-white active:scale-90 lg:h-12 lg:w-12 [&>svg]:lg:h-6 [&>svg]:lg:w-6'
  const pillBtnCls = (active: boolean): string =>
    `flex h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold tracking-wide transition active:scale-95 lg:h-12 lg:gap-2 lg:px-4 lg:text-[15px] [&>svg]:lg:h-5 [&>svg]:lg:w-5 ${
      active ? 'bg-white text-ink-950' : 'text-zinc-100 hover:bg-white/[0.12]'
    }`
  const volumePct = Math.round((isMuted ? 0 : volume) * 100)
  const showControls = controlsVisible || !isPlaying

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
      onMouseLeave={() => {
        if (isPlaying) {
          setControlsVisible(false)
          setActivePanel('none')
        }
      }}
      className={`group/player relative aspect-video w-full overflow-hidden bg-black select-none ${
        isFullscreen ? '' : 'rounded-2xl ring-1 ring-white/10 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.95)]'
      } ${showControls ? '' : 'cursor-none'}`}
    >
      <video
        ref={videoRef}
        playsInline
        poster={posterUrl}
        crossOrigin="anonymous"
        onClick={() => {
          if (activePanel !== 'none') {
            setActivePanel('none')
            return
          }
          togglePlay()
        }}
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

      {/* Top bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 bg-gradient-to-b from-black/80 via-black/30 to-transparent p-4 transition-all duration-500 ease-cinema md:p-6 ${
          showControls ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
        }`}
      >
        <div className="hidden min-w-0 sm:block">
          <p className="font-mono text-[10px] tracking-[0.24em] text-brand-400 uppercase">Now playing</p>
          <h2 className="mt-1 text-base leading-tight font-semibold text-balance text-white drop-shadow md:text-2xl">{titleName}</h2>
          {episodeLabel && <p className="mt-0.5 text-[13px] text-zinc-300 md:text-[15px]">{episodeLabel}</p>}
        </div>
        <button
          type="button"
          onClick={() => setShowHud((prev) => !prev)}
          aria-pressed={showHud}
          className={`pointer-events-auto ml-auto flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium backdrop-blur-md transition ${
            showHud
              ? 'border-brand-500/50 bg-brand-500/15 text-brand-200'
              : 'border-white/15 bg-black/40 text-zinc-200 hover:border-white/35'
          }`}
          title="Stats for nerds (I)"
        >
          <Activity className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Stats</span>
        </button>
      </div>

      {/* Stats for Nerds Telemetry HUD */}
      {showHud && (
        <div className="glass-strong animate-scale-in absolute top-16 right-4 z-30 w-72 rounded-2xl p-4 font-mono text-[11px] text-zinc-200 md:top-20 md:right-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold tracking-wider text-brand-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              LIVE TELEMETRY
            </span>
            <button
              type="button"
              onClick={() => setShowHud(false)}
              aria-label="Close stats"
              className="rounded-full p-1 text-zinc-500 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <dl className="space-y-1.5">
            {[
              [
                'Resolution',
                `${telemetry.currentHeight ? `${telemetry.currentHeight}p` : 'Adaptive'} ${
                  selectedQuality === -1 ? '(ABR)' : '(Locked)'
                }`,
              ],
              ['Bitrate', telemetry.currentBitrateKbps ? `${telemetry.currentBitrateKbps} kbps` : '—'],
              ['Buffer ahead', `${telemetry.bufferAheadSec}s`],
              ['TTFF', telemetry.ttffMs !== null ? `${telemetry.ttffMs} ms` : '—'],
              ['Rebuffers', `${telemetry.rebufferCount} (${telemetry.rebufferMs} ms)`],
              ['Audio / CC', `${activeAudioLang.toUpperCase()} / ${selectedSubtitle.toUpperCase()}`],
              ['Speed / Drops', `${playbackRate}x / ${telemetry.droppedFrames} frames`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-white/[0.05] pb-1.5 last:border-0">
                <dt className="text-zinc-500">{k}</dt>
                <dd className={k === 'Buffer ahead' ? 'text-emerald-400' : 'text-zinc-100'}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Buffering */}
      {(loadingStream || isBuffering) && !streamError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/20">
          <div className="relative h-16 w-16">
            <div className="absolute inset-0 rounded-full border-2 border-white/10" />
            <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-400 border-r-brand-400/40" />
          </div>
        </div>
      )}

      {/* Seek feedback */}
      {seekFlash && (
        <div
          key={seekFlash.id}
          className={`pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 ${
            seekFlash.delta < 0 ? 'left-[12%]' : 'right-[12%]'
          }`}
        >
          <div className="animate-scale-in flex h-20 w-20 flex-col items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md">
            {seekFlash.delta < 0 ? <RotateCcw className="h-6 w-6" /> : <RotateCw className="h-6 w-6" />}
            <span className="mt-1 text-[11px] font-semibold">{Math.abs(seekFlash.delta)}s</span>
          </div>
        </div>
      )}

      {/* Big centre play */}
      {!loadingStream && !isPlaying && !isBuffering && !streamError && upNextCountdown === null && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="group/play absolute top-1/2 left-1/2 z-10 flex h-14 w-14 sm:h-20 sm:w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center btn-brand rounded-full shadow-[0_0_0_10px_rgba(255,106,26,0.18),0_20px_60px_-10px_rgba(0,0,0,0.8)] transition duration-300 ease-spring hover:scale-110 md:h-24 md:w-24"
        >
          <Play className="ml-1 h-6 w-6 fill-current sm:h-8 sm:w-8 md:h-9 md:w-9" />
        </button>
      )}

      {streamError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/90 p-6 text-center backdrop-blur-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
            <Lock className="h-6 w-6" />
          </span>
          <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-rose-300 uppercase">
            Stream access restricted
          </p>
          <p className="mt-2 max-w-md text-base text-zinc-200">{streamError}</p>
          <Link
            href="/"
            className="btn-brand mt-6 rounded-md px-5 py-2.5 text-sm font-semibold"
          >
            View plans
          </Link>
        </div>
      )}

      {/* Up Next Autoplay */}
      {upNextCountdown !== null && upNextTitle && onPlayUpNext && (
        <div className="glass-strong animate-scale-in absolute right-4 bottom-24 z-30 w-[min(22rem,calc(100%-2rem))] rounded-2xl p-4 md:right-6 md:bottom-28">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0">
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke="#ff8a3d"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={100.5}
                  strokeDashoffset={100.5 * (upNextCountdown / 8)}
                  className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-semibold text-white">
                {upNextCountdown}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-brand-400 uppercase">Up next</p>
              <p className="mt-0.5 leading-snug font-semibold text-balance text-white">{upNextTitle}</p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={onPlayUpNext}
              className="btn-brand flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-[13px] font-semibold"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Play now
            </button>
            <button
              type="button"
              onClick={() => setUpNextCountdown(null)}
              className="rounded-xl border border-white/15 px-4 py-2 text-[13px] text-zinc-300 transition hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Captions */}
      {selectedSubtitle !== 'off' && activeCueText && (
        <div
          className={`pointer-events-none absolute inset-x-3 z-10 flex justify-center sm:inset-x-6 transition-all duration-300 ease-cinema ${
            showControls ? 'bottom-[4.5rem] sm:bottom-24 md:bottom-28' : 'bottom-4 sm:bottom-8'
          }`}
        >
          <div
            className={`max-w-3xl rounded-lg bg-black/75 px-4 py-1.5 text-center font-medium leading-snug text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.8)] ${captionSizeClass}`}
          >
            {activeCueText}
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-2 pt-10 pb-1 sm:px-3 sm:pt-16 sm:pb-2 transition-all duration-500 ease-cinema md:px-6 md:pb-4 ${
          showControls ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        {/* Seekbar with sprite preview */}
        <div
          ref={timelineRef}
          onMouseMove={(e) => handleTimelineHover(e.clientX)}
          onMouseLeave={() => setHoverX(null)}
          onClick={(e) => handleTimelineSeek(e.clientX)}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${formatTimecode(currentTime)} of ${formatTimecode(duration)}`}
          tabIndex={0}
          className="group/seek relative mx-1 mb-1 flex h-6 cursor-pointer items-center"
        >
          {hoverX !== null && (
            <div
              style={{ left: `${Math.max(88, Math.min(hoverBarWidth - 88, hoverX))}px` }}
              className="animate-fade-in pointer-events-none absolute bottom-8 z-30 -translate-x-1/2"
            >
              <div className="overflow-hidden rounded-xl border border-white/20 bg-ink-900 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9)]">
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
                  <div className="skeleton h-20 w-36" />
                )}
              </div>
              <p className="mt-1.5 text-center font-mono text-[12px] font-semibold text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
                {formatTimecode(hoverTime)}
              </p>
            </div>
          )}

          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20 transition-all duration-200 group-hover/seek:h-1.5">
            <div style={{ width: `${bufferedPct}%` }} className="absolute inset-y-0 left-0 bg-white/30" />
            {hoverX !== null && (
              <div
                style={{ width: `${(hoverX / hoverBarWidth) * 100}%` }}
                className="absolute inset-y-0 left-0 bg-white/25"
              />
            )}
            <div
              style={{ width: `${progressPct}%` }}
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-brand-600 via-brand-500 to-brand-300"
            />
          </div>
          <div
            style={{ left: `${progressPct}%` }}
            className="absolute h-3.5 w-3.5 -translate-x-1/2 scale-0 rounded-full bg-white shadow-[0_0_0_5px_rgba(255,138,61,0.3)] transition-transform duration-200 group-hover/seek:scale-100"
          />
        </div>

        {/* Controls row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 md:gap-1">
            <button type="button" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'} className={iconBtnCls}>
              {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
            </button>
            <button type="button" onClick={() => seekBy(-10)} aria-label="Rewind 10 seconds" className={`${iconBtnCls} hidden sm:flex`}>
              <RotateCcw className="h-[18px] w-[18px]" />
            </button>
            <button type="button" onClick={() => seekBy(10)} aria-label="Forward 10 seconds" className={`${iconBtnCls} hidden sm:flex`}>
              <RotateCw className="h-[18px] w-[18px]" />
            </button>

            <div className="group/vol flex items-center">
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
                className={iconBtnCls}
              >
                {isMuted || volume === 0 ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                style={{ '--fill': `${volumePct}%` } as React.CSSProperties}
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
                className="range-gold hidden h-4 w-0 opacity-0 transition-all duration-300 ease-cinema group-hover/vol:w-20 group-hover/vol:opacity-100 focus:w-20 focus:opacity-100 sm:block"
              />
            </div>

            <span className="ml-2 font-mono text-[12px] text-zinc-200 tabular-nums lg:text-[15px]">
              {formatTimecode(currentTime)}
              <span className="mx-1 text-zinc-500">/</span>
              <span className="text-zinc-400">{formatTimecode(duration)}</span>
            </span>
          </div>

          <div className="relative flex items-center gap-0.5 md:gap-1">
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'audio' ? 'none' : 'audio'))}
              className={pillBtnCls(activePanel === 'audio')}
              title="Audio language"
              aria-expanded={activePanel === 'audio'}
            >
              <Languages className="h-4 w-4" />
              <span className="hidden sm:inline">{activeAudioLang.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'captions' ? 'none' : 'captions'))}
              className={`${pillBtnCls(activePanel === 'captions')} ${
                activePanel !== 'captions' && selectedSubtitle !== 'off' ? 'text-brand-300' : ''
              }`}
              title="Subtitles (C)"
              aria-expanded={activePanel === 'captions'}
            >
              <Captions className="h-4 w-4" />
              <span className="hidden sm:inline">
                {selectedSubtitle === 'off' ? 'Off' : selectedSubtitle.toUpperCase()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'speed' ? 'none' : 'speed'))}
              className={`${pillBtnCls(activePanel === 'speed')} ${
                activePanel !== 'speed' && playbackRate !== 1 ? 'text-brand-300' : ''
              } hidden sm:flex`}
              title="Playback speed"
              aria-expanded={activePanel === 'speed'}
            >
              <Gauge className="h-4 w-4" />
              <span>{playbackRate}x</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'quality' ? 'none' : 'quality'))}
              className={pillBtnCls(activePanel === 'quality')}
              title="Quality"
              aria-expanded={activePanel === 'quality'}
            >
              <Settings className={`h-4 w-4 transition-transform duration-500 ${activePanel === 'quality' ? 'rotate-90' : ''}`} />
              <span className="hidden md:inline">
                {selectedQuality === -1
                  ? telemetry.currentHeight
                    ? `Auto · ${telemetry.currentHeight}p`
                    : 'Auto'
                  : `${qualities[selectedQuality]?.label ?? 'HD'}`}
              </span>
            </button>

            <button type="button" onClick={() => void togglePip()} aria-label="Picture in picture" className={`${iconBtnCls} hidden sm:flex`}>
              <PictureInPicture2 className="h-[18px] w-[18px]" />
            </button>

            <button type="button" onClick={() => void toggleFullscreen()} aria-label="Toggle fullscreen" className={iconBtnCls}>
              {isFullscreen ? <Minimize className="h-[18px] w-[18px]" /> : <Maximize className="h-[18px] w-[18px]" />}
            </button>

            {activePanel === 'audio' && (
              <div className={`${panelCls} w-60`}>
                <p className={panelTitleCls}>Audio</p>
                {audioOptions.length > 0 ? (
                  audioOptions.map((track) => (
                    <button key={track.id} type="button" onClick={() => changeAudioTrack(track.id)} className={optionCls(selectedAudioId === track.id)}>
                      <span>{track.name}</span>
                      {selectedAudioId === track.id && <Check className="h-4 w-4 text-brand-400" />}
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-2 text-[13px] text-zinc-400">Original audio</p>
                )}
              </div>
            )}

            {activePanel === 'captions' && (
              <div className={`${panelCls} w-64`}>
                <p className={panelTitleCls}>Subtitles</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubtitle('off')
                    setActivePanel('none')
                  }}
                  className={optionCls(selectedSubtitle === 'off')}
                >
                  <span>Off</span>
                  {selectedSubtitle === 'off' && <Check className="h-4 w-4 text-brand-400" />}
                </button>
                {subtitleTracksMeta.map((sub) => (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => {
                      setSelectedSubtitle(sub.language)
                      setActivePanel('none')
                    }}
                    className={optionCls(selectedSubtitle === sub.language)}
                  >
                    <span>{sub.label}</span>
                    {selectedSubtitle === sub.language && <Check className="h-4 w-4 text-brand-400" />}
                  </button>
                ))}
                <div className="mt-1.5 border-t border-white/[0.07] px-2 pt-2 pb-1">
                  <p className="px-1 pb-1.5 text-[10px] font-semibold tracking-[0.18em] text-zinc-500 uppercase">Size</p>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] p-1">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setCaptionSize(sz)}
                        aria-pressed={captionSize === sz}
                        className={`rounded-lg py-1 font-semibold transition ${
                          sz === 'sm' ? 'text-[11px]' : sz === 'md' ? 'text-[13px]' : 'text-[15px]'
                        } ${captionSize === sz ? 'bg-white text-ink-950' : 'text-zinc-400 hover:text-white'}`}
                      >
                        Aa
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activePanel === 'speed' && (
              <div className={`${panelCls} w-48`}>
                <p className={panelTitleCls}>Speed</p>
                {SPEED_OPTIONS.map((rate) => (
                  <button key={rate} type="button" onClick={() => changeSpeed(rate)} className={optionCls(playbackRate === rate)}>
                    <span>{rate === 1 ? 'Normal' : `${rate}x`}</span>
                    {playbackRate === rate && <Check className="h-4 w-4 text-brand-400" />}
                  </button>
                ))}
              </div>
            )}

            {activePanel === 'quality' && (
              <div className={`${panelCls} w-56`}>
                <p className={panelTitleCls}>Quality</p>
                <button type="button" onClick={() => changeQuality(-1)} className={optionCls(selectedQuality === -1)}>
                  <span>
                    Auto <span className="text-[11px] text-zinc-500">recommended</span>
                  </span>
                  {selectedQuality === -1 && <Check className="h-4 w-4 text-brand-400" />}
                </button>
                {qualities.map((q) => (
                  <button key={q.index} type="button" onClick={() => changeQuality(q.index)} className={optionCls(selectedQuality === q.index)}>
                    <span className="flex items-center gap-2">
                      {q.label}
                      {q.height >= 1080 && (
                        <span className="rounded bg-brand-500/20 px-1 text-[9px] font-bold tracking-wider text-brand-300">HD</span>
                      )}
                      <span className="text-[11px] text-zinc-500">{q.bitrateKbps} kbps</span>
                    </span>
                    {selectedQuality === q.index && <Check className="h-4 w-4 text-brand-400" />}
                  </button>
                ))}
                {/* Speed is hidden on phones; expose it here too */}
                <div className="border-t border-white/[0.07] pt-1 sm:hidden">
                  <p className={panelTitleCls}>Speed</p>
                  <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => changeSpeed(rate)}
                        className={`rounded-lg py-1 text-[12px] ${playbackRate === rate ? 'bg-white text-ink-950' : 'bg-white/[0.04] text-zinc-300'}`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
