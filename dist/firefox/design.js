"use strict";

function mk(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e[k] = v;
    else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : String(k));
  return e;
}

function pageDesign() {
  const hex = c => {
    const m = String(c).match(/[\d.]+/g); if (!m || m.length < 3) return null;
    const [r, g, b, a = 1] = m.map(Number); if (a < 0.05) return null;
    return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, "0")).join("") + (a < 0.99 ? Math.round(a * 255).toString(16).padStart(2, "0") : "");
  };
  const nums = s => (String(s).match(/[\d.]+/g) || [0, 0, 0]).map(Number);
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; const p = nums(c); if ((p.length > 3 ? p[3] : 1) > 0.9) return c; } return "rgb(255, 255, 255)"; };

  const colors = {}, families = {}, styles = {}, pairs = {};
  const addColor = (c, role, e) => {
    const h = hex(c); if (!h) return;
    const o = colors[h] = colors[h] || { n: 0, roles: {}, sel: sel(e) };
    o.n++; o.roles[role] = (o.roles[role] || 0) + 1;
  };
  const els = [...document.body.getElementsByTagName("*")].slice(0, 7000).filter(vis);
  for (const e of els) {
    const c = getComputedStyle(e);
    addColor(c.backgroundColor, "tło", e);
    if (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== "none") addColor(c.borderTopColor, "ramka", e);
    if (e instanceof SVGElement) { if (c.fill !== "none") addColor(c.fill, "svg", e); if (c.stroke !== "none") addColor(c.stroke, "svg", e); }
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    addColor(c.color, "tekst", e);
    const fam = c.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    const F = families[fam] = families[fam] || { n: 0, stack: c.fontFamily, sel: sel(e) }; F.n++;
    const key = [c.fontSize, c.fontWeight, c.lineHeight, fam].join("|");
    const S = styles[key] = styles[key] || { n: 0, size: c.fontSize, weight: c.fontWeight, lh: c.lineHeight, ls: c.letterSpacing, fam, tag: e.tagName.toLowerCase(), sample: e.innerText.trim().slice(0, 40), sel: sel(e) }; S.n++;
    const fg = hex(c.color), bgc = bgOf(e), bgh = hex(bgc);
    if (fg && bgh) {
      const pk = fg + bgh;
      if (!pairs[pk]) { const a = lum(nums(c.color)), b = lum(nums(bgc)); pairs[pk] = { fg, bg: bgh, n: 0, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), sel: sel(e) }; }
      pairs[pk].n++;
    }
  }
  const varNames = new Set();
  for (const s of document.styleSheets) { try { for (const r of s.cssRules) if (r.selectorText && /^(:root|html)\b/.test(r.selectorText)) for (const p of r.style) if (p.startsWith("--")) varNames.add(p); } catch { } }
  const rootCs = getComputedStyle(document.documentElement);
  return {
    colors: Object.entries(colors).sort((a, b) => b[1].n - a[1].n).slice(0, 80),
    families: Object.entries(families).sort((a, b) => b[1].n - a[1].n),
    styles: Object.values(styles).sort((a, b) => parseFloat(b.size) - parseFloat(a.size)).slice(0, 60),
    pairs: Object.values(pairs).sort((a, b) => b.n - a.n).slice(0, 40),
    vars: [...varNames].map(k => [k, rootCs.getPropertyValue(k).trim()]),
    webfonts: [...new Set([...document.fonts].filter(f => f.status === "loaded").map(f => f.family.replace(/["']/g, "") + " " + f.weight))],
  };
}

const toRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
};
const lumOf = rgb => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
const contrast = (a, b) => { const x = lumOf(toRgb(a)), y = lumOf(toRgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const wcag = (r, big) => r >= (big ? 4.5 : 7) ? "AAA" : r >= (big ? 3 : 4.5) ? "AA" : "✖";
const ratioColor = r => r >= 4.5 ? "var(--ok)" : r >= 3 ? "var(--warn)" : "var(--bad)";
function copyVal(v) { if (copyText(v)) toast("Skopiowano " + v); }

$("#paletteScan").onclick = async () => {
  const out = $("#paletteOut");
  out.innerHTML = '<p class="hint">Analizuję…</p>';
  let d;
  try { d = await runInPage(pageDesign); } catch (e) { out.innerHTML = ""; return toast("Błąd: " + e.message, 4000); }
  out.innerHTML = "";

  out.append(mk("h2", {}, "Kolory (" + d.colors.length + ")"));
  const grid = mk("div", { class: "swatches" });
  for (const [h, o] of d.colors) {
    const roles = Object.entries(o.roles).sort((a, b) => b[1] - a[1]).map(([r, n]) => r + " " + n).join(", ");
    grid.append(mk("div", { class: "sw", title: "Klik: kopiuj · Shift+klik: pokaż na stronie", onclick: e => e.shiftKey ? highlight(o.sel) : copyVal(h) },
      mk("div", { class: "c", style: "background:" + h }),
      mk("div", { class: "t" }, h, mk("span", {}, o.n + "× · " + roles))));
  }
  out.append(grid);

  if (d.vars.length) {
    out.append(mk("h2", {}, "Zmienne CSS z :root (" + d.vars.length + ")"));
    const t = mk("table", { class: "data" });
    for (const [k, v] of d.vars) {
      const isColor = /^(#|rgb|hsl|oklch|oklab|lab|lch|color\()/i.test(v);
      t.append(mk("tr", { style: "cursor:pointer", onclick: () => copyVal("var(" + k + ")") },
        mk("td", { class: "nb" }, isColor ? mk("i", { style: "display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:6px;vertical-align:middle;border:1px solid var(--line);background:" + v }) : null, k),
        mk("td", {}, v)));
    }
    out.append(t);
  }

  out.append(mk("h2", {}, "Pary tekst / tło i kontrast WCAG"));
  const pt = mk("table", { class: "data" }, mk("tr", {}, ...["Podgląd", "Tekst", "Tło", "Kontrast", "Zwykły", "Duży", "Użyć"].map(h => mk("th", {}, h))));
  for (const p of d.pairs) {
    pt.append(mk("tr", { style: "cursor:pointer", onclick: () => highlight(p.sel) },
      mk("td", {}, mk("span", { class: "pair", style: "color:" + p.fg + ";background:" + p.bg }, "Aa Tekst")),
      mk("td", {}, p.fg), mk("td", {}, p.bg),
      mk("td", { style: "color:" + ratioColor(p.ratio) }, p.ratio.toFixed(2) + ":1"),
      mk("td", {}, wcag(p.ratio, false)), mk("td", {}, wcag(p.ratio, true)), mk("td", {}, p.n)));
  }
  out.append(pt);

  out.append(mk("h2", {}, "Rodziny fontów"));
  const ft = mk("table", { class: "data" });
  for (const [f, o] of d.families) ft.append(mk("tr", { style: "cursor:pointer", onclick: () => highlight(o.sel) },
    mk("td", { class: "nb", style: "font-size:14px;font-family:" + o.stack.replace(/"/g, "'") }, f), mk("td", {}, o.n + " elementów"), mk("td", {}, o.stack)));
  out.append(ft);
  if (d.webfonts.length) out.append(mk("p", { class: "hint" }, "Załadowane webfonty: " + d.webfonts.join(", ")));

  out.append(mk("h2", {}, "Style typografii (" + d.styles.length + ")"));
  const st = mk("table", { class: "data" }, mk("tr", {}, ...["Rozmiar", "Waga", "Interlinia", "Odstęp liter", "Font", "Tag", "Przykład", "×"].map(h => mk("th", {}, h))));
  for (const s of d.styles) st.append(mk("tr", { style: "cursor:pointer", onclick: () => highlight(s.sel) },
    mk("td", { class: "nb" }, s.size), mk("td", {}, s.weight), mk("td", {}, s.lh), mk("td", {}, s.ls), mk("td", { class: "nb" }, s.fam), mk("td", {}, s.tag), mk("td", {}, s.sample), mk("td", {}, s.n)));
  out.append(st);
  const sizes = new Set(d.styles.map(s => s.size)).size;
  out.append(mk("p", { class: "hint" }, sizes + " różnych rozmiarów fontu, " + d.families.length + " rodzin." + (sizes > 12 ? " To dużo, warto ujednolicić skalę typograficzną." : "")));
};

$("#eyedrop").onclick = async () => {
  if (!window.EyeDropper) return toast("Przeglądarka nie obsługuje pipety (EyeDropper API)");
  let picked;
  try { picked = await new EyeDropper().open(); } catch { return; }
  let h = picked.sRGBHex;
  if (!h.startsWith("#")) h = "#" + (h.match(/\d+/g) || []).slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("");
  const rgb = toRgb(h), hsl = toHsl(rgb);
  const box = $("#eyeOut"); box.innerHTML = "";
  const btn = v => mk("button", { title: "kopiuj", onclick: () => copyVal(v) }, v);
  box.append(mk("i", { style: "background:" + h }), btn(h), btn("rgb(" + rgb.join(", ") + ")"), btn("hsl(" + hsl[0] + " " + hsl[1] + "% " + hsl[2] + "%)"),
    mk("span", { class: "hint" }, "na białym " + contrast(h, "#ffffff").toFixed(2) + ":1 · na czarnym " + contrast(h, "#000000").toFixed(2) + ":1"));
  copyVal(h);
};
