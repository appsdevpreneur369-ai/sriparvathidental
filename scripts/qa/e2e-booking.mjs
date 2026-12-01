// TEST-ONLY end-to-end booking on the website against the LOCAL stack or STAGING (never production).
// Staging is safe for this because SMS and WhatsApp are in dry-run there and test OTPs are allowed (checked 20 Oct 2026);
// test patients use @spdc.test emails (undeliverable) and phones in the dummy range 90000111xx.
// Usage: node scripts/qa/e2e-booking.mjs http://localhost:3300 qa/e2e
// Needs the site built/run with .env.local (NEXT_PUBLIC_CLINICFLOW_API_URL=http://localhost:8089/api/v1,
// NEXT_PUBLIC_CLINICFLOW_CLINIC_SLUG=sri-parvathi-dental-clinic) and the local API with SMS in dry-run (OTP 123456).
// Every scenario is a pass/fail check; exit code 1 if any fails.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const [base = 'http://localhost:3300', out = 'qa/e2e'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const results = [];
const check = (scenario, pass, detail = {}) => {
  results.push({ scenario, pass, ...detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${scenario}`);
};
const stamp = Date.now();
if (/clinicflow247\.com|clinicflow-frontend-\d|clinicflow-api-\d/.test(base)) throw new Error(`Refusing to run against production: ${base}`);
let phoneSeq = Math.floor(Math.random() * 90);
const usedTimes = new Set();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const inDialog = (scope) => (scope === 'main' ? 'main' : '[role=dialog]');
const click = async (page, text, scope) => (await page.waitForSelector(`${inDialog(scope)} ::-p-text(${text})`, { timeout: 25000 })).click();
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` });

/** Reason → day → time → details (→ OTP). Returns the result heading or the error text. */
async function walk(page, prefix, { reason = 'Gums bleed when brushing', email, phone, expectOtp = true, scope } = {}) {
  const S = inDialog(scope);
  try {
    if (reason) await click(page, reason, scope);
    const day = await page.waitForSelector(`${S} [role=listbox] [role=option]:nth-child(3)`, { timeout: 25000 });
    await day.click();
    await page.waitForSelector(`${S} [role=radiogroup][aria-label=Time] [role=radio]`, { timeout: 25000 });
    const slots = await page.$$(`${S} [role=radiogroup][aria-label=Time] [role=radio]`);
    // Never pick a time this run has already booked (the slot list is cached for a few seconds).
    const times = await Promise.all(slots.map((s) => s.evaluate((e) => e.textContent)));
    const free = times.map((t, i) => i).filter((i) => !usedTimes.has(times[i]));
    const pick = free[Math.floor(Math.random() * free.length)];
    const slot = slots[pick];
    const slotText = times[pick];
    usedTimes.add(slotText);
    await slot.click();
    await click(page, 'Continue', scope);
    await page.waitForSelector('#bk-name');
    await wait(400);
    await page.type('#bk-name', 'Test Patient');
    // A fresh number per booking: core matches an existing patient by phone before it checks the email.
    await page.type('#bk-phone', phone ?? `90000111${String(10 + (phoneSeq++ % 90)).padStart(2, '0')}`);
    await page.type('#bk-email', email ?? `e2e+${stamp}-${prefix}@spdc.test`);
    await page.click(`${S} input[type=checkbox]`);
    await page.click(`${S} button[type=submit]`);
    if (expectOtp) {
      await page.waitForSelector('#bk-otp', { timeout: 25000 });
      await wait(400);
      await page.type('#bk-otp', '123456');
      await page.click(`${S} button[type=submit]`);
    }
    const res = await page.waitForFunction(
      (sel) => {
        const d = document.querySelector(sel);
        const h = d?.querySelector('h2')?.textContent ?? '';
        const alert = d?.querySelector('[role=alert]')?.textContent ?? '';
        return /confirmed|Request sent|received|on WhatsApp/i.test(h) ? { heading: h } : alert ? { error: alert } : false;
      },
      { timeout: 40000 },
      S,
    );
    const r = await res.jsonValue();
    await shot(page, `${prefix}-result`);
    return { slotText, ...r };
  } catch (e) {
    await shot(page, `${prefix}-FAILED`);
    return { error: String(e).slice(0, 300) };
  }
}

// 1) Desktop: auto-popup after ~12 s → live ClinicFlow booking with SMS code → confirmed.
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const t0 = Date.now();
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForSelector('[role=dialog]', { timeout: 30000 });
  const openedAfter = Math.round((Date.now() - t0) / 100) / 10;
  check('popup auto-opens once, after ~12 s (not on load)', openedAfter >= 11, { openedAfter });
  await wait(2500); // health check
  const r = await walk(page, '1-clinicflow');
  check('live booking (reason → day → slot → details → OTP) is confirmed', /confirmed/i.test(r.heading ?? ''), r);

  // Same email again: it now has a patient login → honest message, never "slot taken".
  const repeat = `e2e+${stamp}-repeat@spdc.test`;
  for (const n of [1, 2]) {
    await page.click('[role=dialog] button[aria-label="Close booking"]');
    await page.click('header button.btn-cta[aria-haspopup=dialog]');
    await page.waitForSelector('[role=dialog]');
    await wait(2500);
    const rr = await walk(page, `1b-repeat-${n}`, { email: repeat });
    if (n === 2) {
      check('same email on another mobile → "already has a patient account", with sign-in and book-without-email', /already has a patient account/i.test(rr.error ?? '') && /Book without email/i.test(rr.error ?? ''), rr);
      await click(page, 'Book without email');
      const done = await page.waitForFunction(() => /confirmed/i.test(document.querySelector('[role=dialog] h2')?.textContent ?? ''), { timeout: 40000 }).then(() => true, () => false);
      await shot(page, '1c-without-email');
      check('"Book without email" completes the booking with the same code', done);
    }
  }
  await page.keyboard.press('Escape');
  await page.goto(`${base}/about`, { waitUntil: 'load' });
  await wait(14000);
  check('popup does not auto-open a second time in the session', !(await page.$('[role=dialog]')));
  await page.close();
}

// 2) Phone: no auto-popup; the floating dock opens booking. Doctors API down → enquiry (a real lead), clearly a request.
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', (rq) => (/\/api\/clinicflow\/clinics\/[0-9a-f-]{36}\/doctors$/.test(rq.url()) ? rq.respond({ status: 503, contentType: 'application/json', body: '{"success":false,"error":{"code":"DOWN"}}' }) : rq.continue()));
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await wait(14000);
  check('no auto-popup on phones', !(await page.$('[role=dialog]')));
  await page.click('div.fixed button[aria-haspopup=dialog]');
  await page.waitForSelector('[role=dialog]');
  await wait(2500);
  const r = await walk(page, '2-enquiry', { expectOtp: false });
  check('doctors API down → enquiry fallback sends a request (not a booking)', /Request sent|received/i.test(r.heading ?? ''), r);
  await ctx.close();
}

// 3) Whole API unreachable. WhatsApp is switched off (content/features.json) → an honest "not available" with a Call
//    button: never a success, never a WhatsApp link. With the switch on, expect the pre-filled wa.me fallback instead.
{
  const whatsappOn = JSON.parse(fs.readFileSync(new URL('../../content/features.json', import.meta.url), 'utf8')).whatsapp.enabled;
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.setRequestInterception(true);
  page.on('request', (rq) => (/\/api\/clinicflow\/|localhost:80\d\d|clinicflow-api-staging/.test(rq.url()) ? rq.abort() : rq.continue()));
  await page.goto(`${base}/book?problem=toothache`, { waitUntil: 'load' });
  await wait(3500);
  if (whatsappOn) {
    const r = await walk(page, '3-whatsapp', { reason: null, expectOtp: false, scope: 'main' });
    const href = await page.$eval('main a[href^="https://wa.me/"]', (a) => a.href).catch(() => '');
    check('API down → WhatsApp fallback: pre-filled message, never a success', /on WhatsApp/i.test(r.heading ?? '') && href.startsWith('https://wa.me/917893936489?text='), { ...r, href: href.slice(0, 40) });
  } else {
    const text = await page.$eval('main', (m) => m.innerText);
    const call = await page.$('main a[href="tel:+917893936489"]');
    const wa = await page.$('a[href*="wa.me"]');
    await shot(page, '3-unavailable');
    check('API down, WhatsApp off → "not available" + Call, no WhatsApp link, no success', /not available|unavailable|couldn.t|call/i.test(text) && !!call && !wa && !/confirmed|Request sent/i.test(text), { text: text.slice(0, 200) });
  }
  await ctx.close();
}

// 4) Deep link with a single dentist: /book?problem=… skips straight to "Pick a day".
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`${base}/book?problem=wisdom-tooth`, { waitUntil: 'load' });
  await page.waitForSelector('main ::-p-text(Pick a day)', { timeout: 25000 }).catch(() => null);
  const text = await page.$eval('main', (m) => m.innerText);
  check('deep link pre-fills the reason and skips the doctor step', /Pick a day/.test(text) && !/Choose your doctor/.test(text));
  await page.close();
}

await browser.close();
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} booking checks passed`);
process.exitCode = failed ? 1 : 0;
