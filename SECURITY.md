# Security

Odin TV Magic gives a phone control over a TV. This page explains what protects that control and
what you, the user, must take care of.

## Threat model

Designed for a **home network you trust**. It protects against other devices and web pages on that
network: a guest's phone, a compromised smart plug, a malicious website open on a laptop. It does not
try to protect against someone with physical access to the TV (they can open the pairing screen), or
against a network you do not control.

The panel is plain HTTP, because browsers accept no certificate for a TV's local address. So somebody who can
**read** your network's traffic sees what goes over it: the TV's answers (which apps are installed, screenshots you
take) and **what you type with the panel's keyboard**. They learn no key and cannot send commands. Type passwords
with the TV's own remote if you do not trust everyone on your network. Somebody who can **change** the traffic (a hostile router, ARP spoofing)
could alter the page your phone loads and take over the panel. Nothing in the app can stop that.

## What the app does

| Risk | Protection |
|---|---|
| Someone on the network uses the panel | Only phones paired on the TV screen are accepted. The 6-digit code is single-use, expires after 10 min and only exists while the pairing screen is open. Every try needs a live exchange with the TV and counts from its start, at most one a second per address; an address is locked out after 5 tries until the screen is reopened, and after 20 in total within 10 minutes nobody can pair for 10 minutes. (An address: one IPv4 address, or one IPv6 /64. A hostile device can use several, up to the 20.) |
| Someone listens while a phone pairs | Phone and TV use the code in a SPAKE2 exchange (edwards25519) and each derive the phone's 256-bit key from it. Neither the code nor the key is sent, and a recording does not allow guessing the code later. Each side proves to the other that it knew the code. Up to 1.0.6 the key was sent once in the clear at pairing: if you paired on a network you do not trust, remove the phone and pair again. |
| Someone records network traffic | Each request is signed (HMAC-SHA256 over method, path, timestamp, nonce and body hash). Timestamps must be within 2 min, nonces are single-use and start with a random id the app makes at every start, so recorded requests cannot be replayed, not even after a restart. Responses are not encrypted (plain HTTP on the LAN). |
| A malicious web page attacks the panel through your browser | No CORS headers (other origins cannot read responses); only requests whose `Host` is an IP address or `localhost` are served (blocks DNS rebinding); a POST from another site is refused; strict Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, `no-referrer`. |
| Command injection | The panel only runs a fixed set of commands. App launches, inputs and home screens must match what is installed; package/component names are validated and shell-quoted. Text input is restricted to printable ASCII and quoted. |
| Resource exhaustion | Bounded request line (8 KB), headers (40), body (64 KB); 10 s in total to send a request and 30 s to take the answer; 12 connections per address, 48 in all; deeply nested JSON is refused. A hostile device that uses several addresses can still make the panel slow. |
| The TV has a public IPv6 address | Connections from outside the home network are closed unread. Accepted are private and link-local addresses, `100.64.0.0/10` (home VPNs such as Tailscale use it; some mobile providers too) and the TV's own subnet. |
| Stolen phone | Remove it in the panel (*Settings › Paired phones*) or on the TV (*Forget all phones*). |
| Tampered APK | Release APKs list their SHA-256. The signing key is not in the repository. |
| Tampered or hostile update | Updates install only when a paired phone taps *Update*, never by themselves. The APK is downloaded over HTTPS from this repository's GitHub release and installed only if its SHA-256 matches the release's `odin-tv-magic.apk.sha256`, it is this app with a higher version, and it is signed with the same certificate as the installed app (Android would refuse a different key anyway). Install goes through the app's own ADB connection (`cmd package install -r`); nothing is uninstalled. |

Keys stay in the app's private storage (`allowBackup=false`).

## Requests outside your network

| What | When | Where |
|---|---|---|
| Update check | once a day, and on *Check now*; every hour while GitHub cannot be reached; on by default | `api.github.com` |
| Update download | only when you tap *Update* | `github.com` and GitHub's download servers |
| Usage report | at most once a day, only if you turn it on | `odinozlen.com` |
| AirPlay receiver download | only when you tap install; pinned size and SHA-256 | `f-droid.org` |

With the update check off (*Settings › Updates and privacy*) and the report left off, the app makes no request
outside your network by itself. Other apps on the TV, the Play Store pages the panel can open included, are not
part of this.

**Update check:** the TV sends
`GET https://api.github.com/repos/odinozlen/odin-tv-magic/releases/latest` with the User-Agent
`OdinTVMagic/<version>`. It carries no ids, keys, addresses or device details; GitHub sees the request's
public IP address like for any web request.

**Usage report:** the fields are listed in the [README](README.md#usage-report-off-by-default). It carries a random
id that ties one TV's reports together, so it is pseudonymous, not anonymous.

## What you must do

ADB over the network is powerful. Turning it on lets **any device on your network ask** to debug the TV.

- **Never accept an "Allow debugging?" prompt you did not cause.** Only accept it right after installing
  or opening Odin TV Magic (or pressing its *Show the window again*). The prompt shows a key fingerprint; the panel's key name is `odintv@panel`.
- **Do not use this on public, office or shared networks.**
- **Never forward ports 5555, 8080 or 1926** on your router, and keep UPnP port mapping in mind.
- If you stop using the panel: [undo what it changed](README.md#before-you-remove-the-app), uninstall it, then turn off
  network/wireless debugging and use *Revoke USB debugging authorizations* in Developer options.
- TVs connected through **wireless debugging** (mostly Google TV): Android turns it off at every restart, and the app
  turns it back on, also when you switch it off yourself. Android allows that only on a Wi-Fi network where you ticked
  *Always allow*. To keep it off, uninstall the app.

## Philips JointSpace

On Philips TVs the app pairs with the TV's local JointSpace API (port 1926) using the public pairing
secret known from open-source projects (pylips, ha-philipsjs). That API is reachable on your network
regardless of this app; the app only talks to it over `127.0.0.1`. Before the ADB setup is done, app
launches go through JointSpace too, and only with a component taken from the installed-apps list.

## Reporting a vulnerability

Please open a private security advisory on GitHub ("Security" tab › "Report a vulnerability") instead
of a public issue.
