import { chromium } from 'playwright-core';
import fs from 'node:fs';

const U = 'http://127.0.0.1:4599/beit-noam/';
const b = await chromium.launch({ channel: 'chrome' });
const R = [];
const ok = (n, c, d) => R.push({ n, pass: !!c, d });

async function open(w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 760, hasTouch: w < 760 });
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push('js: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
  p.on('response', (r) => { if (r.status() >= 400) p.errs.push('http ' + r.status() + ' ' + r.url()); });
  return p;
}

// 1. tap targets < 40px, mobile
for (const path of ['', 'collection/weekday/', 'sizes/', 'list/', 'dress/wk1/']) {
  const p = await open(390, 844);
  await p.goto(U + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(path === '' ? 2300 : 600);
  const small = await p.evaluate(() =>
    [...document.querySelectorAll('a[href], button, input, [role=radio]')]
      .filter((e) => e.offsetParent || e.getClientRects().length)
      .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.name || e.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((x) => x.h > 0 && x.h < 40));
  ok(`tap targets @${path || 'home'}`, small.length === 0, small);
  await p.close();
}

// 2. .line contrast now that it has a background
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await open(w, h);
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2300);
  const res = [];
  for (const room of ['יום חול', 'שבת', 'שמחות']) {
    await p.getByRole('radio', { name: room, exact: true }).click();
    await p.waitForTimeout(1800);
    for (const light of ['בוקר', 'אור נרות', 'אור אולם']) {
      await p.getByRole('radio', { name: light }).click();
      await p.waitForTimeout(500);
      const box = await p.evaluate(() => { const e = document.querySelector('.line'); if (!e || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; });
      if (!box) { res.push({ room, light, hidden: true, worst: 99 }); continue; }
      const shot = await p.screenshot({ clip: box });
      const c = await p.evaluate(async (b64) => {
        const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, cv.width, cv.height).data;
        const lum = (rgb) => { const [r, g, bl] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
        const L = [];
        for (let i = 0; i < d.length; i += 4) L.push(lum([d[i], d[i + 1], d[i + 2]]));
        L.sort((a, bb) => a - bb);
        const ratio = (a, bb) => +(((Math.max(a, bb) + 0.05) / (Math.min(a, bb) + 0.05)).toFixed(2));
        return { bgMedian: ratio(1, L[Math.floor(L.length / 2)]), bgMin: ratio(1, L[L.length - 1]) };
      }, shot.toString('base64'));
      res.push({ room, light, ...c, worst: c.bgMedian });
    }
  }
  const worst = Math.min(...res.map((r) => r.worst));
  ok(`.line bg contrast @${w} (all 9 room/light)`, worst >= 4.5, { worst, res });
  await p.close();
}

// 3. collection banner contrast
for (const w of [1440, 390]) {
  const p = await open(w, w === 390 ? 844 : 900);
  const rows = [];
  for (const room of ['weekday', 'shabbat', 'simcha']) {
    await p.goto(U + 'collection/' + room + '/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    const box = await p.evaluate(() => { const e = document.querySelector('.banner > div'); const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; });
    const shot = await p.screenshot({ clip: box });
    const c = await p.evaluate(async (b64) => {
      const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, cv.width, cv.height).data;
      const lum = (rgb) => { const [r, g, bl] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
      const L = [];
      for (let i = 0; i < d.length; i += 4) L.push(lum([d[i], d[i + 1], d[i + 2]]));
      L.sort((a, bb) => a - bb);
      const fg = lum([47, 28, 42]);
      const ratio = (a, bb) => +(((Math.max(a, bb) + 0.05) / (Math.min(a, bb) + 0.05)).toFixed(2));
      return { worst: ratio(fg, L[L.length - 1]), min: ratio(fg, L[0]), median: ratio(fg, L[Math.floor(L.length / 2)]) };
    }, shot.toString('base64'));
    rows.push({ room, ...c });
  }
  ok(`banner contrast @${w}`, rows.every((r) => r.worst >= 4.5), rows);
  await p.close();
}

// 4. phone pattern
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
  const good = { '0501234567': await tryPhone('0501234567'), '050-123-4567': await tryPhone('050-123-4567'), '+972 50 123 4567': await tryPhone('+972 50 123 4567'), '02-5551234': await tryPhone('02-5551234') };
  const bad = { abc: await tryPhone('abc'), '12345': await tryPhone('12345'), '12': await tryPhone('12') };
  ok('phone pattern', Object.values(good).every(Boolean) && Object.values(bad).every((x) => !x), { good, bad });
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  await p.getByRole('button', { name: 'לראות מקרוב' }).click();
  await p.waitForTimeout(600);
  const scrollLock = await p.evaluate(() => getComputedStyle(document.body).overflow);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  await p.goto(U + 'dress/wk1/', { waitUntil: 'networkidle' });
  await p.getByRole('radio', { name: '38', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => ({ btn: [...document.querySelectorAll('button')].map((b) => b.textContent).find((t) => /רשימה/.test(t)), badge: document.querySelector('.bar .listlink b')?.textContent }));
  ok('add to list end state', /נוספה/.test(after.btn || '') && after.badge === '1', { after, scrollLock });
  await p.close();
}

// 5. size radio arrow keys, local
{
  const p = await open(1440, 900);
  await p.goto(U + 'dress/sh1/', { waitUntil: 'networkidle' });
  const seq = [];
  await p.getByRole('radio', { name: '38', exact: true }).focus();
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) {
    await p.keyboard.press(k);
    await p.waitForTimeout(150);
    seq.push(await p.evaluate(() => ({ f: document.activeElement?.textContent, checked: document.querySelector('[role=radio][aria-checked=true]')?.textContent })));
  }
  ok('size radio arrows move focus+value', seq.every((s) => s.f === s.checked) && new Set(seq.map((s) => s.f)).size >= 3, seq);
  const press = await p.evaluate(() => { const e = document.activeElement; e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; });
  await p.close();
}

// 6. demo disclaimer visible on short screens
for (const [w, h] of [[360, 560], [375, 553], [390, 664], [390, 844]]) {
  const p = await open(w, h);
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2300);
  const d = await p.evaluate(() => {
    const e = document.querySelector('.demo'); const r = e.getBoundingClientRect();
    const dock = document.querySelector('.dock').getBoundingClientRect();
    return { disp: getComputedStyle(e).display, h: Math.round(r.height), bottom: Math.round(r.bottom), inner: innerHeight, dockBottom: Math.round(dock.bottom), demoBottom: Math.round(r.bottom) };
  });
  ok(`demo visible ${w}x${h}`, d.disp !== 'none' && d.h >= 10 && d.demoBottom <= h + 1, d);
  await p.close();
}

// 7. no errors, no sideways scroll across pages
{
  const p = await open(390, 844);
  for (const path of ['', 'collection/simcha/', 'dress/ev4/', 'sizes/', 'list/', 'collection/shabbat/']) {
    await p.goto(U + path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(path === '' ? 2200 : 500);
    const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(`no sideways scroll @${path || 'home'}`, side <= 0, side);
  }
  ok('no js/console/http errors', p.errs.length === 0, p.errs.slice(0, 5));
  await p.close();
}

await b.close();
fs.writeFileSync('qa/qa-fixed.json', JSON.stringify(R, null, 1));
console.log('PASS', R.filter((x) => x.pass).length, '/', R.length);
R.filter((x) => !x.pass).forEach((x) => console.log('FAIL', x.n, JSON.stringify(x.d).slice(0, 900)));
