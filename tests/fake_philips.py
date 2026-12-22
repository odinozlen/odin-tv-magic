"""A Philips TV's JointSpace API v6 in memory: pairing with a PIN, Digest auth, Ambilight, volume, brightness.

Test set-up: FakePhilips(port).start(), then `adb reverse tcp:1926 tcp:<port>`, and a test build that takes itself for
a Philips set. The behaviours that real sets showed are switches: ignore_ambilight, no_backlight_node, hang, forget().
Written from what the app sends and what real sets answered; it cannot replace a test on a TV.
"""
import base64, hashlib, hmac, http.server, json, os, re, ssl, subprocess, tempfile, threading, time

SECRET = base64.b64decode("ZmVay1EQVFOaZhwQ4Kv81ypLAZNczV9sG4KkseXWn1NEk6cXmPKO/MCa9sryslvLCFMnNe4Z4CPXzToowvhHvA==")
md5 = lambda s: hashlib.md5(s.encode()).hexdigest()


class FakePhilips:
    def __init__(self, port):
        self.pin, self.users, self.pending = "1234", {}, None
        self.ambilight = {"power": "Off", "mode": "internal", "currentconfiguration": {"styleName": "FOLLOW_VIDEO"}, "cached": {}}
        self.volume = {"muted": False, "current": 10, "min": 0, "max": 60}
        self.backlight, self.keys, self.log = 50, [], []
        self.ignore_ambilight = self.no_backlight_node = self.hang = False
        tv = self

        class H(http.server.BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, *a):
                pass

            def answer(self, code, body=None, head=()):
                b = b"" if body is None else json.dumps(body).encode()
                self.send_response(code)
                for k, v in head:
                    self.send_header(k, v)
                self.send_header("Content-Length", str(len(b)))
                self.end_headers()
                self.wfile.write(b)

            def user(self, method):
                h = dict(re.findall(r'(\w+)="?([^",]+)"?', self.headers.get("Authorization", "")))
                key = tv.users.get(h.get("username")) or (tv.pending and tv.pending["id"] == h.get("username") and tv.pending["key"])
                if not key:
                    return None
                a1, a2 = md5(f"{h['username']}:{h['realm']}:{key}"), md5(f"{method}:{h['uri']}")
                ok = md5(f"{a1}:{h['nonce']}:{h['nc']}:{h['cnonce']}:auth:{a2}") == h["response"] and h["uri"] == self.path
                return h["username"] if ok else None

            def handle_one(self, method):
                n = int(self.headers.get("Content-Length") or 0)
                body = json.loads(self.rfile.read(n)) if n else None
                p = self.path[len("/6/"):]
                tv.log.append((method, p, body))
                if tv.hang:
                    time.sleep(12)
                    return
                if p == "system":
                    return self.answer(200, {"api_version": {"Major": 6, "Minor": 2, "Patch": 0}, "os_type": "MSAF_2019_P",
                                             "featuring": {"jsonfeatures": {"ambilight": ["LoungeLight", "Hue", "Ambilight"]}}})
                if p == "pair/request":
                    tv.pending = {"id": body["device"]["id"], "key": os.urandom(32).hex(), "ts": int(time.time())}
                    return self.answer(200, {"error_id": "SUCCESS", "auth_key": tv.pending["key"], "timestamp": tv.pending["ts"], "timeout": 60})
                who = self.user(method)
                if not who:
                    return self.answer(401, None, [("WWW-Authenticate", f'Digest realm="XTV", nonce="{os.urandom(8).hex()}", qop="auth"')])
                if p == "pair/grant":
                    a = body["auth"]
                    sig = base64.b64encode(hmac.new(SECRET, (str(a["auth_timestamp"]) + a["pin"]).encode(), hashlib.sha1).digest()).decode()
                    if a["pin"] != tv.pin or a["auth_signature"] != sig:
                        return self.answer(200, {"error_id": "INVALID_PIN"})
                    tv.users[who] = tv.pending["key"]
                    return self.answer(200, {"error_id": "SUCCESS"})
                if who not in tv.users:
                    return self.answer(401)
                if p == "audio/volume":
                    if method == "POST":
                        tv.volume.update(body)
                    return self.answer(200, tv.volume)
                if p.startswith("ambilight/"):
                    k = p[len("ambilight/"):]
                    if method == "POST" and not tv.ignore_ambilight:
                        tv.ambilight[k] = body.get("power") or body.get("current") if k in ("power", "mode") else body
                        if k == "cached":
                            tv.ambilight["mode"] = "manual"
                    v = tv.ambilight.get(k)
                    return self.answer(200, {"power": v} if k == "power" else {"current": v} if k == "mode" else v)
                if p == "input/key":
                    tv.keys.append(body.get("key") or body.get("unicode"))
                    return self.answer(200)
                if p == "activities/current":
                    return self.answer(200, {"component": {"packageName": "com.google.android.tvlauncher", "className": "x"}})
                if p == "activities/launch":
                    return self.answer(200)
                if p.startswith("menuitems/settings/"):
                    if tv.no_backlight_node:
                        return self.answer(404)
                    if p.endswith("update"):
                        tv.backlight = body["values"][0]["value"]["data"]["value"]
                        return self.answer(200)
                    return self.answer(200, {"values": [{"value": {"data": {"value": tv.backlight}}}]})
                self.answer(404)

            def do_GET(self):
                self.handle_one("GET")

            def do_POST(self):
                self.handle_one("POST")

        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", port), H)
        d = tempfile.mkdtemp()
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", d + "/k", "-out", d + "/c", "-days", "30",
                        "-subj", "/CN=XTV"], check=True, capture_output=True)
        c = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        c.load_cert_chain(d + "/c", d + "/k")
        self.server.socket = c.wrap_socket(self.server.socket, server_side=True)

    def start(self):
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return self

    def forget(self):
        """Like a factory reset or "delete paired devices" on the TV."""
        self.users.clear()
