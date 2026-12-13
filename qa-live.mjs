import { chromium } from 'playwright-core';
const U = 'https://stav888.github.io/beit-noam/';
const b = await chromium.launch({ channel: 'chrome' });
for (const [w,h] of [[1440,900],[390,844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status()+' '+r.url()); });
  await p.goto(U, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.screenshot({ path: `qa/live-${w}.png` });
  await p.getByRole('button', { name: 'לראות מקרוב' }).click(); await p.waitForTimeout(800);
  const dlg = await p.evaluate(() => !!document.querySelector('dialog[open]'));
  await p.goto(U + 'collection/shabbat/', { waitUntil: 'networkidle' });
  console.log(w, 'side', side, 'dialog', dlg, 'errors', errs.length ? errs : 'none');
}
await b.close();
