import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { NextRequest, NextResponse } from 'next/server'
import { getMediaRoot } from '@/lib/env'
import { verifyStreamToken } from '@/lib/streamToken'

interface RouteContext {
  params: Promise<{ slug: string; assetPath: string[] }>
}

const MIME_BY_EXT: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.m4s': 'video/iso.segment',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
}

const appendTokenToUri = (uri: string, token: string): string => {
  if (!uri || uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri
  }
  const sep = uri.includes('?') ? '&' : '?'
  return `${uri}${sep}token=${encodeURIComponent(token)}`
}

const rewriteManifestWithToken = (manifestText: string, token: string): string => {
  const lines = manifestText.replace(/\r\n/g, '\n').split('\n')
  return lines
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed) return line
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          return `URI="${appendTokenToUri(uri, token)}"`
        })
      }
      return appendTokenToUri(trimmed, token)
    })
    .join('\n')
}

export const GET = async (request: NextRequest, context: RouteContext): Promise<NextResponse> => {
  const { slug, assetPath } = await context.params
  const { searchParams } = new URL(request.url)
  const token = searchParams.get('token') ?? ''

  const tokenPayload = await verifyStreamToken(token)
  if (!tokenPayload || tokenPayload.slug !== slug) {
    return NextResponse.json(
      { error: 'invalid_stream_token', message: 'Valid scoped stream token required' },
      { status: 401 },
    )
  }

  const baseDir = path.resolve(getMediaRoot(), slug)
  const requestedPath = path.resolve(baseDir, ...assetPath)

  if (requestedPath !== baseDir && !requestedPath.startsWith(`${baseDir}${path.sep}`)) {
    return NextResponse.json({ error: 'forbidden_path', message: 'Invalid media path' }, { status: 403 })
  }

  let stat: fs.Stats
  try {
    stat = await fsp.stat(requestedPath)
    if (!stat.isFile()) {
      return NextResponse.json({ error: 'not_found', message: 'Asset not found' }, { status: 404 })
    }
  } catch {
    return NextResponse.json({ error: 'not_found', message: 'Asset not found' }, { status: 404 })
  }

  const ext = path.extname(requestedPath).toLowerCase()
  const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream'

  if (ext === '.m3u8') {
    const rawManifest = await fsp.readFile(requestedPath, 'utf8')
    const rewritten = rewriteManifestWithToken(rawManifest, token)
    return new NextResponse(rewritten, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      },
    })
  }

  if (ext === '.vtt') {
    const vtt = await fsp.readFile(requestedPath, 'utf8')
    return new NextResponse(vtt, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      },
    })
  }

  const rangeHeader = request.headers.get('range')
  const fileSize = stat.size

  if (rangeHeader) {
    const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader)
    if (match) {
      const start = Number(match[1])
      const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1
      if (start >= fileSize || start > end) {
        return new NextResponse(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${fileSize}` },
        })
      }

      const chunkSize = end - start + 1
      const nodeStream = fs.createReadStream(requestedPath, { start, end })
      const webStream = new ReadableStream<Uint8Array>({
        start(controller) {
          nodeStream.on('data', (chunk: Buffer | string) => {
            const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
            controller.enqueue(new Uint8Array(buf))
          })
          nodeStream.on('end', () => controller.close())
          nodeStream.on('error', (err) => controller.error(err))
        },
        cancel() {
          nodeStream.destroy()
        },
      })

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunkSize),
          'Cache-Control': 'public, max-age=3600',
        },
      })
    }
  }

  const fileBuffer = await fsp.readFile(requestedPath)
  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(fileSize),
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
