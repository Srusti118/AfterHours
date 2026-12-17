import type { Metadata } from 'next'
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

export const metadata: Metadata = {
  title: 'AfterHours — Private Royal Cinema & Curated Streaming',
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
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} h-full dark antialiased`}
    >
      <body className="royal-backdrop min-h-full bg-[#05060b] text-[#f8f6f1] selection:bg-[#e6c27a]/30 selection:text-[#f8f6f1]">
        {children}
      </body>
    </html>
  )
}
