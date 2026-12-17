<div align="center">

<a href="docs/media/afterhours-launch.mp4">
  <img src="docs/media/afterhours-launch-poster.jpg" alt="AfterHours launch trailer: click to watch" width="100%" />
</a>

# AfterHours

**A full-stack, open-source OTT streaming platform. Stream after dark.**

Adaptive HLS · audio you can switch mid-scene · captions in 4 languages · real frame previews · profiles, Kids Mode and plans

[▶ Watch the 36-second trailer](docs/media/afterhours-launch.mp4) · [Quick start](#-quick-start) · [Features](#-features) · [Architecture](#-architecture) · [Docs](#-documentation)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2d3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white)
![hls.js](https://img.shields.io/badge/hls.js-1.7-ff6a1a)

</div>

<p align="center">
  <img src="docs/media/afterhours-preview.gif" alt="AfterHours in motion: home, language switching and mobile" width="88%" />
</p>

---

## ✨ Highlights

- 🎬 **Adaptive streaming:** a 1080p / 720p / 480p HLS ladder with Auto ABR or a manual quality lock.
- 🌍 **Switch language mid-scene:** demuxed English, Español, Français and हिन्दी audio. Playback never restarts.
- 💬 **Captions in 4 languages:** synced WebVTT subtitles in three sizes, toggled with <kbd>C</kbd>.
- 🖼️ **Real frame previews:** hover the timeline to see the exact frame (FFmpeg sprite sheet + `thumbnails.vtt`).
- 👨‍👩‍👧 **Profiles and Kids Mode:** household profiles, with maturity filtering enforced on the server.
- 💳 **Plans that actually gate content:** `FREE`, `PLUS` and `CINEMA` tiers, returning `403` on locked streams.
- 🔐 **Signed streams:** short-lived, scoped JWT stream tokens, playlist rewriting and HTTP `Range` support.
- 📊 **Studio analytics:** time to first frame, rebuffers, bitrate and language mix from real sessions.

---

## 📸 Screenshots

<p align="center">
  <img src="docs/media/screens/landing.jpg" alt="AfterHours marketing landing page" width="100%" />
  <br /><sub>The public landing page at <code>/</code></sub>
</p>

| Home | Trending and Top 10 |
|:---:|:---:|
| <img src="docs/media/screens/home.jpg" alt="Home page with featured hero" /> | <img src="docs/media/screens/rails.jpg" alt="Trending row with hover actions" /> |
| **Title details** | **Player with frame preview** |
| <img src="docs/media/screens/detail.jpg" alt="Title detail with episodes" /> | <img src="docs/media/screens/player.jpg" alt="Video player with captions and timeline preview" /> |

<p align="center">
  <img src="docs/media/screens/mobile-home.jpg" alt="Mobile home" width="260" />
  &nbsp;&nbsp;
  <img src="docs/media/screens/mobile-rails.jpg" alt="Mobile rows" width="260" />
</p>

---

## 🎯 Features

### Watching
- Custom player built on **hls.js**: ABR, quality lock, playback speed from `0.5x` to `2x`, picture-in-picture and fullscreen.
- **Audio switching** across demuxed renditions without reloading the stream.
- **WebVTT captions** with an overlay renderer and sizes `SM` / `MD` / `LG`.
- **Sprite-sheet timeline previews** looked up from `thumbnails.vtt` by binary search.
- **Stats for Nerds** overlay (<kbd>I</kbd>): resolution, bitrate, buffer ahead, TTFF, rebuffers and dropped frames.
- **Continue Watching** with progress heartbeats, resume from your last position, and an **Up Next** countdown for series.

### Landing page
- A marketing front door at `/` for signed-out visitors, with:
  - a hero with email sign-up and a "now streaming" poster strip
  - catalog stats pulled from the database
  - feature sections with real product screenshots, and devices
  - plans, an FAQ and a full footer
- Signed-in members skip it and go straight to their storefront. The catalog is always open at `/browse`.

### Browsing
- Rotating hero carousel, **Trending**, **Top 10**, **Originals**, **Watch in Your Language** and **Family** rows.
- **Series, Films, New & Popular, My List** tabs, genre filters and instant search (<kbd>/</kbd> or <kbd>⌘</kbd><kbd>K</kbd>).
- Title details with seasons and episodes, likes / dislikes and My List.
- A "new arrivals" notification panel and responsive layouts with a mobile tab bar.

### Accounts and business logic
- Email and password auth with **HttpOnly HS256 JWT** cookies.
- Household **profiles** with avatar colors, a maturity limit and **Kids Mode** (`G` / `PG` only).
- **Subscription tiers** checked on the server before any stream token is issued.
- **Admin console** (`/admin`) to manage titles, users, tiers and HLS stream assets.
- **Studio** (`/studio`): Quality-of-Experience analytics from playback telemetry.

### Keyboard shortcuts

| Key | Action | Key | Action |
|---|---|---|---|
| <kbd>Space</kbd> / <kbd>K</kbd> | Play / pause | <kbd>C</kbd> | Toggle captions |
| <kbd>J</kbd> / <kbd>←</kbd> | Back 10 s | <kbd>F</kbd> | Fullscreen |
| <kbd>L</kbd> / <kbd>→</kbd> | Forward 10 s | <kbd>I</kbd> | Stats for Nerds |
| <kbd>M</kbd> | Mute | <kbd>/</kbd> | Search the catalog |

---

## 🏗 Architecture

```mermaid
flowchart LR
  subgraph Client["Browser · Next.js App Router + React 19"]
    UI["Storefront · Player · Studio · Admin"]
    HLS["hls.js engine"]
  end
  subgraph Server["Next.js route handlers"]
    AUTH["/api/auth · /api/profiles"]
    CAT["/api/catalog · /api/titles · /api/watchlist · /api/reactions"]
    TOK["/api/stream/token"]
    STR["/api/stream/[slug]/[...assetPath]"]
    TEL["/api/watch-progress · /api/telemetry · /api/analytics"]
  end
  DB[("PostgreSQL · Prisma")]
  MEDIA[["media/ · HLS ladder, audio, VTT, sprites"]]

  UI --> AUTH & CAT & TEL
  HLS -->|"1. request signed token"| TOK
  HLS -->|"2. manifests + segments (Range)"| STR
  AUTH & CAT & TOK & TEL --> DB
  STR --> MEDIA
```

**Media layout** (per title in `media/`):

```text
master.m3u8                        ← ABR ladder + demuxed audio renditions
video/{1080p,720p,480p}/prog.m3u8  + seg_XXX.ts
audio/{en,es,fr,hi}/prog.m3u8      + seg_XXX.ts
subtitles/{en,es,fr,hi}.vtt
thumbnails.vtt + sprites.jpg       ← timeline hover previews
```

**Data model** (Prisma): `User`, `Profile`, `Title`, `Season`, `VideoAsset`, `WatchProgress`, `WatchlistItem`, `TitleReaction` and `PlaybackTelemetry`.

---

## 🚀 Quick start

**Requirements:** Node.js 20.9+, npm, and Docker (for PostgreSQL).

```bash
# 1. Configure the environment
cp .env.example .env        # then set strong JWT_SECRET and STREAM_SIGNING_SECRET

# 2. Start PostgreSQL (port 5433)
docker compose up -d

# 3. Install, create the schema and seed the catalog
npm install
npx prisma db push
npm run db:seed

# 4. Run it
npm run dev
```

Open **http://localhost:3100** for the landing page, or **http://localhost:3100/browse** to jump straight into the catalog.

### Demo accounts

| Account | Email | Password | What to try |
|---|---|---|---|
| 🎟️ Cinema (all access) | `demo@afterhours.tv` | `AfterHours!2026` | 3 profiles incl. Kids, Continue Watching, admin console |
| 🆓 Free tier | `free@afterhours.tv` | `AfterHours!2026` | Plan gating: locked titles return `403` |

> The sign-in dialog also has one-click buttons for both accounts.

### Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Docker defaults to port `5433`) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credentials for the Docker database |
| `JWT_SECRET` | Signs session cookies (use 32+ random characters) |
| `STREAM_SIGNING_SECRET` | Signs short-lived stream tokens (use 32+ random characters) |
| `MEDIA_STORAGE_DIR` | Where HLS assets live (default `./media`) |
| `NEXT_PUBLIC_APP_URL` | Public base URL (default `http://localhost:3100`) |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3100 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npm run db:seed` | Reset and seed the catalog, users, profiles and demo progress |
| `npm run media:package` | Package raw source videos into the HLS ladder (needs `scripts/raw/`) |

---

## 🗂 Project structure

```text
src/
├── app/
│   ├── page.tsx              # Landing page for visitors, storefront for members
│   ├── browse/               # Storefront (home, tabs, search)
│   ├── watch/[slug]/         # Watch page + player
│   ├── studio/               # QoE analytics dashboard
│   ├── admin/                # Protected admin console
│   └── api/                  # Auth, catalog, stream tokens, HLS server, telemetry, admin
├── components/
│   ├── AfterHoursHome.tsx    # Home layout and rows
│   ├── HeroSpotlight.tsx     # Featured carousel
│   ├── MediaRail.tsx         # Poster / landscape / Top 10 cards
│   ├── VideoPlayer.tsx       # hls.js player, captions, previews, HUD
│   ├── Modals.tsx            # Details, sign-in, profiles, plans
│   ├── landing/              # Marketing landing page
│   └── ui/effects.tsx        # Motion primitives (blur text, spotlight, reveal, count-up)
├── lib/                      # Auth, catalog queries, stream tokens, VTT sprite parsing
└── types/ott.ts
prisma/                       # Schema + seed
media/                        # Packaged HLS assets
public/art/                   # Original posters and backdrops
scripts/art/                  # Key-art generator (SVG → JPEG)
docs/                         # Concept guides and README media
```

---

## 🎨 Design

- **Theme:** charcoal `#0e0e10` with an orange `#ff6a1a` accent, **Bebas Neue** for display type and **Inter** for UI text.
- **Artwork:** every poster and backdrop in `public/art/` is original and drawn by code. See [`scripts/art/`](scripts/art/README.md) to regenerate it or add titles.
- **Motion:** hero cross-fades and Ken Burns zoom, blur-in titles, card lift with glow, and reveal-on-scroll. All of it respects `prefers-reduced-motion`.

---

## 📚 Documentation

- [**OTT concepts & architecture**](docs/AFTERHOURS_OTT_CONCEPTS.md): ABR/HLS, demuxed audio, WebVTT, sprite previews, stream tokens, profiles, tiers, telemetry, and where each one lives in the code.
- [**FAQ & interview guide**](docs/OTT_FAQ_AND_INTERVIEW_GUIDE.md): multi-language audio, timeline previews, keyframe-aligned ABR, security and scaling to 100k+ viewers.

---

## 🙏 Credits

Demo streams are built from the Blender Foundation open movies *Sintel* and *Big Buck Bunny* ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). The dubbed audio tracks and captions were generated for the demo. Title names, posters and backdrops in this catalog are original to AfterHours.

<div align="center">
<sub>Made for late nights. 🍿</sub>
</div>
