# SPDC — items to collect from Sri Parvathi Dental Clinic

Last updated 1 Dec 2026. Everything below is on the site as a **placeholder** (shown with a "Draft" badge on local and staging builds). Where each value goes: `docs/EDITING.md`.

| # | Item | Why it matters | Current placeholder | Where it goes |
| --- | --- | --- | --- | --- |
| 1 | **Clinic email** (kept as a placeholder on purpose) | Contact page, footer, JSON-LD, ClinicFlow clinic record | Hidden; `null` in the tenant file | `clinic.json → email`. Steps: EDITING.md → "Swapping in the clinic email or registration number" |
| 2 | **Update the Google Business listing phone** from 089546 56789 to **+91 78939 36489** (now used for calls and WhatsApp) | Google and the website must show the same number (local SEO, fewer wrong calls) | Website already uses the new number | Google Business Profile (clinic owner) |
| 3 | **Dr. Ramakanth's surname, MDS specialty branch, years of experience** | Doctor page; core requires a surname (stored as "Ramakanth MDS" for now) | "Dr. Ramakanth, MDS"; no experience shown | `content/doctors.json` |
| 4 | **Dr. Ramakanth's State Dental Council registration number** (kept as a placeholder on purpose) | **Required before any real e-prescription** (printed on the legal Rx PDF) | `PENDING-VERIFICATION-RAMAKANTH` | `doctors.json → registrationNumber`. Steps: EDITING.md → same section |
| 5 | **Other dentists / visiting specialists** — especially for implants and braces/aligners | Routing, treatment pages, booking ("choose your doctor" appears automatically with 2+) | Everything goes to Dr. Ramakanth for a first consultation, with a note | `doctors.json`, `services.json`, `routing.json` |
| 6 | **Doctor photo** | Trust | Initials avatar (never a stock photo) | `images.json` + `doctors.json → photo` |
| 7 | **More clinic photos** (signboard / building entrance, Dr. Ramakanth at work, the team) | Easier to find, more trust | 13 own photos live (1 Dec 2026). A few are soft or dim; brighter retakes of the waiting area and second room would help | `images/` → `npm run photos` → `images.json`, `gallery.json` |
| 8 | **Website domain** | Canonical URLs, sitemap, email | none | `NEXT_PUBLIC_SITE_URL` |
| 9 | **Login emails** for the owner, front desk and each doctor | ClinicFlow accounts (invite by email) | Placeholder aliases of our test inbox | `scripts/build-tenant.mjs` → `npm run tenant` |
| 10 | **Copy review**: tagline, About story, home hero, FAQs, emergency page, treatment pages | Accuracy and tone | Drafts we wrote (no invented facts) | `clinic.json`, `about.json`, `home.json`, `faqs.json`, `emergency.json`, `services.json` |
| 11 | **Areas served** (Tadepalli, Undavalli, Mangalagiri, Vijayawada, Guntur?) | Local SEO (`areaServed`) | Draft list | `clinic.json → areaServed` |
| 12 | **Patient education review**: Dr. Ramakanth checks the 4 articles | Medical accuracy | `reviewStatus: pending` | `content/education/*.md` |
| 13 | **Legal review** (Privacy under the DPDP Act 2023, Terms, Disclaimer, Cookies) and a named **grievance officer** | Legal compliance | Drafts | `content/legal/*.md` |
| 14 | **Consent wording** on the booking form | DPDP consent | Draft sentence | `booking.json → consent` |
| 15 | **Social media profiles** | Footer, `sameAs` | Greyed-out icons | `content/social.json` |
| 16 | Before/after photos (optional; real and consented only) | Home page | Section hidden | `home.json → beforeAfter` |

**Already confirmed (20 Oct 2026):** clinic name; address (First Floor, Perreddy Complex, Pathur Road Cross, Tadepalle 522501) and map pin; **+91 78939 36489 for both calls and WhatsApp**; **clinic logo + favicon** (our design, `images/spdc-logo.svg`); hours from Google (Mon–Sat 9:30 AM–9:30 PM, Sun 10 AM–2 PM); Google rating (dated); Dr. Ramakanth, MDS leads the clinic. **1 Dec 2026:** plan **Clinic Complete** (replaces Enterprise; no white-label or hosted subdomain); WhatsApp **switched off** until the owner says otherwise.

## Status after the owner's answers (1 Dec 2026)

| # | Item | Status |
| --- | --- | --- |
| A | Plan on staging | **Done 1 Dec 2026.** `apply-plan.py` ran against staging: Clinic Complete, WhatsApp switch off, review link, logo, cover photo and 13 gallery photos, all 13 checks passed. |
| B | Core WhatsApp fix (per-clinic flag) | **On hold** at the owner's request. Until it is deployed, WhatsApp is live on the staging platform: no test bookings with other people's numbers. See `docs/WHATSAPP.md`. |
| C | Volume band | **Confirmed Small** (up to 100 appointments a month). |
| D | Clinic tour wording | Waiting for the clinic to confirm the item names in `content/tour.json` (autoclave, UV chamber, X-ray unit). |
| E | Clinic email and Dr. Ramakanth's registration number | Waiting for the clinic. Swap steps in `docs/EDITING.md`. |

## Blockers outside the clinic (ClinicFlow team)

- **Fixed on staging 20 Oct 2026, production pending:** appointment history readable by other patients / other clinics' doctors (api `765f70c`, staging `clinicflow-api-staging-00096-9sh`); WalkWell physiotherapy copy and Specialties menu shown on every clinic's portal pages (fe `3a4c03f`, staging `clinicflow-frontend-staging-00100-9gz`). Both must reach production before SPDC goes live there.
- Google sign-in on the staging portal fails ("origin not allowed for this client ID"): add the staging portal origin to the OAuth client in Google Cloud console.
- Core `HEAD` fails `next build` lint, so the local portal is built with `--no-lint`.
