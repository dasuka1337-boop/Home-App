# Forest Wohnung

Smartphone-App für die Wohnung: Einkaufslisten, Termine, Wartung, Pflanzen giessen,
Alltagsaufgaben und Wohnungssteuerung von unterwegs. Aktuell eine **Vorschau**
(Progressive Web App, reines HTML/CSS/JS, kein Build nötig). Daten liegen lokal im
Browser (`localStorage`, Schlüssel `forestHome.v1`).

## Starten

```bash
npx serve .          # oder: python3 -m http.server 8080
```

Dann im Handy-Browser öffnen (gleiches WLAN, `http://<PC-IP>:8080`) und
„Zum Home-Bildschirm hinzufügen“ wählen. Offline-Modus und Installation brauchen
HTTPS oder `localhost`.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | App-Gerüst |
| `css/styles.css` | Gestaltung (hell/dunkel) |
| `js/app.js` | Module Übersicht, Einkauf, Termine, Wartung, Pflanzen, Aufgaben, Wünsche, Steuerung |
| `js/home-api.js` | Adapter für die Wohnungssteuerung (`mock`, `http`) |
| `js/config.js` | Auswahl des Adapters, Backend-URL |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installierbar als App, offline nutzbar |

**Neues Modul:** in `js/app.js` einen Eintrag im `modules`-Array ergänzen
(`id`, `title`, `icon`, `render()`).

## Wohnungssteuerung anbinden

Alle Geräteaktionen laufen über `homeApi.send(device, action, value)` und liefern
`{ ok, patch, msg }`. Standard ist der Demo-Adapter `mock`.

Für echte Geräte in `js/config.js`:

```js
window.HOME_CONFIG = { mode: 'http', baseUrl: 'https://meine-wohnung.example/api', token: '…' };
```

Das Backend muss dann anbieten:

```
POST {baseUrl}/devices/{id}/actions
Body:    { "action": "toggle" | "dim" | "temp" | "pos", "value": … }
Antwort: { "ok": true, "patch": { "on": true }, "msg": "Wohnzimmer Decke: an" }
```

Andere Systeme (z. B. Home Assistant, MQTT) lassen sich als weiterer Adapter in
`js/home-api.js` (`ADAPTERS`) ergänzen.

## Online stellen (GitHub Pages)

Die App braucht keinen Build. In GitHub unter **Settings → Pages** als Quelle
„Deploy from a branch“, Branch `main`, Ordner `/ (root)` wählen. Danach ist sie unter
`https://dasuka1337-boop.github.io/Home-App/` erreichbar. Bei einem privaten Repo
geht Pages nur mit GitHub Pro, sonst das Repo auf „Public“ stellen (es stehen keine
Passwörter im Code).

## Gemeinsame Daten (Synchronisierung)

Damit mehrere Personen dieselben Listen sehen, nutzt die App eine
**Firebase Realtime Database** (kostenloser Spark-Tarif reicht), angesprochen über
REST ohne SDK (`js/sync.js`).

1. Auf https://console.firebase.google.com ein Projekt anlegen.
2. „Realtime Database“ → Datenbank erstellen (Standort `europe-west1`).
3. Unter „Regeln“ eintragen und veröffentlichen:
   ```json
   { "rules": { "homes": { "$code": { ".read": true, ".write": true } } } }
   ```
4. Die Datenbank-Adresse in `js/config.js` bei `sync.firebaseUrl` eintragen.

Beim ersten Start legt die App einen zufälligen Haushalts-Code an. Unter
**Mehr → Gemeinsam nutzen → Einladungslink teilen** bekommt die zweite Person den
Link mit `?haushalt=CODE`; danach teilen beide dieselben Daten. Wer den Code kennt,
kann die Daten lesen und ändern, also den Link nur an Mitbewohner weitergeben.
Darstellung und gewählte Einkaufsliste bleiben pro Gerät.

Seit Version 0.6.0 wird jeder Eintrag einzeln unter `homes/CODE/v2/<sammlung>/<id>`
gespeichert. Pro Eintrag gewinnt die neueste Änderung; Gelöschtes bleibt als
Grabstein erhalten, damit es nicht zurückkommt. Änderungen ohne Netz werden lokal
vorgemerkt und beim Wiederverbinden nachgeschickt. Beim ersten Start übernimmt die
App automatisch die Daten der alten Version (`homes/CODE/state`).

## Wünsche (Funktionen anfragen)

Unter **Mehr → Wünsche** tragen alle im Haushalt neue Funktionen ein und stimmen
ab (eine Stimme pro Gerät). Der Status (Neu → Geplant → Fertig) wechselt per Tipp auf
das Schild. „Offene Wünsche kopieren“ erzeugt eine Liste zum Weitergeben an Claude.

## Personen & Rollen

Haushaltsmitglieder stehen in `S.members` (`{ id, name, role }`) und werden mit
synchronisiert. Jedes Gerät merkt sich lokal, wer es benutzt (`forestHome.me`).
Neue Einträge, Abhaken, Gießen, Wartung und Geräteaktionen speichern den Namen
(`by`, `doneBy`, `lastBy`). Rollen sind in `ROLES` in `js/app.js` definiert (derzeit
`user` = Mitglied); weitere Rollen mit eigenen Rechten lassen sich dort ergänzen.

## Version

Die Versionsnummer steht in `js/version.js` und wird unter **Mehr** sowie unten auf
jeder Seite angezeigt. Bei jeder Änderung dort erhöhen und `VERSION` in `sw.js`
gleich setzen, damit Handys die neue Version laden.

## Übersicht / Dashboard

Die Übersicht besteht aus Kacheln (`WIDGETS` in `js/app.js`): Termine, Aufgaben &
Einkauf, Lichtszenen, Stromverbrauch, Luftqualität, Gießen, Wartung, Schnellschalter.
Unter **Übersicht anpassen** lassen sie sich pro Gerät ein-/ausblenden und sortieren –
so kann ein Wand-Tablet mit Home Assistant anders aussehen als das Handy.

Sensoren und Szenen kommen über den Adapter (`js/home-api.js`): im Demo-Modus mit
erfundenen Werten, im `http`-Modus über

```
GET  {baseUrl}/sensors      -> { power: { now, today, hours[24] }, air: [{ room, co2, hum, temp }] }
GET  {baseUrl}/scenes       -> [{ id, name, icon }]     (icon: sun | moon | film | power | bulb)
POST {baseUrl}/scenes/{id}  -> { ok, patches: [{ id, patch }], msg }
```

**Home Assistant (geplant):** Die App kann in HA als Dashboard-Seite (Webseiten-Karte /
Seitenleisten-Eintrag) eingebunden werden – dieselbe Quelle wie auf dem Handy. Ein
Home-Assistant-Adapter für Geräte, Sensoren und Szenen folgt.

## Putzplan & wiederkehrende Termine

- Aufgaben haben eine Zuständigkeit: **im Wechsel**, eine feste Person oder **Alle**.
  Antippen des Schilds wechselt sie. Bei „im Wechsel“ ist nach dem Abhaken automatisch
  die nächste Person dran. Erledigtes landet in `S.history` (synchronisiert) und
  erscheint als Statistik „Diese Woche erledigt“.
- Termine können sich wiederholen (wöchentlich, alle 2 Wochen, monatlich, jährlich).
- Kachel **Diese Woche** auf der Übersicht: Termine, Gießen, Wartung und deine Aufgaben
  der nächsten 7 Tage.

## Push-Erinnerungen

Die App meldet sich (Mehr → Erinnerungen) mit Web Push an und speichert das Abo unter
`homes/CODE/push`. Verschickt wird per GitHub Actions (`.github/workflows/reminders.yml`,
alle 15 Minuten) mit `scripts/remind.mjs`:

- 60 Minuten vor Terminen mit Uhrzeit,
- morgens (ab `MORNING_HOUR`) eine Zusammenfassung pro Person: Termine, „Du bist dran“,
  Gießen, Wartung.

Einmalige Einrichtung unter **Settings → Secrets and variables → Actions**:
`VAPID_PRIVATE_KEY` (privater Schlüssel zum öffentlichen in `js/config.js`) und
`HOUSEHOLD_CODE` (unter Mehr → „Haushalts-Code kopieren“). Zeitzone in der Workflow-Datei
(`TZ_NAME`). Auf dem iPhone funktionieren Benachrichtigungen nur, wenn die App über
„Zum Home-Bildschirm“ installiert ist (iOS 16.4+). Hinweis: GitHub pausiert geplante
Workflows nach 60 Tagen ohne Commits – dann einmal unter *Actions* wieder aktivieren.

## Essen (ab 1.0.0)
- **Startseite als Kachel-Menü**: große Kacheln für alle Bereiche, unten nur noch Übersicht · Essen · Steuerung. Zahnrad oben = Einstellungen.
- **Essensplan** pro Woche: zusammen oder getrennt essen, Abwesenheit pro Person und Tag („weg“).
- **Rezepte** mit Filtern (für beide / pro Person, gesund, schnell, veggie, Hähnchen, Fisch, Suche) und Gesund-Wert.
- **Vorlieben**: pro Person abhaken, was sie nicht möchte (z. B. Rind, Schwein). Rezepte für „beide“ berücksichtigen alle.
- **Einkaufsliste**: Zutaten der geplanten Woche oder eines Rezepts mit einem Tipp auf die erste Liste.
- Gemeinsame Daten: `recipes`, `meals`, `away` (synchronisiert wie alle anderen Listen).
- **Ab 1.4.0:** 200 Gerichte, mit Saison (🌱☀️🍂❄️, Filter „jetzt“, Planer bevorzugt Saisonales) und viel mehr Fleischgerichten (Rind, Schwein, Lamm, Speck, Wild).
- **Ab 1.2.0:** 125 Gerichte in 8 Regionen (Schweiz, DE & AT, Italien, Mittelmeer & Orient, Asien, Indien, Lateinamerika, International) mit Regionen-Filter; Bewertung ❤️/👎 pro Person (`recipe.rate`, 👎 blendet für die Person aus); **Auto-Planer**: erst Anwesenheit pro Tag (da/weg, zusammen/getrennt), dann Tag für Tag je 3 Vorschläge oder alles automatisch. Erinnerungen kommen in der Ortszeit jedes Handys (Zeitzone wird beim Anmelden und bei Änderung automatisch gemeldet; Standard Europe/Zurich).
- **Ab 1.1.0:** 70 Rezepte mit Schritt-für-Schritt-Anleitung (`js/recipes.js`, Schritte zum Abhaken), Abwahl einzelner Zutaten/Gemüse pro Person (`member.noi`) inkl. eigener Einträge. Neue Standard-Rezepte werden bei bestehenden Haushalten automatisch ergänzt; gelöschte Standard-Rezepte merkt sich `recDel`.
