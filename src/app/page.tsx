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
    tab === 'movies' || tab === 'series' || tab === 'mylist' || tab === 'new' ? tab : 'home'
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
        <div className="min-h-screen bg-ink-950" aria-busy="true" aria-label="Loading AfterHours">
          <div className="skeleton h-[88svh] w-full" />
          <div className="mx-auto -mt-16 max-w-[1600px] space-y-4 px-4 sm:px-6 lg:px-12">
            <div className="skeleton h-6 w-48 rounded-full" />
            <div className="flex gap-5 overflow-hidden">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton aspect-video w-[300px] shrink-0 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <HomeContent searchParams={props.searchParams} />
    </Suspense>
  )
}
