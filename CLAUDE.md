# Tickets

- **Nach jeder Änderung `CACHE` in `sw.js` hochzählen**, sonst bekommt kein Gerät die neue Fassung (die App startet immer aus dem Speicher). `LIB` nur bei Änderungen in `lib/`.
- `krypto.js`: Verschlüsselung. Das Dateiformat und die AAD-Pfade nicht ändern, sonst sind vorhandene Daten unlesbar.
- `import.js`: liest PDF, Bild und `.pkpass`, Texterkennung (Tesseract) für Fotos und Scans auf dem Gerät; `felder.js`: füllt daraus das Formular; `app.js`: Oberfläche, Speicher (IndexedDB), Abgleich mit GitHub.
- Daten-Repo `tickets-daten`: `tresor.json` (Zugang zum Familienschlüssel), `index.enc` (alle Einträge), `dateien/<id>.enc` (Originale). Abgleich je Eintrag über `upd`, Gelöschtes bleibt als `{id,del,upd}` stehen.
- Alle Apps unter ntsv2014.github.io teilen sich `localStorage`, IndexedDB und Caches: Namen immer mit `tickets` beginnen, fremde Caches nie löschen.
- Keine fremden Server einbinden (CSP in `index.html`). `lib/`: zxing-wasm 3.1.9 (MIT), pdfjs-dist 6.5.438, tesseract.js 7.0.0 mit deu 4.0.0_best_int (Apache-2.0).
- Originale von Events löscht `raeumeAuf()` ab dem zweiten Tag nach dem Event (Ingos Vorgabe), aber nur nach dem Mischen mit dem Stand im Repo. Der Git-Verlauf behält die verschlüsselte Datei.
- App-Farbe: Farbkreis wie in School Desk (Repo `klassenarbeiten`), `localStorage` `tickets.farbe`; reist als verborgener Eintrag `{id:"farbe-<Name>",del:true,farbe}` verschlüsselt mit.
- Mitkommende: `t.mit` (Namen), `c.wer` und `c.l` (Person, Platz) je Code; QR-Code und Strichcode eines Tickets teilen sich `c.g`. „Wer kommt mit?“ nur auf Geräten der Eltern (`eltern()`, Name aus `einkauf.cfg`).
- Weitergabe: `gast.html` zeigt genau ein Ticket, das gepackt hinter dem `#` der Adresse steht (`weitergabe.js`). Format mit Versionsnummer, verteilte Links müssen weiter funktionieren. Nichts davon an einen Server senden.
- Ein Familienschlüssel für alle Geräte, keine Passwörter (Ingos Vorgabe). Er liegt je Gerät in IndexedDB (`roh`, `key`). `tresor.json` Fassung 2 enthält nur `probe` (passt der Schlüssel?) und `kal`: den Familienschlüssel, verschlüsselt mit dem Kalender-Schlüssel aus School Desk (`ka.kalkey`). Damit verbinden sich Geräte selbst. Nie Daten direkt mit dem Kalender-Schlüssel verschlüsseln, er kann sich ändern. Sonst Link/QR-Code `#fs=…` (ⓘ → „Weiteres Gerät verbinden“).
- Fassung 1 von `tresor.json` hatte ein Passwort, `umstellen()` übernimmt denselben Schlüssel. `d.k` und `{geteilt:true}` sind Reste aus v7/v8, nur noch lesen.
- Sichtbarkeit (`t.sicht`, `t.von`, `meins()`) ist nur Übersicht in der Anzeige, kein Schutz: leer = nur wer den Eintrag angelegt hat, `teilnehmer` = auch Mitkommende. Ändern dürfen Eltern und wer es angelegt hat (`darf()`).
- Kalender nur als ICS-Datei, kein Google Kalender (Ingos Vorgabe).
- Abgleich: `ladeListe()` schreibt nie, wenn sich `index.enc` nicht öffnen lässt. Meldung mit Kennbuchstabe: A = Übertragung beschädigt (Git-Prüfsumme), B = falscher Schlüssel auf dem Gerät, C = Liste passt nicht zum Familienschlüssel. Kommt das Gerät an den richtigen Schlüssel, verpackt `wechsle()` seine Einträge und Dateien neu; der alte Schlüssel bleibt in IndexedDB unter `alt`.
- Farben: `farbe.js` rechnet, Karten folgen der App-Farbe (`--karte`), `t.farbe` ist die eigene Farbe eines Tickets. Weitergabe-Links tragen die Farbe als letztes, optionales Feld.
- Balken über den Android-Tasten: Chrome nimmt `theme_color` aus dem Manifest. `leiste()` legt ein Manifest mit der gewählten Farbe in den Cache `tickets-manifest`, `sw.js` liefert es aus. Chrome liest es nur etwa einmal am Tag neu. School Desk macht es genauso.
- `/contents/` von GitHub liefert Binärdateien manchmal in UTF-8 umgewandelt, je nach Inhalt. `lade()` prüft deshalb die Git-Prüfsumme und holt die Datei sonst über `/git/blobs/`. Binäres nie ohne diese Prüfung lesen.
