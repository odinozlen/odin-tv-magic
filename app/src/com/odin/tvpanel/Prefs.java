package com.odin.tvpanel;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.Charset;

/** Panel preferences stored on the TV, shared by every paired phone. */
final class Prefs {
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private final File file;
    private JSONObject o = new JSONObject();

    Prefs(File dir) {
        file = new File(dir, "settings.json");
        try {
            o = new JSONObject(new String(AdbClient.readAll(file), UTF8));
        } catch (Exception ignored) {
            // defaults
        }
    }

    synchronized boolean partyMode() {
        return o.optBoolean("partyMode", false);
    }

    /** Daily update check against GitHub (on by default; off = no request at all). */
    synchronized boolean updateCheck() {
        return o.optBoolean("updateCheck", true);
    }

    /**
     * Anonymous daily report (off by default). The random id exists only while it is on, so turning it
     * off and on again gives a new one that cannot be linked to the old reports.
     */
    synchronized boolean report() {
        return o.optBoolean("report", false);
    }

    synchronized String reportId() {
        return o.optString("reportId", "");
    }

    synchronized JSONArray favorites() {
        JSONArray a = o.optJSONArray("favorites");
        return a == null ? null : a;
    }

    synchronized JSONArray hiddenStyles() {
        JSONArray a = o.optJSONArray("hiddenStyles");
        return a == null ? new JSONArray() : a;
    }

    /** What the launcher switch changed, so it can be undone: {original, disabledStock}. */
    synchronized JSONObject launcherState() throws Exception {
        JSONObject l = o.optJSONObject("launcher");
        return l == null ? new JSONObject() : new JSONObject(l.toString());
    }

    synchronized void setLauncherState(JSONObject state) throws Exception {
        o.put("launcher", state);
        save();
    }

    synchronized JSONObject toJson() throws Exception {
        return new JSONObject()
                .put("partyMode", partyMode())
                .put("updateCheck", updateCheck())
                .put("report", report())
                .put("hiddenStyles", hiddenStyles());
    }

    /** Applies only known keys, with validation. */
    synchronized void update(JSONObject in) throws Exception {
        if (in.has("partyMode")) o.put("partyMode", in.getBoolean("partyMode"));
        if (in.has("updateCheck")) o.put("updateCheck", in.getBoolean("updateCheck"));
        if (in.has("report")) {
            boolean on = in.getBoolean("report");
            o.put("report", on);
            if (!on) o.remove("reportId");
            else if (o.optString("reportId", "").isEmpty()) {
                byte[] b = new byte[16];
                new java.security.SecureRandom().nextBytes(b);
                StringBuilder h = new StringBuilder();
                for (byte x : b) h.append(String.format(java.util.Locale.ROOT, "%02x", x & 0xff));
                o.put("reportId", h.toString());
            }
        }
        if (in.has("hiddenStyles")) o.put("hiddenStyles", strings(in.getJSONArray("hiddenStyles"), 30, 40));
        if (in.has("favorites")) o.put("favorites", packages(in.getJSONArray("favorites")));
        save();
    }

    static JSONArray packages(JSONArray in) throws Exception {
        JSONArray out = new JSONArray();
        for (int i = 0; i < in.length() && out.length() < 16; i++) {
            String p = in.getString(i);
            if (Apps.isPackageName(p)) out.put(p);
        }
        return out;
    }

    private static JSONArray strings(JSONArray in, int maxItems, int maxLen) throws Exception {
        JSONArray out = new JSONArray();
        for (int i = 0; i < in.length() && out.length() < maxItems; i++) {
            String s = in.getString(i);
            if (s.length() <= maxLen) out.put(s);
        }
        return out;
    }

    private void save() {
        try {
            AdbClient.writeAll(file, o.toString().getBytes(UTF8));
        } catch (Exception ignored) {
        }
    }
}
