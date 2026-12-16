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
        <div className="flex min-h-screen items-center justify-center bg-[#07080d] text-sm text-slate-400">
          Authorizing stream token...
        </div>
      }
    >
      <WatchContent {...props} />
    </Suspense>
  )
}
