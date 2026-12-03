// Renders the Side Mission Studio share image (1200x630) from the repo's own assets.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const [repo, out] = process.argv.slice(2);
const require = createRequire(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'x'));
const puppeteer = require('puppeteer-core');
const b64 = (p) => readFileSync(path.join(repo, p)).toString('base64');
const font = b64('assets/fonts/outfit.woff2'), fontBold = b64('assets/fonts/outfit-bold.woff2'), contours = b64('assets/contours.svg');
const html = `<!doctype html><html><head><style>
@font-face{font-family:Outfit;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}
@font-face{font-family:OutfitLogo;src:url(data:font/woff2;base64,${fontBold}) format("woff2");font-weight:700}
:root{--bg:#2a2620;--cream:#f1eee7;--ink:#1d1c19;--cord:#1d7d78;--glow:#4fc1b8;--gray:#bdb8ad}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:var(--bg);font-family:Outfit,sans-serif;color:var(--cream);position:relative}
.g{position:absolute;border-radius:50%;opacity:.38}
.g1{width:900px;height:900px;left:-380px;top:-460px;background:radial-gradient(closest-side,#1d7d78,transparent)}
.g2{width:900px;height:900px;right:-420px;bottom:-480px;background:radial-gradient(closest-side,#b4472d,transparent)}
.c{position:absolute;inset:0;background:url(data:image/svg+xml;base64,${contours}) center/cover no-repeat;opacity:.09}
.wrap{position:absolute;inset:0;display:grid;grid-template-columns:400px 1fr;gap:64px;align-items:center;padding:0 80px}
svg{width:400px;height:400px;display:block;overflow:visible}
svg text{font-family:OutfitLogo,Outfit;font-weight:700;fill:var(--ink)}
.cable,.body,.line{fill:none;stroke:var(--cord);stroke-linecap:round;stroke-linejoin:round}
.cable,.body{stroke-width:6.5}.line{stroke-width:4.8}.wheel{fill:var(--cord)}
.orbit{fill:none;stroke:var(--glow);stroke-width:2.5;stroke-dasharray:2 14;stroke-linecap:round;opacity:.7}
h1{font-size:58px;line-height:1.04;font-weight:700;letter-spacing:-.025em;text-wrap:balance}
h1 .dim{color:var(--gray);opacity:.75}
p{margin-top:22px;font-size:26px;color:var(--gray);line-height:1.35}
.url{margin-top:44px;font-size:21px;font-weight:500;color:var(--glow)}
</style></head><body>
<div class="g g1"></div><div class="g g2"></div><div class="c"></div>
<div class="wrap">
<svg viewBox="0 0 600 600" aria-hidden="true">
 <circle class="orbit" cx="300" cy="300" r="300"/>
 <circle cx="300" cy="300" r="284" fill="#f1eee7"/>
 <g transform="translate(37,70) scale(0.52)">
  <path class="cable" d="M70,132 C170,124 270,128 345,120 C375,116 393,98 405,74 L417,50 L430,66 L448,40 L636,40 L655,72 C663,86 674,88 684,79 C693,70 700,56 711,57 C723,58 726,80 737,96 C762,128 812,128 858,124"/>
  <g transform="translate(858 124)"><rect class="body" x="0" y="-25" width="84" height="50" rx="25"/><path class="line" d="M0,0 H30"/><path class="line" d="M34,-23 C42,-12 42,12 34,23"/><rect class="wheel" x="10" y="-5" width="14" height="10" rx="5"/></g>
 </g>
 <text x="300" y="250" text-anchor="middle" font-size="112">Side</text>
 <text x="300" y="365" text-anchor="middle" font-size="112">Mission</text>
 <text x="300" y="480" text-anchor="middle" font-size="112">Studio</text>
</svg>
<div>
 <h1><span class="dim">I automate</span> the boring admin <span class="dim">and make</span> videos that sell</h1>
 <p>Smarter systems. Less busywork.<br>Based in South Africa, working anywhere.</p>
 <div class="url">sidemissionstudio.co.za</div>
</div></div></body></html>`;
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p)=>{try{readFileSync(p,{flag:'r'});return true}catch{return false}});
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
console.log('fonts:', await page.evaluate(() => [...document.fonts].map(f => f.family + ':' + f.status).join(', ')));
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log('wrote', out);
