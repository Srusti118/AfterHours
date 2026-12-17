import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { connection } from 'next/server'
import { WatchExperience } from '@/components/WatchExperience'
import { getServerSession } from '@/lib/auth'
import { getProfileById, getTitleDetailBySlug } from '@/lib/catalog'

interface WatchPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ video?: string }>
}

const WatchContent = async ({ params, searchParams }: WatchPageProps) => {
  await connection()
  const [{ slug }, { video }] = await Promise.all([params, searchParams])
  const session = await getServerSession()
  const profile = session ? await getProfileById(session.activeProfileId) : null
  const detail = await getTitleDetailBySlug(slug, profile?.id ?? null)

  if (!detail) {
    notFound()
  }

  return (
    <WatchExperience
      title={detail}
      initialVideoSlug={video ?? null}
      userTier={session?.subscriptionTier ?? 'FREE'}
      isSignedIn={Boolean(session)}
      preferredAudio={profile?.preferredAudio ?? 'en'}
      preferredSubtitle={profile?.preferredSubtitle ?? 'en'}
    />
  )
}

export default function WatchPage(props: WatchPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ink-950 px-3 pt-16 sm:px-6 lg:px-10" aria-busy="true">
          <div className="relative mx-auto aspect-video max-w-[1400px] overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <div className="h-14 w-14 animate-spin rounded-full border-2 border-white/10 border-t-brand-400" />
              <p className="font-mono text-[11px] tracking-[0.2em] text-zinc-500 uppercase">Securing your stream</p>
            </div>
          </div>
        </div>
      }
    >
      <WatchContent {...props} />
    </Suspense>
  )
}
