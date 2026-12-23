#!/usr/bin/env bash
# Joins the source parts into the single app.js the mockup standard asks for.
set -euo pipefail
cd "$(dirname "$0")"
{ echo "/* FluidLibrary mockup. Built from source/*.js by source/build.sh. Simulates screens only; every person, book and number is made up. */"; echo "{"; cat [01][0-9]-*.js ../../../design/icons/concepts.js [2-9][0-9]-*.js; echo "}"; } > ../app.js
node --check ../app.js && echo "app.js built ($(wc -l < ../app.js) lines)"
