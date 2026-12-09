# Architecture

```
          ┌─────────────────────── fluidlibrary-core (Rust) ───────────────────────┐
          │ library store (HLC, field-level LWW, tombstones, conflicts) · stats    │
          │ ebook reading: EPUB, CBZ, FB2, TXT (own ZIP + XML reader)              │
          │ library file sealed with the device key · E2E sync batches             │
          └──────────────┬───────────────────────────────────┬────────────────────┘
                 WASM (wasm-bindgen)                       native
                         │                                   │
        web app (plain TypeScript + the mockup's parts)    server (axum, SQLite)
          runs in browsers, and inside the Tauri shell     sync relay + web app
          on Windows, Linux and Android
```

## Pieces

* `crates/core`: everything with rules. `App::call` takes JSON commands (`list`, `put`, `add_book`,
  `progress`, `stats`, `sync_*`, …). `formats::Book` opens a book file and gives metadata, the
  cover, the table of contents and chapters.
* `web/`: the UI. `src/app/NN-*.js` are the screens, kept in the same shape as the approved
  mockup (`mockups/library/`). `src/lib/` is platform code: storage, PDFs (pdf.js, loaded only
  when needed), sync, updates.
* `apps/desktop`: the Tauri 2 shell for Windows, Linux and Android. It adds private file storage,
  network calls without CORS limits, and signed in-app updates. Closing the window quits.
* `server/`: the optional server: sync relay (stores only sealed batches) and the web app.

## Data

* The library (books, shelves, highlights, bookmarks, drawings, sessions, settings) is one file,
  compressed and sealed with XChaCha20-Poly1305 under a random device key. Browsers keep both in
  IndexedDB; the apps keep them in their private data folder.
* Book files are stored by SHA-256, so the same file is never added twice.
* Chapters are cleaned before they're shown: only text markup, links, pictures and tables are
  kept. Scripts, styles, forms and remote content never run.

## Sync

* Every change is an operation with a hybrid logical clock timestamp. Changes go into an outbox
  that survives restarts, are sealed with the library's sync key, and pushed to the server.
  Other devices pull and merge per field; concurrent edits of the same field are kept as conflicts.
* The sync key travels only in the link code you copy from one device to another.
* Book files don't sync in this version.

## Not in this version yet

Reading Rewind, study tools, dictionaries and translation, sharing with friends, OPDS and Calibre
import, watched folders, MOBI/AZW3/CBR, scheduled backups, reminders, app lock, OCR for scanned
PDFs and audiobook pairing are in the approved mockup and come in later versions.
