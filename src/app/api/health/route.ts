import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export const GET = async (): Promise<NextResponse> => {
  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ status: 'ok', service: 'afterhours', database: 'connected' })
  } catch {
    return NextResponse.json(
      { status: 'degraded', service: 'afterhours', database: 'disconnected' },
      { status: 503 },
    )
  }
}
