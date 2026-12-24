<p align="center">
  <img src="docs/banner.png" alt="AstroDevs DevTools" width="100%">
</p>

<p align="center">
  <img src="docs/emotes/flag_gb.png" height="16" alt=""> <b>English</b> &nbsp;·&nbsp; <a href="README.pl.md"><img src="docs/emotes/flag_pl.png" height="16" alt=""> Polski</a>
</p>

<p align="center">
  <b>Your own F12 tab for website audits: performance, accessibility, security, SEO and client-ready reports.</b><br>
  Extension for Firefox, Brave, Chrome and Edge · Manifest V3 · no server, no data collection
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-ffffff?style=flat-square&labelColor=111111" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Firefox%20·%20Brave%20·%20Chrome%20·%20Edge-supported-ffffff?style=flat-square&labelColor=111111" alt="Browsers">
  <img src="https://img.shields.io/badge/license-MIT-ffffff?style=flat-square&labelColor=111111" alt="MIT">
  <img src="https://img.shields.io/badge/dependencies-0-ffffff?style=flat-square&labelColor=111111" alt="Zero dependencies">
</p>

---

![Overview](docs/screenshots/01-overview.png)

## <img src="docs/emotes/rocket.png" height="28" align="top" alt=""> Features

| | Tab | What it checks |
|:-:|---|---|
| <img src="docs/emotes/stats.png" height="24" alt=""> | **Overview** | 0–100 score per category, detected stack (Next, React, Vue, Astro, WordPress, Tailwind…), load timings, DOM size |
| <img src="docs/emotes/bolt.png" height="24" alt=""> | **Performance** | Live FPS and screen refresh rate, Web Vitals (LCP, CLS, INP, FCP, TTFB), long tasks, heavy images, render-blocking scripts |
| <img src="docs/emotes/phone.png" height="24" alt=""> | **Responsiveness** | Meta viewport, CSS breakpoints, horizontal scroll, tiny text, tap targets < 24 / 44 px, hover-only content |
| <img src="docs/emotes/eye.png" height="24" alt=""> | **Focus & accessibility** | Focus visibility on every control, outline contrast, obscured focus, on-page Tab order, labels, alt text, WCAG contrast |
| <img src="docs/emotes/shield.png" height="24" alt=""> | **Security** | Headers (CSP, HSTS…), cookie flags, libraries with known CVEs, secrets and DOM XSS in JS, CSRF, open redirects, optional exposed-files test |
| <img src="docs/emotes/search.png" height="24" alt=""> | **SEO** | Title, description, H1, canonical, Open Graph, JSON-LD, empty links |
| <img src="docs/emotes/wifi.png" height="24" alt=""> | **Network** | Live request list with filters and errors |
| <img src="docs/emotes/laptop.png" height="24" alt=""> | **Devices** | Phone and tablet emulation, slow network (3G / 4G / offline), CPU throttling, full-page screenshots |
| <img src="docs/emotes/link.png" height="24" alt=""> | **Links** | Broken links, redirects, timeouts, `http://` on HTTPS pages |
| <img src="docs/emotes/palette.png" height="24" alt=""> | **Colors & fonts** | Page palette, CSS variables, text/background contrast, typography, eyedropper |
| <img src="docs/emotes/send.png" height="24" alt=""> | **Sharing** | Link previews for Google, Facebook, X, LinkedIn and Discord |
| <img src="docs/emotes/receipt.png" height="24" alt=""> | **Report** | HTML in AstroDevs style, PDF, Markdown, CSV and JSON |

Every finding is clickable: it gets highlighted on the page and opened in the Elements panel.

## <img src="docs/emotes/package.png" height="28" align="top" alt=""> Installation

The extension is not in the Chrome Web Store yet, so you install it from source:

```bash
git clone https://github.com/AstroDevsEU/AstroDevs-DevTools.git
```

<table>
  <tr>
    <td width="25%" valign="top"><img src="docs/emotes/step-1.png" height="40" alt=""><br><sub>01</sub><br><b>Open extensions</b><br><sub><code>brave://extensions</code>, <code>chrome://extensions</code> or <code>edge://extensions</code></sub></td>
    <td width="25%" valign="top"><img src="docs/emotes/step-2.png" height="40" alt=""><br><sub>02</sub><br><b>Developer mode</b><br><sub>Toggle it on in the top-right corner.</sub></td>
    <td width="25%" valign="top"><img src="docs/emotes/step-3.png" height="40" alt=""><br><sub>03</sub><br><b>Load unpacked</b><br><sub>Select the <code>AstroDevs-DevTools</code> folder.</sub></td>
    <td width="25%" valign="top"><img src="docs/emotes/step-4.png" height="40" alt=""><br><sub>04</sub><br><b>Press F12</b><br><sub>Open the <b>AstroDevs DevTools</b> tab (sometimes hidden under <code>»</code>).</sub></td>
  </tr>
</table>

To update: `git pull`, click ↻ on the extension card and reopen F12.

### Firefox

Firefox does not implement Chrome's `debugger` API. Page scans, audits, link checks, reports and DevTools unlock work; device/network/CPU emulation, screenshots and CSS/JS coverage require Chrome, Brave or Edge.

1. Run `./build-firefox.ps1` in PowerShell from the project folder.
2. Open `about:debugging#/runtime/this-firefox` and click **Load Temporary Add-on…**.
3. Select `dist/firefox/manifest.json`, then open DevTools with F12.

This temporary add-on must be loaded again after restarting Firefox.

#### Publish on addons.mozilla.org

Build the upload package from the project folder in PowerShell:

```powershell
.\build-firefox.ps1
```

The script creates `dist/AstroDevs-DevTools-Firefox-1.2.0.zip`. Sign in to the [AMO Developer Hub](https://addons.mozilla.org/developers/), choose **Submit a New Add-on** → **On this site**, and upload that ZIP. Complete the listing details and submit it for review. Firefox emulation features that rely on Chrome's `debugger` API are unavailable; mention this in **Notes for Reviewers**. The build is checked with `web-ext lint`; its current warnings cover unsupported debugger APIs and a dynamic `innerHTML` assignment.

## <img src="docs/emotes/camera.png" height="28" align="top" alt=""> Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/02-perf.png" alt="Performance"><br><sub><b>Performance</b>: live FPS and Web Vitals</sub></td>
    <td width="50%"><img src="docs/screenshots/03-a11y.png" alt="Focus and accessibility"><br><sub><b>Focus &amp; accessibility</b>: every control tested</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/04-sec.png" alt="Security"><br><sub><b>Security</b>: headers, cookies, JavaScript</sub></td>
    <td><img src="docs/screenshots/05-design.png" alt="Colors and fonts"><br><sub><b>Colors &amp; fonts</b>: palette and contrast</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-social.png" alt="Sharing"><br><sub><b>Sharing</b>: previews across platforms</sub></td>
    <td><img src="docs/screenshots/07-device.png" alt="Devices"><br><sub><b>Devices</b>: phones, network and CPU</sub></td>
  </tr>
</table>

### <img src="docs/emotes/receipt.png" height="22" align="top" alt=""> Client report

![Report](docs/screenshots/08-report.png)

The HTML report is a single self-contained file with your scores and findings. It switches to a light theme automatically when printed or saved as PDF.

> The interface and reports are currently in Polish. An English UI is planned.

## <img src="docs/emotes/key.png" height="28" align="top" alt=""> Permissions

The extension asks for broad permissions, so here is exactly why each one is needed:

| Permission | Why |
|---|---|
| `<all_urls>` | analyse any page, check links without CORS restrictions |
| `cookies` | check Secure / HttpOnly / SameSite flags, including cookies hidden from JavaScript |
| `debugger` | device, network and CPU emulation, screenshots, page focus during the focus test (Brave shows a yellow bar while active) |
| `scripting` | DevTools unlock on sites that block it, cleaning up overlays after F12 is closed |
| `storage` | remember settings |

<img src="docs/emotes/shield.png" height="18" alt=""> **Nothing is ever sent anywhere.** No server, no analytics, no telemetry. All the code is in this repository.

## <img src="docs/emotes/unlock.png" height="28" align="top" alt=""> DevTools unlock

Some sites block F12 with `debugger` loops, captured shortcuts, disabled right-click or DevTools detection. The **Unlock DevTools** toggle (on by default) neutralises these tricks so you can inspect the page normally. **Shift + right-click** always opens the browser menu, even if the site has its own. It only runs in your own browser and changes nothing on the server.

## <img src="docs/emotes/warning.png" height="28" align="top" alt=""> Responsible use

The **exposed-files test** in the Security tab is active: it sends about 50 GET requests to the audited server (`.git`, `.env`, backups, admin panels). Run it only on your own sites or with the owner's permission. All other checks are passive and only analyse what the page has already loaded.

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## <img src="docs/emotes/folder.png" height="28" align="top" alt=""> Project structure

```
manifest.json     extension config (MV3)
devtools.*        registers the F12 tab
panel.html/css    panel UI
panel.js          scans, reports, focus, FPS, network
devices.js        device, network and CPU emulation
links.js          link checker
design.js         colors, fonts, eyedropper
social.js         sharing previews
background.js     service worker: cookies, debugger (CDP), links, cleanup
unlock.js         DevTools unlock
icons/            AstroDevs logo
docs/             banner, emotes and screenshots
```

No bundler and no dependencies: edit the files, click ↻ in `brave://extensions` and you're done.

## <img src="docs/emotes/gavel.png" height="28" align="top" alt=""> License

Code is [MIT](LICENSE) licensed. The **AstroDevs** name, the "AD" mark, logos, banners and pixel emotes are **not** covered and must be removed or replaced in forks.

---

<p align="center">
  <img src="icons/mark.png" height="36" alt="AstroDevs"><br>
  <sub>Made by <a href="https://astrodevs.eu">AstroDevs Studio</a> · Europe <img src="docs/emotes/planet.png" height="14" alt=""></sub>
</p>
