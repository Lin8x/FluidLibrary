cask "fluidlibrary" do
  version "@VERSION@"
  sha256 "@SHA256:FluidLibrary-macos-universal.dmg@"

  url "https://github.com/Lin8x/FluidLibrary/releases/download/v#{version}/FluidLibrary-macos-universal.dmg"
  name "FluidLibrary"
  desc "Your ebook library and reader, private and offline"
  homepage "https://github.com/Lin8x/FluidLibrary"

  livecheck do
    url :url
    strategy :github_latest
  end

  # Homebrew owns updates for this install; the app shows `brew upgrade` instead of self-updating.
  auto_updates false
  depends_on macos: ">= :big_sur"

  app "FluidLibrary.app"

  # Not notarized (no paid Apple Developer account yet): clear the quarantine flag so
  # Gatekeeper doesn't block the first launch. See README > macOS.
  postflight do
    system_command "/usr/bin/xattr", args: ["-dr", "com.apple.quarantine", "#{appdir}/FluidLibrary.app"], sudo: false
  end

  zap trash: [
    "~/Library/Application Support/io.github.lin8x.fluidlibrary",
    "~/Library/Caches/io.github.lin8x.fluidlibrary",
    "~/Library/WebKit/io.github.lin8x.fluidlibrary",
    "~/Library/Saved Application State/io.github.lin8x.fluidlibrary.savedState",
  ]
end
