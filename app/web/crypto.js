"use strict";
// Cryptography for app.js. A page on plain http gets no crypto.subtle, so these are written out here.
// tests/web checks them against Node's own crypto and against the TV's Java code.

/* ---------------- SHA-256 / HMAC (crypto.subtle is unavailable on plain http) ---------------- */
const K256 = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,
  0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,
  0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,
  0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
function sha256(bytes) {
  const l = bytes.length, bitLen = l * 8;
  const n = ((l + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(n);
  m.set(bytes); m[l] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(n - 8, Math.floor(bitLen / 0x100000000)); dv.setUint32(n - 4, bitLen >>> 0);
  const h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x, k) => (x >>> k) | (x << (32 - k));
  for (let off = 0; off < n; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i-15], 7) ^ rotr(w[i-15], 18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2], 17) ^ rotr(w[i-2], 19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K256[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  const out = new Uint8Array(32), odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) odv.setUint32(i * 4, h[i]);
  return out;
}
function hmac256(key, msg) {
  if (key.length > 64) key = sha256(key);
  const k = new Uint8Array(64); k.set(key);
  const ip = new Uint8Array(64 + msg.length), op = new Uint8Array(64 + 32);
  for (let i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
  ip.set(msg, 64);
  op.set(sha256(ip), 64);
  return sha256(op);
}
const enc = new TextEncoder();
const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
function unhex(s) { return Uint8Array.from((s.match(/../g) || []).map(x => parseInt(x, 16))); }
function b64url(b) { return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64urlDecode(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function randomHex(n) { const b = new Uint8Array(n); crypto.getRandomValues(b); return hex(b); }

/* ---------------- SHA-512 (BigInt; only used for pairing) ---------------- */
// No BigInt literals (10n): a browser without BigInt must still run the rest of the panel.
const sha512 = (() => {
  let K, H0, M64;
  // The constants are the first 64 fractional bits of the roots of the first 80 (8) primes.
  function init() {
    const big = BigInt, one = big(1);
    M64 = (one << big(64)) - one;
    const root = (n, k) => {  // floor of the k-th root
      let lo = big(0), hi = one << big(80);
      while (hi - lo > one) {
        const mid = (lo + hi) >> one;
        if (mid ** big(k) <= n) lo = mid; else hi = mid;
      }
      return lo;
    };
    const primes = [];
    for (let n = 2; primes.length < 80; n++) if (primes.every(p => n % p)) primes.push(n);
    K = primes.map(p => root(big(p) << big(192), 3) & M64);
    H0 = primes.slice(0, 8).map(p => root(big(p) << big(128), 2) & M64);
  }
  return function (bytes) {
    if (!K) init();
    const big = BigInt, n = ((bytes.length + 17 + 127) >> 7) << 7;
    const m = new Uint8Array(n), dv = new DataView(m.buffer);
    m.set(bytes); m[bytes.length] = 0x80;
    dv.setUint32(n - 4, bytes.length * 8);
    const rotr = (x, k) => ((x >> big(k)) | (x << big(64 - k))) & M64;
    const h = H0.slice(), w = new Array(80);
    for (let off = 0; off < n; off += 128) {
      for (let i = 0; i < 16; i++) w[i] = (big(dv.getUint32(off + i * 8)) << big(32)) | big(dv.getUint32(off + i * 8 + 4));
      for (let i = 16; i < 80; i++) {
        const s0 = rotr(w[i-15], 1) ^ rotr(w[i-15], 8) ^ (w[i-15] >> big(7));
        const s1 = rotr(w[i-2], 19) ^ rotr(w[i-2], 61) ^ (w[i-2] >> big(6));
        w[i] = (w[i-16] + s0 + w[i-7] + s1) & M64;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 80; i++) {
        const t1 = hh + (rotr(e, 14) ^ rotr(e, 18) ^ rotr(e, 41)) + ((e & f) ^ ((e ^ M64) & g)) + K[i] + w[i];
        const t2 = (rotr(a, 28) ^ rotr(a, 34) ^ rotr(a, 39)) + ((a & b) ^ (a & c) ^ (b & c));
        hh = g; g = f; f = e; e = (d + t1) & M64; d = c; c = b; b = a; a = (t1 + t2) & M64;
      }
      [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) & M64; });
    }
    const out = new Uint8Array(64), odv = new DataView(out.buffer);
    h.forEach((v, i) => { odv.setUint32(i * 8, Number(v >> big(32))); odv.setUint32(i * 8 + 4, Number(v & big(0xffffffff))); });
    return out;
  };
})();

/* ---------------- SPAKE2 over edwards25519, the phone's side (the TV's is Spake2.java) ---------------- */
// Phone and TV turn the 6-digit code into a strong shared key. Neither the code nor the key is sent, and
// a recording of the exchange does not let anyone test codes. Same protocol as BoringSSL's SPAKE2.
// Not constant time: the code is used once and this runs on the user's own phone.
const Spake2 = (() => {
  let c;
  function curve() {
    if (c) return c;
    const big = BigInt, zero = big(0), one = big(1), two = big(2);
    const P = (one << big(255)) - big(19);
    const L = (one << big(252)) + big("27742317777372353535851937790883648493");
    const mod = x => { x %= P; return x < zero ? x + P : x; };
    const pow = (x, e) => { let r = one; for (x = mod(x); e > zero; e >>= one) { if (e & one) r = r * x % P; x = x * x % P; } return r; };
    const inv = x => pow(x, P - two);
    const D = mod(big(-121665) * inv(big(121666))), D2 = D * two % P, I = pow(two, (P - one) / big(4));
    const le = b => { let v = zero; for (let i = b.length - 1; i >= 0; i--) v = (v << big(8)) | big(b[i]); return v; };
    // Points are [X, Y, Z, T] with x = X/Z, y = Y/Z, xy = T/Z (RFC 8032, 5.1.4).
    const add = (p, q) => {
      const a = (p[1] - p[0]) * (q[1] - q[0]) % P, b = (p[1] + p[0]) * (q[1] + q[0]) % P;
      const k = p[3] * D2 % P * q[3] % P, d = two * p[2] * q[2] % P;
      const e = b - a, f = d - k, g = d + k, h = b + a;
      return [mod(e * f), mod(g * h), mod(f * g), mod(e * h)];
    };
    const neg = p => [mod(-p[0]), p[1], p[2], mod(-p[3])];
    const mul = (p, k) => { let r = [zero, one, one, zero]; for (; k > zero; k >>= one) { if (k & one) r = add(r, p); p = add(p, p); } return r; };
    const encode = p => {
      const z = inv(p[2]), x = mod(p[0] * z);
      let y = mod(p[1] * z);
      const out = new Uint8Array(32);
      for (let i = 0; i < 32; i++) { out[i] = Number(y & big(255)); y >>= big(8); }
      if (x & one) out[31] |= 0x80;
      return out;
    };
    const decode = b => {  // null when the bytes are not a point on the curve
      const t = b.slice(), sign = t[31] >> 7; t[31] &= 0x7f;
      const y = mod(le(t)), y2 = y * y % P, x2 = mod((y2 - one) * inv(D * y2 + one));
      let x = pow(x2, (P + big(3)) / big(8));
      if (x * x % P !== x2) { x = x * I % P; if (x * x % P !== x2) return null; }
      if (Number(x & one) !== sign) x = mod(-x);
      return [x, y, one, x * y % P];
    };
    const B = decode(unhex("5866666666666666666666666666666666666666666666666666666666666666"));
    const M = decode(unhex("5ada7e4bf6ddd9adb6626d32131c6b5c51a1e347a3478f53cfcf441b88eed12e"));
    const N = decode(unhex("10e3df0ae37d8e7a99b5fe74b44672103dbddcbd06af680d71329a11693bc778"));
    return (c = { L, le, add, neg, mul, encode, decode, B, M, N });
  }
  const join = parts => {  // each part after its length as 64-bit little-endian
    const out = [];
    for (const p of parts) { for (let i = 0; i < 8; i++) out.push(i < 4 ? (p.length >>> (8 * i)) & 255 : 0); out.push(...p); }
    return Uint8Array.from(out);
  };
  /** { msg, finish(theirMsg) → 64-byte key, or null for bytes that are not a point }. random64 only in tests. */
  function start(password, myName, theirName, random64) {
    const { L, le, add, neg, mul, encode, decode, B, M, N } = curve(), big = BigInt;
    const priv = (le(random64 || crypto.getRandomValues(new Uint8Array(64))) % L) << big(3);
    const hash = sha512(password);
    let w = le(hash) % L;
    for (let i = 0; i < 3; i++) if ((w >> big(i)) & big(1)) w += L << big(i);  // a multiple of 8, as BoringSSL
    const msg = encode(add(mul(B, priv), mul(M, w)));
    return {
      msg,
      finish(theirs) {
        const q = theirs.length === 32 ? decode(theirs) : null;
        if (!q) return null;
        const dh = encode(mul(add(q, neg(mul(N, w))), priv));
        return sha512(join([myName, theirName, msg, theirs, dh, hash]));
      },
    };
  }
  return { start, supported: typeof BigInt === "function" };
})();

/* ---------------- pairing, the phone's side (the TV's is Auth.java) ---------------- */
const Pairing = {
  supported: Spake2.supported,
  start(code, name) {
    const spake = Spake2.start(enc.encode(code), enc.encode("odintv phone"), enc.encode("odintv tv"));
    let k = null;
    const mac = text => hmac256(k, enc.encode(text));
    return {
      msg: hex(spake.msg),
      /** Proof for the TV that this phone knows the code; null when the TV's message is not valid. */
      confirm(tvMsg) {
        k = spake.finish(unhex(String(tvMsg || "")));
        return k && hex(mac("odintv pair phone\n" + name));
      },
      /** The key for this phone, or null when the answer is not from the TV that showed the code. */
      key(id, tvConfirm) {
        return tvConfirm === hex(mac("odintv pair tv\n" + id)) ? b64url(mac("odintv device key")) : null;
      },
    };
  },
};
