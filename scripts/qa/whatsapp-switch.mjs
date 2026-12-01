// LOCAL ONLY. Does the per-clinic WhatsApp switch actually stop messages? Runs a fake WhatsApp gateway on this machine,
// so nothing can leave it. The local API must be started pointing at that gateway:
//   WHATSAPP_ENABLED=true WHATSAPP_API_BASE_URL=http://127.0.0.1:8098/ WHATSAPP_INTEGRATED_NUMBER=910000000000 \
//     bash scripts/local-stack/start.sh --prod
//   node scripts/qa/whatsapp-switch.mjs http://localhost:8089/api/v1 [gatewayPort]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const [API = 'http://localhost:8089/api/v1', port = '8098'] = process.argv.slice(2);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(`${API}/`)) throw new Error(`Refusing a non-local API: ${API}`);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const { logins, clinicId, doctorId, branchId } = JSON.parse(fs.readFileSync(path.join(root, '.local-stack', 'test-logins.json'), 'utf8'));

const received = [];
const gateway = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', () => {
    received.push(body);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"status":"success"}');
  });
});
await new Promise((r) => gateway.listen(Number(port), '127.0.0.1', r));

async function call(method, p, token, body) {
  const res = await fetch(`${API}${p}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  return { status: res.status, data: json && typeof json === 'object' && 'success' in json && 'data' in json ? json.data : json };
}
const login = async (k) => (await call('POST', '/auth/login', null, { email: logins[k].email, password: logins[k].password })).data.accessToken;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sa = await login('superAdmin');
const admin = await login('clinicAdmin');
const me = (await call('GET', '/patients/me', await login('patient'))).data;

async function setSwitch(on) {
  const clinic = (await call('GET', `/clinics/${clinicId}`, sa)).data;
  const r = await call('PATCH', `/clinics/${clinicId}/features`, sa, { overrides: { ...(clinic.featureOverrides ?? {}), whatsapp: on } });
  if (r.status !== 200) throw new Error(`features: HTTP ${r.status}`);
}
let dayOffset = 5 + Math.floor(Math.random() * 15);
/** Books one appointment (which sends a confirmation) and returns how many WhatsApp requests reached the gateway. */
async function bookAndCount() {
  const before = received.length;
  for (let n = 0; n < 12; n++) {
    const date = new Date(Date.now() + dayOffset++ * 86400000).toISOString().slice(0, 10);
    const r = await call('POST', '/appointments/admin-book', admin, { patientId: me.id, doctorId, branchId, date, startTime: '12:00', notes: 'WhatsApp switch check', allowOutsideSchedule: true });
    if (r.status < 300) {
      await wait(8000); // sends are asynchronous
      return received.length - before;
    }
  }
  throw new Error('could not book a test appointment');
}

await setSwitch(false);
const off = await bookAndCount();
await setSwitch(true);
const on = await bookAndCount();
await setSwitch(false);
const offAgain = await bookAndCount();
gateway.close();

console.log(JSON.stringify({ switchOff: off, switchOn: on, switchOffAgain: offAgain }));
const pass = off === 0 && on > 0 && offAgain === 0;
console.log(pass ? 'PASS  the clinic switch controls WhatsApp: nothing when off, messages when on' : 'FAIL  the clinic switch does not control WhatsApp sending');
process.exitCode = pass ? 0 : 1;
