# CLAUDE.md — Sri Parvathi Dental Clinic public website (SPDC)

Public website for **Sri Parvathi Dental Clinic**, First Floor, Perreddy Complex, Pathur Road Cross, Tadepalle (project code SPDC), led by Dr. Ramakanth, MDS. It is a ClinicFlow247 **Clinic Complete** clinic (owner, 1 Dec 2026; it started on Enterprise on 20 Oct 2026): website + online booking & reminders + Google review booster.

**Delivery model (owner's decision, 20 Oct 2026): website + core tenant.** This repo is the public site plus the generated tenant file `tenant/sri-parvathi.json`. Every role and workflow (SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, PATIENT) comes from ClinicFlow core, with the clinic's logo and colours (no white-label on Clinic Complete). **Never fork core** for SPDC: `D:\ClinicFlow\CLAUDE.md` forbids per-tenant codebases.

Status: GitHub https://github.com/appsdevpreneur369-ai/sriparvathidental (`main`); on staging since 2026-10-20. Not in production. Open items: `PENDING_ITEMS.md`. Latest test report: `docs/E2E_2026-12-01.md`.

## Hard rules

- **No deploy until the owner replies "APPROVED".** Pushing to the GitHub repo happens when the owner asks. Staging and production deploys need APPROVED, and also running the tenant file against staging or production or changing the ClinicFlow staging API.
- **Read-only:** `D:\ClinicFlow`, `D:\DR-SINDHU`, `D:\SMSDC`. Local e2e uses a `git archive` copy of core in `.local-stack/` plus a throwaway Postgres (`docs/LOCAL_STACK.md`). Core bugs are reported, not patched here.
- **Plan gate:** `content/plan.json` = `clinic_complete` + `volumeBand`. `src/lib/plan.ts` stops the site promising anything the plan doesn't include.
- **WhatsApp is OFF until the owner says otherwise** (1 Dec 2026). One switch: `content/features.json → whatsapp.enabled`. Core still needs the patch in `docs/core-patches/` before the per-clinic flag stops messages (`docs/WHATSAPP.md`).
- **Everything config-driven** from `/content` and zod-validated. Every record has `status: approved | placeholder`. Components never hard-code copy, colours, images, phone numbers or hours.
- **Placeholders never become dead links.** A placeholder phone, WhatsApp or email hides its buttons and is left out of JSON-LD. **+91 78939 36489** is approved for calls (and as the WhatsApp number once the switch is on). The **email** and Dr. Ramakanth's **registration number** stay placeholders on purpose until the clinic sends them; swap steps are in `docs/EDITING.md`, and the schema rejects a fake value.
- **Never invent** a phone, email, registration number, experience, reviews, ratings, awards, patient counts or prices. Doctors get an initials avatar until a real photo arrives (never stock). Stock photos (treatments and articles only) are captioned "representative" and show **Indian faces only** (owner, 20 Oct 2026). The hero, tour, hygiene panel and gallery use only the clinic's own photos (`clinic-*`, built from `images/` by `npm run photos`, which blurs the payment QR code). The pharma advert poster in `images/` is not published. Medical wording stays cautious.
- **Booking and the enquiry form never fake success.** Booking order: `clinicflow` → `enquiry` → `whatsapp` (only when switched on) → "not available" plus Call.
- **Copy stays original** and doesn't reuse DR-SINDHU or SMSDC sentences (same town, duplicate-content risk). Brand and logo are SPDC's own.

## Stack and brand

Next.js 14.2 App Router, TypeScript strict, Tailwind, next/font (**Fraunces** headings + **Plus Jakarta Sans** body), zod, vitest, lucide-react. Logo (approved 20 Oct 2026): `images/spdc-logo.svg`, a white tooth with a lotus on the teal tile and a gold bindu. `npm run brand` derives the header mark, favicon, app icons and OG image from it. On Clinic Complete the portal links are `clinicflow247.com/clinic/sri-parvathi-dental-clinic` (the `sriparvathi` subdomain in `content/portal.json` applies only on Enterprise). It follows the DR-SINDHU and SMSDC site patterns.

Palette (`content/brand.json`): deep teal primary `#0E7C86`, mint `#9FE2C8`, navy text and footer `#0B2545`, gold CTA `#E9B44C` (background only, navy text on it), amber warning `#A34A08` (no red). `npm run contrast` passes every text pair at AA. The same colours feed the tenant `themeTokens`, so the portal matches the site.

## Commands

| Command | What |
| --- | --- |
| `npm run dev` / `npm run build && npm start` | Dev / production |
| `npm run check` | lint + typecheck + tests + contrast + build |
| `npm run brand` | Logo sizes, icons, OG image from `images/` + `brand.json` |
| `npm run photos` | The clinic's own photos: `images/` → `public/images/photos/clinic-*.jpg` |
| `npm run images` | WebP variants (runs before every build) |
| `npm run tenant` | Regenerate `tenant/sri-parvathi.json` from `/content` |
| `bash scripts/local-stack/{setup,start,stop}.sh`, `node scripts/local-stack/seed.mjs` | Local core stack (`docs/LOCAL_STACK.md`) |
| `node scripts/qa/e2e-booking.mjs http://localhost:3300 qa/e2e` | Booking e2e (local API only) |
| `node scripts/qa/rbac-api.mjs` | Role and tenant-isolation matrix (local API only) |
| `node scripts/qa/plan-features.mjs <local api>` | Clinic Complete features, including the switch from Enterprise |
| `node scripts/qa/ui-features.mjs <base>` | Tour, gallery, search, symptom finder, enquiry, WhatsApp-off, links (`--no-submit` on staging) |
| `node scripts/qa/whatsapp-switch.mjs <local api>` | WhatsApp switch against a fake local gateway |
| `python scripts/staging/apply-plan.py --admin-email <super admin>` | Apply plan, switches, review link and photos to the staging clinic |
| `node scripts/qa/screens.mjs <base> qa/screens` | 360/768/1280 screenshots, overflow and tap-target report |
| `node scripts/qa/lighthouse.mjs <base> docs/seo-reports/<date>` | Lighthouse mobile + desktop |

In Git Bash, prefix scripts that take `/paths` with `MSYS_NO_PATHCONV=1`.

## Checklist

1. [x] Scaffold, content + zod, brand, pages, booking, SEO, tenant file, local stack, docs, first deploy (20 Oct 2026; `docs/E2E_2026-10-20.md`)
2. [x] 13 new clinic photos; hero showcase, clinic tour with hotspots, photo viewer, symptom finder, search, enquiry form, live next slot, hover animations (1 Dec 2026)
3. [x] Plan → Clinic Complete: plan gate, tenant file, `apply-plan.py`; WhatsApp switch off (1 Dec 2026)
4. [x] Tests (1 Dec 2026): `docs/E2E_2026-12-01.md`
5. [x] Owner ran `apply-plan.py` on staging (1 Dec 2026, 13/13 checks); volume band Small confirmed. [ ] Core WhatsApp patch on hold (`docs/WHATSAPP.md`); clinic email and registration number pending (`PENDING_ITEMS.md`)
6. [ ] Production (needs the owner's approval)

## Deployments

Manual, same as the DR-SINDHU and SMSDC sites: build the image locally, push to Artifact Registry, `gcloud run deploy`. Never touch other services, `clinicflow-lb`, certs or DNS without the owner's yes.

| Item | Value |
| --- | --- |
| GCP | project `sincere-stock-499113-f1`, region `asia-south1` |
| Image | `asia-south1-docker.pkg.dev/sincere-stock-499113-f1/clinicflow/spdc-frontend:<git short SHA>` |
| Staging service | `spdc-frontend-staging`: 256Mi, 1 CPU, min-instances 0, unauthenticated, port 3000 |
| Staging URL | https://spdc-frontend-staging-1071497363324.asia-south1.run.app |
| Staging build args | `NEXT_PUBLIC_SITE_ENV=staging`, `NEXT_PUBLIC_SHOW_PLACEHOLDER_BADGES=true`, `NEXT_PUBLIC_NOINDEX=true`, `NEXT_PUBLIC_SITE_URL=<staging URL>`, `NEXT_PUBLIC_CLINICFLOW_API_URL=https://clinicflow-api-staging-1071497363324.asia-south1.run.app/api/v1`, `NEXT_PUBLIC_CLINICFLOW_CLINIC_SLUG=sri-parvathi-dental-clinic`, `NEXT_PUBLIC_BOOKING_OTP_HINT=123456`, `NEXT_PUBLIC_PORTAL_BASE_URL=https://clinicflow-frontend-staging-1071497363324.asia-south1.run.app` |
| Staging clinic | `scripts/staging/setup-staging.py` created it; `python scripts/staging/apply-plan.py --admin-email <super admin>` switches it to Clinic Complete (password prompted, never stored). |
| Staging API CORS | This origin must be in `APP_CORS_ALLOWEDORIGINS` of `clinicflow-api-staging` for live booking from the browser. |

History (staging):

| Date | Commit / image tag | Revision | Notes |
| --- | --- | --- | --- |
| 2026-10-20 | `bf57d53` | `spdc-frontend-staging-00001-k6f` | First deploy after the owner's APPROVED. 15 pages 200, `/login` + `/register` 307 to the staging portal, 404 page, noindex header + robots Disallow, no ERROR logs. |
| 2026-10-20 | (ClinicFlow API, env only) | `clinicflow-api-staging-00095-8ts` | Added this origin to `APP_CORS_ALLOWEDORIGINS` (rollback `00094-xgm`). Verified: SPDC, DRSDC, SMSDC origins allowed, unknown origin refused, API 200, no ERROR logs. |
| 2026-12-01 | `7699841` | `spdc-frontend-staging-00002-p9q` | New clinic photos, Clinic Complete plan, WhatsApp off, new UI (owner asked for push + staging, 1 Dec 2026). 16 pages 200, noindex, `/login` 307 to the staging portal. |
| 2026-12-01 | (ClinicFlow staging data) | n/a | Owner ran `apply-plan.py`: staging clinic is now Clinic Complete (Small), WhatsApp override off, review link set, logo, cover and 13 gallery photos uploaded. |
| 2026-12-02 | `67b3217` | `spdc-frontend-staging-00003-88f` | Full-width photo hero, bigger photos, no "MDS" anywhere (owner feedback). Pages 200, noindex, 0 MDS mentions on 6 sampled pages. `apply-plan.py` must be re-run to update the doctor record and clinic description in ClinicFlow. |

Redeploy staging (all NEXT_PUBLIC_* values are baked in at build time):

```bash
SHA=$(git rev-parse --short HEAD)
IMG=asia-south1-docker.pkg.dev/sincere-stock-499113-f1/clinicflow/spdc-frontend:$SHA
docker build --build-arg NEXT_PUBLIC_SITE_ENV=staging --build-arg NEXT_PUBLIC_SHOW_PLACEHOLDER_BADGES=true --build-arg NEXT_PUBLIC_NOINDEX=true --build-arg NEXT_PUBLIC_SITE_URL=https://spdc-frontend-staging-1071497363324.asia-south1.run.app --build-arg NEXT_PUBLIC_CLINICFLOW_API_URL=https://clinicflow-api-staging-1071497363324.asia-south1.run.app/api/v1 --build-arg NEXT_PUBLIC_CLINICFLOW_CLINIC_SLUG=sri-parvathi-dental-clinic --build-arg NEXT_PUBLIC_BOOKING_OTP_HINT=123456 --build-arg NEXT_PUBLIC_PORTAL_BASE_URL=https://clinicflow-frontend-staging-1071497363324.asia-south1.run.app -t $IMG .
docker push $IMG
gcloud run deploy spdc-frontend-staging --project sincere-stock-499113-f1 --region asia-south1 --image $IMG
```
