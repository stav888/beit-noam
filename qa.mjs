import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const url = process.argv[2] || 'http://localhost:4502/';
const sizes = [[1440, 900], [360, 560], [360, 640], [375, 553], [375, 667], [390, 664], [390, 844], [412, 915], [430, 932]];
await mkdir('qa', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });

async function open(width, height, extra = {}, init) {
  const phone = width < 760;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, ...extra });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  if (init) await page.addInitScript(init);
  await page.goto(url);
  await page.waitForTimeout(2200);
  return { page, errors };
}

const layout = (page) => page.evaluate(() => {
  const box = (s) => document.querySelector(s).getBoundingClientRect();
  const small = [...document.querySelectorAll('button, .bar a')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 39).map((b) => b.textContent.trim());
  return {
    side: document.documentElement.scrollWidth - innerWidth,
    down: document.documentElement.scrollHeight - innerHeight,
    rail: Math.round(box('.rail').height),
    dockOut: Math.round(box('.dock').bottom - innerHeight),
    small
  };
});
const inspect = (page) => page.evaluate(() => {
  const d = document.querySelector('.inspect'), i = d.querySelector('.info');
  return {
    scroll: i.scrollHeight - i.clientHeight,
    stage: Math.round(d.querySelector('.figure').getBoundingClientRect().height),
    out: Math.round(i.querySelector('.steps').getBoundingClientRect().bottom - d.getBoundingClientRect().bottom)
  };
});
const name = (page) => page.locator('.now h2').innerText();

for (const [width, height] of sizes) {
  const tag = `${width}x${height}`;
  const { page, errors } = await open(width, height);
  await page.screenshot({ path: `qa/${tag}-home.png` });
  console.log(tag, 'home', JSON.stringify(await layout(page)));
  const first = await name(page);
  const r = await page.locator('.rail').boundingBox();
  await page.mouse.move(r.x + r.width * 0.3, r.y + r.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.75, r.y + r.height * 0.6, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
  console.log(tag, 'drag', first, '->', await name(page));
  await page.getByRole('button', { name: 'לראות מקרוב' }).click();
  await page.waitForTimeout(900);
  console.log(tag, 'inspect', JSON.stringify(await inspect(page)));
  await page.screenshot({ path: `qa/${tag}-inspect.png` });
  await page.getByRole('button', { name: 'צווארון' }).click();
  await page.waitForTimeout(900);
  if (width === 390 || width === 1440) await page.screenshot({ path: `qa/${tag}-zoom.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  console.log(tag, 'closed', (await page.locator('.inspect').count()) === 0);
  for (const [label, id] of [['שבת', 'shabbat'], ['שמחות', 'simcha']]) {
    await page.getByRole('radio', { name: label, exact: true }).click();
    if (width === 1440 && id === 'shabbat') { await page.waitForTimeout(600); await page.screenshot({ path: `qa/${tag}-walk.png` }); }
    await page.waitForTimeout(2200);
    await page.screenshot({ path: `qa/${tag}-${id}.png` });
  }
  if (width === 1440 || width === 390) {
    const fps = await page.evaluate(() => new Promise((done) => {
      let n = 0; const t = performance.now();
      const f = () => (++n, performance.now() - t < 2000 ? requestAnimationFrame(f) : done(Math.round(n / 2)));
      requestAnimationFrame(f);
    }));
    console.log(tag, 'fps', fps);
    for (const path of ['collection/shabbat/', 'dress/ev3/', 'sizes/', 'list/']) {
      await page.goto(url + path);
      await page.waitForTimeout(1200);
      if (path.startsWith('dress')) {
        await page.getByRole('radio', { name: '40' }).click();
        await page.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
      }
      console.log(width, path, 'sideScroll', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
      await page.screenshot({ path: `qa/${width}-${path.replaceAll('/', '_')}.png`, fullPage: true });
    }
    await page.getByLabel('שם').fill('בדיקה');
    await page.getByLabel('טלפון').fill('050-0000000');
    await page.getByRole('button', { name: /שליחת פנייה/ }).click();
    console.log(width, 'form:', await page.getByRole('status').innerText());
  }
  console.log(tag, 'errors:', errors.length ? errors : 'none');
  await page.close();
}

const still = await open(390, 844, { reducedMotion: 'reduce' });
await still.page.getByRole('radio', { name: 'שבת', exact: true }).click();
await still.page.waitForTimeout(800);
await still.page.screenshot({ path: 'qa/reduced.png' });
console.log('reduced motion errors:', still.errors.length ? still.errors : 'none');

const flat = await open(390, 844, {}, () => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : get.call(this, type, ...a); };
});
await flat.page.screenshot({ path: 'qa/no-webgl.png' });
console.log('no webgl fallback shown:', (await flat.page.locator('.fallback').count()) === 1, 'pageerrors:', flat.errors.filter((e) => !/WebGL|THREE/i.test(e)));
await browser.close();
