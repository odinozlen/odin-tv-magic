#!/usr/bin/env python3
"""In-app update cases of docs/testing.md (UPD-03…08, UPD-12, UPD-13, TVS-07) on one emulator.

usage: qa_update.py --adb ADB --serial SERIAL --label L --apks DIR [--hport 18082] [--sport 8765] --out DIR

DIR holds four test builds made with ODIN_UPDATE_TEST_BASE=http://10.0.2.2:<sport>:
  installed.apk  1.0.3 (code 14), your local key   — installed first
  new.apk        1.0.4 (code 15), the same key     — the valid update
  otherkey.apk   1.0.4 (code 15), another key (ODIN_TEST_KEY=1) — must be refused (signature)
  notnewer.apk   1.0.4 tag but code 14             — must be refused (not newer)
A local HTTP server plays GitHub (latest.json + assets). Emulators only.
"""
import argparse, hashlib, json, os, shutil, socketserver, sys, threading, time
import http.server as hserver

here = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("--adb", required=True)
ap.add_argument("--serial", required=True)
ap.add_argument("--label", required=True)
ap.add_argument("--apks", required=True)
ap.add_argument("--hport", type=int, default=18082)
ap.add_argument("--sport", type=int, default=8765)
ap.add_argument("--out", default=".")
U = ap.parse_args()

# reuse the helpers of qa.py (everything before its test body)
src = open(os.path.join(here, "qa.py")).read()
sys.argv = ["qa.py", "--adb", U.adb, "--serial", U.serial, "--label", U.label, "--hport", str(U.hport), "--out", U.out]
g = {"__name__": "qa_helpers", "__file__": os.path.join(here, "qa.py")}
exec(src[:src.index("sdk = int(sh(")], g)
sh, adb, api, http, check, skip, msg = (g[k] for k in ("sh", "adb", "api", "http", "check", "skip", "msg"))
pair = g["pair"]

SRV = os.path.join(U.out, f"upd-srv-{U.label}")
os.makedirs(SRV, exist_ok=True)
BASE = f"http://10.0.2.2:{U.sport}"


class Quiet(hserver.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=SRV, **k)

    def log_message(self, *a):
        requests.append(self.path)


requests = []
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", U.sport), Quiet)
threading.Thread(target=srv.serve_forever, daemon=True).start()


def publish(apk, tag="v1.0.4", sha=True, sha_value=None):
    for f in os.listdir(SRV):
        os.remove(os.path.join(SRV, f))
    dst = os.path.join(SRV, "odin-tv-magic.apk")
    shutil.copy(os.path.join(U.apks, apk), dst)
    data = open(dst, "rb").read()
    assets = [{"name": "odin-tv-magic.apk", "size": len(data), "browser_download_url": BASE + "/odin-tv-magic.apk"}]
    if sha:
        open(os.path.join(SRV, "odin-tv-magic.apk.sha256"), "w").write(
            (sha_value or hashlib.sha256(data).hexdigest()) + "  odin-tv-magic.apk\n")
        assets.append({"name": "odin-tv-magic.apk.sha256", "size": 90, "browser_download_url": BASE + "/odin-tv-magic.apk.sha256"})
    json.dump({"tag_name": tag, "draft": False, "prerelease": False,
               "html_url": "https://github.com/odinozlen/odin-tv-magic/releases/tag/" + tag, "assets": assets},
              open(os.path.join(SRV, "latest.json"), "w"))


def do_check():
    time.sleep(21)   # the panel ignores a second check within 20 s (by design)
    return api("POST", "/api/update/check")


def version():
    s, b, _ = http("GET", "/api/hello", timeout=5)
    return b.get("version") if s == 200 and isinstance(b, dict) else None


def update_state():
    return api("GET", "/api/status")[1].get("update", {})


def run_install(expect_ok):
    s, b = api("POST", "/api/update/install")
    if s != 200:
        return s, msg(b), None
    end = time.time() + 180
    last = None
    while time.time() < end:
        time.sleep(2)
        try:
            u = update_state()
        except Exception:
            u = None
        if u is None or not isinstance(u, dict) or not u:
            if expect_ok:
                break      # panel gone: the TV is installing
            continue
        last = u
        if u.get("state") in ("error", "idle") and u.get("state") != "downloading":
            if u.get("state") == "error" or not expect_ok:
                return 200, msg(b), u
    return 200, msg(b), last


print(f"== {U.label} update flow", flush=True)
# install the test build fresh, set up ADB and pair (same steps as qa.py)
g["fresh"]()
r = adb("install", os.path.join(U.apks, "installed.apk"))
check("UPD-00", "install the 1.0.3 test build", "Success" in r.stdout, r.stdout.strip()[-80:])
g["open_tv_screen"]()
g["approve_prompt"](60)
g["open_tv_screen"]()
code = g["read_code"]()
port = g["find_port"]()
s, b, _ = http("GET", "/api/hello")
g["clock"] = b["time"] - int(time.time() * 1000)
g["boot"] = b["boot"]
time.sleep(1.2)
s, cred, _ = pair(http, code, "qa-update")
g["cred"] = cred
for _ in range(25):
    st = api("GET", "/api/status")[1]
    if st.get("adb", {}).get("ok"):
        break
    g["approve_prompt"](2); time.sleep(2)
check("UPD-0a", "paired, ADB connected, version 1.0.3", st.get("adb", {}).get("ok") and version() == "1.0.3", f"{version()} adb={st.get('adb', {}).get('ok')}")

# UPD-06 no .sha256
publish("new.apk", sha=False)
s, b = do_check()
u = update_state()
check("UPD-03a", "check finds 1.0.4 on the test server", u.get("available") and u.get("latest") == "1.0.4", u)
g["open_tv_screen"]()
t = " ".join(g["texts"]())
check("TVS-07", "TV screen shows the update line", "1.0.4" in t, [x for x in g["texts"]() if "1.0.4" in x])
g["home_if_ours"]()
s, b = api("POST", "/api/update/install")
check("UPD-06", "release without .sha256 refused", s == 409, f"{s} {msg(b)}")

# UPD-05 wrong hash
publish("new.apk", sha_value="0" * 64)
do_check()
s, m, u = run_install(False)
check("UPD-05", "wrong SHA-256 refused, nothing installed", (u or {}).get("state") == "error" and version() == "1.0.3", f"{m} → {u}")

# UPD-07 other signing key
publish("otherkey.apk")
do_check()
s, m, u = run_install(False)
check("UPD-07", "other signing key refused", (u or {}).get("state") == "error" and version() == "1.0.3", f"{m} → {u}")

# UPD-08 tag newer but package not newer
publish("notnewer.apk")
do_check()
s, m, u = run_install(False)
check("UPD-08b", "package not newer refused", (u or {}).get("state") == "error" and version() == "1.0.3", f"{m} → {u}")

# UPD-14 the download stops early / never ends
publish("new.apk")
apk = os.path.join(SRV, "odin-tv-magic.apk")
os.truncate(apk, 200_000)
do_check()
s, m, u = run_install(False)
check("UPD-14", "half a file refused", (u or {}).get("state") == "error" and version() == "1.0.3", f"{m} → {u}")
os.truncate(apk, 300 * 1024 * 1024)
do_check()
s, m, u = run_install(False)
check("UPD-15", "a huge file is cut off", (u or {}).get("state") == "error" and version() == "1.0.3", f"{m} → {u}")

# UPD-12 + UPD-04 valid update
publish("new.apk")
do_check()
s1, b1 = api("POST", "/api/update/install")
s2, b2 = api("POST", "/api/update/install")
check("UPD-12", "second tap while running refused", s1 == 200 and s2 == 409, f"{s1} {msg(b1)} / {s2} {msg(b2)}")
new = g["wait"](lambda: version() == "1.0.4" or (g["find_port"]() and version() == "1.0.4"), 240, 4)
check("UPD-04", "updated to 1.0.4 by itself", new, version())
if new:
    s, st = api("GET", "/api/status")
    check("UPD-04b", "phone still paired after the update", s == 200, s)
    check("UPD-04c", "ADB still connected after the update", st.get("adb", {}).get("ok"), st.get("adb"))
    check("UPD-13", f"works on Android {sh('getprop ro.build.version.release').strip()}", True, "")
    s, b = do_check()
    u = update_state()
    check("UPD-02b", "after the update: up to date", not u.get("available") and u.get("current") == "1.0.4", u)
check("UPD-01", "requests only go to the update server's two files and latest.json",
      all(p.split("?")[0] in ("/latest.json", "/odin-tv-magic.apk", "/odin-tv-magic.apk.sha256") for p in requests), sorted(set(requests)))
srv.shutdown()
res = g["results"]
print(f"\n== {U.label} update: {sum(r['result'] == 'PASS' for r in res)} passed, {sum(r['result'] == 'FAIL' for r in res)} failed", flush=True)
json.dump({"label": U.label + "-update", "results": res}, open(os.path.join(U.out, f"qa-{U.label}-update.json"), "w"), indent=1)
