#!/usr/bin/env bash
# Starts the LOCAL stack (after setup.sh): Postgres :55433, ClinicFlow API :8089, branded portal :3301, SPDC site :3300.
# Logs in .local-stack/*.log. Stop with: bash scripts/local-stack/stop.sh
# Usage: bash scripts/local-stack/start.sh [--prod]   (--prod serves the site's production build instead of `next dev`)
# Ports busy with another project? API_PORT=8097 SITE_PORT=3310 PORTAL_PORT=3311 bash scripts/local-stack/start.sh
# (build the site with the matching NEXT_PUBLIC_CLINICFLOW_API_URL / NEXT_PUBLIC_SITE_URL first).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STACK="$ROOT/.local-stack"
PG_BIN="${PG_BIN:-/c/Program Files/PostgreSQL/18/bin}"
PG_PORT="${PG_PORT:-55433}"
API_PORT="${API_PORT:-8089}"
SITE_PORT="${SITE_PORT:-3300}"
PORTAL_PORT="${PORTAL_PORT:-3301}"
# Never start on top of someone else's server.
for port in "$API_PORT" "$SITE_PORT"; do
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then echo "port $port is already in use -- set API_PORT / SITE_PORT"; exit 1; fi
done
cd "$STACK"

"$PG_BIN/pg_ctl.exe" -D pgdata status > /dev/null 2>&1 || "$PG_BIN/pg_ctl.exe" -D pgdata -o "-p $PG_PORT -c listen_addresses=localhost" -l pg.log start

# A fresh random JWT secret per start (local only): existing sessions simply log in again.
JWT="$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")"
nohup java -jar clinicflow-api/target/clinicflow-api-0.0.1-SNAPSHOT.jar \
  --server.port="$API_PORT" \
  --spring.datasource.url="jdbc:postgresql://localhost:$PG_PORT/clinic_flow" \
  --spring.datasource.username=postgres --spring.datasource.password=postgres \
  --spring.jpa.show-sql=false \
  --app.jwt.secret="$JWT" \
  --app.cors.allowed-origins="http://localhost:$SITE_PORT,http://localhost:$PORTAL_PORT,http://spdc.localhost:$PORTAL_PORT" \
  --app.frontend-url="http://localhost:$PORTAL_PORT" --app.base-url="http://localhost:$PORTAL_PORT" \
  --app.email.enabled=false > api.log 2>&1 &
echo "API starting (log: .local-stack/api.log) — email/SMS/WhatsApp are OFF (dry-run, OTP 123456)"
until grep -qE "Started ClinicflowApplication|APPLICATION FAILED" api.log 2>/dev/null; do sleep 2; done
grep -q "Started ClinicflowApplication" api.log || { echo "API failed — see .local-stack/api.log"; exit 1; }

# The portal is optional: skipped when its build is missing (core's font download can fail) or its port is taken.
if [ -f clinicflow-frontend/.next/BUILD_ID ] && ! (exec 3<>"/dev/tcp/127.0.0.1/$PORTAL_PORT") 2>/dev/null; then
  (cd clinicflow-frontend && nohup ./node_modules/.bin/next start -p "$PORTAL_PORT" > ../portal.log 2>&1 &)
fi
cd "$ROOT"
if [ "${1:-}" = "--prod" ]; then
  nohup npx next start -p "$SITE_PORT" > .local-stack/site.log 2>&1 &
else
  nohup npx next dev -p "$SITE_PORT" > .local-stack/site.log 2>&1 &
fi
sleep 8
cat <<EOF

Local stack is up:
  SPDC website ............ http://localhost:$SITE_PORT
  ClinicFlow portal ....... http://localhost:$PORTAL_PORT   (only if it built)
  ClinicFlow API .......... http://localhost:$API_PORT/api/v1
Test logins: .local-stack/test-logins.json (run node scripts/local-stack/seed.mjs first)
EOF
