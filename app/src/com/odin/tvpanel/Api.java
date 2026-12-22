package com.odin.tvpanel;

import android.content.res.AssetManager;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URLDecoder;
import java.nio.charset.Charset;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * The panel's routes. Fixed routes only (docs/api.md):
 *  - only requests whose Host is an IP literal or localhost (blocks DNS-rebinding pages),
 *  - every /api call except hello and pairing must carry a valid X-Auth signature (see Auth).
 */
final class Api implements HttpServer.Handler {
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final Pattern HOST_OK = Pattern.compile(
            "^(\\d{1,3}(\\.\\d{1,3}){3}|\\[[0-9a-fA-F:.]+\\]|localhost)(:\\d{1,5})?$");

    private static final Map<String, String[]> STATIC = new HashMap<>();
    static {
        STATIC.put("/", new String[]{"web/index.html", "text/html; charset=utf-8"});
        STATIC.put("/index.html", new String[]{"web/index.html", "text/html; charset=utf-8"});
        STATIC.put("/crypto.js", new String[]{"web/crypto.js", "text/javascript; charset=utf-8"});
        STATIC.put("/app.js", new String[]{"web/app.js", "text/javascript; charset=utf-8"});
        STATIC.put("/manifest.json", new String[]{"web/manifest.json", "application/manifest+json"});
        STATIC.put("/icon-magic.png", new String[]{"web/icon-magic.png", "image/png"});
        STATIC.put("/icon-magic-512.png", new String[]{"web/icon-magic-512.png", "image/png"});
    }

    private final Panel panel;
    private final AssetManager assets;

    Api(Panel panel, AssetManager assets) {
        this.panel = panel;
        this.assets = assets;
    }

    @Override
    public HttpServer.Res handle(HttpServer.Req r) {
        boolean[] paired = new boolean[1];
        try {
            return route(r, paired);
        } catch (HttpError e) {
            return error(e.code, e.key, r.lang);
        } catch (Exception e) {
            // Thrown with a message key: translated. Anything else is our bug: the TV's log has it, and
            // only a paired phone gets the technical part (as "detail").
            if (Strings.has(e.getMessage())) return error(500, e.getMessage(), r.lang);
            panel.log("error on " + r.method + " " + r.path.replaceAll("[^\\x21-\\x7e]", "?") + ": " + e);
            try {
                JSONObject o = msg(r.lang, "internal");
                return json(500, paired[0] ? o.put("detail", String.valueOf(e)) : o);
            } catch (JSONException x) {
                return error(500, "internal", r.lang);
            }
        }
    }

    @Override
    public HttpServer.Res error(int code, String key, String lang) {
        try {
            return json(code, msg(lang, key));
        } catch (JSONException e) {
            return json(code, new JSONObject());
        }
    }

    @Override
    public void failed(Throwable e) {
        panel.log("request failed: " + e);
    }

    private HttpServer.Res route(HttpServer.Req r, boolean[] paired) throws Exception {
        String host = r.headers.get("host");
        if (host == null || !HOST_OK.matcher(host).matches()) {
            return json(403, msg(r.lang, "forbidden_host"));
        }
        String[] st = STATIC.get(r.path);
        if ("GET".equals(r.method) && st != null) {
            return new HttpServer.Res(200, st[1], readAsset(st[0]));
        }
        if (!r.path.startsWith("/api/")) {
            return json(404, msg(r.lang, "not_found"));
        }
        String p = r.path.substring("/api/".length());
        // Browsers name the page a POST comes from. Another site cannot sign requests, but it could use up the
        // phone's pairing tries.
        String origin = r.headers.get("origin");
        if ("POST".equals(r.method) && origin != null && !origin.equals("http://" + host)) {
            throw new HttpError(403, "forbidden_host");
        }
        if (p.startsWith("pair/") && r.body.length > 1024) throw new HttpError(413, "too_large");

        // ---- unauthenticated ----
        if ("GET".equals(r.method) && "hello".equals(p)) {
            return json(200, new JSONObject().put("ok", true).put("time", panel.auth.now())
                    .put("boot", panel.auth.boot).put("version", Panel.VERSION));
        }
        if ("POST".equals(r.method) && "pair/start".equals(p)) {
            Auth.Offer o = panel.auth.pairStart(r.peer, body(r).optString("msg"));
            return json(200, new JSONObject().put("ok", true).put("sid", o.sid).put("msg", o.msg));
        }
        if ("POST".equals(r.method) && "pair/finish".equals(p)) {
            JSONObject b = body(r);
            Auth.Pairing pr = panel.auth.pairFinish(r.peer, b.optString("sid"), b.optString("confirm"), b.optString("name"));
            panel.log("phone paired: " + pr.id);
            MainActivity.notifyPaired();
            return json(200, new JSONObject().put("ok", true).put("id", pr.id).put("confirm", pr.confirm)
                    .put("msg", Strings.t(r.lang, "pair.ok")));
        }
        // Up to 1.0.6 the code came here and the key went back in the clear. Never again: only a page
        // left open from before the update still asks.
        if ("pair".equals(p)) throw new HttpError(410, "pair.reload");

        // ---- everything else needs a signature ----
        String[] dev = new String[1];
        int v = panel.auth.verify(r.method, r.path, r.headers.get("x-auth"), r.body, dev);
        if (v != Auth.OK) {
            JSONObject e = msg(r.lang, v == Auth.CLOCK ? "auth.clock" : "auth.required")
                    .put("reason", v == Auth.CLOCK ? "clock" : "pair");
            if (v == Auth.CLOCK) e.put("time", panel.auth.now()).put("boot", panel.auth.boot);
            return json(401, e);
        }
        paired[0] = true;
        JSONObject body = body(r);
        String lang = r.lang;

        if ("GET".equals(r.method)) {
            switch (p) {
                case "status":
                    return json(200, panel.status(lang));
                case "setup":
                    return json(200, Setup.json(PanelService.appContext, panel.adb.state));
                case "apps":
                    return json(200, new JSONObject().put("ok", true).put("apps", panel.apps()));
                case "screenshot":
                    return new HttpServer.Res(200, "image/jpeg", panel.screenshotJpeg());
                case "volume":
                    return json(200, panel.volume());
                case "picture":
                    return json(200, panel.picture.status());
                case "philips/diag":
                    return json(200, panel.philipsDiagnostics());
                case "settings":
                    return json(200, panel.settings.toJson().put("devices", panel.auth.list(dev[0])));
                case "launchers":
                    return json(200, panel.launchers.json());
                case "debloat":
                    return json(200, panel.debloat.json(lang));
                case "update":
                    return json(200, panel.updater.json(lang));
                case "report":
                    // Exactly what the usage report would send now (shown in the panel's settings).
                    return json(200, panel.reporter.body());
                case "addons": {
                    JSONObject a = panel.addons.json();
                    String ek = panel.addons.errorKey();
                    if (ek != null) a.getJSONObject("airplay").put("error", Strings.t(lang, ek));
                    return json(200, a);
                }
                default:
                    if (p.startsWith("appicon/")) {
                        byte[] png = panel.apps.icon(URLDecoder.decode(p.substring(8), "UTF-8"));
                        if (png == null) return json(404, msg(lang, "not_found"));
                        return new HttpServer.Res(200, "image/png", png, "private, max-age=86400");
                    }
            }
        } else if ("POST".equals(r.method)) {
            Panel.Result res = null;
            if (p.startsWith("action/")) res = panel.action(p.substring(7));
            else if (p.startsWith("launch/")) res = panel.launch(URLDecoder.decode(p.substring(7), "UTF-8"));
            else if ("source".equals(p)) res = panel.source(body.optString("id"));
            else if (p.startsWith("remote/")) res = panel.remote(p.substring(7));
            else if ("keyboard".equals(p)) res = panel.keyboard(body.optString("text"));
            else if (p.startsWith("key/")) res = panel.key(p.substring(4));
            else if ("volume".equals(p)) res = panel.setVolume(body);
            else if (p.startsWith("philips/pair/")) res = panel.philipsPair(p.substring(13), body);
            else if (p.startsWith("ambilight/")) res = panel.ambilight(p.substring(10), body);
            else if ("picture/style".equals(p)) res = panel.picture.setStyle(body.optString("name"));
            else if ("picture/refresh".equals(p)) res = panel.picture.refresh();
            else if ("picture/brightness".equals(p)) res = panel.picture.setBrightness(body.optInt("value", -1));
            else if ("launcher".equals(p)) res = panel.launchers.set(body.optString("component"));
            else if ("launcher/restore".equals(p)) res = panel.launchers.restore();
            else if ("debloat/disable".equals(p)) res = panel.debloat.disable(body.optJSONArray("packages") == null ? new org.json.JSONArray() : body.getJSONArray("packages"));
            else if ("debloat/enable".equals(p)) res = panel.debloat.enable(body.optJSONArray("packages") == null ? new org.json.JSONArray() : body.getJSONArray("packages"));
            else if ("addons/airplay".equals(p)) res = panel.addons.installAirPlay();
            else if ("update/check".equals(p)) res = panel.updater.checkNow();
            else if ("update/install".equals(p)) res = panel.updater.install();
            else if ("addons/airplay/start".equals(p)) res = panel.addons.startAirPlay();
            else if ("launcher/install".equals(p)) res = panel.launchers.install(body.optString("pkg"));
            else if ("adb/retry".equals(p)) {
                panel.adb.retry();
                res = new Panel.Result(200, "ok");
            }
            else if ("setup/open".equals(p)) res = MainActivity.openFromPhone(panel);
            else if ("adb/pair".equals(p)) res = PanelService.pairWireless(panel, body.optString("code"), body.optInt("port", 0));
            else if ("settings".equals(p)) {
                panel.settings.update(body);
                if (body.optBoolean("report", false)) panel.reporter.nudge();
                res = new Panel.Result(200, "settings.saved");
            } else if ("devices/revoke".equals(p)) {
                res = panel.auth.revoke(body.optString("id"))
                        ? new Panel.Result(200, "device.revoked") : new Panel.Result(404, "not_found");
            } else if ("surprise".equals(p)) {
                if (!panel.settings.partyMode()) res = new Panel.Result(403, "party.off");
                else res = panel.surprise.start(body.optString("message"), lang)
                        ? new Panel.Result(200, "party.started") : new Panel.Result(409, "party.running");
            } else if ("surprise/stop".equals(p)) {
                panel.surprise.stop();
                res = new Panel.Result(200, "party.stopped");
            }
            if (res != null) {
                return json(res.code, res.json(lang));
            }
        }
        return json(404, msg(lang, "not_found"));
    }

    private static JSONObject body(HttpServer.Req r) throws HttpError {
        if (r.body.length == 0) return new JSONObject();
        if (!shallow(r.body)) throw new HttpError(400, "bad_request");
        try {
            return new JSONObject(new String(r.body, UTF8));
        } catch (JSONException e) {
            throw new HttpError(400, "bad_request");
        }
    }

    /**
     * Android's JSON parser calls itself for every nested [ or {: a few thousand of them overflow the stack,
     * and that ends the whole app. Brackets inside strings count too, which is fine: ours have none that deep.
     */
    static boolean shallow(byte[] json) {
        int depth = 0;
        for (byte b : json) {
            if ((b == '[' || b == '{') && ++depth > 200) return false;
            if (b == ']' || b == '}') depth--;
        }
        return true;
    }

    private byte[] readAsset(String name) throws IOException {
        InputStream in = assets.open(name);
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        return b.toByteArray();
    }

    private static JSONObject msg(String lang, String key) throws JSONException {
        return new JSONObject().put("ok", false).put("msg", Strings.t(lang, key));
    }

    private static HttpServer.Res json(int code, JSONObject o) {
        return new HttpServer.Res(code, "application/json; charset=utf-8", o.toString().getBytes(UTF8));
    }
}
