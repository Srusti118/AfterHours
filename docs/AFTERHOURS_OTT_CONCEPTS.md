# AfterHours — OTT Platform Concepts & Architecture Guide

Welcome to **AfterHours**. This document explains every production OTT (Over-The-Top) streaming concept implemented in this codebase, why real streaming platforms (Netflix, Prime Video, Hotstar, YouTube) work this way, and exactly where each concept lives in the project.

---

## 1. System Architecture Overview

AfterHours is built on a full-stack TypeScript architecture with PostgreSQL persistence and a segmented HLS media pipeline:

```text
Browser (Next.js App Router + React 19 + Tailwind CSS + hls.js)
   │
   ├── Auth & Profiles ──▶ HttpOnly HS256 JWT Cookie (/api/auth/*, /api/profiles/*)
   ├── Discovery & State ▶ Catalog, Watchlist, Reactions, Progress (/api/catalog, /api/watch-progress)
   ├── Stream Auth ──────▶ Scoped Stream Token (/api/stream/token?videoId=...)
   └── Media Streaming ──▶ Token-Validated HLS + Byte Range Server (/api/stream/[slug]/[...assetPath])
                              │
                              ├── master.m3u8 (ABR Video Ladder + Demuxed Audio Renditions)
                              ├── video/{1080p,720p,480p}/prog.m3u8 + seg_XXX.ts
                              ├── audio/{en,es,fr,hi}/prog.m3u8 + seg_XXX.ts
                              ├── subtitles/{en,es,fr,hi}.vtt
                              └── thumbnails.vtt + sprites.jpg
```

---

## 2. Adaptive Bitrate Streaming (ABR) & HLS

### The Concept
A single MP4 file at 1080p will buffer endlessly on slow mobile connections or waste bandwidth on small screens. Production OTT platforms solve this using **Adaptive Bitrate (ABR)** streaming over **HTTP Live Streaming (HLS)**:
- The source video is encoded into multiple quality rungs (**1080p**, **720p**, **480p**).
- Each rung is split into short, independent **4-second MPEG-TS segments** (`seg_000.ts`, `seg_001.ts`, ...) aligned on identical **keyframe (IDR) boundaries** (`-g 48 -keyint_min 48 -sc_threshold 0`).
- Because keyframes align across rungs, `hls.js` (using browser **Media Source Extensions / MSE**) can switch seamlessly from 1080p to 720p or 480p between segments without pausing or losing sync.

### Where It Lives
- Packaging pipeline: `scripts/package-media.mjs`
- Master playlist: `media/sintel-afterhours/master.m3u8`
- Player ABR control: `src/components/VideoPlayer.tsx` (supports **Auto ABR** and manual quality lock)

---

## 3. Demuxed Multi-Language Audio Track Switching

### The Concept
In naive video setups, audio is baked inside the video file (`muxed`). Switching languages would require downloading a separate video file and restarting playback.

In production OTT, **audio and video are demuxed** (separated):
- Video-only playlists (`video/1080p/prog.m3u8`, etc.) contain only H.264 video frames.
- Audio-only playlists (`audio/en/prog.m3u8`, `audio/es/prog.m3u8`, `audio/fr/prog.m3u8`, `audio/hi/prog.m3u8`) contain AAC stereo audio.
- The master playlist links them via `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aac",...`.
- When you switch from **English** to **Español**, **Français**, or **हिन्दी** in the player, `hls.js` swaps `hls.audioTrack` and fetches only the new audio segments for the upcoming buffer—keeping the video playing smoothly at the exact timestamp.

### Where It Lives
- Multi-language TTS narration + FFmpeg audio mixing: `scripts/generate_audio_and_vtt.py` & `scripts/package-media.mjs`
- Player switcher: `src/components/VideoPlayer.tsx` (Languages menu + profile preference persistence via `PATCH /api/profiles`)

---

## 4. Closed Captions & Subtitles (WebVTT)

### The Concept
**WebVTT (`.vtt`)** is the web standard for timed text tracks. Each cue specifies a start/end timestamp and localized text.
- Instead of relying on inconsistent browser-default subtitle styling, `VideoPlayer` attaches `<track kind="subtitles">` elements, sets active tracks to `hidden` mode so the browser still parses timestamps accurately, listens for `cuechange` events, and renders a **custom cinema subtitle overlay** with user-selectable font size (`SM`, `MD`, `LG`) and keyboard toggle (`C`).

### Where It Lives
- Subtitle files: `media/sintel-afterhours/subtitles/{en,es,fr,hi}.vtt`
- Subtitle rendering: `src/components/VideoPlayer.tsx`

---

## 5. Frame-Accurate Timestamp Hover Thumbnails (Sprite Sheets)

### The Concept
When you hover your cursor over the timeline on Netflix or YouTube, you see the exact video frame at that timestamp without downloading the video at that point. Production OTT platforms pre-generate a **thumbnail sprite sheet**:
1. FFmpeg extracts 1 frame per second at `160×90` and tiles all frames into a single lightweight image (`sprites.jpg`).
2. A companion WebVTT file (`thumbnails.vtt`) maps each time range to pixel coordinates using Media Fragments (`sprites.jpg#xywh=160,0,160,90`).
3. When hovering over the seekbar, the client performs a **binary search** (`O(log n)`) on the parsed cues and crops the single sprite image via CSS `background-position`—resulting in **one HTTP request** for instant scrubbing previews across the entire video.

### Where It Lives
- Sprite parser & binary search: `src/lib/vttSprites.ts` (`parseSpriteVtt`, `findSpriteCue`)
- Sprite generation: `scripts/package-media.mjs`
- Timeline preview UI: `src/components/VideoPlayer.tsx`

---

## 6. Playback Speed & Keyboard Shortcuts

### The Concept
Modern OTT players support pitch-preserving playback rate adjustments (`0.5x` through `2.0x`) via `HTMLMediaElement.playbackRate`, paired with familiar cinema keyboard shortcuts:
- `Space` / `K`: Play / Pause
- `J` / `ArrowLeft`: Rewind 10s
- `L` / `ArrowRight`: Forward 10s
- `M`: Mute / Unmute
- `C`: Toggle Captions
- `F`: Fullscreen
- `I`: Toggle **Stats for Nerds** Telemetry HUD

---

## 7. Security: Scoped Stream Tokens & Manifest Rewriting

### The Concept
A standard user session cookie should **not** be the only guard on raw media URLs, and media URLs should never expose arbitrary filesystem paths:
1. Before playing, the client calls `GET /api/stream/token?videoId=...`.
2. The server verifies **subscription tier entitlement** (`FREE`, `PLUS`, `CINEMA`) and issues a short-lived (`60 min`) HS256 JWT carrying `scope: 'stream'` bound strictly to that video folder slug (`src/lib/streamToken.ts`).
3. Every request to `/api/stream/[slug]/[...assetPath]` validates the token, enforces path-traversal containment inside `MEDIA_STORAGE_DIR`, and **dynamically rewrites `.m3u8` playlists** so sub-manifests, audio tracks, and `.ts` segments inherit `?token=...`.
4. Media segment requests also honor **HTTP `Range: bytes=start-end`** (`206 Partial Content`) for efficient seeking and caching.

### Where It Lives
- Token signing/verification: `src/lib/streamToken.ts`
- Token issuance: `src/app/api/stream/token/route.ts`
- Segment server & manifest rewriter: `src/app/api/stream/[slug]/[...assetPath]/route.ts`

---

## 8. Multi-Profile Households, Kids Mode & Maturity Ratings

### The Concept
A single paid account serves multiple household members with independent watch history, My List, language preferences, and content safety:
- Users can create up to 5 profiles (`src/app/api/profiles/route.ts`) and switch instantaneously (`POST /api/profiles/switch`).
- **Kids Mode** caps `maxMaturity` to `PG`, automatically filtering `PG-13` and `R` titles out of catalog queries on the server (`src/lib/catalog.ts`, `src/lib/maturity.ts`).

---

## 9. Subscription Tiers & Entitlement Gating

### The Concept
Every title carries a `requiredTier` (`FREE`, `PLUS`, or `CINEMA`):
- The flagship showcase *Midnight Meridian* is `FREE` so anyone can immediately test every player capability.
- Switching your account plan (e.g., signing in with `free@afterhours.tv` or changing tiers in the Membership modal) triggers real **server-side `403 Forbidden` gating** when attempting to stream `PLUS` or `CINEMA` titles.

---

## 10. Continue Watching, Progress Heartbeats & Up Next

### The Concept
- While playing, `VideoPlayer` sends periodic progress heartbeats (`POST /api/watch-progress`) plus an immediate save on pause, seek, and completion.
- Re-opening a title automatically seeks to the saved `positionSeconds` (`startAtSeconds`).
- Watching ≥92% marks the asset `completed = true`; for multi-episode series (such as *Obsidian Protocol*), an **Up Next** countdown overlay launches the next episode automatically.

---

## 11. Quality of Experience (QoE) Telemetry & Studio Analytics

### The Concept
Streaming teams monitor playback health continuously rather than guessing. `VideoPlayer` measures:
- **TTFF (Time to First Frame)**: Milliseconds from player initialization until the first frame renders.
- **Buffer Ahead**: Seconds of video currently buffered ahead of the playhead.
- **Rebuffer Count & Duration**: Genuine mid-stream stalls (ignoring user seeks).
- **Active Bitrate, Resolution, Dropped Frames, Audio & Subtitle Choices**.

These metrics are displayed live in the player's **Stats HUD (`I`)** and sent via `navigator.sendBeacon('/api/telemetry')` to PostgreSQL, powering the **AfterHours Studio** dashboard at `/studio`.

---

## 12. Key Takeaways From Reference Study (`Vaultflix`)

Studying `steven715/vaultflix` highlighted valuable backend patterns (scoped stream tokens, HTTP Range serving, watch progress tracking, playback telemetry HUD) as well as missing production OTT pieces (multi-bitrate ABR ladders, demuxed multi-language audio switching, WebVTT closed captions, and timeline hover sprite previews). **AfterHours** preserves those security and telemetry foundations while rebuilding the full experience on Next.js App Router, TypeScript, Tailwind CSS, PostgreSQL/Prisma, and a complete multi-audio ABR + sprite-scrubbing pipeline.
