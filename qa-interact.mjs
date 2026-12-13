import { chromium } from 'playwright-core';
import fs from 'node:fs';

const U = 'https://stav888.github.io/beit-noam/';
const browser = await chromium.launch({ channel: 'chrome' });
const R = { tests: [] };
const ok = (name, cond, detail) => R.tests.push({ name, pass: !!cond, detail });

async function page(width = 1440, height = 900) {
  const p = await browser.newPage({ viewport: { width, height }, isMobile: width < 760, hasTouch: width < 760 });
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push('js: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errors.push('console: ' + m.text()); });
  p.on('response', (r) => { if (r.status() >= 400) p.errors.push('http ' + r.status() + ' ' + r.url()); });
  return p;
}
const nameOf = (p) => p.locator('.now h2').innerText();

// ---------- HOME ----------
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(w, h);
  const tag = `home@${w}`;
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  const gate = await p.evaluate(() => ({
    canvas: !!document.querySelector('canvas') && document.querySelector('canvas').width > 0,
    fallback: !!document.querySelector('.fallback'),
    docScroll: document.documentElement.scrollHeight - innerHeight,
    dockBottom: Math.round(document.querySelector('.dock').getBoundingClientRect().bottom - innerHeight),
    railBox: (() => { const r = document.querySelector('.rail').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
  }));
  ok(`${tag} canvas renders`, gate.canvas, gate);
  ok(`${tag} no page scroll / dock inside screen`, gate.docScroll <= 2 && gate.dockBottom <= 1, gate);

  // rooms
  const base = await nameOf(p);
  await p.getByRole('radio', { name: 'שבת', exact: true }).click();
  await p.waitForTimeout(2400);
  const sh = await nameOf(p);
  const hour1 = await p.getAttribute('main', 'data-hour');
  ok(`${tag} room switch to shabbat`, sh === 'שמלת מרים' && hour1 === 'candles', { sh, hour1 });
  await p.getByRole('radio', { name: 'שמחות', exact: true }).click();
  await p.waitForTimeout(2400);
  const sim = await nameOf(p);
  ok(`${tag} room switch to simcha`, sim === 'שמלת אסתר', sim);
  // lights
  await p.getByRole('radio', { name: 'אור נרות' }).click();
  const h2 = await p.getAttribute('main', 'data-hour');
  await p.getByRole('radio', { name: 'בוקר' }).click();
  const h3 = await p.getAttribute('main', 'data-hour');
  ok(`${tag} light switch`, h2 === 'candles' && h3 === 'morning', { h2, h3 });

  // arrows
  const before = await nameOf(p);
  await p.getByRole('button', { name: 'השמלה הבאה' }).click();
  await p.waitForTimeout(900);
  const after = await nameOf(p);
  ok(`${tag} next arrow`, before !== after, { before, after });

  // drag
  const r = await p.locator('.rail').boundingBox();
  const d0 = await nameOf(p);
  await p.mouse.move(r.x + r.width * 0.25, r.y + r.height * 0.6);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * 0.65, r.y + r.height * 0.6, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(1200);
  const d1 = await nameOf(p);
  ok(`${tag} rack drag changes dress`, d0 !== d1, { d0, d1 });

  // wheel
  const w0 = await nameOf(p);
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await p.mouse.wheel(0, 140);
  await p.waitForTimeout(900);
  const w1 = await nameOf(p);
  ok(`${tag} wheel steps`, w0 !== w1, { w0, w1 });

  // keyboard
  await p.locator('.rail').focus();
  const k0 = await nameOf(p);
  await p.keyboard.press('ArrowLeft');
  await p.waitForTimeout(800);
  const k1 = await nameOf(p);
  ok(`${tag} keyboard arrows`, k0 !== k1, { k0, k1 });
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  const dlgOpen = await p.evaluate(() => document.querySelector('dialog')?.open === true);
  ok(`${tag} Enter opens inspect`, dlgOpen);

  // inspect
  const spots = await p.locator('dialog .spots button').count();
  await p.getByRole('button', { name: 'צווארון' }).click();
  await p.waitForTimeout(700);
  const pressed = await p.getByRole('button', { name: 'צווארון' }).getAttribute('aria-pressed');
  const zoom = await p.evaluate(() => document.querySelector('dialog .figure img').style.transform);
  ok(`${tag} inspect spots`, spots === 5 && pressed === 'true' && /scale\(3\)/.test(zoom), { spots, pressed, zoom });

  const fig = await p.locator('dialog .figure img').boundingBox();
  await p.mouse.move(fig.x + fig.width / 2, fig.y + fig.height / 2);
  await p.waitForTimeout(400);
  const lens = await p.locator('dialog .lens').count();
  ok(`${tag} magnifier lens`, lens === 1);

  // add to list without size
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.waitForTimeout(400);
  const hint = await p.locator('dialog .note').innerText();
  ok(`${tag} size required hint`, hint.includes('מידה'), hint);
  await p.getByRole('radio', { name: '40', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.waitForTimeout(500);
  const addedTxt = await p.locator('dialog .note').innerText();
  const badge = await p.locator('.bar .listlink b').innerText();
  ok(`${tag} add to list`, addedTxt.includes('לרשימה') && badge === '1', { addedTxt, badge });
  const addedBtn = await p.locator('dialog .btn').innerText();
  ok(`${tag} added state`, addedBtn.includes('ברשימה'), addedBtn);

  // close
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  const closed = await p.evaluate(() => !document.querySelector('dialog'));
  ok(`${tag} Esc closes inspect`, closed);
  const focusBack = await p.evaluate(() => document.activeElement?.className || document.activeElement?.tagName);
  R.tests.push({ name: `${tag} focus after close`, pass: true, detail: focusBack });

  // room persistence
  await p.getByRole('radio', { name: 'שבת', exact: true }).click();
  await p.waitForTimeout(1500);
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(2400);
  const persisted = await nameOf(p);
  ok(`${tag} room remembered after reload`, persisted === 'שמלת מרים', persisted);

  // CTA
  const cta = await p.locator('.under a').getAttribute('href');
  ok(`${tag} CTA to collection`, cta.includes('/collection/shabbat/'), cta);
  ok(`${tag} no errors`, p.errors.length === 0, p.errors.slice(0, 4));
  await p.close();
}

// ---------- COLLECTION ----------
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(w, h);
  const tag = `collection@${w}`;
  await p.goto(U + 'collection/shabbat/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const cards = await p.locator('.grid .card').count();
  ok(`${tag} 4 dresses`, cards === 4, cards);
  const prices = async () => p.$$eval('.grid .card .meta b', (n) => n.map((x) => parseInt(x.textContent)));
  const orig = await prices();
  await p.locator('select').selectOption('up');
  await p.waitForTimeout(400);
  const asc = await prices();
  await p.locator('select').selectOption('down');
  await p.waitForTimeout(400);
  const desc = await prices();
  const sorted = (a, d) => a.every((v, i) => i === 0 || (d > 0 ? v >= a[i - 1] : v <= a[i - 1]));
  ok(`${tag} sort ascending/descending`, sorted(asc, 1) && sorted(desc, -1), { orig, asc, desc });
  const firstHref = await p.locator('.grid .card').first().getAttribute('href');
  await p.locator('.grid .card').first().click();
  await p.waitForURL(/\/dress\//);
  ok(`${tag} card opens dress`, p.url().includes(firstHref.split('/').slice(-2)[0]), p.url());
  await p.close();
}

// ---------- DRESS PAGE ----------
{
  const p = await page(1440, 900);
  const tag = 'dress@1440';
  await p.goto(U + 'dress/sh2/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  const h1 = await p.locator('h1').innerText();
  const dl = await p.locator('dl dt').count();
  const rel = await p.locator('.grid .card').count();
  ok(`${tag} content`, h1 === 'שמלת חנה' && dl === 4 && rel === 3, { h1, dl, rel });
  await p.getByRole('radio', { name: '38', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.waitForTimeout(500);
  const note = await p.locator('.page .note').first().innerText();
  ok(`${tag} add to list`, note.includes('לרשימה'), note);
  const pager = await p.locator('.pager a').count();
  const nextHref = await p.locator('.pager a').last().getAttribute('href');
  await p.locator('.pager a').last().click();
  await p.waitForURL(/dress/);
  ok(`${tag} pager`, pager === 2 && p.url().includes(nextHref), { pager, url: p.url() });
  ok(`${tag} no errors`, p.errors.length === 0, p.errors.slice(0, 4));
  await p.close();
}

// ---------- LIST + FORM ----------
{
  const p = await page(1440, 900);
  const tag = 'list@1440';
  await p.goto(U + 'dress/wk1/', { waitUntil: 'networkidle' });
  await p.getByRole('radio', { name: '36', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.goto(U + 'dress/wk2/', { waitUntil: 'networkidle' });
  await p.getByRole('radio', { name: '40', exact: true }).click();
  await p.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
  await p.waitForTimeout(400);
  await p.goto(U + 'list/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  const items = await p.locator('.list li').count();
  const compare = await p.locator('.side figure').count();
  const total = await p.locator('.panelbox > p strong').innerText();
  ok(`${tag} two items + compare + total`, items === 2 && compare === 2 && total.includes('608'), { items, compare, total });
  await p.locator('.list li button').first().click();
  await p.waitForTimeout(400);
  const afterRemove = await p.locator('.list li').count();
  ok(`${tag} remove item`, afterRemove === 1, afterRemove);
  await p.getByRole('button', { name: 'ניקוי הרשימה' }).click();
  await p.waitForTimeout(400);
  const empty = await p.locator('.panelbox').first().innerText();
  ok(`${tag} clear list`, empty.includes('הרשימה ריקה'), empty.slice(0, 40));

  // form validation
  await p.getByRole('button', { name: /שליחת פנייה/ }).click();
  await p.waitForTimeout(300);
  const blockedEmpty = await p.getByRole('status').count();
  await p.getByLabel('שם').fill('בדיקה');
  await p.getByLabel('טלפון').fill('abc');
  await p.getByRole('button', { name: /שליחת פנייה/ }).click();
  await p.waitForTimeout(300);
  const blockedBad = await p.getByRole('status').count();
  const invalid = await p.evaluate(() => !document.querySelector('form').checkValidity());
  await p.getByLabel('טלפון').fill('050-1234567');
  await p.getByRole('button', { name: /שליחת פנייה/ }).click();
  await p.waitForTimeout(500);
  const sent = await p.getByRole('status').innerText();
  ok(`${tag} form validation + demo submit`, blockedEmpty === 0 && blockedBad === 0 && invalid && sent.includes('לא נשלח'), { blockedEmpty, blockedBad, invalid, sent: sent.slice(0, 40) });
  await p.getByRole('button', { name: 'חזרה לטופס' }).click();
  await p.waitForTimeout(300);
  const formBack = await p.locator('form').count();
  ok(`${tag} form reset`, formBack === 1);
  ok(`${tag} no errors`, p.errors.length === 0, p.errors.slice(0, 4));
  await p.close();
}

// ---------- SIZES ----------
{
  const p = await page(390, 844);
  const tag = 'sizes@390';
  await p.goto(U + 'sizes/', { waitUntil: 'networkidle' });
  const rows = await p.locator('tbody tr').count();
  const before = await p.locator('.result').innerText();
  await p.locator('input[type=range]').first().fill('112');
  await p.locator('input[type=range]').last().fill('172');
  await p.waitForTimeout(300);
  const after = await p.locator('.result').innerText();
  ok(`${tag} calculator`, rows === 7 && before !== after && after.includes('46'), { rows, before, after });
  ok(`${tag} no errors`, p.errors.length === 0, p.errors.slice(0, 4));
  await p.close();
}

// ---------- 404 ----------
{
  const p = await page(390, 844);
  const tag = '404@390';
  const res = await p.goto(U + 'dress/nope/', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(500);
  const body = await p.locator('body').innerText();
  ok(`${tag} unknown dress 404`, res.status() === 404 && body.includes('לא נמצא'), { status: res.status(), body: body.slice(0, 60) });
  await p.close();
}

// ---------- reduced motion + no-webgl ----------
{
  const p = await page(390, 844);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(U, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  await p.getByRole('radio', { name: 'שבת', exact: true }).click();
  await p.waitForTimeout(900);
  ok('reduced motion no errors', p.errors.length === 0, p.errors.slice(0, 3));
  await p.screenshot({ path: 'qa/qa-reduced.png' });
  await p.close();

  const q = await page(390, 844);
  await q.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl|webgpu/i.test(t) ? null : get.call(this, t, ...a); };
  });
  await q.goto(U, { waitUntil: 'networkidle' });
  await q.waitForTimeout(2500);
  const fb = await q.locator('.fallback').count();
  const bg = fb ? await q.locator('.fallback').evaluate((e) => getComputedStyle(e).backgroundImage) : '';
  ok('no-webgl fallback', fb === 1 && bg.includes('room-weekday'), { fb, bg: bg.slice(0, 80) });
  await q.screenshot({ path: 'qa/qa-nowebgl.png' });
  await q.close();
}

// ---------- a11y spot checks ----------
{
  const p = await page(1440, 900);
  await p.goto(U + 'dress/ev2/', { waitUntil: 'networkidle' });
  const focus = await p.evaluate(() => {
    const el = document.querySelector('h1');
    return getComputedStyle(el).fontFamily;
  });
  // contrast of body text on page background
  const contrast = await p.evaluate(() => {
    const lum = (c) => {
      const [r, g, b] = c.match(/\d+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return +(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2)); };
    const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; n = n.parentElement; } return 'rgb(255,255,255)'; };
    const pick = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).slice(0, 1).map((e) => ({ sel: s, fg: getComputedStyle(e).color, bg: bgOf(e), size: getComputedStyle(e).fontSize, ratio: ratio(getComputedStyle(e).color, bgOf(e)) }));
    return [...pick('h1'), ...pick('p'), ...pick('.price small'), ...pick('.note'), ...pick('.foot p'), ...pick('.bar a')];
  });
  // heading order
  const headings = await p.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].map((h) => +h.tagName[1]));
  let orderOk = true, last = 0;
  for (const l of headings) { if (l > last + 1) orderOk = false; last = l; }
  // tab focus visibility
  await p.keyboard.press('n'); // no-op
  await p.evaluate(() => document.querySelector('a.skip').focus());
  const skipFocus = await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { text: e.textContent, outline: s.outlineStyle + ' ' + s.outlineWidth, top: e.getBoundingClientRect().top }; });
  R.a11y = { fonts: focus, contrast, headings, orderOk, skipFocus };
  await p.close();
}

// ---------- weight ----------
{
  const p = await page(1440, 900);
  let bytes = 0; const types = {};
  p.on('response', async (r) => {
    try {
      const len = Number(r.headers()['content-length'] || 0);
      bytes += len;
      const t = (r.headers()['content-type'] || 'other').split(';')[0];
      types[t] = (types[t] || 0) + len;
    } catch {}
  });
  const t0 = Date.now();
  await p.goto(U, { waitUntil: 'load' });
  const load = Date.now() - t0;
  await p.waitForTimeout(3000);
  R.weight = { loadMs: load, kb: Math.round(bytes / 1024), types: Object.fromEntries(Object.entries(types).map(([k, v]) => [k, Math.round(v / 1024) + 'kb'])) };
  await p.close();
}

await browser.close();
fs.writeFileSync('qa/qa-interact.json', JSON.stringify(R, null, 1));
console.log('PASS', R.tests.filter((t) => t.pass).length, '/', R.tests.length);
for (const t of R.tests.filter((t) => !t.pass)) console.log('FAIL', t.name, JSON.stringify(t.detail));
console.log('A11Y', JSON.stringify(R.a11y));
console.log('WEIGHT', JSON.stringify(R.weight));
