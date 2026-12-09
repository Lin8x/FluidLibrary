#!/usr/bin/env bash
# Lists each mockup's status and whether the real files it stands for changed after approval.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v jq >/dev/null || { echo "jq is required" >&2; exit 1; }
for f in mockups/*/mockup.json; do
  [ -e "$f" ] || continue
  name=$(jq -r .name "$f"); status=$(jq -r .status "$f"); commit=$(jq -r '.approved_commit // empty' "$f")
  state="$status"
  if [ "$status" = approved ] && [ -n "$commit" ]; then
    mapfile -t paths < <(jq -r '.stands_for[]' "$f")
    if [ ${#paths[@]} -gt 0 ] && [ -n "$(git log --oneline "$commit"..HEAD -- "${paths[@]}" 2>/dev/null)" ]; then state="STALE (real UI changed since $commit)"; else state="current"; fi
  fi
  printf '%-16s %s\n' "$name" "$state"
done
