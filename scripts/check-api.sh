#!/usr/bin/env bash
# Smoke check of the case API against a running server: bash scripts/check-api.sh [base-url]
# Key rule checked: a side's story never leaks before the verdict.
set -euo pipefail
B="${1:-http://localhost:8081}/api/cases"
j() { node -pe "JSON.parse(require('fs').readFileSync(0))$1"; }
fail() { echo "FAIL: $1"; exit 1; }

R=$(curl -sf -X POST "$B" -H 'Content-Type: application/json' -d '{"title":"Teste","category":"Casais","judge":"engracado","mode":"duelo","nameA":"A","nameB":"B","storyA":"SEGREDO-A"}')
ID=$(echo "$R" | j .case.id); T=$(echo "$R" | j .inviteToken)

curl -s "$B/$ID" | grep -q SEGREDO && fail "story A leaked before verdict"
[ "$(curl -s "$B/$ID" | j .canAnswer)" = "false" ] || fail "canAnswer without token"
[ "$(curl -s "$B/$ID?t=$T" | j .canAnswer)" = "true" ] || fail "canAnswer with token"
curl -s -X POST "$B/$ID" -H 'Content-Type: application/json' -d '{"token":"x","storyB":"y"}' | grep -q "inválido" || fail "wrong token accepted"
[ "$(curl -s -X POST "$B/$ID" -H 'Content-Type: application/json' -d "{\"token\":\"$T\",\"storyB\":\"versao B\"}" | j .case.status)" = "julgado" ] || fail "not judged"
curl -s -X POST "$B" -H 'Content-Type: application/json' -d '{"mode":"duelo"}' | grep -q "Preencha" || fail "validation"
echo "OK"
