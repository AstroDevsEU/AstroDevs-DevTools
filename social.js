"use strict";

function pageShareMeta() {
  const meta = n => { const e = document.querySelector('meta[property="' + n + '"], meta[name="' + n + '"]'); return e ? e.content.trim() : ""; };
  const abs = u => { try { return u ? new URL(u, location.href).href : ""; } catch { return u; } };
  const icon = document.querySelector('link[rel~="icon"], link[rel="apple-touch-icon"]');
  return {
    url: location.href, host: location.hostname.replace(/^www\./, ""), path: location.pathname,
    title: document.title.trim(), desc: meta("description"),
    ogTitle: meta("og:title"), ogDesc: meta("og:description"), ogImage: abs(meta("og:image") || meta("og:image:secure_url")),
    ogImageAlt: meta("og:image:alt"), ogUrl: meta("og:url"), ogSite: meta("og:site_name"), ogType: meta("og:type"),
    twCard: meta("twitter:card"), twTitle: meta("twitter:title"), twDesc: meta("twitter:description"), twImage: abs(meta("twitter:image")),
    theme: meta("theme-color"), icon: icon ? icon.href : location.origin + "/favicon.ico",
  };
}

const loadImg = src => new Promise(res => {
  if (!src) return res(null);
  const i = new Image();
  i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight });
  i.onerror = () => res({ err: true });
  i.src = src;
});
const trim = (s, n) => s && s.length > n ? s.slice(0, n - 1) + "…" : (s || "");
const bgUrl = u => u ? "background-image:url(\"" + u.replace(/["\\\s]/g, encodeURIComponent) + "\")" : "";

$("#socialScan").onclick = async () => {
  const out = $("#socialOut"), checksBox = $("#socialChecks");
  out.innerHTML = '<p class="hint">Wczytuję…</p>';
  let d;
  try { d = await runInPage(pageShareMeta); } catch (e) { out.innerHTML = ""; return toast("Błąd: " + e.message, 4000); }

  const title = d.ogTitle || d.title, desc = d.ogDesc || d.desc, img = d.ogImage || d.twImage;
  const twTitle = d.twTitle || title, twDesc = d.twDesc || desc, twImg = d.twImage || img;
  const im = await loadImg(img);
  const C = (status, label, value, info) => ({ status, label, value, items: [], count: 0, desc: info || "" });
  const ratio = im && !im.err ? im.w / im.h : 0;
  renderChecks(checksBox, [["Meta tagi udostępniania", [
    C(d.ogTitle ? "ok" : "bad", "og:title", d.ogTitle || "brak – serwisy wezmą <title>"),
    C(d.ogDesc ? "ok" : "warn", "og:description", d.ogDesc || "brak"),
    C(!img ? "bad" : im.err ? "bad" : (im.w < 600 || im.h < 315) ? "warn" : "ok", "og:image",
      !img ? "brak – link bez obrazka" : im.err ? "nie da się załadować: " + img : im.w + "×" + im.h + " px · " + img,
      "Zalecane 1200×630 px (1,91:1), JPG lub PNG poniżej 5 MB, pełny adres https://"),
    C(!ratio ? "info" : Math.abs(ratio - 1.91) > 0.25 ? "warn" : "ok", "Proporcje obrazka", ratio ? ratio.toFixed(2) + ":1 (zalecane 1,91:1)" : "–"),
    C(d.ogUrl ? "ok" : "warn", "og:url", d.ogUrl || "brak"),
    C(d.ogImageAlt ? "ok" : "info", "og:image:alt", d.ogImageAlt || "brak"),
    C(d.twCard ? "ok" : "warn", "twitter:card", d.twCard || "brak – X pokaże mały podgląd", "summary_large_image daje duży obrazek."),
    C(d.title.length > 60 ? "warn" : d.title ? "ok" : "bad", "Długość tytułu", d.title.length + " znaków (Google tnie ok. 60)"),
    C(!d.desc ? "bad" : d.desc.length > 160 ? "warn" : "ok", "Długość opisu", d.desc.length + " znaków (Google ok. 155–160)"),
    C(d.theme ? "ok" : "info", "theme-color", d.theme || "brak (kolor paska w Discordzie i na telefonie)"),
  ]]]);

  const crumbs = d.host + (d.path !== "/" ? " › " + d.path.split("/").filter(Boolean).join(" › ") : "");
  const card = (name, body) => mk("div", { class: "sp" }, mk("h3", {}, name), body);
  const large = d.twCard === "summary_large_image";
  out.innerHTML = "";
  out.append(
    card("Google", mk("div", { class: "sp-google" },
      mk("div", { class: "u" }, mk("img", { src: d.icon, alt: "" }), mk("div", {}, mk("div", { style: "color:#202124;font-size:14px" }, d.ogSite || d.host), mk("div", {}, trim(crumbs, 60)))),
      mk("div", { class: "ti" }, trim(d.title, 60)),
      mk("div", { class: "d clamp2" }, trim(d.desc || "Brak opisu – Google weźmie fragment treści strony.", 160)))),
    card("Facebook / Messenger", mk("div", { class: "sp-fb" },
      img ? mk("div", { class: "img", style: bgUrl(img) }) : null,
      mk("div", { class: "b" }, mk("div", { class: "dom" }, d.host), mk("div", { class: "ti clamp2" }, title), mk("div", { class: "d clamp1" }, desc)))),
    card("X (Twitter) – " + (d.twCard || "summary"), large
      ? mk("div", {}, mk("div", { class: "sp-x" }, mk("div", { class: "img", style: bgUrl(twImg) }), mk("div", { class: "cap" }, trim(twTitle, 70))), mk("div", { class: "after" }, "Z " + d.host))
      : mk("div", { class: "sp-x small" }, mk("div", { class: "img", style: bgUrl(twImg) }),
          mk("div", { class: "b" }, mk("div", { class: "dom" }, d.host), mk("div", { class: "clamp1" }, twTitle), mk("div", { class: "d clamp2" }, twDesc)))),
    card("LinkedIn", mk("div", { class: "sp-li" },
      img ? mk("div", { class: "img", style: bgUrl(img) }) : null,
      mk("div", { class: "b" }, mk("div", { class: "ti clamp2" }, title), mk("div", { class: "dom" }, d.host)))),
    card("Discord", mk("div", { class: "sp-dc", style: d.theme && CSS.supports("color", d.theme) ? "border-left-color:" + d.theme : "" },
      mk("div", { class: "site" }, d.ogSite || d.host), mk("div", { class: "ti" }, trim(title, 256)), mk("div", { class: "d clamp2" }, trim(desc, 350)),
      img ? mk("div", { class: "img", style: bgUrl(img) }) : null)),
    card("Odśwież cache w serwisach", mk("div", { class: "card-box" },
      ...[["Facebook Sharing Debugger", "https://developers.facebook.com/tools/debug/?q="],
          ["LinkedIn Post Inspector", "https://www.linkedin.com/post-inspector/inspect/"],
          ["Google Rich Results Test", "https://search.google.com/test/rich-results?url="]]
        .map(([n, u]) => mk("div", { style: "margin:4px 0" }, mk("a", { href: u + encodeURIComponent(d.url), target: "_blank", style: "color:var(--fg)" }, n + " ↗")))))
  );
};
