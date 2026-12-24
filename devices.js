"use strict";

const TAB_ID = chrome.devtools.inspectedWindow.tabId;
function bg(msg) {
  return new Promise((res, rej) => chrome.runtime.sendMessage(msg, r => {
    if (chrome.runtime.lastError) return rej(new Error(chrome.runtime.lastError.message));
    if (r && r.error) return rej(new Error(r.error));
    res(r);
  }));
}

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
};
const DEVICES = [
  ["Bez emulacji", 0, 0, 1, false, null],
  ["iPhone SE", 375, 667, 2, true, "iphone"],
  ["iPhone 15/16", 393, 852, 3, true, "iphone"],
  ["iPhone 16 Pro Max", 440, 956, 3, true, "iphone"],
  ["Galaxy S24", 360, 780, 3, true, "android"],
  ["Pixel 9", 412, 915, 2.625, true, "android"],
  ["Galaxy Fold", 344, 882, 3, true, "android"],
  ["iPad Mini", 768, 1024, 2, true, "ipad"],
  ["iPad Air", 820, 1180, 2, true, "ipad"],
  ["iPad Pro 13", 1032, 1376, 2, true, "ipad"],
  ["Laptop 1366", 1366, 768, 1, false, null],
  ["MacBook 1440", 1440, 900, 2, false, null],
  ["Full HD", 1920, 1080, 1, false, null],
  ["2K", 2560, 1440, 1, false, null],
];
const NETS = [
  ["Bez limitu", null],
  ["Offline", { offline: true, latency: 0, down: 0, up: 0 }],
  ["Wolne 3G", { latency: 2000, down: 50000, up: 50000 }],
  ["Szybkie 3G", { latency: 563, down: 180000, up: 84375 }],
  ["Wolne 4G", { latency: 150, down: 400000, up: 150000 }],
  ["4G", { latency: 60, down: 1125000, up: 375000 }],
];
const CPUS = [["Bez limitu", 1], ["4× wolniej", 4], ["6× wolniej", 6], ["20× wolniej", 20]];
const emuSel = { dev: 0, net: 0, cpu: 0 };
let emuSupported = true;

function renderChips(boxId, list, key, sub) {
  const box = $(boxId); box.innerHTML = "";
  list.forEach((item, i) => {
    const b = document.createElement("button");
    b.textContent = item[0];
    const s = sub && sub(item);
    if (s) { const sm = document.createElement("small"); sm.textContent = s; b.appendChild(sm); }
    if (emuSel[key] === i) b.classList.add("on");
    b.onclick = () => { emuSel[key] = i; if (key === "dev") fillDevice(); renderAllChips(); };
    box.appendChild(b);
  });
}
function renderAllChips() {
  renderChips("#devList", DEVICES, "dev", d => d[1] ? d[1] + "×" + d[2] : "");
  renderChips("#netList", NETS, "net", n => n[1] && !n[1].offline ? Math.round(n[1].down * 8 / 1000) + " kb/s · " + n[1].latency + " ms" : "");
  renderChips("#cpuList", CPUS, "cpu");
}
function fillDevice() {
  const d = DEVICES[emuSel.dev];
  $("#devW").value = d[1] || ""; $("#devH").value = d[2] || "";
  $("#devDpr").value = d[3]; $("#devTouch").checked = d[4];
}
async function refreshEmuState() {
  try {
    const r = await bg({ type: "emu-state", tabId: TAB_ID });
    emuSupported = r.supported !== false;
    $("#emuState").textContent = !emuSupported ? "Firefox: emulacja CDP niedostępna" : r.active ? "● Emulacja aktywna" : "Emulacja wyłączona";
    $("#emuState").style.color = r.active ? "var(--warn)" : "";
    ["#emuApply", "#emuReset", "#shotView", "#shotFull"].forEach(id => { $(id).disabled = !emuSupported; });
  } catch { }
}

$("#devRotate").onclick = () => { const w = $("#devW").value; $("#devW").value = $("#devH").value; $("#devH").value = w; };

$("#emuApply").onclick = async () => {
  if (!emuSupported) return;
  const preset = DEVICES[emuSel.dev];
  const w = +$("#devW").value, h = +$("#devH").value;
  const touch = $("#devTouch").checked;
  const device = w && h ? { w, h, dpr: +$("#devDpr").value || 1, mobile: touch || !!preset[5], touch, ua: preset[5] ? UA[preset[5]] : null } : null;
  try {
    await bg({ type: "emulate", tabId: TAB_ID, device, net: NETS[emuSel.net][1], cpu: CPUS[emuSel.cpu][1] });
    chrome.devtools.inspectedWindow.reload({ ignoreCache: true });
    const parts = [device ? (preset[1] ? preset[0] : "Własny") + " " + w + "×" + h : "", emuSel.net ? NETS[emuSel.net][0] : "", emuSel.cpu ? "CPU " + CPUS[emuSel.cpu][0] : ""].filter(Boolean);
    toast(parts.length ? "Zastosowano: " + parts.join(" · ") : "Brak emulacji", 3500);
  } catch (e) { toast("Błąd: " + e.message, 5000); }
  refreshEmuState();
};

$("#emuReset").onclick = async () => {
  if (!emuSupported) return;
  emuSel.dev = emuSel.net = emuSel.cpu = 0;
  renderAllChips(); fillDevice();
  try {
    await bg({ type: "emulate", tabId: TAB_ID, device: null, net: null, cpu: 1 });
    chrome.devtools.inspectedWindow.reload({});
    toast("Emulacja wyłączona");
  } catch (e) { toast("Błąd: " + e.message); }
  refreshEmuState();
};

async function takeShot(full) {
  if (!emuSupported) return;
  try {
    toast("Robię zrzut…");
    const r = await bg({ type: "screenshot", tabId: TAB_ID, full });
    let host = "strona"; try { host = new URL(await evalRaw("location.href")).hostname; } catch { }
    const a = document.createElement("a");
    a.href = "data:image/png;base64," + r.data;
    a.download = "zrzut-" + host + "-" + new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".png";
    document.body.appendChild(a); a.click(); a.remove();
    toast("Zapisano zrzut ekranu");
  } catch (e) { toast("Błąd zrzutu: " + e.message, 4000); }
  refreshEmuState();
}
$("#shotView").onclick = () => takeShot(false);
$("#shotFull").onclick = () => takeShot(true);

renderAllChips(); fillDevice(); refreshEmuState();
