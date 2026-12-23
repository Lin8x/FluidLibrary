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
    (OUT / "android-log.txt").write_text(adb("logcat", "-d", "-t", "800"))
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


def find(*labels):
    """Middle of the first thing on screen with one of these labels."""
    sh("uiautomator dump /sdcard/ui.xml", check=False)
    try:
        root = ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml", check=False))
    except ET.ParseError:
        return None
    for n in root.iter("node"):
        if any(lb in ((n.get("text") or "").strip(), (n.get("content-desc") or "").strip()) for lb in labels):
            x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
            if x2 > x1 and y2 > y1:
                return (x1 + x2) // 2, (y1 + y2) // 2
    return None


def tap(*labels, scroll=False):
    def look():
        at = find(*labels)
        if not at and scroll:
            sh("input swipe 500 1500 500 1000 400")
        return at

    x, y = wait(" / ".join(labels), look)
    sh(f"input tap {x} {y}")
    time.sleep(2)


adb("install", "-r", sys.argv[1])
if launchers() != [".MainActivity"]:
    fail(f"a fresh install should have one launcher entry, .MainActivity, not {launchers()}")

sh(f"am start -W -n {PKG}/.MainActivity")
wait("the app to open", in_front)
tap("Settings")
shot("settings")
tap("Appearance")
tap("Ocean", scroll=True)
shot("picked")
wait("the launcher entry to change", lambda: launchers() == [".Icon_ocean"], 20)
time.sleep(5)
if not in_front():
    fail("the app closed when the icon changed")

sh("input keyevent HOME")
sh(f"am force-stop {PKG}")
sh(f"am start -W -n {PKG}/.Icon_ocean")
wait("the app to open from the new icon", in_front)
tap("Settings")
tap("Appearance")
tap("Default", scroll=True)
wait("the default icon to come back", lambda: launchers() == [".MainActivity"], 20)
sh("input keyevent HOME")
time.sleep(3)
shot("home")
print("Android icon switch works")
