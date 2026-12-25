# Tickets

- **Nach jeder Änderung `CACHE` in `sw.js` hochzählen**, sonst bekommt kein Gerät die neue Fassung (die App startet immer aus dem Speicher). `LIB` nur bei Änderungen in `lib/`.
- `krypto.js`: Verschlüsselung. Das Dateiformat und die AAD-Pfade nicht ändern, sonst sind vorhandene Daten unlesbar.
- `import.js`: liest PDF, Bild und `.pkpass`, Texterkennung (Tesseract) für Fotos und Scans auf dem Gerät; `felder.js`: füllt daraus das Formular; `app.js`: Oberfläche, Speicher (IndexedDB), Abgleich mit GitHub.
- Daten-Repo `tickets-daten`: `tresor.json` (Hauptschlüssel, mit dem Passwort verschlüsselt), `index.enc` (alle Einträge), `dateien/<id>.enc` (Originale). Abgleich je Eintrag über `upd`, Gelöschtes bleibt als `{id,del,upd}` stehen.
- Alle Apps unter ntsv2014.github.io teilen sich `localStorage`, IndexedDB und Caches: Namen immer mit `tickets` beginnen, fremde Caches nie löschen.
- Keine fremden Server einbinden (CSP in `index.html`). `lib/`: zxing-wasm 3.1.9 (MIT), pdfjs-dist 6.5.438, tesseract.js 7.0.0 mit deu 4.0.0_best_int (Apache-2.0).
- Originale von Events löscht `raeumeAuf()` ab dem zweiten Tag nach dem Event (Ingos Vorgabe), aber nur nach dem Mischen mit dem Stand im Repo. Der Git-Verlauf behält die verschlüsselte Datei.
- App-Farbe: Farbkreis wie in School Desk (Repo `klassenarbeiten`), `localStorage` `tickets.farbe`; reist als verborgener Eintrag `{id:"farbe-<Name>",del:true,farbe}` verschlüsselt mit.
- Mitkommende: `t.mit` (Namen), `c.wer` und `c.l` (Person, Platz) je Code; QR-Code und Strichcode eines Tickets teilen sich `c.g`. „Wer kommt mit?“ nur auf Geräten der Eltern (`eltern()`, Name aus `einkauf.cfg`).
- Weitergabe: `gast.html` zeigt genau ein Ticket, das gepackt hinter dem `#` der Adresse steht (`weitergabe.js`). Format mit Versionsnummer, verteilte Links müssen weiter funktionieren. Nichts davon an einen Server senden.
- Bereiche: Jede Person hat Passwort und Hauptschlüssel für sich. Ingo liegt im Hauptordner (`tresor.json`, `index.enc`), die anderen unter `personen/<Name>/`. `ICH` und `P` kommen aus dem Namen in `einkauf.cfg`.
- Sichtbarkeit: `t.sicht` leer = nur wer den Eintrag angelegt hat (`t.von`), `teilnehmer` = auch Mitkommende aus der Familie. Geteiltes liegt in `geteilt/<id>.json`, je Empfänger über ECDH verschlüsselt (`Krypto.teilZu/teilAuf`), öffentliche Schlüssel in `schluessel/<Name>.json`. Im eigenen `index.enc` steht dafür nur ein Vermerk `{id,del,geteilt,upd}`. Ändern dürfen Eltern und wer es angelegt hat (`darf`).
- Geänderte öffentliche Schlüssel gelten erst nach Bestätigung unter ⓘ (`leute[n].neu`), nie still übernehmen.
- Neue Originale haben einen eigenen Schlüssel `d.k` im Eintrag, ältere hängen am Hauptschlüssel und werden beim Teilen neu verschlüsselt.
- Kalender nur als ICS-Datei, kein Google Kalender (Ingos Vorgabe).
- Passwort zurücksetzen: Im `tresor.json` der anderen liegt ihr Hauptschlüssel unter `notfall` zusätzlich für Ingos Schlüssel verschlüsselt. Ingo setzt unter ⓘ ein Einmal-Passwort (`einmal:true`), Daten und offene Geräte bleiben. Beim Einrichten, Entsperren und Ändern wird `notfall` gesetzt oder nachgeholt. Für Ingos eigenes Passwort gibt es nichts dergleichen.
