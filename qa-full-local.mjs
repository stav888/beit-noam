import { chromium } from 'playwright-core';

const U = 'http://127.0.0.1:4599/beit-noam/';
const PAGES = [
  '',
  'collection/weekday/', 'collection/shabbat/', 'collection/simcha/',
  'sizes/', 'list/',
  ...['wk1', 'wk2', 'wk3', 'wk4', 'sh1', 'sh2', 'sh3', 'sh4', 'ev1', 'ev2', 'ev3', 'ev4'].map((id) => `dress/${id}/`),
];

const browser = await chromium.launch({ channel: 'chrome' });
const report = [];

async function visit(path, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 760, hasTouch: width < 760 });
  const errs = [];
  page.on('pageerror', (e) => errs.push('js: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errs.push('http ' + r.status() + ' ' + r.url()); });
  const res = await page.goto(U + path, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(path === '' ? 2600 : 900);
  const data = await page.evaluate(() => {
    const vis = (el) => el.offsetParent !== null && el.getBoundingClientRect().width > 0;
    const imgs = [...document.images].filter(vis).map((i) => ({ src: i.currentSrc.split('/').pop(), ok: i.naturalWidth > 0, alt: i.getAttribute('alt') }));
    const small = [...document.querySelectorAll('a, button, input, select, textarea, [role=radio]')]
      .filter(vis).map((el) => ({ t: (el.getAttribute('aria-label') || el.textContent || el.name || el.tagName).trim().slice(0, 28), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))
      .filter((b) => b.h < 39 || b.w < 39);
    return {
      title: document.title,
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()),
      h1Visible: [...document.querySelectorAll('h1')].filter(vis).length,
      overflowX: document.documentElement.scrollWidth - innerWidth,
      imgs,
      imgTotal: imgs.length,
      small,
      dupIds: (() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.entries(m).filter(([, n]) => n > 1).map(([k]) => k); })(),
      skip: !!document.querySelector('a.skip'),
      desc: document.querySelector('meta[name=description]')?.content || '',
      jsonld: document.querySelectorAll('script[type="application/ld+json"]').length,
      emptyAlt: imgs.filter((i) => i.alt === null).length,
      animated: document.querySelectorAll('[style*="transform"]').length,
    };
  });
  const out = { path: path || '(home)', width, status: res?.status(), ...data, errors: errs };
  await page.close();
  return out;
}

for (const width of [1440, 390]) {
  const height = width === 1440 ? 900 : 844;
  for (const p of PAGES) report.push(await visit(p, width, height));
}

// links from every page -> check status of unique internal targets
const home = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const hrefs = new Set();
for (const p of PAGES) {
  await home.goto(U + p, { waitUntil: 'domcontentloaded' });
  for (const h of await home.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')))) hrefs.add(h);
}
const links = [...hrefs].filter((h) => h.startsWith('/') || h.startsWith(U));
const linkStatus = {};
for (const h of links) {
  const url = h.startsWith('http') ? h : new URL(h, U).href;
  const r = await home.request.get(url);
  linkStatus[h] = r.status();
}
// unknown url should 404
const nf = await home.request.get(U + 'dress/nope/');
const nfStatus = nf.status();
await home.close();
await browser.close();

const bad = report.filter((r) => r.status !== 200 || r.errors.length || r.overflowX > 0 || r.imgs.some((i) => !i.ok) || !r.h1Visible || r.h1Visible > 1 || r.emptyAlt);
const fs = await import('node:fs');
fs.writeFileSync('qa/qa-full-local.json', JSON.stringify({
  summary: { tested: report.length, bad: bad.map((b) => ({ p: b.path, w: b.width, status: b.status, overflowX: b.overflowX, errors: b.errors, brokenImgs: b.imgs.filter((i) => !i.ok), h1: b.h1Visible, emptyAlt: b.emptyAlt })) },
  perPage: report.map((r) => ({ p: r.path, w: r.width, title: r.title, h1: r.h1, imgs: r.imgTotal, smallTargets: r.small.length, smallFirst: r.small.slice(0, 5), jsonld: r.jsonld, desc: r.desc.slice(0, 60), dupIds: r.dupIds, lang: r.lang, dir: r.dir, skip: r.skip })),
  linkStatus,
  notFoundStatus: nfStatus,
}, null, 1));
console.log('written');

