import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Geist, Geist_Mono } from 'next/font/google'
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

const cormorant = Cormorant_Garamond({
  variable: '--font-display-serif',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
})

export const viewport: Viewport = {
  themeColor: '#050507',
  colorScheme: 'dark',
}

export const metadata: Metadata = {
  title: 'AfterHours — Curated Cinema & Streaming',
  description:
    'AfterHours OTT streaming platform with adaptive HLS, multi-language audio dubs, WebVTT captions, and frame-accurate timeline previews.',
}

interface RootLayoutProps {
  children: ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-ink-950 text-zinc-100">
        {children}
      </body>
    </html>
  )
}
