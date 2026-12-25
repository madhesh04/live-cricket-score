#!/usr/bin/env bash
# Applies all migrations to a throwaway Postgres and checks the access rules.
# Needs the Postgres server binaries. Run as a non-root user.
# The server is stopped on exit; its data stays in the printed temp directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
bin=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | tail -1)}
dir=$(mktemp -d)
echo "Test database directory: $dir"
trap '"$bin/pg_ctl" -D "$dir/data" stop >/dev/null 2>&1 || true' EXIT
"$bin/initdb" -D "$dir/data" -U postgres >/dev/null
"$bin/pg_ctl" -D "$dir/data" -l "$dir/log" -o "-k $dir -c listen_addresses=''" -w start >/dev/null
run() { psql -h "$dir" -U postgres -d postgres -q -v ON_ERROR_STOP=1 -f "$1"; }
run "$here/stubs.sql"
for f in "$here"/../migrations/*.sql; do run "$f"; done
run "$here/rls.sql"
run "$here/wicket_limits.sql"
run "$here/undo.sql"
run "$here/account.sql"
"$here/account_race.sh" "$dir"
