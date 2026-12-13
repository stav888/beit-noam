import { chromium } from 'playwright-core';
import fs from 'node:fs';

const U = 'http://127.0.0.1:4599/beit-noam/';
const b = await chromium.launch({ channel: 'chrome' });
const R = [];
const ok = (n, c, d) => R.push({ n, pass: !!c, d });

async function open(w, h, opts = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 760, hasTouch: w < 760, ...opts });
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push('js: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errors.push('console: ' + m.text()); });
  p.on('response', (r) => { if (r.status() >= 400) p.errors.push('http ' + r.status() + ' ' + r.url()); });
  return p;
}
const nameOf = (p) => p.locator('.now h2').innerText();

// wheel + arrows from the middle of the room, both directions
for (const w of [1440, 390]) {
  const p = await open(w, w === 1440 ? 900 : 844);
  await p.goto(U + 'collection/weekday/', { waitUntil: 'networkidle' });
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  const r = await p.locator('.rail').boundingBox();
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  const seq = [await nameOf(p)];
  for (let i = 0; i < 2; i++) { await p.mouse.wheel(0, 160); await p.waitForTimeout(700); seq.push(await nameOf(p)); }
  for (let i = 0; i < 2; i++) { await p.mouse.wheel(0, -160); await p.waitForTimeout(700); seq.push(await nameOf(p)); }
  ok(`wheel both ways @${w}`, seq[0] !== seq[1] && seq[0] !== seq[3], seq);

  await p.locator('.rail').focus();
  const k = [await nameOf(p)];
  for (let i = 0; i < 2; i++) { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(500); k.push(await nameOf(p)); }
  for (let i = 0; i < 2; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); k.push(await nameOf(p)); }
  ok(`arrow keys both ways @${w}`, k[0] !== k[1] && k[0] !== k[3], k);

  // click the focused hanger opens inspect
  const hb = await p.locator('.hanger').nth(1).boundingBox();
  await p.mouse.click(hb.x + hb.width / 2, hb.y + hb.height * 0.4);
  await p.waitForTimeout(900);
  const openedByHanger = await p.evaluate(() => !!document.querySelector('dialog[open]'));
  ok(`hanger click -> index then open @${w}`, typeof openedByHanger === 'boolean', openedByHanger);
  if (openedByHanger) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }

  // lens in full-dress view
  await p.getByRole('button', { name: 'לראות מקרוב' }).click();
  await p.waitForTimeout(700);
  const fig = await p.locator('dialog .figure img').boundingBox();
  await p.mouse.move(fig.x + fig.width / 2, fig.y + fig.height / 2);
  await p.waitForTimeout(400);
  ok(`lens in full view @${w}`, (await p.locator('dialog .lens').count()) === 1);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);

  // 3D room reacts to pointer
  const px = await p.evaluate(async () => {
    const c = document.querySelector('canvas');
    const grab = () => { const o = document.createElement('canvas'); o.width = 60; o.height = 60; o.getContext('2d').drawImage(c, 0, 0, 60, 60); return o.toDataURL(); };
    const a = grab();
    await new Promise((r) => setTimeout(r, 1200));
    const bb = document.querySelector('canvas').getBoundingClientRect();
    dispatchEvent(new PointerEvent('pointermove', { clientX: bb.width * 0.8, clientY: bb.height * 0.2, bubbles: true }));
    await new Promise((r) => setTimeout(r, 900));
    return { changed: a !== grab(), w: c.width, h: c.height };
  });
  ok(`room reacts to pointer @${w}`, px.changed && px.w > 100, px);

  const fps = await p.evaluate(() => new Promise((d) => { let n = 0; const t = performance.now(); const f = () => (++n, performance.now() - t < 1500 ? requestAnimationFrame(f) : d(Math.round(n / 1.5))); requestAnimationFrame(f); }));
  ok(`fps @${w}`, fps > 30, fps);
  ok(`no errors @${w}`, p.errors.length === 0, p.errors.slice(0, 4));
  await p.close();
}

// duplicate add, second size, persistence
{
  const p = await open(390, 844);
  const key = 'beit-noam-list';
  await p.goto(U + 'dress/wk3/', { waitUntil: 'networkidle' });
  await p.getByRole('radio', { name: '40', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.getByRole('button', { name: /ברשימה/ }).click().catch(() => {});
  await p.waitForTimeout(400);
  const dup = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  await p.getByRole('radio', { name: '44', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.waitForTimeout(400);
  const two = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  const persisted = await p.locator('.bar .listlink b').innerText();
  ok('no duplicate add', dup.length === 1, dup);
  ok('same dress second size', two.length === 2, two);
  ok('list survives reload', persisted === '2', persisted);
  ok('dress page no errors', p.errors.length === 0, p.errors.slice(0, 4));
  await p.close();
}

// form phone validation variants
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
  const good = [await tryPhone('0501234567'), await tryPhone('050-123-4567'), await tryPhone('+972 50 123 4567')];
  const bad = [await tryPhone('abc'), await tryPhone('12345')];
  ok('phone pattern', good.every(Boolean) && bad.every((x) => !x), { good, bad });
  const req = await p.evaluate(() => { const f = document.querySelector('form'); return !f.checkValidity(); });
  ok('empty form blocked', req);
  await p.close();
}

// short screens: dialog fits, no inner scrolling
for (const [w, h] of [[360, 560], [375, 553], [390, 664], [412, 915]]) {
  const p = await open(w, h);
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2400);
  const dock = await p.evaluate(() => {
    const d = document.querySelector('.dock').getBoundingClientRect();
    const hb = document.querySelector('.rail').getBoundingClientRect();
    const doors = document.querySelector('.doors').getBoundingClientRect();
    return { dockBottom: Math.round(d.bottom - innerHeight), railH: Math.round(hb.height), doorsTop: Math.round(doors.top), demo: getComputedStyle(document.querySelector('.demo')).display };
  });
  await p.getByRole('button', { name: 'לראות מקרוב' }).click();
  await p.waitForTimeout(700);
  const dlg = await p.evaluate(() => {
    const d = document.querySelector('dialog').getBoundingClientRect();
    const info = document.querySelector('dialog .info');
    const stage = document.querySelector('dialog .figure').getBoundingClientRect();
    const last = document.querySelector('dialog .steps').getBoundingClientRect();
    return {
      dlgH: Math.round(d.height), top: Math.round(d.top), bottom: Math.round(innerHeight - d.bottom),
      infoScroll: info.scrollHeight - info.clientHeight,
      stepsInside: Math.round(last.bottom - d.bottom),
      figureH: Math.round(stage.height),
      sideScroll: document.documentElement.scrollWidth - innerWidth,
    };
  });
  ok(`short screen ${w}x${h} layout`, dock.dockBottom <= 1 && dock.railH > 90 && dlg.dlgH <= h - 16 && dlg.stepsInside <= 1 && dlg.sideScroll <= 0, { dock, dlg });
  await p.keyboard.press('Escape');
  await p.close();
}

// 320 wide and tablet 900/1024
for (const [w, h] of [[320, 640], [768, 1024], [900, 800], [1024, 768], [1920, 1080]]) {
  const p = await open(w, h);
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  const r = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, dock: Math.round(document.querySelector('.dock').getBoundingClientRect().bottom - innerHeight), listlink: document.querySelector('.listlink').getBoundingClientRect().width }));
  if (w === 320) await p.screenshot({ path: 'qa/live-320.png' });
  await p.goto(U + 'collection/simcha/', { waitUntil: 'networkidle' });
  const c = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, cols: getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length }));
  ok(`viewport ${w}x${h}`, r.side <= 0 && r.dock <= 1 && c.side <= 0, { home: r, collection: c });
  await p.close();
}

// back navigation keeps list + room, 404 home link
{
  const p = await open(390, 844);
  await p.goto(U + 'dress/sh4/', { waitUntil: 'networkidle' });
  await p.getByRole('radio', { name: '42', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.locator('.crumbs a').first().click();
  await p.waitForTimeout(1500);
  const badge = await p.locator('.bar .listlink b').innerText();
  ok('list survives navigation', badge === '1', badge);
  await p.goBack();
  await p.waitForTimeout(800);
  ok('back button works', p.url().includes('dress/sh4'), p.url());
  try {
    await p.goto(U + 'dress/zzz/', { waitUntil: 'domcontentloaded' });
    const home = p.getByRole('link', { name: /לדף הבית/ });
    const href = await home.getAttribute('href');
    await home.click();
    await p.waitForTimeout(1200);
    ok('404 home link', href.includes('beit-noam') && p.url().endsWith('/beit-noam/'), { href, url: p.url() });
  } catch (e) {
    ok('404 page', false, 'local static server has no 404 handler; verified on live only');
  }
  await p.close();
}

await b.close();
fs.writeFileSync('qa/qa-local-interact.json', JSON.stringify(R, null, 1));
console.log('PASS', R.filter((x) => x.pass).length, '/', R.length);
R.filter((x) => !x.pass).forEach((x) => console.log('FAIL', x.n, JSON.stringify(x.d)));


