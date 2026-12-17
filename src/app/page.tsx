import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { LandingPage } from '@/components/landing/LandingPage'
import { StorefrontContent } from '@/components/Storefront'
import { getServerSession } from '@/lib/auth'
import { getCatalogForProfile } from '@/lib/catalog'

export const metadata: Metadata = {
  title: 'AfterHours | Original films & series, streamed after dark',
  description:
    'Stream AfterHours originals in English, Español, Français and हिन्दी. Adaptive HD, captions, profiles for the whole household and Kids Mode. Plans from $0.',
}

interface HomePageProps {
  searchParams: Promise<{ tab?: string }>
}

const HomeContent = async ({ searchParams }: HomePageProps) => {
  await connection()
  const [{ tab }, session] = await Promise.all([searchParams, getServerSession()])

  // Members go straight to their storefront; visitors get the landing page.
  if (session) return <StorefrontContent tab={tab} />

  const catalog = await getCatalogForProfile(null, 'R')
  return <LandingPage catalog={catalog} />
}

export default function HomePage(props: HomePageProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink-950" aria-busy="true" />}>
      <HomeContent searchParams={props.searchParams} />
    </Suspense>
  )
}
