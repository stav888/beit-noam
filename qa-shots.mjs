import { chromium } from 'playwright-core';
const U = 'http://127.0.0.1:4599/beit-noam/';
const b = await chromium.launch({ channel: 'chrome' });
const shots = [['home-1440', '', 1440, 900], ['home-390', '', 390, 844], ['dress-1440', 'dress/sh1/', 1440, 900], ['list-390', 'list/', 390, 844]];
for (const [name, path, w, h] of shots) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 760, hasTouch: w < 760 });
  await p.goto(U + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(path === '' ? 2600 : 900);
  const kb = await p.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0) / 1024));
  await p.screenshot({ path: `qa/fixed-${name}.png`, fullPage: path !== '' });
  console.log(name, 'transferKB', kb);
  await p.close();
}
await b.close();
