import { describe, expect, it } from 'vitest'
import { findSpriteCue, formatTimecode, parseSpriteVtt } from '@/lib/vttSprites'
import {
  allowedMaturitiesFor,
  formatMaturityBadge,
  isMaturityAllowed,
  isTierEntitled,
} from '@/lib/maturity'

describe('VTT Sprite Parser & Lookup', () => {
  const sampleVtt = [
    'WEBVTT',
    '',
    '00:00:00.000 --> 00:00:02.000',
    'sprites.jpg#xywh=0,0,160,90',
    '',
    '00:00:02.000 --> 00:00:04.000',
    'sprites.jpg#xywh=160,0,160,90',
    '',
    '00:00:04.000 --> 00:00:06.000',
    'sprites.jpg#xywh=320,0,160,90',
    '',
  ].join('\n')

  it('parses WebVTT xywh cues with query tokens preserved', () => {
    const cues = parseSpriteVtt(sampleVtt, '/api/stream/sintel-afterhours/?token=abc123')
    expect(cues).toHaveLength(3)
    expect(cues[1]).toEqual({
      startSeconds: 2,
      endSeconds: 4,
      imagePath: '/api/stream/sintel-afterhours/sprites.jpg?token=abc123',
      x: 160,
      y: 0,
      w: 160,
      h: 90,
    })
  })

  it('finds exact sprite cue for arbitrary hover timestamps', () => {
    const cues = parseSpriteVtt(sampleVtt, '/api/stream/sintel-afterhours/')
    expect(findSpriteCue(cues, 0.5)?.x).toBe(0)
    expect(findSpriteCue(cues, 3.2)?.x).toBe(160)
    expect(findSpriteCue(cues, 5.9)?.x).toBe(320)
    expect(findSpriteCue(cues, 99)?.x).toBe(320)
  })

  it('formats timecodes cleanly', () => {
    expect(formatTimecode(0)).toBe('0:00')
    expect(formatTimecode(52)).toBe('0:52')
    expect(formatTimecode(3665)).toBe('1:01:05')
  })
})

describe('Maturity & Subscription Entitlements', () => {
  it('enforces profile maturity ceilings (Kids PG vs Adult R)', () => {
    expect(isMaturityAllowed('G', 'PG')).toBe(true)
    expect(isMaturityAllowed('PG', 'PG')).toBe(true)
    expect(isMaturityAllowed('PG13', 'PG')).toBe(false)
    expect(isMaturityAllowed('R', 'PG')).toBe(false)
    expect(allowedMaturitiesFor('PG')).toEqual(['G', 'PG'])
    expect(formatMaturityBadge('PG13')).toBe('PG-13')
  })

  it('enforces subscription tier hierarchy', () => {
    expect(isTierEntitled('FREE', 'FREE')).toBe(true)
    expect(isTierEntitled('FREE', 'PLUS')).toBe(false)
    expect(isTierEntitled('PLUS', 'PLUS')).toBe(true)
    expect(isTierEntitled('PLUS', 'CINEMA')).toBe(false)
    expect(isTierEntitled('CINEMA', 'PLUS')).toBe(true)
  })
})
