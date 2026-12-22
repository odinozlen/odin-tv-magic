package com.odin.tvpanel;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * "Speed up the TV": suggests pre-installed apps that can be turned off.
 *
 * The list is picked by the TV's maker (see maker()): Philips, Arçelik (Grundig, Beko), TCL, Sony,
 * Hisense and Xiaomi have their own, every TV also gets the common Android TV list.
 *
 * Only packages from the bundled, reviewed lists (assets/debloat/*.txt) can ever be touched, and only
 * with `pm disable-user` (never uninstall); every one can be turned back on from the same screen.
 * Never offered: anything on the keep list, the current home screen or keyboard, a screen reader (or
 * other accessibility service) in use, and on Google TV
 * the Google TV app and launcher packages.
 */
final class Debloat {
    private static final Set<String> GOOGLE_TV_PROTECTED = new HashSet<>();
    static {
        String[] p = {"com.google.android.videos", "com.google.android.apps.tv.launcherx",
                "com.google.android.tungsten.setupwraith", "com.google.android.tvrecommendations",
                "com.google.android.katniss", "com.google.android.leanbacklauncher.recommendations"};
        for (String s : p) GOOGLE_TV_PROTECTED.add(s);
    }
    private static final int MAX_PER_REQUEST = 10;

    static final class Item {
        String pkg, group, en, tr;
        boolean enabled;
    }

    private final Context ctx;
    private final Panel p;

    Debloat(Context ctx, Panel p) {
        this.ctx = ctx;
        this.p = p;
    }

    /**
     * Which maker's list fits this TV, or null for the common list alone. Grundig, Beko and Altus
     * report the maker that builds them (ARCELIK) as Build.MANUFACTURER, so the brand is checked too.
     */
    static String maker(boolean philips) {
        return maker(philips, android.os.Build.VERSION.SDK_INT, android.os.Build.MANUFACTURER + " " + android.os.Build.BRAND);
    }

    static String maker(boolean philips, int sdk, String makerAndBrand) {
        // The Philips list was tested on Android TV 11. Newer Philips sets (Google TV) are built differently.
        if (philips) return sdk <= 30 ? "philips" : null;
        String m = makerAndBrand.toLowerCase(java.util.Locale.ROOT);
        if (m.contains("arcelik") || m.contains("grundig") || m.contains("beko") || m.contains("altus")) return "arcelik";
        if (m.contains("tcl")) return "tcl";
        if (m.contains("sony")) return "sony";
        if (m.contains("hisense")) return "hisense";
        if (m.contains("xiaomi") || m.contains("redmi")) return "xiaomi";
        return null;
    }

    /** Suggestions for this TV: its maker's list (picked by maker()), plus the common list. */
    private Map<String, Item> list() throws Exception {
        // From the TV's shell, not PackageManager: since Android 11 that hides packages without a tile from
        // other apps, and those are most of the ones worth turning off.
        Set<String> installed = packages(p.adb.shell("pm list packages")), off = packages(p.adb.shell("pm list packages -d"));
        Map<String, Item> m = new LinkedHashMap<>();
        String maker = maker(p.philips);
        if ("philips".equals(maker)) read("debloat/philips-android11.txt", m);
        else if (maker != null) read("debloat/" + maker + ".txt", m);
        read("debloat/android-tv-common.txt", m);
        Set<String> keep = keep();
        boolean googleTv = installed.contains("com.google.android.apps.tv.launcherx");
        android.content.ContentResolver cr = ctx.getContentResolver();
        // An accessibility service in use (a screen reader, for example): without it the person may be lost.
        Set<String> a11y = accessibility(Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES));
        String home = p.homePackage(), ime = Panel.pkgOf(Settings.Secure.getString(cr, Settings.Secure.DEFAULT_INPUT_METHOD));
        java.util.Iterator<Map.Entry<String, Item>> it = m.entrySet().iterator();
        while (it.hasNext()) {
            Item i = it.next().getValue();
            i.enabled = !off.contains(i.pkg);
            boolean drop = keep.contains(i.pkg) || i.pkg.equals(home) || i.pkg.equals(ime)
                    || (a11y.contains(i.pkg) && i.enabled)
                    || (googleTv && GOOGLE_TV_PROTECTED.contains(i.pkg))
                    // launcher switching lives in "TV look"; its helpers only once another launcher is home
                    || Launchers.isStock(i.pkg)
                    || ("launcher".equals(i.group) && Launchers.isStock(home));
            if (drop || !installed.contains(i.pkg)) it.remove();
        }
        return m;
    }

    /** Packages in Android's "pkg/service:pkg/service" list; null and "null" mean none. */
    static Set<String> accessibility(String setting) {
        Set<String> s = new HashSet<>();
        if (setting == null) return s;
        for (String c : setting.split(":")) {
            if (c.indexOf('/') > 0) s.add(c.substring(0, c.indexOf('/')));
        }
        return s;
    }

    /** Lines of a bundled list, without comments. A list that cannot be read stops everything: no guessing. */
    private List<String> lines(String asset) throws IOException {
        List<String> out = new ArrayList<>();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(ctx.getAssets().open(asset), "UTF-8"))) {
            String line;
            while ((line = r.readLine()) != null) {
                if (!line.isEmpty() && !line.startsWith("#")) out.add(line);
            }
        }
        return out;
    }

    private void read(String asset, Map<String, Item> into) throws IOException {
        for (String line : lines(asset)) {
            String[] f = line.split("\t");
            if (f.length < 3 || !Apps.isPackageName(f[0]) || into.containsKey(f[0])) continue;
            Item i = new Item();
            i.pkg = f[0];
            i.group = f[1];
            i.en = f[2];
            i.tr = f.length > 3 ? f[3] : f[2];
            into.put(i.pkg, i);
        }
    }

    private Set<String> keep() throws IOException {
        Set<String> s = new HashSet<>();
        for (String line : lines("debloat/philips-keep.txt")) s.add(line.split("\t")[0]);
        String[] always = {"com.google.android.gms", "com.google.android.gsf", "com.android.vending",
                "com.android.systemui", "com.android.tv.settings", "com.android.settings", ctx.getPackageName()};
        for (String a : always) s.add(a);
        return s;
    }

    /** The names in `pm list packages` output. */
    static Set<String> packages(String out) {
        Set<String> s = new HashSet<>();
        for (String line : out.split("\n")) {
            if (line.startsWith("package:")) s.add(line.substring(8).trim());
        }
        return s;
    }

    private String label(String pkg) {
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, PackageManager.MATCH_DISABLED_COMPONENTS);
            String l = String.valueOf(pm.getApplicationLabel(ai));
            return l.equals(pkg) ? pkg.substring(pkg.lastIndexOf('.') + 1) : l;
        } catch (PackageManager.NameNotFoundException e) {
            return pkg;
        }
    }

    /** Packages from the panel's lists that are turned off now (for the opt-in report); none known without ADB. */
    JSONArray off() throws Exception {
        JSONArray out = new JSONArray();
        if (!p.adbReady()) return out;
        for (Item i : list().values()) {
            if (!i.enabled) out.put(i.pkg);
        }
        return out;
    }

    JSONObject json(String lang) throws Exception {
        JSONArray items = new JSONArray();
        for (Item i : list().values()) {
            items.put(new JSONObject().put("pkg", i.pkg).put("label", label(i.pkg)).put("group", i.group)
                    .put("reason", Strings.isTurkish(lang) ? i.tr : i.en).put("enabled", i.enabled));
        }
        String maker = maker(p.philips);
        return new JSONObject().put("items", items).put("max", MAX_PER_REQUEST)
                .put("maker", maker == null ? JSONObject.NULL : maker);
    }

    /** Turns off up to 10 suggested apps; each one is checked against the list again. */
    Panel.Result disable(JSONArray pkgs) throws Exception {
        if (pkgs.length() == 0 || pkgs.length() > MAX_PER_REQUEST) return new Panel.Result(400, "debloat.limit");
        Map<String, Item> allowed = list();
        // Only packages from the reviewed suggestion list, never anything else.
        for (int i = 0; i < pkgs.length(); i++) {
            if (!allowed.containsKey(pkgs.optString(i))) return new Panel.Result(403, "debloat.not_allowed");
        }
        int done = 0;
        for (int i = 0; i < pkgs.length(); i++) {
            String pkg = pkgs.optString(i);
            if (!allowed.get(pkg).enabled) continue;
            String out = p.adb.shell("pm disable-user --user 0 " + pkg);
            if (out.contains("disabled")) {
                done++;
                p.log("debloat: disabled " + pkg);
            }
        }
        return done == 1 ? new Panel.Result(200, "debloat.disabled.1") : new Panel.Result(200, "debloat.disabled", done);
    }

    Panel.Result enable(JSONArray pkgs) throws Exception {
        Map<String, Item> allowed = list();
        int done = 0;
        for (int i = 0; i < pkgs.length(); i++) {
            if (!allowed.containsKey(pkgs.optString(i))) return new Panel.Result(403, "debloat.not_allowed");
        }
        for (int i = 0; i < pkgs.length() && i < 100; i++) {
            String pkg = pkgs.optString(i);
            if (allowed.get(pkg).enabled) continue;
            p.adb.shell("pm enable " + pkg);
            done++;
            p.log("debloat: enabled " + pkg);
        }
        return done == 1 ? new Panel.Result(200, "debloat.enabled.1") : new Panel.Result(200, "debloat.enabled", done);
    }
}
