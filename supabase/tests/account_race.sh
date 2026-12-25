#!/usr/bin/env bash
# Two admins delete their accounts at the same moment. Exactly one may succeed.
# Usage (from run.sh): account_race.sh <socket-dir>
set -euo pipefail
q() { psql -h "$1" -U postgres -d postgres -q -v ON_ERROR_STOP=1 "${@:2}"; }
a=00000000-0000-0000-0000-0000000000c1
b=00000000-0000-0000-0000-0000000000c2
q "$1" -c "DELETE FROM auth.users; INSERT INTO auth.users VALUES ('$a'), ('$b'); UPDATE user_roles SET role = 'admin';"
call() { q "$1" -c "BEGIN; SET ROLE authenticated; SET request.jwt.claim.sub = '$2'; SELECT delete_own_account(); SELECT pg_sleep(2); COMMIT;" >/dev/null 2>&1; }
call "$1" $a & first=$!
sleep 0.5
call "$1" $b || true
wait $first || true
left=$(q "$1" -tA -c "SELECT count(*) FROM user_roles WHERE role = 'admin'")
[ "$left" = 1 ] || { echo "ERROR: $left admins left after two concurrent deletions"; exit 1; }
echo "ACCOUNT RACE TEST PASSED"
