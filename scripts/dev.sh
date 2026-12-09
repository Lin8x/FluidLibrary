#!/usr/bin/env bash
# Run the app with live reload.
#   scripts/dev.sh [web|desktop|server|android|ios]   (default: web)
source "$(dirname "$0")/lib.sh"
case "${1:-web}" in
  web) need_web; pnpm --dir web run dev ;;
  desktop) need_web; tauri dev ;;
  android) need_web; [ -d apps/desktop/src-tauri/gen/android ] && scripts/android-icons.sh; tauri android dev ;;
  server) need cargo; FL_DATA_DIR="${FL_DATA_DIR:-$ROOT/target/dev-data}" FL_WEB_DIR="${FL_WEB_DIR:-$ROOT/web/dist}" cargo run -p fluidlibrary-server ;;
  ios) apps/ios/scripts/build-rust.sh && (cd apps/ios && xcodegen generate && open FluidLibrary.xcodeproj) ;;
  *) die "unknown target $1" ;;
esac
