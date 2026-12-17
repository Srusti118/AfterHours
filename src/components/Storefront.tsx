import { connection } from 'next/server'
import { AfterHoursHome } from '@/components/AfterHoursHome'
import { getServerSession } from '@/lib/auth'
import { getCatalogForProfile, getProfileById } from '@/lib/catalog'
import { prisma } from '@/lib/db'

/** Parses the `?tab=` search param used by the storefront. */
export const parseTab = (tab?: string) =>
  tab === 'movies' || tab === 'series' || tab === 'mylist' || tab === 'new' ? tab : 'home'

/** Server-rendered storefront (catalog, rows, player entry points). */
export const StorefrontContent = async ({ tab }: { tab?: string }) => {
  await connection()
  const initialTab = parseTab(tab)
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

/** Loading placeholder that mirrors the storefront layout. */
export const StorefrontSkeleton = () => (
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
)
