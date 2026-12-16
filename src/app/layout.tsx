import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'AfterHours — Midnight Cinema & Curated Streaming',
  description:
    'AfterHours is a production-grade OTT streaming platform featuring adaptive HLS, multi-language audio, WebVTT closed captions, and frame-accurate timeline previews.',
}

interface RootLayoutProps {
  children: ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-[#07080d] text-slate-100 selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  )
}
