// Checks every tab and sheet of the panel page, for one language and the window's current size.
// Paste into the console of a paired panel (or run it with a browser driver), then:  await audit("tr")
// Reports what overflows or is cut off, text below 4.5:1 contrast (3:1 when large; "dim" = a disabled control, which
// may be fainter), controls under 44x44 px, controls without a name, clickable things that are no buttons, and text
// keys that show instead of a text. An empty object means nothing was found.
globalThis.audit = async (lang) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && !e.closest("[hidden]"); };
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bg = e => { const st = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); const im = s.backgroundImage; if (im && im.includes("gradient")) { const cs = im.match(/rgba?\([^)]*\)/g) || []; if (cs.length) st.push(cs.map(parse).sort((a, b) => lum(b) - lum(a))[0]); } const c = parse(s.backgroundColor); if (c.a > 0) { st.push(c); if (c.a === 1) break; } } let r = { r: 10, g: 11, b: 14, a: 1 }; for (const c of st.reverse()) r = over(c, r); return r; };
  const scan = root => {
    const all = [...root.querySelectorAll("*")].filter(vis), W = document.documentElement.clientWidth, out = {};
    const name = e => (e.getAttribute("aria-label") || e.textContent.trim() || e.id || e.className.baseVal || e.className).slice(0, 28);
    out.overflow = all.filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; }).map(name).slice(0, 4);
    out.cut = all.filter(e => !e.children.length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible" && e.textContent.trim()).map(name).slice(0, 6);
    out.contrast = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => { const s = getComputedStyle(e); let o = 1; for (let n = e; n; n = n.parentElement) o *= +getComputedStyle(n).opacity; const b = bg(e), f = parse(s.color); f.a *= o; const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700); return { t: name(e), c: +ratio(over(f, b), b).toFixed(2), need: big ? 3 : 4.5, dim: o < 1 }; }).filter(x => x.c < x.need).slice(0, 12);
    const ctl = all.filter(e => e.matches("button,a,input,textarea,select,summary"));
    out.small = ctl.filter(e => { const r = e.getBoundingClientRect(); let w = r.width, h = r.height; const p = getComputedStyle(e, "::before"); if (p.content !== "none" && p.position === "absolute") { const i = -(parseFloat(p.top) || 0); w += 2 * i; h += 2 * i; } return (w < 44 || h < 44) && !e.matches("a.link"); }).map(e => name(e) + " " + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height)).slice(0, 10);
    out.unnamed = ctl.filter(e => !(e.getAttribute("aria-label") || e.textContent.trim() || e.title)).map(e => e.id || e.className).slice(0, 6);
    out.click = all.filter(e => e.matches("div,span,li") && getComputedStyle(e).cursor === "pointer" && !e.closest("button,a,label,summary")).map(name).slice(0, 5);
    out.raw = all.filter(e => !e.children.length && /^[a-z]+(\.[a-z0-9_]+)+$/.test(e.textContent.trim())).map(e => e.textContent).slice(0, 5);
    for (const k in out) if (!out[k].length) delete out[k];
    return out;
  };
  const res = {}; if (lang) setLang(lang);
  for (const t of ["home", "remote", "picture", "settings"]) { showTab(t); await sleep(900); if (currentTab() !== t) { res[t] = "hidden"; continue; } const r = scan(document.querySelector(`[data-page="${t}"]`)); if (Object.keys(r).length) res[t] = r; }
  const top = scan(document.querySelector("header")), bar = scan(document.querySelector("nav")); if (Object.keys(top).length) res.header = top; if (Object.keys(bar).length) res.nav = bar;
  for (const s of document.querySelectorAll(".sheet")) { showSheet(s.id); await sleep(350); const r = scan(s); if (Object.keys(r).length) res[s.id] = r; closeSheet(); }
  await sleep(300); res.hscroll = document.documentElement.scrollWidth > innerWidth; res.w = innerWidth; return res;
};
