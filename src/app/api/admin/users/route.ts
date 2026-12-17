import { NextResponse } from 'next/server'
import { requireAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/db'

export const GET = async (): Promise<NextResponse> => {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      email: true,
      role: true,
      subscriptionTier: true,
      createdAt: true,
      _count: {
        select: { profiles: true },
      },
    },
  })

  return NextResponse.json({ data: users })
}
