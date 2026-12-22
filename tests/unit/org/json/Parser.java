package org.json;

/** Small strict JSON reader for the stand-ins. */
final class Parser {
    private final String s;
    private int i;

    Parser(String s) { this.s = s; }

    Object read() throws JSONException {
        Object o = value();
        ws();
        if (i != s.length()) throw new JSONException("trailing text");
        return o;
    }

    private void ws() { while (i < s.length() && s.charAt(i) <= ' ') i++; }

    private char peek() throws JSONException {
        ws();
        if (i >= s.length()) throw new JSONException("end of text");
        return s.charAt(i);
    }

    private void expect(char c) throws JSONException {
        if (peek() != c) throw new JSONException("expected " + c + " at " + i);
        i++;
    }

    private Object value() throws JSONException {
        char c = peek();
        if (c == '"') return string();
        if (c == '{') {
            JSONObject o = new JSONObject();
            i++;
            if (peek() == '}') { i++; return o; }
            while (true) {
                peek();
                String k = string();
                expect(':');
                o.map.put(k, value());
                if (peek() == '}') { i++; return o; }
                expect(',');
            }
        }
        if (c == '[') {
            JSONArray a = new JSONArray();
            i++;
            if (peek() == ']') { i++; return a; }
            while (true) {
                a.put(value());
                if (peek() == ']') { i++; return a; }
                expect(',');
            }
        }
        int from = i;
        while (i < s.length() && "{}[],:\" \n\r\t".indexOf(s.charAt(i)) < 0) i++;
        String w = s.substring(from, i);
        if (w.equals("true") || w.equals("false")) return w.equals("true");
        if (w.equals("null")) return JSONObject.NULL;
        try {
            if (w.matches("-?\\d+")) return Long.valueOf(w);
            return Double.valueOf(w);
        } catch (NumberFormatException e) {
            throw new JSONException("bad word " + w);
        }
    }

    private String string() throws JSONException {
        expect('"');
        StringBuilder b = new StringBuilder();
        while (i < s.length()) {
            char c = s.charAt(i++);
            if (c == '"') return b.toString();
            if (c != '\\') { b.append(c); continue; }
            if (i >= s.length()) break;
            c = s.charAt(i++);
            if (c == 'u') {
                if (i + 4 > s.length()) break;
                try {
                    b.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                } catch (NumberFormatException e) {
                    throw new JSONException("bad escape");
                }
                i += 4;
            } else b.append(c == 'n' ? '\n' : c == 't' ? '\t' : c == 'r' ? '\r' : c);
        }
        throw new JSONException("unterminated string");
    }
}
