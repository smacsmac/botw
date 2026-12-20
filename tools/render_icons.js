// Render the PWA / Android launcher icons from the SVG emblem with headless Chromium.
// Usage: node tools/render_icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', 'www');
const glyph = fs.readFileSync(path.join(root, 'img/ui/glyph.svg'), 'utf8')
  .replace('<svg ', '<svg x="SIZE_X" y="SIZE_X" width="SIZE_W" height="SIZE_W" ');

function iconSvg(size, glyphRatio, rounded) {
  const w = Math.round(size * glyphRatio);
  const x = Math.round((size - w) / 2);
  const g = glyph.replace(/SIZE_X/g, x).replace(/SIZE_W/g, w);
  const r = rounded ? size * 0.22 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%">
      <stop offset="0" stop-color="#173740"/><stop offset=".6" stop-color="#0c1c22"/><stop offset="1" stop-color="#070f12"/>
    </radialGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="${size / 56}" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${size}" height="${size}" rx="${r}" fill="url(#bg)"/>
  <g filter="url(#glow)">${g}</g>
</svg>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const jobs = [
    ['img/app/icon-512.png', 512, 0.64, false],
    ['img/app/icon-192.png', 192, 0.64, false],
    ['img/app/maskable-512.png', 512, 0.52, false],
    ['../assets/icon-1024.png', 1024, 0.6, false],
  ];
  for (const [out, size, ratio, rounded] of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${iconSvg(size, ratio, rounded)}</body></html>`);
    await page.screenshot({ path: path.join(root, out), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    console.log('wrote', out);
  }
  // Also keep a standalone SVG of the full icon for Android asset generation.
  fs.writeFileSync(path.join(root, '../assets/icon.svg'), iconSvg(1024, 0.6, false));
  await browser.close();
})();
