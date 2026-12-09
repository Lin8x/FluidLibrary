#!/usr/bin/env bash
# Read-only: lists every mockup in mockups/ and whether it is current, stale, superseded or missing a link.
# Usage: ./scripts/mockup-status.sh [--json]
# Exits 1 if any approved mockup is stale, so CI can warn about it.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v jq >/dev/null || { echo "jq is required" >&2; exit 2; }
MAX_DAYS=${MOCKUP_MAX_DAYS:-90}
MAX_MINORS=${MOCKUP_MAX_MINORS:-3}
json=false; [ "${1:-}" = "--json" ] && json=true

current_version() { cat VERSION 2>/dev/null || git describe --tags --abbrev=0 2>/dev/null | sed 's/^v//' || echo ""; }
minor_of() { echo "$1" | awk -F. '{print ($1+0)*1000 + ($2+0)}'; }
now=$(date +%s); ver=$(current_version)
rows=(); stale_any=0; counts=(0 0 0 0 0) # current stale superseded draft missing

for f in mockups/*/mockup.json; do
  [ -e "$f" ] || continue
  name=$(jq -r .name "$f"); status=$(jq -r .status "$f"); link=$(jq -r '.artifact // empty' "$f")
  date=$(jq -r '.approved_on // empty' "$f"); aver=$(jq -r '.approved_version // empty' "$f"); commit=$(jq -r '.approved_commit // empty' "$f")
  mapfile -t paths < <(jq -r '.stands_for[]?' "$f")
  state=""; detail=""
  if [ "$status" = superseded ]; then
    state="superseded"; detail="replaced by $(jq -r '.superseded_by // "unknown"' "$f")"; counts[2]=$((counts[2]+1))
  elif [ -z "$link" ] || { [ "$status" = approved ] && [ ${#paths[@]} -eq 0 ]; }; then
    state="missing link"; detail=$([ -z "$link" ] && echo "not published" || echo "no source files listed"); counts[4]=$((counts[4]+1))
  elif [ "$status" != approved ]; then
    state="$status"; detail="waiting for approval"; counts[3]=$((counts[3]+1))
  else
    changed=""
    [ -n "$commit" ] && changed=$(git log --format='%h %s' "$commit"..HEAD -- "${paths[@]}" 2>/dev/null || true)
    age_days=0; [ -n "$date" ] && age_days=$(( (now - $(date -d "$date" +%s)) / 86400 ))
    minors=0; [ -n "$aver" ] && [ -n "$ver" ] && minors=$(( $(minor_of "$ver") - $(minor_of "$aver") ))
    if [ -n "$changed" ]; then state="stale"; detail="real UI changed: $(echo "$changed" | tr '\n' ';' | sed 's/;$//')"
    elif [ "$age_days" -gt "$MAX_DAYS" ]; then state="stale"; detail="approved $age_days days ago"
    elif [ "$minors" -ge "$MAX_MINORS" ]; then state="stale"; detail="$minors minor releases old"
    else state="current"; fi
    if [ "$state" = stale ]; then stale_any=1; counts[1]=$((counts[1]+1)); else counts[0]=$((counts[0]+1)); fi
  fi
  rows+=("$(jq -cn --arg n "$name" --arg s "$state" --arg st "$status" --arg l "$link" --arg d "$date" --arg v "$aver" --arg c "$commit" --arg x "$detail" \
    '{name:$n,state:$s,status:$st,artifact:$l,approved_on:$d,approved_version:$v,approved_commit:$c,detail:$x}')")
done

summary="Mockups: ${counts[0]} current, ${counts[1]} stale, ${counts[2]} superseded, ${counts[3]} awaiting approval, ${counts[4]} missing link"
if $json; then
  printf '%s\n' "${rows[@]:-}" | jq -s --arg s "$summary" '{mockups: map(select(. != null)), summary: $s}'
else
  for r in "${rows[@]:-}"; do
    [ -n "$r" ] || continue
    echo "$r" | jq -r '"\(.name)\t\(.state)\t\(.artifact)\t\(if .approved_on != "" then "approved \(.approved_on) at \(.approved_version) (\(.approved_commit))" else "" end)\t\(.detail)"'
  done | column -t -s $'\t'
  echo "$summary"
fi
exit $stale_any
