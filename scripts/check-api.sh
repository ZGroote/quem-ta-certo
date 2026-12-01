#!/usr/bin/env bash
# Smoke check of the API against a running server: bash scripts/check-api.sh [base-url]
# Opening a case needs login: set QA_TOKEN to the access token of a test account to run the full flow.
#   (browser devtools > Application > Local Storage > sb-...-auth-token > access_token)
# Rules checked: stories never leak before the verdict; only both sides together can publish a case;
# "rapido" cases never go public; voting/reporting/admin need login.
set -euo pipefail
BASE="${1:-http://localhost:8081}"
B="$BASE/api/cases"
j() { node -pe "JSON.parse(require('fs').readFileSync(0))$1"; }
post() { curl -s -X POST "$1" -H 'Content-Type: application/json' -d "$2"; }
authpost() { curl -s -X POST "$1" -H 'Content-Type: application/json' -H "Authorization: Bearer $QA_TOKEN" -d "$2"; }
code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }
fail() { echo "FAIL: $1"; exit 1; }

# Delete the cases this script creates (also on failure), so test data never shows up in the real app.
CREATED=()
cleanup() {
  [ -f .env.local ] && set -a && . ./.env.local && set +a
  for id in "${CREATED[@]}"; do
    curl -s -o /dev/null -X DELETE "$SUPABASE_URL/rest/v1/cases?id=eq.$id" \
      -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY"
  done
}
trap cleanup EXIT

NEW='{"title":"Teste","category":"Casais","judge":"engracado","mode":"duelo","nameA":"A","nameB":"B","storyA":"SEGREDO-A"}'
[ "$(code -X POST "$B" -H 'Content-Type: application/json' -d "$NEW")" = "401" ] || fail "case created without login"
[ "$(code "$BASE/api/admin")" = "401" ] || fail "anonymous admin"
[ "$(code "$BASE/api/me")" = "401" ] || fail "anonymous me"
[ "$(code "$B/abc")" = "404" ] || fail "malformed id should be 404"
if [ -z "${QA_TOKEN:-}" ]; then echo "OK (anonymous checks only; set QA_TOKEN for the full flow)"; exit 0; fi

R=$(authpost "$B" "$NEW")
ID=$(echo "$R" | j .case.id); CREATED+=("$ID"); T=$(echo "$R" | j .inviteToken); D=$(echo "$R" | j .ownerToken)

curl -s "$B/$ID" | grep -q SEGREDO && fail "story A leaked before verdict"
[ "$(curl -s "$B/$ID" | j .canAnswer)" = "false" ] || fail "canAnswer without token"
[ "$(curl -s "$B/$ID?t=$T" | j .canAnswer)" = "true" ] || fail "canAnswer with token"
[ "$(curl -s "$B/$ID?dono=$D" | j .role)" = "a" ] || fail "owner token not recognized"
curl -s "$B/$ID?dono=$D" | grep -q "\"inviteToken\":\"$T\"" || fail "owner can't see invite"
curl -s "$B/$ID" | grep -q inviteToken && fail "invite token leaked to stranger"
post "$B/$ID" '{"token":"x","storyB":"y"}' | grep -q "inválido" || fail "wrong token accepted"
[ "$(post "$B/$ID" "{\"token\":\"$T\",\"storyB\":\"versao B\"}" | j .case.status)" = "julgado" ] || fail "not judged"

[ "$(code -X POST "$B/$ID/publish" -H 'Content-Type: application/json' -d '{"public":true}')" = "403" ] || fail "stranger published"
[ "$(post "$B/$ID/publish" "{\"dono\":\"$D\",\"public\":true}" | j .case.isPublic)" = "false" ] || fail "public with one consent"
[ "$(post "$B/$ID/publish" "{\"t\":\"$T\",\"public\":true}" | j .case.isPublic)" = "true" ] || fail "not public with both consents"
curl -s "$BASE/api/public?sort=recentes" | grep -q "$ID" || fail "public list missing case"
curl -s "$BASE/api/public" | grep -q SEGREDO && fail "public list leaks stories"

RQ=$(authpost "$B" '{"title":"Rapido","category":"Amigos","judge":"serio","mode":"rapido","nameA":"A","nameB":"B","storyA":"x","storyB":"y"}')
RID=$(echo "$RQ" | j .case.id); CREATED+=("$RID"); RD=$(echo "$RQ" | j .ownerToken)
[ "$(code -X POST "$B/$RID/publish" -H 'Content-Type: application/json' -d "{\"dono\":\"$RD\",\"public\":true}")" = "400" ] || fail "rapido case publishable"

[ "$(code -X POST "$B/$ID/vote" -H 'Content-Type: application/json' -d '{"side":"a"}')" = "401" ] || fail "anonymous vote"
[ "$(code -X POST "$B/$ID/report" -H 'Content-Type: application/json' -d '{"reason":"x"}')" = "401" ] || fail "anonymous report"
authpost "$B" '{"mode":"duelo"}' | grep -q "Preencha" || fail "validation"
authpost "$B" '{"title":"veja meusite.com","category":"Amigos","judge":"serio","mode":"duelo","nameA":"A","nameB":"B","storyA":"x"}' | grep -q "links não" || fail "link accepted"
echo "OK"
