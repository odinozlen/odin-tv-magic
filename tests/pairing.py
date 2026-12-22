"""The phone's side of pairing (app/web/crypto.js, Auth.java) for the emulator tests."""
import base64, hashlib, hmac, os

P = 2**255 - 19
L = 2**252 + 27742317777372353535851937790883648493
D = -121665 * pow(121666, -1, P) % P


def _add(p, q):
    a, b = (p[1] - p[0]) * (q[1] - q[0]) % P, (p[1] + p[0]) * (q[1] + q[0]) % P
    c, d = 2 * D * p[3] * q[3] % P, 2 * p[2] * q[2] % P
    e, f, g, h = b - a, d - c, d + c, b + a
    return e * f % P, g * h % P, f * g % P, e * h % P


def _mul(p, k):
    r = (0, 1, 1, 0)
    while k:
        if k & 1:
            r = _add(r, p)
        p, k = _add(p, p), k >> 1
    return r


def _enc(p):
    z = pow(p[2], -1, P)
    return (p[1] * z % P | (p[0] * z % P & 1) << 255).to_bytes(32, "little")


def _dec(b):
    n = int.from_bytes(b, "little")
    y, sign = n & (1 << 255) - 1, n >> 255
    x2 = (y * y - 1) * pow(D * y * y + 1, -1, P) % P
    x = pow(x2, (P + 3) // 8, P)
    if x * x % P != x2:
        x = x * pow(2, (P - 1) // 4, P) % P
    assert x * x % P == x2, "not a point"
    x = P - x if x & 1 != sign else x
    return x, y, 1, x * y % P


B = _dec(bytes.fromhex("58" + "66" * 31))
M = _dec(bytes.fromhex("5ada7e4bf6ddd9adb6626d32131c6b5c51a1e347a3478f53cfcf441b88eed12e"))
N = _dec(bytes.fromhex("10e3df0ae37d8e7a99b5fe74b44672103dbddcbd06af680d71329a11693bc778"))


def pair(http, code, name):
    """http(method, path, body) -> (status, json, headers). Returns (status, {id, key} or the refusal, headers)."""
    priv = int.from_bytes(os.urandom(64), "little") % L * 8
    h = hashlib.sha512(code.encode()).digest()
    w = int.from_bytes(h, "little") % L
    for i in range(3):
        if w >> i & 1:
            w += L << i
    mine = _enc(_add(_mul(B, priv), _mul(M, w)))
    s, b, hd = http("POST", "/api/pair/start", {"msg": mine.hex()})
    if s != 200:
        return s, b, hd
    theirs = bytes.fromhex(b["msg"])
    m = _mul(N, w)
    dh = _enc(_mul(_add(_dec(theirs), (P - m[0], m[1], m[2], P - m[3])), priv))
    t = b"".join(len(x).to_bytes(8, "little") + x for x in (b"odintv phone", b"odintv tv", mine, theirs, dh, h))
    k = hashlib.sha512(t).digest()
    mac = lambda text: hmac.new(k, text.encode(), hashlib.sha256)
    s, b, hd = http("POST", "/api/pair/finish", {"sid": b["sid"], "confirm": mac("odintv pair phone\n" + name).hexdigest(), "name": name})
    if s != 200:
        return s, b, hd
    assert b["confirm"] == mac("odintv pair tv\n" + b["id"]).hexdigest(), "the TV did not prove itself"
    return s, {"id": b["id"], "key": base64.urlsafe_b64encode(mac("odintv device key").digest()).decode().rstrip("=")}, hd
