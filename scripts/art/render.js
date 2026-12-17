/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const FS = path.join(__dirname, 'node_modules/@fontsource');
const faces = [
  ['Cinzel','cinzel',700],['Orbitron','orbitron',900],['Fredoka','fredoka',700],['Cinzel Decorative','cinzel-decorative',700],
  ['Righteous','righteous',400],['Playfair Display','playfair-display',700],['Playfair Display','playfair-display',900,'italic'],
  ['Comfortaa','comfortaa',700],['Monoton','monoton',400],['Bebas Neue','bebas-neue',400],['Bungee','bungee',400],
  ['Oswald','oswald',700],['Pacifico','pacifico',400],['Anton','anton',400],['Inter','inter',600],['Inter','inter',700],
];
const css = faces.map(([fam,pkg,w,st='normal']) => {
  const file = path.join(FS, pkg, 'files', `${pkg}-latin-${w}-${st}.woff2`);
  if (!fs.existsSync(file)) throw new Error('missing '+file);
  return `@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')}) format('woff2');}`;
}).join('\n');
const OUT = process.argv[2];
const jobs = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.setContent(`<html><head><style>${css} body{margin:0;background:#000} svg{display:block}</style></head><body><div id="stage"></div><div style="font-family:Cinzel;font-weight:700">.</div></body></html>`);
  await p.addScriptTag({ path: path.join(__dirname, 'art.js') });
  await p.evaluate(async (fams) => { await Promise.all(fams.map(([f,w,st]) => document.fonts.load(`${st||'normal'} ${w} 40px "${f}"`))); }, faces.map(f=>[f[0],f[2],f[3]]));
  for (const j of jobs) {
    await p.setViewportSize({ width: j.w, height: j.h });
    await p.evaluate((j) => {
      const st = document.getElementById('stage');
      st.innerHTML = window.renderArt(j.slug, j.w, j.h, j.seed, j.title);
      st.querySelectorAll('text[data-fit]').forEach((t) => {
        const max = Number(t.getAttribute('data-fit'));
        let fs = Number(t.getAttribute('font-size'));
        let guard = 0;
        while (t.getComputedTextLength() > max && guard++ < 80) { fs *= 0.96; t.setAttribute('font-size', fs); t.setAttribute('letter-spacing', fs * 0.02); }
      });
    }, j);
    await p.waitForTimeout(50);
    await p.locator('#stage svg').screenshot({ path: path.join(OUT, j.out), type: 'jpeg', quality: j.q || 84 });
    process.stdout.write('.');
  }
  await b.close(); console.log(' done');
})().catch(e => { console.error(e); process.exit(1); });
