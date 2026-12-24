#!/usr/bin/env bash
# Put the FluidLibrary launcher icons into the generated Android project.
# `tauri android init` fills it with Tauri's placeholder icons, and gen/ isn't committed,
# so this runs before every Android build. Safe to run again.
source "$(dirname "$0")/lib.sh"
main=apps/desktop/src-tauri/gen/android/app/src/main
[ -d "$main/res" ] || die "Run 'pnpm exec tauri android init' first"
cp -R apps/desktop/src-tauri/icons/android/. "$main/res/"

# People can switch the launcher icon (Settings > Appearance > App icon). Android does that by turning
# <activity-alias> entries on and off, so the real activity becomes AppActivity, which is never turned
# off. Android closes whatever a turned-off entry opened, so the aliases don't open AppActivity themselves:
# they point to OpenActivity (in the flnative plugin), which opens it in a task of its own. The default alias keeps the name MainActivity: home screens
# remember that name, so icons people already placed stay where they are after an update.
python3 - "$main" <<'PY'
import json, pathlib, re, sys
main = pathlib.Path(sys.argv[1])
found = [p for p in main.rglob("MainActivity.kt")]
for p in found:
    code, n = re.subn(r"\bclass MainActivity\b", "class AppActivity", p.read_text())
    if n != 1:
        sys.exit(f"{p}: MainActivity isn't where it was; update scripts/android-icons.sh")
    p.with_name("AppActivity.kt").write_text(code)
    p.unlink()
mf = main / "AndroidManifest.xml"
s = mf.read_text()
start, end = "<!-- app icons (scripts/android-icons.sh) -->", "<!-- end app icons -->"
if start not in s:
    s, a = re.subn(r'android:name="\.MainActivity"', 'android:name=".AppActivity"', s)
    s, b = re.subn(r'\s*<intent-filter>\s*<action android:name="android\.intent\.action\.MAIN" />.*?</intent-filter>', "", s, flags=re.S)
    s, c = re.subn(r"<application\b", '<application\n        android:banner="@drawable/fl_tv_banner"\n        android:roundIcon="@mipmap/ic_launcher_round"', s)
    s, d = re.subn(r"</activity>", f"</activity>\n        {start}{end}", s)
    if (a, b, c, d) != (1, 1, 1, 1):
        sys.exit(f"AndroidManifest.xml changed shape {(a, b, c, d)}; update scripts/android-icons.sh")
opener = """
        <activity
            android:name="io.github.lin8x.fluidlibrary.flnative.OpenActivity"
            android:exported="false"
            android:excludeFromRecents="true"
            android:noHistory="true"
            android:taskAffinity=""
            android:theme="@android:style/Theme.NoDisplay" />"""
def alias(v):
    first = v["id"] == "default"
    name, icon = (".MainActivity", "ic_launcher") if first else (f".Icon_{v['id']}", f"ic_app_{v['id']}")
    return f'''
        <activity-alias
            android:name="{name}"
            android:targetActivity="io.github.lin8x.fluidlibrary.flnative.OpenActivity"
            android:enabled="{str(first).lower()}"
            android:exported="true"
            android:icon="@mipmap/{icon}"
            android:roundIcon="@mipmap/{'ic_launcher_round' if first else icon}"
            android:banner="@drawable/fl_tv_banner"
            android:label="@string/app_name">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
            </intent-filter>
        </activity-alias>'''
icons = json.load(open("design/icons/app.json"))["variants"]
s = re.sub(re.escape(start) + ".*?" + re.escape(end), lambda _: start + opener + "".join(map(alias, icons)) + "\n        " + end, s, flags=re.S)
mf.write_text(s)
PY
say "Android launcher icons updated"
