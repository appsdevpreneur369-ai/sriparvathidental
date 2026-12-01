#!/usr/bin/env python3
"""
Switch on everything in SPDC's plan for the already-onboarded clinic on STAGING (or the local test stack).
Run by a SUPER_ADMIN, after scripts/staging/setup-staging.py has created the clinic. Reads tenant/sri-parvathi.json.

  1. Assigns the bundle (Clinic Complete) and volume band: PUT /clinics/{id}/entitlements
  2. Sets the clinic feature switches, including whatsapp on/off: PATCH /clinics/{id}/features
  3. Google review link, logo colours, WhatsApp number/link (cleared while WhatsApp is off): PUT /clinics/{id}
  4. Makes sure appointment reminders are on
  5. Uploads the logo, cover photo and gallery photos (the clinic's own; skips captions already there)
  6. Reads everything back and checks it. Exit code 1 if any check fails.

Safe to re-run. The password is asked for at the prompt and never written anywhere.

    python scripts/staging/apply-plan.py --admin-email <super admin email>
    python scripts/staging/apply-plan.py --admin-email <email> --dry-run     (read-only: shows what is different)

Flipping WhatsApp later: set content/features.json -> npm run tenant -> run this again (or, in the super admin
screen, toggle the clinic's "whatsapp" feature). See docs/WHATSAPP.md.
"""
import argparse
import getpass
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

STAGING = "https://clinicflow-api-staging-1071497363324.asia-south1.run.app/api/v1"
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "qa" / "staging"


def call(base, method, path, token=None, body=None, data=None, content_type="application/json"):
    payload = data if data is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(base + path, method=method, data=payload,
                                 headers={"Content-Type": content_type, **({"Authorization": "Bearer " + token} if token else {})})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            raw = r.read().decode()
            parsed = json.loads(raw) if raw else None
            return r.status, (parsed.get("data", parsed) if isinstance(parsed, dict) and "success" in parsed else parsed)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def multipart(file, fields=None):
    boundary = "----SpdcApplyPlanBoundary"
    mime = "image/png" if file.suffix.lower() == ".png" else "image/jpeg"
    parts = []
    for name, value in (fields or {}).items():
        parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n".encode())
    parts.append((f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{file.name}\"\r\n"
                  f"Content-Type: {mime}\r\n\r\n").encode() + file.read_bytes() + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--admin-email", required=True)
    ap.add_argument("--base-url", default=STAGING)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--skip-images", action="store_true", help="for the local stack, which has no image storage")
    args = ap.parse_args()
    base = args.base_url.rstrip("/")
    local = base.startswith(("http://localhost", "http://127.0.0.1"))
    if not local and "staging" not in base:
        sys.exit("This script is for STAGING or the local test stack only.")
    # SPDC_ADMIN_PASSWORD is honoured for the local throwaway stack only; staging always prompts.
    password = (os.environ.get("SPDC_ADMIN_PASSWORD") if local else None) or getpass.getpass(f"SUPER_ADMIN password for {args.admin_email}: ")

    status, auth = call(base, "POST", "/auth/login", body={"email": args.admin_email, "password": password})
    role = (auth.get("user") or {}).get("role") if isinstance(auth, dict) else None
    if status != 200 or role not in ("SUPER_ADMIN", "ROLE_SUPER_ADMIN"):
        sys.exit(f"Login failed or not a super admin (HTTP {status}, role {role}).")
    token = auth["accessToken"]

    tenant = json.loads((ROOT / "tenant" / "sri-parvathi.json").read_text(encoding="utf-8"))
    want = tenant["clinic"]
    if not want.get("bundle"):
        sys.exit("The tenant file has no bundle -- check content/plan.json and run: npm run tenant")
    status, public = call(base, "GET", f"/clinics/public/{want['slug']}")
    if status != 200:
        sys.exit(f"Clinic {want['slug']} not found (HTTP {status}). Run setup-staging.py first.")
    cid = public["id"]
    print(f"clinic {want['slug']}  id {cid}")

    want_doctors = tenant.get("doctors", [])
    failures = []

    def step(label, status, body=None, ok=(200, 201, 204)):
        good = status in ok
        print(f"  {'ok  ' if good else 'FAIL'} {label} (HTTP {status})" + ("" if good else f" {body}"))
        if not good:
            failures.append(label)
        return good

    def current():
        _, clinic = call(base, "GET", f"/clinics/{cid}", token)
        _, ent = call(base, "GET", f"/clinics/{cid}/entitlements", token)
        return clinic or {}, ent if isinstance(ent, dict) else {}

    clinic, ent = current()
    print(f"before: plan={clinic.get('plan')} bundle={ent.get('bundle')} band={ent.get('volumeBand')} "
          f"overrides={clinic.get('featureOverrides')}")

    if not args.dry_run:
        print("1 bundle")
        if ent.get("bundle") != want["bundle"] or ent.get("volumeBand") != want["volumeBand"]:
            step("assign bundle", *call(base, "PUT", f"/clinics/{cid}/entitlements", token,
                                         {"bundle": want["bundle"], "volumeBand": want["volumeBand"], "branded": False}))
        else:
            print("  ok   already assigned")

        print("2 feature switches")
        clinic, _ = current()
        overrides = dict(clinic.get("featureOverrides") or {})
        overrides.update(want["featureOverrides"])
        step(f"overrides {want['featureOverrides']}", *call(base, "PATCH", f"/clinics/{cid}/features", token, {"overrides": overrides}))

        print("3 clinic profile")
        step("review link, colours, WhatsApp fields", *call(base, "PUT", f"/clinics/{cid}", token, {
            "googleReviewLink": want["googleReviewLink"] or "",
            "themeTokens": want["themeTokens"],
            "whatsappNumber": want["whatsappNumber"],
            "socialLinks": want["socialLinks"],
            "description": want["description"],
        }))

        print("3b doctor record (no degree shown anywhere)")
        status, doctors = call(base, "GET", f"/clinics/{cid}/doctors", token)
        for doc in want_doctors if status == 200 else []:
            match = next((d for d in doctors if (d.get("firstName") or "").lower() == doc["firstName"].lower()), None)
            if not match:
                print(f"  --   {doc['firstName']} not found, skipped")
                continue
            step(f"doctor {doc['firstName']}: specialization and profile text", *call(base, "PUT", f"/clinics/{cid}/doctors/{match['id']}", token, {
                "lastName": doc["lastName"], "qualification": doc.get("qualification") or "", "specialization": doc["specialization"], "bio": doc["bio"]}))

        print("4 reminders")
        # Saving a settings row without a reminder time silently switches reminders off in core, so always keep one:
        # the clinic's own times if it has chosen any, otherwise the platform default of 2 hours before.
        status, have = call(base, "GET", f"/clinics/{cid}/notification-settings", token)
        if step("read reminder settings", status, have):
            if have.get("reminderEnabled") and have.get("reminderOffsetsMinutes"):
                print(f"  ok   already on, {have['reminderOffsetsMinutes']} minutes before")
            else:
                step("reminder on, 120 minutes before", *call(base, "PATCH", f"/clinics/{cid}/notification-settings", token,
                                                              {"reminderEnabled": True, "reminderOffsetsMinutes": [120]}))

        if args.skip_images:
            print("5 images skipped (--skip-images)")
        else:
            print("5 images")
            body, ctype = multipart(ROOT / "public" / "brand" / "logo-mark.png")
            step("logo", *call(base, "POST", f"/clinics/{cid}/upload-image?type=logo", token, data=body, content_type=ctype))
            body, ctype = multipart(ROOT / want["coverPhoto"])
            step("cover photo", *call(base, "POST", f"/clinics/{cid}/upload-image?type=cover", token, data=body, content_type=ctype))
            status, branches = call(base, "GET", f"/clinics/{cid}/branches", token)
            if step("branches", status, branches) and branches:
                branch = branches[0]["id"]
                _, have = call(base, "GET", f"/clinics/{cid}/branches/{branch}/gallery", token)
                captions = {g.get("caption") for g in have or [] if isinstance(g, dict)}
                for g in want["gallery"]:
                    if g["caption"] in captions:
                        print(f"  ok   gallery '{g['caption']}' already there")
                        continue
                    body, ctype = multipart(ROOT / g["file"], {"caption": g["caption"]})
                    step(f"gallery '{g['caption']}'", *call(base, "POST", f"/clinics/{cid}/branches/{branch}/gallery", token,
                                                            data=body, content_type=ctype))

    print("6 check")
    clinic, ent = current()
    _, public = call(base, "GET", f"/clinics/public/{want['slug']}")
    features = set(ent.get("features") or [])
    wa = want["featureOverrides"]["whatsapp"]
    checks = {
        "bundle is Clinic Complete": ent.get("bundle") == want["bundle"],
        "volume band": ent.get("volumeBand") == want["volumeBand"],
        "modules WEBSITE + BOOKING_REMINDERS + REVIEW_BOOSTER": set(ent.get("modules") or []) == {"WEBSITE", "BOOKING_REMINDERS", "REVIEW_BOOSTER"},
        "online booking, prescriptions, email, SMS, gallery, basic analytics, review booster, website":
            {"online_booking", "prescriptions", "email", "sms", "gallery", "analytics_basic", "review_booster", "website", "logo_colours"} <= features,
        f"whatsapp switch is {'ON' if wa else 'OFF'}": ("whatsapp" in features) == wa,
        "dental suite on": "dental_suite" in features,
        "not white-label": public.get("whiteLabel") is False,
        "online booking available publicly": public.get("onlineBooking") is True,
        "Google review link set": (clinic.get("googleReviewLink") or "") == (want["googleReviewLink"] or ""),
        "clinic is ACTIVE": clinic.get("status") == "ACTIVE",
        "WhatsApp number matches the switch": (public.get("whatsappNumber") or "") == want["whatsappNumber"],
    }
    _, reminders = call(base, "GET", f"/clinics/{cid}/notification-settings", token)
    checks["appointment reminder on, with a time before the visit"] = bool(
        isinstance(reminders, dict) and reminders.get("reminderEnabled") and reminders.get("reminderOffsetsMinutes"))
    if not args.skip_images:
        checks["public gallery shows photos"] = public.get("hasGallery") is True
    for label, good in checks.items():
        print(f"  {'PASS' if good else 'FAIL'} {label}")
        if not good:
            failures.append(label)

    OUT.mkdir(parents=True, exist_ok=True)
    report = {"api": base, "dryRun": args.dry_run, "clinicId": cid, "bundle": ent.get("bundle"), "bundleName": ent.get("bundleName"),
              "features": sorted(features), "messageAllowance": ent.get("monthlyMessageAllowance"), "checks": checks}
    (OUT / ("apply-plan.local.json" if local else "apply-plan.staging.json")).write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\n{'All checks passed.' if not failures else str(len(set(failures))) + ' check(s) failed.'}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
