package com.odin.tvpanel;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.util.Collections;

/** The TV's address on the home network, as a phone on the same Wi-Fi reaches it. */
final class Net {
    private Net() {
    }

    static String ip(Context ctx) {
        // 1) Wi-Fi or Ethernet network (never a VPN, Wi-Fi Direct or a container bridge).
        try {
            ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                String best = null;
                for (Network n : cm.getAllNetworks()) {
                    NetworkCapabilities c = cm.getNetworkCapabilities(n);
                    LinkProperties lp = cm.getLinkProperties(n);
                    if (c == null || lp == null || c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) continue;
                    boolean eth = c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET);
                    boolean wifi = c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
                    if (!eth && !wifi) continue;
                    for (LinkAddress la : lp.getLinkAddresses()) {
                        InetAddress a = la.getAddress();
                        if (a instanceof Inet4Address && !a.isLoopbackAddress()) {
                            if (eth) return a.getHostAddress();      // wired wins: that is the active one
                            if (best == null) best = a.getHostAddress();
                        }
                    }
                }
                if (best != null) return best;
            }
        } catch (Exception ignored) {
            // fall through to the interface list
        }
        // 2) Fallback: a private IPv4 on a wlan*/eth* interface, then any private IPv4.
        String any = null;
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                String name = ni.getName();
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    if (name.startsWith("wlan") || name.startsWith("eth")) return a.getHostAddress();
                    if (any == null && !name.startsWith("p2p") && !name.startsWith("tun")) any = a.getHostAddress();
                }
            }
        } catch (Exception ignored) {
            // shown as "?" below
        }
        return any == null ? "?" : any;
    }

    /**
     * Whether a connection comes from the home network: a private address, or one in the same subnet as
     * the TV (homes with public IPv6). Everything else is the internet and gets no answer.
     */
    static boolean isLocal(InetAddress a) {
        if (a.isLoopbackAddress() || a.isLinkLocalAddress() || a.isSiteLocalAddress()) return true;
        byte[] b = a.getAddress();
        if (b.length == 16 && (b[0] & 0xfe) == 0xfc) return true;                       // fc00::/7
        if (b.length == 4 && (b[0] & 0xff) == 100 && (b[1] & 0xc0) == 64) return true;  // 100.64.0.0/10 (home VPNs)
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isPointToPoint()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    if (samePrefix(b, ia.getAddress().getAddress(), ia.getNetworkPrefixLength())) return true;
                }
            }
        } catch (Exception ignored) {
            // cannot tell: treat as foreign
        }
        return false;
    }

    static boolean samePrefix(byte[] a, byte[] b, int bits) {
        if (a.length != b.length || bits <= 0 || bits > a.length * 8) return false;
        for (int i = 0; i < bits; i++) {
            int mask = 0x80 >> (i % 8);
            if ((a[i / 8] & mask) != (b[i / 8] & mask)) return false;
        }
        return true;
    }

    /**
     * Who counts as one device for limits: an IPv4 address or an IPv6 /64, because a device can pick any
     * address in there. For the same reason all of fe80:: is one, and so is everything on the TV itself.
     */
    static String peerKey(InetAddress a) {
        if (a.isLoopbackAddress()) return "tv";
        byte[] b = a.getAddress();
        return Auth.hex(b.length == 16 ? java.util.Arrays.copyOf(b, 8) : b);
    }
}
