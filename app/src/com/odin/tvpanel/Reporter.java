package com.odin.tvpanel;

import android.content.Context;
import android.os.Build;

import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Usage report, only when the user turns it on (Settings › Send usage report; off by default).
 *
 * At most once a day the TV sends one small JSON to https://odinozlen.com/tv/report: a random id
 * (made when the switch is turned on, deleted when it is turned off), the app version, the TV's maker,
 * brand, model and Android version, the setup step, whether ADB works, which speed-up list was picked,
 * which packages from the panel's own lists are turned off, and on Philips whether the panel can read
 * the brightness. Nothing else: no names, no apps the user installed, no phones, nothing that was watched.
 * The id ties the days of one TV together, so do not call the report anonymous. README.md and
 * odinozlen.com/gizlilik/ list the same fields; keep all of them in step.
 */
final class Reporter {
    /** Test builds (scripts/build.sh with ODIN_UPDATE_TEST_BASE) send to that local server instead. */
    private static final String URL_REPORT = BuildInfo.UPDATE_TEST_BASE.isEmpty()
            ? "https://odinozlen.com/tv/report" : BuildInfo.UPDATE_TEST_BASE + "/tv/report";
    private static final long DAY = 24 * 3600_000L;

    private final Context ctx;
    private final Panel p;

    Reporter(Context ctx, Panel p) {
        this.ctx = ctx;
        this.p = p;
    }

    /** Hourly look; due() decides. */
    void start() {
        ScheduledExecutorService ex = Executors.newSingleThreadScheduledExecutor();
        ex.scheduleWithFixedDelay(new Runnable() {
            @Override
            public void run() {
                sendIfDue();
            }
        }, 120, 3600, TimeUnit.SECONDS);
    }

    /** Right after the user turns it on: the first report goes out now instead of within the hour. */
    void nudge() {
        new Thread(new Runnable() {
            @Override
            public void run() {
                sendIfDue();
            }
        }, "report-now").start();
    }

    /** At most one a day, across restarts. Also not while the TV clock is up to a day behind the last report. */
    static boolean due(long now, long lastSent) {
        return Math.abs(now - lastSent) >= DAY;
    }

    private synchronized void sendIfDue() {
        if (!p.settings.report() || p.settings.reportId().isEmpty()) return;
        long t = System.currentTimeMillis();
        if (!due(t, p.settings.reportSent())) return;
        try {
            send(body().toString(), t);
        } catch (Exception e) {
            p.log("report failed: " + e);
        }
    }

    JSONObject body() throws Exception {
        JSONObject o = new JSONObject()
                .put("id", p.settings.reportId())
                .put("version", Panel.VERSION)
                .put("manufacturer", Build.MANUFACTURER)
                .put("brand", Build.BRAND)
                .put("model", Build.MODEL)
                .put("sdk", Build.VERSION.SDK_INT)
                .put("kind", Setup.key(Setup.kind(ctx)))
                .put("lang", Locale.getDefault().getLanguage())
                .put("setup", Setup.step(ctx, p.adb.state, false).name().toLowerCase(Locale.ROOT))
                .put("adb", "adb.connected".equals(p.adb.state))
                .put("philips", p.philips);
        String maker = Debloat.maker(p.philips);
        if (maker != null) o.put("maker", maker);
        o.put("off", p.debloat.off());
        if (p.philips && p.js.paired()) {
            boolean ok;
            try {
                p.picture.brightness();
                ok = true;
            } catch (Exception e) {
                ok = false;
            }
            o.put("brightness", ok);
        }
        return o;
    }

    private void send(String json, long t) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(URL_REPORT).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(15000);
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setInstanceFollowRedirects(false);
        c.setRequestProperty("User-Agent", "OdinTVMagic/" + Panel.VERSION);
        c.setRequestProperty("Content-Type", "application/json");
        byte[] b = json.getBytes("UTF-8");
        c.setFixedLengthStreamingMode(b.length);
        try {
            c.connect();  // no network: nothing was sent, the next hourly look tries again
            // From here on it counts as sent, whatever the answer: never a second one the same day.
            p.settings.setReportSent(t);
            OutputStream out = c.getOutputStream();
            out.write(b);
            out.close();
            int code = c.getResponseCode();
            if (code != 204 && code != 200) throw new IOException("http " + code);
        } finally {
            c.disconnect();
        }
    }
}
