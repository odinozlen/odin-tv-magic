package org.json;

import java.util.ArrayList;
import java.util.List;

/** Stand-in for Android's class (android.jar only has stubs); see JSONObject. */
public class JSONArray {
    final List<Object> list = new ArrayList<>();

    public JSONArray() { }

    public JSONArray(String s) throws JSONException {
        Object o = new Parser(s).read();
        if (!(o instanceof JSONArray)) throw new JSONException("not an array");
        list.addAll(((JSONArray) o).list);
    }

    public int length() { return list.size(); }

    public JSONArray put(Object o) { list.add(o); return this; }

    public Object remove(int i) { return list.remove(i); }

    public JSONObject getJSONObject(int i) throws JSONException {
        JSONObject o = optJSONObject(i);
        if (o == null) throw new JSONException("no object at " + i);
        return o;
    }

    public JSONObject optJSONObject(int i) {
        return i >= 0 && i < list.size() && list.get(i) instanceof JSONObject ? (JSONObject) list.get(i) : null;
    }

    public String getString(int i) throws JSONException {
        if (i < 0 || i >= list.size()) throw new JSONException("no string at " + i);
        return String.valueOf(list.get(i));
    }

    public String optString(int i) { return i >= 0 && i < list.size() ? String.valueOf(list.get(i)) : ""; }

    @Override
    public String toString() {
        StringBuilder b = new StringBuilder("[");
        for (Object o : list) b.append(b.length() > 1 ? "," : "").append(JSONObject.text(o));
        return b.append("]").toString();
    }
}
