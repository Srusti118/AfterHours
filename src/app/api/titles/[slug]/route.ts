import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { getTitleDetailBySlug } from '@/lib/catalog'

interface RouteContext {
  params: Promise<{ slug: string }>
}

export const GET = async (_request: NextRequest, context: RouteContext): Promise<NextResponse> => {
  const { slug } = await context.params
  const session = await getServerSession()
  const detail = await getTitleDetailBySlug(slug, session?.activeProfileId ?? null)

  if (!detail) {
    return NextResponse.json({ error: 'not_found', message: 'Title not found' }, { status: 404 })
  }

  return NextResponse.json({ data: detail })
}
