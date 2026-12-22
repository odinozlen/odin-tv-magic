package com.odin.tvpanel;

import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.net.InetAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Tests of the classes that need no TV. Run by scripts/test.sh; every method named test* is one case. */
public final class UnitTests {
    public static void main(String[] args) throws Exception {
        int failed = 0, n = 0;
        for (Method m : UnitTests.class.getDeclaredMethods()) {
            if (!m.getName().startsWith("test")) continue;
            n++;
            try {
                m.invoke(null);
                System.out.println("ok    " + m.getName());
            } catch (InvocationTargetException e) {
                failed++;
                System.out.println("FAIL  " + m.getName() + ": " + e.getCause());
                e.getCause().printStackTrace(System.out);
            }
        }
        System.out.println(n - failed + "/" + n + " unit tests passed");
        System.exit(failed == 0 ? 0 : 1);
    }

    static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }

    static void eq(Object want, Object got, String what) {
        check(want == null ? got == null : want.equals(got), what + ": wanted " + want + ", got " + got);
    }

    // ---------------- pairing ----------------

    /** Auth with a clock the test can move. */
    static final class TestAuth extends Auth {
        long shift;

        TestAuth(File dir) {
            super(dir);
        }

        @Override
        long now() {
            return super.now() + shift;
        }
    }

    static File dir() throws Exception {
        File d = Files.createTempDirectory("odintv-test").toFile();
        d.deleteOnExit();
        return d;
    }

    static byte[] utf8(String s) {
        return s.getBytes(StandardCharsets.UTF_8);
    }

    static byte[] mac(byte[] key, String msg) throws Exception {
        Mac m = Mac.getInstance("HmacSHA256");
        m.init(new SecretKeySpec(key, "HmacSHA256"));
        return m.doFinal(utf8(msg));
    }

    /** What a phone keeps after pairing. */
    static final class Phone {
        String id;
        byte[] key;

        String sign(Auth a, String method, String path, String body, String nonce) throws Exception {
            return sign(a.now(), method, path, body, nonce);
        }

        String sign(long ts, String method, String path, String body, String nonce) throws Exception {
            String sha = Auth.hex(java.security.MessageDigest.getInstance("SHA-256").digest(utf8(body)));
            String msg = method + "\n" + path + "\n" + ts + "\n" + nonce + "\n" + sha;
            return id + "." + ts + "." + nonce + "." + Auth.hex(mac(key, msg));
        }
    }

    static Phone pair(Auth a, String peer, String code, String name) throws Exception {
        Spake2 s = new Spake2(Spake2.ALICE, Auth.PHONE, Auth.TV);
        Auth.Offer o = a.pairStart(peer, Auth.hex(s.generateMsg(utf8(code))));
        byte[] k = s.processMsg(Spake2.hex(o.msg));
        Auth.Pairing p = a.pairFinish(peer, o.sid, Auth.hex(mac(k, "odintv pair phone\n" + name)), name);
        eq(Auth.hex(mac(k, "odintv pair tv\n" + p.id)), p.confirm, "the TV proves itself");
        Phone ph = new Phone();
        ph.id = p.id;
        ph.key = mac(k, "odintv device key");
        return ph;
    }

    /** The refusal key, or "paired". */
    static String tryPair(TestAuth a, String peer, String code) throws Exception {
        a.shift += 1000;  // past the one-a-second limit
        try {
            pair(a, peer, code, "x");
            return "paired";
        } catch (HttpError e) {
            return e.key;
        }
    }

    static String wrong(String code) {
        return code.equals("000000") ? "000001" : "000000";
    }

    static void testPairAndSign() throws Exception {
        TestAuth a = new TestAuth(dir());
        Phone p = pair(a, "p1", a.newPairingCode(), "Odin'in <b>telefonu</b>");
        String[] dev = new String[1];
        String h = p.sign(a, "POST", "/api/x", "{}", a.boot + "0123456789");
        eq(Auth.OK, a.verify("POST", "/api/x", h, utf8("{}"), dev), "signed request");
        eq(p.id, dev[0], "device id");
        eq(Auth.BAD, a.verify("POST", "/api/x", h, utf8("{}"), dev), "same request again");
        eq(Auth.BAD, a.verify("POST", "/api/y", p.sign(a, "POST", "/api/x", "{}", a.boot + "a1"), utf8("{}"), dev), "other path");
        eq(Auth.BAD, a.verify("POST", "/api/x", p.sign(a, "POST", "/api/x", "{}", a.boot + "a2"), utf8("{ }"), dev), "other body");
        eq(Auth.MISSING, a.verify("GET", "/api/x", null, new byte[0], dev), "no header");
        eq("Odinin btelefonub", a.list(p.id).getJSONObject(0).getString("name"), "cleaned name");
    }

    static void testDamagedAdbKeyIsReplaced() throws Exception {
        File d = dir();
        java.security.KeyPair k = AdbClient.loadOrCreateKeys(d);
        eq(k.getPrivate(), AdbClient.loadOrCreateKeys(d).getPrivate(), "the same key at the next start");
        Files.write(new File(d, "adbkey.pub").toPath(), new byte[0]);
        eq(k.getPublic(), AdbClient.loadOrCreateKeys(d).getPublic(), "a damaged public half does not matter");
        byte[] good = Files.readAllBytes(new File(d, "adbkey").toPath());
        for (byte[] bad : new byte[][]{new byte[0], java.util.Arrays.copyOf(good, 600), new byte[1216]}) {
            Files.write(new File(d, "adbkey").toPath(), bad);
            Files.write(new File(d, "adb_tls_paired").toPath(), new byte[]{1});
            java.security.KeyPair n = AdbClient.loadOrCreateKeys(d);
            check(!n.getPrivate().equals(k.getPrivate()), "a new key replaces a damaged one");
            check(!new File(d, "adb_tls_paired").exists(), "wireless debugging has to be paired again");
            eq(n.getPrivate(), AdbClient.loadOrCreateKeys(d).getPrivate(), "and is kept");
        }
    }

    static void testReplayAfterRestartRefused() throws Exception {
        File d = dir();
        TestAuth a = new TestAuth(d);
        Phone p = pair(a, "p1", a.newPairingCode(), "x");
        String recorded = p.sign(a, "POST", "/api/action/reboot", "", a.boot + "0123456789");
        eq(Auth.OK, a.verify("POST", "/api/action/reboot", recorded, new byte[0], new String[1]), "first time");
        TestAuth b = new TestAuth(d);  // the app starts again, same paired phones
        eq(Auth.CLOCK, b.verify("POST", "/api/action/reboot", recorded, new byte[0], new String[1]), "replayed after a restart");
        eq(Auth.OK, b.verify("GET", "/api/status", p.sign(b, "GET", "/api/status", "", b.boot + "ab"), new byte[0], new String[1]),
                "the phone still works");
    }

    static void testOldTimestampRefused() throws Exception {
        TestAuth a = new TestAuth(dir());
        Phone p = pair(a, "p1", a.newPairingCode(), "x");
        for (long off : new long[]{-121_000, 121_000}) {
            String h = p.sign(a.now() + off, "GET", "/api/status", "", a.boot + "n" + off);
            eq(Auth.CLOCK, a.verify("GET", "/api/status", h, new byte[0], new String[1]), "timestamp " + off);
        }
    }

    static void testWrongCodeAndSingleUse() throws Exception {
        TestAuth a = new TestAuth(dir());
        String code = a.newPairingCode();
        eq("pair.bad_code", tryPair(a, "p1", wrong(code)), "wrong code");
        eq("paired", tryPair(a, "p1", code), "right code");
        eq("pair.bad_code", tryPair(a, "p1", code), "used code");
        eq(1, a.count(), "phones");
    }

    static void testOneDeviceCannotBlockOthers() throws Exception {
        TestAuth a = new TestAuth(dir());
        String code = a.newPairingCode();
        for (int i = 0; i < 5; i++) eq("pair.bad_code", tryPair(a, "bad", wrong(code)), "try " + i);
        eq("pair.blocked", tryPair(a, "bad", code), "blocked even with the right code");
        eq(Auth.CODE_ACTIVE, a.codeState(), "the code lives on");
        eq("paired", tryPair(a, "good", code), "another phone pairs");
    }

    static void testTooManyTriesLockPairing() throws Exception {
        TestAuth a = new TestAuth(dir());
        String code = a.newPairingCode();
        for (int i = 0; i < 10; i++) tryPair(a, "bad" + i / 5, wrong(code));
        a.clearPairingCode();
        code = a.newPairingCode();  // an app on the TV opens the screen again and again
        for (int i = 10; i < 20; i++) eq("pair.bad_code", tryPair(a, "bad" + i / 5, wrong(code)), "try " + i);
        eq("pair.locked", tryPair(a, "good", code), "20 tries in all, also across screens");
        eq(Auth.CODE_LOCKED, a.codeState(), "locked");
        a.clearPairingCode();
        eq(Auth.CODE_LOCKED, a.codeState(), "reopening does not help");
        a.shift += 10 * 60_000;
        eq(Auth.CODE_EXPIRED, a.codeState(), "over after 10 minutes");
        eq("paired", tryPair(a, "good", a.newPairingCode()), "and pairing works");
    }

    static void testExpiredCodeKeepsTheLockout() throws Exception {
        TestAuth a = new TestAuth(dir());
        String code = a.newPairingCode();
        for (int i = 0; i < 5; i++) tryPair(a, "bad", wrong(code));
        a.shift += 11 * 60_000;
        eq(Auth.CODE_EXPIRED, a.codeState(), "expired");
        code = a.newPairingCode();  // what the TV screen does by itself
        eq("pair.blocked", tryPair(a, "bad", code), "still locked out");
        eq("paired", tryPair(a, "good", code), "others are not");
    }

    /** The answer's timing can give a guess away, so an exchange that is never finished is a try too. */
    static void testUnfinishedExchangesCount() throws Exception {
        TestAuth a = new TestAuth(dir());
        a.newPairingCode();
        for (int i = 0; i < 6; i++) {
            a.shift += 1000;
            String got = "started";
            try {
                a.pairStart("p", Auth.hex(new Spake2(Spake2.ALICE, Auth.PHONE, Auth.TV).generateMsg(utf8("000000"))));
            } catch (HttpError e) {
                got = e.key;
            }
            eq(i < 5 ? "started" : "pair.blocked", got, "start " + i);
        }
    }

    static void testExchangeCannotBeReusedOrMoved() throws Exception {
        TestAuth a = new TestAuth(dir());
        String code = a.newPairingCode();
        Spake2 s = new Spake2(Spake2.ALICE, Auth.PHONE, Auth.TV);
        Auth.Offer o = a.pairStart("p1", Auth.hex(s.generateMsg(utf8(code))));
        String proof = Auth.hex(mac(s.processMsg(Spake2.hex(o.msg)), "odintv pair phone\nx"));
        eq("pair.bad_code", finish(a, "p2", o.sid, proof, "x"), "from another device");
        eq("pair.bad_code", finish(a, "p1", "00", proof, "x"), "other exchange id");
        eq("pair.bad_code", finish(a, "p1", o.sid, proof, "y"), "other name");
        eq("pair.bad_code", finish(a, "p1", o.sid, proof, "x"), "second try with the same exchange");
        // an exchange started before the code changed, or left lying around
        a.shift += 1000;
        s = new Spake2(Spake2.ALICE, Auth.PHONE, Auth.TV);
        o = a.pairStart("p1", Auth.hex(s.generateMsg(utf8(code))));
        proof = Auth.hex(mac(s.processMsg(Spake2.hex(o.msg)), "odintv pair phone\nx"));
        a.shift += 61_000;
        eq("pair.bad_code", finish(a, "p1", o.sid, proof, "x"), "after a minute");
        eq(0, a.count(), "phones");
    }

    static String finish(Auth a, String peer, String sid, String confirm, String name) {
        try {
            a.pairFinish(peer, sid, confirm, name);
            return "paired";
        } catch (HttpError e) {
            return e.key;
        }
    }

    static void testBadPairingMessages() throws Exception {
        TestAuth a = new TestAuth(dir());
        a.newPairingCode();
        String notOnCurve = "0200000000000000000000000000000000000000000000000000000000000000";
        for (String m : new String[]{"", "zz", "ab", null, notOnCurve, notOnCurve + "00"}) {
            try {
                a.pairStart("peer " + m, m);
                check(false, "accepted " + m);
            } catch (HttpError e) {
                eq(400, e.code, "status for " + m);
            }
        }
        // small-order points give the attacker a known shared point only for a guessed code: no pairing
        a.shift += 1000;
        String identity = "0100000000000000000000000000000000000000000000000000000000000000";
        Auth.Offer o = a.pairStart("p1", identity);
        eq("pair.bad_code", finish(a, "p1", o.sid, Auth.hex(mac(new byte[64], "odintv pair phone\nx")), "x"), "identity point");
    }

    static void testTheTwentyFirstPhone() throws Exception {
        TestAuth a = new TestAuth(dir());
        List<Phone> phones = new ArrayList<>();
        for (int i = 0; i < 21; i++) {
            a.shift += 1000;
            phones.add(pair(a, "p", a.newPairingCode(), "phone " + i));
        }
        eq(20, a.count(), "phones");
        String[] who = new String[1];
        eq(Auth.BAD, a.verify("GET", "/x", phones.get(0).sign(a, "GET", "/x", "", a.boot + "n0"), new byte[0], who), "the oldest is out");
        for (int i : new int[]{1, 20}) {
            eq(Auth.OK, a.verify("GET", "/x", phones.get(i).sign(a, "GET", "/x", "", a.boot + "n" + i), new byte[0], who), "phone " + i);
        }
    }

    static void testRevoke() throws Exception {
        TestAuth a = new TestAuth(dir());
        Phone p = pair(a, "p1", a.newPairingCode(), "x");
        check(a.revoke(p.id), "revoked");
        eq(Auth.BAD, a.verify("GET", "/api/status", p.sign(a, "GET", "/api/status", "", a.boot + "ab"), new byte[0], new String[1]),
                "removed phone");
    }

    // ---------------- HTTP server ----------------

    static volatile Throwable lastFailure;

    static final HttpServer.Handler ECHO = new HttpServer.Handler() {
        @Override
        public HttpServer.Res handle(HttpServer.Req r) {
            if (r.path.equals("/overflow")) throw new StackOverflowError("test");
            return new HttpServer.Res(200, "text/plain", utf8(r.method + " " + r.path + " " + r.body.length));
        }

        @Override
        public HttpServer.Res error(int code, String key, String lang) {
            return new HttpServer.Res(code, "text/plain", utf8(key));
        }

        @Override
        public void failed(Throwable e) {
            lastFailure = e;
        }
    };

    static HttpServer server(int readMs) throws Exception {
        HttpServer h = new HttpServer(new int[]{0}, ECHO, readMs);
        Thread t = new Thread(h);
        t.setDaemon(true);
        t.start();
        return h;
    }

    static String ask(HttpServer h, byte[] raw) throws Exception {
        Socket s = new Socket(InetAddress.getLoopbackAddress(), h.port());
        try {
            s.setSoTimeout(5000);
            try {
                s.getOutputStream().write(raw);
                s.shutdownOutput();
            } catch (java.io.IOException e) {
                // the server may answer and close before it read everything
            }
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
            InputStream in = s.getInputStream();
            try {
                for (int c; (c = in.read()) >= 0; ) b.write(c);
            } catch (java.net.SocketTimeoutException e) {
                throw new AssertionError("no answer and no close");
            } catch (java.io.IOException e) {
                // reset
            }
            return b.toString("UTF-8");
        } finally {
            s.close();
        }
    }

    static void testRequestFraming() throws Exception {
        HttpServer h = server(2000);
        String host = "Host: 1.2.3.4\r\n";
        String[][] cases = {
                {"GET /a?b=c HTTP/1.1\r\n" + host + "\r\n", "200", "GET /a 0"},
                {"POST /a HTTP/1.1\r\n" + host + "Content-Length: 2\r\n\r\n{}", "200", "POST /a 2"},
                {"GET /a\r\n\r\n", "400", "bad_request"},
                {"GET http://evil/ HTTP/1.1\r\n\r\n", "400", "bad_request"},
                {"GET /a HTTP/1.1\r\nno colon\r\n\r\n", "400", "bad_request"},
                {"POST /a HTTP/1.1\r\nContent-Length: -1\r\n\r\n", "400", "bad_request"},
                {"POST /a HTTP/1.1\r\nContent-Length: +2\r\n\r\n{}", "400", "bad_request"},
                {"POST /a HTTP/1.1\r\nContent-Length: 2\r\nContent-Length: 3\r\n\r\n{}", "400", "bad_request"},
                {"GET /a HTTP/1.1\r\n" + host + host + "\r\n", "400", "bad_request"},
                {"POST /a HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n", "400", "bad_request"},
                {"POST /a HTTP/1.1\r\nContent-Length: 5\r\n\r\n{}", "400", "bad_request"},
                {"POST /a HTTP/1.1\r\nContent-Length: 65537\r\n\r\n", "413", "too_large"},
                {"POST /a HTTP/1.1\r\nContent-Length: 99999999999\r\n\r\n", "413", "too_large"},
        };
        for (String[] c : cases) {
            String r = ask(h, utf8(c[0]));
            check(r.startsWith("HTTP/1.1 " + c[1] + " ") && r.endsWith(c[2]), c[0].replace("\r\n", "|") + " -> " + r);
        }
        StringBuilder many = new StringBuilder("GET /a HTTP/1.1\r\n");
        for (int i = 0; i < 41; i++) many.append("X").append(i).append(": 1\r\n");
        check(ask(h, utf8(many + "\r\n")).startsWith("HTTP/1.1 413 "), "too many headers");
        h.stop();
    }

    static void testAnErrorCostsOnlyItsConnection() throws Exception {
        HttpServer h = server(2000);
        eq("", ask(h, utf8("GET /overflow HTTP/1.1\r\n\r\n")), "answer");
        check(lastFailure instanceof StackOverflowError, "reported: " + lastFailure);
        for (int i = 0; i < 20; i++) check(ask(h, utf8("GET /ok HTTP/1.1\r\n\r\n")).endsWith("GET /ok 0"), "alive");
        h.stop();
    }

    static void testDeepJson() {
        StringBuilder deep = new StringBuilder();
        for (int i = 0; i < 30_000; i++) deep.append('[');
        check(!Api.shallow(utf8(deep.toString())), "deep");
        check(!Api.shallow(utf8(deep.toString().replace("[", "{\"a\":"))), "deep objects");
        check(Api.shallow(utf8("{\"packages\":[\"a\",\"b\"]}")), "ours");
    }

    static void testRandomInput() throws Exception {
        HttpServer h = server(2000);
        Random rnd = new Random(7);
        String[] bits = {"GET", "POST", " ", "/", "/api/", "HTTP/1.1", "\r\n", "\n", ":", "Host", "Content-Length: ", "5", "-", "\0", "é", "{}", "%"};
        for (int i = 0; i < 1500; i++) {
            StringBuilder b = new StringBuilder();
            for (int n = rnd.nextInt(30); n > 0; n--) b.append(bits[rnd.nextInt(bits.length)]);
            String r = ask(h, utf8(b.toString()));
            check(r.isEmpty() || r.startsWith("HTTP/1.1 200") || r.startsWith("HTTP/1.1 4"), b + " -> " + r);
        }
        check(ask(h, utf8("GET /ok HTTP/1.1\r\n\r\n")).endsWith("GET /ok 0"), "alive afterwards");
        h.stop();
    }

    /** Clients that send one byte now and then must not keep the workers. */
    static void testSlowClientsAreCutOff() throws Exception {
        HttpServer h = server(800);
        List<Socket> slow = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            Socket s = new Socket(InetAddress.getLoopbackAddress(), h.port());
            slow.add(s);
        }
        long until = System.nanoTime() + 1_500_000_000L;
        while (System.nanoTime() < until) {
            for (Socket s : slow) {
                try {
                    OutputStream o = s.getOutputStream();
                    o.write('G');
                } catch (java.io.IOException e) {
                    // cut off
                }
            }
            Thread.sleep(100);
        }
        check(ask(h, utf8("GET /ok HTTP/1.1\r\n\r\n")).endsWith("GET /ok 0"), "answers while the slow ones still try");
        for (Socket s : slow) s.close();
        h.stop();
    }

    // ---------------- network, report, lists ----------------

    static void testOnlyTheHomeNetwork() throws Exception {
        for (String a : new String[]{"127.0.0.1", "192.168.1.9", "10.0.2.2", "172.20.0.4", "169.254.3.3", "100.100.1.2", "::1", "fe80::1", "fd12::5"}) {
            check(Net.isLocal(InetAddress.getByName(a)), a + " is home");
        }
        for (String a : new String[]{"8.8.8.8", "172.32.0.1", "100.128.0.1", "2001:db8::1"}) {
            check(!Net.isLocal(InetAddress.getByName(a)), a + " is the internet");
        }
        byte[] tv = InetAddress.getByName("2001:db8:1:2::10").getAddress();
        check(Net.samePrefix(tv, InetAddress.getByName("2001:db8:1:2:ffff::1").getAddress(), 64), "same /64");
        check(!Net.samePrefix(tv, InetAddress.getByName("2001:db8:1:3::1").getAddress(), 64), "next /64");
        eq(Net.peerKey(InetAddress.getByName("2001:db8:1:2::1")), Net.peerKey(InetAddress.getByName("2001:db8:1:2:9::7")), "one device");
        eq(Net.peerKey(InetAddress.getByName("fe80::1")), Net.peerKey(InetAddress.getByName("fe80::ffff:2")), "one device can have many of these");
        eq(Net.peerKey(InetAddress.getByName("127.0.0.1")), Net.peerKey(InetAddress.getByName("127.9.9.9")), "the TV itself");
        check(!Net.peerKey(InetAddress.getByName("192.168.1.2")).equals(Net.peerKey(InetAddress.getByName("192.168.1.3"))), "two devices");
    }

    static void testReportOnceADay() {
        long day = 24 * 3600_000L, t = 1_800_000_000_000L;
        check(Reporter.due(t, 0), "never sent");
        check(!Reporter.due(t + day - 1, t), "same day");
        check(Reporter.due(t + day, t), "next day");
        check(!Reporter.due(t - 1000, t), "clock a little behind");
        check(Reporter.due(t, t + 400 * day), "last report was dated by a wrong clock");
    }

    static void testScreenReaderInUse() {
        eq("[]", Debloat.accessibility(null).toString(), "none");
        eq("[]", Debloat.accessibility("null").toString(), "null");
        check(Debloat.accessibility("com.a/.S:com.google.android.marvin.talkback/com.x.TalkBackService")
                .contains("com.google.android.marvin.talkback"), "TalkBack");
    }

    static void testListForTheMaker() {
        eq("philips", Debloat.maker(true, 30, "TPV Philips"), "Philips Android TV 11");
        eq(null, Debloat.maker(true, 34, "TPV Philips"), "newer Philips: not tested, common list only");
        String[][] sets = {{"ARCELIK Grundig", "arcelik"}, {"Arcelik BEKO", "arcelik"}, {"TCL TCL", "tcl"}, {"Sony BRAVIA", "sony"},
                {"Hisense hisense", "hisense"}, {"Xiaomi Redmi", "xiaomi"}, {"Google google", null}};
        for (String[] s : sets) eq(s[1], Debloat.maker(false, 34, s[0]), s[0]);
    }

    static void testInstalledPackages() {
        eq("[com.a.b, com.c]", new java.util.TreeSet<>(Debloat.packages("package:com.a.b\r\npackage:com.c\nError: x\n\n")).toString(), "names");
        check(Debloat.packages("").isEmpty(), "no answer means nothing to suggest");
    }

    // ---------------- reading the TV ----------------

    static final String SESSIONS = "Sessions Stack - have 3 sessions:\n"
            + "    YouTube com.google.android.youtube.tv/x (userId=0)\n      package=com.google.android.youtube.tv\n"
            + "      state=PlaybackState {state=3, position=10}\n"
            + "    Spotify\n      package=com.spotify.tv.android\n      state=PlaybackState {state=2, position=0}\n"
            + "    Idle\n      package=com.netflix.ninja\n      state=null\n"
            + "    New\n      package=com.new.app\n      state=PlaybackState {state=11, position=0}\n";

    static void testMediaSessions() {
        eq("[com.google.android.youtube.tv]", Panel.playingMedia(SESSIONS).toString(), "playing");
        eq("playing", Panel.mediaState(SESSIONS, "com.google.android.youtube.tv"), "YouTube");
        eq("paused", Panel.mediaState(SESSIONS, "com.spotify.tv.android"), "Spotify");
        eq("none", Panel.mediaState(SESSIONS, "com.netflix.ninja"), "no state");
        eq("none", Panel.mediaState(SESSIONS, "com.new.app"), "skipping to a queue item is not playing");
        eq("none", Panel.mediaState(SESSIONS, ""), "nothing on screen");
        eq("none", Panel.mediaState("", "com.a"), "no answer");
    }

    static void testVpnApps() {
        String d = "  * ServiceRecord{1a2 u0 com.vpn.app/.Vpn}\n    permission=android.permission.BIND_VPN_SERVICE\n"
                + "  * ServiceRecord{3b4 u0 com.other/.Sync}\n";
        eq("[com.vpn.app]", Panel.vpnApps(d).toString(), "VPN");
        check(Panel.vpnApps("permission=android.permission.BIND_VPN_SERVICE").isEmpty(), "no service named");
    }

    static void testFixedVolume() {
        check(Panel.fixedVolume("  mUseFixedVolume=true\n", "speaker"), "sticks");
        check(Panel.fixedVolume("  mFixedVolumeDevices=0x40000,0x1000000\n", "hdmi_arc"), "soundbar over ARC");
        check(Panel.fixedVolume("  mFullVolumeDevices=[0x400(hdmi)]\n", "hdmi"), "with a name");
        check(!Panel.fixedVolume("  mFixedVolumeDevices=0x40000\n", "speaker"), "TV speakers");
        check(!Panel.fixedVolume("  mFixedVolumeDevices=0xzz\n", "hdmi"), "nonsense");
        check(!Panel.fixedVolume("mUseFixedVolume=false", "unknown_device"), "unknown output");
    }

    static void testSystemPackagesAreNeverClosed() {
        for (String p : new String[]{"android", "com.android.tv.settings", "org.droidtv.eum", "com.tcl.tv", "com.tcl.tv.extra", "com.google.android.gms"}) {
            check(Panel.systemCore(p), p);
        }
        for (String p : new String[]{"com.tcl.tvplayer", "androidx.app", "com.beinsports.tv", "com.netflix.ninja"}) check(!Panel.systemCore(p), p);
    }

    /** What the shell on the other end makes of it: exactly the text, as one word. */
    static void testShellQuote() throws Exception {
        for (String s : new String[]{"plain", "a b", "it's", "'; reboot; '", "$(id)", "`id`", "a\\b\"c", "x\ny", "''", "&|>*?~"}) {
            Process p = new ProcessBuilder("/bin/sh", "-c", "printf %s " + Panel.shellQuote(s)).start();
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
            for (int c; (c = p.getInputStream().read()) >= 0; ) b.write(c);
            eq(s, b.toString("UTF-8"), "quoted");
        }
    }

    static void testNames() {
        for (String s : new String[]{"com.a", "com.A_1.b2"}) check(Apps.isPackageName(s), s);
        for (String s : new String[]{null, "", "com", "com.a;reboot", "com.a b", "../x.y", "com.a\nb", "-r.a", "com..a"}) check(!Apps.isPackageName(s), String.valueOf(s));
        eq("com.a", Panel.pkgOf(" com.a/.Main\n"), "component");
        eq("", Panel.pkgOf(null), "none");
        eq("Isil cok guzel!", Panel.asciiFold("Işıl çok güzel!\u0007☺"), "keyboard text for ADB");
    }

    // ---------------- update ----------------

    static void testNewerVersion() {
        check(Updater.newer("1.0.10", "1.0.9"), "10 after 9");
        check(Updater.newer("2.0.0", "1.9.9"), "major");
        check(!Updater.newer("1.0.6", "1.0.6"), "same");
        check(!Updater.newer("1.0.5", "1.0.6"), "older");
    }

    static org.json.JSONObject gh(String tag, String extra) throws Exception {
        String base = "https://github.com/odinozlen/odin-tv-magic/releases/download/" + tag + "/";
        return new org.json.JSONObject("{\"tag_name\":\"" + tag + "\"," + extra + "\"html_url\":\"https://evil.example/x\",\"assets\":["
                + "{\"name\":\"odin-tv-magic.apk\",\"size\":5,\"browser_download_url\":\"" + base + "odin-tv-magic.apk\"},"
                + "{\"name\":\"odin-tv-magic.apk.sha256\",\"browser_download_url\":\"https://evil.example/odin-tv-magic.apk.sha256\"}]}");
    }

    static void testOnlyOurReleases() throws Exception {
        Updater.Release r = Updater.release(gh("v1.2.3", ""));
        eq("1.2.3", r.version, "version");
        check(r.apk != null && r.size == 5, "our APK");
        eq(null, r.sha, "a checksum from another site");
        check(r.notes.startsWith("https://github.com/odinozlen/odin-tv-magic/"), "notes link: " + r.notes);
        for (org.json.JSONObject bad : new org.json.JSONObject[]{gh("v1.2.3", "\"prerelease\":true,"), gh("v1.2.3", "\"draft\":true,"),
                gh("nightly", ""), new org.json.JSONObject()}) {
            try {
                Updater.release(bad);
                check(false, "accepted " + bad);
            } catch (java.io.IOException e) {
                eq("update.net", e.getMessage(), "refusal");
            }
        }
    }

    // ---------------- the TV's own ADB ----------------

    /** A stand-in for adbd's wireless-debugging port. With tls it behaves like the real one. */
    static final class FakeAdbd extends Thread {
        final java.net.ServerSocket server = new java.net.ServerSocket(0, 5, InetAddress.getLoopbackAddress());
        final boolean tls;
        /** Commands it got from the panel, in order. */
        final List<Integer> got = java.util.Collections.synchronizedList(new ArrayList<Integer>());
        volatile java.security.PublicKey panelKey;

        FakeAdbd(boolean tls) throws Exception {
            this.tls = tls;
            setDaemon(true);
            start();
        }

        @Override
        public void run() {
            while (true) {
                try (Socket s = server.accept()) {
                    serve(s);
                } catch (Exception e) {
                    if (server.isClosed()) return;
                }
            }
        }

        private void serve(Socket s) throws Exception {
            java.io.DataInputStream in = new java.io.DataInputStream(s.getInputStream());
            got.add(AdbClient.read(in).cmd);
            if (!tls) {
                AdbClient.send(s.getOutputStream(), AdbClient.A_AUTH, 1, 0, new byte[20]);  // "sign this"
                got.add(AdbClient.read(in).cmd);
                return;
            }
            AdbClient.send(s.getOutputStream(), AdbClient.A_STLS, 0x01000000, 0, null);
            got.add(AdbClient.read(in).cmd);
            java.security.KeyPairGenerator g = java.security.KeyPairGenerator.getInstance("RSA");
            g.initialize(2048);
            java.security.KeyPair k = g.generateKeyPair();
            java.security.KeyStore ks = java.security.KeyStore.getInstance("PKCS12");
            ks.load(null, null);
            ks.setKeyEntry("k", k.getPrivate(), new char[0], new java.security.cert.Certificate[]{X509Gen.selfSigned(k, "adbd")});
            javax.net.ssl.KeyManagerFactory f = javax.net.ssl.KeyManagerFactory.getInstance("SunX509");
            f.init(ks, new char[0]);
            javax.net.ssl.SSLContext c = javax.net.ssl.SSLContext.getInstance("TLS");
            c.init(f.getKeyManagers(), new javax.net.ssl.TrustManager[]{AdbClient.TRUST_LOOPBACK}, null);
            javax.net.ssl.SSLSocket t = (javax.net.ssl.SSLSocket) c.getSocketFactory().createSocket(s, null, s.getPort(), true);
            t.setUseClientMode(false);
            t.setNeedClientAuth(true);
            t.startHandshake();
            panelKey = t.getSession().getPeerCertificates()[0].getPublicKey();
            AdbClient.send(t.getOutputStream(), AdbClient.A_CNXN, 0x01000001, 4096, utf8("device::"));
            in = new java.io.DataInputStream(t.getInputStream());
            while (true) {  // every command answers "hi" and ends
                AdbClient.Msg m = AdbClient.read(in);
                if (m.cmd != AdbClient.A_OPEN) continue;
                AdbClient.send(t.getOutputStream(), AdbClient.A_OKAY, 9, m.arg0, null);
                AdbClient.send(t.getOutputStream(), AdbClient.A_WRTE, 9, m.arg0, utf8("hi"));
                AdbClient.send(t.getOutputStream(), AdbClient.A_CLSE, 9, m.arg0, null);
            }
        }
    }

    static AdbClient wireless(final FakeAdbd tv) throws Exception {
        File d = dir();
        AdbClient.loadOrCreateKeys(d);  // paired with this key
        Files.write(new File(d, "adb_tls_paired").toPath(), new byte[]{1});
        return new AdbClient(d, new AdbClient.PortFinder() {
            @Override
            public int find(String type) {
                return tv.server.getLocalPort();
            }
        });
    }

    static void testWirelessDebugging() throws Exception {
        FakeAdbd tv = new FakeAdbd(true);
        AdbClient a = wireless(tv);
        eq("hi", a.shell("echo hi"), "a command over TLS");
        eq("tls", a.transport, "transport");
        check(a.certificate().getPublicKey().equals(tv.panelKey), "shows its own key");
        tv.server.close();
    }

    /** Anyone on the network can announce a port; whoever listens there must not get a signature. */
    static void testFakeWirelessPortGetsNoSignature() throws Exception {
        FakeAdbd tv = new FakeAdbd(false);
        try {
            wireless(tv).shell("echo hi");
            check(false, "connected");
        } catch (java.io.IOException e) {
            // refused
        }
        Thread.sleep(200);
        check(!tv.got.contains(AdbClient.A_AUTH), "signed for a stranger: " + tv.got);
        tv.server.close();
    }

    // ---------------- certificates, files, languages ----------------

    static void testCertificate() throws Exception {
        java.security.KeyPairGenerator g = java.security.KeyPairGenerator.getInstance("RSA");
        g.initialize(2048);
        java.security.KeyPair k = g.generateKeyPair();
        java.security.cert.X509Certificate c = X509Gen.selfSigned(k, "Odin TV");
        c.verify(k.getPublic());
        c.checkValidity();
        eq("CN=Odin TV", c.getSubjectX500Principal().getName(), "name");
    }

    /** RFC 5869, test case 3 (no salt, no info). */
    static void testHkdf() throws Exception {
        byte[] ikm = new byte[22];
        java.util.Arrays.fill(ikm, (byte) 0x0b);
        eq("8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8",
                Auth.hex(AdbPairing.hkdfSha256(ikm, new byte[0], 42)), "HKDF");
    }

    static void testDamagedAndUnwritableFiles() throws Exception {
        File d = dir();
        Files.write(new File(d, "devices.json").toPath(), utf8("[{\"id\":"));
        Files.write(new File(d, "settings.json").toPath(), utf8("not json"));
        TestAuth a = new TestAuth(d);
        eq(0, a.count(), "damaged phone list starts empty");
        check(!new Prefs(d).report() && new Prefs(d).updateCheck(), "damaged settings are the defaults");
        // a folder in the place of the temporary file: writing fails like on a full disk
        check(new File(d, "devices.json.tmp").mkdir() && new File(d, "settings.json.tmp").mkdir(), "setup");
        eq("storage", tryPair(a, "p1", a.newPairingCode()), "pairing says so");
        eq(0, a.count(), "and does not look paired");
        try {
            new Prefs(d).setReportSent(1);
            check(false, "setting looked saved");
        } catch (HttpError e) {
            eq("storage", e.key, "settings say so");
        }
        a.revokeAll();
        check(!new File(d, "devices.json").exists(), "forgetting every phone works on a full disk");
    }

    static void testReportSettings() throws Exception {
        File d = dir();
        Prefs p = new Prefs(d);
        check(!p.report() && p.reportId().isEmpty(), "off by default, no id");
        p.update(new org.json.JSONObject("{\"report\":true}"));
        String id = p.reportId();
        check(id.matches("[0-9a-f]{32}"), "id");
        p.setReportSent(42);
        p.update(new org.json.JSONObject("{\"report\":false}"));
        check(p.reportId().isEmpty(), "id deleted");
        p.update(new org.json.JSONObject("{\"report\":true}"));
        check(!p.reportId().equals(id), "a new id");
        eq(42L, new Prefs(d).reportSent(), "the day still counts, also after a restart");
    }

    static void testLanguages() {
        eq("Bulunamadı", Strings.t("tr", "not_found"), "Turkish");
        eq("Not found", Strings.t("de", "not_found"), "anything else is English");
        eq("no.such.key", Strings.t("en", "no.such.key"), "unknown key");
    }
}
