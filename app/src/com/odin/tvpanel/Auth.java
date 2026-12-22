package com.odin.tvpanel;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.nio.charset.Charset;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.Base64;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Who may use the panel.
 *
 * Pairing: the TV screen shows a 6-digit one-time code (also inside a QR code), valid for 10 minutes
 * while that screen is open. Phone and TV run SPAKE2 with it (Spake2, app/web/crypto.js): neither the
 * code nor the key crosses the network, and somebody who recorded the exchange cannot try codes on the
 * recording. Every guess needs a live exchange with the TV. An exchange counts as a try when it starts, not
 * when it fails: how long the TV takes to answer can already tell whether a guess was right.
 *   phone -> pair/start  {msg}            its SPAKE2 message
 *   TV    -> {sid, msg}                   the TV's SPAKE2 message
 *   phone -> pair/finish {sid, confirm, name}   confirm = HMAC(K, "odintv pair phone\n" + name)
 *   TV    -> {id, confirm}                confirm = HMAC(K, "odintv pair tv\n" + id)
 * Both sides keep key = HMAC(K, "odintv device key"). The phone proves itself first, so a wrong guess
 * learns nothing from the TV.
 *
 * Requests: every API call carries
 *   X-Auth: id.timestamp.nonce.signature
 * where signature = HMAC-SHA256(key, method \n path \n timestamp \n nonce \n SHA-256(body)).
 * Nonces start with this run's random boot id and are single-use, and timestamps must be within
 * 2 minutes of now(), so a recorded request cannot be replayed, not even after a restart.
 */
class Auth {
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final long CODE_TTL_MS = 10 * 60_000L;
    private static final long OFFER_TTL_MS = 60_000L;
    /** Tries allowed to one address until the TV screen is reopened, and to all together in TRIES_MS. */
    static final int MAX_TRIES_PER_PEER = 5, MAX_TRIES = 20;
    private static final long TRIES_MS = 10 * 60_000L;
    private static final int MAX_OFFERS = 16;
    private static final long SKEW_MS = 120_000L;
    private static final int MAX_DEVICES = 20;
    static final byte[] PHONE = "odintv phone".getBytes(UTF8), TV = "odintv tv".getBytes(UTF8);

    private final File file;
    private final SecureRandom rnd = new SecureRandom();
    private JSONArray devices = new JSONArray();

    /** Random id of this run; every request's nonce starts with it. */
    final String boot = randomHex(8);
    private final long startWall = System.currentTimeMillis(), startNano = System.nanoTime();

    private String code;
    private long codeExpires;
    private int codeSerial;
    private final Map<String, Integer> triesOf = new HashMap<>();
    /** When the last tries were. Reopening the screen does not clear these: any app on the TV can open it. */
    private final ArrayDeque<Long> tries = new ArrayDeque<>();
    /** No code until then: too many tries in total. */
    private long lockedUntil;
    private final Map<String, Long> lastStart = new HashMap<>();
    /** Exchanges the phone has not finished yet, at most one per device. */
    private final LinkedHashMap<String, Pending> pending = new LinkedHashMap<>();

    private final LinkedHashMap<String, Long> nonces = new LinkedHashMap<>();

    Auth(File dir) {
        file = new File(dir, "devices.json");
        try {
            devices = new JSONArray(new String(AdbClient.readAll(file), UTF8));
        } catch (Exception ignored) {
            // no phones paired yet
        }
    }

    /** The TV clock at start plus the time since: never jumps when the TV sets its clock. */
    long now() {
        return startWall + (System.nanoTime() - startNano) / 1_000_000L;
    }

    // ---------------- pairing ----------------

    /**
     * A new code for the TV pairing screen: when it opens, after a phone paired, or when the old code
     * expired. In the last case an address that used up its tries stays locked out.
     */
    synchronized String newPairingCode() {
        if (code == null) triesOf.clear();
        code = String.format(Locale.ROOT, "%06d", rnd.nextInt(1_000_000));
        codeExpires = now() + CODE_TTL_MS;
        newCodeSerial();
        return code;
    }

    /** Called when the TV pairing screen goes away. */
    synchronized void clearPairingCode() {
        code = null;
        newCodeSerial();
    }

    /** Exchanges started with an earlier code can no longer finish. */
    private void newCodeSerial() {
        codeSerial++;
        pending.clear();
    }

    static final int CODE_ACTIVE = 0, CODE_EXPIRED = 1, CODE_LOCKED = 2;

    /** LOCKED: too many tries; the TV screen shows no code until TRIES_MS have passed. */
    synchronized int codeState() {
        if (now() < lockedUntil) return CODE_LOCKED;
        if (code == null || now() > codeExpires) return CODE_EXPIRED;
        return CODE_ACTIVE;
    }

    /** The TV's half of the exchange. */
    static final class Offer {
        String sid, msg;
    }

    private static final class Pending {
        String sid;
        byte[] key;
        long expires;
    }

    static final class Pairing {
        String id, confirm;
    }

    /** First step: answers the phone's SPAKE2 message. peer is the asking device (HttpServer.Req.peer). */
    Offer pairStart(String peer, String phoneMsg) throws HttpError {
        String c;
        int serial;
        synchronized (this) {
            long now = now();
            Long last = lastStart.get(peer);
            if (last != null && now - last < 1000) throw new HttpError(429, "pair.wait");
            if (lastStart.size() > 500) lastStart.clear();
            lastStart.put(peer, now);
            Integer n = triesOf.get(peer);
            if (n != null && n >= MAX_TRIES_PER_PEER) throw new HttpError(429, "pair.blocked");
            if (codeState() == CODE_ACTIVE) {
                while (!tries.isEmpty() && now - tries.peekFirst() > TRIES_MS) tries.removeFirst();
                if (tries.size() >= MAX_TRIES) {
                    lockedUntil = now + TRIES_MS;
                    tries.clear();
                    code = null;
                    newCodeSerial();
                }
            }
            if (codeState() == CODE_LOCKED) throw new HttpError(429, "pair.locked");
            if (codeState() != CODE_ACTIVE) throw new HttpError(401, "pair.bad_code");
            triesOf.put(peer, n == null ? 1 : n + 1);
            tries.addLast(now);
            c = code;
            serial = codeSerial;
        }
        byte[] msg = unhex(phoneMsg);
        if (msg == null || msg.length != 32) throw new HttpError(400, "bad_request");
        // Outside the lock: this takes a moment on a TV, and requests of paired phones must not wait.
        Spake2 spake = new Spake2(Spake2.BOB, TV, PHONE);
        byte[] mine = spake.generateMsg(c.getBytes(UTF8));
        byte[] key = spake.processMsg(msg);
        if (key == null) throw new HttpError(400, "bad_request");
        Pending p = new Pending();
        p.sid = randomHex(16);
        p.key = key;
        p.expires = now() + OFFER_TTL_MS;
        synchronized (this) {
            if (serial != codeSerial) throw new HttpError(401, "pair.bad_code");
            pending.remove(peer);
            if (pending.size() >= MAX_OFFERS) pending.remove(pending.keySet().iterator().next());
            pending.put(peer, p);
        }
        Offer o = new Offer();
        o.sid = p.sid;
        o.msg = hex(mine);
        return o;
    }

    /** Second step: checks that the phone knew the code, and pairs it. One try per started exchange. */
    synchronized Pairing pairFinish(String peer, String sid, String confirm, String name) throws HttpError {
        Pending p = pending.get(peer);
        if (p == null || !p.sid.equals(sid)) throw new HttpError(401, "pair.bad_code");
        pending.remove(peer);
        long now = now();
        if (now > p.expires || codeState() != CODE_ACTIVE) throw new HttpError(401, "pair.bad_code");
        if (!same(hex(hmac(p.key, "odintv pair phone\n" + name)), confirm)) {
            throw new HttpError(401, "pair.bad_code");
        }
        code = null;  // single use
        tries.pollLast();  // a right code is not a guess
        newCodeSerial();

        Pairing out = new Pairing();
        out.id = randomHex(8);
        out.confirm = hex(hmac(p.key, "odintv pair tv\n" + out.id));
        String key = Base64.getUrlEncoder().withoutPadding().encodeToString(hmac(p.key, "odintv device key"));

        String clean = name == null ? "" : name.replaceAll("[^\\p{L}\\p{N} ._()-]", "").trim();
        if (clean.length() > 40) clean = clean.substring(0, 40);
        if (clean.isEmpty()) clean = "Phone";
        JSONArray before = devices;
        devices = copy(before);
        while (devices.length() >= MAX_DEVICES) devices.remove(0);
        try {
            devices.put(new JSONObject().put("id", out.id).put("name", clean).put("key", key)
                    .put("created", System.currentTimeMillis()));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        try {
            save();
        } catch (HttpError e) {
            devices = before;  // better no pairing than one that is gone after the next restart
            throw e;
        }
        return out;
    }

    // ---------------- request verification ----------------

    static final int OK = 0, MISSING = 1, BAD = 2, CLOCK = 3;

    /** Returns OK, or why the request was rejected. On OK, deviceId[0] is set. */
    synchronized int verify(String method, String path, String header, byte[] body, String[] deviceId) {
        if (header == null || header.isEmpty()) return MISSING;
        String[] p = header.split("\\.");
        if (p.length != 4) return BAD;
        JSONObject dev = find(p[0]);
        if (dev == null) return BAD;
        long ts;
        try {
            ts = Long.parseLong(p[1]);
        } catch (NumberFormatException e) {
            return BAD;
        }
        String nonce = p[2];
        if (nonce.length() < 8 || nonce.length() > 64) return BAD;
        long now = now();
        try {
            byte[] key = Base64.getUrlDecoder().decode(dev.getString("key"));
            String msg = method + "\n" + path + "\n" + p[1] + "\n" + nonce + "\n" + hex(MessageDigest.getInstance("SHA-256").digest(body));
            if (!same(hex(hmac(key, msg)), p[3])) return BAD;
        } catch (Exception e) {
            return BAD;
        }
        // Signature is valid; now freshness. Checked after the signature so an attacker cannot probe the clock.
        // A nonce from another run counts as "clock" too: the phone asks for the new boot id and tries again.
        if (Math.abs(now - ts) > SKEW_MS || !nonce.startsWith(boot)) return CLOCK;
        expireNonces(now);
        String nk = p[0] + ":" + nonce;
        if (nonces.containsKey(nk)) return BAD;  // replay
        nonces.put(nk, now);
        deviceId[0] = p[0];
        return OK;
    }

    private void expireNonces(long now) {
        Iterator<Map.Entry<String, Long>> it = nonces.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Long> e = it.next();
            if (now - e.getValue() > 2 * SKEW_MS || nonces.size() > 20_000) it.remove();
            else break;
        }
    }

    // ---------------- device list ----------------

    synchronized JSONArray list(String currentId) throws Exception {
        JSONArray out = new JSONArray();
        for (int i = 0; i < devices.length(); i++) {
            JSONObject d = devices.getJSONObject(i);
            out.put(new JSONObject().put("id", d.getString("id")).put("name", d.optString("name"))
                    .put("created", d.optLong("created")).put("current", d.getString("id").equals(currentId)));
        }
        return out;
    }

    synchronized int count() {
        return devices.length();
    }

    synchronized boolean revoke(String id) throws HttpError {
        for (int i = 0; i < devices.length(); i++) {
            if (devices.optJSONObject(i) != null && devices.optJSONObject(i).optString("id").equals(id)) {
                devices.remove(i);
                save();
                return true;
            }
        }
        return false;
    }

    synchronized void revokeAll() {
        devices = new JSONArray();
        nonces.clear();
        // Deleting works even when the storage is full.
        if (file.exists() && !file.delete()) throw new IllegalStateException("cannot delete " + file.getName());
    }

    private JSONObject find(String id) {
        for (int i = 0; i < devices.length(); i++) {
            JSONObject d = devices.optJSONObject(i);
            if (d != null && d.optString("id").equals(id)) return d;
        }
        return null;
    }

    private static JSONArray copy(JSONArray a) {
        try {
            return new JSONArray(a.toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private void save() throws HttpError {
        try {
            AdbClient.writeAll(file, devices.toString().getBytes(UTF8));
        } catch (IOException e) {
            throw new HttpError(500, "storage");
        }
    }

    private static byte[] hmac(byte[] key, String msg) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(msg.getBytes(UTF8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static boolean same(String expected, String given) {
        return given != null && MessageDigest.isEqual(expected.getBytes(UTF8), given.toLowerCase(Locale.ROOT).getBytes(UTF8));
    }

    static String randomHex(int bytes) {
        byte[] b = new byte[bytes];
        new SecureRandom().nextBytes(b);
        return hex(b);
    }

    static String hex(byte[] b) {
        StringBuilder s = new StringBuilder(b.length * 2);
        for (byte x : b) s.append(String.format(Locale.ROOT, "%02x", x));
        return s.toString();
    }

    /** null when it is not hex. */
    private static byte[] unhex(String s) {
        return s != null && s.length() % 2 == 0 && s.matches("[0-9a-fA-F]*") ? Spake2.hex(s) : null;
    }
}
