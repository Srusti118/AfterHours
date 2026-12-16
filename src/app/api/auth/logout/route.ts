import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/lib/auth'

export const POST = async (): Promise<NextResponse> => {
  await clearSessionCookie()
  return NextResponse.json({ data: { signedOut: true } })
}
