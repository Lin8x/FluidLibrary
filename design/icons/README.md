# App icons

FluidLibrary's icon is **Three spines**, in macOS Big Sur style: a squircle on Apple's icon grid (a 1024 canvas with an 824 tile), one front-facing object, light from the top and a soft shadow.

| File | What it is |
| --- | --- |
| `concepts.js` | The drawings, as code that returns layered SVG (`tile`, `object`, `gloss`). Edit this one. |
| `app.json` | The chosen concept and the variants people can switch between. |
| `app/` | Layered SVG sources made from those two: each variant in full, small (32 px and below), full-bleed, and as separate Android layers, plus the monochrome, symbolic and wide art. |
| `concepts/` | The twelve ideas the icon was picked from (`node design/icons/export-concepts.mjs`). |

## Export

```sh
scripts/icons.sh
```

It redraws `app/` and exports every size and format for Android, iOS, macOS, Windows, Linux, the web app, the stores and the README. Each size is drawn from the SVG, never resized from a picture. It needs Chrome.

To add a variant, add it to `app.json` and to `VARIANTS` in `web/src/lib/appicon.ts` (a test checks they match), then run the script. The Android launcher entry is written from `app.json` at build time by `scripts/android-icons.sh`.

Never rename `MainActivity` or `Icon_<id>` on Android: home screens remember those names.

`docs/images/social-preview.png` is the link preview. GitHub only takes it by hand: repository Settings > General > Social preview.
