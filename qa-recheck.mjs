import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const U = 'http://127.0.0.1:4607/beit-noam/';
const b = await chromium.launch({ channel: 'chrome' });
const R = [];
const ok = (n, c, d) => R.push({ n, pass: !!c, d });

function contrast(fg, bg) {
  const lin = (c) => (c /= 255, c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  const a = L(fg), c = L(bg);
  return +(((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05)).toFixed(2));
}

async function open(w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 760, hasTouch: w < 760 });
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); });
  return p;
}

for (const [w, h, path] of [[1440, 900, ''], [390, 844, ''], [360, 560, ''], [375, 553, ''], [320, 568, ''], [1440, 900, 'collection/weekday/'], [390, 844, 'collection/shabbat/'], [1440, 900, 'dress/wk1/'], [390, 844, 'dress/wk1/'], [390, 844, 'sizes/'], [390, 844, 'list/']]) {
  const p = await open(w, h);
  await p.goto(U + path, { waitUntil: 'networkidle' });
  if (path === '') await p.waitForTimeout(1500);
  const data = await p.evaluate(() => {
    const vis = (e) => {
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const parse = (c) => {
      const m = c && c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const n = m[1].split(',').map((x) => parseFloat(x));
      return { rgb: n.slice(0, 3).map(Math.round), a: n.length > 3 ? n[3] : 1 };
    };
    const plate = (el) => {
      let e = el;
      while (e && e !== document.documentElement) {
        const bg = parse(getComputedStyle(e).backgroundColor);
        if (bg && bg.a >= 0.99) return { rgb: bg.rgb };
        e = e.parentElement;
      }
      return null;
    };
    const small = [...document.querySelectorAll('a[href], button, input, select, [role=radio]')]
      .filter(vis)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 32), w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((x) => x.w < 40 || x.h < 40);
    const line = document.querySelector('.line');
    const demo = document.querySelector('.demo');
    const banner = document.querySelector('.banner h1');
    const pack = (el) => {
      if (!el || !vis(el)) return null;
      const fg = parse(getComputedStyle(el).color);
      const bg = plate(el);
      const r = el.getBoundingClientRect();
      return { fg: fg && fg.rgb, bg: bg && bg.rgb, opaque: !!bg, bottom: Math.round(r.bottom), h: Math.round(r.height) };
    };
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      small,
      line: pack(line),
      demo: demo ? { disp: getComputedStyle(demo).display, bottom: Math.round(demo.getBoundingClientRect().bottom), h: Math.round(demo.getBoundingClientRect().height) } : null,
      link: !!document.querySelector('.under .textlink') && vis(document.querySelector('.under .textlink')),
      banner: pack(banner),
      rail: document.querySelector('.rail') ? Math.round(document.querySelector('.rail').getBoundingClientRect().height) : null
    };
  });
  if (data.line && data.line.fg && data.line.bg) data.line.ratio = contrast(data.line.fg, data.line.bg);
  if (data.banner && data.banner.fg && data.banner.bg) data.banner.ratio = contrast(data.banner.fg, data.banner.bg);
  const label = `${w}x${h} ${path || 'home'}`;
  ok(`no sideways ${label}`, data.overflow <= 1, data.overflow);
  ok(`tap ${label}`, data.small.length === 0, data.small);
  ok(`no errors ${label}`, p.errs.length === 0, p.errs.slice(0, 3));
  if (path === '') {
    ok(`line visible+contrast ${label}`, !!(data.line && data.line.opaque && data.line.ratio >= 4.5 && data.line.bottom <= h), data.line);
    ok(`demo on screen ${label}`, !!(data.demo && data.demo.disp !== 'none' && data.demo.h >= 8 && data.demo.bottom <= h + 1), data.demo);
    ok(`collection link ${label}`, data.link, data.link);
    ok(`rail has room ${label}`, data.rail >= 80, data.rail);
  }
  if (data.banner) ok(`banner contrast ${label}`, !!(data.banner.opaque && data.banner.ratio >= 4.5), data.banner);
  await p.close();
}

{
  const p = await open(1440, 900);
  await p.goto(U + 'list/', { waitUntil: 'networkidle' });
  const tryPhone = async (v) => {
    await p.getByLabel('שם').fill('בדיקה');
    await p.getByLabel('טלפון').fill(v);
    const valid = await p.evaluate(() => document.querySelector('form').checkValidity());
    await p.getByLabel('טלפון').fill('');
    return valid;
  };
  const good = {
    '0501234567': await tryPhone('0501234567'),
    '050-123-4567': await tryPhone('050-123-4567'),
    '+972 50 123 4567': await tryPhone('+972 50 123 4567'),
    '02-5551234': await tryPhone('02-5551234')
  };
  const bad = { abc: await tryPhone('abc'), '12345': await tryPhone('12345'), '12': await tryPhone('12'), '++++++++': await tryPhone('++++++++') };
  ok('phone', Object.values(good).every(Boolean) && Object.values(bad).every((x) => !x), { good, bad });
  await p.goto(U + 'dress/wk1/', { waitUntil: 'networkidle' });
  await p.getByRole('radio', { name: '40', exact: true }).focus();
  await p.keyboard.press('ArrowLeft');
  const moved = await p.evaluate(() => document.activeElement.textContent);
  ok('size arrow', moved === '42' || moved === '38', moved);
  await p.close();
}

{
  const p = await open(1440, 900);
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1800);
  await p.screenshot({ path: 'C:/Users/Stav/AppData/Local/Temp/noam-home-1440.png' });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'C:/Users/Stav/AppData/Local/Temp/noam-home-390.png' });
  await p.setViewportSize({ width: 360, height: 560 });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'C:/Users/Stav/AppData/Local/Temp/noam-home-360.png' });
  await p.close();
}

await b.close();
const failed = R.filter((r) => !r.pass);
writeFileSync('C:/Users/Stav/AppData/Local/Temp/noam-recheck.json', JSON.stringify({ failed: failed.length, total: R.length, R }, null, 2));
console.log(JSON.stringify({ failed: failed.length, total: R.length, bad: failed }, null, 2));
