import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { getCatalogForProfile, getProfileById } from '@/lib/catalog'

export const GET = async (request: NextRequest): Promise<NextResponse> => {
  const session = await getServerSession()
  const profile = session ? await getProfileById(session.activeProfileId) : null
  const catalog = await getCatalogForProfile(profile?.id ?? null, profile?.maxMaturity ?? 'R')

  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')?.trim().toLowerCase() ?? ''
  const genre = searchParams.get('genre')?.trim().toLowerCase() ?? ''
  const type = searchParams.get('type')?.trim().toUpperCase() ?? ''

  const filtered = catalog.filter((item) => {
    if (type && type !== 'ALL' && item.type !== type) return false
    if (genre && genre !== 'all' && !item.genres.some((g) => g.toLowerCase() === genre)) {
      return false
    }
    if (query) {
      const haystack = [
        item.name,
        item.tagline,
        item.synopsis,
        item.director,
        ...item.cast,
        ...item.genres,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    }
    return true
  })

  return NextResponse.json({ data: filtered, total: filtered.length })
}
