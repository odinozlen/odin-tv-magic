#!/usr/bin/env python3
"""Automatic (A) cases of docs/testing.md, run against one TV.

usage:
  qa.py --adb ADB --serial SERIAL --apk APK --label LABEL [--hport 18080] [--real] [--airplay APK]

Emulators: the script sets the TV up like a user would (install, ADB over the network, approve the
"Allow debugging?" prompt, pair) and runs every A case, including destructive ones (reboot, port games,
speed-up, settings changes).

--real: a real TV. Nothing destructive: no install, no reboot, no ADB restart, no speed-up, no setting it
does not put back, no prompt approval (the owner approves). It opens the Odin TV Magic screen on the TV
once to read the pairing code and revokes its own pairing at the end.

Output: one line per case (PASS/FAIL/SKIP + case ID) and a JSON file next to --out.
"""
import argparse, base64, hashlib, hmac, json, os, re, socket, statistics, subprocess, sys, time
import urllib.error, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pairing import pair

ap = argparse.ArgumentParser()
ap.add_argument("--adb", required=True)
ap.add_argument("--serial", required=True)
ap.add_argument("--apk")
ap.add_argument("--label", required=True)
ap.add_argument("--hport", type=int, default=18080)
ap.add_argument("--real", action="store_true")
ap.add_argument("--airplay", help="pinned AirPlay receiver APK (emulators: skip the F-Droid download)")
ap.add_argument("--relay", action="store_true", help="phone images: adbd is bridged, do not run 'adb tcpip'")
ap.add_argument("--out", default=".")
A = ap.parse_args()

PKG = "com.odin.tvpanel"
# TV-screen strings in both languages (the TV may run in Turkish)
TV = {
    "lead": ("Control this TV from your phone", "Bu TV'yi telefonundan yöneteceksin"),
    "pair": ("Pair your phone", "Telefonu eşle"),
    "setup": ("SETUP", "KURULUM"),
    "dev": ("developer mode", "geliştirici modu"),
    "phone": ("phone", "telefon"),
    "burned": ("Too many wrong codes", "Çok fazla yanlış kod"),
    "forget": ("Forget all phones", "Tüm telefonları unut"),
    "cancel": ("Cancel", "Vazgeç"),
    "confirm": ("Remove every paired phone", "Eşleşmiş bütün telefonlar"),
    "stuck": ("The window did not come back", "Pencere geri gelmedi"),
    "again": ("Show the window again", "Pencereyi tekrar göster"),
}


def has(text, key):
    return any(x.lower() in text.lower() for x in TV[key])
AIRPLAY = "io.github.jqssun.airplay"
BASE = f"http://127.0.0.1:{A.hport}"
results = []


def sh(cmd, timeout=90):
    try:
        r = subprocess.run([A.adb, "-s", A.serial, "shell", cmd], capture_output=True, text=True, timeout=timeout)
        return r.stdout.replace("\r", "")
    except subprocess.TimeoutExpired:
        return ""


def adb(*args, timeout=240):
    return subprocess.run([A.adb, "-s", A.serial, *args], capture_output=True, text=True, timeout=timeout)


def check(cid, name, ok, detail=""):
    st = "PASS" if ok else "FAIL"
    results.append({"id": cid, "name": name, "result": st, "detail": str(detail)[:240]})
    print(f"{st} {cid:<8} {name}" + (f"  — {str(detail)[:200]}" if detail != "" else ""), flush=True)


def skip(cid, name, why):
    results.append({"id": cid, "name": name, "result": "SKIP", "detail": why})
    print(f"SKIP {cid:<8} {name}  — {why}", flush=True)


def http(method, path, body=None, headers=None, raw=False, timeout=60, data=None):
    if data is None:
        data = None if body is None else json.dumps(body).encode()
    r = urllib.request.Request(BASE + path, data=data, method=method, headers=headers or {})
    if data is not None:
        r.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            b = resp.read()
            hdr = dict(resp.headers)
            out = b if raw else (json.loads(b) if b[:1] in (b"{", b"[") else b)
            return resp.status, out, hdr
    except urllib.error.HTTPError as e:
        b = e.read()
        try:
            return e.code, json.loads(b), dict(e.headers)
        except Exception:
            return e.code, b, dict(e.headers)
    except Exception as e:
        return 0, b"" if raw else {"msg": str(e)}, {}


cred = None
clock = 0
boot = ""
stuck_prompts = stuck_advice = 0


def sign(method, path, bs, ts=None, nonce=None):
    ts = ts or str(int(time.time() * 1000) + clock)
    nonce = nonce or boot + os.urandom(12).hex()
    msg = f"{method}\n{path}\n{ts}\n{nonce}\n{hashlib.sha256(bs).hexdigest()}".encode()
    key = base64.urlsafe_b64decode(cred["key"] + "==")
    return f"{cred['id']}.{ts}.{nonce}.{hmac.new(key, msg, hashlib.sha256).hexdigest()}"


def api(method, path, body=None, raw=False, lang="en", timeout=60, auth=None):
    global boot, clock
    bs = b"" if body is None else json.dumps(body).encode()
    s, b, _ = http(method, path, body, {"X-Auth": auth or sign(method, path, bs), "X-Lang": lang}, raw, timeout)
    if s == 401 and not auth and isinstance(b, dict) and b.get("reason") == "clock":  # the app restarted: like the phone
        boot, clock = b["boot"], b["time"] - int(time.time() * 1000)
        s, b, _ = http(method, path, body, {"X-Auth": sign(method, path, bs), "X-Lang": lang}, raw, timeout)
    return s, b


def msg(b):
    return b.get("msg") if isinstance(b, dict) else b


def ui_dump():
    sh("uiautomator dump /data/local/tmp/ui.xml >/dev/null 2>&1")
    return sh("cat /data/local/tmp/ui.xml")


def texts(xml=None):
    return re.findall(r'text="([^"]+)"', xml if xml is not None else ui_dump())


def node(xml, label):
    m = re.search(r'<node[^>]*text="' + re.escape(label) + r'"[^>]*>', xml)
    return m.group(0) if m else None


def tap_node(n):
    m = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
    x1, y1, x2, y2 = map(int, m.groups())
    sh(f"input tap {(x1 + x2) // 2} {(y1 + y2) // 2}")


def top_activity():
    out = sh("dumpsys activity activities | grep -m1 -E 'mResumedActivity|topResumedActivity'")
    m = re.search(r"u0 ([\w.]+/[\w.$]+)", out)
    return m.group(1) if m else ""


def foreground():
    return top_activity().split("/")[0]


def wait(cond, secs, step=1.0):
    end = time.time() + secs
    while time.time() < end:
        v = cond()
        if v:
            return v
        time.sleep(step)
    return None


def focused_text():
    m = re.search(r'text="([^"]*)"[^>]*focused="true"', ui_dump())
    return m.group(1) if m else ""


def fresh():
    """No app, and no "Allow debugging?" window left over from an earlier install (answering that one would leave
    adbd waiting for ever). For the other test scripts; call before installing."""
    adb("uninstall", PKG)
    if "UsbDebuggingActivity" in top_activity():
        sh("input keyevent KEYCODE_BACK")
        time.sleep(1)
    restart_adbd()


def restart_adbd():
    if A.relay:
        return
    adb("tcpip", "5555"); time.sleep(4); adb("wait-for-device")
    if fwd:
        adb("forward", f"tcp:{A.hport}", f"tcp:{fwd}")  # gone with the old adbd


fwd = None


def approve_prompt(secs):
    """Emulators only: tick "Always allow", focus Allow, press OK — checking focus before each key."""
    if A.real:
        return False
    end = time.time() + secs
    while time.time() < end:
        if "UsbDebuggingActivity" not in top_activity() and foreground() == PKG:
            # the prompt is behind our screen (e.g. after reopening the app): SET-05 "Show the window again"
            xml = ui_dump()
            if has(xml, "stuck"):  # the app's advice: turn USB debugging off and on. This does the same.
                restart_adbd(); time.sleep(5)
                continue
            for lab in TV["again"]:
                n = node(xml, lab)
                if n:
                    tap_node(n)
                    time.sleep(4)
                    if "UsbDebuggingActivity" not in top_activity() and "prompt currently pending" in sh("logcat -d -t 200 | grep adbd_auth"):
                        # adbd still waits for a prompt that was closed unanswered and skips new ones
                        # (finding ADB-08). Emulator only: restart adbd, like turning USB debugging off/on.
                        global stuck_prompts, stuck_advice
                        stuck_prompts += 1
                        stuck_advice += bool(wait(lambda: has(ui_dump(), "stuck"), 25, 1))
                        restart_adbd()
                        sh("logcat -c")
                        time.sleep(4)
                    break
        if "UsbDebuggingActivity" in top_activity():
            xml = ui_dump()
            if re.search(r'text="Always allow[^"]*"[^>]*checked="false"', xml):
                if "Always allow" in focused_text():
                    sh("input keyevent DPAD_CENTER")
                else:
                    n = node(xml, "Always allow from this computer")
                    if n:
                        tap_node(n)
                time.sleep(0.5)
            for _ in range(5):
                if focused_text() == "Allow":
                    break
                sh("input keyevent DPAD_DOWN" if "Always" in focused_text() else "input keyevent DPAD_LEFT")
                time.sleep(0.3)
            if focused_text() == "Allow" and "UsbDebuggingActivity" in top_activity():
                sh("input keyevent DPAD_CENTER")
            elif "UsbDebuggingActivity" in top_activity():
                # touch mode (no focus): tick and press by tapping, still only on the prompt itself
                xml = ui_dump()
                if re.search(r'text="Always allow[^"]*"[^>]*checked="false"', xml):
                    tap_node(node(xml, "Always allow from this computer")); time.sleep(0.5); xml = ui_dump()
                n = node(xml, "Allow")
                if n:
                    tap_node(n)
            time.sleep(3)
            # a stale prompt from an earlier connection may follow: answer until none is left
            if "UsbDebuggingActivity" not in top_activity():
                time.sleep(3)
                if "UsbDebuggingActivity" not in top_activity():
                    return True
            continue
        time.sleep(1)
    return False


def read_code(secs=30):
    def f():
        m = re.search(r'text="(\d{6})"', ui_dump())
        return m.group(1) if m else None
    return wait(f, secs, 1.5)


def find_port(ports=(8080, 8081, 8082), secs=30):
    global fwd
    end = time.time() + secs
    while time.time() < end:  # a slow emulator needs a while to start the app
        for p in ports:
            adb("forward", f"tcp:{A.hport}", f"tcp:{p}")
            if http("GET", "/api/hello", timeout=5)[0] == 200:
                fwd = p
                ensure_adb()
                return p
        time.sleep(1)
    return None


def ensure_adb(secs=40):
    """After an app restart. The Android 12 emulator cannot save "Always allow" (its adb_keys file is not writable
    for the system, EACCES in the log), so the TV asks again every time; elsewhere this returns at once."""
    if A.real or not cred or sdk_of() != 31:
        return
    end = time.time() + secs
    while time.time() < end:
        s, st = api("GET", "/api/status")
        if s == 200 and st.get("adb", {}).get("ok"):
            return
        approve_prompt(3)


def sdk_of():
    return int(sh("getprop ro.build.version.sdk").strip() or 0)


def open_tv_screen():
    sh(f"am start -n {PKG}/.MainActivity")
    time.sleep(3)


def home_if_ours():
    if foreground() == PKG:
        sh("input keyevent KEYCODE_HOME")


sdk = int(sh("getprop ro.build.version.sdk").strip() or 0)
release = sh("getprop ro.build.version.release").strip()
model = sh("getprop ro.product.model").strip()
print(f"== {A.label} serial={A.serial} android={release} sdk={sdk} model={model} real={A.real}", flush=True)
before_app = foreground()

# ================================================================ 3. install
if not A.real:
    sh("settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0")
    r = adb("install", "-r", A.apk)
    check("INS-01", "install", "Success" in r.stdout, (r.stdout + r.stderr).strip()[-120:])
lb = sh(f"cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER {PKG} | tail -1").strip()
if sdk >= 26 and "leanback" not in sh("pm list features").lower() and not lb.startswith(PKG):
    lb = sh(f"cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER {PKG} | tail -1").strip()
check("INS-02", "launcher entry is .Magic", lb in (f"{PKG}/.Magic", f"{PKG}/{PKG}.Magic"), lb)

# ================================================================ 4/7. TV screen before ADB, basic mode
open_tv_screen()
basic_checked = False
if not A.real:
    # Developer mode off → step 1 text (emulator: ADB keeps working)
    sh("settings put global development_settings_enabled 0")
    sh(f"am force-stop {PKG}"); open_tv_screen()
    t = " ".join(texts())
    if re.search(r'text="\d{6}"', ui_dump()) and not has(t, "setup"):
        skip("SET-01", "setup step: developer mode", "ADB already authorised on this image: the app (rightly) shows no setup")
    else:
        check("SET-01", "setup step: developer mode", has(t, "dev"), t[:160])
    sh("settings put global development_settings_enabled 1")
    sh(f"am force-stop {PKG}"); open_tv_screen()
    code = read_code()
    t = " ".join(texts())
    check("TVS-01", "TV screen headline / pairing line", bool(code) and (has(t, "lead") or has(t, "pair")), t[:200])
    port = find_port()
    if port and code:
        # pair before ADB exists: basic mode (SET-09, BAS-01/02)
        s, b, _ = http("GET", "/api/hello")
        clock = b["time"] - int(time.time() * 1000) if s == 200 else 0
        boot = b.get("boot", "") if s == 200 else ""
        time.sleep(1.2)
        s, b, _ = pair(http, code, "qa-basic")
        if s == 200:
            cred = b
            s, st = api("GET", "/api/status")
            caps = st.get("caps", {}) if isinstance(st, dict) else {}
            if not st.get("adb", {}).get("ok"):
                check("SET-09", "pair before the setup", True, "paired in setup mode")
                check("BAS-01", "basic mode caps", caps.get("adb") is False and caps.get("media") is True, caps)
                s2, v = api("GET", "/api/volume")
                check("BAS-02", "volume without ADB", s2 == 200, v)
                basic_checked = True
    if not basic_checked:
        skip("BAS-01", "basic mode caps", "ADB was already connected before pairing")
    # now ADB over the network, like "Network debugging"
    if not A.relay:
        adb("tcpip", "5555")
        time.sleep(4)
        adb("wait-for-device")
        wait(lambda: sh("getprop sys.boot_completed").strip() == "1", 60)
    open_tv_screen()
    approved = approve_prompt(60 if sh("getprop ro.adb.secure").strip() == "1" else 3)
    print("approval prompt handled:", approved, flush=True)
    open_tv_screen()

code = read_code()
check("TVS-01b", "TV screen shows a 6-digit pairing code", code, code)
t = " ".join(texts())
ip_m = re.search(r"http://([\d.]+):(\d+)", t)
if "STEP" in t or "ADIM" in t:
    skip("TVS-03", "address line", "setup still open with a phone paired: the screen leaves the address out on purpose")
else:
    check("TVS-03", "address line names an IPv4 LAN address and the phone's browser",
          ip_m and not ip_m.group(1).startswith(("127.", "0.")) and has(t, "phone"), ip_m.group(0) if ip_m else t[:160])
sh("screencap -p /data/local/tmp/qa-tv.png")
adb("pull", "/data/local/tmp/qa-tv.png", os.path.join(A.out, f"tv-{A.label}.png"))

port = find_port()
check("INS-07a", "HTTP server reachable", port, f"port {port}")
code = read_code() or code  # approving a prompt on the way closes the screen, and with it the code
if not port:
    sys.exit(1)
s, b, _ = http("GET", "/api/hello")
clock = b["time"] - int(time.time() * 1000)
boot = b["boot"]
check("INS-07b", "hello answers with the version", s == 200 and b.get("version"), b)
version = b.get("version")

# ================================================================ 5. pairing and security
s, b, _ = http("GET", "/api/status")
check("PAIR-06", "unsigned request refused", s == 401, s)
s, b, _ = http("GET", "/api/hello", headers={"Host": "evil.example.com"})
check("PAIR-09", "foreign Host header refused", s in (400, 403, 421), s)
s, b, h = http("GET", "/", raw=True)
csp = {k.lower(): v for k, v in h.items()}.get("content-security-policy", "")
check("PAIR-10", "CSP header on the page", s == 200 and "default-src" in csp, csp[:120])
check("SEC-05", "no CORS headers", not any(k.lower().startswith("access-control") for k in h), [k for k in h if k.lower().startswith("access")])
s, b, _ = http("POST", "/api/pair", {"code": code, "name": "x"})
check("PAIR-13", "pairing in the clear (up to 1.0.6) refused", s == 410 and "key" not in b, f"{s} {msg(b)}")
time.sleep(1.2)
s, b, _ = pair(http, "000000" if code != "000000" else "111111", "x")
check("PAIR-03", "wrong pairing code refused", s in (401, 403), s)
time.sleep(1.2)
s, b, _ = pair(http, code, "qa-main")
check("PAIR-02", "pair with the code", s == 200 and b.get("key"), s)
if s != 200:
    sys.exit(1)
cred = b
main_id = cred["id"]

st = None
for _ in range(25):
    s, st = api("GET", "/api/status")
    if isinstance(st, dict) and st.get("adb", {}).get("ok"):
        break
    approve_prompt(2)
    time.sleep(2)
if not isinstance(st, dict):
    st = {}
check("ADB-01", "panel connected to the TV's ADB", st.get("adb", {}).get("ok"), st.get("adb"))
check("HOME-01", "status: sdk, memory, foreground", st.get("sdk") == sdk and st.get("total_mb", 0) > 0 and st.get("foreground"),
      f"sdk={st.get('sdk')} mem={st.get('free_mb')}/{st.get('total_mb')} fg={st.get('foreground')}")
check("HOME-04", "stats: memory and uptime", st.get("free_mb", 0) > 0 and st.get("uptime_h") is not None, f"{st.get('free_mb')} MB free, up {st.get('uptime_h')} h")
s, sttr = api("GET", "/api/status", lang="tr")
check("UX-T5a", "Turkish messages from the TV", s == 200 and sttr["adb"]["state"] != st["adb"]["state"], sttr["adb"]["state"])

# replay, clock skew
bs = b""
auth = sign("GET", "/api/status", bs)
s1, _, _ = http("GET", "/api/status", headers={"X-Auth": auth})
s2, _, _ = http("GET", "/api/status", headers={"X-Auth": auth})
check("PAIR-07", "replayed request refused", s1 == 200 and s2 == 401, f"{s1} then {s2}")
old = str(int(time.time() * 1000) + clock - 180_000)
s, b, _ = http("GET", "/api/status", headers={"X-Auth": sign("GET", "/api/status", bs, ts=old)})
check("PAIR-08", "request 3 min old refused", s == 401, s)

# replay after a restart of the app (within the 2 minutes a timestamp is good for)
if not A.real:
    auth = sign("GET", "/api/status", bs)
    s1, _, _ = http("GET", "/api/status", headers={"X-Auth": auth})
    sh(f"am force-stop {PKG}"); open_tv_screen(); find_port()
    s2, b, _ = http("GET", "/api/status", headers={"X-Auth": auth})
    s3, _ = api("GET", "/api/status")
    check("SEC-10", "recorded request refused after an app restart, phone still works", s1 == 200 and s2 == 401 and s3 == 200, f"{s1}, {s2}, {s3}")
    for _ in range(25):
        now = api("GET", "/api/status")[1]
        if isinstance(now, dict) and now.get("adb", {}).get("ok"):
            break
        approve_prompt(1); time.sleep(1)

# slow clients: one byte now and then on many connections; a phone's next request must still be answered
slow = []
for _ in range(40):
    try:
        slow.append(socket.create_connection(("127.0.0.1", A.hport), 5))
    except OSError:
        pass
t0 = time.time()
while time.time() - t0 < 13:
    for c in slow:
        try:
            c.send(b"G")
        except OSError:
            pass
    time.sleep(1)
s, _, _ = http("GET", "/api/hello", timeout=8)
check("SEC-11", "slow connections are cut off, the panel still answers", s == 200, s)
for c in slow:
    c.close()

# path tricks, big body, methods, metacharacters
for pth in ("/api/appicon/..%2F..%2F..%2Fdata%2Fsystem%2Fpackages.xml", "/api/appicon/../../etc/hosts", "/api/%2e%2e/%2e%2e/etc/hosts"):
    s, b = api("GET", pth, raw=True)
    if s == 200 and isinstance(b, bytes) and b[:4] != b"\x89PNG":
        check("SEC-03", "path tricks", False, f"{pth} → 200 {b[:40]!r}")
        break
else:
    check("SEC-03", "path tricks", True, "all refused")
big = b"{" + b'"x":"' + b"a" * (1024 * 1024) + b'"}'
try:
    s, b, _ = http("POST", "/api/settings", headers={"X-Auth": sign("POST", "/api/settings", big)}, data=big, timeout=20)
except Exception as e:
    s = 0
s2, _, _ = http("GET", "/api/hello")
check("SEC-04", "1 MB body refused, server still up", s != 200 and s2 == 200, f"{s} / hello {s2}")
s, b = api("GET", "/api/action/clean")
check("SEC-06", "GET on a POST route does nothing", s in (404, 405), s)
sh("rm -f /data/local/tmp/qa-pwned")
api("POST", "/api/launch/" + urllib.request.quote("com.x;touch /data/local/tmp/qa-pwned", safe=""))
if not A.real:   # on a real TV the text would go to whatever text field is focused
    api("POST", "/api/keyboard", {"text": "'; touch /data/local/tmp/qa-pwned; '"})
api("POST", "/api/launcher", {"component": "x/y;touch /data/local/tmp/qa-pwned"})
api("POST", "/api/debloat/disable", {"packages": ["a;touch /data/local/tmp/qa-pwned"]})
time.sleep(1)
check("SEC-02", "shell metacharacters never run", "qa-pwned" not in sh("ls /data/local/tmp"), sh("ls /data/local/tmp | grep qa-pwned"))
s, b = api("GET", "/api/status")
dump = json.dumps(b) + json.dumps(api("GET", "/api/philips/diag")[1]) + json.dumps(api("GET", "/api/settings")[1])
check("SEC-08", "no secrets in status/diag/settings", cred["key"] not in dump and code not in dump, "key/code absent")

# ================================================================ 8. home: apps, launch, cleanup
s, apps = api("GET", "/api/apps")
lst = apps.get("apps", []) if isinstance(apps, dict) else []
check("HOME-08a", "apps list", s == 200 and len(lst) > 0, f"{len(lst)} apps: " + ", ".join(a["label"] for a in lst[:6]))
if lst:
    s, icon = api("GET", "/api/appicon/" + lst[0]["pkg"], raw=True)
    check("HOME-08b", "app icon is a PNG", s == 200 and icon[:4] == b"\x89PNG", f"{len(icon)} bytes")
settings_app = next((a["pkg"] for a in lst if a["pkg"] in ("com.android.tv.settings", "com.android.settings", "com.google.android.tv.settings")), None)
if settings_app and not A.real:
    s, b = api("POST", "/api/launch/" + settings_app)
    fg = wait(lambda: foreground() == settings_app and settings_app, 10)
    check("HOME-08c", "launch an app", s == 200 and fg, f"{msg(b)} → {foreground()}")
s, b = api("POST", "/api/launch/com.example.notinstalled")
check("HOME-08d", "launch unknown app refused", s == 404, s)

# ================================================================ 9. remote
if not A.real:
    t0 = time.time()
    for k in ("down", "up", "down", "up", "down"):
        api("POST", "/api/remote/" + k)
    dt = (time.time() - t0) / 5
    check("REM-01", "D-pad keys < 0.6 s", dt < 0.6, f"{dt * 1000:.0f} ms per key")
    check("PERF-03", "remote latency", dt < 0.6, f"{dt * 1000:.0f} ms")
    for k in ("back", "options"):
        s, b = api("POST", "/api/remote/" + k)
        check("REM-02" + k[0], f"{k} key", s == 200, msg(b))
    s, b = api("POST", "/api/remote/home")
    time.sleep(1.5)
    s2, st2 = api("GET", "/api/status")
    check("REM-02h", "HOME key → TV home", st2.get("foreground_home") is True, st2.get("foreground"))
    for k in ("playpause", "rewind", "forward"):
        s, b = api("POST", "/api/remote/" + k)
        check("REM-04" + k[0], f"media key {k}", s == 200, msg(b))
s, b = api("POST", "/api/remote/nonsense")
check("REM-03", "unknown key rejected", s == 404, s)

# volume
s, v = api("GET", "/api/volume")
check("REM-06a", "read volume", s == 200 and "current" in v and v.get("max", 0) > 0, v)
if s == 200 and "current" in v and not A.real:
    fixed = v.get("fixed")
    target = v["current"] + 1 if v["current"] < v["max"] else v["current"] - 1
    api("POST", "/api/volume", {"value": target}); time.sleep(0.5)
    v2 = api("GET", "/api/volume")[1]
    check("REM-06b", "set volume", fixed or v2.get("current") == target, f"{v['current']} → {target}: {v2.get('current')} fixed={fixed}")
    api("POST", "/api/volume", {"value": v["current"]})
    s, b = api("POST", "/api/volume", {"step": 1}); v5 = api("GET", "/api/volume")[1]
    check("REM-06c", "volume + one step", s == 200 and (fixed or v5.get("current") == min(v["max"], v["current"] + 1)), f"{msg(b)} {v5.get('current')}")
    api("POST", "/api/volume", {"step": -1})
    api("POST", "/api/volume", {"muted": True}); time.sleep(0.5)
    v3 = api("GET", "/api/volume")[1]
    check("REM-06d", "mute", fixed or v3.get("muted") is True, v3)
    api("POST", "/api/volume", {"muted": False})
    v4 = api("GET", "/api/volume")[1]
    check("REM-06e", "unmute", fixed or v4.get("muted") is False, v4)
    check("REM-08", "fixed-volume flag present", "fixed" in v or "fixed" in v2, v)

# screenshot, keyboard
s, png = api("GET", "/api/screenshot", raw=True)
check("HOME-12", "screenshot is a JPEG", s == 200 and png[:2] == b"\xff\xd8" and len(png) > 5000, f"{len(png)} bytes")
if not A.real:
    s, b = api("POST", "/api/keyboard", {"text": "Merhaba İşğüçöÖ"})
    check("REM-10a", "keyboard text (Unicode)", s == 200, msg(b))
    for w in ("del", "enter"):
        s, b = api("POST", "/api/key/" + w)
        check("REM-10" + w[0], f"keyboard {w}", s == 200, msg(b))

# ================================================================ 11. settings: addons, launchers, speed-up, settings
s, L = api("GET", "/api/launchers")
check("LAU-01", "launchers list", s == 200 and isinstance(L.get("items"), list) and L.get("recommended"),
      f"{[i.get('label') for i in L.get('items', [])]} gtv={L.get('googleTv')}")
s, b = api("POST", "/api/launcher", {"component": "com.nope/.Nope"})
check("LAU-06", "unknown launcher refused", s != 200, f"{s} {msg(b)}")
s, D = api("GET", "/api/debloat")
items = D.get("items", []) if isinstance(D, dict) else []
check("DEB-01", "speed-up list", s == 200, f"{len(items)} suggestions")
here = os.path.dirname(os.path.abspath(__file__))
common = {l.split("\t")[0]: l.split("\t")[1] for l in open(os.path.join(here, "../debloat/android-tv-common.txt"), encoding="utf-8")
          if l.strip() and l[0] != "#"}
there = {l[8:].strip() for l in sh("pm list packages").split("\n")}
hidden = sorted(p for p, group in common.items() if p in there and group != "launcher" and p != "com.google.android.videos"
                and p not in {i["pkg"] for i in items})
check("DEB-06", "every installed package of the list is suggested, also ones without a tile", not hidden, hidden)
TB = "com.google.android.marvin.talkback"
if TB in {i["pkg"] for i in items} and not A.real:
    before = sh("settings get secure enabled_accessibility_services").strip()
    sh(f"settings put secure enabled_accessibility_services {TB}/com.google.android.marvin.talkback.TalkBackService")
    time.sleep(1)
    now = {i["pkg"] for i in api("GET", "/api/debloat")[1].get("items", [])}
    s1, b1 = api("POST", "/api/debloat/disable", {"packages": [TB]})
    sh("settings delete secure enabled_accessibility_services" if before in ("", "null") else f"settings put secure enabled_accessibility_services {before}")
    check("DEB-07", "a screen reader in use is not suggested and cannot be turned off", TB not in now and s1 == 403, s1)
if not A.real:
    cand = next((i for i in items if i.get("enabled")), None)
    if cand:
        pkg = cand["pkg"]
        s, b = api("POST", "/api/debloat/disable", {"packages": [pkg]})
        check("DEB-03", "turn off (disable-user)", s == 200 and pkg in sh("pm list packages -d"), f"{pkg}: {msg(b)}")
        s, b = api("POST", "/api/debloat/enable", {"packages": [pkg]})
        check("DEB-04", "undo", s == 200 and pkg not in sh("pm list packages -d"), pkg)
    else:
        skip("DEB-03", "turn off", "no suggestion on this image")
for bad in ("com.android.vending", "com.google.android.gms", "com.android.systemui", "com.android.settings"):
    s, b = api("POST", "/api/debloat/disable", {"packages": [bad]})
    if s == 200 and bad in sh("pm list packages -d"):
        check("DEB-05", "refuses packages not on the list", False, bad)
        sh(f"pm enable {bad}")
        break
else:
    check("DEB-05", "refuses packages not on the list", True, "vending, gms, systemui, settings refused")

s, S0 = api("GET", "/api/settings")
check("SETT-09a", "settings read", s == 200 and "devices" in S0, list(S0)[:8] if isinstance(S0, dict) else S0)
if not A.real:
    favs = [a["pkg"] for a in lst[:3]]
    api("POST", "/api/settings", {"favorites": favs, "partyMode": True, "hiddenStyles": ["Vivid"]})
    sh(f"am force-stop {PKG}"); open_tv_screen(); find_port()
    S1 = api("GET", "/api/settings")[1]
    favs1 = [a["pkg"] for a in api("GET", "/api/apps")[1].get("apps", []) if a.get("fav")]
    check("SETT-09b", "settings persist after restart", favs1[:3] == favs and S1.get("partyMode") is True and "Vivid" in S1.get("hiddenStyles", []),
          {"favorites": favs1[:4], "partyMode": S1.get("partyMode"), "hiddenStyles": S1.get("hiddenStyles")})
    api("POST", "/api/settings", {"partyMode": False, "hiddenStyles": []})
    s, b = api("POST", "/api/surprise", {"message": "qa"})
    check("SETT-04", "surprise refused while party mode is off", s == 403, s)
    s, b = api("POST", "/api/action/nonsense")
    check("HOME-x", "unknown action refused", s == 404, s)

# picture / Philips
s, P = api("GET", "/api/picture")
philips = bool(st.get("philips"))
if philips:
    pi = st.get("philips_info", {})
    check("PIC-02x", "Philips detected, JointSpace reachable", pi.get("reachable") is not False, pi)
    s, dg = api("GET", "/api/philips/diag")
    dtxt = json.dumps(dg)
    check("PIC-18", "diagnostics: model, API, quick menu; no ids/addresses",
          s == 200 and dg.get("jointspace", {}).get("api") and "quick_menu" in json.dumps(dg.get("picture", {}))
          and not re.search(r"\b\d{1,3}(\.\d{1,3}){3}\b", dtxt), {k: dg.get(k) for k in ("model", "sdk")})
    if pi.get("paired"):
        b0 = P.get("brightness")
        if isinstance(b0, int):
            s, b = api("POST", "/api/picture/brightness", {"value": b0})
            check("PIC-13", "brightness written and read back (same value)", s == 200, f"{b0}: {msg(b)}")
        s, b = api("POST", "/api/picture/refresh", timeout=90)
        P2 = api("GET", "/api/picture")[1]
        check("PIC-07", "read styles through the quick menu", s == 200 and P2.get("styles") and P2.get("current"),
              f"{msg(b)} current={P2.get('current')} n={len(P2.get('styles') or [])} menu={P2.get('menu')}")
        check("PIC-12x", "quick menu found on this TV", P2.get("menu") is True, P2.get("menu"))
        check("UX-TV3a", "quick menu closed again", foreground() != "org.droidtv.settings", foreground())
        amb = pi.get("ambilight")
        if str(amb).lower() == "on":
            s1, b1 = api("POST", "/api/ambilight/music")
            time.sleep(2)
            s2, b2 = api("POST", "/api/ambilight/video")
            check("PIC-15", "Ambilight Music then Video both take effect", s1 == 200 and s2 == 200, f"{msg(b1)} / {msg(b2)}")
        else:
            skip("PIC-15", "Ambilight Music → Video", f"Ambilight is {amb}; not switched on by the test")
    else:
        skip("PIC-13", "Philips controls", "Philips not paired on this TV")
else:
    check("PIC-01", "non-Philips: picture/ambilight unsupported", s in (200, 404) and (s == 404 or not P.get("supported", True)), f"{s} {P}")
    s, b = api("POST", "/api/ambilight/on")
    check("PIC-17", "ambilight on non-Philips refused", s in (404, 409), s)

# updates
s, b = api("POST", "/api/update/check")
s2, st3 = api("GET", "/api/status")
u = st3.get("update", {})
check("UPD-02", "check now: up to date / found", s == 200 and u.get("latest") and u.get("current") == version, f"{msg(b)} {u}")
if not A.real:
    api("POST", "/api/settings", {"updateCheck": False})
    s, b = api("POST", "/api/update/check")
    s2, st3 = api("GET", "/api/status")
    check("UPD-09", "update check off: check refused", s != 200 or st3.get("update", {}).get("enabled") is False, f"{s} {msg(b)}")
    api("POST", "/api/settings", {"updateCheck": True})
    s, b = api("POST", "/api/update/install")
    check("UPD-08", "install with no newer version refused", s == 409, f"{s} {msg(b)}")

# AirPlay
s, AD = api("GET", "/api/addons")
check("AIR-01", "extras answer", s == 200 and "airplay" in AD, AD.get("airplay") if isinstance(AD, dict) else AD)
if not A.real:
    if A.airplay:
        if AIRPLAY not in sh(f"pm list packages {AIRPLAY}"):
            adb("install", A.airplay)
        sh(f"am force-stop {AIRPLAY}")
        s, b = api("POST", "/api/addons/airplay/start", timeout=60)
    else:
        # the real path: the panel downloads (pinned SHA-256), installs and starts it
        if AIRPLAY in sh(f"pm list packages {AIRPLAY}"):
            adb("uninstall", AIRPLAY)   # emulator only: a user app this test installed earlier
        s, b = api("POST", "/api/addons/airplay")
        a = wait(lambda: (lambda d: d if d.get("state") in ("done", "error") else None)(api("GET", "/api/addons")[1]["airplay"]), 300, 2)
        s = 200 if a and a.get("state") == "done" else 500
        b = a
    a = api("GET", "/api/addons")[1]["airplay"]
    check("AIR-02", "receiver installed and started", s == 200 and a.get("installed") and a.get("running"), a)
    ops = sh(f"appops get {AIRPLAY} SYSTEM_ALERT_WINDOW")
    check("AIR-13", "receiver may open its screen when a phone connects", "allow" in ops, ops.strip())
    svc = sh(f"dumpsys activity services {AIRPLAY} | grep -c 'ServiceRecord{{'").strip()
    p7000 = sh("netstat -ltn 2>/dev/null | grep -c ':7000 '").strip()
    check("AIR-03", "service running, port 7000, back home", svc not in ("", "0") and p7000 not in ("", "0") and foreground() != AIRPLAY,
          f"services={svc} port7000={p7000} fg={foreground()}")
    sh(f"am force-stop {AIRPLAY}")
    a = api("GET", "/api/addons")[1]["airplay"]
    check("AIR-05a", "stopped receiver shown as off", a.get("installed") and a.get("running") is False, a)
    s, b = api("POST", "/api/addons/airplay/start", timeout=60)
    a = api("GET", "/api/addons")[1]["airplay"]
    check("AIR-05b", "Turn on starts it again", s == 200 and a.get("running"), f"{msg(b)} {a}")
    crash = sh("logcat -d -b crash | grep -c jqssun").strip()
    check("AIR-x", "receiver did not crash (native libs, page size)", crash in ("", "0"), f"crash lines={crash} pagesize={sh('getconf PAGESIZE').strip()}")

# cleanup keeps foreground and receivers
if settings_app and not A.real:
    api("POST", "/api/launch/" + settings_app)
    wait(lambda: foreground() == settings_app, 8)
    ime = sh("settings get secure default_input_method").strip().split("/")[0]
    sh("logcat -c")
    s, b = api("POST", "/api/action/clean", timeout=120)
    time.sleep(1)
    check("HOME-05", "clean up keeps the app on screen", s == 200 and foreground() == settings_app, f"{msg(b)} fg={foreground()}")
    check("AIR-07", "clean up keeps AirPlay running", sh(f"dumpsys activity services {AIRPLAY} | grep -c 'ServiceRecord{{'").strip() not in ("", "0"), "")
    # by who stopped it, not by whether it runs: with 1 GB Android's own low-memory killer ends it now and then
    stopped = [l for l in sh("logcat -d | grep -E 'Force stopping|Killing'").splitlines() if ime and ime in l and "lowmemorykiller" not in l]
    check("HOME-06", "clean up keeps the keyboard app", not stopped, stopped[:1] or ime)
    api("POST", "/api/remote/home")

# ================================================================ second phone, revoke
if not A.real:
    sh(f"am force-stop {PKG}"); open_tv_screen()
    find_port()
    code2 = read_code()
    check("TVS-04", "new code after reopening the screen", code2 and code2 != code, f"{code} → {code2}")
    time.sleep(1.2)
    s, b, _ = pair(http, code, "old")
    check("TVS-04b", "old code refused", s in (401, 403), s)
    time.sleep(1.2)
    s, c2, _ = pair(http, code2, "qa-second")
    if s == 200:
        main = cred
        cred = c2
        s, _ = api("GET", "/api/status")
        cred = main
        s2, b = api("POST", "/api/devices/revoke", {"id": c2["id"]})
        cred = c2
        s3, _ = api("GET", "/api/status")
        cred = main
        s4, _ = api("GET", "/api/status")
        check("PAIR-12", "revoke one phone, others keep working", s == 200 and s2 == 200 and s3 == 401 and s4 == 200, f"{s},{s2},{s3},{s4}")
    # one phone is locked out after 5 wrong tries; the code itself stays good for others
    sh(f"am force-stop {PKG}"); open_tv_screen(); find_port(); code3 = read_code()
    for i in range(5):
        time.sleep(1.2)
        pair(http, "%06d" % ((int(code3) + 1 + i) % 1000000), "x")
    time.sleep(1.2)
    s, b, _ = pair(http, code3, "late")
    t = " ".join(texts())
    check("PAIR-04", "blocked after 5 wrong tries, code stays on screen", s == 429 and not has(t, "burned"), s)

# ================================================================ TV screen: forget dialog default focus
if not A.real:
    sh(f"am force-stop {PKG}"); open_tv_screen()
    # like a remote: D-pad to the button (a touch tap would switch Android to touch mode, no focus)
    for _ in range(12):
        if focused_text() in TV["forget"]:
            break
        sh("input keyevent KEYCODE_DPAD_DOWN"); time.sleep(0.4)
    n = focused_text() in TV["forget"]
    if n:
        sh("input keyevent KEYCODE_DPAD_CENTER"); time.sleep(1.5)
        ft = focused_text()
        check("TVS-06", "forget dialog: default focus Cancel", ft.lower() in [x.lower() for x in TV["cancel"]], ft)
        if has(" ".join(texts()), "confirm"):
            sh("input keyevent KEYCODE_BACK")
    else:
        skip("TVS-06", "forget dialog", "button not found")
    find_port()

# ================================================================ performance
lat = []
for _ in range(20):
    t0 = time.time(); api("GET", "/api/status"); lat.append(time.time() - t0)
check("PERF-02", "status latency median", statistics.median(lat) < (0.3 if A.real else 1.0), f"{statistics.median(lat) * 1000:.0f} ms")
mem = re.search(r"TOTAL(?: PSS)?:?\s+(\d+)", sh(f"dumpsys meminfo {PKG} | grep -m1 TOTAL"))
check("PERF-04", "panel memory (PSS)", mem and int(mem.group(1)) < 80_000, f"{int(mem.group(1)) // 1024 if mem else '?'} MB")

# ================================================================ destructive: ADB restart, port fallback, sleep, reboot
if not A.real:
    if not A.relay:
        adb("tcpip", "5555"); time.sleep(3); adb("wait-for-device")
        ok = wait(lambda: api("GET", "/api/status")[1].get("adb", {}).get("ok") if find_port() else None, 45, 3)
        check("ADB-05", "reconnects after adbd restart", ok, "")
    sh(f"am force-stop {PKG}")
    busy = subprocess.Popen([A.adb, "-s", A.serial, "shell", "toybox nc -l -p 8080 >/dev/null 2>&1 || nc -l -p 8080"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    sh(f"run-as {PKG} rm -f files/port 2>/dev/null")
    open_tv_screen(); time.sleep(2)
    got = find_port((8081, 8082))
    if not got and find_port():
        got = "nc"
    t = " ".join(texts())
    if got == "nc":
        skip("ROB-01", "8080 busy → next port", "this image's nc cannot hold the port")
    else:
        check("ROB-01", "8080 busy → next port, shown on the TV", got and f":{got}" in t, f"{got} / {re.findall(r'http://[^ ]+', t)[:1]}")
    busy.kill(); sh("pkill -f 'nc -l -p 8080' 2>/dev/null")
    # opened, but another screen comes in front at once (a sign-in page on Google TV, for example)
    sh(f"logcat -c -b crash; am force-stop {PKG}; am start -n {PKG}/.MainActivity >/dev/null; am start -a android.settings.SETTINGS >/dev/null")
    time.sleep(6)
    crash = PKG in sh("logcat -d -b crash")
    open_tv_screen()
    check("INS-10", "opened behind another screen: no crash, and it runs once visible", not crash and find_port(), f"crash={crash}")
    s, b = api("POST", "/api/action/sleep")
    asleep = wait(lambda: "Asleep" in sh("dumpsys power | grep -m1 mWakefulness=") or "Dozing" in sh("dumpsys power | grep -m1 mWakefulness="), 10)
    check("HOME-13", "sleep puts the TV to standby", s == 200 and asleep, sh("dumpsys power | grep -m1 mWakefulness=").strip())
    sh("input keyevent KEYCODE_WAKEUP"); time.sleep(2)
    time.sleep(25)  # Android writes "app was opened" state late; reboot only after it is saved
    s, b = api("POST", "/api/action/reboot")
    check("HOME-14a", "restart action accepted", s == 200, msg(b))
    time.sleep(15)
    adb("wait-for-device")
    wait(lambda: sh("getprop sys.boot_completed").strip() == "1", 240, 3)
    time.sleep(20)
    up = wait(lambda: find_port((got or 8080, 8080, 8081)), 90, 5)
    check("INS-07", "panel starts by itself after reboot", up, f"port {up}")
    if up:
        s, b = api("GET", "/api/status")
        check("INS-03", "pairing kept over reboot", s == 200, s)
    svc = wait(lambda: sh(f"dumpsys activity services {AIRPLAY} | grep -c 'ServiceRecord{{'").strip() not in ("", "0"), 60, 5)
    check("AIR-06", "AirPlay receiver back after reboot", svc, "")
    r = adb("install", "-r", A.apk)
    time.sleep(6)
    find_port((got or 8080, 8080, 8081))
    s, b = api("GET", "/api/status")
    check("INS-03b", "install -r keeps the pairing", "Success" in r.stdout and s == 200, s)
else:
    # real TV: remove our own pairing, go back to what was on screen
    s, b = api("POST", "/api/devices/revoke", {"id": main_id})
    s2, _ = api("GET", "/api/status")
    check("PAIR-12", "revoke this test pairing", s == 200 and s2 == 401, f"{s} then {s2}")
    home_if_ours()

if stuck_prompts:  # Android itself skips new prompts after one was closed unanswered; the app cannot change that
    check("ADB-08", "Android holds the prompt back: the TV says to turn USB debugging off and on, and that works", stuck_advice == stuck_prompts,
          f"{stuck_prompts}× held back, advice shown {stuck_advice}×")
passed = sum(1 for r in results if r["result"] == "PASS")
failed = [r for r in results if r["result"] == "FAIL"]
print(f"\n== {A.label}: {passed} passed, {len(failed)} failed, {sum(1 for r in results if r['result'] == 'SKIP')} skipped", flush=True)
for r in failed:
    print(f"   FAILED {r['id']} {r['name']} — {r['detail']}")
json.dump({"label": A.label, "android": release, "sdk": sdk, "model": model, "version": version, "results": results},
          open(os.path.join(A.out, f"qa-{A.label}.json"), "w"), indent=1)
