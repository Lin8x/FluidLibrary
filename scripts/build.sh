#!/usr/bin/env bash
# Build release artifacts into dist/ with their final (stable) names.
#   scripts/build.sh [web|desktop|android|server|docker|all]
source "$(dirname "$0")/lib.sh"
need cargo
mkdir -p dist
os="$(uname -s)"; arch="$(uname -m)"; [ "$arch" = arm64 ] && arch=aarch64

web() {
  say "Web app (PWA)"
  need_web
  pnpm --dir web run build
  (cd web/dist && rm -f "$ROOT/dist/FluidLibrary-web.zip" && zip -qr "$ROOT/dist/FluidLibrary-web.zip" .)
}

server() {
  say "Server"
  cargo build --release -p fluidlibrary-server
  cp target/release/fluidlibrary-server "dist/fluidlibrary-server-$(uname -s | tr A-Z a-z)-$arch"
}

desktop() {
  say "Desktop ($os $arch)"
  # TAURI_TARGET (e.g. universal-apple-darwin) and TAURI_ARGS come from CI.
  # shellcheck disable=SC2086
  tauri build ${TAURI_TARGET:+--target $TAURI_TARGET} ${TAURI_ARGS:-}
  rel=target/${TAURI_TARGET:+$TAURI_TARGET/}release
  b=$rel/bundle
  case "$os" in
    Linux)
      deb_arch=$([ "$arch" = x86_64 ] && echo amd64 || echo arm64)
      cp "$b"/deb/*.deb "dist/FluidLibrary-linux-$deb_arch.deb"
      cp "$b"/rpm/*.rpm "dist/FluidLibrary-linux-$arch.rpm"
      cp "$b"/appimage/*.AppImage "dist/FluidLibrary-linux-$arch.AppImage"
      for s in "$b"/appimage/*.AppImage.sig; do [ -f "$s" ] && cp "$s" "dist/FluidLibrary-linux-$arch.AppImage.sig"; done
      # Plain tarball for install.sh, COPR/OBS and anyone who wants no package manager.
      t="$(mktemp -d)/FluidLibrary"; mkdir -p "$t"
      cp "$rel/fluidlibrary" "$t/"
      cp packaging/linux/io.github.lin8x.fluidlibrary.desktop packaging/linux/io.github.lin8x.fluidlibrary.metainfo.xml install.sh LICENSE "$t/"
      sed -i "s/@VERSION@/$VERSION/; s/@DATE@/$(date +%F)/" "$t/io.github.lin8x.fluidlibrary.metainfo.xml"
      cp apps/desktop/src-tauri/icons/128x128@2x.png "$t/icon.png"  # older install.sh copies look for this name
      cp -R apps/desktop/src-tauri/icons/linux "$t/icons"
      tar -C "$(dirname "$t")" -czf "dist/FluidLibrary-linux-$arch.tar.gz" FluidLibrary
      ;;
    Darwin)
      cp "$b"/dmg/*.dmg dist/FluidLibrary-macos-universal.dmg
      for s in "$b"/macos/*.app.tar.gz; do [ -f "$s" ] && cp "$s" dist/FluidLibrary-macos-universal.app.tar.gz; done  # updater bundle (release builds only)
      for s in "$b"/macos/*.app.tar.gz.sig; do [ -f "$s" ] && cp "$s" dist/FluidLibrary-macos-universal.app.tar.gz.sig; done
      true  # the optional copies above must not fail the build
      ;;
    MINGW*|MSYS*|CYGWIN*)
      cp "$b"/nsis/*-setup.exe dist/FluidLibrary-windows-x64-setup.exe
      for s in "$b"/nsis/*-setup.exe.sig; do [ -f "$s" ] && cp "$s" dist/FluidLibrary-windows-x64-setup.exe.sig; done
      cp "$b"/msi/*.msi dist/FluidLibrary-windows-x64.msi
      t="$(mktemp -d)"; cp "$rel/fluidlibrary.exe" "$t/FluidLibrary.exe"; cp LICENSE "$t/"
      echo "This file makes FluidLibrary portable: it updates itself in place." > "$t/portable.txt"
      (cd "$t" && 7z a -tzip "$ROOT/dist/FluidLibrary-windows-x64-portable.zip" . >/dev/null)
      ;;
  esac
}

android() {
  say "Android"
  [ -d apps/desktop/src-tauri/gen/android ] || tauri android init --ci
  scripts/android-icons.sh
  scripts/android-signing.sh
  tauri android build --apk
  apk="$(ls apps/desktop/src-tauri/gen/android/app/build/outputs/apk/universal/release/*.apk | head -1)"
  cp "$apk" dist/FluidLibrary.apk
}


docker_img() {
  say "Docker image"
  docker build -t ghcr.io/lin8x/fluidlibrary:dev .
}

case "${1:-all}" in
  web) web ;; server) server ;; desktop) desktop ;; android) android ;; docker) docker_img ;;
  all) web; server; desktop ;;
  *) die "unknown platform $1" ;;
esac
ls -la dist
