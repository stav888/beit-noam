import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const url = process.argv[2] || 'http://localhost:4502/';
const sizes = [[1440, 900], [360, 560], [360, 640], [375, 553], [375, 667], [390, 664], [390, 844], [412, 915], [430, 932]];
const chapters = ['hero', 'collection', 'inside', 'sizing', 'pair'];
await mkdir('qa', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });

for (const [width, height] of sizes) {
  const phone = width < 760;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(url);
  await page.waitForTimeout(2500);
  for (const id of chapters) {
    await page.evaluate((id) => {
      const el = document.getElementById(id);
      const top = el.getBoundingClientRect().top + scrollY;
      scrollTo(0, top + Math.max(0, el.offsetHeight - innerHeight) * (id === 'inside' ? 0.75 : 0.4) + 2);
    }, id);
    await page.waitForTimeout(2200);
    const report = await page.evaluate((id) => {
      const panel = document.querySelector('#' + id + ' .panel');
      const r = panel.getBoundingClientRect();
      return {
        cardScroll: panel.scrollHeight - panel.clientHeight,
        cardTop: Math.round(r.top), cardBottom: Math.round(r.bottom),
        sideScroll: document.documentElement.scrollWidth - innerWidth
      };
    }, id);
    console.log(width + 'x' + height, id, JSON.stringify(report));
    await page.screenshot({ path: `qa/${width}x${height}-${id}.png` });
  }
  if (width === 1440 || width === 390) {
    for (const path of ['collection/shabbat/', 'dress/ev3/', 'sizes/', 'list/']) {
      await page.goto(url + path);
      await page.waitForTimeout(1200);
      if (path.startsWith('dress')) {
        await page.getByRole('radio', { name: '40' }).click();
        await page.getByRole('button', { name: 'הוספה לרשימה שלי' }).click();
      }
      const side = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      console.log(width, path, 'sideScroll', side);
      await page.screenshot({ path: `qa/${width}-${path.replaceAll('/', '_')}.png`, fullPage: true });
    }
    await page.getByLabel('שם').fill('בדיקה');
    await page.getByLabel('טלפון').fill('050-0000000');
    await page.getByRole('button', { name: /שליחת פנייה/ }).click();
    console.log(width, 'form:', await page.getByRole('status').innerText());
    await page.goto(url);
    await page.waitForTimeout(1500);
    for (const label of ['שבת', 'שמחות']) {
      await page.locator('#hero').getByRole('radio', { name: label }).click();
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `qa/${width}-mode-${label === 'שבת' ? 'shabbat' : 'simcha'}.png` });
    }
  }
  console.log(width + 'x' + height, 'errors:', errors.length ? errors : 'none');
  await page.close();
}
await browser.close();
