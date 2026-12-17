import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const SINTEL_AUDIO_TRACKS = [
  { code: 'en', label: 'English (Original Mix)', language: 'en', isDefault: true },
  { code: 'es', label: 'Español (Spanish Dub)', language: 'es' },
  { code: 'fr', label: 'Français (French Dub)', language: 'fr' },
  { code: 'hi', label: 'हिन्दी (Hindi Dub)', language: 'hi' },
]

const SINTEL_SUBTITLES = [
  { code: 'en', label: 'English (CC)', language: 'en', path: 'sintel-afterhours/subtitles/en.vtt' },
  { code: 'es', label: 'Español', language: 'es', path: 'sintel-afterhours/subtitles/es.vtt' },
  { code: 'fr', label: 'Français', language: 'fr', path: 'sintel-afterhours/subtitles/fr.vtt' },
  { code: 'hi', label: 'हिन्दी', language: 'hi', path: 'sintel-afterhours/subtitles/hi.vtt' },
]

const BUNNY_AUDIO_TRACKS = [
  { code: 'en', label: 'English (Original)', language: 'en', isDefault: true },
]

const BUNNY_SUBTITLES = [
  { code: 'en', label: 'English (CC)', language: 'en', path: 'bunny-cosmos/subtitles/en.vtt' },
]

const FEATURED_SLUGS = new Set(['ironclad-dawn'])

const main = async (): Promise<void> => {
  const demoPasswordHash = await bcrypt.hash('AfterHours!2026', 10)

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@afterhours.tv' },
    update: {},
    create: {
      email: 'demo@afterhours.tv',
      passwordHash: demoPasswordHash,
      role: 'ADMIN',
      subscriptionTier: 'CINEMA',
      profiles: {
        create: [
          {
            name: 'Srusti',
            avatarColor: '#f59e0b',
            avatarIcon: 'moon',
            isKids: false,
            maxMaturity: 'R',
            preferredAudio: 'en',
            preferredSubtitle: 'en',
          },
          {
            name: 'Late Night',
            avatarColor: '#e11d48',
            avatarIcon: 'flame',
            isKids: false,
            maxMaturity: 'R',
            preferredAudio: 'es',
            preferredSubtitle: 'off',
          },
          {
            name: 'Kids',
            avatarColor: '#38bdf8',
            avatarIcon: 'sparkles',
            isKids: true,
            maxMaturity: 'PG',
            preferredAudio: 'en',
            preferredSubtitle: 'en',
          },
        ],
      },
    },
    include: { profiles: true },
  })

  const freeUser = await prisma.user.upsert({
    where: { email: 'free@afterhours.tv' },
    update: {},
    create: {
      email: 'free@afterhours.tv',
      passwordHash: demoPasswordHash,
      role: 'VIEWER',
      subscriptionTier: 'FREE',
      profiles: {
        create: [
          {
            name: 'Guest Viewer',
            avatarColor: '#64748b',
            avatarIcon: 'user',
            isKids: false,
            maxMaturity: 'PG13',
          },
        ],
      },
    },
  })

  // Clean existing catalog data cleanly for deterministic seeding
  await prisma.title.deleteMany({})

  // 1. Flagship Featured Movie (FREE tier so anyone can test all production player features immediately!)
  const meridian = await prisma.title.create({
    data: {
      slug: 'midnight-meridian',
      type: 'MOVIE',
      name: 'Midnight Meridian',
      tagline: 'Every shadow hides a memory across the frozen citadel.',
      synopsis:
        'Beneath a moon that never sets, a lone wanderer crosses the ice to reach a citadel that keeps every memory the world has lost. Watch in four languages with synced captions and frame-accurate previews.',
      releaseYear: 2026,
      maturityRating: 'PG13',
      runtimeSeconds: 7320,
      posterUrl: '/art/midnight-meridian-poster.jpg',
      backdropUrl: '/art/midnight-meridian-backdrop.jpg',
      director: 'Colin Levy / AfterHours Studio',
      cast: ['Halina Reijn', 'Thom Hoffman', 'AfterHours Ensemble'],
      genres: ['Sci-Fi', 'Fantasy', 'Adventure'],
      requiredTier: 'FREE',
      isFeatured: true,
      matchScore: 99,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 1,
      videoAssets: {
        create: {
          slug: 'midnight-meridian-main',
          name: 'Midnight Meridian — Master Cut',
          synopsis:
            'Full multi-audio, multi-caption, adaptive bitrate HLS master stream with frame-by-frame sprite previews.',
          durationSeconds: 52,
          thumbnailUrl: '/art/midnight-meridian-backdrop.jpg',
          hlsManifestPath: 'sintel-afterhours/master.m3u8',
          spriteVttPath: 'sintel-afterhours/thumbnails.vtt',
          defaultAudioLang: 'en',
          audioTracks: SINTEL_AUDIO_TRACKS,
          subtitleTracks: SINTEL_SUBTITLES,
          qualities: ['1080p', '720p', '480p'],
          isFlagshipDemo: true,
        },
      },
    },
    include: { videoAssets: true },
  })

  // 2. Original Sci-Fi Series with 2 Seasons & 4 Episodes (tests Series + Episodes + Up Next!)
  const protocolSeries = await prisma.title.create({
    data: {
      slug: 'obsidian-protocol',
      type: 'SERIES',
      name: 'Obsidian Protocol',
      tagline: 'Two frequencies. Zero margin for error.',
      synopsis:
        'When an orbital relay goes dark at 02:00 UTC, an acoustic cryptographer uncovers a hidden broadcast encoded inside deep-space telemetry.',
      releaseYear: 2026,
      maturityRating: 'R',
      runtimeSeconds: 2640,
      posterUrl: '/art/obsidian-protocol-poster.jpg',
      backdropUrl: '/art/obsidian-protocol-backdrop.jpg',
      director: 'Elena Vance',
      cast: ['Aria Chen', 'Marcus Thorne', 'Soren Lindqvist'],
      genres: ['Sci-Fi', 'Thriller', 'Noir'],
      requiredTier: 'PLUS',
      isFeatured: false,
      matchScore: 97,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 3,
    },
  })

  const s1 = await prisma.season.create({
    data: {
      titleId: protocolSeries.id,
      seasonNumber: 1,
      name: 'Season 1: Dead Frequency',
    },
  })

  const s2 = await prisma.season.create({
    data: {
      titleId: protocolSeries.id,
      seasonNumber: 2,
      name: 'Season 2: Glass Horizon',
    },
  })

  await prisma.videoAsset.createMany({
    data: [
      {
        slug: 'obsidian-s1-e1',
        titleId: protocolSeries.id,
        seasonId: s1.id,
        episodeNumber: 1,
        name: 'Ep 1 · Signal at Zero Hour',
        synopsis: 'An anomaly in the polar telemetry array triggers emergency containment.',
        durationSeconds: 52,
        thumbnailUrl: '/art/obsidian-protocol-ep1.jpg',
        hlsManifestPath: 'sintel-afterhours/master.m3u8',
        spriteVttPath: 'sintel-afterhours/thumbnails.vtt',
        defaultAudioLang: 'en',
        audioTracks: SINTEL_AUDIO_TRACKS,
        subtitleTracks: SINTEL_SUBTITLES,
        qualities: ['1080p', '720p', '480p'],
      },
      {
        slug: 'obsidian-s1-e2',
        titleId: protocolSeries.id,
        seasonId: s1.id,
        episodeNumber: 2,
        name: 'Ep 2 · Echoes in Steel',
        synopsis: 'Decoded frames reveal a silhouette walking beneath the citadel.',
        durationSeconds: 33,
        thumbnailUrl: '/art/obsidian-protocol-ep2.jpg',
        hlsManifestPath: 'bunny-cosmos/master.m3u8',
        spriteVttPath: 'bunny-cosmos/thumbnails.vtt',
        defaultAudioLang: 'en',
        audioTracks: BUNNY_AUDIO_TRACKS,
        subtitleTracks: BUNNY_SUBTITLES,
        qualities: ['720p', '480p'],
      },
      {
        slug: 'obsidian-s2-e1',
        titleId: protocolSeries.id,
        seasonId: s2.id,
        episodeNumber: 1,
        name: 'Ep 1 · The Glass Horizon',
        synopsis: 'Three months after the blackout, the northern array wakes on its own.',
        durationSeconds: 52,
        thumbnailUrl: '/art/obsidian-protocol-ep3.jpg',
        hlsManifestPath: 'sintel-afterhours/master.m3u8',
        spriteVttPath: 'sintel-afterhours/thumbnails.vtt',
        defaultAudioLang: 'en',
        audioTracks: SINTEL_AUDIO_TRACKS,
        subtitleTracks: SINTEL_SUBTITLES,
        qualities: ['1080p', '720p', '480p'],
      },
    ],
  })

  // 2b. Second original series: Night Shift (crime drama)
  const nightShift = await prisma.title.create({
    data: {
      slug: 'night-shift',
      type: 'SERIES',
      name: 'Night Shift',
      tagline: 'The city never stops talking.',
      synopsis:
        'A rookie dispatcher on the graveyard shift starts hearing the same voice on every emergency call, and it knows things about crimes that have not happened yet.',
      releaseYear: 2026,
      maturityRating: 'R',
      runtimeSeconds: 2880,
      posterUrl: '/art/night-shift-poster.jpg',
      backdropUrl: '/art/night-shift-backdrop.jpg',
      director: 'Dario Fenn',
      cast: ['Sasha Reyes', 'Malik Grant', 'June Park'],
      genres: ['Crime', 'Thriller', 'Drama'],
      requiredTier: 'PLUS',
      isFeatured: true,
      matchScore: 97,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 4,
    },
  })

  const nsSeason = await prisma.season.create({
    data: { titleId: nightShift.id, seasonNumber: 1, name: 'Season 1' },
  })

  await prisma.videoAsset.createMany({
    data: [
      { n: 1, name: 'Ep 1 · Dead Air', synopsis: 'Ana takes her first overnight shift and logs a call from a number that does not exist.' },
      { n: 2, name: 'Ep 2 · Signal Red', synopsis: 'The voice predicts a fire on 9th Street. Nobody believes her until the sirens start.' },
      { n: 3, name: 'Ep 3 · Last Call', synopsis: 'With the precinct watching, Ana traces the line back to a station closed since 1998.' },
    ].map((ep) => ({
      slug: `night-shift-s1-e${ep.n}`,
      titleId: nightShift.id,
      seasonId: nsSeason.id,
      episodeNumber: ep.n,
      name: ep.name,
      synopsis: ep.synopsis,
      durationSeconds: 52,
      thumbnailUrl: `/art/night-shift-ep${ep.n}.jpg`,
      hlsManifestPath: 'sintel-afterhours/master.m3u8',
      spriteVttPath: 'sintel-afterhours/thumbnails.vtt',
      defaultAudioLang: 'en',
      audioTracks: SINTEL_AUDIO_TRACKS,
      subtitleTracks: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    })),
  })

  // 3. Additional Movies across tiers & maturity ratings (including Kids PG/G titles!)
  const additionalMovies = [
    {
      slug: 'meadow-drift',
      type: 'MOVIE' as const,
      name: 'Meadow Drift',
      tagline: 'A gentle morning adventure beyond the sunlit pines.',
      synopsis:
        'A family-friendly animated tale following unlikely woodland companions as they reclaim the valley before dusk.',
      releaseYear: 2025,
      maturityRating: 'G' as const,
      runtimeSeconds: 5100,
      posterUrl: '/art/meadow-drift-poster.jpg',
      backdropUrl: '/art/meadow-drift-backdrop.jpg',
      director: 'Sacha Goedegebure',
      cast: ['Pip', 'Barnaby', 'Clover'],
      genres: ['Animation', 'Family', 'Adventure'],
      requiredTier: 'FREE' as const,
      matchScore: 94,
      hasMultiAudio: false,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 12,
      manifest: 'bunny-cosmos/master.m3u8',
      sprite: 'bunny-cosmos/thumbnails.vtt',
      audio: BUNNY_AUDIO_TRACKS,
      subs: BUNNY_SUBTITLES,
      qualities: ['720p', '480p'],
    },
    {
      slug: 'citadel-of-ash',
      type: 'MOVIE' as const,
      name: 'Citadel of Ash',
      tagline: 'Only the memory of flame survives the winter.',
      synopsis:
        'Set in a decaying empire of glass towers, a courier must deliver a sealed audio reel before sunrise.',
      releaseYear: 2026,
      maturityRating: 'PG13' as const,
      runtimeSeconds: 7740,
      posterUrl: '/art/citadel-of-ash-poster.jpg',
      backdropUrl: '/art/citadel-of-ash-backdrop.jpg',
      director: 'Rohan Kapoor',
      cast: ['Devika Rao', 'Julian Brooks'],
      genres: ['Drama', 'Fantasy', 'Action'],
      requiredTier: 'FREE' as const,
      matchScore: 96,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 6,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'velvet-orbit',
      type: 'MOVIE' as const,
      name: 'Velvet Orbit',
      tagline: 'Static between stars.',
      synopsis:
        'An intimate late-night documentary capturing nocturnal radio hosts broadcasting to cargo ships and night owls.',
      releaseYear: 2025,
      maturityRating: 'PG' as const,
      runtimeSeconds: 5520,
      posterUrl: '/art/velvet-orbit-poster.jpg',
      backdropUrl: '/art/velvet-orbit-backdrop.jpg',
      director: 'Clara Moreau',
      cast: ['Nadia Solis', 'Kenji Takahashi'],
      genres: ['Documentary', 'Music', 'Indie'],
      requiredTier: 'PLUS' as const,
      matchScore: 91,
      hasMultiAudio: false,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 8,
      manifest: 'bunny-cosmos/master.m3u8',
      sprite: 'bunny-cosmos/thumbnails.vtt',
      audio: BUNNY_AUDIO_TRACKS,
      subs: BUNNY_SUBTITLES,
      qualities: ['720p', '480p'],
    },
    {
      slug: 'amber-horizon',
      type: 'MOVIE' as const,
      name: 'Amber Horizon',
      tagline: 'The last train departs at 03:14.',
      synopsis:
        'Two strangers crossing a sleepless coastal metropolis discover their watches are running backward.',
      releaseYear: 2026,
      maturityRating: 'R' as const,
      runtimeSeconds: 6900,
      posterUrl: '/art/amber-horizon-poster.jpg',
      backdropUrl: '/art/amber-horizon-backdrop.jpg',
      director: 'Mateo Alvarez',
      cast: ['Sofia Reyes', 'Lucas Meyer'],
      genres: ['Noir', 'Mystery', 'Sci-Fi'],
      requiredTier: 'CINEMA' as const,
      matchScore: 98,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 7,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'starlight-vale',
      type: 'MOVIE' as const,
      name: 'Starlight Vale',
      tagline: 'Follow the lantern trail.',
      synopsis:
        'Young explorers chart a hidden botanical sanctuary illuminated only after midnight.',
      releaseYear: 2025,
      maturityRating: 'PG' as const,
      runtimeSeconds: 5220,
      posterUrl: '/art/starlight-vale-poster.jpg',
      backdropUrl: '/art/starlight-vale-backdrop.jpg',
      director: 'Hannah Lin',
      cast: ['Leo Park', 'Maya Patel'],
      genres: ['Animation', 'Family', 'Fantasy'],
      requiredTier: 'FREE' as const,
      matchScore: 92,
      hasMultiAudio: false,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 13,
      manifest: 'bunny-cosmos/master.m3u8',
      sprite: 'bunny-cosmos/thumbnails.vtt',
      audio: BUNNY_AUDIO_TRACKS,
      subs: BUNNY_SUBTITLES,
      qualities: ['720p', '480p'],
    },
    {
      slug: 'neon-solstice',
      type: 'MOVIE' as const,
      name: 'Neon Solstice',
      tagline: 'Every city keeps a second skyline after midnight.',
      synopsis:
        'A sound designer hunts down an elusive analog synthesizer said to unlock memories erased by corporate neuro-filters.',
      releaseYear: 2026,
      maturityRating: 'R' as const,
      runtimeSeconds: 7020,
      posterUrl: '/art/neon-solstice-poster.jpg',
      backdropUrl: '/art/neon-solstice-backdrop.jpg',
      director: 'Kaito Sato',
      cast: ['Ren Takahashi', 'Ava Vance'],
      genres: ['Thriller', 'Sci-Fi', 'Cyberpunk'],
      requiredTier: 'CINEMA' as const,
      matchScore: 95,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 5,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'ironclad-dawn',
      type: 'MOVIE' as const,
      name: 'Ironclad Dawn',
      tagline: 'One night to take the city back.',
      synopsis:
        'When a blackout swallows the capital, a disgraced tactical unit has until sunrise to stop a heist that could bring the whole grid down for good.',
      releaseYear: 2026,
      maturityRating: 'R' as const,
      runtimeSeconds: 6480,
      posterUrl: '/art/ironclad-dawn-poster.jpg',
      backdropUrl: '/art/ironclad-dawn-backdrop.jpg',
      director: 'Mara Okafor',
      cast: ['Idris Vale', 'Nadia Cruz', 'Theo Marsh'],
      genres: ['Action', 'Thriller', 'Drama'],
      requiredTier: 'PLUS' as const,
      matchScore: 98,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 2,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'the-last-lighthouse',
      type: 'MOVIE' as const,
      name: 'The Last Lighthouse',
      tagline: 'Keep the light burning.',
      synopsis:
        'A retired keeper returns to a storm-battered island after its lamp starts flashing a message nobody has sent in forty years.',
      releaseYear: 2025,
      maturityRating: 'PG13' as const,
      runtimeSeconds: 5880,
      posterUrl: '/art/the-last-lighthouse-poster.jpg',
      backdropUrl: '/art/the-last-lighthouse-backdrop.jpg',
      director: 'Ingrid Solberg',
      cast: ['Henrik Dahl', 'Lucia Moreno'],
      genres: ['Drama', 'Mystery'],
      requiredTier: 'FREE' as const,
      matchScore: 92,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 11,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'chroma-run',
      type: 'MOVIE' as const,
      name: 'Chroma Run!',
      tagline: 'Every colour counts.',
      synopsis:
        'When the world starts fading to grey, a bouncy blob named Pip races across a rainbow to bring the colours home before bedtime.',
      releaseYear: 2025,
      maturityRating: 'G' as const,
      runtimeSeconds: 4920,
      posterUrl: '/art/chroma-run-poster.jpg',
      backdropUrl: '/art/chroma-run-backdrop.jpg',
      director: 'Sacha Goedegebure',
      cast: ['Pip', 'Dot', 'Professor Hue'],
      genres: ['Animation', 'Family', 'Comedy'],
      requiredTier: 'FREE' as const,
      matchScore: 93,
      hasMultiAudio: false,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 14,
      manifest: 'bunny-cosmos/master.m3u8',
      sprite: 'bunny-cosmos/thumbnails.vtt',
      audio: BUNNY_AUDIO_TRACKS,
      subs: BUNNY_SUBTITLES,
      qualities: ['720p', '480p'],
    },
    {
      slug: 'red-planet-diaries',
      type: 'MOVIE' as const,
      name: 'Red Planet Diaries',
      tagline: 'Life at 225 million km.',
      synopsis:
        'Filmed over 600 sols, the first crew to winter on Mars shares the quiet, funny and terrifying details of building a home on another world.',
      releaseYear: 2026,
      maturityRating: 'PG' as const,
      runtimeSeconds: 5400,
      posterUrl: '/art/red-planet-diaries-poster.jpg',
      backdropUrl: '/art/red-planet-diaries-backdrop.jpg',
      director: 'Amara Singh',
      cast: ['Dr. Lena Ortiz', 'Kofi Mensah'],
      genres: ['Documentary', 'Sci-Fi'],
      requiredTier: 'PLUS' as const,
      matchScore: 91,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 10,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'paper-moon-cafe',
      type: 'MOVIE' as const,
      name: 'Paper Moon Café',
      tagline: 'Open till the moon sets.',
      synopsis:
        'Two night-owl strangers keep ending up at the same tiny café at 2 a.m., and slowly realise the owner has been setting them up all along.',
      releaseYear: 2024,
      maturityRating: 'PG13' as const,
      runtimeSeconds: 6060,
      posterUrl: '/art/paper-moon-cafe-poster.jpg',
      backdropUrl: '/art/paper-moon-cafe-backdrop.jpg',
      director: 'Camille Arden',
      cast: ['Jules Bennett', 'Priya Raman'],
      genres: ['Comedy', 'Romance', 'Drama'],
      requiredTier: 'FREE' as const,
      matchScore: 89,
      hasMultiAudio: true,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 15,
      manifest: 'sintel-afterhours/master.m3u8',
      sprite: 'sintel-afterhours/thumbnails.vtt',
      audio: SINTEL_AUDIO_TRACKS,
      subs: SINTEL_SUBTITLES,
      qualities: ['1080p', '720p', '480p'],
    },
    {
      slug: 'wild-tide',
      type: 'MOVIE' as const,
      name: 'Wild Tide',
      tagline: 'The ocean has a memory.',
      synopsis:
        'A breathtaking journey with the creatures that follow the great Pacific currents, from sunlit shallows to the deepest trenches.',
      releaseYear: 2025,
      maturityRating: 'G' as const,
      runtimeSeconds: 4680,
      posterUrl: '/art/wild-tide-poster.jpg',
      backdropUrl: '/art/wild-tide-backdrop.jpg',
      director: 'Kai Nakoa',
      cast: ['Narrated by Ruth Calder'],
      genres: ['Documentary', 'Nature'],
      requiredTier: 'FREE' as const,
      matchScore: 96,
      hasMultiAudio: false,
      hasCaptions: true,
      hasSprites: true,
      trendingRank: 9,
      manifest: 'bunny-cosmos/master.m3u8',
      sprite: 'bunny-cosmos/thumbnails.vtt',
      audio: BUNNY_AUDIO_TRACKS,
      subs: BUNNY_SUBTITLES,
      qualities: ['720p', '480p'],
    },
  ]

  for (const m of additionalMovies) {
    await prisma.title.create({
      data: {
        slug: m.slug,
        type: m.type,
        name: m.name,
        tagline: m.tagline,
        synopsis: m.synopsis,
        releaseYear: m.releaseYear,
        maturityRating: m.maturityRating,
        runtimeSeconds: m.runtimeSeconds,
        posterUrl: m.posterUrl,
        backdropUrl: m.backdropUrl,
        director: m.director,
        cast: m.cast,
        genres: m.genres,
        requiredTier: m.requiredTier,
        isFeatured: FEATURED_SLUGS.has(m.slug),
        matchScore: m.matchScore,
        hasMultiAudio: m.hasMultiAudio,
        hasCaptions: m.hasCaptions,
        hasSprites: m.hasSprites,
        trendingRank: m.trendingRank,
        videoAssets: {
          create: {
            slug: `${m.slug}-main`,
            name: m.name,
            synopsis: m.synopsis,
            durationSeconds: m.manifest.startsWith('bunny') ? 33 : 52,
            thumbnailUrl: m.backdropUrl,
            hlsManifestPath: m.manifest,
            spriteVttPath: m.sprite,
            defaultAudioLang: 'en',
            audioTracks: m.audio,
            subtitleTracks: m.subs,
            qualities: m.qualities,
          },
        },
      },
    })
  }

  // Seed initial Continue Watching & Watchlist for demo primary profile
  const mainProfile = demoUser.profiles[0]
  if (mainProfile && meridian.videoAssets[0]) {
    await prisma.watchProgress.create({
      data: {
        profileId: mainProfile.id,
        videoAssetId: meridian.videoAssets[0].id,
        titleId: meridian.id,
        positionSeconds: 14,
        durationSeconds: 52,
        completed: false,
      },
    })

    await prisma.watchlistItem.create({
      data: {
        profileId: mainProfile.id,
        titleId: protocolSeries.id,
      },
    })

    await prisma.playbackTelemetry.createMany({
      data: [
        {
          profileId: mainProfile.id,
          videoAssetId: meridian.videoAssets[0].id,
          sessionId: 'seed_sess_01',
          ttffMs: 310,
          watchedSeconds: 48,
          rebufferCount: 0,
          rebufferMs: 0,
          avgBitrateKbps: 2600,
          audioLang: 'en',
          subtitleLang: 'en',
          playbackRate: 1,
        },
        {
          profileId: mainProfile.id,
          videoAssetId: meridian.videoAssets[0].id,
          sessionId: 'seed_sess_02',
          ttffMs: 285,
          watchedSeconds: 36,
          rebufferCount: 0,
          rebufferMs: 0,
          avgBitrateKbps: 1450,
          audioLang: 'es',
          subtitleLang: 'es',
          playbackRate: 1.25,
        },
      ],
    })
  }

  // Extra Continue Watching rows so the home page feels lived-in
  if (mainProfile) {
    const extraProgress: Array<{ slug: string; position: number }> = [
      { slug: 'obsidian-s1-e2', position: 21 },
      { slug: 'night-shift-s1-e1', position: 30 },
      { slug: 'amber-horizon-main', position: 18 },
      { slug: 'ironclad-dawn-main', position: 40 },
    ]
    for (const entry of extraProgress) {
      const asset = await prisma.videoAsset.findUnique({ where: { slug: entry.slug } })
      if (!asset) continue
      await prisma.watchProgress.create({
        data: {
          profileId: mainProfile.id,
          videoAssetId: asset.id,
          titleId: asset.titleId,
          positionSeconds: entry.position,
          durationSeconds: asset.durationSeconds,
          completed: false,
        },
      })
    }
  }

  process.stdout.write(
    `Seeded AfterHours catalog for demo@afterhours.tv and ${freeUser.email}\n`,
  )
}

main()
  .catch((err) => {
    process.stderr.write(`Seed error: ${String(err)}\n`)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
