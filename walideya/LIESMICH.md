# Walideya
Chat-App ohne Bauschritt: ein Feld für Fragen und Videos. Live: https://walidbenaka-tech.github.io/Video-upload-/walideya/

- `index.html`, `app.css`, `app.js`: Oberfläche, Chats (localStorage `dr_chats`), Warteschlange für Videos, Verbindungen
- `brain.js`: Sprachmodelle und Anweisung, die zwischen Antwort (Text) und Video (JSON) entscheidet
- `skills.js`: mitgelieferte und gelernte Skills und Prompts, Import (.md, .skill, .zip, .json, GitHub), Auswahl passend zur Nachricht
- `lang.js`: Oberfläche auf Deutsch und Englisch, deutsche Sätze sind die Schlüssel; neue Texte dort ergänzen
- `core.js`: Filmwerkstatt ohne Oberfläche, `produce(job, vorherigerFilm)` liefert die fertige MP4
- `film.js` KI-Filmszenen (LTX auf Hugging Face), `research.js` echte Aufnahmen, `engine.js` 3D-Trick, `tts*.js` freie Stimmen (Supertonic 3, 31 Sprachen), `reel.js` Schnitt
- Nach jeder Änderung die Nummer in `sw.js` und die Version in `index.html` erhöhen.
- `../drehraum/` leitet nur noch von der alten Adresse hierher um.

Schriften Marcellus und Albert Sans (OFL), three.js und mp4-muxer (MIT). Lizenzen liegen bei.

- `legal.js`: Rechtstexte. Vor einer Veröffentlichung `OWNER` ausfüllen und anwaltlich prüfen lassen.
- KI-Kennzeichnung: `mark()` (XMP im MP4) und `badge()` (sichtbar) in `core.js`. Nicht entfernen, die Modell-Lizenzen verlangen sie.
