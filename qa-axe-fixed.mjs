import { chromium } from 'playwright-core';
import fs from 'node:fs';

const U = 'http://127.0.0.1:4599/beit-noam/';
const browser = await chromium.launch({ channel: 'chrome' });
const results = {};

const targets = [
  ['home', '', 1440, 900],
  ['home-mobile', '', 390, 844],
  ['collection', 'collection/shabbat/', 1440, 900],
  ['dress', 'dress/ev3/', 1440, 900],
  ['dress-mobile', 'dress/ev3/', 390, 844],
  ['sizes', 'sizes/', 1440, 900],
  ['list-empty', 'list/', 390, 844],
];

for (const [name, path, w, h] of targets) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.goto(U + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(path === '' ? 2500 : 800);
  await p.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js' });
  const r = await p.evaluate(async () => {
    const res = await axe.run(document, { resultTypes: ['violations'] });
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), summary: n.failureSummary?.split('\n').slice(0, 2).join(' | ') })) }));
  });
  results[name] = r;
  await p.close();
}

// contrast of home overlay text is image-backed; axe skips it. measure explicitly.
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(U, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
const overlay = await p.evaluate(() => {
  const el = document.querySelector('.line');
  const s = getComputedStyle(el);
  return { color: s.color, shadow: s.textShadow, size: s.fontSize, weight: s.fontWeight };
});
results.homeOverlay = overlay;
await p.close();
await browser.close();
fs.writeFileSync('qa/qa-axe-fixed.json', JSON.stringify(results, null, 1));
for (const [k, v] of Object.entries(results)) {
  if (Array.isArray(v)) console.log(k, v.length ? v.map((x) => `${x.impact}:${x.id}(${x.nodes.length})`).join(' ') : 'clean');
  else console.log(k, JSON.stringify(v));
}

