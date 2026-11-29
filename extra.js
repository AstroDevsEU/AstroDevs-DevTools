"use strict";
/* =====================================================================
 * AstroDevs DevTools – rozszerzona analiza bezpieczeństwa + raporty.
 * Ładowane po panel.js (korzysta z SCANS, runInPage, scores, NAMES…).
 * Analiza jest PASYWNA: tylko to, co strona już załadowała.
 * ===================================================================== */

const lastResults = {};
for (const k of Object.keys(SCANS)) {
  const f = SCANS[k];
  SCANS[k] = async () => { const g = await f(); lastResults[k] = g; return g; };
}

/* ---------- ruch sieciowy z nagłówkami (z HAR DevTools) ---------- */
const harEntries = [];
const keepHar = e => { harEntries.push(e); if (harEntries.length > 2000) harEntries.shift(); };
chrome.devtools.network.getHAR(h => (h.entries || []).forEach(keepHar));
chrome.devtools.network.onRequestFinished.addListener(keepHar);
chrome.devtools.network.onNavigated.addListener(() => { harEntries.length = 0; for (const k in lastResults) delete lastResults[k]; });

function harChecks(pageUrl) {
  const out = [];
  const origin = new URL(pageUrl).origin;
  const hdr = (e, n) => (e.response.headers.find(h => h.name.toLowerCase() === n) || {}).value;
  const https = pageUrl.startsWith("https:");
  const item = (e, extra) => ({ text: e.request.method + " " + e.response.status + "  " + e.request.url.slice(0, 160) + (extra ? "  —  " + extra : "") });

  if (https) {
    const mixed = harEntries.filter(e => e.request.url.startsWith("http://"));
    out.push(C_("bad", mixed.length, "Żądania http:// (mixed content w ruchu)", mixed.map(e => item(e))));
  }
  const api = harEntries.filter(e => ["xhr", "fetch"].includes(e._resourceType));
  const corsStar = api.filter(e => hdr(e, "access-control-allow-origin") === "*" && hdr(e, "access-control-allow-credentials") === "true");
  out.push(C_("bad", corsStar.length, "API: CORS * razem z credentials", corsStar.map(e => item(e))));
  const reflect = api.filter(e => { const a = hdr(e, "access-control-allow-origin"); return a && a !== "*" && a !== origin && hdr(e, "access-control-allow-credentials") === "true"; });
  out.push(C_("warn", reflect.length, "API: CORS z credentials dla obcego originu", reflect.map(e => item(e, "ACAO: " + hdr(e, "access-control-allow-origin"))), "Sprawdź, czy serwer nie odbija dowolnego nagłówka Origin."));
  const apiNoSniff = api.filter(e => e.request.url.startsWith(origin) && (hdr(e, "x-content-type-options") || "").toLowerCase() !== "nosniff");
  out.push(C_("warn", apiNoSniff.length, "API (własne) bez X-Content-Type-Options", apiNoSniff.map(e => item(e))));
  const apiCache = api.filter(e => e.request.url.startsWith(origin) && e.request.headers.some(h => /^(authorization|cookie)$/i.test(h.name)) && !/no-store|private/i.test(hdr(e, "cache-control") || ""));
  out.push(C_("warn", apiCache.length, "Odpowiedzi z autoryzacją bez Cache-Control: no-store/private", apiCache.map(e => item(e, "cache-control: " + (hdr(e, "cache-control") || "brak")))));
  const tokenUrl = harEntries.