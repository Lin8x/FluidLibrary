<div align="center">

<img src="docs/images/logo.png" width="112" height="112" alt="FluidLibrary logo">

# FluidLibrary

**Your books, your shelf, your way to read.**

A free ebook library and reader with no ads, no account and no tracking.<br>It reads EPUB, PDF, Word documents, comics, FB2 and plain text, works offline, and runs on the devices you own.

<a href="https://github.com/Lin8x/FluidLibrary/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/Lin8x/FluidLibrary?label=release&color=3bb85f&style=for-the-badge"></a> <a href="LICENSE"><img alt="Free and open source" src="https://img.shields.io/badge/free-open%20source-7b4fe0?style=for-the-badge"></a> <img alt="No ads, no tracking" src="https://img.shields.io/badge/no%20ads-no%20tracking-ff2d55?style=for-the-badge"><br><a href="https://github.com/Lin8x/FluidLibrary/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/Lin8x/FluidLibrary/total?label=downloads&style=flat-square"></a> <a href="https://github.com/Lin8x/FluidLibrary/actions/workflows/ci.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/Lin8x/FluidLibrary/ci.yml?label=tests&style=flat-square"></a> <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/github/license/Lin8x/FluidLibrary?style=flat-square"></a>

<br>

<a href="#windows"><img src="docs/images/get-windows.svg" height="56" alt="Get it for Windows"></a> <a href="#linux"><img src="docs/images/get-linux.svg" height="56" alt="Get it for Linux"></a> <a href="#android"><img src="docs/images/get-android.svg" height="56" alt="Get it for Android"></a><br><a href="#web-app"><img src="docs/images/get-web.svg" height="56" alt="Install the web app"></a> <a href="#self-hosting"><img src="docs/images/get-docker.svg" height="56" alt="Run it with Docker"></a> <a href="https://github.com/Lin8x/FluidLibrary/releases"><img src="docs/images/get-releases.svg" height="56" alt="All releases and downloads"></a>

</div>

<br>
<p align="center">
  <img src="docs/images/screenshot-library.png" width="860" alt="The FluidLibrary shelf: book spines in their cover colors on wooden shelves, grouped by category. The books are made up.">
</p>

**Contents:** [What it does](#what-it-does) · [Private by design](#private-by-design) · [Installation](#installation) ([Android](#android) · [Windows](#windows) · [Linux](#linux) · [Web](#web-app) · [Docker](#self-hosting)) · [For developers](#for-developers) · [Contributing](#contributing) · [Security](#security) · [License](#license)

<br>

# What it does

| | |
|---|---|
| 📚 **Your library** | Drop in EPUB, PDF, Word (DOCX and DOC), CBZ, FB2 or TXT files. Titles, authors, series and covers come out of the files, and you can fill in the rest from Open Library or Google Books (only when you ask, and you see every change first). Browse a shelf of real spines, a grid or a list; sort, group, filter, rate, and make your own shelves. |
| 📷 **Scanning** | Turn a print book into a PDF in your library with your phone's camera: one page or both pages of an open book at a time. You drag the corners to the page edges (or tap Find edges), and each page is straightened and cleaned up of shadows. Stop any time and finish later, or add scanned pages to a PDF you already have. Everything stays on your device. |
| 🌍 **Free books online** | Find online for free when you add books: search Project Gutenberg, Standard Ebooks, the Internet Archive's free downloads and more, browse a catalog, or paste a link to any book or PDF page. Add your own sources too: a Calibre, Kavita or Komga server or any OPDS catalog, a website with book or PDF files, or a search address. Home suggests free books from the sources you pick, and each source can be kept out of suggestions. |
| 📖 **Reading** | Turn pages like a book (one or two pages, with a page curl) or scroll. Fonts including a dyslexia-friendly one, text size, spacing, margins and page colors, for all books or just this one. Tap, swipe, keys or arrows to turn. Comics and manga read right to left, left to right or as a vertical scroll. PDFs show their original pages, or reflowed text when they have it. |
| ✍️ **Notes** | Highlights in four colors, notes, bookmarks in your own designs, and drawings with a finger, mouse or stylus that stay pinned to the words. Export everything to Markdown. |
| 🎧 **Listening** | Read aloud with your device's voices. The page follows along word by word, with a sleep timer. |
| 🌐 **Translation** | Read a book in another language: set what it's in and what to translate it into, per book, or translate every book into one language. Runs on your device with Mozilla's open translation models, works offline once a language pack is downloaded, and keeps your place, highlights and notes. You can also use your own LibreTranslate server or DeepL. |
| 🎯 **Goals** | Daily and yearly goals, streaks, and charts of when and what you read. Reminders to read at set or random times, for a certain book, a new one or whatever fits. |
| 🔄 **Sync** | Optional, through your own FluidLibrary server: your place, highlights, notes and shelves follow you, end-to-end encrypted. |

<p align="center">
  <img src="docs/images/screenshot-reader.png" width="860" alt="Reading a book in two-page view, with the controls at the bottom: Display, Read mode, Listen, Notes, Pen and Focus. The book is made up.">
</p>

<br>

# Private by design

* **No account, no ads, no telemetry.** FluidLibrary never phones home.
* **Your books stay on your device.** The library file is encrypted with a key that never leaves it.
* **Book files can't do anything sneaky.** Scripts, forms and remote content inside books are stripped before a page is shown.
* **Sync is end to end.** Your server only stores scrambled data; the key lives on your devices.
* **Translation stays on your device.** Language packs download once from Mozilla. Book text is only sent anywhere if you choose your own translation server or DeepL.
* **Free book searches send only your words.** Nothing is fetched for Home's free picks from a source you keep out of suggestions, or when the picks are turned off.
* **Lookups are on request.** Searching Open Library or Google Books only sends the title, author or ISBN in the search box.

<br>

<a id="get-it"></a>

# Installation

Free. No account. No ads. File names stay the same in every release, so these links always get the newest version.

## Android

For Android 8 or newer.

<p align="center">
  <a href="https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary.apk"><img src="docs/images/get-github.svg" height="60" alt="Download the APK from GitHub"></a>
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22io.github.lin8x.fluidlibrary%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2FLin8x%2FFluidLibrary%22%2C%22author%22%3A%22Lin8x%22%2C%22name%22%3A%22FluidLibrary%22%2C%22additionalSettings%22%3A%22%7B%5C%22apkFilterRegEx%5C%22%3A%5C%22%5EFluidLibrary%5C%5C%5C%5C.apk%24%5C%22%7D%22%7D"><img src="docs/images/get-obtainium.svg" height="60" alt="Get it with Obtainium"></a>
</p>

- **From GitHub:** download `FluidLibrary.apk` on your phone, open it, and tap **Install**. If your phone asks, allow installs from your browser. FluidLibrary checks for updates itself in **Settings → About & updates**.
- **With Obtainium:** open Obtainium, tap **Add app**, paste `https://github.com/Lin8x/FluidLibrary`, and set **Filter APKs by regular expression** to `^FluidLibrary\.apk$`.
- **F-Droid and Google Play:** coming soon.

## Windows

For Windows 10 or 11.

<p align="center">
  <a href="https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-windows-x64-setup.exe"><img src="docs/images/get-github.svg" height="60" alt="Download the .exe from GitHub"></a>
  <a href="https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-windows-x64.msi"><img src="docs/images/get-msi.svg" height="60" alt="Download the .msi installer"></a>
  <a href="#windows-command"><img src="docs/images/get-command.svg" height="60" alt="Install with one command"></a>
</p>

- **From GitHub:** download `FluidLibrary-windows-x64-setup.exe` and open it. It installs for you only, with no administrator needed.
- **Installer (.msi):** [`FluidLibrary-windows-x64.msi`](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-windows-x64.msi), for managed computers.
- **Portable:** [`FluidLibrary-windows-x64-portable.zip`](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-windows-x64-portable.zip). Unzip it anywhere and open **FluidLibrary.exe**.
- <a id="windows-command"></a>**With one command:** open PowerShell and paste this. It checks the download's signature first and needs no administrator. Run it again to update.

  ```powershell
  irm https://raw.githubusercontent.com/Lin8x/FluidLibrary/main/install.ps1 | iex
  ```
- **Scoop, winget and Chocolatey:** coming soon.

> [!NOTE]
> **"Windows protected your PC"?** FluidLibrary isn't signed with a paid certificate yet, so SmartScreen may warn you the first time. Click **More info**, then **Run anyway**. To be sure your copy is genuine, [check it first](docs/verify.md).

## Linux

For 64-bit PCs (x86_64) and ARM64.

<p align="center">
  <a href="https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-amd64.deb"><img src="docs/images/get-deb.svg" height="60" alt="Download the .deb for Debian or Ubuntu"></a>
  <a href="https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-x86_64.rpm"><img src="docs/images/get-rpm.svg" height="60" alt="Download the .rpm for Fedora or openSUSE"></a>
  <a href="https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-x86_64.AppImage"><img src="docs/images/get-appimage.svg" height="60" alt="Download the AppImage for any Linux"></a>
  <a href="#linux-command"><img src="docs/images/get-command.svg" height="60" alt="Install with one command"></a>
</p>

- **Debian or Ubuntu** (22.04 and newer): [`FluidLibrary-linux-amd64.deb`](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-amd64.deb) ([ARM64](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-arm64.deb)), then `sudo apt install ./FluidLibrary-linux-amd64.deb`
- **Fedora or openSUSE:** [`FluidLibrary-linux-x86_64.rpm`](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-x86_64.rpm) ([ARM64](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-aarch64.rpm))
- **Any other Linux:** [`FluidLibrary-linux-x86_64.AppImage`](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-x86_64.AppImage) ([ARM64](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-linux-aarch64.AppImage)). Make it executable and open it. It updates itself.
- <a id="linux-command"></a>**With one command:** it checks the download's signature first and needs no sudo. Run it again to update.

  ```bash
  curl -fsSL https://raw.githubusercontent.com/Lin8x/FluidLibrary/main/install.sh | sh
  ```
- **Snap, Flathub, AUR, COPR and OBS:** coming soon.

Read-aloud on Linux uses speech-dispatcher (for example with espeak-ng or Piper voices).

## Web app

FluidLibrary also runs as an installable web app (PWA). It works offline once installed and keeps your library in that browser.

- **With your FluidLibrary server (recommended):** the [Docker server](#self-hosting) serves the web app. Put it behind HTTPS ([Caddy](deploy/proxy/Caddyfile), [nginx](deploy/proxy/nginx.conf), [Traefik](deploy/proxy/traefik.yml)).
- **On any static web host:** unzip [`FluidLibrary-web.zip`](https://github.com/Lin8x/FluidLibrary/releases/latest/download/FluidLibrary-web.zip) onto any HTTPS host.

Then install it from the browser (the install icon in Chrome or Edge, or **Add to Home screen** on Android).

> [!NOTE]
> Clearing the site's data in the browser deletes the library stored there. Turn on sync first if you want a copy elsewhere.

## Updating and uninstalling

- **Updates:** FluidLibrary checks once a day and installs when you say so (**Settings → About & updates**, with a beta channel). Desktop updates are checked against the release key before they install, and the app keeps a copy of your library file from before each update.
- **Uninstalling:** your library stays in your user folder unless you remove it, or erase it first in **Settings → Your data**.

<br>

---

<br>

# For developers

Books, positions, notes and book parsing live in one Rust core (`crates/core`), compiled to WebAssembly. The web app runs it, and the desktop and Android apps (Tauri) run that same web app with native file storage and signed updates. [How it's built →](docs/architecture.md)

```sh
./scripts/setup.sh          # tools and libraries (Rust, pnpm, wasm-bindgen; --android for mobile)
./scripts/doctor.sh         # checks your setup
./scripts/dev.sh            # the web app at http://localhost:5173 (also: desktop, server, android)
./scripts/build.sh desktop  # or: web, server, android, docker, all
./scripts/test.sh           # all the tests (--e2e drives a real browser)
./scripts/release.sh        # waits for green CI, tags, and watches until the release is live
./scripts/mockup-status.sh  # which UI mockups are approved and current
```

## Verifying downloads

Every release has `SHA256SUMS` signed with the OpenPGP release key (`SHA256SUMS.asc`; the public key is [`docs/release-key.asc`](docs/release-key.asc) and on keys.openpgp.org, fingerprint `9CBD F146 413D A27E EB00 08A6 B9AE 7C59 9A9C 4AAD`). Desktop updates are signed with minisign, the Android app with a pinned certificate, and the Docker image with cosign. [How to check any download →](docs/verify.md)

## Self-hosting

The server syncs your devices (it only ever sees encrypted data) and serves the web app. It runs anywhere Docker does, even a Raspberry Pi.

<p align="center">
  <a href="#self-hosting"><img src="docs/images/get-docker.svg" height="60" alt="Host it with Docker"></a>
</p>

```sh
curl -fsSLO https://raw.githubusercontent.com/Lin8x/FluidLibrary/main/compose.yaml
docker compose up -d
```

Or without Compose:

```sh
docker run -d --name fluidlibrary -p 127.0.0.1:8080:8080 \
  -v fluidlibrary-data:/data --restart unless-stopped ghcr.io/lin8x/fluidlibrary:latest
```

Ready-made setups: [Portainer](deploy/portainer/stack.yml), [Unraid](deploy/unraid/fluidlibrary.xml), [TrueNAS SCALE](deploy/truenas/app.yaml) and [CasaOS](deploy/casaos/docker-compose.yml). [Full self-hosting guide →](docs/self-hosting.md)

Built with <img alt="Rust" src="https://img.shields.io/badge/Rust-000000?logo=rust&logoColor=white"> <img alt="Tauri" src="https://img.shields.io/badge/Tauri-24C8D8?logo=tauri&logoColor=white"> <img alt="WebAssembly" src="https://img.shields.io/badge/WebAssembly-654FF0?logo=webassembly&logoColor=white"> <img alt="pdf.js" src="https://img.shields.io/badge/pdf.js-555555"> <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white">

## Contributing

Everyone is welcome. [Open an issue](https://github.com/Lin8x/FluidLibrary/issues/new/choose) for bugs and ideas, or fork the repo, run `./scripts/setup.sh`, make your change, run `./scripts/test.sh`, and open a pull request. Please use made-up books in screenshots and tests. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).

## Security

Found a security problem? Please report it privately, as described in [SECURITY.md](SECURITY.md).

## License

FluidLibrary is free and open source under the [Apache License 2.0](LICENSE).

<br>

---

# A note from the person who made this

I'm one person, not a company. I wanted a reader that felt like a real bookshelf, kept my notes, and didn't need an account. **I used AI tools to help write the code**, and I want to be upfront about that. Every line is public, so anyone can read it, test it, and tell me what's wrong, and I'll fix it.

<div align="center">
<br>
<img src="docs/images/logo.png" width="40" alt=""><br>
<sub>Made with 💙 for everyone with too many books and not enough shelves.</sub>
</div>
