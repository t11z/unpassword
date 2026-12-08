// Renders unpassword's favicon, PNG brand assets and Marketplace screenshots into
// design/unpassword/ from the Deep Field glyph and tokens. Uses the Playwright Chromium from web/node_modules.
//
//   cd web && npm run build && cd .. && node scripts/render-brand-assets.mjs
//
// Set PLAYWRIGHT_CHROMIUM_PATH to use a preinstalled Chromium binary.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'design/unpassword/png');
const require = createRequire(join(ROOT, 'web/package.json'));
const { chromium } = require('@playwright/test');

// Every colour, font and component comes from Deep Field (@t11z/deepfield in web/), tint k.
const DF = join(ROOT, 'web/node_modules/@t11z/deepfield/dist');
const tokens = JSON.parse(readFileSync(join(DF, 'tokens.json'), 'utf8'));
const color = (name, theme) => tokens.color.tokens.find((t) => t.name === name).value[theme];
// Icons sit on white (Marketplace, Drive) and on Gmail's dark theme: the light-theme amber reads on both.
const ICON = color('tint-k', 'light');

const glyph = (file) => readFileSync(join(ROOT, 'design/deepfield', file), 'utf8');
// Fonts inlined as data URIs: pages rendered via setContent may not load file:// URLs.
const css = [
  readFileSync(join(DF, 'tokens.css'), 'utf8').replace(
    /url\("fonts\/([^"]+)"\)/g,
    (_, f) => `url('data:font/woff2;base64,${readFileSync(join(DF, 'fonts', f)).toString('base64')}')`,
  ),
  readFileSync(join(DF, 'bundle.css'), 'utf8'),
].join('\n');

function page(width, height, inner, canvas = false) {
  return `<!doctype html><html data-theme="dark" data-tint="k" data-register="stage"><head><style>${css}
    html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden}
    body{background:${canvas ? 'var(--void)' : 'transparent'}}
  </style></head><body${canvas ? ' class="ts-canvas" style="padding:0"' : ''}>${inner}</body></html>`;
}

const sized = (file, size, cls = '') =>
  glyph(file).replace('<svg ', `<svg ${cls ? `class="${cls}" ` : ''}width="${size}" height="${size}" `);

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
);
mkdirSync(OUT, { recursive: true });

async function shot(name, width, height, html) {
  const p = await browser.newPage({ viewport: { width, height } });
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(OUT, name), omitBackground: true });
  await p.close();
  console.log(`  ${name}`);
}

// Favicon: the small glyph in amber, light and dark from the tokens.
writeFileSync(
  join(ROOT, 'design/unpassword/favicon.svg'),
  glyph('mark-small.svg').replace(
    /(<svg[^>]*>)/,
    `$1<style>svg{color:${color('tint-k', 'light')}}@media (prefers-color-scheme:dark){svg{color:${color('tint-k', 'dark')}}}</style>`,
  ) + '\n',
);
console.log('  favicon.svg');

// Icons: amber glyph on a transparent background, as the Marketplace review requires.
for (const size of [16, 32, 48, 96, 128]) {
  const pad = Math.max(1, Math.round(size * 0.06));
  const inner = `<div style="width:${size}px;height:${size}px;color:${ICON};display:flex;align-items:center;justify-content:center">
    ${sized(size < 24 ? 'mark-small.svg' : 'mark.svg', size - 2 * pad)}</div>`;
  await shot(`icon-${size}.png`, size, size, page(size, size, inner));
}

// Marketplace card banner 220 × 140
await shot(
  'banner-220x140.png',
  220,
  140,
  page(
    220,
    140,
    `<div style="height:140px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-3)">
      ${sized('mark.svg', 56, 'ts-glyph')}
      <span class="ts-brand" style="font-size:16px">unpassword</span>
    </div>`,
    true,
  ),
);

// Social card 1200 × 630
await shot(
  'social-card.png',
  1200,
  630,
  page(
    1200,
    630,
    `<div style="height:630px;display:grid;grid-template-columns:1fr 300px;align-items:center;padding:0 80px">
      <div>
        <div class="ts-kicker" style="margin-bottom:var(--space-5);font-size:18px;line-height:24px">Open source · Zero knowledge</div>
        <div style="font:300 66px/1.1 var(--font-display);letter-spacing:-.015em;color:var(--ink);margin-bottom:var(--space-6)">Remove passwords<br>you already know.</div>
        <div style="font:400 26px/1.4 var(--font-body);color:var(--muted)">PDF · Office · ZIP, decrypted in your browser.</div>
      </div>
      <div style="display:flex;justify-content:center;border-left:1px solid var(--line);height:380px;align-items:center">
        ${sized('mark.svg', 220, 'ts-glyph')}
      </div>
    </div>`,
    true,
  ),
);

// Marketplace screenshots 1280 × 800 from the built web app (web/dist), English UI.
const dist = join(ROOT, 'web/dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.log('  (skipping screenshots: build web/ first)');
} else {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    let p = normalize(join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(dist)) return res.writeHead(403).end();
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
    if (!existsSync(p)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p));
  }).listen(0);
  const url = `http://localhost:${server.address().port}/`;
  const fixtures = join(ROOT, 'web/tests/fixtures');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US', colorScheme: 'dark' });
  const p = await ctx.newPage();
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(OUT, 'screenshot-1-pick.png') });
  await p.locator('#file').setInputFiles(join(fixtures, 'pdf/restricted-aes256.pdf'));
  await p.getByLabel('Current password').fill('user-Pässwort1');
  await p.getByLabel(/I am entitled/).check();
  await p.screenshot({ path: join(OUT, 'screenshot-2-password.png') });
  await p.getByRole('button', { name: 'Remove password protection' }).click();
  await p.getByText(/open password is removed/).waitFor();
  await p.screenshot({ path: join(OUT, 'screenshot-3-result.png') });
  console.log('  screenshot-1-pick.png, screenshot-2-password.png, screenshot-3-result.png');
  await ctx.close();
  server.close();
}

await browser.close();
console.log(`brand assets written to ${OUT}`);
