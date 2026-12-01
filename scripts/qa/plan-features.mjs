// LOCAL ONLY. Proves the Clinic Complete features on the local ClinicFlow stack, including the switch from Enterprise
// (what staging has today). Needs start.sh + seed.mjs first.
//   node scripts/qa/plan-features.mjs [http://localhost:8089/api/v1] [qa/plan]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [API = 'http://localhost:8089/api/v1', out = 'qa/plan'] = process.argv.slice(2);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(`${API}/`)) throw new Error(`Refusing a non-local API: ${API}`);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const { logins, clinicId, doctorId, branchId } = JSON.parse(fs.readFileSync(path.join(root, '.local-stack', 'test-logins.json'), 'utf8'));
const tenant = JSON.parse(fs.readFileSync(path.join(root, 'tenant', 'sri-parvathi.json'), 'utf8'));
fs.mkdirSync(out, { recursive: true });

const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};
async function call(method, p, token, body) {
  const res = await fetch(`${API}${p}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, data: json && typeof json === 'object' && 'success' in json && 'data' in json ? json.data : json };
}
const login = async (k) => (await call('POST', '/auth/login', null, { email: logins[k].email, password: logins[k].password })).data.accessToken;
const sql = (q) => execFileSync(path.join(process.env.PG_BIN || 'C:/Program Files/PostgreSQL/18/bin', 'psql.exe'), ['-h', 'localhost', '-p', process.env.PG_PORT || '55433', '-U', 'postgres', '-d', 'clinic_flow', '-t', '-A', '-c', q], { encoding: 'utf8' }).trim();
const applyPlan = () => {
  try {
    return execFileSync('python', ['-I', path.join(root, 'scripts', 'staging', 'apply-plan.py'), '--admin-email', logins.superAdmin.email, '--base-url', API, '--skip-images'], { encoding: 'utf8', env: { ...process.env, SPDC_ADMIN_PASSWORD: logins.superAdmin.password } });
  } catch (e) { return String(e.stdout); }
};

const sa = await login('superAdmin');

// 1) Start from staging's current state: Enterprise (white-label) with WhatsApp fields filled in.
const toEnterprise = await call('PATCH', `/clinics/${clinicId}/plan`, sa, { plan: 'ENTERPRISE' });
await call('PUT', `/clinics/${clinicId}`, sa, { appTitle: tenant.clinic.name, whatsappNumber: '+917893936489', socialLinks: { whatsapp: 'https://wa.me/917893936489' } });
const before = (await call('GET', `/clinics/public/${tenant.clinic.slug}`)).data;
check('start state mirrors staging: Enterprise, white-label, WhatsApp number shown', toEnterprise.status === 200 && before.whiteLabel === true && !!before.whatsappNumber, `whiteLabel=${before.whiteLabel}`);
const first = applyPlan();
check('apply-plan.py switches Enterprise → Clinic Complete with every check passing', /All checks passed/.test(first), first.split('\n').filter((l) => /FAIL|before/.test(l)).join(' | '));
const second = applyPlan();
check('apply-plan.py is safe to run again', /All checks passed/.test(second) && /already assigned/.test(second));

// 2) Role view of the plan.
const admin = await login('clinicAdmin');
const ent = (await call('GET', `/clinics/${clinicId}/entitlements`, admin)).data;
check('clinic admin sees "Small Clinic Complete" with its three modules', ent.bundleName === 'Small Clinic Complete' && ent.modules.length === 3, `${ent.bundleName} · ${ent.monthlyMessageAllowance} messages`);
const denied = await call('PUT', `/clinics/${clinicId}/entitlements`, admin, { bundle: 'ENTERPRISE' });
check('clinic admin cannot change the plan', denied.status === 403, `HTTP ${denied.status}`);
const patientDenied = await call('GET', `/clinics/${clinicId}/entitlements`, await login('patient'));
check('patient cannot read the plan', patientDenied.status === 403, `HTTP ${patientDenied.status}`);

// 3) Website module: public enquiry reaches the clinic admin.
const tag = `plan-qa-${Date.now()}`;
const lead = await call('POST', `/clinics/public/${tenant.clinic.slug}/leads`, null, { name: 'Test Enquiry', email: `${tag}@spdc.test`, phone: '+919000011199', message: `Question from the website.\n${tag}`, consentGiven: true, companyWebsite: '' });
const leads = (await call('GET', `/clinics/${clinicId}/leads`, admin)).data;
check('enquiry form → saved, visible to the clinic admin', lead.status === 201 && JSON.stringify(leads).includes(tag), `HTTP ${lead.status}`);

// 4) Booking & reminders module.
const profile = (await call('GET', `/clinics/public/${tenant.clinic.slug}`)).data;
check('online booking is on, gallery is entitled, not white-label', profile.onlineBooking === true && profile.whiteLabel === false);
const usage = await call('GET', `/clinics/${clinicId}/notification-settings`, admin);
check('appointment reminders on, with a time before the visit', usage.data?.reminderEnabled === true && usage.data?.reminderOffsetsMinutes?.length > 0, JSON.stringify(usage.data?.reminderOffsetsMinutes));
const day = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
const me2 = (await call('GET', '/patients/me', await login('patient2'))).data;
let later = null;
const candidates = Array.from({ length: 40 }, () => `${String(10 + Math.floor(Math.random() * 11)).padStart(2, '0')}:${String(Math.floor(Math.random() * 6) * 10).padStart(2, '0')}`);
for (const t of candidates) {
  const r = await call('POST', '/appointments/admin-book', admin, { patientId: me2.id, doctorId, branchId, date: day, startTime: t, notes: 'Reminder check', allowOutsideSchedule: true });
  if (r.status < 300) { later = r.data; break; }
}
const due = later ? sql(`select count(*) from appointment_reminder_dispatch where appointment_id='${later.id}' and notification_type='APPOINTMENT_REMINDER' and status='PENDING'`) : '0';
check('a new booking → reminder scheduled', due === '1', `rows=${due}`);

// 5) Review booster: completing a visit schedules the thank-you and the Google review request.
const doc = await login('doctor');
const patient = await login('patient2');
const me = (await call('GET', '/patients/me', patient)).data;
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
let visit = null;
for (const h of Array.from({ length: 40 }, () => `${String(10 + Math.floor(Math.random() * 11)).padStart(2, '0')}:${String(Math.floor(Math.random() * 6) * 10).padStart(2, '0')}`)) {
  const r = await call('POST', '/appointments/admin-book', admin, { patientId: me.id, doctorId, branchId, date: today, startTime: h, notes: 'Review booster check', allowOutsideSchedule: true });
  if (r.status < 300) { visit = r.data; break; }
}
if (visit) {
  await call('PUT', `/appointments/${visit.id}/check-in`, admin);
  await call('PUT', `/appointments/${visit.id}/start`, doc);
  const done = await call('PUT', `/appointments/${visit.id}/complete`, doc);
  const thanks = sql(`select count(*) from post_visit_thank_you_dispatch where appointment_id='${visit.id}'`);
  const review = sql(`select count(*) from google_review_dispatch where appointment_id='${visit.id}'`);
  check('completed visit → thank-you scheduled', done.status < 300 && thanks === '1', `rows=${thanks}`);
  check('completed visit → Google review request scheduled', review === '1', `rows=${review}`);
} else check('book a visit for the review booster check', false, 'no free slot');

fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} plan checks passed`);
process.exitCode = failed ? 1 : 0;
