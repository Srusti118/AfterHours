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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090b] px-6 text-center text-zinc-100">
        <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">403 · Restricted</p>
        <h1 className="mt-2 text-xl font-semibold text-white">Administrator Access Required</h1>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-400">
          Sign in with an administrator account (such as{' '}
          <span className="font-mono text-zinc-200">demo@afterhours.tv</span>) to manage the
          AfterHours catalog, user tiers, and HLS stream assets.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-md bg-[#d9a94e] px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-[#e5ba65]"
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
