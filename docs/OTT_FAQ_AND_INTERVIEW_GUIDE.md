# AfterHours — OTT Engineering Q&A & Production Deep-Dive

This guide answers the key architectural, media-pipeline, and product questions you may encounter while presenting, scaling, or maintaining **AfterHours**.

---

## 1. How do OTT owners manage multi-language audio clips?

**Short answer:** They **never** store separate full video files per language. Video and audio are **demuxed** (kept as separate streams) and joined dynamically at playback time by the player.

### How it works in production (and in AfterHours)
1. **Single Video Ladder**: The video stream is encoded without audio into multiple resolution/bitrate rungs (`1080p`, `720p`, `480p`), split into equal-length chunks (e.g. `4s` MPEG-TS `.ts` or CMAF `.m4s` segments) aligned on identical **IDR keyframe** boundaries.
2. **Independent Audio Renditions**: Each dub (`en`, `es`, `fr`, `hi`, etc.) is encoded as its own **audio-only** stream (typically AAC-LC stereo at 128 kbps, or Dolby Digital Plus E-AC-3 for 5.1 surround), segmented with matching **PTS/DTS timestamps**.
3. **Loudness Normalization**: OTT ingestion pipelines normalize every dub to **-24 LKFS / -14 LUFS** (EBU R128 / ITU-R BS.1770) so switching languages never causes sudden volume jumps.
4. **Master Manifest Binding**:
   In HLS (`media/sintel-afterhours/master.m3u8`), `#EXT-X-MEDIA:TYPE=AUDIO` declares each language track under `GROUP-ID="aac"`:
   ```m3u8
   #EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="English (Original + Narration)",LANGUAGE="en",DEFAULT=YES,AUTOSELECT=YES,URI="audio/en/prog.m3u8"
   #EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",NAME="Español (Spanish Dub)",LANGUAGE="es",DEFAULT=NO,AUTOSELECT=YES,URI="audio/es/prog.m3u8"
   ```
5. **Instant Mid-Stream Switching**: When the user picks `Español` in `VideoPlayer`, `hls.js` updates `hls.audioTrack`, cancels only the pending audio buffer queue, and fetches `audio/es/seg_XXX.ts` from the current playhead timestamp via **Media Source Extensions (MSE)**. Video playback never restarts.

---

## 2. How do timestamp hover preview images work when scrubbing the timeline?

**Short answer:** Instead of downloading video or making 50+ image requests while scrubbing, the platform pre-generates a single **sprite sheet** plus a **WebVTT index** (`thumbnails.vtt`).

### How it works in AfterHours
1. **Offline Ingestion (`scripts/package-media.mjs`)**:
   FFmpeg extracts 1 real frame per second at `160×90` and tiles all frames into one grid image (`sprites.jpg`):
   ```bash
   ffmpeg -i sintel_hd.mp4 -vf "fps=1,scale=160:90,tile=8x7" -frames:v 1 sprites.jpg
   ```
2. **Coordinate Mapping (`thumbnails.vtt`)**:
   Every 1-second time interval maps to exact pixel coordinates on `sprites.jpg` using W3C Media Fragments (`#xywh=x,y,width,height`):
   ```vtt
   WEBVTT

   00:00:00.000 --> 00:00:01.000
   sprites.jpg#xywh=0,0,160,90

   00:00:01.000 --> 00:00:02.000
   sprites.jpg#xywh=160,0,160,90
   ```
3. **O(log n) Seekbar Lookup (`src/lib/vttSprites.ts`)**:
   When hovering over the seekbar, `VideoPlayer` calculates the cursor's timestamp, binary-searches the parsed cues via `findSpriteCue`, and crops the single cached `sprites.jpg` using CSS `background-position: -${x}px -${y}px`.
4. **Why Netflix / YouTube do this**: One HTTP download (`~75 KB` for the whole trailer) gives instant `0 ms` preview frames at every timestamp without touching the video decoder. For 2-hour movies, platforms generate 1 frame every 5–10 seconds split across a few sprite sheets (e.g. `sprite_01.jpg`, `sprite_02.jpg`), or use HLS **I-Frame-only playlists** (`#EXT-X-I-FRAMES-ONLY`) for trick-play fast-forwarding on Smart TVs.

---

## 3. Why doesn't the video stutter when switching quality (`1080p` → `720p` → `480p`)?

Because of **GOP / Keyframe Alignment**:
- During transcoding (`scripts/package-media.mjs`), FFmpeg forces keyframes at exact intervals (`-g 48 -keyint_min 48 -sc_threshold 0` for 24 fps = 1 keyframe every 2s, 2 keyframes per 4s segment) across all resolution rungs.
- Every segment `seg_N.ts` in `1080p`, `720p`, and `480p` begins with an independent **IDR frame** at the exact same timestamp.
- When `hls.js` detects bandwidth drop (or the user picks a manual quality), it swaps cleanly at the next segment boundary with zero visual corruption.

---

## 4. How are closed captions synced and styled cleanly across browsers?

- Browser-native `<video>` subtitle rendering looks inconsistent across Chrome, Safari, and Firefox.
- In `VideoPlayer.tsx`, `<track kind="subtitles" ...>` elements load standard **WebVTT (`.vtt`)** files so the browser handles timestamp parsing natively, while setting `track.mode = 'hidden'`.
- Listening to `cuechange` events reads `track.activeCues[0].text` and renders a custom glassmorphic caption overlay whose font size (`SM` / `MD` / `LG`) and position (automatically lifting above the control bar when controls are visible) stay identical everywhere.

---

## 5. Why do we use Scoped Stream Tokens instead of raw file URLs?

1. **Least Privilege**: If a URL in `<video>` or `.m3u8` is copied or inspected in DevTools, a `scope=stream` JWT (`src/lib/streamToken.ts`) is strictly bound to one `slug` and expires after 60 minutes—it cannot call `/api/profiles`, `/api/subscription`, or stream other paid titles.
2. **Tier Entitlement Gate**: `GET /api/stream/token?videoId=...` checks the user's `subscriptionTier` (`FREE` / `PLUS` / `CINEMA`) on the server and returns `403 Forbidden` if unauthorized.
3. **Manifest Rewriting**: `/api/stream/[slug]/[...assetPath]` rewrites every relative playlist and segment reference inside `.m3u8` files to append `?token=...`, while strictly validating paths against `MEDIA_STORAGE_DIR` to prevent directory traversal (`../`).
4. **HTTP `206 Partial Content` Range Serving**: Seeking or buffering reads exact byte slices (`Range: bytes=start-end`) instead of transferring whole files.

---

## 6. How would AfterHours scale from local demo to 100,000+ concurrent viewers?

| Layer | Local / Portfolio Setup (Current) | Production Scale-Out Path |
|---|---|---|
| **Media Storage & Origin** | Local `media/` folder served by Next.js Route Handler | Object Storage (AWS S3 / Cloudflare R2) + Origin Shield |
| **Edge Delivery** | Token-validated Next.js streaming endpoint | CDN (CloudFront / Cloudflare) validating signed cookies / edge JWTs at POPs |
| **Transcoding** | Offline Node + FFmpeg script | Event-driven worker queue (AWS MediaConvert / FFmpeg on spot GPUs) |
| **DRM Protection** | Scoped HS256 Stream Tokens | CENC (Common Encryption) with Widevine, FairPlay, and PlayReady license servers |
| **Database & Caching** | PostgreSQL 16 + Prisma | Primary-Replica PostgreSQL + Redis for hot catalog rails & session state |
| **QoE Telemetry** | `navigator.sendBeacon` → PostgreSQL | ClickHouse / Kafka pipeline tracking TTFF, rebuffer ratio, and ABR churn |

---

## 7. Quick Feature & Concept Checklist in AfterHours

- **Adaptive Bitrate (ABR) HLS**: `master.m3u8` with `1080p`, `720p`, `480p`
- **Multi-Language Audio Dubs**: `en`, `es`, `fr`, `hi` switchable mid-stream
- **WebVTT Closed Captions**: `en`, `es`, `fr`, `hi` + custom overlay & size selector
- **Frame-Accurate Timeline Previews**: FFmpeg 1fps `sprites.jpg` + `thumbnails.vtt` binary search
- **Playback Speed & Shortcuts**: `0.5x`–`2.0x` + `Space/K`, `J/L`, `M`, `C`, `F`, `I`
- **Multi-Profile & Kids Mode**: Up to 5 profiles + server-side `G`/`PG` maturity ceiling
- **Subscription Gating**: `FREE`, `PLUS`, `CINEMA` with `403` enforcement
- **Continue Watching & Up Next**: `WatchProgress` heartbeats + automatic episode queue
- **QoE Studio Analytics**: `/studio` tracking TTFF, watch duration, bitrate, and language usage
