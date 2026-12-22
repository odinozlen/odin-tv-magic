package com.odin.tvpanel;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.Charset;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Future;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Tiny HTTP/1.1 server for the panel: one request per connection. What it answers is up to the Handler (Api).
 *
 * Hardening:
 *  - only connections from the home network (Net.isLocal), also when the TV has a public IPv6 address,
 *  - one device gets a limited number of connections, and a request or a reply that takes too long in total
 *    is cut off, so slow clients cannot use up the workers,
 *  - bounded request line, header count, header size and body size; ambiguous framing is refused,
 *  - no CORS headers, so other websites cannot read responses,
 *  - strict CSP / nosniff / no-referrer / no framing.
 */
final class HttpServer implements Runnable {
    interface Handler {
        /** Never throws: errors are answers too. */
        Res handle(Req r);

        Res error(int code, String key, String lang);

        /** Something that should not happen did; the connection is closed without an answer. */
        void failed(Throwable e);
    }

    static final class Req {
        String method, path, lang = "en";
        /** Who asks: an IPv4 address, or an IPv6 /64 (one device can use any address in it). */
        String peer = "";
        final Map<String, String> headers = new HashMap<>();
        byte[] body = new byte[0];
    }

    static final class Res {
        final int code;
        final String type, cache;
        final byte[] body;

        Res(int code, String type, byte[] body) {
            this(code, type, body, "no-store");
        }

        Res(int code, String type, byte[] body, String cache) {
            this.code = code;
            this.type = type;
            this.body = body;
            this.cache = cache;
        }
    }

    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final int MAX_HEADERS = 40;
    private static final int MAX_LINE = 8192;
    private static final int MAX_BODY = 64 * 1024;
    private static final int MAX_WORKERS = 48;
    /** A browser opens up to 6; a phone may have both the browser and the home-screen app open. */
    private static final int MAX_PER_PEER = 12;
    /** Whole request in, whole reply out. The work in between (picture styles, installs) is not limited. */
    static final int READ_MS = 10_000;
    private static final int WRITE_MS = 30_000;

    private static final String CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

    private final ServerSocket server;
    private final Handler handler;
    private final int readMs;
    private final ThreadPoolExecutor pool = new ThreadPoolExecutor(0, MAX_WORKERS, 30, TimeUnit.SECONDS,
            new SynchronousQueue<Runnable>());
    private final ScheduledThreadPoolExecutor cutter = new ScheduledThreadPoolExecutor(1);
    private final Map<String, Integer> open = new HashMap<>();

    HttpServer(int[] ports, Handler handler) throws IOException {
        this(ports, handler, READ_MS);
    }

    HttpServer(int[] ports, Handler handler, int readMs) throws IOException {
        this.server = bind(ports);
        this.handler = handler;
        this.readMs = readMs;
        cutter.setRemoveOnCancelPolicy(true);
    }

    private static ServerSocket bind(int[] ports) throws IOException {
        IOException last = null;
        for (int p : ports) {
            ServerSocket ss = new ServerSocket();
            try {
                ss.setReuseAddress(true);   // a restart right after an update must get the same port
                ss.bind(new InetSocketAddress(p), 50);
                return ss;
            } catch (IOException e) {
                last = e;
                ss.close();
            }
        }
        throw last != null ? last : new IOException("no port");
    }

    int port() {
        return server.getLocalPort();
    }

    void stop() {
        close(server);
        pool.shutdownNow();
        cutter.shutdownNow();
    }

    @Override
    public void run() {
        while (!server.isClosed()) {
            try {
                accept(server.accept());
            } catch (IOException e) {
                if (server.isClosed()) return;
            }
        }
    }

    private void accept(final Socket s) {
        InetAddress from = s.getInetAddress();
        if (from == null || !Net.isLocal(from)) {
            close(s);
            return;
        }
        final String peer = Net.peerKey(from);
        if (!enter(peer)) {
            close(s);
            return;
        }
        try {
            pool.execute(new Runnable() {
                @Override
                public void run() {
                    try {
                        serve(s, peer);
                    } catch (RuntimeException | Error e) {
                        // One bad request may cost its own connection, never the app: Android ends the whole
                        // process for an exception nobody caught.
                        handler.failed(e);
                    } finally {
                        close(s);
                        leave(peer);
                    }
                }
            });
        } catch (RejectedExecutionException e) {  // all workers busy
            close(s);
            leave(peer);
        }
    }

    private boolean enter(String peer) {
        synchronized (open) {
            Integer n = open.get(peer);
            if (n != null && n >= MAX_PER_PEER) return false;
            open.put(peer, n == null ? 1 : n + 1);
            return true;
        }
    }

    private void leave(String peer) {
        synchronized (open) {
            Integer n = open.get(peer);
            if (n == null || n <= 1) open.remove(peer);
            else open.put(peer, n - 1);
        }
    }

    /** Closes the socket after ms unless cancelled: a blocked read or write then fails at once. */
    private Future<?> cutAfter(final Socket s, int ms) {
        return cutter.schedule(new Runnable() {
            @Override
            public void run() {
                close(s);
            }
        }, ms, TimeUnit.MILLISECONDS);
    }

    private void serve(Socket s, String peer) {
        try {
            Res res;
            Req req = new Req();
            req.peer = peer;
            Future<?> cut = cutAfter(s, readMs);
            try {
                if (!parse(new BufferedInputStream(s.getInputStream()), req)) return;
                res = null;
            } catch (HttpError e) {
                res = handler.error(e.code, e.key, req.lang);
            } finally {
                cut.cancel(false);
            }
            if (res == null) res = handler.handle(req);
            cut = cutAfter(s, WRITE_MS);
            try {
                send(s.getOutputStream(), res);
            } finally {
                cut.cancel(false);
            }
        } catch (IOException e) {
            // the phone went away, or was too slow and got cut off
        }
    }

    /** Reads one request into r; false when the connection closed without one. */
    private static boolean parse(InputStream in, Req r) throws IOException, HttpError {
        String line = readLine(in);
        if (line == null || line.isEmpty()) return false;
        String[] parts = line.split(" ");
        if (parts.length != 3 || !parts[1].startsWith("/")) throw new HttpError(400, "bad_request");
        r.method = parts[0];
        int q = parts[1].indexOf('?');
        r.path = q >= 0 ? parts[1].substring(0, q) : parts[1];
        int count = 0;
        while ((line = readLine(in)) != null && !line.isEmpty()) {
            if (++count > MAX_HEADERS) throw new HttpError(413, "too_large");
            int c = line.indexOf(':');
            if (c <= 0) throw new HttpError(400, "bad_request");
            String name = line.substring(0, c).trim().toLowerCase(Locale.ROOT);
            String before = r.headers.put(name, line.substring(c + 1).trim());
            // Two different readings of one request must not be possible.
            if (before != null && ("host".equals(name) || "content-length".equals(name) || "x-auth".equals(name))) {
                throw new HttpError(400, "bad_request");
            }
        }
        r.lang = Strings.isTurkish(r.headers.get("x-lang")) ? "tr" : "en";
        if (r.headers.containsKey("transfer-encoding")) throw new HttpError(400, "bad_request");
        String cl = r.headers.get("content-length");
        if (cl == null) return true;
        if (!cl.matches("\\d{1,18}")) throw new HttpError(400, "bad_request");
        long n = Long.parseLong(cl);
        if (n > MAX_BODY) throw new HttpError(413, "too_large");
        r.body = new byte[(int) n];
        int off = 0;
        while (off < r.body.length) {
            int k = in.read(r.body, off, r.body.length - off);
            if (k < 0) throw new HttpError(400, "bad_request");
            off += k;
        }
        return true;
    }

    private static String readLine(InputStream in) throws IOException, HttpError {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') break;
            if (c != '\r') b.write(c);
            if (b.size() > MAX_LINE) throw new HttpError(413, "too_large");
        }
        if (c < 0 && b.size() == 0) return null;
        return new String(b.toByteArray(), UTF8);
    }

    private static String reason(int code) {
        switch (code) {
            case 200: return "OK";
            case 400: return "Bad Request";
            case 401: return "Unauthorized";
            case 403: return "Forbidden";
            case 404: return "Not Found";
            case 409: return "Conflict";
            case 410: return "Gone";
            case 413: return "Content Too Large";
            case 429: return "Too Many Requests";
            default: return "Error";
        }
    }

    private static void send(OutputStream out, Res r) throws IOException {
        String head = "HTTP/1.1 " + r.code + " " + reason(r.code) + "\r\n"
                + "Content-Type: " + r.type + "\r\n"
                + "Content-Length: " + r.body.length + "\r\n"
                + "Cache-Control: " + r.cache + "\r\n"
                + "X-Content-Type-Options: nosniff\r\n"
                + "Referrer-Policy: no-referrer\r\n"
                + "X-Frame-Options: DENY\r\n"
                + (r.type.startsWith("text/html") ? "Content-Security-Policy: " + CSP + "\r\n" : "")
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(UTF8));
        out.write(r.body);
        out.flush();
    }

    private static void close(java.io.Closeable c) {
        try {
            c.close();
        } catch (IOException ignored) {
            // already gone
        }
    }
}
