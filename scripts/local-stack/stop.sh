#!/usr/bin/env bash
# Stops the LOCAL stack started by start.sh, then the throwaway Postgres.
# Only processes that belong to THIS project are stopped (command line mentions this folder or its database port):
# other projects on this machine use the same port numbers and must never be killed.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PG_BIN="${PG_BIN:-/c/Program Files/PostgreSQL/18/bin}"
PG_PORT="${PG_PORT:-55433}"
ROOT_WIN="$(cygpath -w "$ROOT")"
for port in "${SITE_PORT:-3300}" "${PORTAL_PORT:-3301}" "${API_PORT:-8089}"; do
  powershell.exe -NoProfile -Command "\$ids = (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue).OwningProcess | Select-Object -Unique
    foreach (\$x in \$ids) {
      \$c = (Get-CimInstance Win32_Process -Filter \"ProcessId=\$x\").CommandLine
      if (\$c -and (\$c.Contains('$ROOT_WIN\\') -or \$c.Contains('localhost:$PG_PORT/'))) { Stop-Process -Id \$x -Confirm:\$false; 'stopped :$port (pid ' + \$x + ')' }
      else { 'left :$port alone (pid ' + \$x + ' belongs to something else)' }
    }"
done
"$PG_BIN/pg_ctl.exe" -D "$ROOT/.local-stack/pgdata" stop -m fast
