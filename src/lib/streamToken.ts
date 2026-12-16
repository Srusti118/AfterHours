import { SignJWT, jwtVerify } from 'jose'
import { getEnv } from '@/lib/env'
import type { StreamTokenPayload } from '@/types/ott'

const STREAM_TOKEN_TTL_SECONDS = 60 * 60

const getStreamKey = (): Uint8Array => {
  const env = getEnv()
  return new TextEncoder().encode(env.STREAM_SIGNING_SECRET)
}

export const signStreamToken = async (
  payload: Omit<StreamTokenPayload, 'scope'>,
): Promise<string> => {
  return new SignJWT({
    videoId: payload.videoId,
    slug: payload.slug,
    profileId: payload.profileId,
    scope: 'stream',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${STREAM_TOKEN_TTL_SECONDS}s`)
    .sign(getStreamKey())
}

export const verifyStreamToken = async (token: string): Promise<StreamTokenPayload | null> => {
  try {
    const { payload } = await jwtVerify(token, getStreamKey())
    if (
      payload.scope !== 'stream' ||
      typeof payload.videoId !== 'string' ||
      typeof payload.slug !== 'string' ||
      typeof payload.profileId !== 'string'
    ) {
      return null
    }
    return {
      videoId: payload.videoId,
      slug: payload.slug,
      profileId: payload.profileId,
      scope: 'stream',
    }
  } catch {
    return null
  }
}
