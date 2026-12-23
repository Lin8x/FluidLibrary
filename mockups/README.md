# Mockups

Every new or reworked screen starts as a clickable HTML mockup here. Dan reviews it through its Claude Artifact link, and the real screens get built only after he approves it.

Each mockup is a plain web page with no framework (`index.html`, one stylesheet, `app.js`). It only simulates the app, with made-up people and data, and it never ships.

`mockup.json` in each folder records the artifact link, the status (`draft`, `approved` or `superseded`), when it was approved and at which version and commit, which real source files it stands for, and Dan's decisions.

Run `./scripts/mockup-status.sh` before using a mockup as a reference. A mockup is stale when the real files it stands for changed after it was approved. Then check the real app and update the mockup.

| Mockup | Covers | Status |
| --- | --- | --- |
| [library](library/) | The whole app: library, book page, reader, bookmarks, goals and stats, Reading Rewind, study, settings | approved 2026-12-09, app icon approved 2026-12-23 |

The library mockup is built from `library/source/*.js` with `library/source/build.sh`, which writes the single `app.js`.
