#!/usr/bin/env python3
"""Rules of this repository that no compiler checks (AGENTS.md, SECURITY.md). Needs only Python. Run by scripts/lint.sh."""
import glob, os, re, subprocess, sys

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
problems = []


def bad(what, items):
    problems.extend(f"{what}: {i}" for i in items)


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


java = {p: read(p) for p in glob.glob("app/src/com/odin/tvpanel/*.java")}
strings = java["app/src/com/odin/tvpanel/Strings.java"]
other_java = "\n".join(s for p, s in java.items() if not p.endswith("Strings.java"))
js, crypto, html = read("app/web/app.js"), read("app/web/crypto.js"), read("app/web/index.html")
security, api = read("SECURITY.md"), read("docs/api.md")
STR = r'"((?:[^"\\]|\\.)*)"'

# ---- every text exists in English and Turkish, with the same placeholders, and is used


def texts(lang):
    m = re.search(r"\n  " + lang + r": \{", js)
    body = js[m.end():js.index("\n  }", m.end())]
    return body, {a or b: t for a, b, t in re.findall(r'(?:"([\w.]+)"|\b([a-z_]\w*)): ?' + STR, body)}


def holes(s):
    return sorted(re.findall(r"%[\d$]*[sd]", s))


(en_src, en), (tr_src, tr) = texts("en"), texts("tr")
bad("web text only in one language", sorted(set(en) ^ set(tr)))
bad("web text with different placeholders", [k for k in en if k in tr and holes(en[k]) != holes(tr[k])])
code = js.replace(en_src, "").replace(tr_src, "")
in_html = set(re.findall(r'data-i18n[\w-]*="([^"]+)"', html))
literals = {k for k in en if f'"{k}"' in code} | in_html
prefixes = tuple(re.findall(r'"([a-z0-9]+(?:\.[a-z0-9_]*)*\.)"', code))
# Some keys arrive from the TV (Launchers.java names the text for each home screen).
from_tv = {k for k in re.findall(r'"([a-z]+\.\w+)"', other_java) if f'put("{k}"' not in strings}
bad("web text never used", [k for k in en if k not in literals | from_tv and not k.startswith(prefixes)])
used = set(re.findall(r'\bt\("([^"]+)"[,)]', code)) | in_html
bad("web text missing", sorted(k for k in used if k not in en))
launcher_keys = set(re.findall(r'"(launcher\.\w+)"', java["app/src/com/odin/tvpanel/Launchers.java"])) - {k for k in re.findall(r'put\("([^"]+)"', strings)}
bad("web text missing (named by Launchers.java)", sorted(launcher_keys - set(en)))

tv = re.findall(r'put\("([^"]+)",\s*' + STR + r",\s*" + STR + r"\)", strings)
bad("TV text not in the form put(key, en, tr)", ["%d of %d" % (len(tv), strings.count("put(\""))] if len(tv) != strings.count('put("') else [])
bad("TV text twice", sorted({k for k, _, _ in tv if [x[0] for x in tv].count(k) > 1}))
bad("TV text with different placeholders", [k for k, a, b in tv if holes(a) != holes(b)])
# Looked up as "key" in the source, not by pairing quotes: a '"' in the code would shift those.
jpre = tuple(x for x in re.findall(r'"([a-z_]+(?:\.[a-z_]+)*\.)"', other_java) if not x.startswith(("com.", "org.")))
bad("TV text never used", [k for k, _, _ in tv if f'"{k}"' not in other_java and not k.startswith(jpre)])
tv_keys = {k for k, _, _ in tv}
named = set(re.findall(r'Strings\.tv\("([^"]+)"[,)]|Strings\.t\(\w+(?:\.\w+)?, "([^"]+)"[,)]|new Panel\.Result\(\d+, "([^"]+)"|new Result\(\d+, "([^"]+)"|HttpError\(\d+, "([^"]+)"', other_java))
bad("TV text missing", sorted({k for t in named for k in t if k} - tv_keys))
bad("TV text missing (thrown)", sorted(k for k in set(re.findall(r'IOException\("([a-z]+\.[a-z_.]+)"\)', other_java)) - tv_keys))

# ---- Java


def no_comments(s):
    return re.sub(r"/\*.*?\*/|//[^\n]*", "", s, flags=re.S)


for p, s in java.items():
    name = os.path.basename(p)
    bad("silent catch without a reason", [f"{name}:{s[:m.start()].count(chr(10)) + 1}" for m in re.finditer(r"catch \([^)]*\) \{\s*\}", s)])
    bad("unused import", [f"{name} {m}" for m in re.findall(r"^import (?:static )?[\w.]+\.(\w+);", s, re.M) if len(re.findall(rf"\b{m}\b", s)) == 1])

# ---- AGENTS.md hard rules: what shipped code must never run
NEVER = r"pm uninstall|pm clear|kill-all|svc wifi|svc data|DealerRCReceiver|\bmonkey\b|\bsu -c|remount"
for p in list(java) + glob.glob("scripts/*.sh"):
    s = no_comments(java[p]) if p in java else re.sub(r"(?m)^\s*#.*$", "", read(p))
    bad("forbidden command", [f"{p}: {m}" for m in re.findall(NEVER, s)])

# ---- speed-up lists
PROTECTED = re.compile(r"com\.google\.android\.(gms|gsf|katniss)|com\.android\.(vending|systemui|settings|tv\.settings|location\.fused)|"
                       r".*inputmethod.*|.*\.launcherx|com\.google\.android\.tungsten\.setupwraith|"
                       r"org\.droidtv\.(settings|channels|eum|fastip|playtv|xtv|hdmiservice)|com\.tpv\.cul\.settings")
keep = {l.split("\t")[0] for f in glob.glob("debloat/*-keep.txt") for l in read(f).splitlines() if l and l[0] != "#"}
bad("keep list is missing", [k for k in ("com.google.android.gms", "org.droidtv.eum", "org.droidtv.fastip") if k not in keep])
for f in sorted(set(glob.glob("debloat/*.txt")) - set(glob.glob("debloat/*-keep.txt"))):
    seen = set()
    for n, line in enumerate(read(f).splitlines(), 1):
        if not line or line[0] == "#":
            continue
        c = line.split("\t")
        where = f"{f}:{n}"
        if len(c) != 4 or not all(x.strip() for x in c):
            bad("list line needs package, group, English, Turkish", [where])
        if not re.fullmatch(r"[A-Za-z]\w*(\.\w+)+", c[0]):
            bad("not a package name", [where])
        if len(c) > 1 and f'"g.{c[1]}"' not in js:
            bad("unknown group", [f"{where} {c[1]}"])
        if c[0] in keep or PROTECTED.fullmatch(c[0]):
            bad("protected package in a list", [f"{where} {c[0]}"])
        if c[0] in seen:
            bad("package twice in one list", [f"{where} {c[0]}"])
        seen.add(c[0])

# ---- what leaves the home network: SECURITY.md lists every host the app talks to
LINKS = {"github.com", "www.w3.org", "play.google.com"}  # links people tap, XML names
src = other_java + js + crypto
hosts = {h for h in re.findall(r"https?://([\w.-]+\.[a-z]{2,})", re.sub(r"(?m)^\s*(\*|//).*$", "", src))}
bad("host not in SECURITY.md", sorted(h for h in hosts - LINKS if h not in security))

# ---- the usage report: code and documentation name the same fields and steps
reporter = java["app/src/com/odin/tvpanel/Reporter.java"]
sent = set(re.findall(r'\.put\("(\w+)"', reporter))
doc = api[api.index("## Usage report"):]
fields = set(re.findall(r"`(\w+)`", doc[doc.index("Fields:"):doc.index("`setup` is one of")]))
bad("report field not documented the same in docs/api.md", sorted(sent ^ fields))
steps = {x.strip().lower() for x in re.search(r"enum Step \{([^}]*)\}", java["app/src/com/odin/tvpanel/Setup.java"]).group(1).split(",")}
bad("setup step not documented the same in docs/api.md", sorted(steps ^ set(re.findall(r"`(\w+)`", doc[doc.index("`setup` is one of") + 7:doc.index("The server drops")]))))

# ---- release notes and both READMEs
version = re.search(r'versionName="([^"]+)"', read("app/AndroidManifest.xml")).group(1)
bad("version without a CHANGELOG entry", [] if f"## {version}\n" in read("CHANGELOG.md") else [version])
heads = [len(re.findall(r"(?m)^## ", read(f))) for f in ("README.md", "README.tr.md")]
bad("READMEs have a different number of sections", [heads] if heads[0] != heads[1] else [])

# ---- nothing personal or secret in files that are or would be committed
files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], capture_output=True, text=True, check=True).stdout.splitlines()
bad("key or secret file", [f for f in files if re.search(r"\.(jks|keystore|p12|pem|key)$|adbkey|(^|/)\.env", f)])
SECRET = (r"/(?-i:Users|home)/(?!runner|Home/)\w+|-----BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_\w{30,}|AKIA[0-9A-Z]{16}|"
          r"\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b|[\w.]+@(?:gmail|icloud|hotmail|outlook)\.com")
for f in files:
    if re.search(r"\.(png|jpg|ico)$", f) or f == "tests/static_checks.py" or not os.path.isfile(f):
        continue
    bad("personal data or secret", [f"{f}: {m}" for m in re.findall(SECRET, read(f), re.I)])

for p in problems:
    print("✖ " + p)
print(f"static checks: {len(problems)} problem(s)")
sys.exit(bool(problems))
