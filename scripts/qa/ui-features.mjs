// Browser checks for the interactive features: hero showcase, live next slot, symptom finder, clinic tour, photo viewer,
// search, enquiry form, WhatsApp-off, links, console errors, reduced motion and phone layout.
// Usage: node scripts/qa/ui-features.mjs http://localhost:3300 qa/ui [--no-submit]
//   --no-submit: skip sending a real enquiry (use it against staging). Never runs against production.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const noSubmit = args.includes('--no-submit');
const [base = 'http://localhost:3300', out = 'qa/ui'] = args.filter((a) => !a.startsWith('--'));
if (/clinicflow247\.com/.test(base)) throw new Error(`Refusing to run against production: ${base}`);
fs.mkdirSync(out, { recursive: true });
const whatsappOn = JSON.parse(fs.readFileSync(new URL('../../content/features.json', import.meta.url), 'utf8')).whatsapp.enabled;

const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const run = (section) => !only || only.includes(section);

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const consoleErrors = [];
const badResponses = [];

async function open(path, { width = 1280, height = 900, reduced = false, block } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width, height, isMobile: width < 700, hasTouch: width < 700 });
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(() => sessionStorage.setItem('spdc.bookingPopup', 'closed'));
  if (block) {
    await page.setRequestInterception(true);
    page.on('request', (rq) => (block.test(rq.url()) ? rq.abort() : rq.continue()));
  } else {
    page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`${path}: ${m.text().slice(0, 200)}`));
    page.on('pageerror', (e) => consoleErrors.push(`${path}: ${String(e).slice(0, 200)}`));
    page.on('response', (r) => r.status() >= 400 && badResponses.push(`${r.status()} ${r.url()}`));
  }
  await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
  await wait(700);
  return { page, ctx, close: () => ctx.close() };
}
// All words on the page, including sections the browser has not laid out yet (innerText would skip those).
const allText = (page) => page.evaluate(() => {
  const c = document.body.cloneNode(true);
  c.querySelectorAll('script,style,noscript').forEach((e) => e.remove());
  return c.textContent;
});
const text = (page, sel) => page.$eval(sel, (e) => e.innerText.trim()).catch(() => '');
const attr = (page, sel, a) => page.$eval(sel, (e, a) => e.getAttribute(a), a).catch(() => null);
const into = async (page, sel) => {
  await page.$eval(sel, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await wait(900);
};

// ---------- Hero ----------
if (run('home')) {
  const t = await open('/');
  const { page } = t;
  const current = () => page.$$eval('[aria-roledescription=carousel] button[aria-current]', (b) => b.findIndex((x) => x.getAttribute('aria-current') === 'true'));
  const first = await current();
  await page.mouse.move(5, 500);
  await wait(6200);
  const second = await current();
  check('hero showcase advances through the clinic photos by itself', first === 0 && second === 1, { first, second });
  await page.click('button[aria-label="Pause photo slideshow"]');
  await page.mouse.move(5, 500);
  await page.evaluate(() => document.activeElement?.blur());
  const held = await current();
  await wait(6200);
  check('pause button stops the slideshow', (await current()) === held && !!(await page.$('button[aria-label="Play photo slideshow"]')));
  await page.click('button[aria-label="Show photo: Chairside"]');
  await wait(400);
  check('progress bars jump to a photo', (await current()) === 2);
  await page.waitForFunction(() => /Next free slot/i.test(document.body.innerText), { timeout: 20000 }).catch(() => null);
  const body = await page.evaluate(() => document.body.innerText);
  const chip = body.match(/Next free slot\s*\n\s*([^\n]+)/i)?.[1];
  check('live "next free slot" comes from the booking system', !!chip && /(Today|Tomorrow|Mon|Tue|Wed|Thu|Fri|Sat|Sun).*\d{1,2}:\d{2} [AP]M/.test(chip), chip);
  if (chip) {
    await page.click('::-p-text(Next free slot)');
    check('tapping the next-slot chip opens booking', !!(await page.waitForSelector('[role=dialog] #booking-title', { timeout: 8000 }).catch(() => null)));
    await page.keyboard.press('Escape');
  }
  await page.screenshot({ path: `${out}/home-top-1280.png` });

  // ---------- Symptom finder ----------
  await into(page, '#symptom-panel');
  await page.click('#symptom-bleeding-gums');
  await wait(500);
  const panel = await text(page, '#symptom-panel');
  check('symptom finder shows where to start for the chosen problem', /Gum Treatment/.test(panel) && /Representative photo/.test(panel) && !/Severe pain/.test(panel));
  await page.focus('#symptom-bleeding-gums');
  await page.keyboard.press('Home');
  await wait(300);
  const pain = await text(page, '#symptom-panel');
  check('keyboard moves between problems; urgent ones suggest calling', (await attr(page, '#symptom-toothache', 'aria-selected')) === 'true' && /Severe pain/.test(pain) && !!(await page.$('#symptom-panel a[href^="tel:"]')));
  await page.screenshot({ path: `${out}/symptoms-1280.png` });
  await page.click('#symptom-panel button[aria-haspopup=dialog]');
  await page.waitForSelector('[role=dialog] ::-p-text(Pick a day)', { timeout: 25000 }).catch(() => null);
  check('"Book for this" opens booking with the reason filled in', /Pick a day/.test(await text(page, '[role=dialog]')));
  await page.keyboard.press('Escape');
  await wait(300);

  // ---------- Clinic tour ----------
  await into(page, '#tour-panel');
  await page.click('#tour-tab-treatment');
  await wait(900);
  const spots = await page.$$('#tour-panel .hotspot');
  check('tour: room tab shows its photo with numbered hotspots', spots.length === 4 && /Where treatment happens/.test(await text(page, '#tour-panel')), { spots: spots.length });
  await spots[1].click();
  await wait(300);
  check('tour: a hotspot highlights and explains the item', (await page.$eval('#tour-panel .hotspot[aria-pressed=true]', (b) => b.getAttribute('aria-label')).catch(() => '')).startsWith('Operating light'));
  const aligned = await page.evaluate(() => {
    const img = document.querySelector('#tour-panel img[class*="rounded-[1.25rem]"]');
    const r = img.getBoundingClientRect();
    return { box: r.width / r.height, photo: img.naturalWidth / img.naturalHeight };
  });
  check('tour: photo box keeps the picture shape (dots stay on their objects)', Math.abs(aligned.box - aligned.photo) < 0.03, aligned);
  await page.screenshot({ path: `${out}/tour-1280.png` });
  await page.focus('#tour-tab-treatment');
  await page.keyboard.press('ArrowRight');
  await wait(700);
  check('tour: arrow keys move between rooms', (await attr(page, '#tour-tab-xray', 'aria-selected')) === 'true');
  await page.click('button[aria-label="View X-ray photo full screen"]');
  await page.waitForSelector('[role=dialog][aria-label="Photo viewer"]');
  await page.keyboard.press('ArrowRight');
  await wait(400);
  const viewer = await text(page, '[role=dialog][aria-label="Photo viewer"]');
  await page.keyboard.press('Escape');
  await wait(300);
  const focus = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check('photo viewer: arrows move, Esc closes, focus returns', /Sterilisation/.test(viewer) && !(await page.$('[aria-label="Photo viewer"]')) && /full screen/.test(focus ?? ''), { focus });

  // ---------- Review booster + benefits + scroll helpers ----------
  const home = await allText(page);
  check('review booster: "share your feedback" links to the Google listing', !!(await page.$('a[href^="https://maps.google.com/?cid="].btn-cta')) && /Visited us recently/.test(home));
  check('plan benefits listed, nothing outside the plan', /digital prescriptions/i.test(home) && /share feedback/i.test(home) && !/waitlist/i.test(home));
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'instant' }));
  await wait(700);
  await page.click('button[aria-label="Back to top"]');
  await page.waitForFunction(() => window.scrollY < 10, { timeout: 8000 }).catch(() => null);
  check('back-to-top button returns to the top', (await page.evaluate(() => window.scrollY)) < 10);

  // The quick "Ask a question" link must land on the form even though off-screen sections are laid out lazily.
  await page.click('section[aria-label="Quick actions"] a[href="#ask"]');
  await wait(2500);
  const ask = await page.evaluate(() => {
    const r = document.querySelector('#ask-title').getBoundingClientRect();
    return { top: Math.round(r.top), vh: window.innerHeight };
  });
  check('"Ask a question" jumps to the enquiry form', ask.top >= 0 && ask.top < ask.vh * 0.6, ask);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await wait(500);

  // ---------- Search ----------
  await page.keyboard.down('Control');
  await page.keyboard.press('k');
  await page.keyboard.up('Control');
  await page.waitForSelector('[data-quickfind] input');
  await page.type('[data-quickfind] input', 'root canal');
  await wait(300);
  const top = await text(page, '#quickfind-list li:first-child');
  await page.screenshot({ path: `${out}/search-1280.png` });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.pathname === '/treatments/root-canal-treatment', { timeout: 15000 }).catch(() => null);
  check('Ctrl+K search finds a treatment and opens it', /Root Canal/i.test(top) && (await page.evaluate(() => location.pathname)) === '/treatments/root-canal-treatment', top.replace(/\n/g, ' ').slice(0, 80));
  await t.close();
}

// ---------- Gallery ----------
if (run('gallery')) {
  const t = await open('/gallery');
  const { page } = t;
  const count = () => page.$$eval('main .photo-tile', (x) => x.length);
  const all = await count();
  await page.click('[aria-label="Filter photos"] button:nth-child(3)');
  await wait(600);
  const some = await count();
  check('gallery: filter shows only that category', all === 13 && some > 0 && some < all, { all, some });
  await page.click('main .photo-tile');
  await page.waitForSelector('[aria-label="Photo viewer"]');
  const one = await text(page, '[aria-label="Photo viewer"]');
  await page.click('button[aria-label="Next photo"]');
  await wait(600);
  const two = await text(page, '[aria-label="Photo viewer"]');
  await page.screenshot({ path: `${out}/viewer-1280.png` });
  check('gallery: photo opens full screen and moves to the next', one.startsWith('1 /') && two.startsWith('2 /'));
  await page.click('button[aria-label="Close photo viewer"]');
  check('gallery: close button closes the viewer', !(await page.$('[aria-label="Photo viewer"]')));
  await page.hover('main li:nth-child(1) .photo-tile');
  await wait(600);
  check('hover shows the caption over the photo', (await page.$eval('main li:nth-child(1) .photo-tile-caption', (e) => getComputedStyle(e).opacity)) === '1');
  await page.screenshot({ path: `${out}/gallery-hover-1280.png` });
  await t.close();
}

// ---------- Enquiry ----------
if (run('enquiry')) {
  const t = await open('/contact');
  const { page } = t;
  await into(page, '#ask form');
  await page.click('#ask form button[type=submit]');
  await wait(300);
  const errs = await page.$$eval('#ask [id$="-err"]', (e) => e.length);
  check('enquiry: empty form shows errors and sends nothing', errs === 5 && (await page.evaluate(() => document.activeElement?.id)) === 'enq-name', { errs });
  const fill = async (p) => {
    await p.type('#enq-name', 'Test Enquiry');
    await p.type('#enq-phone', '9000011150');
    await p.type('#enq-email', `ui+${Date.now()}@spdc.test`);
    await p.type('#enq-message', 'Automated website check: please ignore.');
    await p.click('#enq-consent');
  };
  if (!noSubmit) {
    await fill(page);
    await page.click('#ask form button[type=submit]');
    await page.waitForSelector('#ask [role=status], #ask [role=alert]', { timeout: 40000 }).catch(() => null);
    check('enquiry: saved by ClinicFlow → "Message sent" (not called a booking)', /Message sent/.test(await text(page, '#ask')) && /not a confirmed appointment/.test(await text(page, '#ask')), (await text(page, '#ask [role=alert]')) || '');
    await page.screenshot({ path: `${out}/enquiry-sent-1280.png` });
  }
  await t.close();
  const down = await open('/contact', { block: /\/leads|localhost:80\d\d\/api/ });
  await into(down.page, '#ask form');
  await fill(down.page);
  await down.page.click('#ask form button[type=submit]');
  await down.page.waitForSelector('#ask [role=alert]', { timeout: 40000 }).catch(() => null);
  const alert = await text(down.page, '#ask [role=alert]');
  check('enquiry: API unreachable → honest error with a Call link, never success', /could not be sent/i.test(alert) && !!(await down.page.$('#ask [role=alert] a[href^="tel:"]')) && !/Message sent/.test(await text(down.page, '#ask')));
  await down.close();
}

// ---------- Every page: links, WhatsApp, images, headings ----------
if (run('pages')) {
  const t = await open('/');
  const { page } = t;
  const seen = new Set(['/']);
  const queue = ['/'];
  const problems = { whatsapp: [], brokenImages: [], h1: [], links: [] };
  while (queue.length && seen.size < 80) {
    const path = queue.shift();
    if (process.env.UI_DEBUG) console.log('  page', path);
    const res = await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
    if (!res || res.status() >= 400) { problems.links.push(`${res?.status()} ${path}`); continue; }
    if (process.env.UI_DEBUG) console.log('    loaded');
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
    if (process.env.UI_DEBUG) console.log('    scrolled');
    await page.waitForNetworkIdle({ idleTime: 300, timeout: 3000 }).catch(() => null);
    if (process.env.UI_DEBUG) console.log('    idle');
    const words = await allText(page);
    const r = await page.evaluate(() => ({
      wa: [...document.querySelectorAll('a[href*="wa.me"],a[href*="whatsapp"]')].length,
      broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src')),
      h1: document.querySelectorAll('h1').length,
      links: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href').split('#')[0].split('?')[0]).filter(Boolean),
    }));
    if ((r.wa || /whatsapp/i.test(words)) && !whatsappOn) problems.whatsapp.push(path);
    if (r.broken.length) problems.brokenImages.push(`${path}: ${r.broken.join(',')}`);
    if (r.h1 !== 1) problems.h1.push(`${path}: ${r.h1}`);
    for (const l of r.links) if (!seen.has(l) && !/^\/(login|register|clinic|staff-login|forgot|sign)/.test(l)) { seen.add(l); queue.push(l); }
  }
  check(`all ${seen.size} internal pages load`, !problems.links.length, problems.links.join(' | '));
  check('no WhatsApp link or mention anywhere while the switch is off', whatsappOn || !problems.whatsapp.length, problems.whatsapp.join(' '));
  check('no broken images', !problems.brokenImages.length, problems.brokenImages.join(' | '));
  check('exactly one H1 per page', !problems.h1.length, problems.h1.join(' | '));
  await t.close();
}

// ---------- Reduced motion + phone ----------
if (run('motion')) {
  const t = await open('/', { reduced: true });
  const { page } = t;
  await wait(6500);
  const r = await page.evaluate(() => ({
    first: document.querySelector('[aria-roledescription=carousel] button[aria-current]')?.getAttribute('aria-current'),
    pause: !!document.querySelector('button[aria-label="Pause photo slideshow"]'),
    copyHidden: getComputedStyle(document.querySelector('.marquee-copy')).display === 'none',
    hidden: [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity === '0').length,
  }));
  check('reduce motion: no auto slideshow, static treatment list, nothing hidden', r.first === 'true' && !r.pause && r.copyHidden && r.hidden === 0, r);
  await t.close();
}
if (run('phone')) {
  const t = await open('/', { width: 360, height: 740 });
  const { page } = t;
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('phone: no sideways scrolling on the home page', (await overflow()) <= 0);
  await into(page, '#tour-tab-sterilisation'); // centred, so the fixed bottom bar is not on top of it
  await page.tap('#tour-tab-sterilisation');
  await wait(900);
  await into(page, '#tour-panel .hotspot');
  await page.tap('#tour-panel .hotspot');
  await wait(300);
  check('phone: tour works by touch', (await attr(page, '#tour-tab-sterilisation', 'aria-selected')) === 'true' && !!(await page.$('#tour-panel .hotspot[aria-pressed=true]')));
  await page.screenshot({ path: `${out}/tour-360.png` });
  check('phone: bottom bar offers Book, Call and Directions', (await page.$$eval('div.fixed a[aria-label], div.fixed button.btn-cta', (e) => e.map((x) => x.getAttribute('aria-label') ?? x.textContent.trim()))).join('|').includes('Directions'));
  await page.tap('header button[aria-label="Open menu"]');
  await wait(500);
  check('phone: menu opens', (await attr(page, 'header button[aria-controls="mobile-menu"]', 'aria-expanded')) === 'true');
  await t.close();
}

check('no console errors', !consoleErrors.length, consoleErrors.slice(0, 5).join(' | '));
check('no failed requests', !badResponses.length, badResponses.slice(0, 5).join(' | '));
await browser.close();
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} UI checks passed`);
process.exitCode = failed ? 1 : 0;
