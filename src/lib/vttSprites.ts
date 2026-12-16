import type { SpriteCue } from '@/types/ott'

const parseVttTimestamp = (raw: string): number | null => {
  const cleaned = raw.trim()
  const parts = cleaned.split(':')
  if (parts.length < 2 || parts.length > 3) return null

  const nums = parts.map((p) => Number(p))
  if (nums.some((n) => Number.isNaN(n))) return null

  if (parts.length === 2) {
    return nums[0] * 60 + nums[1]
  }
  return nums[0] * 3600 + nums[1] * 60 + nums[2]
}

export const parseSpriteVtt = (vttText: string, baseUrl: string): SpriteCue[] => {
  const lines = vttText.replace(/\r\n/g, '\n').split('\n')
  const cues: SpriteCue[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i].trim()
    if (!line || line === 'WEBVTT') {
      i += 1
      continue
    }

    if (line.includes('-->')) {
      const [rawStart, rawEnd] = line.split('-->')
      const startSeconds = parseVttTimestamp(rawStart)
      const endSeconds = parseVttTimestamp(rawEnd)
      const targetLine = (lines[i + 1] ?? '').trim()

      if (startSeconds !== null && endSeconds !== null && targetLine) {
        const [filePart, hashPart] = targetLine.split('#xywh=')
        const coords = (hashPart ?? '').split(',').map((n) => Number(n))
        if (filePart && coords.length === 4 && coords.every((n) => !Number.isNaN(n))) {
          const separator = baseUrl.endsWith('/') ? '' : '/'
          const [rawFile, query] = baseUrl.split('?')
          const baseDir = rawFile.endsWith('/') ? rawFile : `${rawFile}${separator}`
          const imagePath = query ? `${baseDir}${filePart}?${query}` : `${baseDir}${filePart}`

          cues.push({
            startSeconds,
            endSeconds,
            imagePath,
            x: coords[0],
            y: coords[1],
            w: coords[2],
            h: coords[3],
          })
        }
      }
      i += 2
      continue
    }

    i += 1
  }

  return cues
}

export const findSpriteCue = (cues: SpriteCue[], seconds: number): SpriteCue | null => {
  if (cues.length === 0) return null
  const clamped = Math.max(0, seconds)

  let low = 0
  let high = cues.length - 1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const cue = cues[mid]
    if (clamped >= cue.startSeconds && clamped < cue.endSeconds) {
      return cue
    }
    if (clamped < cue.startSeconds) {
      high = mid - 1
    } else {
      low = mid + 1
    }
  }

  return cues[cues.length - 1]
}

export const formatTimecode = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const paddedSecs = String(secs).padStart(2, '0')
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${paddedSecs}`
  }
  return `${mins}:${paddedSecs}`
}
