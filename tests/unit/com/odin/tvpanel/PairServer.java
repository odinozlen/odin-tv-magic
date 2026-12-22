package com.odin.tvpanel;

import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;

/** The TV's real pairing and signature code behind its real HTTP server, for tests/web.test.mjs. */
public final class PairServer {
    public static void main(String[] args) throws Exception {
        final Auth auth = new Auth(new File(args[0]));
        HttpServer h = new HttpServer(new int[]{0}, new HttpServer.Handler() {
            @Override
            public HttpServer.Res handle(HttpServer.Req r) {
                try {
                    JSONObject b = r.body.length == 0 ? new JSONObject() : new JSONObject(new String(r.body, StandardCharsets.UTF_8));
                    if (r.path.equals("/code")) return json(200, new JSONObject().put("code", auth.newPairingCode()));
                    if (r.path.equals("/api/hello")) return json(200, new JSONObject().put("time", auth.now()).put("boot", auth.boot));
                    if (r.path.equals("/api/pair/start")) {
                        Auth.Offer o = auth.pairStart(r.peer, b.optString("msg"));
                        return json(200, new JSONObject().put("sid", o.sid).put("msg", o.msg));
                    }
                    if (r.path.equals("/api/pair/finish")) {
                        Auth.Pairing p = auth.pairFinish(r.peer, b.optString("sid"), b.optString("confirm"), b.optString("name"));
                        return json(200, new JSONObject().put("id", p.id).put("confirm", p.confirm));
                    }
                    int v = auth.verify(r.method, r.path, r.headers.get("x-auth"), r.body, new String[1]);
                    return json(v == Auth.OK ? 200 : 401, new JSONObject().put("verify", v));
                } catch (HttpError e) {
                    return error(e.code, e.key, r.lang);
                } catch (Exception e) {
                    return error(500, String.valueOf(e), r.lang);
                }
            }

            @Override
            public HttpServer.Res error(int code, String key, String lang) {
                return json(code, new JSONObject().put("msg", key));
            }

            @Override
            public void failed(Throwable e) {
                e.printStackTrace();
            }
        });
        System.out.println(h.port());
        h.run();
    }

    static HttpServer.Res json(int code, JSONObject o) {
        return new HttpServer.Res(code, "application/json", o.toString().getBytes(StandardCharsets.UTF_8));
    }
}
