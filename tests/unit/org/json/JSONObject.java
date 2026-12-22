package org.json;

import java.util.LinkedHashMap;
import java.util.Map;

/** Stand-in for Android's class (android.jar only has stubs): just what the tested classes use. */
public class JSONObject {
    public static final Object NULL = new Object() {
        @Override
        public String toString() { return "null"; }
    };
    final Map<String, Object> map = new LinkedHashMap<>();

    public JSONObject() { }

    public JSONObject(String s) throws JSONException {
        Object o = new Parser(s).read();
        if (!(o instanceof JSONObject)) throw new JSONException("not an object");
        map.putAll(((JSONObject) o).map);
    }

    public JSONObject put(String k, Object v) { if (v == null) map.remove(k); else map.put(k, v); return this; }

    public JSONObject put(String k, boolean v) { map.put(k, v); return this; }

    public JSONObject put(String k, int v) { map.put(k, v); return this; }

    public JSONObject put(String k, long v) { map.put(k, v); return this; }

    public boolean has(String k) { return map.containsKey(k); }

    public Object remove(String k) { return map.remove(k); }

    public String getString(String k) throws JSONException {
        if (!map.containsKey(k)) throw new JSONException("no value for " + k);
        return String.valueOf(map.get(k));
    }

    public boolean getBoolean(String k) throws JSONException {
        if (!(map.get(k) instanceof Boolean)) throw new JSONException("no boolean " + k);
        return (Boolean) map.get(k);
    }

    public String optString(String k) { return optString(k, ""); }

    public String optString(String k, String d) { return map.containsKey(k) ? String.valueOf(map.get(k)) : d; }

    public boolean optBoolean(String k, boolean d) { return map.get(k) instanceof Boolean ? (Boolean) map.get(k) : d; }

    public boolean optBoolean(String k) { return optBoolean(k, false); }

    public long optLong(String k) { return optLong(k, 0); }

    public long optLong(String k, long d) { return map.get(k) instanceof Number ? ((Number) map.get(k)).longValue() : d; }

    public JSONObject optJSONObject(String k) { return map.get(k) instanceof JSONObject ? (JSONObject) map.get(k) : null; }

    public JSONArray optJSONArray(String k) { return map.get(k) instanceof JSONArray ? (JSONArray) map.get(k) : null; }

    @Override
    public String toString() {
        StringBuilder b = new StringBuilder("{");
        for (Map.Entry<String, Object> e : map.entrySet()) {
            b.append(b.length() > 1 ? "," : "").append(text(e.getKey())).append(":").append(text(e.getValue()));
        }
        return b.append("}").toString();
    }

    static String text(Object o) {
        if (!(o instanceof String)) return String.valueOf(o);
        StringBuilder b = new StringBuilder("\"");
        for (char c : ((String) o).toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 32) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
}
