#!/usr/bin/env python3
"""What other makers' TVs would do, on an emulator: each maker's speed-up list, and a Philips set (tests/fake_philips.py).

usage: qa_brands.py --adb ADB --serial SERIAL --label L --work DIR [--hport 18194] [--out DIR]

Needs what scripts/build.sh needs. In DIR it builds a copy of the app that takes its maker from the setting
"odin_test_maker" (never a release), and empty apps with package names from the lists. Emulators only.
"""
import argparse, json, os, re, shutil, subprocess, sys, time

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from fake_philips import FakePhilips

ap = argparse.ArgumentParser()
for a in ("--adb", "--serial", "--label", "--work"):
    ap.add_argument(a, required=True)
ap.add_argument("--hport", type=int, default=18194)
ap.add_argument("--out", default=".")
ap.add_argument("--relay", action="store_true", help="as in qa.py: port 5555 on the TV is already bridged to its adbd")
U = ap.parse_args()
W, ROOT = os.path.abspath(U.work), os.path.dirname(here)
src = open(os.path.join(here, "qa.py")).read()
sys.argv = ["qa.py", "--adb", U.adb, "--serial", U.serial, "--label", U.label, "--hport", str(U.hport), "--out", U.out] + (["--relay"] if U.relay else [])
g = {"__name__": "qa_helpers", "__file__": os.path.join(here, "qa.py")}
exec(src[:src.index("sdk = int(sh(")], g)
sh, adb, api, http, check, pair, msg, wait = (g[k] for k in ("sh", "adb", "api", "http", "check", "pair", "msg", "wait"))
PKG = g["PKG"]

# package on the list that must be offered; package that must not
MAKERS = {
    "TCL TCL": (["com.tcl.logkit", "com.tcl.messagebox", "com.tcl.esticker"], ["com.tcl.tv"], "tcl"),
    "ARCELIK Grundig": (["tv.anoki.acr.controller", "com.grundig.tv.channel", "com.arcelik.tvcarehub"], ["com.tcl.logkit"], "arcelik"),
    "Sony BRAVIA": (["tv.samba.ssm", "com.sony.dtv.sonyselect"], ["com.tcl.logkit"], "sony"),
    "Hisense Hisense": (["com.hisense.logupload"], ["com.tcl.logkit"], "hisense"),
    "Xiaomi MiTV": (["com.miui.tv.analytics", "com.mitv.shoplugin"], ["com.tcl.logkit"], "xiaomi"),
    "philips": (["org.droidtv.demome", "org.droidtv.usagelogger"], ["org.droidtv.eum", "org.droidtv.fastip", "com.tcl.logkit"], None),
    "Nobody NoName": ([], ["com.tcl.logkit", "tv.samba.ssm"], None),
}


def build():
    app = W + "/app-copy"
    shutil.rmtree(app, ignore_errors=True)
    for d in ("app", "scripts", "debloat"):
        shutil.copytree(f"{ROOT}/{d}", f"{app}/{d}")

    def patch(f, old, new):
        p = f"{app}/app/src/com/odin/tvpanel/{f}"
        s = open(p, encoding="utf-8").read()
        assert s.count(old) == 1, (f, old)
        open(p, "w", encoding="utf-8").write(s.replace(old, new))

    setting = 'String.valueOf(android.provider.Settings.Global.getString(PanelService.appContext.getContentResolver(), "odin_test_maker"))'
    patch("Debloat.java", 'android.os.Build.MANUFACTURER + " " + android.os.Build.BRAND', setting)
    patch("Panel.java", "this.philips = detectPhilips();", f'this.philips = {setting}.equals("philips");')
    subprocess.run(["sh", "scripts/build.sh"], cwd=app, check=True, capture_output=True)
    sdk = os.environ["ANDROID_HOME"]
    bt = f"{sdk}/build-tools/36.1.0"
    ks = W + "/stub.jks"
    if not os.path.exists(ks):
        subprocess.run([os.environ["JAVA_HOME"] + "/bin/keytool", "-genkeypair", "-keystore", ks, "-alias", "k", "-keyalg", "RSA", "-keysize", "2048",
                        "-validity", "3650", "-storepass", "testtest", "-keypass", "testtest", "-dname", "CN=test"], check=True, capture_output=True)
    stubs = {}
    for p in sorted({p for a, b, _ in MAKERS.values() for p in a + b}):
        d = f"{W}/stub-{p}"
        os.makedirs(d, exist_ok=True)
        open(d + "/AndroidManifest.xml", "w").write(
            f'<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="{p}" android:versionCode="1">'
            '<uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34"/><application android:hasCode="false"/></manifest>')
        subprocess.run([bt + "/aapt2", "link", "-I", sdk + "/platforms/android-36/android.jar", "--manifest", d + "/AndroidManifest.xml", "-o", d + "/u.apk"], check=True)
        subprocess.run([bt + "/apksigner", "sign", "--ks", ks, "--ks-pass", "pass:testtest", "--out", d + "/s.apk", d + "/u.apk"], check=True)
        stubs[p] = d + "/s.apk"
    return app + "/build/odin-tv-magic.apk", stubs


def start(maker=None):
    """(Re)starts the app as this maker's TV; returns the pairing code."""
    if maker:
        sh(f"settings put global odin_test_maker '{maker}'")
    sh(f"am force-stop {PKG}")
    code = None
    for i in range(5):
        g["open_tv_screen"]()
        g["approve_prompt"](3)
        code = g["read_code"](8)
        if code:
            break
    g["find_port"]()
    b = http("GET", "/api/hello")[1]
    g["clock"], g["boot"] = b["time"] - int(time.time() * 1000), b["boot"]
    if g["cred"]:
        for _ in range(15):
            if api("GET", "/api/status")[1].get("adb", {}).get("ok"):
                break
            g["approve_prompt"](2); time.sleep(1)
    return code


print(f"== {U.label} brands", flush=True)
apk, stubs = build()
g["fresh"]()
for p in stubs.values():
    adb("install", "-r", p)
sh("settings put global odin_test_maker 'Nobody NoName'")
check("BRD-00", "install the test build", "Success" in adb("install", apk).stdout)
g["open_tv_screen"](); g["approve_prompt"](30)
code = start()
time.sleep(1.1)
s, cred, _ = pair(http, code, "brands")
g["cred"] = cred
check("BRD-00b", "paired", s == 200, s)

# ---- ISL-08 / ISL-09: the maker's list, off, still off after a restart of the TV, back on
sdk = g["sdk_of"]()
for maker, (offer, never, name) in MAKERS.items():
    start(maker)
    s, d = api("GET", "/api/debloat")
    items = {i["pkg"]: i for i in d.get("items", [])}
    if maker == "philips":
        name = "philips" if sdk <= 30 else None  # tested on Android TV 11 only
        if not name:
            offer, never = [], never + offer
    ok = s == 200 and d.get("maker") == name and all(p in items for p in offer) and not any(p in items for p in never)
    check("ISL-08", f"{maker}: its own list and nothing protected", ok, f"maker={d.get('maker')} offered={[p for p in offer if p in items]} wrong={[p for p in never if p in items]}")
    if offer:
        s, b = api("POST", "/api/debloat/disable", {"packages": offer})
        off = sh("pm list packages -d")
        r = api("GET", "/api/report")[1]
        check("ISL-09a", f"{maker}: turned off, and the report would say so", s == 200 and all(p in off for p in offer) and set(offer) <= set(r["off"]) and r.get("maker") == name, msg(b))
        s, b = api("POST", "/api/debloat/disable", {"packages": never})
        check("ISL-08b", f"{maker}: a package that is not offered is refused", s == 403, s)
        s, b = api("POST", "/api/debloat/enable", {"packages": offer})
        off = sh("pm list packages -d")
        check("ISL-09b", f"{maker}: everything back on", s == 200 and not any(p in off for p in offer), msg(b))

# ---- ISL-14: a Philips TV
tv = FakePhilips(19260).start()
adb("reverse", "tcp:1926", "tcp:19260")
start("philips")
ph = lambda: api("GET", "/api/status")[1].get("philips_info") or {}
time.sleep(1)
check("PH-01", "Philips recognised, not paired, Ambilight known", ph().get("paired") is False and ph().get("has_ambilight") is True, {k: ph().get(k) for k in ("paired", "reachable", "has_ambilight")})
s, b = api("POST", "/api/ambilight/on")
check("PH-02", "Ambilight before pairing: says what to do", s == 409, msg(b))
s, b = api("POST", "/api/philips/pair/start")
check("PH-03", "the TV shows a PIN", s == 200, msg(b))
s, b = api("POST", "/api/philips/pair/finish", {"pin": "9999"})
check("PIC-04", "wrong PIN: said so, not paired", s >= 400 and not ph().get("paired"), f"{s} {msg(b)}")
s, b = api("POST", "/api/philips/pair/finish", {"pin": tv.pin})
check("PIC-04b", "right PIN on the second try", s == 200 and ph().get("paired") is True, f"{s} {msg(b)}")
for what, want in (("on", ("power", "On")), ("video", ("currentconfiguration", "FOLLOW_VIDEO")), ("music", ("currentconfiguration", "FOLLOW_AUDIO")), ("off", ("power", "Off"))):
    s, b = api("POST", "/api/ambilight/" + what)
    v = tv.ambilight[want[0]]
    check("PIC-14", f"Ambilight {what}", s == 200 and (v.get("styleName") if isinstance(v, dict) else v) == want[1], f"{msg(b)} → {v}")
s, b = api("POST", "/api/ambilight/color", {"r": 300, "g": -5, "b": 7})
check("PIC-14c", "Ambilight colour, values kept in range", s == 200 and tv.ambilight["cached"] == {"r": 255, "g": 0, "b": 7}, tv.ambilight["cached"])
tv.ignore_ambilight = True
s, b = api("POST", "/api/ambilight/on")
check("PIC-14d", "a TV that accepts but does nothing: said so", s == 502, msg(b))
tv.ignore_ambilight = False
s, b = api("POST", "/api/volume", {"value": 99})
check("REM-09", "Philips volume, at most 60", s == 200 and tv.volume["current"] == 60, tv.volume)
api("POST", "/api/volume", {"step": -1})
check("REM-09b", "one step down", tv.volume["current"] == 59, tv.volume)
s, b = api("POST", "/api/picture/brightness", {"value": 30})
s2, p = api("GET", "/api/picture")
check("PIC-07", "brightness set and read back", s == 200 and tv.backlight == 30 and p.get("brightness") == 30 and p.get("brightness_ok") is True, p.get("brightness"))
tv.no_backlight_node = True
p = api("GET", "/api/picture")[1]
check("PIC-19", "a model without that setting: the slider is hidden", p.get("brightness") is None and p.get("brightness_ok") is False, p.get("brightness_ok"))
tv.no_backlight_node = False
n = len(tv.keys)
for k in ("up", "ok", "back", "home"):
    api("POST", "/api/remote/" + k)
check("BAS-03", "remote keys go through JointSpace", len(tv.keys) - n == 4, tv.keys[n:])
s, b = api("POST", "/api/keyboard", {"text": "şğ😀"})
check("BAS-03b", "keyboard text", s == 200, msg(b))
s, b = api("POST", "/api/picture/style", {"name": "Vivid"})
check("PIC-01", "no Philips quick menu here: a clear message, no keys sent blindly", s >= 400 and "Exception" not in str(b), f"{s} {msg(b)}")
d = api("GET", "/api/philips/diag")[1]
check("PIC-18", "diagnostics carry no id or key", not any(k in json.dumps(d) for u in tv.users.items() for k in u), list(d))
t0 = time.time()
tv.hang = True
s, b = api("POST", "/api/ambilight/on", timeout=40)
s2 = http("GET", "/api/hello")[0]
check("PH-04", "a TV that does not answer: an error in time, the panel stays up", s >= 400 and s2 == 200 and time.time() - t0 < 30 and "JointSpace" in str(msg(b)), f"{s} after {time.time() - t0:.0f} s: {msg(b)}")
tv.hang = False
tv.forget()
s, b = api("POST", "/api/ambilight/on")
check("PH-05", "the TV forgot the pairing: the panel offers to pair again", s >= 400 and ph().get("paired") is False, f"{s} {msg(b)}")
api("POST", "/api/philips/pair/start")
s, b = api("POST", "/api/philips/pair/finish", {"pin": tv.pin})
check("PH-05b", "and pairing again works", s == 200 and ph().get("paired") is True, msg(b))
adb("reverse", "--remove", "tcp:1926")
tv.server.shutdown(); tv.server.server_close(); tv.hang = True  # open connections go quiet too
time.sleep(1)
s, b = api("POST", "/api/ambilight/on")
check("PH-06", "JointSpace gone: says that this interface does not answer", s >= 400 and "JointSpace" in str(msg(b)), f"{s} {msg(b)}")

for p in stubs:
    adb("uninstall", p)
sh("settings delete global odin_test_maker")
adb("uninstall", PKG)
f = [r for r in g["results"] if r["result"] == "FAIL"]
print(f"== {U.label} brands: {len(g['results']) - len(f)} passed, {len(f)} failed")
json.dump(g["results"], open(os.path.join(U.out, f"brands-{U.label}.json"), "w"), indent=1)
sys.exit(bool(f))
