# Wärmeschutz-Rechner – Hinweise für Claude

Plain-JS-PWA ohne Build und ohne package.json. Tests: `node tests.js`.

## Sprache und Zahlen

- Alles auf Deutsch: Oberfläche, Kommentare, Commit-Messages, PR-Texte.
- Zahlen in der Oberfläche mit Dezimalkomma (`fmtR`, `fmtU`, `fmtT` usw. aus `calc.js` verwenden). Intern rechnet JavaScript mit Punkt.
- Commit-Messages mit Normbezug, z. B. „Schimmelnachweis gegen Erdreich mit R_se = 0 (Schneider 26, Tafel 4.4a)“.

## Normwerte

- Jeder neue Normwert bzw. Tabellenbeiwert in `data.js` bekommt eine Quelle mit Kürzel **Z** (zitiert, mit Tafel/Tabelle) oder **G** (Gedächtnis, prüfbedürftig).
- `geprueft` (Datum) setzt nur der Nutzer, nachdem er gegen Schneider Bautabellen oder den Normtext geprüft hat. Nie selbst setzen.
- Annahmen ausdrücklich benennen, nie stillschweigend Werte einsetzen.

## Tests

- Vor jedem Commit `node tests.js` ausführen; alle Tests müssen grün sein.
- Neue Rechenfunktionen bekommen Tests in `tests.js` mit von Hand gerechneten Sollwerten und dem Rechenweg im Testnamen.
- GitHub Actions führt die Tests bei jedem Push und Pull Request aus (`.github/workflows/tests.yml`).

## Service Worker

- Bei jeder Änderung an einer gecachten Datei (Liste `ASSETS` in `sw.js`) die Cache-Version `CACHE` in `sw.js` hochzählen (`ws-v35` → `ws-v36`), sonst sehen Nutzer die alte Version.
- Neue Dateien, die die App lädt, in `ASSETS` aufnehmen.
- Der Workflow prüft bei Pull Requests, ob die Version hochgezählt wurde.

## Arbeitsweise

- Antworten knapp, nur benötigte Dateiausschnitte lesen (`grep`, `sed -n`).
- PRs gegen `main`.
