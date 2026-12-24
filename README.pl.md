<p align="center">
  <img src="docs/banner.png" alt="AstroDevs DevTools" width="100%">
</p>

<p align="center">
  <a href="README.md"><img src="docs/emotes/flag_gb.png" height="16" alt=""> English</a> &nbsp;·&nbsp; <img src="docs/emotes/flag_pl.png" height="16" alt=""> <b>Polski</b>
</p>

<p align="center">
  <b>Własna zakładka w F12 do audytu stron: wydajność, dostępność, bezpieczeństwo, SEO i raporty dla klienta.</b><br>
  Rozszerzenie do Firefox, Brave, Chrome i Edge · Manifest V3 · bez serwera, bez zbierania danych
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-ffffff?style=flat-square&labelColor=111111" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Firefox%20·%20Brave%20·%20Chrome%20·%20Edge-działa-ffffff?style=flat-square&labelColor=111111" alt="Przeglądarki">
  <img src="https://img.shields.io/badge/licencja-MIT-ffffff?style=flat-square&labelColor=111111" alt="MIT">
  <img src="https://img.shields.io/badge/zależności-0-ffffff?style=flat-square&labelColor=111111" alt="Zero zależności">
</p>

---

![Przegląd](docs/screenshots/01-overview.png)

## <img src="docs/emotes/rocket.png" height="28" align="top" alt=""> Co potrafi

| | Zakładka | Co sprawdza |
|:-:|---|---|
| <img src="docs/emotes/stats.png" height="24" alt=""> | **Przegląd** | Wynik 0–100 dla każdej kategorii, wykryte technologie (Next, React, Vue, Astro, WordPress, Tailwind…), czasy ładowania, rozmiar DOM |
| <img src="docs/emotes/bolt.png" height="24" alt=""> | **Wydajność** | FPS i częstotliwość ekranu na żywo, Web Vitals (LCP, CLS, INP, FCP, TTFB), long tasks, ciężkie obrazy, skrypty blokujące |
| <img src="docs/emotes/phone.png" height="24" alt=""> | **Responsywność** | Meta viewport, breakpointy z CSS, poziomy scroll, za mały tekst, cele dotyku < 24 / 44 px, treść tylko na `:hover` |
| <img src="docs/emotes/eye.png" height="24" alt=""> | **Fokus i dostępność** | Widoczność fokusu na każdym przycisku, kontrast obrysu, zasłonięty fokus, kolejność Tab na stronie, etykiety, alt, kontrast WCAG |
| <img src="docs/emotes/shield.png" height="24" alt=""> | **Bezpieczeństwo** | Nagłówki (CSP, HSTS…), cookies, biblioteki z CVE, sekrety i DOM XSS w JS, CSRF, open redirect, opcjonalny test wrażliwych plików |
| <img src="docs/emotes/search.png" height="24" alt=""> | **SEO** | Tytuł, description, H1, canonical, Open Graph, JSON-LD, puste linki |
| <img src="docs/emotes/wifi.png" height="24" alt=""> | **Sieć** | Lista żądań na żywo z filtrem i błędami |
| <img src="docs/emotes/laptop.png" height="24" alt=""> | **Urządzenia** | Emulacja telefonów i tabletów, wolnego łącza (3G / 4G / offline) i słabszego CPU, zrzuty całej strony |
| <img src="docs/emotes/link.png" height="24" alt=""> | **Linki** | Martwe linki, przekierowania, timeouty, `http://` na https |
| <img src="docs/emotes/palette.png" height="24" alt=""> | **Kolory i fonty** | Paleta strony, zmienne CSS, kontrast par tekst/tło, typografia, pipeta |
| <img src="docs/emotes/send.png" height="24" alt=""> | **Udostępnianie** | Podgląd linku w Google, Facebooku, X, LinkedInie i Discordzie |
| <img src="docs/emotes/receipt.png" height="24" alt=""> | **Raport** | HTML w kolorach AstroDevs, PDF, Markdown, CSV i JSON |

Każdy znaleziony element można kliknąć, a wtedy podświetla się na stronie i otwiera w zakładce Elements.

## <img src="docs/emotes/package.png" height="28" align="top" alt=""> Instalacja

Rozszerzenia nie ma jeszcze w Chrome Web Store, więc instalujesz je z folderu:

```bash
git clone https://github.com/AstroDevsEU/AstroDevs-DevTools.git
```

<table>
  <tr>
    <td width="25%" valign="top"><img src="docs/emotes/step-1.png" height="40" alt=""><br><sub>01</sub><br><b>Otwórz rozszerzenia</b><br><sub><code>brave://extensions</code>, <code>chrome://extensions</code> albo <code>edge://extensions</code></sub></td>
    <td width="25%" valign="top"><img src="docs/emotes/step-2.png" height="40" alt=""><br><sub>02</sub><br><b>Tryb dewelopera</b><br><sub>Włącz go w prawym górnym rogu.</sub></td>
    <td width="25%" valign="top"><img src="docs/emotes/step-3.png" height="40" alt=""><br><sub>03</sub><br><b>Załaduj rozpakowane</b><br><sub>Wskaż folder <code>AstroDevs-DevTools</code>.</sub></td>
    <td width="25%" valign="top"><img src="docs/emotes/step-4.png" height="40" alt=""><br><sub>04</sub><br><b>Wciśnij F12</b><br><sub>Wejdź w zakładkę <b>AstroDevs DevTools</b> (czasem schowana pod <code>»</code>).</sub></td>
  </tr>
</table>

Aktualizacja: `git pull`, potem ↻ przy rozszerzeniu i ponowne otwarcie F12.

### Firefox

Firefox nie implementuje Chrome `debugger` API. Skanowanie stron, audyty, linki, raporty i odblokowanie DevTools działają; emulacja urządzeń/sieci/CPU, zrzuty ekranu oraz pomiar pokrycia CSS/JS wymagają Chrome, Brave lub Edge.

1. W PowerShell uruchom `.\build-firefox.ps1` w folderze projektu.
2. Otwórz `about:debugging#/runtime/this-firefox` i kliknij **Load Temporary Add-on…**.
3. Wskaż `dist/firefox/manifest.json`, a potem otwórz DevTools klawiszem F12.

Dodatek załadowany w ten sposób jest tymczasowy i trzeba go dodać ponownie po ponownym uruchomieniu Firefoksa.

#### Publikacja na addons.mozilla.org

W folderze projektu uruchom PowerShell i zbuduj paczkę:

```powershell
.\build-firefox.ps1
```

Skrypt utworzy plik `dist/AstroDevs-DevTools-Firefox-1.2.0.zip`. Zaloguj się do [AMO Developer Hub](https://addons.mozilla.org/developers/), wybierz **Submit a New Add-on** → **On this site** i prześlij ZIP. Uzupełnij dane dodatku i wyślij zgłoszenie do przeglądu. Funkcje emulacji oparte na Chrome `debugger` API nie działają w Firefoxie — opisz to w polu **Notes for Reviewers**. Pakiet sprawdzono przez `web-ext lint`; pozostały ostrzeżenia o nieobsługiwanym API `debugger` i dynamicznym przypisaniu do `innerHTML`.

## <img src="docs/emotes/camera.png" height="28" align="top" alt=""> Zrzuty ekranu

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/02-perf.png" alt="Wydajność"><br><sub><b>Wydajność</b>: FPS na żywo i Web Vitals</sub></td>
    <td width="50%"><img src="docs/screenshots/03-a11y.png" alt="Fokus i dostępność"><br><sub><b>Fokus i dostępność</b>: test każdego przycisku</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/04-sec.png" alt="Bezpieczeństwo"><br><sub><b>Bezpieczeństwo</b>: nagłówki, cookies, kod JS</sub></td>
    <td><img src="docs/screenshots/05-design.png" alt="Kolory i fonty"><br><sub><b>Kolory i fonty</b>: paleta i kontrast</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/06-social.png" alt="Udostępnianie"><br><sub><b>Udostępnianie</b>: podgląd w serwisach</sub></td>
    <td><img src="docs/screenshots/07-device.png" alt="Urządzenia"><br><sub><b>Urządzenia</b>: telefony, sieć i CPU</sub></td>
  </tr>
</table>

### <img src="docs/emotes/receipt.png" height="22" align="top" alt=""> Raport dla klienta

![Raport](docs/screenshots/08-report.png)

Raport HTML to jeden samodzielny plik z wynikami i znalezionymi problemami. Przy druku i zapisie do PDF sam przełącza się na jasny motyw.

## <img src="docs/emotes/key.png" height="28" align="top" alt=""> Uprawnienia

Rozszerzenie prosi o szerokie uprawnienia, więc wyjaśniamy, po co jest każde z nich:

| Uprawnienie | Po co |
|---|---|
| `<all_urls>` | analiza dowolnej strony, sprawdzanie linków bez blokady CORS |
| `cookies` | test flag Secure / HttpOnly / SameSite, także dla cookies niewidocznych z JS |
| `debugger` | emulacja urządzeń, sieci i CPU, zrzuty ekranu oraz fokus strony podczas testu fokusu (Brave pokazuje wtedy żółty pasek) |
| `scripting` | odblokowanie DevTools na stronach, które je blokują, i sprzątanie nakładek po zamknięciu F12 |
| `storage` | zapamiętanie ustawień |

<img src="docs/emotes/shield.png" height="18" alt=""> **Nic nie jest wysyłane na zewnątrz.** Brak serwera, analityki i telemetrii. Cały kod jest w tym repozytorium.

## <img src="docs/emotes/unlock.png" height="28" align="top" alt=""> Odblokowanie DevTools

Niektóre strony blokują F12 pętlami `debugger`, przechwytywaniem skrótów, blokadą prawego przycisku albo wykrywaniem otwartych DevTools. Przycisk **Odblokuj DevTools** (domyślnie włączony) neutralizuje te sztuczki, żeby dało się normalnie analizować stronę. **Shift + prawy klik** zawsze otwiera menu przeglądarki, nawet gdy strona ma własne. Działa tylko w Twojej przeglądarce i niczego nie zmienia po stronie serwera.

## <img src="docs/emotes/warning.png" height="28" align="top" alt=""> Odpowiedzialne użycie

**Test wrażliwych plików** w zakładce Bezpieczeństwo jest aktywny: wysyła ok. 50 zapytań GET do serwera badanej strony (`.git`, `.env`, kopie zapasowe, panele administracyjne). Uruchamiaj go tylko na własnych stronach albo za zgodą właściciela. Pozostałe testy są pasywne i analizują wyłącznie to, co strona już załadowała.

Luki zgłaszaj zgodnie z [SECURITY.md](SECURITY.md).

## <img src="docs/emotes/folder.png" height="28" align="top" alt=""> Struktura

```
manifest.json     konfiguracja rozszerzenia (MV3)
devtools.*        rejestracja zakładki w F12
panel.html/css    interfejs panelu
panel.js          skany, raporty, fokus, FPS, sieć
devices.js        emulacja urządzeń, sieci i CPU
links.js          sprawdzanie linków
design.js         kolory, fonty, pipeta
social.js         podgląd udostępniania
background.js     service worker: cookies, debugger (CDP), linki, sprzątanie
unlock.js         odblokowanie DevTools
icons/            logo AstroDevs
docs/             baner, emotki i zrzuty ekranu
```

Bez bundlera i bez zależności: edytujesz pliki, klikasz ↻ w `brave://extensions` i gotowe.

## <img src="docs/emotes/gavel.png" height="28" align="top" alt=""> Licencja

Kod na licencji [MIT](LICENSE). Nazwa **AstroDevs**, znak „AD”, logo, banery i pikselowe emotki **nie** są objęte licencją. W forkach trzeba je usunąć lub zastąpić.

---

<p align="center">
  <img src="icons/mark.png" height="36" alt="AstroDevs"><br>
  <sub>Zrobione przez <a href="https://astrodevs.eu">AstroDevs Studio</a> · Europa <img src="docs/emotes/planet.png" height="14" alt=""></sub>
</p>
