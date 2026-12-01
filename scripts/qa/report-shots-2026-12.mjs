// Screenshots of the 1 Dec 2026 features for the report. Usage:
//   node scripts/qa/report-shots-2026-12.mjs http://localhost:3300 docs/screenshots/2026-12-01
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const [base = 'http://localhost:3300', out = 'docs/screenshots/2026-12-01'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(path, name, { width = 1280, height = 860, target, act, mobile = false } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile });
  await page.evaluateOnNewDocument(() => sessionStorage.setItem('spdc.bookingPopup', 'closed'));
  await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
  await wait(path === '/' && !target ? 5000 : 1200);
  if (target) {
    await page.$eval(target, (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await wait(1500);
    await page.$eval(target, (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await wait(900);
  }
  if (act) await act(page);
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80 });
  await page.close();
  console.log(name);
}

await shot('/', 'home-hero-1280', { height: 960 });
await shot('/', 'home-hero-390', { width: 390, height: 844, mobile: true });
await shot('/', 'symptom-finder-1280', { target: 'section[aria-labelledby=symptoms]', height: 1000 });
await shot('/', 'clinic-tour-1280', {
  target: '#tour-panel',
  act: async (p) => {
    await p.click('#tour-tab-treatment');
    await wait(900);
    await (await p.$$('#tour-panel .hotspot'))[0].click();
    await p.$eval('section[aria-labelledby=tour]', (e) => window.scrollTo({ top: e.offsetTop + 150, behavior: 'instant' }));
    await wait(600);
  },
});
await shot('/', 'hygiene-1280', { target: 'section[aria-labelledby=hygiene]' });
await shot('/', 'photo-mosaic-1280', { target: 'section[aria-labelledby=gallery]', height: 1000 });
await shot('/gallery', 'gallery-hover-1280', { height: 1000, target: 'main section:nth-of-type(2)', act: async (p) => { await p.hover('main li:nth-child(1) .photo-tile'); await wait(900); } });
await shot('/contact', 'enquiry-form-1280', { target: '#ask', height: 900 });
await browser.close();
