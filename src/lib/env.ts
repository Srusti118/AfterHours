import path from 'node:path'
import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  STREAM_SIGNING_SECRET: z.string().min(16),
  MEDIA_STORAGE_DIR: z.string().default('./media'),
  NEXT_PUBLIC_APP_URL: z.string().default('http://localhost:3100'),
})

export interface AppEnv {
  DATABASE_URL: string
  JWT_SECRET: string
  STREAM_SIGNING_SECRET: string
  MEDIA_STORAGE_DIR: string
  NEXT_PUBLIC_APP_URL: string
}

let cachedEnv: AppEnv | null = null

export const getEnv = (): AppEnv => {
  if (cachedEnv) return cachedEnv
  const parsed = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    STREAM_SIGNING_SECRET: process.env.STREAM_SIGNING_SECRET,
    MEDIA_STORAGE_DIR: process.env.MEDIA_STORAGE_DIR ?? './media',
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3100',
  })
  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`)
  }
  cachedEnv = parsed.data
  return cachedEnv
}

export const getMediaRoot = (): string => {
  const env = getEnv()
  return path.resolve(process.cwd(), env.MEDIA_STORAGE_DIR)
}
