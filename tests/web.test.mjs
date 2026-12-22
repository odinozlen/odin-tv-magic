// The phone's cryptography (app/web/crypto.js) against Node's own and against the TV's Java code.
// Run by scripts/test.sh, which sets TV_CLASSPATH.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import nodeCrypto from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import vm from "node:vm";

const src = readFileSync(new URL("../app/web/crypto.js", import.meta.url), "utf8");
const load = (globals = {}) => vm.runInNewContext(
  src + "\n;({ sha256, hmac256, sha512, hex, unhex, b64url, b64urlDecode, randomHex, Spake2, Pairing })",
  { crypto: nodeCrypto.webcrypto, TextEncoder, atob, btoa, Uint8Array, Uint32Array, DataView, ...globals });
const C = load();
const hash = (alg, b) => nodeCrypto.createHash(alg).update(b).digest("hex");

test("SHA-256, SHA-512 and HMAC match Node at every block edge", () => {
  for (const n of [0, 1, 3, 55, 56, 63, 64, 65, 111, 112, 119, 120, 127, 128, 129, 1000]) {
    const b = Uint8Array.from(nodeCrypto.randomBytes(n)), key = Uint8Array.from(nodeCrypto.randomBytes(n % 100));
    assert.equal(C.hex(C.sha256(b)), hash("sha256", b), `sha256 ${n}`);
    assert.equal(C.hex(C.sha512(b)), hash("sha512", b), `sha512 ${n}`);
    assert.equal(C.hex(C.hmac256(key, b)), nodeCrypto.createHmac("sha256", key).update(b).digest("hex"), `hmac ${n}`);
  }
});

test("base64url both ways", () => {
  for (let n = 0; n < 40; n++) {
    const b = Uint8Array.from(nodeCrypto.randomBytes(n));
    assert.equal(C.b64url(b), Buffer.from(b).toString("base64url"));
    assert.equal(C.hex(C.b64urlDecode(C.b64url(b))), C.hex(b));
  }
});

test("a browser without BigInt still loads the file and says so", () => {
  const old = vm.createContext({ crypto: nodeCrypto.webcrypto, TextEncoder, atob, btoa });
  vm.runInContext("delete globalThis.BigInt", old);
  assert.equal(vm.runInContext(src + "\n;Pairing.supported", old), false);
});

let tv, base;
before(async () => {
  tv = spawn(process.env.TV_JAVA, ["-cp", process.env.TV_CLASSPATH, "com.odin.tvpanel.PairServer", mkdtempSync(join(tmpdir(), "odintv-"))],
    { stdio: ["ignore", "pipe", "inherit"] });
  const port = await new Promise((ok, no) => { tv.stdout.once("data", d => ok(String(d).trim())); tv.once("exit", no); });
  base = `http://127.0.0.1:${port}`;
});
after(() => tv.kill());

const call = async (path, body, headers = {}) => {
  const r = await fetch(base + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), headers });
  return { status: r.status, ...(await r.json()) };
};
const pause = () => new Promise(r => setTimeout(r, 1050));  // the TV allows one start a second
async function pair(code, name) {
  const p = C.Pairing.start(code, name), sent = [p.msg];
  const offer = await call("/api/pair/start", { msg: p.msg });
  if (offer.status !== 200) return offer;
  const confirm = p.confirm(offer.msg);
  const done = await call("/api/pair/finish", { sid: offer.sid, confirm, name });
  sent.push(JSON.stringify(offer), confirm, JSON.stringify(done));
  return { ...done, key: done.status === 200 ? p.key(done.id, done.confirm) : null, sent: sent.join("\n"), p };
}

test("phone and TV agree on a key, and neither code nor key is sent", async () => {
  for (let i = 0; i < 4; i++) {
    const { code } = await call("/code");
    const r = await pair(code, "iPhone Safari ığüş");
    assert.equal(r.status, 200);
    assert.equal(C.b64urlDecode(r.key).length, 32);
    assert.ok(!r.sent.includes(r.key) && !r.sent.includes(C.hex(C.b64urlDecode(r.key))) && !r.sent.includes(`"${code}"`));
    const { time, boot } = await call("/api/hello");
    const nonce = boot + C.randomHex(12), body = JSON.stringify({ a: 1 });
    const msg = ["POST", "/api/x", time, nonce, hash("sha256", body)].join("\n");
    const auth = `${r.id}.${time}.${nonce}.${C.hex(C.hmac256(C.b64urlDecode(r.key), new TextEncoder().encode(msg)))}`;
    assert.equal((await call("/api/x", { a: 1 }, { "X-Auth": auth })).status, 200);
    assert.equal((await call("/api/x", { a: 1 }, { "X-Auth": auth })).status, 401, "replay");
    await pause();
  }
});

test("a wrong code pairs nothing", async () => {
  const { code } = await call("/code");
  const r = await pair(code === "000000" ? "000001" : "000000", "x");
  assert.deepEqual([r.status, r.msg], [401, "pair.bad_code"]);
});

test("the phone refuses a TV that does not know the code", async () => {
  await pause();
  const p = C.Pairing.start("123456", "x");
  assert.equal(p.confirm("00"), null);
  assert.equal(p.confirm("02" + "00".repeat(31)), null, "not on the curve");
  const other = C.Pairing.start("654321", "x");
  p.confirm(other.msg);
  assert.equal(p.key("id", "00".repeat(32)), null);
});

test("pairing maths is fast enough for an old phone", () => {
  C.Pairing.start("111111", "x");  // constants
  const t = performance.now();
  for (let i = 0; i < 5; i++) C.Pairing.start("111111", "x").confirm(C.Pairing.start("222222", "x").msg);
  const ms = (performance.now() - t) / 5;
  console.log(`   one exchange (two sides): ${ms.toFixed(1)} ms`);
  assert.ok(ms < 400, `${ms} ms`);
});
