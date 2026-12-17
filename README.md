# AfterHours — Production OTT Streaming Platform

**AfterHours** is a full-stack OTT streaming platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, **Prisma ORM**, and **hls.js**.

## Core Features

- **Adaptive Bitrate HLS Streaming**: Multi-resolution video ladder (`1080p`, `720p`, `480p`) with Auto ABR and manual resolution lock.
- **Multi-Language Audio Switching**: Demuxed HLS AAC audio renditions (`English`, `Español`, `Français`, `हिन्दी`) switchable mid-stream without restarting playback.
- **WebVTT Closed Captions**: Synchronized multi-language `.vtt` subtitles with custom overlay sizing (`SM` / `MD` / `LG`) and keyboard toggle (`C`).
- **Frame-Accurate Timeline Sprite Previews**: Real 1fps FFmpeg sprite sheet + `thumbnails.vtt` binary-search lookup when hovering the seekbar.
- **Playback Speed & Telemetry HUD**: `0.5x`–`2.0x` playback rate, keyboard shortcuts (`Space/K`, `J/L`, `M`, `C`, `F`, `I`), and live **Stats for Nerds** (TTFF, buffer ahead, bitrate, dropped frames, rebuffers).
- **Scoped Stream Token Security**: Short-lived HS256 JWT stream tokens (`/api/stream/token`), playlist token rewriting, path traversal guards, and HTTP `Range` (`206 Partial Content`) streaming.
- **Household Profiles & Kids Mode**: Create and switch profiles with server-enforced maturity filtering (`G`, `PG`, `PG-13`, `R`).
- **Subscription Entitlements**: `FREE`, `PLUS`, and `CINEMA` plans with server-side `403` enforcement.
- **Continue Watching, My List, Reactions & Series Seasons**: Persistent progress heartbeats, timestamp resume, Up Next countdown, and Studio QoE telemetry dashboard (`/studio`).

## Quick Start

1. Copy `.env.example` to `.env` and set strong secrets (`JWT_SECRET`, `STREAM_SIGNING_SECRET`).
2. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```
3. Install dependencies, push schema, and seed catalog:
   ```bash
   npm install
   npx prisma db push
   npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3100](http://localhost:3100).

## Demo Accounts

- **Cinema Tier (All Access + 3 Profiles incl. Kids Mode)**: `demo@afterhours.tv` / `AfterHours!2026`
- **Free Tier (Tests `403` Tier Gating)**: `free@afterhours.tv` / `AfterHours!2026`

## OTT Concepts & Q&A Documentation

- Read [docs/AFTERHOURS_OTT_CONCEPTS.md](docs/AFTERHOURS_OTT_CONCEPTS.md) for the full architecture walkthrough.
- Read [docs/OTT_FAQ_AND_INTERVIEW_GUIDE.md](docs/OTT_FAQ_AND_INTERVIEW_GUIDE.md) for Q&A covering multi-audio management, timestamp sprite previews, ABR keyframe alignment, security, and scaling.
