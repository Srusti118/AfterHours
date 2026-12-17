import type { Metadata, Viewport } from 'next'
import { Bebas_Neue, Geist_Mono, Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const inter = Inter({
  variable: '--font-body',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const bebas = Bebas_Neue({
  variable: '--font-display-face',
  subsets: ['latin'],
  weight: '400',
})

export const viewport: Viewport = {
  themeColor: '#0e0e10',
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
      className={`${inter.variable} ${geistMono.variable} ${bebas.variable} h-full dark antialiased`}
    >
      <body className="min-h-full bg-ink-950 text-zinc-100">
        {children}
      </body>
    </html>
  )
}
