# Wärmeschutz-Rechner

Web-App (PWA, läuft auch offline) für bauphysikalische Nachweise im Hochbau. Reines HTML/CSS/JavaScript, kein Build-Schritt, keine Abhängigkeiten.

## Inhalt

- U-Wert nach DIN EN ISO 6946 inkl. Korrekturen ΔU_g, ΔU_f, ΔU_r und inhomogener Schichten
- Mindestwärmeschutz nach DIN 4108-2, Tabelle 3
- GModG: Anlage 7 (Bestand), Anlage 1 (Referenzgebäude), § 19 mit Anlage 3 (Nichtwohngebäude)
- Schimmelnachweis (θ_si ≥ 12,6 °C)
- Tauwasser nach Glaser, DIN 4108-3
- Übergabe der Bauteile an die Heizlast-App (localStorage `fh21.bauteile` bzw. JSON)

**Noch nicht enthalten:** sommerlicher Wärmeschutz nach DIN 4108-2, Abschnitt 8 (Sonneneintragskennwert).

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Oberfläche |
| `app.js`, `app.css` | Bedienung und Darstellung |
| `calc.js` | Rechenkern |
| `data.js` | Normwerte, Baustoffe, Prüfstatus |
| `begriffe.js` | i-Erklärungen zu Fachbegriffen |
| `sw.js` | Service Worker (Offline-Cache) |
| `tests.js` | Prüfungen des Rechenkerns |

## Starten

`index.html` über einen lokalen Webserver öffnen, z. B.:

```
npx serve .
```

## Tests

```
node tests.js
```

Die Sollwerte sind von Hand gerechnet. Die Tests laufen bei jedem Push und Pull Request automatisch (GitHub Actions, Workflow `Tests`).

## Normwerte und Prüfstatus

Normwerte und Tabellenbeiwerte in `data.js` tragen ein Quellenkürzel:

- **Z** – zitiert (aus Norm oder Schneider Bautabellen übernommen)
- **G** – aus dem Gedächtnis, **prüfbedürftig**

Das Feld `geprueft` enthält das Datum der Prüfung gegen Schneider Bautabellen bzw. den Normtext. Werte ohne `geprueft` gelten als ungeprüft. Die App ersetzt keine Prüfung durch eine fachkundige Person.
