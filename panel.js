"use strict";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const HELPERS = String.raw`
const sel = (el) => {
  if (!(el instanceof Element)) return "";
  const parts = [];
  while (el && el.nodeType === 1 && el !== document.documentElement) {
    const id = el.getAttribute("id");
    if (id && /^[A-Za-z][\w-]*$/.test(id) && document.querySelectorAll("#" + id).length === 1) { parts.unshift("#" + id); break; }
    let p = el.tagName.toLowerCase();
    const par = el.parentElement;
    if (par) {
      const sib = [...par.children].filter(c => c.tagName === el.tagName);
      if (sib.length > 1) p += ":nth-of-type(" + (sib.indexOf(el) + 1) + ")";
    }
    parts.unshift(p);
    el = par;
  }
  return parts.join(" > ");
};
const vis = (el) => {
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== "hidden" && cs.display !== "none" && parseFloat(cs.opacity) > 0;
};
const desc = (el) => {
  let s = "<" + el.tagName.toLowerCase();
  if (el.getAttribute("id")) s += " #" + el.getAttribute("id");
  if (el.classList && el.classList.length) s += " ." + [...el.classList].slice(0, 3).join(".");
  s += ">";
  const t = (el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("alt") || el.getAttribute("src") || "").toString().trim().replace(/\s+/g, " ");
  if (t) s += " " + t.slice(0, 70);
  return s;
};
const it = (el, extra) => ({ sel: sel(el), text: desc(el) + (extra ? "  —  " + extra : "") });
const C = (status, label, value, items, d) => ({ status, label, value: value == null ? "" : String(value), items: (items || []).slice(0, 150), count: (items || []).length, desc: d || "" });
const grade = (v, good, poor) => v <= good ? "ok" : v <= poor ? "warn" : "bad";
const kb = (b) => b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : (b / 1024).toFixed(1) + " KB";
const ms = (v) => Math.round(v) + " ms";
const accName = (el) => {
  const lb = el.getAttribute("aria-labelledby");
  if (lb) { const t = lb.split(/\s+/).map(id => document.getElementById(id)?.textContent || "").join(" ").trim(); if (t) return t; }
  const a = el.getAttribute("aria-label"); if (a && a.trim()) return a.trim();
  if (el.labels && el.labels.length) { const t = [...el.labels].map(l => l.textContent).join(" ").trim(); if (t) return t; }
  if (["submit","button","reset"].includes(el.type) && el.value) return el.value;
  const t = /^(SELECT|TEXTAREA)$/.test(el.tagName) ? "" : (el.innerText || "").trim(); if (t) return t;
  const img = el.querySelector && el.querySelector("img[alt]:not([alt='']), svg title, [aria-label]");
  if (img) return img.getAttribute("alt") || img.getAttribute("aria-label") || img.textContent;
  return (el.getAttribute("title") || "").trim();
};
const actionOf = (f) => { const a = f.getAttribute("action"); try { return a ? new URL(a, document.baseURI).href : location.href; } catch { return a; } };
const methodOf = (f) => (f.getAttribute("method") || "get").toLowerCase();
const mask = (s) => /["']/.test(s) ? s.replace(/(["'])([^"']{8,})\1/g, (m, q, v) => q + v.slice(0, 4) + "…" + q).slice(0, 120) : s.slice(0, 10) + "…";
const rgba = (() => {
  const cache = new Map();
  return (c) => {
    c = String(c);
    if (cache.has(c)) return cache.get(c);
    let v = null;
    if (/^rgba?\(/.test(c)) { const n = c.match(/[\d.]+/g).map(Number); v = [n[0], n[1], n[2], n.length > 3 ? n[3] : 1]; }
    else if (c === "transparent") v = [0, 0, 0, 0];
    else {
      const p = document.createElement("i");
      p.style.display = "none"; p.style.color = "color(from " + c + " srgb r g b / alpha)";
      document.documentElement.appendChild(p);
      const m = p.style.color && /^color\(srgb (\S+) (\S+) ([^\s)]+)(?: \/ ([^\s)]+))?\)$/.exec(getComputedStyle(p).color);
      p.remove();
      if (m) v = [m[1], m[2], m[3]].map(x => Math.min(1, Math.max(0, parseFloat(x) || 0)) * 255).concat(m[4] === undefined ? 1 : parseFloat(m[4]) || 0);
    }
    cache.set(c, v);
    return v;
  };
})();
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
`;

function evalRaw(code) {
  return new Promise((res, rej) =>
    chrome.devtools.inspectedWindow.eval(code, (r, e) => {
      if (e) rej(new Error(e.isException ? e.value : (e.description || e.code || "eval error")));
      else res(r);
    }));
}
function runInPage(fn, arg) {
  return evalRaw("(function(){" + HELPERS + "\nreturn (" + fn.toString() + ")(" + JSON.stringify(arg ?? null) + ");})()");
}
async function runAsync(fn, arg, timeout = 10000) {
  const id = "r" + Math.random().toString(36).slice(2);
  await evalRaw("(function(){" + HELPERS + "\nwindow.__adtR=window.__adtR||{};window.__adtR['" + id + "']={done:false};" +
    "Promise.resolve().then(()=>(" + fn.toString() + ")(" + JSON.stringify(arg ?? null) + "))" +
    ".then(v=>{window.__adtR['" + id + "']={done:true,v}}).catch(e=>{window.__adtR['" + id + "']={done:true,err:String(e&&e.message||e)}});return 1;})()");
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    await new Promise(r => setTimeout(r, 120));
    const r = await evalRaw("(function(){const r=window.__adtR&&window.__adtR['" + id + "'];if(r&&r.done){delete window.__adtR['" + id + "'];return r;}return null;})()");
    if (r) { if (r.err) throw new Error(r.err); return r.v; }
  }
  throw new Error("Przekroczono czas oczekiwania");
}

function toast(msg, t = 2200) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.add("hidden"), t);
}

function highlight(selector) {
  runInPage((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      const o = document.createElement("div");
      o.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;border:2px solid #ff3d7f;background:rgba(255,61,127,.18);border-radius:3px;transition:opacity .4s;" +
        "left:" + (r.left - 2) + "px;top:" + (r.top - 2) + "px;width:" + (r.width + 4) + "px;height:" + (r.height + 4) + "px";
      document.documentElement.appendChild(o);
      setTimeout(() => o.style.opacity = "0", 1600);
      setTimeout(() => o.remove(), 2100);
    }, 350);
    return true;
  }, selector).then(ok => {
    if (!ok) return toast("Element już nie istnieje");
    chrome.devtools.inspectedWindow.eval("inspect(document.querySelector(" + JSON.stringify(selector) + "))");
  }).catch(e => toast(e.message));
}

const ICON = { ok: "✔", warn: "▲", bad: "✖", info: "i" };
const cleanGroups = groups => groups.map(([title, checks]) => [String(title), checks.map(c => ({
  status: Object.hasOwn(ICON, c.status) ? c.status : "info", label: String(c.label), value: String(c.value ?? ""), count: Number(c.count) || 0, desc: String(c.desc ?? ""),
  items: (c.items || []).map(i => i.sel ? { sel: String(i.sel), text: String(i.text) } : { text: String(i.text) }),
}))]);
function renderChecks(container, groups) {
  container.innerHTML = "";
  for (const [title, checks] of groups) {
    if (!checks.length) continue;
    const h = document.createElement("div"); h.className = "group-title"; h.textContent = title;
    container.appendChild(h);
    const order = { bad: 0, warn: 1, ok: 2, info: 3 };
    for (const c of [...checks].sort((a, b) => order[a.status] - order[b.status])) {
      const d = document.createElement("details"); d.className = c.status;
      const s = document.createElement("summary");
      s.innerHTML = '<span class="ic"></span><span class="lbl"></span><span class="val"></span>';
      s.querySelector(".ic").textContent = ICON[c.status];
      s.querySelector(".lbl").textContent = c.label;
      s.querySelector(".val").textContent = c.value;
      if (c.count) { const n = document.createElement("span"); n.className = "cnt"; n.textContent = c.count; s.appendChild(n); }
      d.appendChild(s);
      if (c.desc) { const p = document.createElement("div"); p.className = "desc"; p.textContent = c.desc; d.appendChild(p); }
      if (c.items && c.items.length) {
        const ul = document.createElement("ul");
        for (const i of c.items) {
          const li = document.createElement("li");
          li.textContent = i.text;
          if (i.sel) { li.className = "link"; li.title = "Kliknij: pokaż na stronie i otwórz w Elements\n" + i.sel; li.onclick = () => highlight(i.sel); }
          ul.appendChild(li);
        }
        if (c.count > c.items.length) { const li = document.createElement("li"); li.textContent = "… i " + (c.count - c.items.length) + " więcej"; ul.appendChild(li); }
        d.appendChild(ul);
      } else if (!c.desc) d.classList.add("empty");
      container.appendChild(d);
    }
  }
}
function scoreOf(groups) {
  const all = groups.flatMap(g => g[1]).filter(c => c.status !== "info");
  if (!all.length) return null;
  const p = all.reduce((a, c) => a + (c.status === "ok" ? 1 : c.status === "warn" ? 0.5 : 0), 0);
  return Math.round(p / all.length * 100);
}
const scores = {};
const NAMES = { perf: "Wydajność", resp: "Responsywność", a11y: "Fokus i dostępność", sec: "Bezpieczeństwo", seo: "SEO" };
function color(v) { return v >= 90 ? "var(--ok)" : v >= 60 ? "var(--warn)" : "var(--bad)"; }
function renderScores() {
  const box = $("#scores"); box.innerHTML = "";
  for (const k of Object.keys(NAMES)) {
    const v = scores[k];
    const d = document.createElement("div"); d.className = "score";
    d.innerHTML = "<img class=\"em\" src=\"icons/emotes/" + { perf: "bolt", resp: "phone", a11y: "eye", sec: "shield", seo: "search" }[k] + ".png\" alt=\"\"><b></b><span></span>";
    d.querySelector("b").textContent = v == null ? "–" : v;
    if (v != null) d.querySelector("b").style.color = color(v);
    d.querySelector("span").textContent = NAMES[k];
    d.onclick = () => switchTab(k);
    box.appendChild(d);
    const btn = $('nav button[data-tab="' + k + '"]');
    btn.querySelector(".dot")?.remove();
    if (v != null) { const dot = document.createElement("span"); dot.className = "dot"; dot.style.background = color(v); btn.appendChild(dot); }
  }
}

function pageOverview() {
  const nav = performance.getEntriesByType("navigation")[0] || {};
  const res = performance.getEntriesByType("resource");
  const bytes = res.reduce((a, r) => a + (r.transferSize || 0), 0) + (nav.transferSize || 0);
  let depth = 0, nodes = 0;
  const walk = (e, d) => { nodes++; if (d > depth) depth = d; for (const c of e.children) walk(c, d + 1); };
  walk(document.documentElement, 1);
  const w = window, fw = [];
  if (w.__NEXT_DATA__ || document.getElementById("__next")) fw.push("Next.js");
  if (w.__NUXT__ || document.getElementById("__nuxt")) fw.push("Nuxt");
  if (document.querySelector("[data-reactroot]") || w.React || (w.__REACT_DEVTOOLS_GLOBAL_HOOK__ && w.__REACT_DEVTOOLS_GLOBAL_HOOK__.renderers && w.__REACT_DEVTOOLS_GLOBAL_HOOK__.renderers.size)) fw.push("React");
  if (w.Vue || w.__VUE__ || document.querySelector("[data-v-app]")) fw.push("Vue");
  const ng = document.querySelector("[ng-version]"); if (ng || w.ng) fw.push("Angular " + (ng ? ng.getAttribute("ng-version") : ""));
  if (document.querySelector('[class*="svelte-"]')) fw.push("Svelte");
  if (document.querySelector("astro-island, [data-astro-cid]") || document.querySelector('[class*="astro-"]')) fw.push("Astro");
  if (w.jQuery && w.jQuery.fn) fw.push("jQuery " + w.jQuery.fn.jquery);
  if (document.querySelector('link[href*="wp-content"], script[src*="wp-includes"]')) fw.push("WordPress");
  if (w.Shopify) fw.push("Shopify");
  if (document.querySelector('script[src*="googletagmanager"], script[src*="gtag"]') || w.dataLayer) fw.push("Google Tag Manager/Analytics");
  if ([...document.styleSheets].some(s => { try { return [...s.cssRules].slice(0, 400).some(r => r.cssText && r.cssText.includes("--tw-")); } catch { return false; } })) fw.push("Tailwind CSS");
  const gen = document.querySelector('meta[name="generator"]');
  const t = (v) => v ? Math.round(v) + " ms" : "–";
  const conn = navigator.connection;
  return [
    ["URL", location.href],
    ["Tytuł", document.title || "(brak)"],
    ["Protokół / HTTP", location.protocol.replace(":", "") + " / " + (nav.nextHopProtocol || "?")],
    ["Doctype / tryb", (document.doctype ? "<!DOCTYPE " + document.doctype.name + ">" : "brak") + " / " + document.compatMode],
    ["Język / kodowanie", (document.documentElement.lang || "brak lang") + " / " + document.characterSet],
    ["Technologie", fw.join(", ") || "nie wykryto"],
    ["Generator", gen ? gen.content : "–"],
    ["Viewport", innerWidth + " × " + innerHeight + " px, DPR " + devicePixelRatio],
    ["Ekran", screen.width + " × " + screen.height + " px, " + screen.colorDepth + "-bit"],
    ["TTFB", t(nav.responseStart)],
    ["DOMContentLoaded", t(nav.domContentLoadedEventEnd)],
    ["Load", t(nav.loadEventEnd)],
    ["Węzły DOM / głębokość", nodes + " / " + depth],
    ["Żądania / transfer", (res.length + 1) + " / " + (bytes / 1048576).toFixed(2) + " MB"],
    ["Skrypty / arkusze / obrazy / iframe", document.scripts.length + " / " + document.styleSheets.length + " / " + document.images.length + " / " + document.querySelectorAll("iframe").length],
    ["Service Worker", navigator.serviceWorker && navigator.serviceWorker.controller ? "aktywny" : "brak"],
    ["Cookies (dostępne z JS)", document.cookie ? document.cookie.split(";").length : 0],
    ["localStorage / sessionStorage", (() => { try { return localStorage.length + " / " + sessionStorage.length; } catch { return "zablokowane"; } })()],
    ["Połączenie", conn ? (conn.effectiveType + ", " + conn.downlink + " Mb/s, RTT " + conn.rtt + " ms") : "–"],
    ["Preferencje", "motyw: " + (matchMedia("(prefers-color-scheme: dark)").matches ? "ciemny" : "jasny") + ", redukcja ruchu: " + (matchMedia("(prefers-reduced-motion: reduce)").matches ? "tak" : "nie")],
    ["User-Agent", navigator.userAgent],
  ];
}

function installObservers() {
  if (window.__adtObs) return true;
  const o = { lcp: 0, lcpEl: null, cls: 0, clsEls: [], inp: 0, inpName: "", fcp: 0, long: [] };
  const obs = (type, cb, extra) => { try { new PerformanceObserver(l => l.getEntries().forEach(cb)).observe(Object.assign({ type, buffered: true }, extra || {})); } catch (e) { } };
  obs("largest-contentful-paint", e => { o.lcp = e.startTime; o.lcpEl = e.element || o.lcpEl; });
  let sess = 0, sessStart = 0, sessLast = 0;
  obs("layout-shift", e => {
    if (e.hadRecentInput) return;
    if (e.startTime - sessLast > 1000 || e.startTime - sessStart > 5000) { sess = 0; sessStart = e.startTime; }
    sess += e.value; sessLast = e.startTime; o.cls = Math.max(o.cls, sess);
    (e.sources || []).forEach(s => s.node && s.node.nodeType === 1 && o.clsEls.push(s.node));
  });
  obs("event", e => { if (e.interactionId && e.duration > o.inp) { o.inp = e.duration; o.inpName = e.name; } }, { durationThreshold: 16 });
  obs("paint", e => { if (e.name === "first-contentful-paint") o.fcp = e.startTime; });
  obs("longtask", e => o.long.push([e.startTime, e.duration]));
  window.__adtObs = o;
  return true;
}

function pagePerf() {
  const o = window.__adtObs || {};
  const nav = performance.getEntriesByType("navigation")[0] || {};
  const res = performance.getEntriesByType("resource");
  const perf = [], load = [], assets = [];

  perf.push(C(o.lcp ? grade(o.lcp, 2500, 4000) : "info", "LCP – Largest Contentful Paint", o.lcp ? ms(o.lcp) : "brak danych", o.lcpEl && o.lcpEl.isConnected ? [it(o.lcpEl, "element LCP")] : [], "Dobrze ≤ 2,5 s, słabo > 4 s. Czas wyrenderowania największego elementu."));
  perf.push(C(o.fcp ? grade(o.fcp, 1800, 3000) : "info", "FCP – First Contentful Paint", o.fcp ? ms(o.fcp) : "brak danych"));
  perf.push(C(grade(o.cls || 0, 0.1, 0.25), "CLS – przesunięcia układu", (o.cls || 0).toFixed(3), [...new Set(o.clsEls || [])].filter(e => e.isConnected).map(e => it(e, "przesuwał się")), "Dobrze ≤ 0,1. Elementy, które skaczą przy ładowaniu."));
  perf.push(C(o.inp ? grade(o.inp, 200, 500) : "info", "INP – responsywność interakcji", o.inp ? ms(o.inp) + " (" + o.inpName + ")" : "kliknij coś na stronie i przeskanuj ponownie", null, "Najwolniejsza reakcja na klik lub klawisz. Dobrze ≤ 200 ms."));
  perf.push(C(nav.responseStart ? grade(nav.responseStart, 800, 1800) : "info", "TTFB – odpowiedź serwera", nav.responseStart ? ms(nav.responseStart) : "–"));
  const long = o.long || [];
  const tbt = long.reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
  perf.push(C(grade(tbt, 200, 600), "Long tasks / TBT", long.length + " zadań > 50 ms, blokada " + ms(tbt), long.slice(-30).map(([s, d]) => ({ text: "start " + ms(s) + ", trwało " + ms(d) })), "Długie zadania JS blokują wątek główny, co daje zacięcia i lagi przy klikaniu."));
  if (performance.memory) {
    const m = performance.memory;
    perf.push(C(m.usedJSHeapSize / m.jsHeapSizeLimit > 0.5 ? "warn" : "info", "Pamięć JS (heap)", kb(m.usedJSHeapSize) + " z " + kb(m.totalJSHeapSize)));
  }

  const total = res.reduce((a, r) => a + (r.transferSize || 0), 0) + (nav.transferSize || 0);
  load.push(C(grade(total / 1048576, 1.6, 4), "Waga strony (transfer)", kb(total)));
  load.push(C(grade(res.length, 80, 150), "Liczba żądań", res.length + 1));
  let nodes = document.getElementsByTagName("*").length;
  load.push(C(grade(nodes, 1500, 3000), "Rozmiar DOM", nodes + " elementów"));
  const blocking = [...document.querySelectorAll("head script[src]")].filter(s => !s.async && !s.defer && s.type !== "module");
  load.push(C(blocking.length ? "warn" : "ok", "Skrypty blokujące renderowanie", blocking.length, blocking.map(s => it(s)), "Skrypty w <head> bez async, defer lub type=module."));
  const css = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => !l.media || l.media === "all" || l.media === "screen");
  load.push(C(css.length > 5 ? "warn" : "ok", "Arkusze CSS blokujące", css.length, css.map(l => it(l))));
  const byType = {};
  res.forEach(r => { const k = r.initiatorType; byType[k] = byType[k] || [0, 0]; byType[k][0]++; byType[k][1] += r.transferSize || 0; });
  load.push(C("info", "Zasoby wg typu", Object.keys(byType).length + " typów", Object.entries(byType).sort((a, b) => b[1][1] - a[1][1]).map(([k, [n, b]]) => ({ text: k + ": " + n + " szt., " + kb(b) }))));
  const big = [...res].sort((a, b) => (b.transferSize || b.encodedBodySize) - (a.transferSize || a.encodedBodySize)).slice(0, 15);
  load.push(C("info", "Największe zasoby", "top 15", big.map(r => ({ text: kb(r.transferSize || r.encodedBodySize) + "  " + ms(r.duration) + "  " + r.name }))));
  const slow = res.filter(r => r.duration > 1000);
  load.push(C(slow.length ? "warn" : "ok", "Wolne zasoby (> 1 s)", slow.length, slow.map(r => ({ text: ms(r.duration) + "  " + r.name }))));
  const hp = location.hostname.split(".");
  const host = /^[\d.]+$|:/.test(location.hostname) ? location.hostname : hp.slice(hp.length > 2 && hp.at(-1).length === 2 && /^(com|co|net|org|edu|gov|info|biz|ac|or|ne|go|waw)$/.test(hp.at(-2)) ? -3 : -2).join(".");
  const third = [...new Set(res.map(r => { try { return new URL(r.name).hostname; } catch { return ""; } }).filter(h => h && h !== host && !h.endsWith("." + host)))];
  load.push(C(third.length > 10 ? "warn" : "info", "Domeny zewnętrzne", third.length, third.map(h => ({ text: h }))));
  const nocache = res.filter(r => r.transferSize > 0 && r.encodedBodySize > 0 && r.transferSize >= r.encodedBodySize && /\.(js|css|woff2?|png|jpe?g|webp|avif|svg)(\?|$)/.test(r.name));
  load.push(C(nocache.length > 10 ? "warn" : "info", "Statyczne zasoby pobrane z sieci (nie z cache)", nocache.length, nocache.map(r => ({ text: r.name })), "Przy drugim wejściu powinny iść z cache, więc sprawdź nagłówki Cache-Control."));

  const imgs = [...document.images];
  const dpr = devicePixelRatio;
  const oversized = imgs.filter(i => i.complete && i.naturalWidth && i.clientWidth && i.naturalWidth * i.naturalHeight > Math.pow(1.5, 2) * (i.clientWidth * dpr) * (i.clientHeight * dpr) && i.naturalWidth > 300);
  assets.push(C(oversized.length ? "warn" : "ok", "Obrazy za duże do wyświetlanego rozmiaru", oversized.length, oversized.map(i => it(i, i.naturalWidth + "×" + i.naturalHeight + " → " + i.clientWidth + "×" + i.clientHeight))));
  const noLazy = imgs.filter(i => i.getBoundingClientRect().top > innerHeight * 1.2 && i.loading !== "lazy");
  assets.push(C(noLazy.length > 3 ? "warn" : "ok", "Obrazy poniżej ekranu bez loading=lazy", noLazy.length, noLazy.map(i => it(i))));
  const noDim = imgs.filter(i => !i.getAttribute("width") && !i.getAttribute("height") && !i.style.aspectRatio && getComputedStyle(i).aspectRatio === "auto");
  assets.push(C(noDim.length ? "warn" : "ok", "Obrazy bez width/height (powodują CLS)", noDim.length, noDim.map(i => it(i))));
  const oldFmt = res.filter(r => r.initiatorType === "img" && /\.(png|jpe?g|gif|bmp)(\?|$)/i.test(r.name) && r.encodedBodySize > 100 * 1024);
  assets.push(C(oldFmt.length ? "warn" : "ok", "Duże PNG/JPG (> 100 KB) – użyj WebP/AVIF", oldFmt.length, oldFmt.map(r => ({ text: kb(r.encodedBodySize) + "  " + r.name }))));
  const fonts = res.filter(r => /\.(woff2?|ttf|otf|eot)(\?|$)/i.test(r.name));
  assets.push(C(fonts.length > 6 ? "warn" : "info", "Pliki fontów", fonts.length, fonts.map(r => ({ text: kb(r.transferSize || r.encodedBodySize) + "  " + r.name }))));

  return [["Web Vitals i wątek główny", perf], ["Ładowanie", load], ["Obrazy i fonty", assets]];
}

function pageResp() {
  const info = [], layout = [], touch = [];
  const W = document.documentElement.clientWidth || innerWidth;
  const vp = document.querySelector('meta[name="viewport"]');
  const vc = vp ? vp.content : "";
  info.push(C(vp && /width\s*=\s*device-width/.test(vc) ? "ok" : "bad", "Meta viewport", vc || "brak", null, "Powinno być: width=device-width, initial-scale=1"));
  const ms_ = /maximum-scale\s*=\s*([\d.]+)/.exec(vc);
  const noZoom = /user-scalable\s*=\s*(no|0)/.test(vc) || (ms_ && parseFloat(ms_[1]) < 2);
  info.push(C(noZoom ? "bad" : "ok", "Zoom dozwolony", noZoom ? "zablokowany (user-scalable/maximum-scale)" : "tak", null, "Blokowanie zoomu łamie WCAG 1.4.4."));
  const bps = new Set(); let blocked = 0;
  const scan = (rules) => { for (const r of rules) { if (r.media && r.conditionText !== undefined && r.type === 4) { (r.conditionText.match(/\([^()]*\bwidth\b[^()]*\)/g) || []).filter(m => /[\d.]+(px|r?em)\b/.test(m) && !/device-width/.test(m)).forEach(m => bps.add(m.replace(/\s+/g, " "))); } if (r.cssRules) scan(r.cssRules); } };
  for (const s of document.styleSheets) { try { scan(s.cssRules); } catch { blocked++; } }
  const sorted = [...bps].sort((a, b) => { const n = x => parseFloat(x.match(/[\d.]+(?=px|r?em)/)[0]) * (/\dr?em/.test(x) ? 16 : 1); return n(a) - n(b); });
  info.push(C("info", "Breakpointy w CSS", sorted.length + (blocked ? " (" + blocked + " arkuszy zablokowanych przez CORS)" : ""), sorted.map(b => ({ text: "@media " + b + (matchMedia(b).matches ? "   ← aktywny" : "") }))));
  info.push(C("info", "Aktualny viewport", W + " × " + innerHeight + " px, DPR " + devicePixelRatio + ", " + (matchMedia("(orientation: portrait)").matches ? "pionowo" : "poziomo") + ", wskaźnik: " + (matchMedia("(pointer: coarse)").matches ? "dotyk" : "mysz")));

  const noX = [document.documentElement, document.body].some(e => /hidden|clip/.test(getComputedStyle(e).overflowX));
  const hScroll = !noX && document.documentElement.scrollWidth > W + 1;
  const all = [...document.body.getElementsByTagName("*")].slice(0, 5000);
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== "visible") return true; } return false; };
  const over = all.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1) && getComputedStyle(e).position !== "fixed" && !clipped(e); });
  const overTop = over.filter(e => !over.includes(e.parentElement));
  layout.push(C(hScroll ? "bad" : overTop.length ? "warn" : "ok", "Poziomy scroll / wychodzenie poza ekran", hScroll ? "strona przewija się w poziomie (" + document.documentElement.scrollWidth + "px > " + W + "px)" : overTop.length + " elementów", overTop.map(e => { const r = e.getBoundingClientRect(); return it(e, "left " + Math.round(r.left) + ", right " + Math.round(r.right)); })));
  const fixedW = all.filter(e => { const w = parseFloat(getComputedStyle(e).width); return e.style.width && /px/.test(e.style.width) && w > W; });
  layout.push(C(fixedW.length ? "warn" : "ok", "Sztywne szerokości w px większe od ekranu", fixedW.length, fixedW.map(e => it(e, e.style.width))));
  const smallText = all.filter(e => { if (!e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false; return parseFloat(getComputedStyle(e).fontSize) < 12 && vis(e); });
  layout.push(C(smallText.length ? "warn" : "ok", "Tekst mniejszy niż 12 px", smallText.length, smallText.map(e => it(e, getComputedStyle(e).fontSize))));
  const noSrcset = [...document.images].filter(i => !i.srcset && !i.closest("picture") && i.naturalWidth > 800);
  layout.push(C(noSrcset.length ? "warn" : "ok", "Duże obrazy bez srcset/picture", noSrcset.length, noSrcset.map(i => it(i, i.naturalWidth + "px"))));
  const media = [...document.querySelectorAll("iframe, video, embed")].filter(e => e.getBoundingClientRect().width > W);
  layout.push(C(media.length ? "bad" : "ok", "Iframe/wideo szersze niż ekran", media.length, media.map(e => it(e))));

  const inter = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [onclick], summary')].filter(vis);
  const tiny = [], small = [];
  for (const e of inter) {
    if (e.tagName === "A" && e.closest("p, li") && getComputedStyle(e).display === "inline") continue;
    const r = e.getBoundingClientRect();
    if (r.width < 24 || r.height < 24) tiny.push(it(e, Math.round(r.width) + "×" + Math.round(r.height)));
    else if (r.width < 44 || r.height < 44) small.push(it(e, Math.round(r.width) + "×" + Math.round(r.height)));
  }
  touch.push(C(tiny.length ? "bad" : "ok", "Cele dotyku < 24×24 px (WCAG 2.5.8)", tiny.length, tiny));
  touch.push(C(small.length > 5 ? "warn" : "info", "Cele dotyku < 44×44 px (zalecane na mobile)", small.length, small));
  const crowded = [];
  const rects = inter.slice(0, 600).map(e => [e, e.getBoundingClientRect()]);
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const [a, ra] = rects[i], [b, rb] = rects[j];
    if (a.contains(b) || b.contains(a)) continue;
    const gapX = Math.max(rb.left - ra.right, ra.left - rb.right), gapY = Math.max(rb.top - ra.bottom, ra.top - rb.bottom);
    if (gapX < 0 && gapY < 0) crowded.push(it(a, "nachodzi na " + desc(b)));
    if (crowded.length > 60) break;
  }
  touch.push(C(crowded.length ? "warn" : "ok", "Nachodzące na siebie elementy klikalne", crowded.length, crowded));
  const hoverOnly = [];
  const isHidden = e => { const c = getComputedStyle(e); return c.display === "none" || c.visibility === "hidden" || parseFloat(c.opacity) === 0; };
  const shows = s => (s.display && s.display !== "none") || s.visibility === "visible" || parseFloat(s.opacity) > 0;
  const walkHover = rules => { for (const r of rules) {
    if (!r.selectorText) { if (r.cssRules) walkHover(r.cssRules); continue; }
    if (!/:hover/.test(r.selectorText) || /:focus/.test(r.selectorText) || !shows(r.style)) continue;
    try { if ([...document.querySelectorAll(r.selectorText.replace(/:hover/g, ":not(#__adt_x)"))].slice(0, 200).some(isHidden)) hoverOnly.push({ text: r.selectorText.slice(0, 160) }); } catch { }
  } };
  for (const s of document.styleSheets) { try { walkHover(s.cssRules); } catch { } }
  touch.push(C(hoverOnly.length ? "warn" : "ok", "Treść pokazywana tylko na :hover", hoverOnly.length, hoverOnly, "Na dotyku i z klawiatury tego nie widać. Dodaj :focus-within lub :focus-visible."));
  return [["Konfiguracja", info], ["Układ", layout], ["Dotyk i klikalność", touch]];
}

function pageA11y() {
  const focus = [], names = [], struct = [], color = [];
  const q = 'a[href], button, input:not([type=hidden]), select, textarea, [tabindex], [contenteditable=""], [contenteditable="true"], summary, iframe, audio[controls], video[controls]';
  const focusables = [...document.querySelectorAll(q)].filter(e => !e.disabled && e.tabIndex >= 0 && vis(e) && !e.closest("[inert]"));

  const props = ["outlineStyle", "outlineWidth", "outlineColor", "outlineOffset", "boxShadow", "backgroundColor", "backgroundImage", "borderTopColor", "borderBottomColor", "borderLeftColor", "borderBottomWidth", "color", "textDecorationLine", "textDecorationColor", "transform", "filter", "opacity"];
  const pseudoProps = ["content", "opacity", "transform", "backgroundColor", "borderBottomColor", "boxShadow", "width", "height", "outlineStyle"];
  const snapOf = (e, pseudo, list) => { const c = getComputedStyle(e, pseudo); return list.map(p => c[p]).join("|"); };
  const snapAll = e => {
    const a = [snapOf(e, null, props), snapOf(e, "::before", pseudoProps), snapOf(e, "::after", pseudoProps)];
    for (let p = e.parentElement, i = 0; p && i < 2; p = p.parentElement, i++) a.push(snapOf(p, null, ["outlineStyle", "boxShadow", "backgroundColor", "borderBottomColor"]));
    return a;
  };
  const ratioOf = (a, b) => { const x = rgba(a), y = rgba(b); return x && y ? ratio(x, y) : null; };
  const bgBehind = el => { for (let x = el.parentElement; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; const p = rgba(c); if (p && p[3] > 0.9) return c; } return "rgb(255, 255, 255)"; };
  const fvRules = [];
  const DECL = /outline|box-shadow|border|background|text-decoration|color|transform|filter|opacity/;
  const walkRules = rules => { for (const r of rules) { if (r.cssRules && !r.selectorText) walkRules(r.cssRules); else if (r.selectorText && /:focus(-visible|-within)?/.test(r.selectorText) && r.style && DECL.test(r.style.cssText) && !/outline:\s*(none|0)\s*;?\s*$/.test(r.style.cssText.trim())) fvRules.push(r); } };
  for (const s of document.styleSheets) { try { walkRules(s.cssRules); } catch { } }
  const cssSaysRing = e => fvRules.some(r => r.selectorText.split(",").some(sel1 => {
    const target = sel1.replace(/:focus-visible|:focus-within|:focus/g, "").trim() || "*";
    const base = target.replace(/::?(before|after)\s*$/, "");
    try { return /:focus-within/.test(sel1) ? !!e.closest(base) : e.matches(base); } catch { return false; }
  }));

  const prev = document.activeElement, sx = scrollX, sy = scrollY;
  const noRing = [], weak = [], hidden = [], viaCss = [], unsure = [];
  const pageFocused = document.hasFocus();
  const sample = focusables.slice(0, 500);
  const st = document.createElement("style");
  st.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
  document.head.appendChild(st);
  for (const e of sample) {
    const before = snapAll(e);
    try { e.focus({ preventScroll: true, focusVisible: true }); } catch { continue; }
    if (document.activeElement !== e) continue;
    const after = snapAll(e);
    const c = getComputedStyle(e);
    const changed = before.some((v, i) => v !== after[i]);
    const hasOutline = c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0 && (rgba(c.outlineColor) || [0, 0, 0, 1])[3] > 0;
    const fvMatched = e.matches(":focus-visible");
    if (!changed && !hasOutline) {
      if (!fvMatched && cssSaysRing(e)) viaCss.push(it(e, "fokus zdefiniowany w CSS (:focus-visible) – przeglądarka nie włączyła go przy teście"));
      else if (!pageFocused) unsure.push(it(e));
      else noRing.push(it(e, "brak jakiejkolwiek zmiany wyglądu po fokusie"));
    } else if (hasOutline) {
      const w = parseFloat(c.outlineWidth), r = ratioOf(c.outlineColor, parseFloat(c.outlineOffset) > 0 ? bgBehind(e) : c.backgroundColor !== "rgba(0, 0, 0, 0)" ? c.backgroundColor : bgBehind(e));
      if (r !== null && r < 3) weak.push(it(e, "kontrast obrysu " + r.toFixed(2) + ":1 (wymagane 3:1)"));
      else if (w < 2 && c.outlineStyle !== "auto") weak.push(it(e, "obrys tylko " + w + "px (zalecane ≥ 2px)"));
    }
    const rr = e.getBoundingClientRect();
    if (rr.top >= 0 && rr.bottom <= innerHeight && rr.left >= 0 && rr.right <= innerWidth) {
      const pts = [[rr.left + rr.width / 2, rr.top + rr.height / 2], [rr.left + 2, rr.top + 2], [rr.right - 2, rr.bottom - 2]];
      const covered = pts.filter(([x, y]) => { const t = document.elementFromPoint(x, y); return t && t !== e && !e.contains(t) && !t.contains(e); }).length;
      if (covered === pts.length) hidden.push(it(e, "zasłonięty przez " + desc(document.elementFromPoint(pts[0][0], pts[0][1]))));
    }
    e.blur();
  }
  st.remove();
  try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch { }
  scrollTo(sx, sy);
  focus.push(C(noRing.length ? (noRing.length > 3 ? "bad" : "warn") : unsure.length ? "info" : "ok", "Widoczny wskaźnik fokusu", noRing.length ? noRing.length + " z " + sample.length + " bez widocznego fokusu" : unsure.length ? "nie sprawdzono " + unsure.length + " z " + sample.length + " – kliknij w stronę i przeskanuj ponownie" : "wszystkie " + sample.length + " OK", noRing, "Sprawdzane: outline, box-shadow, tło, ramki, podkreślenie, ::before/::after i :focus-within rodzica (WCAG 2.4.7)."));
  focus.push(C(weak.length ? "warn" : "ok", "Słabo widoczny fokus (kontrast / grubość)", weak.length, weak, "Wskaźnik fokusu powinien mieć kontrast ≥ 3:1 z tłem i grubość ≥ 2px (WCAG 2.4.11 / 2.4.13)."));
  focus.push(C(hidden.length ? "warn" : "ok", "Fokus zasłonięty przez inne elementy", hidden.length, hidden, "Np. sticky header lub baner cookies przykrywa zaznaczony element (WCAG 2.4.11)."));
  if (viaCss.length) focus.push(C("info", "Fokus tylko przez :focus-visible (do sprawdzenia ręcznie)", viaCss.length, viaCss, "CSS definiuje styl fokusu, ale przy programowym teście nie zadziałał. Sprawdź Tabem albo przyciskiem „Śledź fokus”."));

  const posTab = [...document.querySelectorAll("[tabindex]")].filter(e => e.tabIndex > 0);
  focus.push(C(posTab.length ? "warn" : "ok", "tabindex > 0 (psuje kolejność)", posTab.length, posTab.map(e => it(e, "tabindex=" + e.tabIndex))));
  const fakeBtn = [...document.querySelectorAll("div, span, li, img, svg")].slice(0, 6000).filter(e => (e.hasAttribute("onclick") || getComputedStyle(e).cursor === "pointer") && e.tabIndex < 0 && !e.closest("a, button, label, summary, [role=button], [tabindex], input, select") && vis(e) && !(e.parentElement && getComputedStyle(e.parentElement).cursor === "pointer"));
  focus.push(C(fakeBtn.length ? "bad" : "ok", "Klikalne elementy niedostępne z klawiatury", fakeBtn.length, fakeBtn.map(e => it(e, "cursor:pointer/onclick bez tabindex")), "Div lub span udające przycisk. Użyj <button> albo dodaj role=button, tabindex=0 i obsługę Enter/Spacji."));
  const hiddenFocus = [...document.querySelectorAll('[aria-hidden="true"]')].flatMap(h => [...h.querySelectorAll(q)].filter(e => e.tabIndex >= 0 && !e.disabled && vis(e) && !e.closest("[inert]")));
  focus.push(C(hiddenFocus.length ? "bad" : "ok", "Fokusowalne wewnątrz aria-hidden", hiddenFocus.length, hiddenFocus.map(e => it(e))));
  const first = focusables[0];
  const skip = first && first.tagName === "A" && (first.getAttribute("href") || "").startsWith("#");
  focus.push(C(skip ? "ok" : "warn", "Link „przejdź do treści”", skip ? "jest" : "brak", first ? [it(first, "pierwszy element Tab")] : []));
  let outlineNone = 0;
  for (const s of document.styleSheets) { try { for (const r of s.cssRules) if (r.selectorText && /:focus(?!-within|-visible)/.test(r.selectorText) && r.style && (r.style.outlineStyle === "none" || r.style.outline === "none" || r.style.outline === "0" || r.style.outlineWidth === "0px")) outlineNone++; } catch { } }
  focus.push(C(outlineNone ? "warn" : "ok", "Reguły CSS :focus { outline: none }", outlineNone));
  focus.push(C("info", "Elementy fokusowalne", focusables.length));

  const btns = [...document.querySelectorAll('button, a[href], [role=button], [role=link], input[type=button], input[type=submit]')].filter(vis);
  const noName = btns.filter(e => !accName(e));
  names.push(C(noName.length ? "bad" : "ok", "Przyciski/linki bez nazwy", noName.length, noName.map(e => it(e)), "Np. ikonki bez aria-label. Czytnik ekranu przeczyta tylko „przycisk”."));
  const vague = btns.filter(e => /^(kliknij|tutaj|więcej|czytaj więcej|click here|here|more|read more|link)$/i.test(accName(e).trim()));
  names.push(C(vague.length ? "warn" : "ok", "Niejasne teksty linków", vague.length, vague.map(e => it(e))));
  const inputs = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]), select, textarea")].filter(vis);
  const noLabel = inputs.filter(e => !accName(e) || (accName(e) === (e.getAttribute("title") || "") && !e.labels?.length && !e.getAttribute("aria-label")));
  const phOnly = noLabel.filter(e => e.placeholder);
  names.push(C(noLabel.length ? "bad" : "ok", "Pola formularza bez etykiety", noLabel.length, noLabel.map(e => it(e, e.placeholder ? "tylko placeholder" : "brak label"))));
  const noAuto = inputs.filter(e => /^(email|tel|name|username|password|address|postal|cc-)/.test(e.name || e.id || e.type) && !e.autocomplete);
  names.push(C(noAuto.length ? "warn" : "ok", "Pola bez autocomplete", noAuto.length, noAuto.map(e => it(e))));
  const imgs = [...document.images].filter(vis);
  const noAlt = imgs.filter(i => !i.hasAttribute("alt") && i.getAttribute("role") !== "presentation");
  names.push(C(noAlt.length ? "bad" : "ok", "Obrazy bez atrybutu alt", noAlt.length, noAlt.map(i => it(i))));
  const svgs = [...document.querySelectorAll("svg")].filter(s => vis(s) && !s.closest("button, a, [aria-hidden=true]") && !s.getAttribute("aria-label") && !s.querySelector("title") && s.getAttribute("role") === "img");
  names.push(C(svgs.length ? "warn" : "ok", "SVG role=img bez tytułu", svgs.length, svgs.map(s => it(s))));
  const frames = [...document.querySelectorAll("iframe")].filter(f => !f.title);
  names.push(C(frames.length ? "warn" : "ok", "Iframe bez title", frames.length, frames.map(f => it(f))));

  const lang = document.documentElement.lang;
  struct.push(C(lang ? "ok" : "bad", "Atrybut lang na <html>", lang || "brak"));
  const hs = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter(vis);
  const h1 = hs.filter(h => h.tagName === "H1");
  struct.push(C(h1.length === 1 ? "ok" : h1.length ? "warn" : "bad", "Nagłówek H1", h1.length + " szt.", h1.map(h => it(h))));
  const skipped = []; let last = 0;
  for (const h of hs) { const l = +h.tagName[1]; if (last && l > last + 1) skipped.push(it(h, "h" + last + " → h" + l)); last = l; }
  struct.push(C(skipped.length ? "warn" : "ok", "Przeskoki poziomów nagłówków", skipped.length, skipped));
  struct.push(C("info", "Konspekt nagłówków", hs.length, hs.map(h => ({ sel: sel(h), text: "  ".repeat(+h.tagName[1] - 1) + h.tagName + "  " + h.innerText.trim().slice(0, 80) }))));
  const main = document.querySelector("main, [role=main]");
  struct.push(C(main ? "ok" : "warn", "Landmark <main>", main ? "jest" : "brak"));
  struct.push(C("info", "Landmarki", "", ["header", "nav", "main", "aside", "footer", "[role=search]"].map(t => ({ text: t + ": " + document.querySelectorAll(t).length }))));
  const ids = {}; document.querySelectorAll("[id]").forEach(e => (ids[e.id] = ids[e.id] || []).push(e));
  const dup = Object.entries(ids).filter(([, v]) => v.length > 1);
  struct.push(C(dup.length ? "warn" : "ok", "Zduplikowane ID", dup.length, dup.map(([k, v]) => ({ sel: sel(v[0]), text: "#" + k + " × " + v.length }))));
  const auto = [...document.querySelectorAll("video[autoplay], audio[autoplay]")].filter(v => !v.muted);
  struct.push(C(auto.length ? "warn" : "ok", "Autoodtwarzanie z dźwiękiem", auto.length, auto.map(e => it(e))));
  const tables = [...document.querySelectorAll("table")].filter(t => !t.querySelector("th") && t.rows.length > 1 && t.getAttribute("role") !== "presentation");
  struct.push(C(tables.length ? "warn" : "ok", "Tabele bez nagłówków <th>", tables.length, tables.map(t => it(t))));

  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.backgroundImage !== "none") return null; const p = rgba(c.backgroundColor); if (p && p[3] > 0.9) return p; } return [255, 255, 255, 1]; };
  const textEls = [...document.body.getElementsByTagName("*")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && vis(e)).slice(0, 1500);
  const low = []; let checked = 0;
  for (const e of textEls) {
    const c = getComputedStyle(e); const fg = rgba(e instanceof SVGElement ? c.fill : c.color); const bg = bgOf(e);
    if (!bg || !fg || fg[3] < 0.9) continue;
    checked++;
    const cr = ratio(fg, bg);
    const size = parseFloat(c.fontSize), bold = parseInt(c.fontWeight) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (cr < need) low.push(it(e, cr.toFixed(2) + ":1 (wymagane " + need + ":1)"));
  }
  color.push(C(low.length ? (low.length > 5 ? "bad" : "warn") : "ok", "Kontrast tekstu (WCAG AA)", low.length + " problemów na " + checked + " sprawdzonych", low, "Elementy z tłem-obrazkiem lub gradientem są pomijane."));
  return [["Fokus i klawiatura", focus], ["Nazwy i etykiety", names], ["Struktura", struct], ["Kolory", color]];
}

async function fetchHeaders(u) {
  u = u || location.href;
  let r;
  try { r = await fetch(u, { method: "HEAD", cache: "no-store", credentials: "include" }); if (r.status === 405 || r.status === 501) throw 0; }
  catch { r = await fetch(u, { cache: "no-store", credentials: "include" }); }
  const h = {}; r.headers.forEach((v, k) => h[k] = v); return h;
}

function pageSec(h) {
  const known = !!h, noHead = "nie sprawdzono – przeładuj stronę z otwartym F12 i przeskanuj ponownie";
  h = h || {};
  const tr = [], hd = [], content = [], data = [];
  const https = location.protocol === "https:";
  tr.push(C(https ? "ok" : (location.hostname === "localhost" || location.hostname === "127.0.0.1") ? "info" : "bad", "HTTPS", location.protocol.replace(":", "")));
  tr.push(C(window.isSecureContext ? "ok" : "warn", "Secure context", window.isSecureContext ? "tak" : "nie"));
  const hsts = h["strict-transport-security"]; const age = hsts && +((/max-age=(\d+)/.exec(hsts) || [])[1] || 0);
  tr.push(C(!https || !known ? "info" : !hsts ? "bad" : age >= 15552000 ? "ok" : "warn", "Strict-Transport-Security (HSTS)", hsts || (known ? "brak" : noHead), null, "Zalecane: max-age=31536000; includeSubDomains"));

  const metaCsp = document.querySelector('meta[http-equiv="Content-Security-Policy" i]');
  const csp = h["content-security-policy"] || (metaCsp && metaCsp.content);
  if (!csp) hd.push(C(h["content-security-policy-report-only"] ? "warn" : "bad", "Content-Security-Policy", h["content-security-policy-report-only"] ? "tylko Report-Only" : "brak", null, "CSP to główna ochrona przed XSS."));
  else {
    const iss = [];
    const strong = /'nonce-|'strict-dynamic'|'sha(256|384|512)-/.test(csp);
    if (/'unsafe-inline'/.test(csp) && !strong) iss.push("'unsafe-inline'");
    if (/'unsafe-eval'/.test(csp)) iss.push("'unsafe-eval'");
    if (/(script-src|default-src)[^;]*(\s|^)(\*|https:|http:|data:)(\s|;|$)/.test(csp)) iss.push("zbyt szerokie źródło (*, https:, data:)");
    if (!/default-src|script-src/.test(csp)) iss.push("brak script-src/default-src");
    if (!/object-src\s+'none'/.test(csp) && !/default-src\s+'none'/.test(csp)) iss.push("brak object-src 'none'");
    if (!/base-uri/.test(csp)) iss.push("brak base-uri");
    hd.push(C(iss.length ? "warn" : "ok", "Content-Security-Policy", iss.length ? "słabości: " + iss.join(", ") : "OK" + (metaCsp && !h["content-security-policy"] ? " (z <meta>)" : ""), csp.split(";").map(s => ({ text: s.trim() })).filter(x => x.text)));
  }
  const xfo = h["x-frame-options"]; const fa = /frame-ancestors/.test(h["content-security-policy"] || "");
  hd.push(C(xfo || fa ? "ok" : "bad", "Ochrona przed clickjackingiem", xfo ? "X-Frame-Options: " + xfo : fa ? "CSP frame-ancestors" : "brak X-Frame-Options i frame-ancestors"));
  hd.push(C((h["x-content-type-options"] || "").toLowerCase() === "nosniff" ? "ok" : "warn", "X-Content-Type-Options", h["x-content-type-options"] || "brak (powinno być nosniff)"));
  const rp = h["referrer-policy"] || (document.querySelector('meta[name="referrer"]') || {}).content;
  hd.push(C(!rp ? "warn" : /unsafe-url|no-referrer-when-downgrade/.test(rp) ? "warn" : "ok", "Referrer-Policy", rp || "brak (domyślnie strict-origin-when-cross-origin)"));
  hd.push(C(h["permissions-policy"] ? "ok" : "warn", "Permissions-Policy", h["permissions-policy"] || "brak", null, "Ogranicza dostęp do kamery, mikrofonu, geolokalizacji itp."));
  hd.push(C(h["cross-origin-opener-policy"] ? "ok" : "info", "Cross-Origin-Opener-Policy", h["cross-origin-opener-policy"] || "brak"));
  hd.push(C(h["cross-origin-resource-policy"] ? "ok" : "info", "Cross-Origin-Resource-Policy", h["cross-origin-resource-policy"] || "brak"));
  const leak = ["server", "x-powered-by", "x-aspnet-version", "x-aspnetmvc-version", "x-generator", "x-drupal-cache", "via"].filter(k => h[k] && (k !== "server" || /\d/.test(h[k])));
  hd.push(C(leak.length ? "warn" : "ok", "Ujawnianie technologii/wersji", leak.length ? leak.length + " nagłówków" : "brak", leak.map(k => ({ text: k + ": " + h[k] })), "Ułatwia atakującemu dobranie exploitów pod konkretną wersję."));
  const acao = h["access-control-allow-origin"];
  if (acao) hd.push(C(acao === "*" && h["access-control-allow-credentials"] === "true" ? "bad" : acao === "*" ? "warn" : "info", "CORS na dokumencie", "Access-Control-Allow-Origin: " + acao));
  hd.push(C("info", "Wszystkie nagłówki odpowiedzi", Object.keys(h).length, Object.entries(h).map(([k, v]) => ({ text: k + ": " + (k === "set-cookie" ? v.replace(/(^|\n)([^=;\n]+=)[^;\n]*/g, "$1$2…") : v) }))));
  if (!known) hd.forEach((c, i) => { if (!(csp && c.label === "Content-Security-Policy") && !(rp && c.label === "Referrer-Policy")) hd[i] = C("info", c.label, noHead); });

  if (https) {
    const mixed = [...document.querySelectorAll("[src], link[href], form[action], object[data]")].filter(e => /^http:\/\//i.test(e.getAttribute("src") || e.getAttribute("href") || e.getAttribute("action") || e.getAttribute("data") || ""));
    content.push(C(mixed.length ? "bad" : "ok", "Mixed content (http:// na https)", mixed.length, mixed.map(e => it(e))));
  }
  const insecureForms = [...document.forms].filter(f => /^http:\/\//i.test(f.getAttribute("action") || "") || (!https && f.querySelector("input[type=password]")));
  content.push(C(insecureForms.length ? "bad" : "ok", "Formularze wysyłane bez HTTPS", insecureForms.length, insecureForms.map(f => it(f, actionOf(f)))));
  const getPass = [...document.forms].filter(f => f.querySelector("input[type=password]") && methodOf(f) === "get" && f.getAttribute("action"));
  content.push(C(getPass.length ? "bad" : "ok", "Hasło wysyłane metodą GET", getPass.length, getPass.map(f => it(f))));
  const sameHost = u => { try { return new URL(u, location.href).origin === location.origin; } catch { return true; } };
  const ext = [...document.querySelectorAll("script[src], link[rel=stylesheet][href]")].filter(e => !sameHost(e.src || e.href));
  const noSri = ext.filter(e => !e.integrity);
  content.push(C(noSri.length ? "warn" : "ok", "Zewnętrzne skrypty/CSS bez SRI (integrity)", noSri.length + " z " + ext.length, noSri.map(e => it(e, e.src || e.href)), "Jeśli CDN zostanie przejęty, kod trafi prosto na Twoją stronę."));
  const extDomains = [...new Set([...document.scripts].filter(s => s.src && !sameHost(s.src)).map(s => new URL(s.src).hostname))];
  content.push(C(extDomains.length > 8 ? "warn" : "info", "Domeny zewnętrznych skryptów", extDomains.length, extDomains.map(d => ({ text: d }))));
  const inline = [...document.scripts].filter(s => !s.src && s.textContent.trim() && !/json|template/.test(s.type));
  const handlers = [...document.querySelectorAll("*")].slice(0, 8000).filter(e => [...e.attributes].some(a => /^on[a-z]+$/.test(a.name)));
  content.push(C(inline.length + handlers.length > 0 && !(csp && /'nonce-|'sha/.test(csp)) ? "warn" : "ok", "Inline JS (utrudnia CSP)", inline.length + " <script>, " + handlers.length + " atrybutów on*", handlers.map(e => it(e, [...e.attributes].filter(a => /^on/.test(a.name)).map(a => a.name).join(",")))));
  const blank = [...document.querySelectorAll('a[target="_blank"]')].filter(a => !/noopener|noreferrer/.test(a.rel) && !sameHost(a.href));
  content.push(C(blank.length ? "info" : "ok", "target=_blank bez rel=noopener", blank.length, blank.map(a => it(a)), "Nowe przeglądarki ustawiają noopener domyślnie, ale warto dopisać jawnie."));
  const frames = [...document.querySelectorAll("iframe")].filter(f => f.src && !sameHost(f.src) && !f.hasAttribute("sandbox"));
  content.push(C(frames.length ? "info" : "ok", "Zewnętrzne iframe bez sandbox", frames.length, frames.map(f => it(f, f.src))));
  const comments = []; const tw = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_COMMENT);
  while (tw.nextNode() && comments.length < 200) { const t = tw.currentNode.textContent; if (/todo|fixme|password|haslo|hasło|api[_-]?key|secret|token|debug|admin/i.test(t)) comments.push({ text: t.trim().slice(0, 200) }); }
  content.push(C(comments.length ? "warn" : "ok", "Podejrzane komentarze HTML", comments.length, comments));
  const secrets = [];
  for (const s of inline) { const m = s.textContent.match(/(api[_-]?key|secret|access[_-]?token|private[_-]?key|password)\s*[:=]\s*["'](?=[^"'\s]*\d|[^"'\s]{24,})[^"'\s]{8,}["']|AKIA[0-9A-Z]{16}|sk_live_[0-9a-zA-Z]{10,}|AIza[0-9A-Za-z_-]{35}/gi); if (m) m.slice(0, 5).forEach(x => secrets.push({ sel: sel(s), text: mask(x) })); }
  content.push(C(secrets.length ? "bad" : "ok", "Możliwe sekrety w kodzie strony", secrets.length, secrets, "Klucze Google (AIza…) bywają publiczne z założenia, ale sprawdź ich ograniczenia."));

  const jwt = /^eyJ[\w-]+\.[\w-]+\.[\w-]*$/;
  const stor = [];
  for (const [name, st] of [["localStorage", (() => { try { return localStorage; } catch { return null; } })()], ["sessionStorage", (() => { try { return sessionStorage; } catch { return null; } })()]]) {
    if (!st) continue;
    for (let i = 0; i < st.length; i++) { const k = st.key(i), v = st.getItem(k) || ""; if (jwt.test(v.replace(/^"|"$/g, "")) || /token|auth|session|jwt|password|secret/i.test(k)) stor.push({ text: name + " → " + k + " = " + v.slice(0, 4) + "… (" + v.length + " znaków)" }); }
  }
  data.push(C(stor.length ? "warn" : "ok", "Tokeny/sesje w localStorage", stor.length, stor, "Dane w localStorage są czytelne dla każdego skryptu, więc jeden XSS wystarczy do kradzieży sesji. Lepiej trzymać je w cookie HttpOnly."));
  const pwAuto = [...document.querySelectorAll("input[type=password]")].filter(i => !i.autocomplete || i.autocomplete === "on");
  data.push(C(pwAuto.length ? "info" : "ok", "Pola hasła bez autocomplete (current-/new-password)", pwAuto.length, pwAuto.map(e => it(e))));
  return [["Transport", tr], ["Nagłówki", hd], ["Treść strony", content], ["Dane w przeglądarce", data]];
}

async function pageSecDeep(h) {
  const known = !!h;
  h = h || {};
  const libs = [], code = [], forms = [], leaks = [], cfg = [];
  const sameOrigin = u => { try { return new URL(u, location.href).origin === location.origin; } catch { return false; } };
  const cmp = (a, b) => { a = String(a).split(/[.-]/).map(n => parseInt(n) || 0); b = String(b).split(/[.-]/).map(n => parseInt(n) || 0); for (let i = 0; i < 4; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); } return 0; };

  const found = {};
  const w = window;
  const add = (n, v, src) => { if (v && !found[n]) found[n] = { v: String(v), src }; };
  try { add("jquery", w.jQuery && w.jQuery.fn && w.jQuery.fn.jquery, "window.jQuery"); } catch { }
  try { add("jquery-ui", w.jQuery && w.jQuery.ui && w.jQuery.ui.version, "jQuery.ui"); } catch { }
  try { add("angularjs", w.angular && w.angular.version && w.angular.version.full, "window.angular"); } catch { }
  try { add("bootstrap", (w.bootstrap && w.bootstrap.Tooltip && w.bootstrap.Tooltip.VERSION) || (w.jQuery && w.jQuery.fn && w.jQuery.fn.tooltip && w.jQuery.fn.tooltip.Constructor && w.jQuery.fn.tooltip.Constructor.VERSION), "bootstrap"); } catch { }
  try { add(w._ && (w._.runInContext || w._.assignIn || w._.forOwn) ? "lodash" : "underscore", w._ && w._.VERSION, "window._"); } catch { }
  try { add("moment", w.moment && w.moment.version, "window.moment"); } catch { }
  try { add("vue", w.Vue && w.Vue.version, "window.Vue"); } catch { }
  try { add("handlebars", w.Handlebars && w.Handlebars.VERSION, "window.Handlebars"); } catch { }
  try { add("dompurify", w.DOMPurify && w.DOMPurify.version, "window.DOMPurify"); } catch { }
  try { add("axios", w.axios && w.axios.VERSION, "window.axios"); } catch { }
  try { const ng = document.querySelector("[ng-version]"); if (ng) add("angular", ng.getAttribute("ng-version"), "ng-version"); } catch { }
  for (const s of document.scripts) {
    const m = (s.src || "").match(/(jquery|bootstrap|angular|lodash|moment|vue|handlebars|dompurify|jquery-ui)[.@/-]v?(\d+\.\d+(?:\.\d+)?)/i);
    if (m) add(m[1].toLowerCase(), m[2], s.src);
  }
  const VULN = {
    "jquery": [["3.5.0", "XSS w htmlPrefilter (CVE-2020-11022/11023)"], ["3.4.0", "Prototype pollution (CVE-2019-11358)"], ["1.9.0", "XSS w selektorze (CVE-2012-6708)"]],
    "jquery-ui": [["1.13.0", "XSS w opcjach widgetów (CVE-2021-41182/41183/41184)"]],
    "angularjs": [["999", "AngularJS 1.x nie jest wspierany od 2022 (liczne XSS / sandbox escape)"]],
    "bootstrap": [["3.4.1", "XSS w data-template/tooltip (CVE-2019-8331)"], ["4.3.1", "XSS w tooltip/popover (CVE-2019-8331)", "4"]],
    "lodash": [["4.17.21", "Command injection / prototype pollution (CVE-2021-23337, CVE-2020-8203)"]],
    "underscore": [["1.12.1", "Arbitrary code execution w _.template (CVE-2021-23358)"]],
    "moment": [["2.29.4", "ReDoS / path traversal (CVE-2022-31129, CVE-2022-24785)"]],
    "vue": [["3.0.0", "Vue 2 nie jest wspierany od 31.12.2023"]],
    "handlebars": [["4.7.7", "Prototype pollution / RCE w szablonach (CVE-2021-23369)"]],
    "dompurify": [["3.1.3", "Obejście sanitizacji (CVE-2024-45801, CVE-2024-47875)", "3"], ["2.5.4", "Obejście sanitizacji (CVE-2024-45801, CVE-2024-47875)"]],
    "axios": [["1.8.2", "SSRF / wyciek poświadczeń przy absolutnych URL (CVE-2025-27152)"], ["0.21.2", "ReDoS (CVE-2021-3749)"]],
  };
  const libItems = [], vulnItems = [];
  for (const [n, { v, src }] of Object.entries(found)) {
    libItems.push({ text: n + " " + v + "  (" + String(src).slice(0, 90) + ")" });
    for (const [fix, why, major] of VULN[n] || []) {
      if (major && !v.startsWith(major + ".")) continue;
      if (cmp(v, fix) < 0) { vulnItems.push({ text: n + " " + v + " → " + why + (fix !== "999" ? "  (napraw: ≥ " + fix + ")" : "") }); break; }
    }
  }
  libs.push(C(vulnItems.length ? "bad" : "ok", "Biblioteki ze znanymi podatnościami (CVE)", vulnItems.length ? vulnItems.length + " podatnych" : "nie wykryto", vulnItems, "Wykrywane z obiektów globalnych i nazw plików. Biblioteki zbundlowane bez globali mogą umknąć."));
  libs.push(C("info", "Wykryte biblioteki i wersje", libItems.length, libItems));

  const sources = [...document.scripts].filter(s => !s.src && s.textContent.trim() && !/json|template/.test(s.type)).map((s, i) => ({ name: "inline #" + (i + 1), text: s.textContent }));
  const ext = [...document.scripts].filter(s => s.src && sameOrigin(s.src)).slice(0, 40);
  let bytes = 0;
  await Promise.all(ext.map(async s => { try { const r = await fetch(s.src, { cache: "force-cache", credentials: "same-origin" }); const t = await r.text(); if (bytes + t.length < 15e6) { bytes += t.length; sources.push({ name: s.src, text: t, map: r.headers.get("sourcemap") || r.headers.get("x-sourcemap") }); } } catch { } }));
  const SINKS = [
    [/\.innerHTML\s*=(?!=)/g, "innerHTML ="], [/\.outerHTML\s*=(?!=)/g, "outerHTML ="], [/insertAdjacentHTML\s*\(/g, "insertAdjacentHTML"],
    [/document\.write(ln)?\s*\(/g, "document.write"], [/\beval\s*\(/g, "eval()"], [/new\s+Function\s*\(/g, "new Function"],
    [/setTimeout\s*\(\s*["'`]/g, "setTimeout(string)"], [/dangerouslySetInnerHTML/g, "dangerouslySetInnerHTML"], [/v-html/g, "v-html"], [/\.html\s*\(\s*[^)]/g, "jQuery .html(x)"],
  ];
  const SOURCES = /location\.(hash|search|href)|document\.(URL|referrer|cookie)|window\.name|URLSearchParams/;
  const sinkItems = [], domxss = [], maps = [], secrets = [], endpoints = new Set(), devLeft = [];
  const SECRET_RE = [
    [/AKIA[0-9A-Z]{16}/g, "AWS Access Key"], [/sk_live_[0-9a-zA-Z]{20,}/g, "Stripe secret key"], [/rk_live_[0-9a-zA-Z]{20,}/g, "Stripe restricted key"],
    [/xox[baprs]-[0-9A-Za-z-]{10,}/g, "Slack token"], [/gh[pousr]_[0-9A-Za-z]{36}/g, "GitHub token"], [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/g, "Klucz prywatny"],
    [/sk-[A-Za-z0-9_-]{20,}T3BlbkFJ[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{40,}/g, "OpenAI API key"], [/sk-ant-[A-Za-z0-9_-]{30,}/g, "Anthropic API key"],
    [/SG\.[\w-]{22}\.[\w-]{43}/g, "SendGrid key"], [/(mongodb(\+srv)?|postgres(ql)?|mysql|redis):\/\/[^\s"'`:]+:[^\s"'`@]+@[^\s"'`]+/g, "Connection string z hasłem"],
    [/https:\/\/discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+/g, "Discord webhook"], [/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "Zahardkodowany JWT"],
    [/["'](?:secret|client_secret|private_key|api_secret|password)["']\s*:\s*["'](?=[^"'\s]*\d|[^"'\s]{24,})[^"'\s]{8,}["']/gi, "Sekret w obiekcie"],
  ];
  for (const s of sources) {
    const t = s.text, counts = [];
    for (const [re, n] of SINKS) { const m = t.match(re); if (m) counts.push(n + " ×" + m.length); }
    if (counts.length) sinkItems.push({ text: s.name.slice(-90) + ":  " + counts.join(", ") });
    const lines = t.length < 3e6 ? t.split(/[;\n]/) : [];
    for (const l of lines) if (l.length < 600 && SOURCES.test(l) && /innerHTML|outerHTML|document\.write|eval\(|insertAdjacentHTML|\.html\(|\.src\s*=|location\s*=|location\.href\s*=/.test(l)) { domxss.push({ text: s.name.slice(-50) + ":  " + l.trim().slice(0, 220) }); if (domxss.length > 40) break; }
    const sm = t.match(/\/\/[#@]\s*sourceMappingURL=([^\s'"]+)/);
    if ((sm && !sm[1].startsWith("data:")) || s.map) maps.push({ text: s.name.slice(-90) + " → " + (s.map || sm[1]) });
    for (const [re, n] of SECRET_RE) { const m = t.match(re); if (m) m.slice(0, 3).forEach(x => secrets.push({ text: n + ": " + mask(x) + "  (" + s.name.slice(-50) + ")" })); }
    (t.match(/["'`](\/api\/[\w\-/.{}$:]+|\/v\d\/[\w\-/.]+|\/graphql\b|\/admin[\w\-/]*|https?:\/\/[\w.-]+\/api\/[\w\-/.]*)["'`]/g) || []).slice(0, 80).forEach(e => endpoints.add(e.slice(1, -1)));
    (t.match(/https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[\w-]+\.(local|internal|lan|test|dev|staging)\b)(:\d+)?[^\s"'`]*/g) || []).slice(0, 5).forEach(x => devLeft.push({ text: x + "  (" + s.name.slice(-50) + ")" }));
  }
  code.push(C(secrets.length ? "bad" : "ok", "Klucze/tokeny w kodzie JS", secrets.length, secrets, "Szuka kluczy AWS, Stripe, GitHub, Slack, OpenAI, Anthropic, SendGrid, connection stringów, webhooków i JWT w kodzie wysyłanym do przeglądarki."));
  code.push(C(domxss.length ? "warn" : "ok", "Potencjalne DOM XSS (źródło → sink)", domxss.length, domxss, "Linie, w których dane z URL, cookie lub referrera trafiają do innerHTML, eval, document.write albo location. Do ręcznej weryfikacji."));
  code.push(C(sinkItems.length ? "info" : "ok", "Niebezpieczne sinki w kodzie", sinkItems.length + " plików", sinkItems));
  code.push(C(maps.length ? "warn" : "ok", "Publiczne source mapy", maps.length, maps, "Source mapy ujawniają oryginalny kod źródłowy z komentarzami i strukturą projektu."));
  code.push(C(devLeft.length ? "warn" : "ok", "Adresy dev/wewnętrzne w kodzie", devLeft.length, devLeft));
  code.push(C("info", "Wykryte endpointy API", endpoints.size, [...endpoints].sort().map(e => ({ text: e }))));
  code.push(C("info", "Przeanalizowany kod", sources.length + " skryptów, " + (bytes / 1048576).toFixed(2) + " MB"));

  const wsUnsafe = performance.getEntriesByType("resource").filter(r => /^ws:/.test(r.name));
  if (location.protocol === "https:") code.push(C(wsUnsafe.length ? "bad" : "ok", "Nieszyfrowane WebSockety (ws://)", wsUnsafe.length, wsUnsafe.map(r => ({ text: r.name }))));

  const csrfRe = /csrf|xsrf|_token|authenticity|nonce|__requestverification|form_key|state/i;
  const posts = [...document.forms].filter(f => methodOf(f) === "post");
  const noCsrf = posts.filter(f => ![...f.querySelectorAll("input, select, textarea")].some(e => csrfRe.test(e.name || "") || csrfRe.test(e.id || "")) && !document.querySelector('meta[name*="csrf" i]'));
  forms.push(C(noCsrf.length ? "warn" : posts.length ? "ok" : "info", "Formularze POST bez tokenu CSRF", noCsrf.length + " z " + posts.length, noCsrf.map(f => it(f, actionOf(f))), "Brak ukrytego pola z tokenem i <meta csrf>. Jeśli ochrona idzie przez SameSite cookies lub nagłówek, możesz to zignorować."));
  const extForms = [...document.forms].filter(f => f.getAttribute("action") && !sameOrigin(actionOf(f)));
  forms.push(C(extForms.length ? "warn" : "ok", "Formularze wysyłane na obcą domenę", extForms.length, extForms.map(f => it(f, actionOf(f)))));
  const pwNoForm = [...document.querySelectorAll("input[type=password]")].filter(i => !i.form);
  forms.push(C(pwNoForm.length ? "info" : "ok", "Pola hasła poza <form>", pwNoForm.length, pwNoForm.map(i => it(i))));
  const hiddenSens = [...document.querySelectorAll("input[type=hidden]")].filter(i => /price|amount|total|cena|role|admin|is_?admin|user_?id|discount|permission/i.test(i.name) && i.value);
  forms.push(C(hiddenSens.length ? "warn" : "ok", "Wrażliwe wartości w ukrytych polach", hiddenSens.length, hiddenSens.map(i => it(i, i.name + "=" + i.value.slice(0, 40))), "Cena, rola czy ID użytkownika w input hidden da się podmienić. Serwer musi to weryfikować."));
  const redirRe = /[?&](redirect|redirect_uri|redirect_url|return|returnto|return_url|returnurl|next|url|goto|dest|destination|continue|callback|target|r|u)=([^&]+)/i;
  const redir = [...document.querySelectorAll("a[href], form[action]")].map(e => [e, e.tagName === "FORM" ? actionOf(e) : e.href]).filter(([, u]) => { if (typeof u !== "string") return false; const m = redirRe.exec(u); return m && /^(https?%3A|https?:|%2F%2F|\/\/)/i.test(m[2]); });
  forms.push(C(redir.length ? "warn" : "ok", "Parametry przekierowań z pełnym URL (open redirect)", redir.length, redir.map(([e, u]) => it(e, u.slice(0, 140))), "Jeśli serwer nie ma białej listy, ktoś może przekierować użytkownika na phishing."));
  const sensUrl = /[?&#](token|access_token|id_token|api_?key|apikey|password|passwd|pwd|secret|session|sid|auth|jwt|code)=([^&#]{6,})/i;
  const urlLeaks = [location.href, ...[...document.querySelectorAll("a[href], [src]")].map(e => e.href || e.src)].filter(u => typeof u === "string" && sensUrl.test(u));
  forms.push(C(urlLeaks.length ? "bad" : "ok", "Tokeny/hasła w adresach URL", urlLeaks.length, [...new Set(urlLeaks)].map(u => ({ text: u.replace(/(=)[^&#]{6}([^&#]*)/g, "$1******").slice(0, 160) })), "Trafiają do historii, logów serwera i nagłówka Referer."));
  const sandboxBad = [...document.querySelectorAll("iframe[sandbox]")].filter(f => /allow-scripts/.test(f.sandbox) && /allow-same-origin/.test(f.sandbox));
  forms.push(C(sandboxBad.length ? "warn" : "ok", "Iframe z sandbox allow-scripts + allow-same-origin", sandboxBad.length, sandboxBad.map(f => it(f)), "To połączenie praktycznie znosi sandbox, bo ramka może sama usunąć atrybut."));
  forms.push(C(window.opener ? "warn" : "ok", "window.opener dostępny", window.opener ? "tak – strona otwarta bez noopener" : "nie"));

  const html = document.documentElement.outerHTML;
  const emails = [...new Set(html.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [])].filter(e => !/\.(png|jpe?g|svg|webp|gif)$/i.test(e) && !/example\.|sentry|wixpress/.test(e));
  leaks.push(C(emails.length > 3 ? "warn" : "info", "Adresy e-mail w kodzie strony", emails.length, emails.map(e => ({ text: e })), "Zbierają je boty spamowe. Rozważ formularz kontaktowy albo obfuskację."));
  const ips = [...new Set(html.match(/\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g) || [])];
  leaks.push(C(ips.length ? "warn" : "ok", "Prywatne adresy IP w HTML", ips.length, ips.map(i => ({ text: i }))));
  const debug = ["x-debug-token", "x-debug-token-link", "x-runtime", "x-aspnet-version", "x-backend-server", "x-upstream", "x-served-by", "x-litespeed-cache", "x-varnish", "x-amz-cf-pop"].filter(k => h[k]);
  if (known) leaks.push(C(debug.some(k => /debug|backend|upstream/.test(k)) ? "bad" : debug.length ? "info" : "ok", "Nagłówki debug/infrastruktury", debug.length, debug.map(k => ({ text: k + ": " + h[k] })), "x-debug-token oznacza włączony profiler (np. Symfony), a to krytyczny wyciek."));
  const errs = /(Warning|Fatal error|Notice|Parse error)<\/b>:|Stack trace:|Traceback \(most recent call last\)|at [\w.$]+\([\w.]+\.java:\d+\)|SQLSTATE\[|You have an error in your SQL syntax|ORA-\d{5}|Microsoft OLE DB|Whoops! There was an error|Server Error in '\/' Application/;
  const em = html.match(errs);
  leaks.push(C(em ? "bad" : "ok", "Komunikaty błędów / stack trace na stronie", em ? "znaleziono: " + em[0] : "brak"));
  const gens = [...document.querySelectorAll('meta[name="generator"]')].map(m => m.content).filter(c => /\d/.test(c));
  leaks.push(C(gens.length ? "warn" : "ok", "Wersja CMS w meta generator", gens.join(", ") || "brak"));

  const csp = h["content-security-policy"] || "";
  if (csp) {
    const miss = ["default-src", "script-src", "object-src", "base-uri", "form-action", "frame-ancestors"].filter(d => !new RegExp("(^|;)\\s*" + d + "\\b").test(csp));
    cfg.push(C(miss.length > 2 ? "warn" : miss.length ? "info" : "ok", "CSP – brakujące dyrektywy", miss.join(", ") || "komplet"));
    cfg.push(C(/upgrade-insecure-requests/.test(csp) ? "ok" : "info", "CSP upgrade-insecure-requests", /upgrade-insecure-requests/.test(csp) ? "tak" : "nie"));
    cfg.push(C(/require-trusted-types-for/.test(csp) ? "ok" : "info", "Trusted Types (twarda ochrona przed DOM XSS)", /require-trusted-types-for/.test(csp) ? "włączone" : "nie"));
    cfg.push(C(/report-uri|report-to/.test(csp) ? "ok" : "info", "Raportowanie naruszeń CSP", /report-uri|report-to/.test(csp) ? "tak" : "brak report-uri/report-to"));
    const hosts = (csp.match(/(script-src|default-src)[^;]*/) || [""])[0].match(/[\w-]+\.(googleapis|gstatic|cloudflare|jsdelivr|unpkg|cdnjs|amazonaws|azureedge|herokuapp|github\.io|firebaseapp)[\w.]*/g) || [];
    cfg.push(C(hosts.length ? "warn" : "ok", "CSP – domeny umożliwiające obejście (JSONP/hosting)", hosts.length, hosts.map(x => ({ text: x })), "Publiczne CDN i hostingi pozwalają wgrać dowolny skrypt i ominąć CSP."));
  }
  const hsts = h["strict-transport-security"] || "";
  if (hsts) cfg.push(C(/includesubdomains/i.test(hsts) && /preload/i.test(hsts) ? "ok" : "info", "HSTS includeSubDomains + preload", hsts));
  if (known) cfg.push(C(h["cache-control"] && /no-store|private/.test(h["cache-control"]) ? "ok" : document.querySelector("input[type=password]") ? "warn" : "info", "Cache-Control dokumentu", h["cache-control"] || "brak", null, "Strony z danymi użytkownika powinny mieć no-store/private."));
  if (known) cfg.push(C(h["x-xss-protection"] && !/^0/.test(h["x-xss-protection"]) ? "info" : "ok", "X-XSS-Protection (przestarzały)", h["x-xss-protection"] || "brak (dobrze)", null, "Powinien być 0 albo nieobecny. Stary filtr XSS sam tworzył podatności."));
  return [["Biblioteki", libs], ["Analiza kodu JS", code], ["Formularze i URL", forms], ["Wycieki informacji", leaks], ["Konfiguracja – szczegóły", cfg]];
}

function pageMessageListeners() {
  const src = f => Function.prototype.toString.call(f);
  const ls = (getEventListeners(window).message || []).map(l => l.listener);
  const noOrigin = ls.filter(f => !/\.origin\b/.test(src(f)));
  return C(noOrigin.length ? "warn" : ls.length ? "ok" : "info", "Listenery postMessage bez sprawdzania origin", noOrigin.length + " z " + ls.length, noOrigin.map(f => ({ text: src(f).replace(/\s+/g, " ").slice(0, 200) })), "Każda strona może wysłać wiadomość do Twojego okna. Handler musi sprawdzać event.origin.");
}

function pageProbeTarget() {
  const base = location.origin;
  const dirs = [...new Set([...document.querySelectorAll("script[src], link[href], img[src]")].map(e => { try { const u = new URL(e.src || e.href); return u.origin === base ? u.pathname.replace(/[^/]+$/, "") : null; } catch { return null; } }).filter(d => d && d !== "/"))].slice(0, 8);
  return { base, host: location.host, dirs };
}

async function probeGet(url) {
  const LIMIT = 65536;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
  const chunks = []; let got = 0, r = null, done = false;
  try {
    r = await fetch(url, { credentials: "omit", cache: "no-store", redirect: "manual", signal: ctl.signal });
    if (r.body) {
      const reader = r.body.getReader();
      while (got < LIMIT) { const x = await reader.read(); if (x.done) { done = true; break; } chunks.push(x.value); got += x.value.length; }
    }
  } catch (e) { if (!r) return { status: 0, failed: true, type: "", len: 0, size: 0, head: "" }; }
  finally { clearTimeout(t); ctl.abort(); }
  const buf = new Uint8Array(got); let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  return { status: r.status, type: r.headers.get("content-type") || "", len: Math.min(got, LIMIT), size: done ? got : Number(r.headers.get("content-length")) || got, partial: !done && r.type !== "opaqueredirect", head: new TextDecoder("latin1").decode(buf.slice(0, 4000)) };
}

async function secProbe() {
  const { base, host, dirs } = await runInPage(pageProbeTarget);
  if (!/^https?:/.test(base)) throw new Error("test działa tylko na stronach http i https");
  const C = (status, label, value, items, desc) => ({ status, label, value: String(value ?? ""), items: (items || []).slice(0, 150), count: (items || []).length, desc: desc || "" });
  const get = p => probeGet(base + p);
  const rnd = await get("/adt-" + Math.random().toString(36).slice(2) + ".txt");
  const isSoft = r => rnd.status === 200 && r.status === 200 && Math.abs(r.len - rnd.len) < Math.max(80, rnd.len * 0.05) && r.head.slice(0, 64) === rnd.head.slice(0, 64);
  const P = [
    ["/.git/HEAD", r => /^ref: refs\//.test(r.head), "bad", "Repozytorium .git publicznie – można pobrać cały kod i historię"],
    ["/.git/config", r => /\[core\]/.test(r.head), "bad", "Konfiguracja .git publicznie"],
    ["/.svn/entries", r => /^\d+\s/.test(r.head) || /svn/.test(r.head), "bad", "Repozytorium SVN publicznie"],
    ["/.hg/hgrc", r => /\[paths\]/.test(r.head), "bad", "Repozytorium Mercurial publicznie"],
    ["/.env", r => /^[A-Z_][A-Z0-9_]*\s*=.+/m.test(r.head) && !/<html/i.test(r.head), "bad", "Plik .env – hasła do bazy, klucze API"],
    ["/.env.local", r => /^[A-Z_][A-Z0-9_]*\s*=.+/m.test(r.head) && !/<html/i.test(r.head), "bad", "Plik .env.local"],
    ["/.env.production", r => /^[A-Z_][A-Z0-9_]*\s*=.+/m.test(r.head) && !/<html/i.test(r.head), "bad", "Plik .env.production"],
    ["/.DS_Store", r => r.head.slice(4, 8) === "Bud1", "warn", "Plik .DS_Store – lista plików w katalogu"],
    ["/wp-config.php.bak", r => /DB_PASSWORD/.test(r.head), "bad", "Kopia wp-config z hasłem do bazy"],
    ["/wp-config.php~", r => /DB_PASSWORD/.test(r.head), "bad", "Kopia wp-config z hasłem do bazy"],
    ["/config.php.bak", r => /<\?php/.test(r.head), "bad", "Kopia pliku konfiguracyjnego PHP"],
    ["/backup.zip", r => r.head.startsWith("PK"), "bad", "Archiwum kopii zapasowej"],
    ["/backup.sql", r => /INSERT INTO|CREATE TABLE/i.test(r.head), "bad", "Zrzut bazy danych"],
    ["/dump.sql", r => /INSERT INTO|CREATE TABLE/i.test(r.head), "bad", "Zrzut bazy danych"],
    ["/database.sql", r => /INSERT INTO|CREATE TABLE/i.test(r.head), "bad", "Zrzut bazy danych"],
    ["/phpinfo.php", r => /phpinfo\(\)|PHP Version/.test(r.head), "bad", "phpinfo() – pełna konfiguracja serwera"],
    ["/info.php", r => /phpinfo\(\)|PHP Version/.test(r.head), "bad", "phpinfo() – pełna konfiguracja serwera"],
    ["/server-status", r => /Apache Server Status/.test(r.head), "bad", "Apache server-status – ruch i adresy IP na żywo"],
    ["/server-info", r => /Apache Server Information/.test(r.head), "warn", "Apache server-info"],
    ["/.htaccess", r => /RewriteRule|Deny from|Require /.test(r.head), "warn", "Plik .htaccess publicznie"],
    ["/.htpasswd", r => /^\w+:[$\w./]+$/m.test(r.head), "bad", "Plik .htpasswd z hashami haseł"],
    ["/composer.json", r => /"require"/.test(r.head), "warn", "composer.json – lista zależności PHP i wersji"],
    ["/composer.lock", r => /"packages"/.test(r.head), "warn", "composer.lock – dokładne wersje (łatwo znaleźć CVE)"],
    ["/package.json", r => /"dependencies"|"devDependencies"/.test(r.head), "warn", "package.json – zależności i skrypty"],
    ["/yarn.lock", r => /yarn lockfile|# THIS IS AN AUTOGENERATED/.test(r.head), "warn", "yarn.lock publicznie"],
    ["/docker-compose.yml", r => /services:/.test(r.head), "bad", "docker-compose – infrastruktura, często hasła"],
    ["/Dockerfile", r => /^FROM\s/m.test(r.head), "warn", "Dockerfile publicznie"],
    ["/web.config", r => /<configuration/.test(r.head), "bad", "web.config (IIS) – często connection stringi"],
    ["/.vscode/sftp.json", r => /"password"|"host"/.test(r.head), "bad", "Konfiguracja SFTP z VS Code – dane logowania"],
    ["/.idea/workspace.xml", r => /<project/.test(r.head), "warn", "Pliki projektu JetBrains (.idea)"],
    ["/error_log", r => /PHP (Warning|Fatal|Notice)/.test(r.head), "warn", "Log błędów PHP"],
    ["/debug.log", r => /\[\d{2}-\w{3}-\d{4}|PHP (Warning|Fatal|Notice)/.test(r.head), "warn", "Log debug"],
    ["/wp-content/debug.log", r => /PHP (Warning|Fatal|Notice)/.test(r.head), "warn", "WordPress debug.log"],
    ["/wp-json/wp/v2/users", r => /"slug"\s*:/.test(r.head), "warn", "WordPress – enumeracja loginów użytkowników"],
    ["/xmlrpc.php", r => /XML-RPC server accepts POST requests only/.test(r.head), "warn", "WordPress XML-RPC włączony (brute-force, DDoS pingback)"],
    ["/actuator/env", r => /"propertySources"|"activeProfiles"/.test(r.head), "bad", "Spring Boot Actuator /env – zmienne środowiskowe"],
    ["/actuator", r => /"_links"/.test(r.head), "warn", "Spring Boot Actuator publicznie"],
    ["/_profiler", r => /Symfony Profiler/.test(r.head), "bad", "Symfony Profiler publicznie"],
    ["/telescope", r => /Laravel Telescope|telescope/.test(r.head) && /<html/i.test(r.head), "bad", "Laravel Telescope publicznie"],
    ["/elmah.axd", r => /Error Log for/.test(r.head), "bad", "ELMAH – log błędów .NET"],
    ["/graphql?query=%7B__schema%7Btypes%7Bname%7D%7D%7D", r => /"__schema"|"types"/.test(r.head), "warn", "GraphQL introspection włączone – pełny schemat API"],
    ["/swagger.json", r => /"swagger"|"openapi"/.test(r.head), "info", "Dokumentacja API (Swagger) publicznie"],
    ["/api-docs", r => /"swagger"|"openapi"|swagger-ui/.test(r.head), "info", "Dokumentacja API publicznie"],
    ["/phpmyadmin/", r => /phpMyAdmin/.test(r.head), "bad", "phpMyAdmin dostępny publicznie"],
    ["/adminer.php", r => /Adminer/.test(r.head), "bad", "Adminer dostępny publicznie"],
    ["/crossdomain.xml", r => /allow-access-from domain="\*"/.test(r.head), "warn", "crossdomain.xml z domain=\"*\""],
  ];
  const results = [], failed = []; const queue = [...P];
  const worker = async () => { while (queue.length) { const [path, test, sev, why] = queue.shift(); const r = await get(path); if (r.failed) failed.push({ text: path }); if (r.status >= 200 && r.status < 300 && !isSoft(r) && test(r)) results.push({ path, sev, why, r }); } };
  await Promise.all(Array.from({ length: 6 }, worker));

  const listing = [];
  for (const d of dirs) { const r = await get(d); if (r.status === 200 && /<title>Index of|Directory listing for|<h1>Index of/i.test(r.head)) listing.push({ text: d }); }

  const sec = await get("/.well-known/security.txt");
  const robots = await get("/robots.txt");
  const robotsSens = robots.status === 200 && !/<html/i.test(robots.head) ? (robots.head.match(/^Disallow:\s*(\S*(admin|backup|private|secret|config|internal|staging|test|dev|old|tmp|sql|db|panel|login)\S*)/gim) || []) : [];

  const out = [];
  const crit = results.filter(x => x.sev === "bad"), med = results.filter(x => x.sev === "warn"), low = results.filter(x => x.sev === "info");
  const toItem = x => ({ text: x.path + "  →  " + x.why + "  (HTTP " + x.r.status + ", " + (x.r.partial ? "≥ " : "") + fmtSize(x.r.size) + ")" });
  const okOr = failed.length ? "info" : "ok", miss = "nie sprawdzono " + failed.length + " z " + P.length + " ścieżek (brak odpowiedzi)";
  if (failed.length) out.push(C("warn", "Test niepełny", miss, failed, "Serwer nie odpowiedział na część zapytań. Brak wyników nie oznacza, że plików nie ma."));
  out.push(C(crit.length ? "bad" : okOr, "Krytyczne pliki dostępne publicznie", crit.length ? crit.length + " znalezionych" : failed.length ? miss : "nic nie znaleziono", crit.map(toItem), "Sprawdzono " + P.length + " ścieżek: .git, .env, kopie configów, zrzuty SQL, phpinfo, panele baz danych, actuatory, profilery…"));
  out.push(C(med.length ? "warn" : okOr, "Ujawnione pliki/informacje", med.length, med.map(toItem)));
  if (low.length) out.push(C("info", "Publiczna dokumentacja API", low.length, low.map(toItem)));
  out.push(C(listing.length ? "warn" : "ok", "Listing katalogów (Index of)", listing.length ? listing.length + " katalogów" : "wyłączony (sprawdzono " + dirs.length + ")", listing));
  out.push(C(sec.status === 200 && /Contact:/i.test(sec.head) ? "ok" : "info", "security.txt", sec.status === 200 && /Contact:/i.test(sec.head) ? "jest" : "brak (/.well-known/security.txt)", sec.status === 200 ? sec.head.split("\n").slice(0, 10).map(l => ({ text: l })) : [], "Mówi badaczom bezpieczeństwa, gdzie zgłaszać luki."));
  out.push(C(robotsSens.length ? "warn" : "info", "robots.txt ujawnia wrażliwe ścieżki", robots.status === 200 ? robotsSens.length + " ścieżek" : "brak robots.txt", robotsSens.map(l => ({ text: l })), "Disallow nie chroni niczego, a tylko podpowiada atakującemu, gdzie szukać."));
  out.push(C("info", "Odpowiedź na nieistniejący adres", (rnd.failed ? "brak odpowiedzi" : "HTTP " + rnd.status) + (rnd.status === 200 ? " (soft-404 – wyniki filtrowane)" : "")));
  return [["Aktywny test serwera (" + host + ")", out]];
}

function pageSeo() {
  const meta = [], social = [], tech = [];
  const m = n => document.querySelector('meta[name="' + n + '"], meta[property="' + n + '"]');
  const t = document.title.trim();
  meta.push(C(!t ? "bad" : t.length < 15 || t.length > 65 ? "warn" : "ok", "Tytuł", t ? t.length + " znaków: " + t : "brak", null, "Optymalnie 15–60 znaków."));
  const d = m("description"); const dl = d ? d.content.trim().length : 0;
  meta.push(C(!d ? "bad" : dl < 70 || dl > 160 ? "warn" : "ok", "Meta description", d ? dl + " znaków: " + d.content : "brak", null, "Optymalnie 70–160 znaków."));
  const h1 = [...document.querySelectorAll("h1")];
  meta.push(C(h1.length === 1 ? "ok" : h1.length ? "warn" : "bad", "H1", h1.length ? h1.map(h => h.innerText.trim()).join(" | ") : "brak", h1.map(h => it(h))));
  const canon = document.querySelector('link[rel="canonical"]');
  meta.push(C(canon ? "ok" : "warn", "Canonical", canon ? canon.href : "brak"));
  const robots = m("robots");
  meta.push(C(robots && /noindex/i.test(robots.content) ? "bad" : "ok", "Meta robots", robots ? robots.content : "brak (index, follow)"));
  meta.push(C(document.documentElement.lang ? "ok" : "warn", "Język strony", document.documentElement.lang || "brak"));
  const hreflang = [...document.querySelectorAll('link[rel="alternate"][hreflang]')];
  meta.push(C("info", "hreflang", hreflang.length, hreflang.map(l => ({ text: l.hreflang + " → " + l.href }))));
  const og = ["og:title", "og:description", "og:image", "og:url", "og:type"];
  const miss = og.filter(k => !m(k));
  social.push(C(miss.length ? (miss.length > 2 ? "bad" : "warn") : "ok", "Open Graph", miss.length ? "brakuje: " + miss.join(", ") : "komplet", og.filter(k => m(k)).map(k => ({ text: k + " = " + m(k).content }))));
  const tw = m("twitter:card");
  social.push(C(tw ? "ok" : "warn", "Twitter Card", tw ? tw.content : "brak"));
  const fav = document.querySelector('link[rel~="icon"]');
  social.push(C(fav ? "ok" : "warn", "Favicon", fav ? fav.href : "brak <link rel=icon>"));
  social.push(C(document.querySelector('link[rel="apple-touch-icon"]') ? "ok" : "info", "Apple touch icon", document.querySelector('link[rel="apple-touch-icon"]') ? "jest" : "brak"));
  social.push(C(document.querySelector('link[rel="manifest"]') ? "ok" : "info", "Web App Manifest", document.querySelector('link[rel="manifest"]') ? "jest" : "brak"));
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')];
  const types = []; let bad = 0;
  ld.forEach(s => { try { const j = JSON.parse(s.textContent); (Array.isArray(j) ? j : j["@graph"] || [j]).forEach(x => types.push({ text: x["@type"] || "?" })); } catch { bad++; } });
  tech.push(C(bad ? "bad" : ld.length ? "ok" : "warn", "Dane strukturalne (JSON-LD)", ld.length + " bloków" + (bad ? ", " + bad + " z błędem JSON" : ""), types));
  const links = [...document.querySelectorAll("a[href]")];
  const internal = links.filter(a => a.host === location.host).length;
  tech.push(C("info", "Linki", links.length + " (wewn. " + internal + ", zewn. " + (links.length - internal) + ")"));
  const emptyLinks = links.filter(a => /^(#|javascript:)?$/i.test(a.getAttribute("href").trim()));
  tech.push(C(emptyLinks.length ? "warn" : "ok", "Puste linki (#, javascript:)", emptyLinks.length, emptyLinks.map(a => it(a))));
  const words = (document.body.innerText || "").split(/\s+/).filter(Boolean).length;
  tech.push(C(words < 250 ? "warn" : "ok", "Ilość tekstu", words + " słów"));
  const noAlt = [...document.images].filter(i => !i.hasAttribute("alt"));
  tech.push(C(noAlt.length ? "warn" : "ok", "Obrazy bez alt", noAlt.length, noAlt.map(i => it(i))));
  return [["Meta", meta], ["Social i ikony", social], ["Treść i dane", tech]];
}

async function getMainHeaders() {
  const url = await evalRaw("location.href");
  const fromHar = chrome.devtools.network && chrome.devtools.network.getHAR ? await new Promise(res => chrome.devtools.network.getHAR(har => {
    const e = (har.entries || []).find(x => x.request.url === url && x.response && x.response.status && x.response.headers.length);
    res(e ? Object.fromEntries(e.response.headers.map(h => [h.name.toLowerCase(), h.value])) : null);
  })) : null;
  return fromHar || await runAsync(fetchHeaders);
}
async function getCookieChecks() {
  const url = await evalRaw("location.href");
  const resp = await new Promise(res => chrome.runtime.sendMessage({ type: "cookies", url }, r => res(r || { error: chrome.runtime.lastError && chrome.runtime.lastError.message })));
  if (!resp || resp.error) return [{ status: "info", label: "Cookies", value: "nie udało się pobrać: " + (resp && resp.error), items: [], count: 0 }];
  const https = url.startsWith("https:");
  const sens = /sess|sid|token|auth|jwt|login|user|remember/i, csrf = /csrf|xsrf/i;
  const items = [], bad = [], warn = [];
  for (const c of resp.cookies) {
    const p = [];
    if (https && !c.secure) p.push("brak Secure");
    if (!c.httpOnly && sens.test(c.name) && !csrf.test(c.name)) p.push("brak HttpOnly (sesyjne!)");
    if (c.sameSite === "no_restriction" && !c.secure) p.push("SameSite=None bez Secure");
    if (c.sameSite === "unspecified") p.push("SameSite nieustawione");
    if (c.expirationDate && c.expirationDate - Date.now() / 1000 > 400 * 86400) p.push("ważne > 400 dni");
    const flags = [c.secure ? "Secure" : "", c.httpOnly ? "HttpOnly" : "", "SameSite=" + c.sameSite, c.domain].filter(Boolean).join(", ");
    const line = { text: c.name + "  [" + flags + "]" + (p.length ? "  ⚠ " + p.join("; ") : "") };
    items.push(line);
    if (p.some(x => /HttpOnly|bez Secure/.test(x))) bad.push(line); else if (p.length) warn.push(line);
  }
  return [
    { status: bad.length ? "bad" : warn.length ? "warn" : "ok", label: "Flagi cookies", value: resp.cookies.length + " cookies, " + bad.length + " poważnych problemów", items: [...bad, ...warn], count: bad.length + warn.length, desc: "Sesyjne cookies muszą mieć Secure + HttpOnly + SameSite=Lax/Strict." },
    { status: "info", label: "Wszystkie cookies", value: resp.cookies.length, items, count: items.length },
  ];
}

const SCANS = {
  async perf() { await runInPage(installObservers); await new Promise(r => setTimeout(r, 300)); return runInPage(pagePerf); },
  async resp() { return runInPage(pageResp); },
  async a11y() {
    let emu = false;
    if (!await evalRaw("document.hasFocus()")) { try { await bg({ type: "focus-emu", tabId: TAB_ID, on: true }); emu = true; } catch { } }
    try { return await runInPage(pageA11y); }
    finally { if (emu) await bg({ type: "focus-emu", tabId: TAB_ID, on: false }).catch(() => { }); }
  },
  async sec() {
    let h = null;
    try { h = await getMainHeaders(); } catch (e) { toast("Nie udało się pobrać nagłówków: " + e.message); }
    const groups = await runInPage(pageSec, h);
    const ck = await getCookieChecks();
    groups.find(g => g[0] === "Dane w przeglądarce")[1].unshift(...ck);
    try { groups.push(...await runAsync(pageSecDeep, h, 30000)); }
    catch (e) { groups.push(["Głębsze testy", [{ status: "info", label: "Głębsze testy", value: "błąd: " + e.message, items: [], count: 0 }]]); }
    try { const c = await runInPage(pageMessageListeners); (groups.find(g => g[0] === "Analiza kodu JS") || groups.at(-1))[1].push(c); } catch { }
    if (probeGroups) groups.push(...probeGroups);
    return groups;
  },
  async seo() { return runInPage(pageSeo); },
};

async function scan(k) {
  const box = $("#" + k + "Results");
  box.innerHTML = '<p class="hint">Skanuję…</p>';
  try {
    const groups = cleanGroups(await SCANS[k]());
    lastResults[k] = groups;
    renderChecks(box, groups);
    scores[k] = scoreOf(groups);
    renderScores();
  } catch (e) {
    box.innerHTML = ""; const p = document.createElement("p"); p.className = "hint"; p.style.color = "var(--bad)";
    p.textContent = "Błąd: " + e.message; box.appendChild(p);
  }
}
async function loadOverview() {
  try {
    const rows = await runInPage(pageOverview);
    lastOverview = rows;
    const t = $("#overviewTable"); t.innerHTML = "";
    for (const [k, v] of rows) { const tr = t.insertRow(); tr.insertCell().textContent = k; tr.insertCell().textContent = v; }
  } catch (e) { $("#overviewTable").innerHTML = ""; toast("Błąd: " + e.message); }
}
async function scanAll() {
  const b = $("#scanAll"); b.disabled = true; b.textContent = "Skanuję…";
  await loadOverview();
  for (const k of Object.keys(SCANS)) await scan(k);
  b.disabled = false; b.textContent = "Skanuj wszystko";
}

let fpsTimer = null, fpsAll = [], fpsHist = [];
const HZ = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 160, 165, 170, 175, 180, 200, 240, 280, 360, 480];
function startFpsInPage() {
  if (window.__adtFps) { window.__adtFps.run = true; return true; }
  const s = { d: [], run: true }; let last = performance.now();
  const loop = t => { s.d.push(t - last); last = t; if (s.d.length > 2000) s.d.splice(0, 1000); if (s.run) requestAnimationFrame(loop); else delete window.__adtFps; };
  requestAnimationFrame(loop); window.__adtFps = s; return true;
}
function pollFps() {
  const s = window.__adtFps; if (!s) return null;
  const d = s.d.splice(0); return { d, heap: performance.memory ? performance.memory.usedJSHeapSize : 0, hidden: document.hidden };
}
function stopFps() { if (window.__adtFps) window.__adtFps.run = false; return true; }

async function fpsToggle() {
  const b = $("#fpsToggle");
  if (fpsTimer) { clearInterval(fpsTimer); fpsTimer = null; runInPage(stopFps); b.textContent = "Start pomiaru FPS"; b.classList.remove("on"); return; }
  fpsAll = []; fpsHist = [];
  await runInPage(startFpsInPage);
  b.textContent = "Stop"; b.classList.add("on");
  fpsTimer = setInterval(async () => {
    let r; try { r = await runInPage(pollFps); } catch { return; }
    if (!r) { await runInPage(startFpsInPage); return; }
    if (r.hidden) { $("#fpsNow").textContent = "karta ukryta"; return; }
    const d = r.d.filter(x => x > 0 && x < 1000);
    if (!d.length) return;
    fpsAll.push(...d); if (fpsAll.length > 3000) fpsAll = fpsAll.slice(-3000);
    const sum = d.reduce((a, b) => a + b, 0);
    const fps = 1000 / (sum / d.length);
    fpsHist.push(fps); if (fpsHist.length > 120) fpsHist.shift();
    const sorted = [...fpsAll].sort((a, b) => a - b);
    const med = sorted[Math.floor(sorted.length / 2)];
    const hzRaw = 1000 / med;
    const hz = HZ.reduce((a, b) => Math.abs(b - hzRaw) < Math.abs(a - hzRaw) ? b : a);
    const jank = fpsAll.filter(x => x > med * 1.5).length;
    $("#fpsNow").textContent = Math.round(fps);
    $("#fpsNow").style.color = fps >= hz * 0.9 ? "var(--ok)" : fps >= hz * 0.6 ? "var(--warn)" : "var(--bad)";
    $("#fpsHz").textContent = (Math.abs(hz - hzRaw) < 4 ? hz : hzRaw.toFixed(1)) + " Hz";
    $("#fpsMin").textContent = Math.round(Math.min(...fpsHist));
    $("#fpsJank").textContent = (jank / fpsAll.length * 100).toFixed(1) + "%";
    $("#frameTime").textContent = (sum / d.length).toFixed(2) + " ms";
    $("#heap").textContent = r.heap ? (r.heap / 1048576).toFixed(1) + " MB" : "–";
    drawChart(hz);
  }, 500);
}
function drawChart(hz) {
  const cv = $("#fpsChart"), dpr = devicePixelRatio;
  cv.width = cv.clientWidth * dpr; cv.height = 90 * dpr;
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, max = Math.max(hz * 1.1, ...fpsHist);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = "#2a2a2a"; g.setLineDash([4 * dpr, 4 * dpr]); g.beginPath();
  const yHz = H - hz / max * H; g.moveTo(0, yHz); g.lineTo(W, yHz); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#a3a3a3"; g.font = 10 * dpr + "px Inter, Segoe UI"; g.fillText(hz + " Hz", 4 * dpr, yHz - 3 * dpr);
  g.strokeStyle = "#ffffff"; g.lineWidth = 2 * dpr; g.beginPath();
  fpsHist.forEach((v, i) => { const x = i / 119 * W, y = H - v / max * H; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
}

function toggleTabOrder() {
  const id = "__adt_taborder";
  const old = document.getElementById(id);
  if (old) { old.remove(); return false; }
  const q = 'a[href], button, input:not([type=hidden]), select, textarea, [tabindex], [contenteditable="true"], summary, iframe';
  const els = [...document.querySelectorAll(q)].filter(e => !e.disabled && e.tabIndex >= 0 && vis(e));
  const pos = els.filter(e => e.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  const order = [...pos, ...els.filter(e => e.tabIndex === 0)];
  const wrap = document.createElement("div"); wrap.id = id;
  wrap.style.cssText = "position:absolute;left:0;top:0;z-index:2147483646;pointer-events:none";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", document.documentElement.scrollWidth); svg.setAttribute("height", document.documentElement.scrollHeight);
  svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible";
  let pts = "";
  order.forEach((e, i) => {
    const r = e.getBoundingClientRect(); const x = r.left + scrollX, y = r.top + scrollY;
    pts += (x + 9) + "," + (y + 9) + " ";
    const b = document.createElement("div");
    b.textContent = i + 1;
    b.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:" + (e.tabIndex > 0 ? "#ff5c6c" : "#000") + ";color:#fff;font:bold 11px/18px sans-serif;text-align:center;box-shadow:0 0 0 2px #fff";
    const box = document.createElement("div");
    box.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px;width:" + r.width + "px;height:" + r.height + "px;outline:1px dashed #000;box-shadow:0 0 0 1px #fff";
    wrap.append(box, b);
  });
  const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  pl.setAttribute("points", pts); pl.setAttribute("fill", "none"); pl.setAttribute("stroke", "rgba(0,0,0,.55)"); pl.setAttribute("stroke-width", "1.5");
  svg.appendChild(pl); wrap.prepend(svg);
  document.body.appendChild(wrap);
  return order.length;
}
function focusInfo() {
  const e = document.activeElement;
  if (!e || e === document.body) return { text: "Fokus: <body> (nic nie jest zaznaczone). Kliknij stronę i naciśnij Tab." };
  const c = getComputedStyle(e);
  const ring = c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0 ? "outline " + c.outlineWidth + " " + c.outlineStyle + " " + c.outlineColor : c.boxShadow !== "none" ? "box-shadow " + c.boxShadow : "BRAK outline/box-shadow";
  const r = e.getBoundingClientRect();
  return { sel: sel(e), text: desc(e) + "\nnazwa: " + (accName(e) || "(brak!)") + " | rola: " + (e.getAttribute("role") || e.tagName.toLowerCase()) + " | tabindex: " + e.tabIndex + " | " + Math.round(r.width) + "×" + Math.round(r.height) + "px\nfokus: " + ring + " | :focus-visible " + (e.matches(":focus-visible") ? "tak" : "nie") };
}
let focusTimer = null;
function toggleFocusTrack() {
  const b = $("#focusTrack"), box = $("#focusNow");
  if (focusTimer) { clearInterval(focusTimer); focusTimer = null; b.classList.remove("on"); box.classList.add("hidden"); return; }
  b.classList.add("on"); box.classList.remove("hidden");
  const tick = async () => { try { const r = await runInPage(focusInfo); box.textContent = r.text; box.style.whiteSpace = "pre-wrap"; box.onclick = r.sel ? () => highlight(r.sel) : null; box.style.cursor = r.sel ? "pointer" : ""; } catch { } };
  tick(); focusTimer = setInterval(tick, 400);
}

const netRows = [];
function fmtSize(b) { return b < 0 || b == null ? "–" : b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : b >= 1024 ? (b / 1024).toFixed(1) + " KB" : b + " B"; }
function addNet(e) {
  const size = e.response._transferSize ?? e.response.bodySize ?? e.response.content.size;
  netRows.push({ status: e.response.status, method: e.request.method, type: e._resourceType || (e.response.content.mimeType || "").split("/")[1] || "other", size, time: e.time, url: e.request.url });
  if (netRows.length > 3000) netRows.shift();
  scheduleNet();
}
let netRaf = 0;
function scheduleNet() { if (!netRaf) netRaf = requestAnimationFrame(() => { netRaf = 0; renderNet(); }); }
function renderNet() {
  if (!$("#net").classList.contains("active")) return;
  const f = $("#netFilter").value.toLowerCase(), ty = $("#netType").value, errs = $("#netErrors").checked;
  const rows = netRows.filter(r => (!f || r.url.toLowerCase().includes(f)) && (!ty || r.type === ty) && (!errs || r.status >= 400 || r.status === 0));
  const body = $("#netBody"); body.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (const r of rows.slice(-800)) {
    const tr = document.createElement("tr");
    if (r.status >= 400 || r.status === 0) tr.className = "err"; else if (r.time > 1000) tr.className = "slow";
    [r.status || "ERR", r.method, r.type, fmtSize(r.size), Math.round(r.time) + " ms", r.url].forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
    frag.appendChild(tr);
  }
  body.appendChild(frag);
  const total = rows.reduce((a, r) => a + Math.max(0, r.size || 0), 0);
  const errN = rows.filter(r => r.status >= 400 || r.status === 0).length;
  $("#netSummary").textContent = rows.length + " żądań · " + fmtSize(total) + " · " + errN + " błędów";
}

function switchTab(k) {
  $$("nav button").forEach(b => b.classList.toggle("active", b.dataset.tab === k));
  $$(".tab").forEach(s => s.classList.toggle("active", s.id === k));
  if (k === "net") renderNet();
}
$$("nav button").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
$$("[data-scan]").forEach(b => b.onclick = () => scan(b.dataset.scan));
$("#scanAll").onclick = scanAll;
$("#reload").onclick = () => chrome.devtools.inspectedWindow.reload({ ignoreCache: true });
$("#fpsToggle").onclick = fpsToggle;
$("#tabOrder").onclick = async () => {
  const fn = "(function(){" + HELPERS + "\nreturn (" + toggleTabOrder.toString() + ")();})()";
  const r = await evalRaw(fn).catch(e => toast(e.message));
  const b = $("#tabOrder"); b.classList.toggle("on", !!r);
  if (r) toast(r + " elementów w kolejności Tab (czerwone = tabindex > 0)");
};
$("#focusTrack").onclick = toggleFocusTrack;
["#netFilter", "#netType", "#netErrors"].forEach(s => $(s).addEventListener("input", renderNet));
$("#netClear").onclick = () => { netRows.length = 0; renderNet(); };

if (chrome.devtools.network && chrome.devtools.network.getHAR) chrome.devtools.network.getHAR(har => (har.entries || []).forEach(addNet));
if (chrome.devtools.network && chrome.devtools.network.onRequestFinished) chrome.devtools.network.onRequestFinished.addListener(addNet);
if (chrome.devtools.network && chrome.devtools.network.onNavigated) chrome.devtools.network.onNavigated.addListener(() => {
  netRows.length = 0;
  for (const k in scores) delete scores[k];
  for (const k in lastResults) delete lastResults[k];
  probeGroups = null;
  renderScores();
  $$(".results").forEach(r => r.innerHTML = '<p class="hint">Strona przeładowana. Kliknij skan.</p>');
  $("#tabOrder").classList.remove("on");
  if (fpsTimer) { clearInterval(fpsTimer); fpsTimer = null; $("#fpsToggle").textContent = "Start pomiaru FPS"; $("#fpsToggle").classList.remove("on"); }
  setTimeout(() => { runInPage(installObservers).catch(() => { }); loadOverview(); }, 800);
});

let probeGroups = null;
$("#secProbe").onclick = async () => {
  const b = $("#secProbe"); b.disabled = true; b.textContent = "Sprawdzam serwer…";
  try {
    const nav = navCount, found = cleanGroups(await secProbe());
    if (nav !== navCount) throw new Error("strona została przeładowana w trakcie testu");
    probeGroups = found;
    if (lastResults.sec) {
      lastResults.sec = lastResults.sec.filter(g => !g[0].startsWith("Aktywny test")).concat(probeGroups);
      renderChecks($("#secResults"), lastResults.sec);
      scores.sec = scoreOf(lastResults.sec); renderScores();
    } else await scan("sec");
    const n = probeGroups[0][1].filter(c => c.status === "bad").length;
    toast(n ? "Znaleziono krytyczne problemy na serwerze!" : "Test serwera zakończony", 4000);
  } catch (e) { toast("Błąd testu: " + e.message, 4000); }
  b.disabled = false; b.textContent = "Test wrażliwych plików (aktywny)";
};

const lastResults = {};
let lastOverview = [];
const ST = { ok: "OK", warn: "Uwaga", bad: "Problem", info: "Info" };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function ensureScanned() {
  const missing = Object.keys(SCANS).filter(k => !lastResults[k]);
  if (missing.length === Object.keys(SCANS).length) { toast("Najpierw skanuję stronę…", 4000); await scanAll(); }
  else if (missing.length) { await loadOverview(); for (const k of missing) await scan(k); }
  else if (!lastOverview.length) await loadOverview();
}
function reportData(opts) {
  const url = (lastOverview.find(r => r[0] === "URL") || [, ""])[1];
  const title = (lastOverview.find(r => r[0] === "Tytuł") || [, ""])[1];
  const sections = Object.keys(NAMES).filter(k => lastResults[k]).map(k => ({
    id: k, name: NAMES[k], score: scores[k],
    groups: lastResults[k].map(([g, checks]) => [g, checks.filter(c => opts.onlyIssues ? c.status === "bad" || c.status === "warn" : true)]).filter(g => g[1].length),
  }));
  const all = sections.flatMap(s => s.groups.flatMap(g => g[1]));
  const count = st => Object.keys(NAMES).filter(k => lastResults[k]).flatMap(k => lastResults[k].flatMap(g => g[1])).filter(c => c.status === st).length;
  const vals = sections.map(s => s.score).filter(v => v != null);
  return {
    generator: "AstroDevs DevTools", date: new Date().toISOString(), url, title,
    overall: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
    summary: { bad: count("bad"), warn: count("warn"), ok: count("ok"), info: count("info") },
    overview: lastOverview, sections,
    topIssues: Object.keys(NAMES).filter(k => lastResults[k]).flatMap(k => lastResults[k].flatMap(g => g[1].filter(c => c.status === "bad").map(c => ({ section: NAMES[k], ...c })))),
    _checks: all.length,
  };
}
let logoData = "";
async function getLogo() {
  if (logoData) return logoData;
  const b = await (await fetch("icons/mark.png")).blob();
  logoData = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  return logoData;
}
function scoreColor(v) { return v == null ? "var(--muted)" : v >= 90 ? "var(--ok)" : v >= 60 ? "var(--warn)" : "var(--bad)"; }

async function buildHtml(d, opts) {
  const logo = await getLogo();
  const items = c => opts.withItems && c.items && c.items.length
    ? "<ul>" + c.items.slice(0, opts.maxItems).map(i => "<li>" + esc(i.text) + (i.sel ? '<code>' + esc(i.sel) + "</code>" : "") + "</li>").join("") + (c.count > opts.maxItems ? "<li class=more>… i " + (c.count - opts.maxItems) + " więcej</li>" : "") + "</ul>" : "";
  const check = c => '<div class="chk ' + esc(c.status) + '"><div class="row"><span class="st">' + ST[c.status] + '</span><b>' + esc(c.label) + '</b><span class="val">' + esc(c.value) + "</span>" + (c.count ? '<span class="cnt">' + esc(c.count) + "</span>" : "") + "</div>" + (c.desc ? '<p class="desc">' + esc(c.desc) + "</p>" : "") + items(c) + "</div>";
  const date = new Date(d.date).toLocaleString("pl-PL");
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Raport AstroDevs – ${esc(d.title || d.url)}</title>
<style>
:root{--bg:#050505;--card:#111;--line:#2a2a2a;--ink:#fff;--muted:#a3a3a3;--ok:#7ed6a5;--warn:#e5b454;--bad:#f0716a;--info:#c4c4c4}
@media print{:root{--bg:#fff;--card:#fff;--line:#d9d9d9;--ink:#000;--muted:#4f4f4f;--ok:#2e9e63;--warn:#8a5a00;--bad:#b3261e;--info:#666}.logo{filter:invert(1)}.chk,.sec,.card{break-inside:avoid}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 Inter,"Segoe UI",system-ui,sans-serif}
.wrap{max-width:980px;margin:0 auto;padding:32px 20px}
header{display:flex;align-items:center;gap:14px;border-bottom:1px solid var(--line);padding-bottom:18px;margin-bottom:24px}
.logo{height:34px}header h1{margin:0;font-size:22px;letter-spacing:-.02em}header h1 span{color:var(--muted)}
.meta{color:var(--muted);font-size:13px;margin-left:auto;text-align:right}
h2{font-size:18px;margin:32px 0 10px;letter-spacing:-.01em}h3{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:18px 0 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px}.card b{display:block;font-size:30px;line-height:1.1}.card span{color:var(--muted);font-size:12px}
.sum{display:flex;gap:18px;flex-wrap:wrap;margin:14px 0;color:var(--muted)}.sum b{color:var(--ink)}
table{width:100%;border-collapse:collapse;font-size:13px}td{padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top;word-break:break-word}td:first-child{color:var(--muted);width:230px}
.chk{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--info);border-radius:8px;padding:8px 12px;margin-bottom:6px}
.chk.ok{border-left-color:var(--ok)}.chk.warn{border-left-color:var(--warn)}.chk.bad{border-left-color:var(--bad)}
.row{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.st{font:700 10px "JetBrains Mono",Consolas,monospace;text-transform:uppercase;min-width:58px}
.ok .st{color:var(--ok)}.warn .st{color:var(--warn)}.bad .st{color:var(--bad)}.info .st{color:var(--info)}
.val{color:var(--muted);flex:1}.cnt{border:1px solid var(--line);border-radius:99px;padding:0 8px;font-size:11px}
.desc{color:var(--muted);margin:4px 0 0 68px;font-size:12px}
ul{margin:6px 0 0 68px;padding:0;list-style:none;font:11px/1.5 "JetBrains Mono",Consolas,monospace;color:var(--muted)}li{padding:2px 0;border-top:1px dashed var(--line);word-break:break-all}
code{display:block;opacity:.65;font-size:10px}.more{font-style:italic}
footer{margin-top:40px;padding-top:14px;border-top:1px solid var(--line);color:var(--muted);font-size:12px;text-align:center}
</style></head><body><div class="wrap">
<header><img class="logo" src="${logo}" alt=""><h1>Astro<span>Devs</span> · Raport strony</h1><div class="meta">${esc(d.url)}<br>${esc(date)}</div></header>
<div class="grid">
<div class="card"><b style="color:${scoreColor(d.overall)}">${d.overall ?? "–"}</b><span>Wynik ogólny</span></div>
${d.sections.map(s => `<div class="card"><b style="color:${scoreColor(s.score)}">${s.score ?? "–"}</b><span>${esc(s.name)}</span></div>`).join("")}
</div>
<div class="sum"><span><b>${d.summary.bad}</b> problemów</span><span><b>${d.summary.warn}</b> ostrzeżeń</span><span><b>${d.summary.ok}</b> zaliczonych</span><span><b>${d.summary.info}</b> informacji</span></div>
${d.topIssues.length ? `<h2>Najważniejsze do poprawy</h2>${d.topIssues.map(c => check({ ...c, label: c.section + ": " + c.label, items: [] })).join("")}` : ""}
${opts.withOverview ? `<h2>Informacje o stronie</h2><table>${d.overview.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>` : ""}
${d.sections.map(s => `<div class="sec"><h2>${esc(s.name)} <span style="color:${scoreColor(s.score)}">${s.score ?? ""}</span></h2>${s.groups.map(([g, cs]) => `<h3>${esc(g)}</h3>${cs.map(check).join("")}`).join("")}</div>`).join("")}
<footer>Wygenerowano przez AstroDevs DevTools · ${esc(date)}</footer>
</div></body></html>`;
}
function buildMd(d, opts) {
  const ic = { ok: "✅", warn: "⚠️", bad: "❌", info: "ℹ️" };
  let s = "# Raport strony – AstroDevs DevTools\n\n**URL:** " + d.url + "  \n**Data:** " + new Date(d.date).toLocaleString("pl-PL") + "\n\n";
  s += "| Kategoria | Wynik |\n|---|---|\n| **Ogólny** | **" + (d.overall ?? "–") + "** |\n" + d.sections.map(x => "| " + x.name + " | " + (x.score ?? "–") + " |").join("\n") + "\n\n";
  s += "Problemy: **" + d.summary.bad + "** · ostrzeżenia: **" + d.summary.warn + "** · zaliczone: **" + d.summary.ok + "**\n\n";
  if (d.topIssues.length) s += "## Najważniejsze do poprawy\n\n" + d.topIssues.map(c => "- ❌ **" + c.section + ": " + c.label + "** – " + c.value).join("\n") + "\n\n";
  if (opts.withOverview) s += "## Informacje o stronie\n\n" + d.overview.map(([k, v]) => "- **" + k + ":** " + String(v).replace(/\n/g, " ")).join("\n") + "\n\n";
  for (const x of d.sections) {
    s += "## " + x.name + " (" + (x.score ?? "–") + ")\n\n";
    for (const [g, cs] of x.groups) {
      s += "### " + g + "\n\n";
      for (const c of cs) {
        s += "- " + ic[c.status] + " **" + c.label + "**" + (c.value ? " – " + c.value : "") + "\n";
        if (opts.withItems) c.items.slice(0, opts.maxItems).forEach(i => s += "  - `" + i.text.replace(/`/g, "'").slice(0, 200) + "`\n");
      }
      s += "\n";
    }
  }
  return s;
}
function buildCsv(d) {
  const q = v => '"' + String(v ?? "").replace(/\s*\r?\n\s*/g, " ").replace(/^(?=\s*[=+\-@\t])/, "'").replace(/"/g, '""') + '"';
  const rows = [["Kategoria", "Grupa", "Status", "Test", "Wartość", "Liczba", "Elementy"]];
  for (const x of d.sections) for (const [g, cs] of x.groups) for (const c of cs)
    rows.push([x.name, g, ST[c.status], c.label, c.value, c.count, c.items.map(i => i.text).join(" | ")]);
  return "﻿" + rows.map(r => r.map(q).join(";")).join("\r\n");
}
function fileBase(d) {
  let host = "strona"; try { host = new URL(d.url).hostname || "strona"; } catch { }
  const t = new Date(d.date), p = n => String(n).padStart(2, "0");
  return "raport-" + host.replace(/[^\w.-]/g, "_") + "-" + t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()) + "-" + p(t.getHours()) + p(t.getMinutes());
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function copyText(text) {
  const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { }
  ta.remove(); return ok;
}
async function makeReport(kind) {
  const btn = $("#reportGo"); btn.disabled = true; btn.textContent = "Generuję…";
  try {
    if ($("#rpRescan").checked) { for (const k in lastResults) delete lastResults[k]; }
    await ensureScanned();
    const opts = { onlyIssues: $("#rpIssues").checked, withItems: $("#rpItems").checked, withOverview: $("#rpOverview").checked, maxItems: 25 };
    const d = reportData(opts), base = fileBase(d);
    if (kind === "html") { download(base + ".html", await buildHtml(d, opts), "text/html"); toast("Pobrano raport HTML"); }
    else if (kind === "pdf") {
      const url = URL.createObjectURL(new Blob([await buildHtml(d, opts)], { type: "text/html" }));
      const w = window.open(url, "_blank");
      toast(w ? "Raport otwarty w nowej karcie – Ctrl+P → Zapisz jako PDF" : "Przeglądarka zablokowała okno – użyj „Pobierz HTML”", 5000);
    }
    else if (kind === "md") { const md = buildMd(d, opts); if (copyText(md)) toast("Skopiowano Markdown do schowka"); else download(base + ".md", md, "text/markdown"); }
    else if (kind === "mdfile") { download(base + ".md", buildMd(d, opts), "text/markdown"); toast("Pobrano raport Markdown"); }
    else if (kind === "json") { const { _checks, ...clean } = d; download(base + ".json", JSON.stringify(clean, null, 2), "application/json"); toast("Pobrano JSON"); }
    else if (kind === "csv") { download(base + ".csv", buildCsv(d), "text/csv"); toast("Pobrano CSV (Excel)"); }
  } catch (e) { toast("Błąd raportu: " + e.message, 4000); }
  btn.disabled = false; btn.textContent = "Generuj";
}
$("#reportGo").onclick = () => makeReport($("#rpFormat").value);

function showUnlock(on) {
  const b = $("#unlock"); b.textContent = "Odblokuj DevTools: " + (on ? "WŁ" : "WYŁ"); b.classList.toggle("on", on);
}
chrome.runtime.sendMessage({ type: "unlock-get" }, r => showUnlock(!!(r && r.on)));
$("#unlock").onclick = () => {
  const on = !$("#unlock").classList.contains("on");
  chrome.runtime.sendMessage({ type: "unlock-set", on }, r => {
    if (!r || r.error) return toast("Błąd: " + (r && r.error));
    showUnlock(r.on);
    toast(r.on ? "Włączone – przeładowuję stronę" : "Wyłączone – przeładowuję stronę");
    chrome.devtools.inspectedWindow.reload({});
  });
};

renderScores();
runInPage(installObservers).catch(() => { });
loadOverview();

let panelPort = null;
function keepPort() {
  try { panelPort = chrome.runtime.connect({ name: "adt-panel-" + chrome.devtools.inspectedWindow.tabId }); } catch { return; }
  panelPort.onDisconnect.addListener(() => { void chrome.runtime.lastError; panelPort = null; setTimeout(keepPort, 500); });
}
keepPort();
setInterval(() => { try { if (panelPort) panelPort.postMessage(1); } catch { } }, 20000);
