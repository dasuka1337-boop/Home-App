# Forest Wohnung

Smartphone-App für die Wohnung von Philipp und Géraldine: Einkaufslisten, Termine, Wartung,
Pflanzen giessen, Putzplan, Essensplan mit Rezepten und Wohnungssteuerung.
Progressive Web App aus reinem HTML/CSS/JS, **kein Build nötig**.

Live: https://dasuka1337-boop.github.io/Home-App/ (GitHub Pages aus `main`, Ordner `/`).

## Starten (lokal)

```bash
python3 -m http.server 8080      # oder: npx serve .
```

Im Handy-Browser `http://<PC-IP>:8080` öffnen und „Zum Startbildschirm hinzufügen“ wählen.
Installation und Offline-Modus brauchen HTTPS oder `localhost`.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | Gerüst, lädt alle Skripte in fester Reihenfolge |
| `css/styles.css` | Grundgestaltung (hell/dunkel) |
| `css/polish.css` | Feinschliff: Glas, 3D-Kacheln, Animationen, Essen, Planer, Wir zwei, Rezept übernehmen |
| `js/version.js` | Versionsnummer (`APP_VERSION`) |
| `js/config.js` | Steuerungs-Adapter, Firebase-Adresse, Push-Schlüssel |
| `js/home-api.js` | Adapter für die Wohnungssteuerung (`mock`, `http`) |
| `js/sync.js` | Gemeinsame Daten über Firebase (`HomeSync`) |
| `js/push.js` | Push-Erinnerungen anmelden (`HomePush`) |
| `js/haptics.js` | Haptisches Feedback (`haptic`) |
| `js/recipes.js` | Rezeptsammlung (`RECIPES`, 200 Gerichte) |
| `js/app/core.js` | Grundlagen: Helfer, Datum, Icons |
| `js/app/mengen.js` | Mengen: Zutaten lesen, Portionen umrechnen, Rezept aus Text erkennen |
| `js/app/essen.js` | Essen: Wochenplan, Rezepte, Vorlieben, Auto-Planer |
| `js/app/state.js` | Zustand `S`, Migrationen, Steuerungs-Adapter, kleine Helfer |
| `js/app/pages.js` | Seiten (`modules`) und Startseite (Kachel-Menü) |
| `js/app/dashboard.js` | Übersicht-Kacheln (`WIDGETS`), Putzplan-Statistik |
| `js/app/ui.js` | Haptik, Personen, Formulare (`F`), Rendering, Teilen, Erinnerungen |
| `js/app/actions.js` | Aktionen `A` – alles, was über `data-a="…"` angetippt wird |
| `js/app/personen.js` | Personen & Geräte verwalten: hinzufügen, bearbeiten, entfernen, „Wer bist du?“ |
| `js/app/zwei.js` | „Wir zwei“: Momente-Tagebuch mit Kalender und Zählern, gemeinsame Ideenliste |
| `js/app/claude.js` | Rezept übernehmen aus Link, Text oder Foto – mit Claude oder dem eingebauten Erkenner |
| `js/vendor/anthropic-sdk.js` | Offizielle Anthropic-Bibliothek, gebündelt, wird erst bei Bedarf geladen (Lizenzen: `js/vendor/LICENSES.txt`) |
| `js/app/main.js` | Start: Ereignisse verdrahten, Sync starten |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installierbar, offline nutzbar |
| `scripts/remind.mjs`, `.github/workflows/reminders.yml` | Push-Erinnerungen (GitHub Actions) |

Die Dateien in `js/app/` teilen sich einen gemeinsamen Gültigkeitsbereich (normale Skripte,
keine Module). Was beim Laden ausgeführt wird, muss weiter oben definiert sein – deshalb
die feste Reihenfolge in `index.html` und `SHELL` in `sw.js`.

**Neue Seite:** in `js/app/pages.js` einen Eintrag im `modules`-Array ergänzen (`id`, `title`,
`icon`, `render()`), für die Startseite in `MORE` bzw. `TILE` aufnehmen.
**Neue Aktion:** Funktion in `A` (`js/app/actions.js`) und im HTML `data-a="name"`.

## Version & Updates

Bei jeder Änderung `APP_VERSION` in `js/version.js` **und** `VERSION` in `sw.js` erhöhen.
Der Service Worker fragt immer beim Server nach (`cache: 'no-cache'`), sucht beim Öffnen der
App nach einer neuen Version und lädt dann einmal automatisch neu.

## Navigation

Startseite als Kachel-Menü (Einkauf, Termine, Aufgaben, Pflanzen, Wartung, Wünsche, Wir zwei,
„Heute essen“), darunter die Übersicht-Kacheln – jede Kachel öffnet ihren Bereich. Unten:
Übersicht · Essen · Steuerung. Zahnrad oben = Einstellungen. Unter **Übersicht anpassen** lassen
sich pro Gerät auch die Kacheln oben ausblenden; ausgeblendete Bereiche bleiben über die
Einstellungen erreichbar.

## Gemeinsame Daten (Synchronisierung)

Firebase Realtime Database (Spark-Tarif reicht), über REST ohne SDK (`js/sync.js`).
Regeln: `{ "rules": { "homes": { "$code": { ".read": true, ".write": true } } } }`.

- Ein Haushalt = zufälliger Code. Teilen über **Einstellungen → Gemeinsam nutzen →
  Einladungslink teilen** oder **Anderem Haushalt beitreten** (Code/Link einfügen).
  Auf beiden Handys muss dieselbe Haushalt-Endung stehen.
- Jeder Eintrag liegt einzeln unter `homes/CODE/v2/<sammlung>/<id>`; pro Eintrag gewinnt die
  neueste Änderung, Gelöschtes bleibt als Grabstein. Ohne Netz wird vorgemerkt und nachgeschickt.
- Die Live-Verbindung wird nach dem Hintergrund, bei Fokus und alle 30 s geprüft und bei Bedarf
  neu aufgebaut. **Regel:** Automatische Anpassungen an geteilten Daten (neue Standard-Rezepte,
  Namen, Standard-Vorlieben) laufen erst nach dem Abgleich (`HomeSync.onSynced`), sonst
  überschreibt ein veraltetes Handy neuere Änderungen.
- Pro Gerät bleiben: Darstellung, gewählte Liste, „Wer bin ich“, Kachel-Layout, Haptik, Claude-Schlüssel.

## Essen

- **Wochenplan:** pro Tag zusammen oder getrennt, Abwesenheit pro Person („weg“).
- **Auto-Planer:** erst Anwesenheit pro Tag, dann Tag für Tag je 3 Vorschläge (verschiedene
  Proteine) oder alles automatisch. Berücksichtigt Vorlieben, Bewertungen, Saison, Abwechslung,
  Gesund-Wert und unter der Woche kürzere Kochzeiten.
- **Rezepte:** 200 Gerichte mit Schritt-für-Schritt-Anleitung, 8 Regionen, Saison, Filter
  (für beide / pro Person, Saison jetzt, Favoriten, gesund, schnell, veggie, Hähnchen, Fisch, Suche).
- **Vorlieben:** pro Person Fleisch/Fisch/Sonstiges und einzelne Zutaten abwählen (auch eigene).
- **Bewertung:** ❤️ / 👎 pro Person (👎 blendet das Gericht für diese Person aus).
- **Portionen:** jedes Rezept hat eine Grundmenge (`serv`); beim Kochen umrechnen (auch Mengen in
  den Schritten), Einkauf und Wochenplan rechnen mit den anwesenden Personen.
- **Rezept aus Text:** beim Hinzufügen einen kopierten Rezepttext einfügen – Name, Portionen, Zeit,
  Zutaten (auch mit Komma getrennt), Schritte und Merkmale werden erkannt und sind danach korrigierbar.
- **Rezept mit Claude:** ist Claude verbunden, reicht ein Link zur Rezeptseite, kopierter Text (auch
  englisch) oder Fotos aus dem Kochbuch. Claude füllt alles aus, auch Region, Saison und Gesund-Wert;
  danach prüfen und speichern. Siehe „Claude verbinden“ unten. Auf Android geht es auch direkt aus
  dem Browser: **Teilen → Forest Wohnung** öffnet „Rezept hinzufügen“ mit dem Link (`share_target`).
- **Einkauf:** Zutaten der Woche oder eines Rezepts mit einem Tipp auf die erste Liste (passend umgerechnet).
- Rezept-Format in `js/recipes.js`: `[id, name, emoji, tags, mins, health, zutaten, schritte,
  region, saison]`, Portionen in `RECIPE_SERV`. Neue Standard-Rezepte werden bestehenden Haushalten automatisch ergänzt;
  gelöschte merkt sich `recDel`.

## Putzplan, Termine, Wünsche, Personen

- Aufgaben: im Wechsel, feste Person oder alle; Erledigtes in `S.history` mit Wochenstatistik.
- Termine können sich wiederholen (wöchentlich, alle 2 Wochen, monatlich, jährlich).
- Wünsche: neue Funktionen eintragen, abstimmen, „Offene Wünsche kopieren“ für Claude.
- Wir zwei: ein Tipp trägt einen Moment ein (Datum und Notiz freiwillig, nachträglich über den
  Kalender), Zähler pro Woche/Monat/Jahr; Ideenliste zum Abhaken mit Zufalls-Idee.
  Gespeichert in `S.moments` und `S.bucket`.
- Personen und Geräte in `S.members` (`{ id, name, role, col, no, noi }`), verwalten unter **Einstellungen →
  Personen & Geräte verwalten** (alle dürfen alles ändern, auch am Wanddisplay; kein Passwortschutz). Rollen in `ROLES`:
  `user` = Person, `geraet` = gemeinsames Gerät (z. B. Wanddisplay), zählt nicht bei Essen, Putzplan und
  „Für wen“. Im Code: `mem()` = nur Personen, `S.members` = alle, `me()` = Person an diesem Gerät, `ich()` =
  Person oder Gerät.
- Wird eine Person entfernt (oder zum Gerät), gehen ihre Wechsel-Aufgaben an die nächste Person, feste
  Aufgaben und Termine an alle; ihre Essensplanung ab dieser Woche entfällt.

## Wanddisplay (`?wand`)

Kachel-Ansicht für das Shelly Wall Display XL (`js/app/wand.js`, `css/wand.css`), optional `&dunkel`/`&hell`.
Mit dem Haushalt verbinden: **Personen & Geräte → Link fürs Wanddisplay kopieren** (`?haushalt=CODE&wand`).

- Eintrag antippen = bearbeiten, „+“ = hinzufügen, Kachel-Titel = ganzer Bereich, Person antippen = isst mit/weg.
- Zahnrad → **Ansicht anpassen**: Kacheln verschieben, breit/hoch, ausblenden. Raster 4 × 2, gespeichert in
  `S.wand` und mit allen Wanddisplays im Haushalt geteilt.

## Claude verbinden (Rezepte aus Link, Text oder Foto)

Einstellungen → Claude → **Claude verbinden**: einen API-Schlüssel von
[platform.claude.com](https://platform.claude.com/keys/api-keys) einfügen (eigenes Konto mit
Guthaben, unabhängig vom Claude-Abo). Der Schlüssel bleibt **nur auf diesem Handy**
(`localStorage` `forestHome.claude`) und wird nie synchronisiert; auf jedem Handy einmal eintragen.

- Aufruf direkt vom Handy an die Claude-API mit der offiziellen Bibliothek (`@anthropic-ai/sdk`,
  `dangerouslyAllowBrowser`), Modell Claude Haiku 5.5, `effort: medium`, Antwort als festes JSON-Schema
  (`output_config.format`), Links über das Server-Werkzeug `web_fetch`.
- Kosten meist unter 2 US-Cent pro Rezept (0,10 $ / 0,50 $ pro Million Token); die App zeigt sie
  nach jedem Rezept und zählt sie in den Einstellungen zusammen. Ohne Netz erkennt bei reinem Text der eingebaute Erkenner.
- Bibliothek neu bündeln: `npm i @anthropic-ai/sdk esbuild`, dann
  `npx esbuild entry.js --bundle --format=esm --platform=browser --minify --outfile=js/vendor/anthropic-sdk.js`
  mit `entry.js` = `export { default } from '@anthropic-ai/sdk';`

## Wohnungssteuerung anbinden

Ausführliche Übergabe für die Home-Assistant-Seite: [docs/ANBINDUNG.md](docs/ANBINDUNG.md).

Alle Geräteaktionen laufen über `homeApi.send(device, action, value)` → `{ ok, patch, msg }`.
Standard ist der Demo-Adapter `mock`. Für echte Geräte in `js/config.js` `mode: 'http'` und
`baseUrl` setzen. Das Backend bietet dann:

```
POST {baseUrl}/devices/{id}/actions   Body { action, value } -> { ok, patch, msg }
GET  {baseUrl}/sensors                -> { power: { now, today, hours[24] }, air: [{ room, co2, hum, temp }] }
GET  {baseUrl}/scenes                 -> [{ id, name, icon }]
POST {baseUrl}/scenes/{id}            -> { ok, patches: [{ id, patch }], msg }
```

Geplant: Home-Assistant-Adapter (Home Assistant Green) in `js/home-api.js`, die App als
HA-Dashboard, echte Anmeldung vor echter Gerätesteuerung.

## Push-Erinnerungen

Anmelden unter Einstellungen → Erinnerungen (Abo unter `homes/CODE/push`, inkl. Zeitzone des
Handys). GitHub Actions (`reminders.yml`, alle 15 Min.) schickt mit `scripts/remind.mjs`:
60 Minuten vor Terminen und morgens (ab `MORNING_HOUR`) eine Zusammenfassung pro Person –
jeweils in der **Ortszeit des Handys** (Standard `Europe/Zurich`).
Secrets: `VAPID_PRIVATE_KEY`, `HOUSEHOLD_CODE`. GitHub pausiert geplante Workflows nach
60 Tagen ohne Commits – dann unter *Actions* wieder aktivieren.
