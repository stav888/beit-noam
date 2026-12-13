import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const b64 = (f) => fs.readFileSync(path.join('public/assets', f + '.webp')).toString('base64');
const dresses = ['sh1', 'wk1', 'ev3'].map(b64);
const font = fs.readFileSync('out/_next/static/media/69f57dd9cdb7b559-s.p.1o88h9hhck-f8.woff2').toString('base64');
const body = fs.readFileSync('out/_next/static/media/f595011b4d8c1509-s.p.0xw0t0hr1xcps.woff2').toString('base64');

const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:FR;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:700}
@font-face{font-family:AS;src:url(data:font/woff2;base64,${body}) format("woff2");font-weight:400}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:AS,sans-serif;color:#2f1c2a;
background:radial-gradient(1200px 700px at 18% 30%, #fffcf7 0%, #f6f0e7 55%, #eadfce 100%)}
.card{position:relative;width:1200px;height:630px;display:flex;align-items:center;justify-content:space-between;padding:0 70px}
.dresses{display:flex;align-items:flex-end;gap:-10px;height:520px;width:560px;position:relative}
.dresses img{width:210px;height:470px;object-fit:contain;filter:drop-shadow(0 18px 24px rgba(47,28,42,.22))}
.dresses img:nth-child(1){transform:rotate(-4deg) translateY(14px);margin-left:-26px}
.dresses img:nth-child(2){transform:rotate(1deg) translateY(-8px);z-index:2}
.dresses img:nth-child(3){transform:rotate(4deg) translateY(16px);margin-right:-26px}
.copy{width:520px;text-align:right;display:flex;flex-direction:column;align-items:flex-start;gap:14px}
.eyebrow{font-size:21px;letter-spacing:.16em;color:#6b2d55}
h1{font:700 96px/1 FR,serif;color:#2f1c2a}
.rule{width:96px;height:3px;background:#6b2d55;border-radius:2px}
.line{font-size:30px;color:#5b4553}
.note{font-size:18px;color:#5b4553;margin-top:8px}
</style></head><body><div class="card">
<div class="copy-placeholder" style="display:none"></div><div class="dresses"><img src="data:image/webp;base64,${dresses[0]}"><img src="data:image/webp;base64,${dresses[1]}"><img src="data:image/webp;base64,${dresses[2]}"></div>
<div class="copy"><div class="eyebrow">בוטיק לשמלות צנועות</div><h1>בית נועם</h1><div class="rule"></div>
<div class="line">יום חול · שבת · שמחות</div>
<div class="note">אתר הדגמה · התמונות נוצרו בבינה מלאכותית</div></div>
</div></body></html>`;

fs.writeFileSync('qa/og.html', html);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.goto(pathToFileURL(path.join(process.cwd(), 'qa/og.html')).href, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(500);
const layout = await p.evaluate(() => {
  const q = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  return { h1: q('h1'), copy: q('.copy'), dresses: q('.dresses'), note: q('.note'), overflowY: document.querySelector('.copy').scrollHeight - document.querySelector('.copy').clientHeight, font: getComputedStyle(document.querySelector('h1')).fontFamily, loaded: document.fonts.check('700 96px FR') };
});
console.log(JSON.stringify(layout));
await p.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 88 });
await b.close();
console.log('written');

