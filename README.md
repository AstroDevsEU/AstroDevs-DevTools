<p align="center">
  <img src="docs/banner.png" alt="AstroDevs DevTools" width="100%">
</p>

<p align="center">
  <b>Własna zakładka w F12 do audytu stron: wydajność, dostępność, bezpieczeństwo, SEO i raporty dla klienta.</b><br>
  Rozszerzenie do Brave, Chrome i Edge · Manifest V3 · bez serwera, bez zbierania danych
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-ffffff?style=flat-square&labelColor=111111" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Brave%20·%20Chrome%20·%20Edge-działa-ffffff?style=flat-square&labelColor=111111" alt="Przeglądarki">
  <img src="https://img.shields.io/badge/licencja-MIT-ffffff?style=flat-square&labelColor=111111" alt="MIT">
  <img src="https://img.shields.io/badge/zależności-0-ffffff?style=flat-square&labelColor=111111" alt="Zero zależności">
</p>

---

![Przegląd](docs/screenshots/01-overview.png)

## Co potrafi

| Zakładka               | Co sprawdza                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Przegląd**           | Wynik 0–100 dla każdej kategorii, wykryte technologie (Next, React, Vue, Astro, WordPress, Tailwind…), czasy ładowania, rozmiar DOM |
| **Wydajność**          | FPS i częstotliwość ekranu na żywo, Web Vitals (LCP, CLS, INP, FCP, TTFB), long tasks, ciężkie obrazy, skrypty blokujące            |
| **Responsywność**      | Meta viewport, breakpointy z CSS, poziomy scroll, za mały tekst, cele dotyku < 24 / 44 px, treść tylko na `:hover`                  |
| **Fokus i dostępność** | Widoczność fokusu na każdym przycisku, kontrast obrysu, zasłonięty fokus, kolejność Tab na stronie, etykiety, alt, kontrast WCAG    |
| **Bezpieczeństwo**     | Nagłówki (CSP, HSTS…), cookies, biblioteki z CVE, sekrety i DOM XSS w JS, CSRF, open redirect, opcjonalny test wrażliwych plików    |
| **SEO**                | Tytuł, description, H1, canonical, Open Graph, JSON-LD, puste linki                                                                 |
| **Sieć**               | Lista żądań na żywo z filtrem i błędami                                                                                             |
| **Urządzenia**         | Emulacja telefonów i tabletów, wolnego łącza (3G/4G/offline) i słabszego CPU, zrzuty ekranu całej strony                            |
| **Linki**              | Martwe linki, przekierowania, timeouty, `http://` na https                                                                          |
| **Kolory i fonty**     | Paleta strony, zmienne CSS, kontrast par tekst/tło, typografia, pipeta                                                              |
| **Udostępnianie**      | Podgląd linku w Google, Facebooku, X, LinkedInie i Discordzie                                                                       |
| **Raport**             | HTML w kolorach AstroDevs, PDF, Markdown, CSV i JSON                                                                                |

Każdy znaleziony element można kliknąć, a wtedy podświetla się na stronie i otwiera w zakładce Elements.

## Instalacja

Rozszerzenie nie jest jeszcze w Chrome Web Store. Instalujesz je z folderu:

```bash
git clone https://github.com/AstroDevs/AstroDevs-DevTools.git
```

1. Otwórz `brave://extensions`, `chrome://extensions` albo `edge://extensions`.
2. Włącz **Tryb dewelopera** (prawy górny róg).
3. Kliknij **Załaduj rozpakowane** i wskaż folder `AstroDevs-DevTools`.
4. Otwórz dowolną stronę, wciśnij **F12** i przejdź do zakładki **AstroDevs DevTools** (czasem schowana pod `»`).

Aktualizacja: `git pull`, potem ↻ przy rozszerzeniu i ponowne otwarcie F12.

## Zrzuty ekranu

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

### Raport dla klienta

![Raport](docs/screenshots/08-report.png)

Raport HTML jest samodzielnym plikiem z logo i wynikami. Do druku i PDF sam przełącza się na jasny motyw.

## Uprawnienia

Rozszerzenie prosi o szerokie uprawnienia, więc wyjaśniamy, po co jest każde z nich:

| Uprawnienie                  | Po co                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| `<all_urls>`                 | analiza dowolnej strony, sprawdzanie linków bez blokady CORS                             |
| `cookies`                    | test flag Secure / HttpOnly / SameSite, także dla cookies niewidocznych z JS             |
| `debugger`                   | emulacja urządzeń, sieci i CPU oraz zrzuty ekranu (Brave pokazuje wtedy żółty pasek)     |
| `scripting`                  | odblokowanie DevTools na stronach, które je blokują, i sprzątanie nakładek po zamknięciu F12 |
| `storage`                    | zapamiętanie ustawień                                                                    |

**Nic nie jest wysyłane na zewnątrz.** Rozszerzenie nie ma serwera, analityki ani telemetrii, a cały kod jest w tym repozytorium.

## Odblokowanie DevTools

Niektóre strony blokują F12: pętlami `debugger`, przechwytywaniem klawiszy, blokadą prawego przycisku albo wykrywaniem otwartych DevTools. Przycisk **Odblokuj DevTools** (domyślnie włączony) neutralizuje te sztuczki, żeby dało się normalnie analizować stronę. Działa tylko w Twojej przeglądarce i niczego nie zmienia po stronie serwera.

## Odpowiedzialne użycie

**Test wrażliwych plików** w zakładce Bezpieczeństwo jest aktywny: wysyła ok. 50 zapytań GET do serwera badanej strony (`.git`, `.env`, kopie zapasowe, panele administracyjne). Uruchamiaj go tylko na własnych stronach albo za zgodą właściciela. Pozostałe testy są pasywne i analizują wyłącznie to, co strona już załadowała.

Luki zgłaszaj zgodnie z [SECURITY.md](SECURITY.md).

## Struktura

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
docs/             baner i zrzuty ekranu
```

Bez bundlera i bez zależności: edytujesz pliki, klikasz ↻ w `brave://extensions` i gotowe.

## Licencja

Kod na licencji [MIT](LICENSE). Nazwa **AstroDevs**, znak „AD”, logo i banery **nie** są objęte licencją. W forkach trzeba je usunąć lub zastąpić.

---

<p align="center">
  <img src="icons/mark.png" alt="" height="28"><br>
  <sub>Zrobione przez <a href="https://astrodevs.eu">AstroDevs Studio</a></sub>
</p>
