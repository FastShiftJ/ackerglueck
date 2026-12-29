# Ackerglück

Ein gemütliches 3D-Landwirtschaftsspiel für den Browser (PC, iPad, Handy). Three.js und die Schrift liegen lokal in `public/vendor` und `public/fonts`; das Spiel lädt nichts von fremden Servern.

## Was es gibt

- Pflügen, säen, düngen, ernten und verkaufen, mit vier Sorten, drei Traktoren, Mähdrescher, Anhänger und Helfern
- Hühner, Kühe, Schafe (Futter: Sonnenblumen) und Schweine (Futter: Kartoffeln) mit Eiern, Milch, Wolle und Trüffeln
- Vier Jahreszeiten zu je zwei Spieltagen; sie verändern Tal, Wachstum und Preise
- Am zweiten Tag jeder Jahreszeit ist Dorffest, mit Wünschen, Treckerrennen und abends Feuerwerk
- Jeden Spieltag eine neue Tagesaufgabe, dazu Erfolge mit Sternen und Ränge, die Lackfarben, den Hofhund und mehr freischalten

## Starten

```bash
npm install
```

```bash
npm run dev
```

Danach `http://localhost:8787` öffnen.

## Auf Cloudflare veröffentlichen

```bash
npx wrangler login
```

```bash
npm run deploy
```

Der Worker heißt `ackerglueck` (Name in `wrangler.jsonc` änderbar). `npm run check` prüft alles, ohne zu veröffentlichen.

## Steuerung

| PC | Handy / iPad | Wirkung |
| --- | --- | --- |
| W A S D | Joystick, Gas, Bremse | Laufen und fahren |
| E | Knopf | Ein- und aussteigen, mit Leuten und Tieren umgehen |
| Q | Knopf | Gerät oder Anhänger an- und abkuppeln |
| F | Knopf | Gerät an und aus |
| R | Knopf | Abtanken, abladen, verkaufen |
| C | Kamera-Knopf | Außen- und Kabinenkamera |
| Leertaste | – | Bremsen |
| B / M | Knöpfe oben | Hofbuch / Karte |
| Esc | Pause-Knopf | Pause, Einstellungen |

Umsehen: ziehen. Zoomen: Mausrad oder zwei Finger.

Controller: linker Stick lenkt, RT Gas, LT Bremse, A = E, B = F, X = Q, Y = C, LB oder RB = R, Back = Hofbuch, Start = Pause.

## Tests

```bash
npm test
```

Spielt die Einführung vom Pflügen bis zum Verkauf auf PC, Handy quer, Handy hochkant und iPad-Größe durch, prüft Käufe, Helfer, Tiere, Mühle, Aufträge, Speichern, Jahreszeiten, Dorffest, Rennen, Erfolge und das Laden eines alten Spielstands und testet die Bedienung mit zwei Fingern. Braucht Playwright (`npm i -D playwright` und `npx playwright install chromium`). Bilder landen in `tests/out`.

## Aufbau

- `src/worker.js`, `wrangler.jsonc` – Cloudflare Worker, liefert `public/` aus
- `public/js/data.js` – Sorten, Preise, Fahrzeuge, Felder, Gebäude: hier lässt sich das Spiel am einfachsten anpassen
- `public/js/game.js` – Regeln, Wirtschaft, Aufträge, Einführung, Spielstände
- `public/js/season.js` – Kalender und Jahreszeiten
- `public/js/progress.js` – Tagesaufgabe, Erfolge, Dorffest und Rennen
- `public/js/extras.js` – Ställe, Festplatz, Renntore, Ballon
- `public/js/fields.js`, `cropgeo.js` – Boden und Pflanzen
- `public/js/vehicles.js`, `models.js` – Fahrverhalten und Modelle
- `public/js/terrain.js`, `nature.js`, `buildings.js`, `env.js` – Tal, Pflanzen, Gebäude, Licht und Wetter
- `npm run vendor` – baut `three.min.js` aus dem npm-Paket neu

Spielstände liegen im Speicher des jeweiligen Browsers und wandern nicht zwischen Geräten.

## Fremde Bestandteile

- [three.js](https://threejs.org), MIT-Lizenz (`public/vendor/three.LICENSE.txt`)
- Schrift Baloo 2, SIL Open Font License (`public/fonts/LICENSE.txt`)
