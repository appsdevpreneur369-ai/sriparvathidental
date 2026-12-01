# WhatsApp: off until the owner says otherwise

Owner's instruction (1 Dec 2026): keep WhatsApp disabled for Sri Parvathi Dental Clinic; turning it on must be a flag change.

## The flag

| Where | Flag | Controls |
| --- | --- | --- |
| This repo: `content/features.json` | `whatsapp.enabled` (now `false`) | Every WhatsApp button, link, booking fallback and sentence on the website; the JSON-LD; the generated tenant file. |
| ClinicFlow247 clinic record | feature override `whatsapp` (`false` / `true`) | Messages ClinicFlow sends for this clinic. Set by `scripts/staging/apply-plan.py` from the same file, or by a super admin on the clinic's feature switches. |

## One core fix is needed before the clinic flag stops messages

**Current ClinicFlow core ignores the clinic's `whatsapp` override when sending.** Proven on 1 Dec 2026 against core `f529ee5` with a local fake gateway (`scripts/qa/whatsapp-switch.mjs`): with the override `false`, a booking still produced a WhatsApp request.

The fix is a few lines in core's WhatsApp sender. The patch is kept on the owner's machine at `docs/core-patches/whatsapp-clinic-switch.patch` (not in git: this repository is public and core is not). Only a clinic with an explicit `whatsapp: false` is affected; messages then fall back to SMS. With the patch, the same test gives: off → 0 requests, on → 1, off again → 0.

It has **not** been applied to `D:\ClinicFlow` or deployed (this repo never patches core). It needs the owner's yes, then in `D:\ClinicFlow\clinicflow-api`:

```bash
git apply D:/SPDC/docs/core-patches/whatsapp-clinic-switch.patch
```

followed by the usual API build and staging deploy.

**Until then:** WhatsApp is live on the staging platform, so a booking made for this clinic on staging can send a real WhatsApp message to the mobile number entered. Do not test with other people's numbers.

## Turning WhatsApp on (after the core fix is deployed)

1. `content/features.json` → `"whatsapp": { "enabled": true }`.
2. `npm run check` and `npm run tenant`.
3. Redeploy the website (commands in `CLAUDE.md` → Deployments).
4. `python scripts/staging/apply-plan.py --admin-email <super admin>` (turns the clinic override on and sets the WhatsApp number).
5. Confirm the platform switch (`WHATSAPP_ENABLED`) and the Meta-approved MSG91 templates on that environment.

Step 4 alone is enough to start or stop the **messages**; steps 1–3 change what the **website** shows.
