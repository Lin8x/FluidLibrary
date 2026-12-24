#!/usr/bin/env python3
"""Checks the launcher icon switch on a running emulator:  scripts/android-icon-test.py FluidLibrary.apk

Opens the app from its default launcher entry, picks another icon in Settings the way a person would,
and makes sure exactly one entry is left, the app stays open, and the new entry opens the app.
Screenshots go to test-results/.
"""
import pathlib
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PKG = "io.github.lin8x.fluidlibrary"
OUT = pathlib.Path("test-results")


def adb(*a, binary=False, check=True):
    r = subprocess.run(["adb", *a], capture_output=True, check=False, timeout=180)
    if check and r.returncode:
        sys.exit(f"adb {' '.join(a)} failed: {r.stdout.decode()} {r.stderr.decode()}")
    return r.stdout if binary else r.stdout.decode()


def sh(cmd, check=True):
    return adb("shell", cmd, check=check)


def shot(name):
    OUT.mkdir(exist_ok=True)
    (OUT / f"android-{name}.png").write_bytes(adb("exec-out", "screencap", "-p", binary=True))


def fail(msg):
    shot("failed")
    log = adb("logcat", "-d")
    (OUT / "android-log.txt").write_text(log)
    print("In front:", *[ln.strip() for ln in sh("dumpsys activity activities").splitlines() if "ResumedActivity" in ln], sep="\n  ")
    print("Launcher entries:", launchers())
    print("On screen:", texts())
    print("Log:", *[ln for ln in log.splitlines() if re.search(r"E AndroidRuntime|F DEBUG|RustStdoutStderr: thread|ActivityTaskManager.*|chromium|ActivityTaskManager.*fluidlibrary|ANR in|(Process|Killing|died|has died).*fluidlibrary", ln)][-60:], sep="\n  ")
    print("Events:", *[ln for ln in adb("logcat", "-d", "-b", "events").splitlines() if re.search(r"(wm|am)_.*fluidlibrary", ln)][-40:], sep="\n  ")
    print("Crashes:", adb("logcat", "-d", "-b", "crash")[-6000:], sh("dumpsys webviewupdate | head -5", check=False), sep="\n")
    sys.exit("FAIL: " + msg)


def launchers():
    out = sh(f"cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER {PKG}")
    return sorted(set(re.findall(rf"{re.escape(PKG)}/(\S+)", out)))


def in_front():
    return f"{PKG}/.AppActivity" in "".join(l for l in sh("dumpsys activity activities").splitlines() if "ResumedActivity" in l)


def wait(what, f, secs=60):
    end = time.time() + secs
    while time.time() < end:
        r = f()
        if r:
            return r
        time.sleep(2)
    fail(f"timed out waiting for {what}")


def screen():
    """Everything on screen, as accessibility nodes."""
    said = sh("rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml 2>&1", check=False)
    if "dumped" not in said:
        print("uiautomator:", said.strip())
    try:
        return list(ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml", check=False)).iter("node"))
    except ET.ParseError:
        return []


def texts():
    return [t for n in screen() if (t := (n.get("text") or n.get("content-desc") or "").strip())][:60]


def find(*labels):
    """Middle of the first thing on screen with one of these labels."""
    for n in screen():
        if any((n.get(k) or "").strip(" ›") in labels for k in ("text", "content-desc")):
            x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
            if x2 > x1 and y2 > y1:
                return (x1 + x2) // 2, (y1 + y2) // 2
    return None


def tap(label, until, scroll=False):
    """Taps it again until it worked: a tap is lost if the screen is still loading."""
    def attempt():
        at = find(label)
        if at:
            sh(f"input tap {at[0]} {at[1]}")
            time.sleep(2)
        elif scroll:
            sh("input swipe 500 1500 500 1000 400")
        return until()

    wait(f"a tap on {label} to work", attempt, 90)


def pick(name, entry):
    tap("Settings", lambda: find("Appearance"))
    tap("Appearance", lambda: find("White or black"))
    tap(name, lambda: launchers() == [entry], scroll=True)


adb("logcat", "-G", "16M")
sh("settings put global hide_error_dialogs 1")  # a slow emulator's own "isn't responding" boxes
# A freshly booted emulator still changes its theme, which makes Android reload whatever app is open.
steady, seen, end = 0, None, time.time() + 150
while steady < 10 and time.time() < end:
    now = re.findall(r"mGlobalConfiguration=.*", sh("dumpsys window", check=False))
    steady, seen = (steady + 1 if now == seen else 0), now
    time.sleep(3)
adb("install", "-r", sys.argv[1])
if launchers() != [".MainActivity"]:
    fail(f"a fresh install should have one launcher entry, .MainActivity, not {launchers()}")

sh(f"am start -W -n {PKG}/.MainActivity")
wait("the app to open", in_front)
pid = sh(f"pidof {PKG}").strip()
pick("Ocean", ".Icon_ocean")
shot("picked")
time.sleep(5)
if not in_front():
    fail("the app closed when the icon changed")
sh("input keyevent HOME")
sh(f"am start -W -n {PKG}/.Icon_ocean")
wait("the new icon to bring the open app back", in_front)
wait("Appearance to still be on screen", lambda: find("Ocean"))
if sh(f"pidof {PKG}").strip() != pid:
    fail("the app started over after the icon changed")

sh("input keyevent HOME")
sh(f"am force-stop {PKG}")
sh(f"am start -W -n {PKG}/.Icon_ocean")
wait("the app to open from the new icon", in_front)
pick("Default", ".MainActivity")
sh("input keyevent HOME")
time.sleep(3)
shot("home")
print("Android icon switch works")
