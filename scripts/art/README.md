# Catalog key-art generator

Original posters and backdrops in `public/art/` are drawn procedurally as SVG
(`art.js`) and rendered to JPEG with Playwright (`render.js`).

```bash
cd scripts/art
npm init -y && npm i playwright @fontsource/bebas-neue @fontsource/cinzel @fontsource/orbitron \
  @fontsource/fredoka @fontsource/cinzel-decorative @fontsource/righteous @fontsource/playfair-display \
  @fontsource/comfortaa @fontsource/monoton @fontsource/anton @fontsource/bungee @fontsource/oswald \
  @fontsource/pacifico @fontsource/audiowide @fontsource/inter
# jobs.json: [{ "slug": "night-shift", "w": 800, "h": 1200, "seed": 25, "title": true, "out": "night-shift-poster.jpg" }]
node render.js ../../public/art jobs.json
```

Add a new title by writing a scene in `S[...]` and its poster lettering in `T[...]`.
