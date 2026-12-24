"use strict";

function pageCollectLinks(o) {
  const map = new Map();
  const add = (raw, e, kind) => {
    let u; try { u = new URL(raw, document.baseURI); } catch { return; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return;
    u.hash = "";
    const ext = u.origin !== location.origin;
    if (ext && !o.ext) return;
    const x = map.get(u.href) || { url: u.href, ext, kind, n: 0, texts: [], sel: sel(e), insecure: u.protocol === "http:" && location.protocol === "https:" };
    x.n++;
    if (x.texts.length < 2) x.texts.push((e.innerText || e.getAttribute("aria-label") || e.getAttribute("alt") || "").trim().slice(0, 50) || "<" + e.tagName.toLowerCase() + ">");
    map.set(u.href, x);
  };
  document.querySelectorAll("a[href]").forEach(a => add(a.getAttribute("href"), a, "link"));
  if (o.res) {
    document.querySelectorAll("img[src]").forEach(e => add(e.currentSrc || e.src, e, "obraz"));
    document.querySelectorAll("script[src]").forEach(e => add(e.src, e, "skrypt"));
    document.querySelectorAll('link[rel="stylesheet"][href], link[rel~="icon"][href]').forEach(e => add(e.href, e, "css/ikona"));
    document.querySelectorAll("source[src], video[src], audio[src], iframe[src]").forEach(e => add(e.src, e, "media"));
  }
  const hrefs = [...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href").trim());
  return {
    links: [...map.values()],
    mailto: hrefs.filter(h => /^mailto:/i.test(h)),
    tel: hrefs.filter(h => /^tel:/i.test(h)),
    jsLinks: hrefs.filter(h => /^javascript:/i.test(h)).length,
    empty: hrefs.filter(h => h === "" || h === "#").length,
  };
}

let linksRunning = false;
$("#linksScan").onclick = async () => {
  const btn = $("#linksScan"), prog = $("#linksProg"), out = $("#linksOut");
  if (linksRunning) { linksRunning = false; return; }
  linksRunning = true; btn.textContent = "Zatrzymaj"; out.innerHTML = "";
  try {
    const d = await runInPage(pageCollectLinks, { ext: $("#linksExt").checked, res: $("#linksRes").checked });
    const res = {};
    const BATCH = 12;
    for (let i = 0; i < d.links.length && linksRunning; i += BATCH) {
      prog.textContent = "Sprawdzam " + Math.min(i + BATCH, d.links.length) + " / " + d.links.length + "…";
      const r = await bg({ type: "check-links", urls: d.links.slice(i, i + BATCH).map(l => l.url) });
      for (const x of r.results) res[x.url] = x;
    }
    const L = d.links.filter(l => res[l.url]);
    const st = l => res[l.url].status;
    const item = (l, info) => ({ sel: l.sel, text: (l.kind !== "link" ? "[" + l.kind + "] " : "") + l.url + "  —  " + info + "  ·  „" + l.texts.join("”, „") + "”" + (l.n > 1 ? "  ×" + l.n : "") });
    const botBlock = l => [401, 403, 429, 999].includes(st(l));
    const broken = L.filter(l => st(l) >= 400 && !botBlock(l));
    const failed = L.filter(l => st(l) === 0);
    const blocked = L.filter(botBlock);
    const redirects = L.filter(l => st(l) > 0 && st(l) < 400 && res[l.url].redirected);
    const slow = L.filter(l => st(l) > 0 && res[l.url].ms > 3000);
    const insecure = L.filter(l => l.insecure);
    const ok = L.filter(l => st(l) >= 200 && st(l) < 300 && !res[l.url].redirected);
    const C = (status, label, value, items, desc) => ({ status, label, value: String(value), items: items.slice(0, 300), count: items.length, desc: desc || "" });

    const groups = [["Wynik: " + L.length + " unikalnych adresów (wewnętrzne " + L.filter(l => !l.ext).length + ", zewnętrzne " + L.filter(l => l.ext).length + ")", [
      C(broken.length ? "bad" : "ok", "Martwe linki (4xx / 5xx)", broken.length, broken.map(l => item(l, "HTTP " + st(l)))),
      C(failed.length ? "bad" : "ok", "Brak odpowiedzi (DNS / timeout / SSL)", failed.length, failed.map(l => item(l, res[l.url].err))),
      C(redirects.length ? "warn" : "ok", "Przekierowania", redirects.length, redirects.map(l => item(l, "→ " + res[l.url].final)), "Lepiej linkować od razu do adresu docelowego, bo każde przekierowanie to dodatkowe opóźnienie i słabsze SEO."),
      C(insecure.length ? "warn" : "ok", "Linki http:// na stronie https", insecure.length, insecure.map(l => item(l, "niezabezpieczony"))),
      C(slow.length ? "warn" : "ok", "Wolne odpowiedzi (> 3 s)", slow.length, slow.map(l => item(l, res[l.url].ms + " ms"))),
      C(blocked.length ? "info" : "ok", "Wymagają logowania lub blokują automaty (401/403/429/999)", blocked.length, blocked.map(l => item(l, "HTTP " + st(l))), "Linki są sprawdzane bez cookies, więc podstrony za logowaniem trafiają tutaj. Np. LinkedIn czy Instagram odrzucają zapytania bez przeglądarki. Zwykle działają, sprawdź je ręcznie."),
      C("info", "Działające (200, bez przekierowania)", ok.length, ok.map(l => item(l, res[l.url].ms + " ms"))),
      C(d.jsLinks ? "warn" : "ok", "Linki javascript:", d.jsLinks, []),
      C(d.empty ? "info" : "ok", "Puste linki / #", d.empty, []),
      C("info", "E-mail / telefon", d.mailto.length + " / " + d.tel.length, [...d.mailto, ...d.tel].map(t => ({ text: t }))),
    ]]];
    renderChecks(out, groups);
    lastResults.links = groups;
    prog.textContent = (linksRunning ? "Gotowe – sprawdzono " : "Zatrzymano po ") + Object.keys(res).length + " adresach";
  } catch (e) { toast("Błąd: " + e.message, 4000); prog.textContent = ""; }
  linksRunning = false; btn.textContent = "Sprawdź wszystkie linki";
};
