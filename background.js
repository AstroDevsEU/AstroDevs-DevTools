const UNLOCK_ID = "adt-unlock";

async function setUnlock(on) {
  const reg = await chrome.scripting.getRegisteredContentScripts({ ids: [UNLOCK_ID] });
  if (on && !reg.length) {
    await chrome.scripting.registerContentScripts([{
      id: UNLOCK_ID, js: ["unlock.js"], matches: ["<all_urls>"],
      runAt: "document_start", world: "MAIN", allFrames: true, persistAcrossSessions: true,
    }]);
  } else if (!on && reg.length) {
    await chrome.scripting.unregisterContentScripts({ ids: [UNLOCK_ID] });
  }
  await chrome.storage.local.set({ unlock: on });
  return on;
}
chrome.runtime.onInstalled.addListener(async () => {
  const { unlock } = await chrome.storage.local.get("unlock");
  await setUnlock(unlock !== false);
});

const S = {};
const HAS_DEBUGGER = !!chrome.debugger;
const send = (tabId, method, params) => chrome.debugger.sendCommand({ tabId }, method, params || {});
async function attach(tabId) {
  if (!HAS_DEBUGGER) throw new Error("Firefox nie udostępnia API chrome.debugger. Emulacja CDP, zrzuty ekranu i pomiar pokrycia CSS/JS są dostępne w Chrome/Brave/Edge.");
  if (S[tabId]) return S[tabId];
  await chrome.debugger.attach({ tabId }, "1.3");
  S[tabId] = { emu: false, cov: false, sheets: {}, scripts: {} };
  return S[tabId];
}
async function maybeDetach(tabId) {
  const s = S[tabId];
  if (s && !s.emu && !s.cov) { delete S[tabId]; try { await chrome.debugger.detach({ tabId }); } catch { } }
}
if (HAS_DEBUGGER) {
  chrome.debugger.onDetach.addListener(src => { delete S[src.tabId]; });
  chrome.debugger.onEvent.addListener((src, method, p) => {
    const s = S[src.tabId]; if (!s) return;
    if (method === "CSS.styleSheetAdded") s.sheets[p.header.styleSheetId] = { url: p.header.sourceURL || (p.header.isInline ? "(inline <style>)" : "(css)"), length: p.header.length };
    if (method === "Debugger.scriptParsed") s.scripts[p.scriptId] = { url: p.url || "(inline/eval)", length: p.length || (p.endOffset || 0) };
  });
}

async function emulate({ tabId, device, net, cpu }) {
  const s = await attach(tabId);
  if (device) {
    await send(tabId, "Emulation.setDeviceMetricsOverride", { width: device.w, height: device.h, deviceScaleFactor: device.dpr, mobile: !!device.mobile, screenOrientation: { type: device.w > device.h ? "landscapePrimary" : "portraitPrimary", angle: device.w > device.h ? 90 : 0 } });
    await send(tabId, "Emulation.setTouchEmulationEnabled", { enabled: !!device.touch, maxTouchPoints: device.touch ? 5 : 1 });
    await send(tabId, "Emulation.setEmitTouchEventsForMouse", { enabled: !!device.touch, configuration: "mobile" });
    await send(tabId, "Network.setUserAgentOverride", { userAgent: device.ua || navigator.userAgent });
  } else {
    await send(tabId, "Emulation.clearDeviceMetricsOverride");
    await send(tabId, "Emulation.setTouchEmulationEnabled", { enabled: false });
    await send(tabId, "Emulation.setEmitTouchEventsForMouse", { enabled: false });
    await send(tabId, "Network.setUserAgentOverride", { userAgent: navigator.userAgent });
  }
  await send(tabId, "Network.enable");
  await send(tabId, "Network.emulateNetworkConditions", net
    ? { offline: !!net.offline, latency: net.latency, downloadThroughput: net.down, uploadThroughput: net.up }
    : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send(tabId, "Emulation.setCPUThrottlingRate", { rate: cpu || 1 });
  s.emu = !!(device || net || (cpu && cpu > 1));
  if (!s.emu) await maybeDetach(tabId);
  return { active: s.emu };
}

async function coverageStart({ tabId, reload }) {
  const s = await attach(tabId);
  s.sheets = {}; s.scripts = {};
  await send(tabId, "DOM.enable");
  await send(tabId, "CSS.enable");
  await send(tabId, "Debugger.enable");
  await send(tabId, "Debugger.setSkipAllPauses", { skip: true });
  await send(tabId, "Profiler.enable");
  await send(tabId, "Profiler.startPreciseCoverage", { callCount: false, detailed: true });
  await send(tabId, "CSS.startRuleUsageTracking");
  s.cov = true;
  if (reload) await send(tabId, "Page.reload", { ignoreCache: true });
  return { ok: true };
}
async function coverageStop({ tabId }) {
  const s = S[tabId];
  if (!s || !s.cov) throw new Error("Pomiar nie jest uruchomiony");
  const css = await send(tabId, "CSS.stopRuleUsageTracking");
  const js = await send(tabId, "Profiler.takePreciseCoverage");
  await send(tabId, "Profiler.stopPreciseCoverage");
  const files = {};
  const addFile = (url, type, total, used) => {
    const k = type + "|" + url; const f = files[k] = files[k] || { url, type, total: 0, used: 0 };
    f.total += total; f.used += used;
  };
  for (const sc of js.result || []) {
    const meta = s.scripts[sc.scriptId]; if (!meta || !meta.length) continue;
    if (/^(chrome-extension|extensions::|devtools):/.test(meta.url)) continue;
    const len = meta.length, used = new Uint8Array(len);
    for (const fn of sc.functions) for (const r of fn.ranges) used.fill(r.count > 0 ? 1 : 0, r.startOffset, Math.min(r.endOffset, len));
    let u = 0; for (let i = 0; i < len; i++) u += used[i];
    addFile(meta.url, "JS", len, u);
  }
  const usedBy = {};
  for (const r of css.ruleUsage || []) if (r.used) usedBy[r.styleSheetId] = (usedBy[r.styleSheetId] || 0) + (r.endOffset - r.startOffset);
  const unusedRules = {};
  for (const r of css.ruleUsage || []) if (!r.used) (unusedRules[r.styleSheetId] = unusedRules[r.styleSheetId] || []).push(r);
  const samples = {};
  for (const [id, meta] of Object.entries(s.sheets)) {
    if (!meta.length) continue;
    addFile(meta.url, "CSS", meta.length, Math.min(meta.length, usedBy[id] || 0));
    if (unusedRules[id] && Object.keys(samples).length < 15) {
      try {
        const { text } = await send(tabId, "CSS.getStyleSheetText", { styleSheetId: id });
        samples[meta.url] = (samples[meta.url] || []).concat(unusedRules[id].slice(0, 40).map(r => text.slice(r.startOffset, r.endOffset).split("{")[0].trim().slice(0, 120)).filter(Boolean));
      } catch { }
    }
  }
  for (const m of ["Profiler.disable", "Debugger.disable", "CSS.disable"]) { try { await send(tabId, m); } catch { } }
  s.cov = false;
  await maybeDetach(tabId);
  return { files: Object.values(files), samples };
}
async function screenshot({ tabId, full }) {
  await attach(tabId);
  const s = S[tabId]; const wasCov = s.cov, wasEmu = s.emu;
  s.cov = true;
  try {
    const r = await send(tabId, "Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, fromSurface: true });
    return { data: r.data };
  } finally { s.cov = wasCov; s.emu = wasEmu; await maybeDetach(tabId); }
}

async function checkUrl(u) {
  const t0 = Date.now(); const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000);
  try {
    let r = await fetch(u, { method: "HEAD", redirect: "follow", credentials: "omit", cache: "no-store", signal: ctl.signal });
    if ([400, 403, 404, 405, 429, 501].includes(r.status)) r = await fetch(u, { method: "GET", redirect: "follow", credentials: "omit", cache: "no-store", signal: ctl.signal });
    return { url: u, status: r.status, final: r.url, redirected: r.redirected || (r.url && r.url.replace(/\/$/, "") !== u.replace(/#.*$/, "").replace(/\/$/, "")), ms: Date.now() - t0 };
  } catch (e) {
    return { url: u, status: 0, err: e.name === "AbortError" ? "timeout (12 s)" : String(e.message || e), ms: Date.now() - t0 };
  } finally { clearTimeout(tm); }
}
async function checkLinks(urls) {
  const out = []; const q = [...urls];
  await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) out.push(await checkUrl(q.shift())); }));
  return out;
}

const handlers = {
  "cookies": m => chrome.cookies.getAll({ url: m.url }).then(c => ({ cookies: c })),
  "cookies-set": m => chrome.cookies.set(m.details).then(c => ({ cookie: c })),
  "cookies-remove": m => chrome.cookies.remove({ url: m.url, name: m.name, storeId: m.storeId }).then(() => ({ ok: true })),
  "cookies-clear": async m => { const c = await chrome.cookies.getAll({ url: m.url }); for (const x of c) await chrome.cookies.remove({ url: (x.secure ? "https://" : "http://") + x.domain.replace(/^\./, "") + x.path, name: x.name, storeId: x.storeId }); return { removed: c.length }; },
  "unlock-get": () => chrome.storage.local.get("unlock").then(s => ({ on: s.unlock !== false })),
  "unlock-set": m => setUnlock(!!m.on).then(on => ({ on })),
  "emulate": m => emulate(m),
  "emu-state": m => Promise.resolve({ active: !!(S[m.tabId] && S[m.tabId].emu), cov: !!(S[m.tabId] && S[m.tabId].cov), supported: HAS_DEBUGGER }),
  "coverage-start": m => coverageStart(m),
  "coverage-stop": m => coverageStop(m),
  "screenshot": m => screenshot(m),
  "check-links": m => checkLinks(m.urls).then(results => ({ results })),
};
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  const h = msg && handlers[msg.type];
  if (!h) return;
  Promise.resolve().then(() => h(msg)).then(send).catch(e => send({ error: String(e && e.message || e) }));
  return true;
});

function cleanupPage() {
  for (const id of ["__adt_taborder", "__adt_grid"]) { const e = document.getElementById(id); if (e) e.remove(); }
  try { if (window.__adtMeasure) window.__adtMeasure.off(); } catch { }
  try { if (window.__adtFps) window.__adtFps.run = false; } catch { }
  try { if (window.__adtFocusTrack) window.__adtFocusTrack.off(); } catch { }
  delete window.__adtR;
}
chrome.runtime.onConnect.addListener(port => {
  const m = /^adt-panel-(\d+)$/.exec(port.name);
  if (!m) return;
  const tabId = +m[1];
  port.onDisconnect.addListener(async () => {
    try { await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, world: "MAIN", func: cleanupPage }); } catch { }
    if (S[tabId]) { S[tabId].emu = S[tabId].cov = false; if (HAS_DEBUGGER) await maybeDetach(tabId); }
  });
});
