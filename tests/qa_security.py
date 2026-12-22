#!/usr/bin/env python3
"""Attacks on a running panel, from another device on the network and from another app on the TV. Emulators only.

usage: qa_security.py --adb ADB --serial SERIAL --label L --apk APK [--evil APK] [--hport 18190] [--out DIR]

--evil: any launchable app whose label contains HTML and shell text (checks that names stay text).
Every shell attack tries to create /data/local/tmp/sec-pwned*, which must never exist.
"""
import argparse, base64, hashlib, hmac, json, os, re, socket, sys, threading, time

here = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
for a in ("--adb", "--serial", "--label", "--apk"):
    ap.add_argument(a, required=True)
ap.add_argument("--evil")
ap.add_argument("--hport", type=int, default=18190)
ap.add_argument("--out", default=".")
U = ap.parse_args()
src = open(os.path.join(here, "qa.py")).read()
sys.argv = ["qa.py", "--adb", U.adb, "--serial", U.serial, "--label", U.label, "--hport", str(U.hport), "--out", U.out]
g = {"__name__": "qa_helpers", "__file__": os.path.join(here, "qa.py")}
exec(src[:src.index("sdk = int(sh(")], g)
sh, adb, api, http, check, sign, pair, msg = (g[k] for k in ("sh", "adb", "api", "http", "check", "sign", "pair", "msg"))
PKG = g["PKG"]


def screen():
    for _ in range(5):
        g["open_tv_screen"]()
        code = g["read_code"](10)
        if code:
            break
    port = g["find_port"]()
    b = http("GET", "/api/hello")[1]
    g["clock"], g["boot"] = b["time"] - int(time.time() * 1000), b["boot"]
    return code, port


def raw(data, wait=6):
    """Sends bytes, returns the whole answer."""
    s = socket.create_connection(("127.0.0.1", U.hport), 5)
    s.settimeout(wait)
    out = b""
    try:
        s.sendall(data)
        while True:
            c = s.recv(65536)
            if not c:
                break
            out += c
    except OSError:
        pass
    s.close()
    return out


print(f"== {U.label} security", flush=True)
g["fresh"]()
check("GUV-00", "install", "Success" in adb("install", U.apk).stdout)
if U.evil:
    adb("install", "-r", U.evil)
sh("rm -f /data/local/tmp/sec-pwned*")
g["open_tv_screen"](); g["approve_prompt"](40)
code, port = screen()
time.sleep(1.1)
s, cred, _ = pair(http, code, "attacker's <i>phone</i>")
g["cred"] = cred
check("GUV-00b", "paired for the tests", s == 200, s)
for _ in range(20):
    if api("GET", "/api/status")[1].get("adb", {}).get("ok"):
        break
    g["approve_prompt"](2); time.sleep(1)

# ---- GUV-01: every route without a valid signature
api_java = open(os.path.join(here, "../app/src/com/odin/tvpanel/Api.java")).read()
gets = set(re.findall(r'case "([^"]+)":', api_java)) | {"appicon/com.android.vending"}
posts = {p + ("x" if p.endswith("/") else "") for p in re.findall(r'(?:"([^"]+)"\.equals\(p\)|p\.startsWith\("([^"]+)"\))', api_java) for p in p if p}
posts -= {"hello", "pair", "pair/start", "pair/finish"}
bad = []
good = g["cred"]
wrong = dict(good, key="A" * 43)
ghost = dict(good, id="0" * 16)
for method, paths in (("GET", gets), ("POST", posts)):
    for p in sorted(paths):
        path = "/api/" + p
        for name, hdr in (("none", {}), ("garbage", {"X-Auth": "a.b.c.d"}), ("empty", {"X-Auth": ""})):
            s, b, _ = http(method, path, {} if method == "POST" else None, hdr)
            if s != 401:
                bad.append((method, p, name, s))
        for name, c in (("wrong key", wrong), ("unknown phone", ghost)):
            g["cred"] = c
            s, b, _ = http(method, path, {} if method == "POST" else None, {"X-Auth": sign(method, path, b"{}" if method == "POST" else b"")})
            if s != 401:
                bad.append((method, p, name, s))
        g["cred"] = good
check("GUV-01", "no route works without a valid signature", not bad and len(gets) > 10 and len(posts) > 20, bad[:5] or f"{len(gets)} GET, {len(posts)} POST")
# a signature is good for exactly one method and path
a = sign("GET", "/api/status", b"")
s1 = http("GET", "/api/settings", headers={"X-Auth": a})[0]
a = sign("GET", "/api/settings", b"")
s2 = http("POST", "/api/settings", {"partyMode": True}, {"X-Auth": a})[0]
check("GUV-01b", "a signature is not valid for another path, method or body", s1 == 401 and s2 == 401, f"{s1} {s2}")

# ---- GUV-05: guessing
tries = []
for i in range(7):
    time.sleep(1.05)
    tries.append(pair(http, "%06d" % ((int(code) + 1 + i) % 1000000), "x")[0])
check("GUV-05", "guessing stops after 5 tries", tries == [401] * 5 + [429] * 2, tries)
t0 = time.time()
burst = [http("POST", "/api/pair/start", {"msg": "00" * 32})[0] for _ in range(30)]
check("GUV-05b", "a burst of pairing starts is refused, the panel stays quick", set(burst) <= {429, 400, 401} and time.time() - t0 < 5 and api("GET", "/api/status")[0] == 200, sorted(set(burst)))

# ---- GUV-06: many slow connections
for n in (16, 50, 200):
    socks = []
    for _ in range(n):
        try:
            socks.append(socket.create_connection(("127.0.0.1", U.hport), 3))
        except OSError:
            break
    end = time.time() + 12
    while time.time() < end:
        for c in socks:
            try:
                c.send(b"X")
            except OSError:
                pass
        time.sleep(1)
    s = api("GET", "/api/status", timeout=8)[0]
    check("GUV-06", f"{n} slow connections: a phone still gets answers", s == 200, s)
    for c in socks:
        c.close()

# ---- GUV-07: requests with two readings, on the real app
for name, data in {
    "duplicate length": b"POST /api/pair/start HTTP/1.1\r\nHost: 1.2.3.4\r\nContent-Length: 2\r\nContent-Length: 30\r\n\r\n{}",
    "chunked": b"POST /api/pair/start HTTP/1.1\r\nHost: 1.2.3.4\r\nTransfer-Encoding: chunked\r\n\r\n2\r\n{}\r\n0\r\n\r\n",
    "bad json": b"POST /api/pair/start HTTP/1.1\r\nHost: 1.2.3.4\r\nContent-Length: 3\r\n\r\n{{{",
    "binary": bytes(range(256)) * 8 + b"\r\n\r\n",
    "deep json": b"POST /api/pair/start HTTP/1.1\r\nHost: 1.2.3.4\r\nContent-Length: 60000\r\n\r\n" + b"[" * 60000,
}.items():
    r = raw(data)
    check("GUV-07", f"{name}: a plain refusal", r[:12] in (b"HTTP/1.1 400", b"HTTP/1.1 413", b"HTTP/1.1 401") and b"Exception" not in r and b"java" not in r, r[:60])
b = http("GET", "/api/hello")[1]
check("GUV-07b", "the app did not even restart", isinstance(b, dict) and b.get("boot") == g["boot"], b)

# ---- GUV-09: shell text in every value a paired phone can send
P = "/data/local/tmp/sec-pwned"
for i, x in enumerate([f"a;touch {P}1", f"$(touch {P}2)", f"`touch {P}3`", f"'; touch {P}4; '", f"\"; touch {P}5; \"", f"a\ntouch {P}6\n", f"a|touch {P}7", f"a&&touch {P}8"]):
    q = "".join("%%%02X" % c for c in x.encode())
    for p in ("launch/", "remote/", "key/", "action/", "ambilight/", "philips/pair/"):
        api("POST", "/api/" + p + q)
    api("GET", "/api/appicon/" + q)
    for p, b in (("source", {"id": x}), ("keyboard", {"text": x}), ("launcher", {"component": x}), ("launcher", {"component": "com.a/" + x}),
                 ("launcher/install", {"pkg": x}), ("debloat/disable", {"packages": [x]}), ("debloat/enable", {"packages": [x]}),
                 ("adb/pair", {"code": x, "port": 1}), ("picture/style", {"name": x}), ("devices/revoke", {"id": x}),
                 ("settings", {"favorites": [x], "hiddenStyles": [x], "partyMode": True}), ("philips/pair/finish", {"pin": x})):
        api("POST", "/api/" + p, b)
    s, b = api("POST", "/api/surprise", {"message": x})
    time.sleep(1.5)
    api("POST", "/api/surprise/stop")
    time.sleep(1.5)
left = sh("ls /data/local/tmp/ | grep sec-pwned").strip()
check("GUV-09", "no value reaches the shell as a command", left == "", left or "8 payloads in 20 places")
api("POST", "/api/settings", {"partyMode": False, "favorites": [], "hiddenStyles": []})
sh("input keyevent KEYCODE_HOME")

# ---- GUV-11: a malicious web page in the user's browser
hosts = {h: http("GET", "/api/hello", headers={"Host": h})[0] for h in
         ("evil.example", "127.0.0.1.evil.example", "localhost.evil.example", "1.2.3.4@evil.example", "1.2.3.4:80:80", "[::1].evil.example", "0x7f.1", "")}
check("GUV-11", "names in the Host header are refused (DNS rebinding)", all(s in (400, 403) for s in hosts.values()), hosts)
r = raw(b"OPTIONS /api/status HTTP/1.1\r\nHost: 127.0.0.1\r\nOrigin: http://evil.example\r\nAccess-Control-Request-Method: POST\r\nAccess-Control-Request-Headers: x-auth\r\n\r\n")
check("GUV-11b", "cross-site preflight gets no permission", b"HTTP/1.1 200" not in r and b"access-control" not in r.lower(), r[:40])
o = {x: http("POST", "/api/pair/start", {"msg": "00"}, {"Origin": x})[0] for x in ("http://evil.example", "null", "https://127.0.0.1", "http://127.0.0.1:1")}
check("GUV-11d", "another site cannot start a pairing", set(o.values()) == {403}, o)
h = {k.lower(): v for k, v in http("GET", "/", raw=True)[2].items()}
check("GUV-11c", "the page cannot be framed", h.get("x-frame-options") == "DENY" and "frame-ancestors 'none'" in h.get("content-security-policy", ""))

# ---- GUV-13: another app on the TV
sh("input keyevent KEYCODE_HOME"); time.sleep(1)
sh(f"am start -n {PKG}/.HackerActivity"); time.sleep(3)
check("GUV-13", "the party screen closes itself when no show runs", "HackerActivity" not in g["top_activity"](), g["top_activity"]())
out = sh(f"am broadcast -a android.intent.action.BOOT_COMPLETED -n {PKG}/.BootReceiver 2>&1; am start-foreground-service -n {PKG}/.PanelService 2>&1")
check("GUV-13b", "service not startable from outside", "not exported" in out or "Permission Denial" in out or "Error" in out, out.strip()[:160])
n = len(api("GET", "/api/settings")[1].get("devices", []))
sh(f"am start -n {PKG}/.MainActivity -a x --es code 123456 --ez pair true --es id evil"); time.sleep(2)
check("GUV-13c", "extras in an intent pair nothing", len(api("GET", "/api/settings")[1].get("devices", [])) == n, n)

# ---- LAU-07: never without a home screen (Android TV; needs --evil, which is also a launcher)
STOCK = "com.google.android.tvlauncher"
if U.evil and STOCK in sh("pm list packages") and "launcherx" not in sh("pm list packages"):
    L = api("GET", "/api/launchers")[1]
    comp = next((i["component"] for i in L.get("items", []) if not i["stock"]), None)
    s, b = api("POST", "/api/launcher", {"component": comp})
    home = lambda: sh("cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME | tail -1").strip()
    check("LAU-03", "choose another home screen", s == 200 and home() == comp, f"{msg(b)[:60]} {home()}")
    s, b = api("POST", "/api/launcher/restore")
    check("LAU-04", "back to the original", s == 200 and home().startswith(STOCK), home())
    api("POST", "/api/launcher", {"component": comp})
    sh(f"pm disable-user --user 0 {STOCK}")  # what the panel does on TVs that ignore the choice (Philips)
    time.sleep(5)
    check("LAU-07a", "with another home screen the stock one stays off", STOCK in sh("pm list packages -d"))
    adb("uninstall", comp.split("/")[0])
    ok = g["wait"](lambda: home().startswith(STOCK), 25, 2)
    check("LAU-07", "the chosen home screen is removed: the stock one comes back", ok, home())
    sh(f"pm enable {STOCK}")

# ---- GUV-16: what the panel tells
key = g["cred"]["key"]
leaks = []
for p in sorted(gets):
    s, b = api("GET", "/api/" + p, raw=True)
    t = b if isinstance(b, bytes) else str(b).encode()
    if key.encode() in t or b"PRIVATE" in t or b"auth_key" in t or re.search(rb"(?:[0-9a-f]{2}:){5}[0-9a-f]{2}", t):
        leaks.append(p)
log = sh("logcat -d")
if key in log or re.search(r"odin.*\b" + code + r"\b", log):
    leaks.append("logcat")
check("GUV-16", "no key, code or MAC address in answers or logcat", not leaks, leaks)

# ---- GUV-17
s, code2 = 0, screen()[0]
time.sleep(1.1)
s, c2, _ = pair(http, code2, "second")
if s == 200:
    first = g["cred"]
    # ISL-15: both at once
    codes = []

    def hammer(c):
        for i in range(25):
            for m, p in (("GET", "/api/status"), ("POST", "/api/remote/" + ("up" if i % 2 else "down"))):
                bs = b""
                ts, nonce = str(int(time.time() * 1000) + g["clock"]), g["boot"] + os.urandom(12).hex()
                text = f"{m}\n{p}\n{ts}\n{nonce}\n{hashlib.sha256(bs).hexdigest()}".encode()
                sig = hmac.new(base64.urlsafe_b64decode(c["key"] + "=="), text, hashlib.sha256).hexdigest()
                codes.append(http(m, p, headers={"X-Auth": f"{c['id']}.{ts}.{nonce}.{sig}"})[0])

    ts = [threading.Thread(target=hammer, args=(c,)) for c in (first, c2)]
    t0 = time.time()
    [t.start() for t in ts], [t.join() for t in ts]
    check("ISL-15", "two phones at the same time", len(codes) == 100 and set(codes) == {200}, f"{sorted(set(codes))} in {time.time() - t0:.0f} s")
    api("POST", "/api/devices/revoke", {"id": c2["id"]})
    g["cred"] = c2
    s2 = api("GET", "/api/status")[0]
    g["cred"] = first
    check("GUV-17", "a removed phone is out at once", s2 == 401, s2)
else:
    check("GUV-17", "a second phone pairs after the lockout ended with a new screen", False, s)

f = [r for r in g["results"] if r["result"] == "FAIL"]
print(f"== {U.label} security: {len(g['results']) - len(f)} passed, {len(f)} failed")
json.dump(g["results"], open(os.path.join(U.out, f"security-{U.label}.json"), "w"), indent=1)
sys.exit(bool(f))
