# Drehraum
3D-Trickfilmstudio als Web-App. Alles rechnet auf dem Gerät, ohne Server und ohne Build-Schritt.
- `app.js` Oberfläche, Geschichte zu Szenen, Export, Verbindungen
- `script.js` liest Skripte (Überschriften, Dialoge, Regie, Tabellen, Zeiten)
- `engine.js` 3D-Bühne: Orte, Figuren, Bewegungen, Kamera, Effekte
- `sound.js` Geräusche
- `sw.js` Offline-Speicher. Bei jeder Änderung die Nummer in der ersten Zeile und die Version in `index.html` erhöhen.
- Nie Schlüssel in den Code schreiben. Sie liegen nur auf dem Gerät des Nutzers.
- Fremder Code: three.js und mp4-muxer (MIT-Lizenz, Texte liegen bei).
