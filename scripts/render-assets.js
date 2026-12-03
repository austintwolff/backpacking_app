// Renders the SVG sources in assets/source to the PNGs used by app.json and the screens.
// Run from the project root with Playwright available: node scripts/render-assets.js .
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = process.argv[2];
const svg = (n) => fs.readFileSync(path.join(root, 'assets/source', n), 'utf8');
(async () => {
  const browser = await chromium.launch();
  const render = async (html, w, h, out, transparent = false) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0;${transparent ? 'background:transparent' : ''}}svg{display:block}</style>${html}`);
    await page.screenshot({ path: path.join(root, out), omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
    await page.close();
  };
  const sized = (s, w, h, extra = '') => s.replace('<svg ', `<svg width="${w}" height="${h}" ${extra} `);
  const logo = svg('logo.svg'), scene = svg('scene.svg');
  // App icon: full-bleed square, the OS rounds the corners.
  await render(sized(logo, 1024, 1024), 1024, 1024, 'assets/images/icon.png');
  // Android adaptive foreground: artwork inside the central safe zone of a transparent square.
  await render(`<div style="width:1024px;height:1024px;display:flex;align-items:center;justify-content:center">${sized(logo, 1024, 1024)}</div>`, 1024, 1024, 'assets/images/android-icon-foreground.png');
  // Rounded mark for the splash screen, favicon and in-app use.
  const rounded = (px) => `<div style="width:${px}px;height:${px}px;border-radius:${px * 0.225}px;overflow:hidden">${sized(logo, px, px)}</div>`;
  await render(rounded(512), 512, 512, 'assets/images/splash-icon.png', true);
  await render(rounded(96), 96, 96, 'assets/images/favicon.png', true);
  for (const [scale, suffix] of [[1, ''], [2, '@2x'], [3, '@3x']]) {
    await render(sized(scene, 320 * scale, 180 * scale), 320 * scale, 180 * scale, `assets/images/scene${suffix}.png`, true);
  }
  await browser.close();
  console.log('rendered');
})();
