import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import type { SessionPayload } from '@/types/ott'

export type AdminAuthResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }

export const requireAdminSession = async (): Promise<AdminAuthResult> => {
  const session = await getServerSession()
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'unauthorized', message: 'Authentication required' },
        { status: 401 },
      ),
    }
  }
  if (session.role !== 'ADMIN') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'forbidden', message: 'Administrator role required' },
        { status: 403 },
      ),
    }
  }
  return { ok: true, session }
}
