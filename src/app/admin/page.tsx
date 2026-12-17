import Link from 'next/link'
import { Suspense } from 'react'
import { connection } from 'next/server'
import { AdminConsole } from '@/components/AdminConsole'
import { getServerSession } from '@/lib/auth'

const AdminGate = async () => {
  await connection()
  const session = await getServerSession()

  if (!session || session.role !== 'ADMIN') {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-ink-950 px-6 text-center text-zinc-100">
        <div aria-hidden="true" className="pointer-events-none absolute top-1/3 left-1/2 h-80 w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/10 blur-[110px]" />
        <p className="relative font-mono text-xs uppercase tracking-[0.24em] text-gold-400">403 · Restricted</p>
        <h1 className="font-display relative mt-3 text-4xl font-semibold text-white">Administrator access required</h1>
        <p className="relative mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
          Sign in with an administrator account (such as{' '}
          <span className="font-mono text-zinc-200">demo@afterhours.tv</span>) to manage the
          AfterHours catalog, user tiers, and HLS stream assets.
        </p>
        <Link
          href="/"
          className="relative mt-8 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-gold-300"
        >
          Return to AfterHours
        </Link>
      </div>
    )
  }

  return <AdminConsole adminEmail={session.email} />
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#09090b] text-xs text-zinc-500">
          Loading Admin Console...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  )
}
