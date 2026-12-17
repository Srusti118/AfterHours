/* Procedural key-art generator for AfterHours mock catalog. Runs in the browser. */
(function () {
  const mulberry = (a) => () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  let uid = 0
  const id = (p) => `${p}${++uid}`
  const f = (n) => Math.round(n * 10) / 10

  const lin = (stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => {
    const gid = id('g')
    return {
      id: gid,
      def: `<linearGradient id="${gid}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
        .map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] ?? 1}"/>`)
        .join('')}</linearGradient>`,
    }
  }
  const rad = (stops, cx = 0.5, cy = 0.5, r = 0.5) => {
    const gid = id('r')
    return {
      id: gid,
      def: `<radialGradient id="${gid}" cx="${cx}" cy="${cy}" r="${r}">${stops
        .map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] ?? 1}"/>`)
        .join('')}</radialGradient>`,
    }
  }

  class Scene {
    constructor(w, h, seed) {
      this.w = w; this.h = h; this.rng = mulberry(seed)
      this.defs = []; this.body = []
      this.portrait = h > w
      const blur = (n, s) => `<filter id="${n}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`
      this.defs.push(blur('b2', 2), blur('b6', 6), blur('b20', 20), blur('b50', 50), blur('b120', 120))
      this.defs.push(`<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`)
      this.defs.push(`<filter id="tshadow" x="-20%" y="-50%" width="140%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000" flood-opacity="0.75"/></filter>`)
      this.defs.push(`<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0.55"/></feComponentTransfer></filter>`)
    }
    r(a = 0, b = 1) { return a + this.rng() * (b - a) }
    add(s) { this.body.push(s) }
    grad(g) { this.defs.push(g.def); return `url(#${g.id})` }
    // key subject x position (backdrops keep the subject right of centre for hero text)
    fx(p = 0.5) { return this.portrait ? this.w * 0.5 : this.w * (0.58 + (p - 0.5) * 0.6) }
    u(n) { return n * Math.min(this.w, this.h) }

    sky(stops) { this.add(`<rect width="${this.w}" height="${this.h}" fill="${this.grad(lin(stops))}"/>`) }
    glow(cx, cy, r, color, op = 1) {
      this.add(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${this.grad(rad([[0, color, op], [0.35, color, op * 0.45], [1, color, 0]]))}"/>`)
    }
    stars(n, maxY, color = '#fff', size = 1.6) {
      let s = ''
      for (let i = 0; i < n; i++) {
        const big = this.rng() > 0.96
        s += `<circle cx="${f(this.r(0, this.w))}" cy="${f(this.r(0, maxY))}" r="${f(this.r(0.3, size) * (big ? 1.8 : 1))}" fill="${color}" opacity="${f(this.r(0.25, 1))}"/>`
      }
      this.add(`<g>${s}</g>`)
    }
    ridge(baseY, amp, color, opts = {}) {
      const { rough = 0.55, steps = 9, jag = false, filter = '' } = opts
      let pts = [[0, 0], [1, 0]]
      let a = amp
      for (let k = 0; k < steps; k++) {
        const next = []
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]
          next.push(pts[i], [(x0 + x1) / 2, (y0 + y1) / 2 + this.r(-a, a)])
        }
        next.push(pts[pts.length - 1]); pts = next; a *= rough
      }
      const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x * this.w)},${f(baseY - Math.abs(y) * (jag ? 1.6 : 1))}`).join('')
      this.add(`<path d="${d}L${this.w},${this.h}L0,${this.h}Z" fill="${color}" ${filter}/>`)
    }
    hills(baseY, amp, color, waves = 2, phase = 0) {
      let d = `M0,${this.h}`
      for (let x = 0; x <= this.w; x += this.w / 60) {
        const y = baseY - Math.sin((x / this.w) * Math.PI * waves + phase) * amp - Math.sin((x / this.w) * Math.PI * waves * 2.3 + phase * 2) * amp * 0.3
        d += `L${f(x)},${f(y)}`
      }
      this.add(`<path d="${d}L${this.w},${this.h}Z" fill="${color}"/>`)
    }
    skyline(baseY, minH, maxH, color, win = null, x0 = 0, x1 = this.w, density = 0.22) {
      let s = '', x = x0
      let w2 = ''
      while (x < x1) {
        const bw = this.r(this.u(0.03), this.u(0.09)), bh = this.r(minH, maxH)
        s += `<rect x="${f(x)}" y="${f(baseY - bh)}" width="${f(bw + 1)}" height="${f(bh + 2)}" fill="${color}"/>`
        if (this.rng() > 0.7) s += `<rect x="${f(x + bw * 0.45)}" y="${f(baseY - bh - this.u(0.04))}" width="${f(this.u(0.004))}" height="${f(this.u(0.04))}" fill="${color}"/>`
        if (win) {
          const cols = Math.max(2, Math.floor(bw / this.u(0.012))), rows = Math.floor(bh / this.u(0.018))
          for (let c = 0; c < cols; c++) for (let rr = 1; rr < rows; rr++) {
            if (this.rng() < density) w2 += `<rect x="${f(x + (c + 0.3) * (bw / cols))}" y="${f(baseY - bh + rr * this.u(0.018))}" width="${f(this.u(0.005))}" height="${f(this.u(0.007))}" fill="${win}" opacity="${f(this.r(0.4, 1))}"/>`
          }
        }
        x += bw + this.r(0, this.u(0.006))
      }
      this.add(`<g>${s}</g><g>${w2}</g>`)
    }
    figure(x, base, H, color, opts = {}) {
      const { hat = false, rim = null, coat = true, lantern = null, flip = 1 } = opts
      const P = (dx, dy) => `${f(x + dx * H * flip)},${f(base - H + dy * H)}`
      const pts = coat
        ? [[-0.035, 0.12], [-0.12, 0.17], [-0.145, 0.45], [-0.15, 0.8], [-0.065, 1], [-0.025, 1], [0, 0.82], [0.025, 1], [0.065, 1], [0.15, 0.8], [0.145, 0.45], [0.12, 0.17], [0.035, 0.12]]
        : [[-0.035, 0.12], [-0.11, 0.17], [-0.13, 0.5], [-0.09, 0.55], [-0.08, 1], [-0.025, 1], [0, 0.6], [0.025, 1], [0.08, 1], [0.09, 0.55], [0.13, 0.5], [0.11, 0.17], [0.035, 0.12]]
      const body = `<polygon points="${pts.map((p) => P(p[0], p[1])).join(' ')}"/><ellipse cx="${f(x)}" cy="${f(base - H + 0.065 * H)}" rx="${f(0.052 * H)}" ry="${f(0.066 * H)}"/>` +
        (hat ? `<ellipse cx="${f(x)}" cy="${f(base - H + 0.035 * H)}" rx="${f(0.11 * H)}" ry="${f(0.018 * H)}"/><rect x="${f(x - 0.055 * H)}" y="${f(base - H - 0.03 * H)}" width="${f(0.11 * H)}" height="${f(0.06 * H)}" rx="${f(0.01 * H)}"/>` : '')
      if (rim) this.add(`<g fill="${rim}" transform="translate(${f(H * 0.012)},${f(-H * 0.004)})" filter="url(#b2)" opacity="0.95">${body}</g>`)
      this.add(`<g fill="${color}">${body}</g>`)
      if (lantern) {
        const lx = x + 0.17 * H * flip, ly = base - H * 0.42
        this.glow(lx, ly, H * 0.35, lantern, 0.55)
        this.add(`<line x1="${f(x + 0.13 * H * flip)}" y1="${f(base - H * 0.5)}" x2="${f(lx)}" y2="${f(ly - H * 0.03)}" stroke="${color}" stroke-width="${f(H * 0.008)}"/><circle cx="${f(lx)}" cy="${f(ly)}" r="${f(H * 0.025)}" fill="#fff6d0" filter="url(#glow)"/>`)
      }
    }
    particles(n, color, y0, y1, rmin, rmax, op = 0.9, filt = 'url(#glow)') {
      let s = ''
      for (let i = 0; i < n; i++) s += `<circle cx="${f(this.r(0, this.w))}" cy="${f(this.r(y0, y1))}" r="${f(this.r(rmin, rmax))}" fill="${color}" opacity="${f(this.r(0.3, op))}"/>`
      this.add(`<g filter="${filt}">${s}</g>`)
    }
    rain(n, color, op = 0.25) {
      let s = ''
      for (let i = 0; i < n; i++) {
        const x = this.r(0, this.w), y = this.r(0, this.h), l = this.r(this.u(0.02), this.u(0.06))
        s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - l * 0.18)}" y2="${f(y + l)}"/>`
      }
      this.add(`<g stroke="${color}" stroke-width="${f(this.u(0.0016))}" opacity="${op}">${s}</g>`)
    }
    fog(y, hgt, color, op = 0.6) {
      this.add(`<rect x="0" y="${f(y)}" width="${this.w}" height="${f(hgt)}" fill="${this.grad(lin([[0, color, 0], [0.5, color, op], [1, color, 0]]))}"/>`)
    }
    finish(opts = {}) {
      const { vignette = 0.75, grain = 0.22 } = opts
      this.add(`<rect width="${this.w}" height="${this.h}" fill="${this.grad(rad([[0.45, '#000', 0], [1, '#000', vignette]], 0.5, 0.5, 0.75))}"/>`)
      this.add(`<rect width="${this.w}" height="${this.h}" filter="url(#grain)" opacity="${grain}" style="mix-blend-mode:overlay"/>`)
    }
    // Poster title block
    title(t) {
      if (!this.portrait || !t) return
      const { text, font, size = 0.17, color = '#fff', fill = null, upper = true, spacing = 0.02, y = 0.83, sub = null, subColor = '#ddd', eyebrow = null, stroke = null, lines = null, weight = 400, italic = false, glowColor = null } = t
      const fillAttr = fill ? this.grad(lin(fill)) : color
      // bottom scrim for legibility
      this.add(`<rect y="${f(this.h * 0.55)}" width="${this.w}" height="${f(this.h * 0.45)}" fill="${this.grad(lin([[0, '#000', 0], [1, '#000', 0.78]]))}"/>`)
      const ls = lines || [text]
      const fs = this.w * size
      ls.forEach((ln, i) => {
        const yy = this.h * y + (i - (ls.length - 1)) * fs * 0.92
        if (glowColor) this.add(`<text x="${this.w / 2}" y="${f(yy)}" text-anchor="middle" font-family="${font}" font-weight="${weight}" ${italic ? 'font-style="italic"' : ''} font-size="${f(fs)}" letter-spacing="${f(fs * spacing)}" fill="${glowColor}" filter="url(#b20)" data-fit="${this.w * 0.86}">${upper ? ln.toUpperCase() : ln}</text>`)
        this.add(`<text x="${this.w / 2}" y="${f(yy)}" text-anchor="middle" font-family="${font}" font-weight="${weight}" ${italic ? 'font-style="italic"' : ''} font-size="${f(fs)}" letter-spacing="${f(fs * spacing)}" fill="${fillAttr}" ${stroke ? `stroke="${stroke}" stroke-width="${f(fs * 0.02)}"` : ''} filter="url(#tshadow)" data-fit="${this.w * 0.86}">${upper ? ln.toUpperCase() : ln}</text>`)
      })
      if (sub) this.add(`<text x="${this.w / 2}" y="${f(this.h * y + fs * 0.62)}" text-anchor="middle" font-family="Inter" font-weight="600" font-size="${f(this.w * 0.028)}" letter-spacing="${f(this.w * 0.012)}" fill="${subColor}" filter="url(#tshadow)">${sub.toUpperCase()}</text>`)
      if (eyebrow) this.add(`<text x="${this.w / 2}" y="${f(this.h * 0.075)}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="${f(this.w * 0.026)}" letter-spacing="${f(this.w * 0.014)}" fill="#fff" opacity="0.92">${eyebrow.toUpperCase()}</text>`)
    }
    svg() {
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}"><defs>${this.defs.join('')}</defs>${this.body.join('')}</svg>`
    }
  }

  /* ------------------------------------------------------------- scenes */
  const S = {}

  S['midnight-meridian'] = (s) => {
    s.sky([[0, '#020611'], [0.5, '#0b2340'], [1, '#2d6b8f']])
    s.stars(260, s.h * 0.6)
    const mx = s.portrait ? s.w * 0.5 : s.w * 0.7, my = s.h * (s.portrait ? 0.3 : 0.32), mr = s.u(0.17)
    s.glow(mx, my, mr * 4, '#9fe3ff', 0.35)
    s.add(`<circle cx="${mx}" cy="${my}" r="${mr}" fill="${s.grad(rad([[0, '#ffffff'], [0.7, '#e1f4ff'], [1, '#a9d8f0']], 0.4, 0.4, 0.7))}"/>`)
    s.add(`<g opacity="0.5" filter="url(#b6)"><circle cx="${mx - mr * 0.3}" cy="${my - mr * 0.2}" r="${mr * 0.18}" fill="#b9dcef"/><circle cx="${mx + mr * 0.35}" cy="${my + mr * 0.25}" r="${mr * 0.12}" fill="#b9dcef"/></g>`)
    // aurora
    for (let i = 0; i < 3; i++) {
      const y = s.h * (0.18 + i * 0.07)
      s.add(`<path d="M${-s.w * 0.1},${y} C${s.w * 0.25},${y - s.u(0.2)} ${s.w * 0.55},${y + s.u(0.22)} ${s.w * 1.1},${y - s.u(0.1)}" stroke="${['#38f5c0', '#3fd2ff', '#a78bfa'][i]}" stroke-width="${s.u(0.07)}" fill="none" opacity="0.35" filter="url(#b50)"/>`)
    }
    s.ridge(s.h * 0.78, s.h * 0.1, '#1c4766', { jag: true, rough: 0.6 })
    // ice citadel spires
    const cx = s.fx(0.5), base = s.h * 0.8
    let sp = ''
    for (let i = -6; i <= 6; i++) {
      const hh = s.u(0.55) * (1 - Math.abs(i) / 8) * s.r(0.7, 1.05), bw = s.u(0.045)
      const x = cx + i * s.u(0.032)
      sp += `<polygon points="${x - bw / 2},${base} ${x},${base - hh} ${x + bw / 2},${base}"/>`
    }
    s.add(`<g fill="${s.grad(lin([[0, '#c9f1ff'], [0.4, '#3b84b0'], [1, '#0c2236']]))}">${sp}</g>`)
    s.glow(cx, base - s.u(0.2), s.u(0.25), '#7fe9ff', 0.35)
    s.ridge(s.h * 0.86, s.h * 0.08, '#0b2235', { rough: 0.5 })
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.36, s.h * 0.97, s.u(0.24), '#03070d', { rim: '#8fe6ff' })
    s.particles(160, '#ffffff', 0, s.h, 0.6, 2.4, 0.8, 'url(#b2)')
    s.fog(s.h * 0.78, s.h * 0.2, '#9ad4ee', 0.35)
    s.finish()
  }

  S['obsidian-protocol'] = (s) => {
    s.sky([[0, '#000000'], [0.6, '#06060c'], [1, '#160803']])
    s.stars(320, s.h)
    const px = s.portrait ? s.w * 0.5 : s.w * 0.6, R = s.u(1.4)
    const py = s.h * (s.portrait ? 0.78 : 0.82) + R
    s.glow(px, py - R, s.u(0.9), '#ff6a1a', 0.55)
    s.add(`<circle cx="${px}" cy="${py}" r="${R}" fill="${s.grad(rad([[0.88, '#0a0503'], [0.985, '#5a1d06'], [1, '#ffb066']]))}"/>`)
    s.add(`<circle cx="${px}" cy="${py}" r="${R}" fill="none" stroke="#ffb36b" stroke-width="${s.u(0.006)}" filter="url(#glow)"/>`)
    // relay satellite
    const sx = s.fx(0.6), sy = s.h * (s.portrait ? 0.38 : 0.4), k = s.u(0.22)
    for (let i = 1; i <= 4; i++) s.add(`<circle cx="${sx}" cy="${sy}" r="${k * i * 0.55}" fill="none" stroke="#38e1ff" stroke-width="${s.u(0.002)}" opacity="${0.5 / i}" stroke-dasharray="${s.u(0.01)} ${s.u(0.014)}"/>`)
    s.add(`<ellipse cx="${sx}" cy="${sy}" rx="${k * 0.95}" ry="${k * 0.22}" fill="none" stroke="#c9d6e3" stroke-width="${s.u(0.01)}" transform="rotate(-18 ${sx} ${sy})"/>`)
    s.add(`<g transform="rotate(-18 ${sx} ${sy})" fill="${s.grad(lin([[0, '#1a2a3d'], [1, '#3a5a7d']], 0, 0, 1, 0))}" stroke="#7fa6c9" stroke-width="2"><rect x="${sx - k * 0.95}" y="${sy - k * 0.1}" width="${k * 0.6}" height="${k * 0.2}"/><rect x="${sx + k * 0.35}" y="${sy - k * 0.1}" width="${k * 0.6}" height="${k * 0.2}"/></g>`)
    s.add(`<circle cx="${sx}" cy="${sy}" r="${k * 0.2}" fill="#d9e2ea"/><circle cx="${sx}" cy="${sy}" r="${k * 0.07}" fill="#38e1ff" filter="url(#glow)"/>`)
    s.glow(sx, sy, k * 1.3, '#38e1ff', 0.25)
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.25, s.h * 1.02, s.u(0.33), '#020203', { rim: '#ff8a3d', coat: false })
    s.finish({ vignette: 0.6 })
  }

  S['meadow-drift'] = (s) => {
    s.sky([[0, '#4fb3ff'], [0.55, '#a8e1ff'], [1, '#fff3c4']])
    const sx = s.fx(0.7), sy = s.h * 0.28
    s.glow(sx, sy, s.u(0.6), '#fff2b0', 0.8)
    s.add(`<circle cx="${sx}" cy="${sy}" r="${s.u(0.1)}" fill="#fffbe6"/>`)
    for (let c = 0; c < 4; c++) {
      const cx = s.r(0, s.w), cy = s.r(s.h * 0.08, s.h * 0.35), k = s.u(s.r(0.05, 0.09))
      s.add(`<g fill="#fff" opacity="0.92">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${cx + (i - 2) * k * 0.9}" cy="${cy - (i % 2) * k * 0.5}" r="${k * (i % 2 ? 1.1 : 0.8)}"/>`).join('')}<rect x="${cx - k * 2.2}" y="${cy}" width="${k * 4.4}" height="${k * 0.8}" rx="${k * 0.4}"/></g>`)
    }
    s.hills(s.h * 0.66, s.u(0.08), '#7cc96a', 1.3, 0.4)
    s.hills(s.h * 0.75, s.u(0.07), '#4fa94f', 1.8, 2)
    // round trees
    for (let i = 0; i < 5; i++) {
      const tx = s.r(0, s.w), ty = s.h * s.r(0.66, 0.72), k = s.u(s.r(0.04, 0.08))
      s.add(`<rect x="${tx - k * 0.12}" y="${ty - k}" width="${k * 0.24}" height="${k * 1.2}" fill="#6b4a2e"/><circle cx="${tx}" cy="${ty - k * 1.4}" r="${k}" fill="#2f8a3e"/><circle cx="${tx - k * 0.3}" cy="${ty - k * 1.6}" r="${k * 0.5}" fill="#45a84f"/>`)
    }
    s.hills(s.h * 0.88, s.u(0.06), '#2e7d32', 2.4, 1)
    // flowers
    s.particles(120, '#fff7a8', s.h * 0.8, s.h, 1.5, 4, 1, '')
    s.particles(60, '#ff8fb1', s.h * 0.82, s.h, 1.5, 4, 1, '')
    // dandelion seeds
    let d = ''
    for (let i = 0; i < 26; i++) {
      const x = s.r(0, s.w), y = s.r(s.h * 0.2, s.h * 0.7), k = s.u(s.r(0.008, 0.016))
      d += `<g transform="translate(${x},${y}) rotate(${s.r(-30, 30)})"><line x1="0" y1="0" x2="0" y2="${k * 2.5}" stroke="#fff" stroke-width="1.2"/>${[...Array(8)].map((_, j) => `<line x1="0" y1="0" x2="${Math.cos(j * 0.78) * k}" y2="${Math.sin(j * 0.78) * k - k * 0.2}" stroke="#fff" stroke-width="1"/>`).join('')}</g>`
    }
    s.add(`<g opacity="0.95">${d}</g>`)
    s.finish({ vignette: 0.35, grain: 0.15 })
  }

  S['citadel-of-ash'] = (s) => {
    s.sky([[0, '#1a0303'], [0.45, '#7a1505'], [0.8, '#e2531a'], [1, '#ffb347']])
    s.glow(s.fx(0.6), s.h * 0.6, s.u(0.8), '#ff7a1a', 0.6)
    s.add(`<g opacity="0.55" filter="url(#b50)">${[...Array(8)].map(() => `<circle cx="${s.r(0, s.w)}" cy="${s.r(0, s.h * 0.5)}" r="${s.u(s.r(0.12, 0.25))}" fill="#2a0905"/>`).join('')}</g>`)
    s.ridge(s.h * 0.7, s.h * 0.22, '#3a0d06', { jag: true })
    // fortress
    const cx = s.fx(0.6), base = s.h * 0.62, k = s.u(0.05)
    let t = ''
    const towers = [[-3.2, 2.6], [-1.8, 4], [-0.5, 5.6], [0.9, 4.6], [2.2, 3.2], [3.3, 2.2]]
    towers.forEach(([dx, hh]) => {
      const x = cx + dx * k, w = k * 0.9
      t += `<rect x="${x - w / 2}" y="${base - hh * k}" width="${w}" height="${hh * k + s.u(0.2)}"/><polygon points="${x - w * 0.7},${base - hh * k} ${x},${base - hh * k - k * 1.6} ${x + w * 0.7},${base - hh * k}"/>`
    })
    t += `<rect x="${cx - k * 3.6}" y="${base - k * 1.6}" width="${k * 7.2}" height="${s.u(0.3)}"/>`
    s.add(`<g fill="#120403">${t}</g>`)
    towers.forEach(([dx, hh]) => s.add(`<rect x="${cx + dx * k - k * 0.08}" y="${base - hh * k + k * 0.6}" width="${k * 0.16}" height="${k * 0.35}" fill="#ffb347" filter="url(#glow)"/>`))
    s.ridge(s.h * 0.86, s.h * 0.1, '#0c0201')
    s.particles(220, '#ffb347', 0, s.h, 0.8, 3.2, 1)
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.33, s.h * 0.99, s.u(0.3), '#050101', { rim: '#ff7a1a' })
    s.finish()
  }

  S['velvet-orbit'] = (s) => {
    s.sky([[0, '#12021f'], [0.5, '#4a0d5e'], [1, '#d63a8a']])
    s.stars(200, s.h * 0.8, '#ffd9f5')
    const cx = s.fx(0.55), cy = s.h * 0.42, R = s.u(0.3)
    s.glow(cx, cy, R * 2.4, '#ff4fd8', 0.45)
    s.add(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="#0b0610"/>`)
    for (let i = 1; i < 14; i++) s.add(`<circle cx="${cx}" cy="${cy}" r="${R * (0.3 + i * 0.05)}" fill="none" stroke="#2a1a33" stroke-width="1.5"/>`)
    s.add(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="${s.grad(lin([[0, '#fff', 0], [0.45, '#fff', 0.22], [0.55, '#fff', 0], [1, '#fff', 0]], 0, 0, 1, 1))}"/>`)
    s.add(`<circle cx="${cx}" cy="${cy}" r="${R * 0.28}" fill="${s.grad(lin([[0, '#ff9e3d'], [1, '#ff3d7f']]))}"/><circle cx="${cx}" cy="${cy}" r="${R * 0.03}" fill="#0b0610"/>`)
    s.add(`<ellipse cx="${cx}" cy="${cy}" rx="${R * 1.75}" ry="${R * 0.32}" fill="none" stroke="${s.grad(lin([[0, '#ffd36b'], [0.5, '#ff6ad5'], [1, '#7b6bff']], 0, 0, 1, 0))}" stroke-width="${s.u(0.018)}" transform="rotate(-14 ${cx} ${cy})" opacity="0.95"/>`)
    // equaliser
    let eq = '', n = 48
    for (let i = 0; i < n; i++) {
      const bh = s.u(0.03) + Math.abs(Math.sin(i * 0.5)) * s.u(0.12) * s.r(0.5, 1)
      eq += `<rect x="${(i / n) * s.w + 2}" y="${s.h * 0.94 - bh}" width="${s.w / n - 4}" height="${bh}" rx="2"/>`
    }
    s.add(`<g fill="${s.grad(lin([[0, '#ffd36b'], [1, '#ff3d7f']]))}" opacity="0.85">${eq}</g>`)
    s.finish({ vignette: 0.6 })
  }

  S['amber-horizon'] = (s) => {
    s.sky([[0, '#1d0f0a'], [0.4, '#8a3b12'], [0.7, '#f19a3e'], [1, '#ffd08a']])
    const sx = s.fx(0.65), sy = s.h * 0.6
    s.glow(sx, sy, s.u(0.7), '#ffb347', 0.75)
    s.add(`<circle cx="${sx}" cy="${sy}" r="${s.u(0.14)}" fill="#ffe2a8"/>`)
    s.skyline(s.h * 0.72, s.u(0.08), s.u(0.38), '#2a1208', '#ffcf7a')
    // elevated rail + train
    const ry = s.h * 0.66
    s.add(`<rect x="0" y="${ry}" width="${s.w}" height="${s.u(0.012)}" fill="#160803"/>`)
    for (let x = 0; x < s.w; x += s.u(0.12)) s.add(`<rect x="${x}" y="${ry}" width="${s.u(0.012)}" height="${s.h}" fill="#160803"/>`)
    const tx = s.portrait ? s.w * 0.05 : s.w * 0.35, tl = s.portrait ? s.w * 0.9 : s.w * 0.5, th = s.u(0.05)
    s.add(`<rect x="${tx}" y="${ry - th}" width="${tl}" height="${th}" rx="${th * 0.3}" fill="#120602"/>`)
    for (let x = tx + th * 0.4; x < tx + tl - th; x += th * 0.7) s.add(`<rect x="${x}" y="${ry - th * 0.75}" width="${th * 0.45}" height="${th * 0.35}" fill="#ffd98a" filter="url(#glow)"/>`)
    s.add(`<rect x="0" y="${s.h * 0.72}" width="${s.w}" height="${s.h * 0.28}" fill="${s.grad(lin([[0, '#1a0904'], [1, '#050201']]))}"/>`)
    s.rain(260, '#ffe2b0', 0.22)
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.28, s.h * 1.0, s.u(0.42), '#050201', { hat: true, rim: '#ffb347' })
    s.finish()
  }

  S['starlight-vale'] = (s) => {
    s.sky([[0, '#070a2b'], [0.55, '#2b1d6b'], [1, '#7a4fb5']])
    s.stars(380, s.h * 0.75, '#e8e4ff', 2)
    // constellation
    const pts = [...Array(7)].map(() => [s.r(s.w * 0.15, s.w * 0.85), s.r(s.h * 0.08, s.h * 0.35)])
    s.add(`<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#c7b8ff" stroke-width="1.5" opacity="0.6"/>`)
    pts.forEach(([x, y]) => s.add(`<circle cx="${x}" cy="${y}" r="${s.u(0.006)}" fill="#fff" filter="url(#glow)"/>`))
    s.hills(s.h * 0.62, s.u(0.1), '#3a2a7a', 1.4, 0.2)
    s.hills(s.h * 0.72, s.u(0.08), '#2a1d5c', 1.9, 1.4)
    // lantern trail
    let d = '', x = s.w * 0.1, y = s.h * 0.95
    for (let i = 0; i < 18; i++) {
      x += s.w * 0.045 + Math.sin(i) * s.w * 0.02; y -= s.h * 0.018
      d += `<circle cx="${x}" cy="${y}" r="${s.u(0.006 + 0.002 * (18 - i) / 6)}" fill="#ffd27a"/>`
    }
    s.add(`<g filter="url(#glow)">${d}</g>`)
    s.hills(s.h * 0.86, s.u(0.06), '#160f38', 2.2, 2)
    s.particles(90, '#b8ff9a', s.h * 0.45, s.h, 1, 3, 1)
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.68, s.h * 0.97, s.u(0.2), '#0b0722', { rim: '#ffd27a', lantern: '#ffcf6b', coat: false })
    s.finish({ vignette: 0.55 })
  }

  S['neon-solstice'] = (s) => {
    s.sky([[0, '#0a0018'], [0.45, '#3a0a5e'], [0.62, '#ff2fa0'], [0.62, '#120020'], [1, '#05000c']])
    s.stars(140, s.h * 0.45, '#ffd1f1')
    const cx = s.fx(0.5), cy = s.h * 0.5, R = s.u(0.28)
    s.glow(cx, cy, R * 2, '#ff2fa0', 0.6)
    const cid = id('c')
    let gaps = ''
    for (let i = 0; i < 7; i++) gaps += `<rect x="${cx - R}" y="${cy + R * (0.1 + i * 0.13)}" width="${R * 2}" height="${R * 0.035 * (i + 1)}" fill="#000"/>`
    s.defs.push(`<mask id="${cid}"><rect width="${s.w}" height="${s.h}" fill="#fff"/>${gaps}</mask>`)
    s.add(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="${s.grad(lin([[0, '#ffe66b'], [0.55, '#ff6a3d'], [1, '#ff2fa0']]))}" mask="url(#${cid})"/>`)
    s.skyline(s.h * 0.62, s.u(0.05), s.u(0.3), '#14002a', '#3ff6ff')
    // perspective grid
    const hy = s.h * 0.62
    let g = ''
    for (let i = -20; i <= 20; i++) g += `<line x1="${cx + i * s.u(0.02)}" y1="${hy}" x2="${cx + i * s.u(0.3)}" y2="${s.h}"/>`
    for (let i = 1; i < 14; i++) { const y = hy + Math.pow(i / 14, 2.2) * (s.h - hy); g += `<line x1="0" y1="${y}" x2="${s.w}" y2="${y}"/>` }
    s.add(`<g stroke="#ff2fa0" stroke-width="${s.u(0.003)}" opacity="0.9" filter="url(#glow)">${g}</g>`)
    s.fog(hy - s.u(0.04), s.u(0.08), '#ff6ad5', 0.5)
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.3, s.h * 1.0, s.u(0.34), '#05000c', { rim: '#3ff6ff', coat: true })
    s.finish({ vignette: 0.55 })
  }

  S['ironclad-dawn'] = (s) => {
    s.sky([[0, '#0d1620'], [0.5, '#24384a'], [0.85, '#d86a2a'], [1, '#ffb070']])
    s.add(`<g opacity="0.7" filter="url(#b50)">${[...Array(10)].map(() => `<circle cx="${s.r(0, s.w)}" cy="${s.r(s.h * 0.1, s.h * 0.6)}" r="${s.u(s.r(0.1, 0.22))}" fill="#33404b"/>`).join('')}</g>`)
    s.skyline(s.h * 0.78, s.u(0.15), s.u(0.6), '#141c24', '#ffc078')
    const ex = s.fx(0.8), ey = s.h * 0.66
    s.glow(ex, ey, s.u(0.55), '#ff7a1a', 0.8)
    s.glow(ex, ey, s.u(0.18), '#fff0c0', 0.9)
    s.add(`<rect x="0" y="${s.h * 0.78}" width="${s.w}" height="${s.h * 0.22}" fill="${s.grad(lin([[0, '#1b1612'], [1, '#07090b']]))}"/>`)
    s.particles(180, '#ffb070', s.h * 0.3, s.h, 0.8, 3, 1)
    const base = s.h * 1.02, H = s.u(0.55)
    const xs = s.portrait ? [0.24, 0.5, 0.76] : [0.5, 0.64, 0.78]
    s.figure(s.w * xs[0], base - H * 0.05, H * 0.82, '#06080a', { rim: '#ff9a4a', coat: false })
    s.figure(s.w * xs[2], base - H * 0.05, H * 0.84, '#06080a', { rim: '#ff9a4a', coat: true })
    s.figure(s.w * xs[1], base, H, '#030405', { rim: '#ffb070', coat: true })
    s.finish({ vignette: 0.7 })
  }

  S['the-last-lighthouse'] = (s) => {
    s.sky([[0, '#05080d'], [0.5, '#1b2a36'], [1, '#3d5566']])
    s.add(`<g opacity="0.85" filter="url(#b50)">${[...Array(10)].map(() => `<ellipse cx="${s.r(0, s.w)}" cy="${s.r(0, s.h * 0.45)}" rx="${s.u(s.r(0.2, 0.4))}" ry="${s.u(0.08)}" fill="#0c141b"/>`).join('')}</g>`)
    const lx = s.fx(0.65), base = s.h * 0.7, H = s.u(0.5), bw = s.u(0.08)
    // beam
    s.add(`<polygon points="${lx},${base - H} ${-s.w * 0.2},${base - H - s.u(0.3)} ${-s.w * 0.2},${base - H + s.u(0.15)}" fill="${s.grad(lin([[0, '#fff3c4', 0.85], [1, '#fff3c4', 0]], 1, 0, 0, 0))}"/>`)
    s.glow(lx, base - H, s.u(0.25), '#fff1b8', 0.9)
    s.ridge(base + s.u(0.04), s.u(0.08), '#0a0f14', { jag: true })
    s.add(`<polygon points="${lx - bw * 0.5},${base} ${lx - bw * 0.32},${base - H} ${lx + bw * 0.32},${base - H} ${lx + bw * 0.5},${base}" fill="#e9e4d8"/>`)
    for (let i = 1; i < 4; i++) { const y0 = base - (H * i) / 4; s.add(`<rect x="${lx - bw * 0.5}" y="${y0}" width="${bw}" height="${H / 9}" fill="#b3261e"/>`) }
    s.add(`<rect x="${lx - bw * 0.35}" y="${base - H - bw * 0.5}" width="${bw * 0.7}" height="${bw * 0.5}" fill="#fff6d0" filter="url(#glow)"/><polygon points="${lx - bw * 0.42},${base - H - bw * 0.5} ${lx},${base - H - bw * 0.95} ${lx + bw * 0.42},${base - H - bw * 0.5}" fill="#1a1a1a"/>`)
    // waves
    for (let i = 0; i < 5; i++) s.hills(s.h * (0.74 + i * 0.06), s.u(0.025), ['#22394a', '#1a2d3b', '#14232e', '#0e1a22', '#081118'][i], 6 + i, i * 1.3)
    s.rain(380, '#c9dbe8', 0.25)
    s.finish()
  }

  S['chroma-run'] = (s) => {
    s.sky([[0, '#ff5fa2'], [0.5, '#ffb347'], [1, '#ffe66b']])
    const cols = ['#2ee6c5', '#6b5bff', '#ff3d6e', '#fff', '#00b3ff', '#ffef5a']
    for (let i = 0; i < 14; i++) {
      const c = cols[i % cols.length], x = s.r(0, s.w), y = s.r(0, s.h), k = s.u(s.r(0.04, 0.16))
      const shape = i % 3
      s.add(shape === 0 ? `<circle cx="${x}" cy="${y}" r="${k}" fill="${c}" opacity="0.9"/>` : shape === 1 ? `<rect x="${x}" y="${y}" width="${k * 1.6}" height="${k * 1.6}" rx="${k * 0.4}" fill="${c}" opacity="0.9" transform="rotate(${s.r(0, 90)} ${x} ${y})"/>` : `<polygon points="${x},${y - k} ${x + k},${y + k} ${x - k},${y + k}" fill="${c}" opacity="0.9"/>`)
    }
    // rainbow track
    const cx = s.fx(0.55), cy = s.h * 0.95
    ;['#ff3d6e', '#ffb347', '#ffef5a', '#2ee6c5', '#00b3ff', '#6b5bff'].forEach((c, i) => {
      const r = s.u(0.62) - i * s.u(0.045)
      s.add(`<path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}" fill="none" stroke="${c}" stroke-width="${s.u(0.045)}"/>`)
    })
    // character: round hero
    const hx = cx + s.u(0.05), hy = s.h * 0.42, R = s.u(0.12)
    s.add(`<ellipse cx="${hx}" cy="${hy + R * 1.2}" rx="${R}" ry="${R * 0.2}" fill="#000" opacity="0.15"/><circle cx="${hx}" cy="${hy}" r="${R}" fill="#6b5bff"/><circle cx="${hx - R * 0.3}" cy="${hy - R * 0.4}" r="${R * 0.3}" fill="#fff" opacity="0.25"/><ellipse cx="${hx - R * 0.32}" cy="${hy - R * 0.1}" rx="${R * 0.2}" ry="${R * 0.26}" fill="#fff"/><ellipse cx="${hx + R * 0.32}" cy="${hy - R * 0.1}" rx="${R * 0.2}" ry="${R * 0.26}" fill="#fff"/><circle cx="${hx - R * 0.26}" cy="${hy - R * 0.06}" r="${R * 0.1}" fill="#111"/><circle cx="${hx + R * 0.38}" cy="${hy - R * 0.06}" r="${R * 0.1}" fill="#111"/><path d="M${hx - R * 0.3},${hy + R * 0.35} Q${hx},${hy + R * 0.65} ${hx + R * 0.3},${hy + R * 0.35}" stroke="#111" stroke-width="${R * 0.08}" fill="#ff3d6e" stroke-linecap="round"/>`)
    for (let i = 0; i < 4; i++) s.add(`<line x1="${hx - R * (1.4 + i * 0.3)}" y1="${hy - R * 0.5 + i * R * 0.35}" x2="${hx - R * (2.2 + i * 0.3)}" y2="${hy - R * 0.5 + i * R * 0.35}" stroke="#fff" stroke-width="${R * 0.08}" stroke-linecap="round" opacity="0.85"/>`)
    s.particles(80, '#fff', 0, s.h, 1, 4, 1, '')
    s.finish({ vignette: 0.25, grain: 0.12 })
  }

  S['red-planet-diaries'] = (s) => {
    s.sky([[0, '#1a0a12'], [0.45, '#6e2a1f'], [1, '#e07a3f']])
    s.stars(120, s.h * 0.4, '#ffe0c8')
    s.add(`<circle cx="${s.w * 0.22}" cy="${s.h * 0.18}" r="${s.u(0.035)}" fill="#d9c2b0"/><circle cx="${s.w * 0.8}" cy="${s.h * 0.12}" r="${s.u(0.02)}" fill="#bfa38e"/>`)
    const sx = s.fx(0.7), sy = s.h * 0.5
    s.glow(sx, sy, s.u(0.5), '#ffd0a0', 0.6)
    s.add(`<circle cx="${sx}" cy="${sy}" r="${s.u(0.05)}" fill="#fff1dc"/>`)
    s.ridge(s.h * 0.62, s.h * 0.12, '#8a3a1e', { rough: 0.5 })
    s.hills(s.h * 0.74, s.u(0.05), '#a9471f', 1.6, 1)
    s.hills(s.h * 0.84, s.u(0.05), '#7a2f15', 2.2, 2.4)
    // habitat dome
    const dx = s.fx(0.45), dy = s.h * 0.74
    s.add(`<path d="M${dx - s.u(0.12)},${dy} A${s.u(0.12)},${s.u(0.12)} 0 0 1 ${dx + s.u(0.12)},${dy}Z" fill="${s.grad(lin([[0, '#ffffff', 0.55], [1, '#9ad7ff', 0.25]]))}" stroke="#ffffff" stroke-opacity="0.5" stroke-width="2"/>`)
    s.glow(dx, dy - s.u(0.04), s.u(0.12), '#9ad7ff', 0.5)
    s.add(`<g opacity="0.5" filter="url(#b20)">${[...Array(6)].map(() => `<ellipse cx="${s.r(0, s.w)}" cy="${s.r(s.h * 0.55, s.h * 0.95)}" rx="${s.u(0.3)}" ry="${s.u(0.03)}" fill="#ffb07a"/>`).join('')}</g>`)
    s.figure(s.portrait ? s.w * 0.62 : s.w * 0.75, s.h * 0.96, s.u(0.2), '#2a0e06', { rim: '#ffd0a0', coat: false })
    s.finish()
  }

  S['paper-moon-cafe'] = (s) => {
    s.sky([[0, '#1c1340'], [0.55, '#6a3d8f'], [1, '#ff9ab8']])
    s.stars(140, s.h * 0.5, '#fff0f6')
    const mx = s.fx(0.75), my = s.h * 0.22, R = s.u(0.11)
    const mid = id('m')
    s.defs.push(`<mask id="${mid}"><rect width="${s.w}" height="${s.h}" fill="#fff"/><circle cx="${mx + R * 0.45}" cy="${my - R * 0.2}" r="${R * 0.92}" fill="#000"/></mask>`)
    s.glow(mx, my, R * 3, '#ffe9b0', 0.35)
    s.add(`<circle cx="${mx}" cy="${my}" r="${R}" fill="#fff3c9" mask="url(#${mid})"/>`)
    // cafe facade
    const cx = s.fx(0.5), w = s.u(0.62), top = s.h * 0.5, bot = s.h * 0.86
    s.add(`<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${bot - top}" fill="#2a1638"/><polygon points="${cx - w * 0.56},${top} ${cx + w * 0.56},${top} ${cx + w * 0.5},${top - s.u(0.06)} ${cx - w * 0.5},${top - s.u(0.06)}" fill="#ff5f8f"/>`)
    for (let i = 0; i < 6; i++) s.add(`<rect x="${cx - w * 0.56 + (i * w * 1.12) / 6}" y="${top}" width="${(w * 1.12) / 12}" height="${s.u(0.035)}" fill="#fff" opacity="0.9"/>`)
    s.add(`<rect x="${cx - w * 0.42}" y="${top + s.u(0.08)}" width="${w * 0.5}" height="${(bot - top) * 0.55}" rx="8" fill="#ffd27a" opacity="0.95" filter="url(#glow)"/><rect x="${cx + w * 0.16}" y="${top + s.u(0.08)}" width="${w * 0.24}" height="${bot - top - s.u(0.08)}" rx="6" fill="#ffb347"/>`)
    s.figure(cx - w * 0.25, top + s.u(0.08) + (bot - top) * 0.55, s.u(0.12), '#5a2d2a', { coat: false })
    s.figure(cx - w * 0.06, top + s.u(0.08) + (bot - top) * 0.55, s.u(0.11), '#5a2d2a', { coat: true, flip: -1 })
    // string lights
    let lights = ''
    for (let k = 0; k < 2; k++) {
      const y0 = top - s.u(0.12) - k * s.u(0.06)
      for (let i = 0; i <= 22; i++) { const t = i / 22, x = cx - w * 0.75 + t * w * 1.5, y = y0 + Math.sin(t * Math.PI) * s.u(0.05); lights += `<circle cx="${x}" cy="${y}" r="${s.u(0.007)}" fill="${['#ffe08a', '#ff9ab8', '#9af0ff'][i % 3]}"/>` }
    }
    s.add(`<g filter="url(#glow)">${lights}</g>`)
    s.add(`<rect x="0" y="${bot}" width="${s.w}" height="${s.h - bot}" fill="#1a0f26"/>`)
    s.finish({ vignette: 0.5, grain: 0.15 })
  }

  S['wild-tide'] = (s) => {
    s.sky([[0, '#06303d'], [0.45, '#0f7b8a'], [0.62, '#ffd59a'], [1, '#ff8f5a']])
    const sx = s.fx(0.6), sy = s.h * 0.5
    s.glow(sx, sy, s.u(0.55), '#ffe0a8', 0.8)
    s.add(`<circle cx="${sx}" cy="${sy}" r="${s.u(0.09)}" fill="#fff1cf"/>`)
    let birds = ''
    for (let i = 0; i < 9; i++) { const x = s.r(s.w * 0.1, s.w * 0.9), y = s.r(s.h * 0.12, s.h * 0.38), k = s.u(s.r(0.012, 0.025)); birds += `<path d="M${x - k},${y} Q${x - k * 0.5},${y - k * 0.6} ${x},${y} Q${x + k * 0.5},${y - k * 0.6} ${x + k},${y}" fill="none" stroke="#0b1f26" stroke-width="2"/>` }
    s.add(birds)
    const cols = ['#0e6d7a', '#0a5866', '#074552', '#05343f', '#03242c']
    cols.forEach((c, i) => s.hills(s.h * (0.6 + i * 0.08), s.u(0.035 + i * 0.008), c, 3 + i, i * 0.9))
    // great wave crest
    const wx = s.portrait ? s.w * 0.15 : s.w * 0.2
    s.add(`<path d="M${wx - s.u(0.3)},${s.h} C${wx - s.u(0.1)},${s.h * 0.62} ${wx + s.u(0.3)},${s.h * 0.48} ${wx + s.u(0.42)},${s.h * 0.62} C${wx + s.u(0.3)},${s.h * 0.58} ${wx + s.u(0.22)},${s.h * 0.66} ${wx + s.u(0.3)},${s.h * 0.74} C${wx + s.u(0.4)},${s.h * 0.86} ${wx + s.u(0.5)},${s.h} ${wx + s.u(0.6)},${s.h} Z" fill="#0b4f5c"/>`)
    s.particles(120, '#ffffff', s.h * 0.5, s.h * 0.75, 1, 3.5, 0.9, 'url(#b2)')
    s.finish({ vignette: 0.5 })
  }

  S['night-shift'] = (s) => {
    s.sky([[0, '#0b1230'], [0.55, '#1f2a5c'], [0.75, '#2a1840'], [1, '#04060d']])
    // buildings both sides
    s.skyline(s.h * 0.75, s.u(0.25), s.u(0.7), '#03050b', '#ffd38a', 0, s.w, 0.08)
    const signs = [['#ff3d6e', 0.12], ['#3ff6ff', 0.3], ['#ffcf3d', 0.78], ['#a46bff', 0.9]]
    signs.forEach(([c, px]) => {
      const x = s.w * px, y = s.h * s.r(0.25, 0.5), ww = s.u(0.06), hh = s.u(0.18)
      s.add(`<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="6" fill="none" stroke="${c}" stroke-width="${s.u(0.006)}" filter="url(#glow)"/>`)
      s.glow(x + ww / 2, y + hh / 2, s.u(0.18), c, 0.35)
    })
    // wet street
    s.add(`<rect x="0" y="${s.h * 0.75}" width="${s.w}" height="${s.h * 0.25}" fill="${s.grad(lin([[0, '#0b1328'], [1, '#020308']]))}"/>`)
    let refl = ''
    signs.forEach(([c, px]) => { refl += `<rect x="${s.w * px}" y="${s.h * 0.76}" width="${s.u(0.05)}" height="${s.h * 0.22}" fill="${c}" opacity="0.25" filter="url(#b6)"/>` })
    s.add(refl)
    // siren glows
    s.glow(s.w * (s.portrait ? 0.15 : 0.45), s.h * 0.72, s.u(0.35), '#ff2a3d', 0.55)
    s.glow(s.w * (s.portrait ? 0.85 : 0.85), s.h * 0.72, s.u(0.35), '#2a6bff', 0.55)
    s.rain(520, '#a9c6ff', 0.3)
    s.figure(s.portrait ? s.w * 0.5 : s.w * 0.66, s.h * 1.0, s.u(0.46), '#020306', { rim: '#ff4d6a', coat: true })
    s.finish({ vignette: 0.6 })
  }

  /* --------------------------------------------------- poster typography */
  const T = {
    'midnight-meridian': { lines: ['Midnight', 'Meridian'], font: 'Cinzel', weight: 700, size: 0.13, fill: [[0, '#ffffff'], [1, '#9fe3ff']], spacing: 0.06, sub: 'A frozen citadel remembers' },
    'obsidian-protocol': { lines: ['Obsidian', 'Protocol'], font: 'Orbitron', weight: 900, size: 0.11, fill: [[0, '#ffffff'], [1, '#ffb36b']], spacing: 0.08, sub: 'Two frequencies · Zero margin' },
    'meadow-drift': { text: 'Meadow Drift', font: 'Fredoka', weight: 700, size: 0.15, color: '#ffffff', stroke: '#2e7d32', upper: false, spacing: 0, sub: 'A gentle morning adventure', subColor: '#fff' },
    'citadel-of-ash': { lines: ['Citadel', 'of Ash'], font: 'Cinzel Decorative', weight: 700, size: 0.13, fill: [[0, '#ffe2a8'], [1, '#ff7a1a']], spacing: 0.03, sub: 'Only the flame remembers' },
    'velvet-orbit': { lines: ['Velvet', 'Orbit'], font: 'Righteous', size: 0.17, fill: [[0, '#ffd36b'], [1, '#ff6ad5']], spacing: 0.04, sub: 'Static between stars', glowColor: '#ff4fd8' },
    'amber-horizon': { lines: ['Amber', 'Horizon'], font: 'Playfair Display', weight: 900, italic: true, size: 0.15, color: '#ffe2a8', upper: false, spacing: 0, sub: 'The last train departs at 03:14' },
    'starlight-vale': { lines: ['Starlight', 'Vale'], font: 'Comfortaa', weight: 700, size: 0.14, fill: [[0, '#fff6d0'], [1, '#c7b8ff']], upper: false, spacing: 0, sub: 'Follow the lantern trail', glowColor: '#ffd27a' },
    'neon-solstice': { lines: ['Neon', 'Solstice'], font: 'Monoton', size: 0.14, fill: [[0, '#3ff6ff'], [1, '#ff6ad5']], spacing: 0.02, sub: 'The city never sleeps', glowColor: '#ff2fa0' },
    'ironclad-dawn': { lines: ['Ironclad', 'Dawn'], font: 'Bebas Neue', size: 0.26, color: '#ffffff', spacing: 0.02, sub: 'One night to take the city back' },
    'the-last-lighthouse': { lines: ['The Last', 'Lighthouse'], font: 'Playfair Display', weight: 700, size: 0.12, color: '#f4efe4', upper: true, spacing: 0.06, sub: 'Keep the light burning' },
    'chroma-run': { lines: ['Chroma', 'Run!'], font: 'Bungee', size: 0.16, color: '#ffffff', stroke: '#6b5bff', spacing: 0.02, sub: 'Every colour counts', subColor: '#3a1a5e' },
    'red-planet-diaries': { lines: ['Red Planet', 'Diaries'], font: 'Oswald', weight: 700, size: 0.14, fill: [[0, '#fff1dc'], [1, '#ffb07a']], spacing: 0.05, sub: 'Life at 225 million km' },
    'paper-moon-cafe': { lines: ['Paper Moon', 'Café'], font: 'Pacifico', size: 0.13, color: '#fff3c9', upper: false, spacing: 0, sub: 'Open till the moon sets', glowColor: '#ff9ab8' },
    'wild-tide': { text: 'Wild Tide', font: 'Anton', size: 0.2, color: '#ffffff', spacing: 0.04, sub: 'The ocean has a memory' },
    'night-shift': { lines: ['Night', 'Shift'], font: 'Bebas Neue', size: 0.28, color: '#ffffff', spacing: 0.04, sub: 'The city never stops talking', glowColor: '#ff2a3d' },
  }

  window.renderArt = (slug, w, h, seed, withTitle) => {
    uid = 0
    const s = new Scene(w, h, seed)
    S[slug](s)
    if (withTitle) s.title(T[slug])
    return s.svg()
  }
  window.ART_SLUGS = Object.keys(S)
})()
