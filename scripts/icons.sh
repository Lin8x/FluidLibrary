#!/usr/bin/env bash
# Export every icon, in every size, format and variant, for every platform, from design/icons/.
# Needs Chrome (or Playwright's Chromium), which draws the SVGs the way the design was made.
#   scripts/icons.sh
source "$(dirname "$0")/lib.sh"
need node pnpm
[ -d web/node_modules ] || die "Web dependencies are not installed. Run scripts/setup.sh."
node scripts/icons.mjs
say "Icons exported. Look them over with git diff --stat, then commit."
