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
  pending[tabId] = pending[tabId] || chrome.debugger.attach({ tabId }, "1.3")
    .then(() => { S[tabId] = { emu: false, busy: 0 }; })
    .finally(() => { delete pending[tabId]; });
  await pending[tabId];
  return S[tabId];
}
async function release(tabId) {
  const s = S[tabId];
  if (s && !s.emu && s.busy <= 0) { delete S[tabId]; try { await chrome.debugger.detach({ tabId }); } catch { } }
}
async function hold(tabId, fn) {
  const s = await attach(tabId);
  s.busy++;
  try { return await fn(s); } finally { s.busy--; await release(tabId); }
}
if (HAS_DEBUGGER) {
  chrome.debugger.onDetach.addListener(src => { delete S[src.tabId]; });
  chrome.debugger.onEvent.addListener((src, method, p) => {
    const s = S[src.tabId]; if (!s) return;
    if (method === "CSS.styleSheetAdded") s.sheets[p.header.styleSheetId] = { url: p.header.sourceURL || (p.header.isInline ? "(inline <style>)" : "(css)"), length: p.header.length };
    if (method === "Debugger.scriptParsed") s.scripts[p.scriptId] = { url: p.url || "(inline/eval)", length: p.length || (p.endOffset || 0) };
  });
}

const emulate = ({ tabId, device, net, cpu }) => hold(tabId, async s => {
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
  return { active: s.emu };
});

async function focusEmu({ tabId, on }) {
  if (on) {
    const s = await attach(tabId);
    s.busy++;
    try { await send(tabId, "Emulation.setFocusEmulationEnabled", { enabled: true }); }
    catch (e) { s.busy--; await release(tabId); throw e; }
  } else if (S[tabId]) {
    const s = S[tabId];
    try { await send(tabId, "Emulation.setFocusEmulationEnabled", { enabled: false }); }
    finally { s.busy--; await release(tabId); }
  }
  return { ok: true };
}
const screenshot = ({ tabId, full }) => hold(tabId, async () => {
  const r = await send(tabId, "Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, fromSurface: true });
  return { data: r.data };
});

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
  const e = document.getElementById("__adt_taborder"); if (e) e.remove();
  try { if (window.__adtFps) window.__adtFps.run = false; } catch { }
  delete window.__adtR;
}
chrome.runtime.onConnect.addListener(port => {
  const m = /^adt-panel-(\d+)$/.exec(port.name);
  if (!m) return;
  const tabId = +m[1];
  port.onMessage.addListener(() => { });
  port.onDisconnect.addListener(async () => {
    try { await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, world: "MAIN", func: cleanupPage }); } catch { }
    if (S[tabId]) { S[tabId].emu = S[tabId].cov = false; if (HAS_DEBUGGER) await maybeDetach(tabId); }
  });
});
