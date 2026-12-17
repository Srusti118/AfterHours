import { Suspense } from 'react'
import { connection } from 'next/server'
import { AfterHoursHome } from '@/components/AfterHoursHome'
import { getServerSession } from '@/lib/auth'
import { getCatalogForProfile, getProfileById } from '@/lib/catalog'
import { prisma } from '@/lib/db'

interface HomePageProps {
  searchParams: Promise<{ tab?: string }>
}

const HomeContent = async ({ searchParams }: HomePageProps) => {
  await connection()
  const { tab } = await searchParams
  const initialTab =
    tab === 'movies' || tab === 'series' || tab === 'mylist' ? tab : 'home'
  const session = await getServerSession()
  const profile = session ? await getProfileById(session.activeProfileId) : null
  const profiles = session
    ? await prisma.profile.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          avatarColor: true,
          avatarIcon: true,
          isKids: true,
          maxMaturity: true,
          preferredAudio: true,
          preferredSubtitle: true,
          autoplayNext: true,
        },
      })
    : []

  const catalog = await getCatalogForProfile(profile?.id ?? null, profile?.maxMaturity ?? 'R')

  return (
    <AfterHoursHome
      initialCatalog={catalog}
      initialUserEmail={session?.email ?? null}
      initialUserRole={session?.role ?? null}
      initialTier={session?.subscriptionTier ?? 'FREE'}
      initialProfiles={profiles}
      initialActiveProfileId={session?.activeProfileId ?? null}
      initialTab={initialTab}
    />
  )
}

export default function HomePage(props: HomePageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07080d] text-sm text-slate-400">
          Loading AfterHours Cinema...
        </div>
      }
    >
      <HomeContent searchParams={props.searchParams} />
    </Suspense>
  )
}
