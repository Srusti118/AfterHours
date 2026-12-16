import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import ffmpegPath from 'ffmpeg-static'

if (!ffmpegPath) {
  throw new Error('ffmpeg-static binary not found')
}

const runFfmpeg = (args) => {
  execFileSync(ffmpegPath, ['-y', ...args], { stdio: 'inherit' })
}

const ensureDir = (dir) => {
  fs.mkdirSync(dir, { recursive: true })
}

const formatVttTime = (totalSeconds) => {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = Math.floor(totalSeconds % 60)
  const ms = Math.round((totalSeconds - Math.floor(totalSeconds)) * 1000)
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
}

const buildSpriteTrack = (inputMp4, outDir, durationSec, cols = 8, thumbW = 160, thumbH = 90) => {
  ensureDir(outDir)
  const totalFrames = Math.ceil(durationSec)
  const rows = Math.ceil(totalFrames / cols)

  runFfmpeg([
    '-i',
    inputMp4,
    '-vf',
    `fps=1,scale=${thumbW}:${thumbH},tile=${cols}x${rows}`,
    '-frames:v',
    '1',
    '-q:v',
    '4',
    path.join(outDir, 'sprites.jpg'),
  ])

  const lines = ['WEBVTT', '']
  for (let i = 0; i < totalFrames; i += 1) {
    const start = i
    const end = Math.min(durationSec, i + 1)
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = col * thumbW
    const y = row * thumbH
    lines.push(`${formatVttTime(start)} --> ${formatVttTime(end)}`)
    lines.push(`sprites.jpg#xywh=${x},${y},${thumbW},${thumbH}`)
    lines.push('')
  }
  fs.writeFileSync(path.join(outDir, 'thumbnails.vtt'), lines.join('\n'), 'utf8')
}

const buildSintelFlagship = () => {
  const inputMp4 = path.resolve('scripts/raw/sintel_hd.mp4')
  const outRoot = path.resolve('media/sintel-afterhours')
  const durationSec = 52.2

  // 1. Sprite sheet & VTT
  buildSpriteTrack(inputMp4, outRoot, durationSec, 8, 160, 90)

  // 2. Multi-language HLS audio tracks (en, es, fr, hi)
  const cueDelaysMs = [1000, 9500, 19000, 29000, 39000, 47000]
  const languages = [
    { code: 'en', name: 'English (Original + Narration)', isDefault: 'YES' },
    { code: 'es', name: 'Español (Spanish Dub)', isDefault: 'NO' },
    { code: 'fr', name: 'Français (French Dub)', isDefault: 'NO' },
    { code: 'hi', name: 'हिन्दी (Hindi Dub)', isDefault: 'NO' },
  ]

  for (const lang of languages) {
    const audioDir = path.join(outRoot, 'audio', lang.code)
    ensureDir(audioDir)

    const inputs = ['-i', inputMp4]
    const filterParts = ['[0:a]volume=0.25[bg]']
    const mixLabels = ['[bg]']

    cueDelaysMs.forEach((delay, idx) => {
      const mp3Path = path.resolve(`scripts/raw/tts/${lang.code}_${idx + 1}.mp3`)
      inputs.push('-i', mp3Path)
      const inputIdx = idx + 1
      filterParts.push(`[${inputIdx}:a]aresample=48000,adelay=${delay}|${delay},volume=1.35[v${inputIdx}]`)
      mixLabels.push(`[v${inputIdx}]`)
    })

    filterParts.push(
      `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0[aout]`,
    )

    runFfmpeg([
      ...inputs,
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[aout]',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ac',
      '2',
      '-ar',
      '48000',
      '-hls_time',
      '4',
      '-hls_playlist_type',
      'vod',
      '-hls_segment_filename',
      path.join(audioDir, 'seg_%03d.ts'),
      path.join(audioDir, 'prog.m3u8'),
    ])
  }

  // 3. Multi-bitrate video ladder (1080p, 720p, 480p)
  const rungs = [
    { name: '1080p', width: 1920, height: 1080, bitrate: '2600k', maxrate: '2900k', bufsize: '5200k', bw: 2800000 },
    { name: '720p', width: 1280, height: 720, bitrate: '1300k', maxrate: '1500k', bufsize: '2600k', bw: 1450000 },
    { name: '480p', width: 854, height: 480, bitrate: '650k', maxrate: '750k', bufsize: '1300k', bw: 780000 },
  ]

  for (const r of rungs) {
    const vidDir = path.join(outRoot, 'video', r.name)
    ensureDir(vidDir)
    runFfmpeg([
      '-i',
      inputMp4,
      '-an',
      '-vf',
      `scale=${r.width}:${r.height}`,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-profile:v',
      'main',
      '-g',
      '48',
      '-keyint_min',
      '48',
      '-sc_threshold',
      '0',
      '-b:v',
      r.bitrate,
      '-maxrate',
      r.maxrate,
      '-bufsize',
      r.bufsize,
      '-hls_time',
      '4',
      '-hls_playlist_type',
      'vod',
      '-hls_segment_filename',
      path.join(vidDir, 'seg_%03d.ts'),
      path.join(vidDir, 'prog.m3u8'),
    ])
  }

  // 4. Write Master HLS Playlist
  const masterLines = ['#EXTM3U', '#EXT-X-VERSION:3', '']
  for (const lang of languages) {
    masterLines.push(
      `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="${lang.name}",LANGUAGE="${lang.code}",DEFAULT=${lang.isDefault},AUTOSELECT=YES,URI="audio/${lang.code}/prog.m3u8"`,
    )
  }
  masterLines.push('')
  for (const r of rungs) {
    masterLines.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${r.bw},RESOLUTION=${r.width}x${r.height},CODECS="avc1.4d401f,mp4a.40.2",AUDIO="aac"`,
    )
    masterLines.push(`video/${r.name}/prog.m3u8`)
  }
  fs.writeFileSync(path.join(outRoot, 'master.m3u8'), masterLines.join('\n'), 'utf8')
}

const buildBunnyStream = () => {
  const inputMp4 = path.resolve('scripts/raw/bunny_trailer.mp4')
  const outRoot = path.resolve('media/bunny-cosmos')
  const durationSec = 33.0

  buildSpriteTrack(inputMp4, outRoot, durationSec, 7, 160, 90)
  ensureDir(path.join(outRoot, 'subtitles'))
  fs.writeFileSync(
    path.join(outRoot, 'subtitles', 'en.vtt'),
    [
      'WEBVTT',
      '',
      '1',
      '00:00:01.000 --> 00:00:09.000',
      'Morning light breaks across the valley as our story begins.',
      '',
      '2',
      '00:00:10.000 --> 00:00:20.000',
      'Every frame is streamed adaptively via AfterHours HLS.',
      '',
      '3',
      '00:00:21.000 --> 00:00:32.000',
      'Switch resolutions or scrub the timeline to preview live sprites.',
      '',
    ].join('\n'),
    'utf8',
  )

  const audioDir = path.join(outRoot, 'audio', 'en')
  ensureDir(audioDir)
  runFfmpeg([
    '-i',
    inputMp4,
    '-vn',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-ac',
    '2',
    '-ar',
    '48000',
    '-hls_time',
    '4',
    '-hls_playlist_type',
    'vod',
    '-hls_segment_filename',
    path.join(audioDir, 'seg_%03d.ts'),
    path.join(audioDir, 'prog.m3u8'),
  ])

  const rungs = [
    { name: '720p', width: 1280, height: 720, bitrate: '1200k', bw: 1350000 },
    { name: '480p', width: 854, height: 480, bitrate: '600k', bw: 720000 },
  ]

  for (const r of rungs) {
    const vidDir = path.join(outRoot, 'video', r.name)
    ensureDir(vidDir)
    runFfmpeg([
      '-i',
      inputMp4,
      '-an',
      '-vf',
      `scale=${r.width}:${r.height}`,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-g',
      '50',
      '-keyint_min',
      '50',
      '-sc_threshold',
      '0',
      '-b:v',
      r.bitrate,
      '-hls_time',
      '4',
      '-hls_playlist_type',
      'vod',
      '-hls_segment_filename',
      path.join(vidDir, 'seg_%03d.ts'),
      path.join(vidDir, 'prog.m3u8'),
    ])
  }

  const master = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '',
    '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="English (Original)",LANGUAGE="en",DEFAULT=YES,AUTOSELECT=YES,URI="audio/en/prog.m3u8"',
    '',
    '#EXT-X-STREAM-INF:BANDWIDTH=1350000,RESOLUTION=1280x720,CODECS="avc1.4d401f,mp4a.40.2",AUDIO="aac"',
    'video/720p/prog.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=720000,RESOLUTION=854x480,CODECS="avc1.4d401f,mp4a.40.2",AUDIO="aac"',
    'video/480p/prog.m3u8',
    '',
  ].join('\n')
  fs.writeFileSync(path.join(outRoot, 'master.m3u8'), master, 'utf8')
}

const extractPosters = () => {
  const postersDir = path.resolve('public/posters')
  ensureDir(postersDir)
  const sintel = path.resolve('scripts/raw/sintel_hd.mp4')
  const bunny = path.resolve('scripts/raw/bunny_trailer.mp4')

  const captures = [
    { src: sintel, ts: '00:00:05', out: 'meridian-hero.jpg' },
    { src: sintel, ts: '00:00:14', out: 'meridian-poster.jpg' },
    { src: sintel, ts: '00:00:22', out: 'citadel-echo.jpg' },
    { src: sintel, ts: '00:00:31', out: 'amber-horizon.jpg' },
    { src: sintel, ts: '00:00:41', out: 'obsidian-protocol.jpg' },
    { src: sintel, ts: '00:00:48', out: 'neon-solstice.jpg' },
    { src: bunny, ts: '00:00:06', out: 'meadow-drift.jpg' },
    { src: bunny, ts: '00:00:16', out: 'velvet-orbit.jpg' },
    { src: bunny, ts: '00:00:25', out: 'starlight-vale.jpg' },
  ]

  for (const item of captures) {
    runFfmpeg([
      '-ss',
      item.ts,
      '-i',
      item.src,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      path.join(postersDir, item.out),
    ])
  }
}

buildSintelFlagship()
buildBunnyStream()
extractPosters()
process.stdout.write('Media packaging complete.\n')
