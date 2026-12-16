import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const GET = async (): Promise<NextResponse> => {
  const session = await getServerSession()
  if (!session) {
    return NextResponse.json({ data: null })
  }

  const profiles = await prisma.profile.findMany({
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

  return NextResponse.json({
    data: {
      ...session,
      profiles,
    },
  })
}
