# Drehraum
Videostudio als Web-App: Skript, Recherche, Bilder, Stimme, Schnitt. Alles rechnet auf dem Gerät, ohne Server und ohne Build-Schritt.
- `app.js` Oberfläche, Geschichte zu Szenen, Export, Verbindungen
- `script.js` liest Skripte (Überschriften, Dialoge, Regie, Tabellen, Zeiten)
- `engine.js` 3D-Bühne: Orte, Figuren, Bewegungen, Kamera, Effekte
- `film.js` erzeugte Filmszenen (LTX über Hugging Face Spaces, Tageskontingent je Nutzer)
- `research.js` Verständnis und Recherche (Wikipedia, Wikimedia Commons, NASA)
- `concepts.js` Bildsprache für Sätze ohne Namen (Fußball, Meer, Weltall, Geld …)
- `reel.js` Schnitt und Effekte für echte Bilder (WebGL2)
- `tts.js`, `tts-worker.js` kostenlose Stimme auf dem Gerät (Piper, lizenzfreie Stimmen)
- `sound.js` Geräusche
- `sw.js` Offline-Speicher. Bei jeder Änderung die Nummer in der ersten Zeile und die Version in `index.html` erhöhen.
- Nie Schlüssel in den Code schreiben. Sie liegen nur auf dem Gerät des Nutzers.
- Fremder Code: three.js, mp4-muxer, onnxruntime-web und piper-tts-web (MIT-Lizenz, Texte liegen bei).
