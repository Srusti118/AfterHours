'use client'

/**
 * Lightweight, dependency-free motion primitives.
 * Patterns adapted from React Bits (reactbits.dev): Blur Text, Spotlight Card,
 * Tilted Card, Aurora, Animated Content and Count Up — rewritten with CSS
 * animations and plain React so they add no runtime dependencies.
 */

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { X } from 'lucide-react'

/* ---------------------------------------------------------------- BlurText */

export interface BlurTextProps {
  text: string
  className?: string
  delayMs?: number
  stepMs?: number
}

/** Reveals text word by word with a blur-to-sharp transition. */
export const BlurText = ({ text, className = '', delayMs = 0, stepMs = 70 }: BlurTextProps) => {
  const words = text.split(' ')
  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          aria-hidden="true"
          className="animate-blur-in inline-block whitespace-pre"
          style={{ animationDelay: `${delayMs + i * stepMs}ms` }}
        >
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  )
}

/* ----------------------------------------------------------- SpotlightCard */

export interface SpotlightCardProps {
  children: ReactNode
  className?: string
  spotlightColor?: string
}

/** A surface with a soft light that follows the pointer. */
export const SpotlightCard = ({
  children,
  className = '',
  spotlightColor = 'rgba(255,106,26, 0.14)',
}: SpotlightCardProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  const onMove = (e: ReactMouseEvent<HTMLDivElement>): void => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setPos(null)}
      className={`relative overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-850/80 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: pos ? 1 : 0,
          background: pos
            ? `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 65%)`
            : undefined,
        }}
      />
      <div className="relative">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ useTilt */

/** Pointer-driven 3D tilt (Tilted Card pattern). Returns props to spread. */
export const useTilt = (maxDeg = 7) => {
  const ref = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({})

  const onMouseMove = (e: ReactMouseEvent<HTMLDivElement>): void => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setStyle({
      transform: `perspective(900px) rotateX(${(-py * maxDeg).toFixed(2)}deg) rotateY(${(
        px * maxDeg
      ).toFixed(2)}deg) translateZ(0)`,
      '--glare-x': `${((px + 0.5) * 100).toFixed(1)}%`,
      '--glare-y': `${((py + 0.5) * 100).toFixed(1)}%`,
    } as CSSProperties)
  }

  const onMouseLeave = (): void => {
    setStyle({ transform: 'perspective(900px) rotateX(0deg) rotateY(0deg)' })
  }

  return { ref, style, onMouseMove, onMouseLeave }
}

/* ------------------------------------------------------------------ Aurora */

/** Slow drifting colour fields used as an ambient background. */
export const Aurora = ({ className = '' }: { className?: string }) => (
  <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
    <div className="animate-float-slow absolute -top-1/3 -left-1/4 h-[70%] w-[60%] rounded-full bg-[#ff6a1a]/[0.13] blur-[120px]" />
    <div
      className="animate-float-slow absolute top-1/4 -right-1/4 h-[60%] w-[55%] rounded-full bg-[#7c5cff]/[0.10] blur-[130px]"
      style={{ animationDelay: '-6s' }}
    />
    <div
      className="animate-float-slow absolute -bottom-1/3 left-1/4 h-[55%] w-[50%] rounded-full bg-[#e0566f]/[0.08] blur-[120px]"
      style={{ animationDelay: '-12s' }}
    />
  </div>
)

/* ------------------------------------------------------------------ Reveal */

export interface RevealProps {
  children: ReactNode
  className?: string
  delayMs?: number
}

/** Fades content up the first time it scrolls into view. */
export const Reveal = ({ children, className = '', delayMs = 0 }: RevealProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState<boolean>(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`${visible ? 'animate-fade-up' : 'opacity-0'} ${className}`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  )
}

/* ----------------------------------------------------------------- CountUp */

export interface CountUpProps {
  to: number
  durationMs?: number
  suffix?: string
  className?: string
}

/** Animates a number from 0 to `to` with an ease-out curve. */
export const CountUp = ({ to, durationMs = 1200, suffix = '', className = '' }: CountUpProps) => {
  const [value, setValue] = useState<number>(0)

  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(to * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [durationMs, to])

  return (
    <span className={`tabular-nums ${className}`}>
      {value.toLocaleString()}
      {suffix}
    </span>
  )
}

/* ------------------------------------------------------------------- Modal */

export interface ModalShellProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  labelledBy?: string
  className?: string
  /** Renders as a bottom sheet on small screens. */
  sheetOnMobile?: boolean
}

/** Accessible modal shell: Escape to close, scroll lock, backdrop click. */
export const ModalShell = ({
  open,
  onClose,
  children,
  labelledBy,
  className = '',
  sheetOnMobile = true,
}: ModalShellProps) => {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    panelRef.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose, open])

  if (!open) return null

  return (
    <div
      className={`fixed inset-0 z-[60] flex justify-center ${
        sheetOnMobile ? 'items-end sm:items-center sm:p-6' : 'items-center p-4 sm:p-6'
      }`}
    >
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-black/75 backdrop-blur-md"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`glass-strong relative w-full overflow-y-auto shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] outline-none ${
          sheetOnMobile
            ? 'animate-slide-up max-h-[92vh] rounded-t-3xl sm:animate-scale-in sm:max-h-[88vh] sm:rounded-3xl'
            : 'animate-scale-in max-h-[88vh] rounded-3xl'
        } ${className}`}
      >
        {children}
      </div>
    </div>
  )
}

export const ModalClose = ({ onClose, label = 'Close' }: { onClose: () => void; label?: string }) => (
  <button
    type="button"
    onClick={onClose}
    aria-label={label}
    className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 text-zinc-300 backdrop-blur-md transition hover:rotate-90 hover:border-white/30 hover:text-white"
  >
    <X className="h-4 w-4" />
  </button>
)

/* ---------------------------------------------------------------- useScrolled */

export const useScrolled = (threshold = 12): boolean => {
  const [scrolled, setScrolled] = useState<boolean>(false)
  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > threshold)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return scrolled
}

/* ----------------------------------------------------------------- helpers */

export const formatDuration = (seconds: number): string => {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return sec > 0 && m < 10 ? `${m}m ${sec}s` : `${m}m`
  return `${sec}s`
}

/** Five-star style rating derived from the personalised match score. */
export const formatRating = (matchScore: number): string =>
  (Math.max(0, Math.min(100, matchScore)) / 20).toFixed(1)
