# Anbindung ans Smarthome (Home Assistant)

Übergabe für alle, die das Smarthome bauen (Home Assistant Green, Shelly Wall Display XL) und die
App „Forest Wohnung“ daran anschliessen. Stand: App 1.18.0, Dezember 2026. Die Angaben zur App sind
am Code und mit einem Test-Backend geprüft, die zu Home Assistant (HA) nur an dessen Doku und
Quellcode, **nicht an der echten Anlage**.

## 1. Kurzfassung

- Die App ist eine statische Web-App ohne Build und ohne eigenen Server, ausgeliefert über GitHub
  Pages: <https://dasuka1337-boop.github.io/Home-App/>. Das Repo ist **öffentlich**.
- Die Steuerung läuft noch als Demo (`mode: 'mock'`). Einen HA-Adapter gibt es noch nicht.
- Alle Steuerbefehle gehen durch ein Objekt, `homeApi` (`js/home-api.js`).
- **Empfehlung:** neuer Adapter `ha` in `js/home-api.js`, der direkt mit der WebSocket-API von HA
  spricht, mit Anmeldung pro Gerät. Alternative ohne neuen Adapter: ein kleines Backend mit der
  HTTP-Schnittstelle aus Abschnitt 3 und `mode: 'http'`.
- Das Wanddisplay geht sofort, mit Demo-Werten bei Licht, Klima und Strom (Abschnitt 6).

**Nie ins Repo:** HA-Token, Haushalt-Code, private Schlüssel, Adresse der HA-Instanz. `js/config.js`
ist für alle im Internet lesbar, also kein Token in `HOME_CONFIG.token` committen.

## 2. Adapter-Schnittstelle

`createHomeApi(window.HOME_CONFIG)` wählt den Adapter nach `mode` aus `ADAPTERS`
(`mock`, `http`; Unbekanntes fällt still auf `mock` zurück). Ein Adapter liefert:

| Methode | Rückgabe (Promise) | Aufruf |
| --- | --- | --- |
| `send(device, action, value)` | `{ ok, patch, msg }` | bei jedem Tipp (`act()` in `js/app/state.js`) |
| `sensors()` | `{ power, air }` | beim Start, dann alle 30 s |
| `scenes()` | `[{ id, name, icon, room }]` (ohne `room` = ganze Wohnung) | einmal beim Start |
| `scene(id, devices)` | `{ ok, patches: [{ id, patch }], msg }` | Tipp auf eine Szene |

- `patch` enthält die geänderten Gerätefelder und wird in das Gerät übernommen. `msg` landet im
  Aktivitätsprotokoll und muss bei Erfolg gesetzt sein.
- `ok: false` zeigt `msg` als Hinweis, der Zustand bleibt. Wirft der Adapter, erscheint
  „Steuerung nicht erreichbar“.

### Geräte (`S.devices`)

| `type` | Felder neben `id, type, room, name` | Aktion und Wert | HA-Aktion |
| --- | --- | --- | --- |
| `light` | `on` (bool), `val` (0–100 %) | `toggle` ohne Wert; `dim` 0–100 | `light.turn_on` (`brightness_pct`), `light.turn_off` |
| `heat` | `cur`, `target` (°C, Zahlen) | `temp` = neue Solltemperatur, Schritte 0,5 | `climate.set_temperature` (`temperature`) |
| `blind` | `pos` (0–100, 100 = offen) | `pos` 0–100 | `cover.set_cover_position` (`position`, ebenfalls 100 = offen) |
| `lock` | `locked` (bool) | `toggle` ohne Wert | `lock.lock`, `lock.unlock` |

Beim Umsetzen beachten:

- `dim` und `pos` kommen von einem Schieberegler und sind **Text** (`"40"`), `temp` ist eine Zahl.
- `dim` 0 bedeutet aus: `patch` = `{ val: 0, on: false }`.
- Die App begrenzt `temp` nicht. Nur der Demo-Adapter klemmt auf 5–30 °C, der echte muss das selbst tun.
- `toggle` hängt vom Zustand ab, den die App kennt. Der Adapter soll den echten HA-Zustand lesen und
  daraus gezielt an/aus bzw. auf/zu ableiten, besonders beim Schloss.

Vorhandene Demo-Geräte (`seed()` in `js/app/state.js`):

| ID | Gerät | | ID | Gerät |
| --- | --- | --- | --- | --- |
| `l1` | Stehlampe, Wohnzimmer | | `h2` | Thermostat, Schlafzimmer |
| `l2` | Deckenlicht, Küche | | `b1` | Rollladen, Wohnzimmer |
| `l3` | Nachttischlampe, Schlafzimmer | | `b2` | Rollladen, Schlafzimmer |
| `h1` | Thermostat, Wohnzimmer | | `d1` | Haustür (Schloss), Flur |

In der App lassen sich keine Geräte anlegen, die Liste kommt aus dem Code und dem Sync. Das
Wanddisplay zeigt fest `l1`, `l2` und `d1` (`wSteuerung()`, `wTop()` in `js/app/wand.js`).

### Sensoren und Szenen

```json
{
  "power": { "now": 312, "today": 4.2, "hours": [0.12, 0.11, "… 24 Zahlen, kWh je Stunde ab 0 Uhr"] },
  "air": [{ "room": "Wohnzimmer", "co2": 620, "hum": 46, "temp": 21.4 }]
}
```

- `now` in W, `today` in kWh, `co2` in ppm, `hum` in %, `temp` in °C. Alles Zahlen, nicht Text wie
  die `state`-Werte von HA.
- `power` oder `air` darf ganz fehlen, dann steht dort „Lade …“. Ist `power` da, braucht es alle drei Felder.
- In `air` ist `temp` Pflicht: fehlt es, bricht das Zeichnen ab. Fehlt `co2`, steht dort „undefined ppm“.
  Räume ohne CO₂-Sensor also erst nach einer Anpassung der Anzeige liefern.
- Der erste Raum in `air` ist die „innen“-Temperatur oben am Wanddisplay.
- `scenes()` muss **immer ein Array** liefern, auch im Fehlerfall (`[]`). Ein Fehlerobjekt lässt das
  Wanddisplay abstürzen.
- `icon` ist ein Name aus `P` in `js/app/core.js` (z. B. `sun`, `moon`, `film`, `power`), sonst
  erscheint eine Lampe. Das Wanddisplay zeigt die ersten sechs Szenen ohne `room` als Leiste.

## 3. HTTP-Schnittstelle (vorhandener Modus `http`)

`HOME_CONFIG = { mode: 'http', baseUrl: '…', token: '…' }`. Ist `token` gesetzt, geht er als
`Authorization: Bearer …` mit.

```
POST {baseUrl}/devices/{id}/actions   {"action":"toggle"}               -> { ok, patch, msg }
                                      {"action":"dim","value":"40"}
                                      {"action":"temp","value":21.5}
GET  {baseUrl}/sensors                                                  -> { power, air }
GET  {baseUrl}/scenes                                                   -> [{ id, name, icon }]
POST {baseUrl}/scenes/{id}            (ohne Body)                       -> { ok, patches, msg }
```

- Das ist **nicht** die REST-API von HA. `baseUrl` direkt auf HA zu richten funktioniert nicht, es
  braucht ein Backend dazwischen (z. B. Add-on oder eigene Integration).
- Bei `send` und `scene` führt ein HTTP-Fehler zu `ok: false`. `sensors` und `scenes` prüfen den
  Status nicht: bei Fehlern `{}` bzw. `[]` liefern oder den Adapter absichern.
- Das Backend muss CORS samt `OPTIONS`-Vorabfrage beantworten: Origin
  `https://dasuka1337-boop.github.io`, Header `Authorization` und `Content-Type`.

### Adapter `ha` (seit 1.20.0)

Liegt die App auf Home Assistant (`<config>/www/home-app/`, Karten-URL `/local/home-app/index.html?wand`),
schaltet sie selbst auf den Adapter `ha` um. Auf GitHub Pages und den Handys bleibt alles wie bisher (`mock`).

- **Kein Token:** Die App benutzt die angemeldete Verbindung der HA-Seite, in der die Karte liegt
  (`window.parent.hassConnection`). Es gelten die Rechte des dort angemeldeten Benutzers.
- **Geräte** stehen in `ha.json` neben `index.html`, nur auf HA (in `.gitignore`), Vorlage
  `docs/ha.beispiel.json`. Bisher: `devices` vom Typ `light`, `air` mit Thermostaten (Temperatur, Feuchte).
- Der Zustand kommt nur von HA (`subscribe_entities`). Unbekannt heisst „nicht erreichbar“, nie „aus“.
- `devices` und `log` werden dort nicht mit den Handys geteilt (`HOME_LIVE` in `js/sync.js`).
- Updates: Dateien neu nach HA kopieren, `ha.json` behalten.

Einträge in `ha.json` (seit 1.21.0, Vorlage `docs/ha.beispiel.json`):

- `devices`: `type` ist `light`, `heat` (`climate.*`) oder `blind` (`cover.*`, 100 = offen). Heisst `name` wie
  `room`, steht das Gerät für den ganzen Raum. `of` nennt die Lampen einer Gruppe: sind alle weg, gilt die Gruppe
  als nicht erreichbar (Hue meldet sie sonst weiter als „an“). `sub: true` = nur auf der Seite „Steuerung“.
- `scenes`: `entity` ist eine Szene oder ein Skript. Szenen für die ganze Wohnung sind am besten Skripte in HA.
- `notes`: Hinweistext unter „light“, „heat“ oder „blind“; ohne Geräte und ohne Hinweis entfällt der Abschnitt.
- `power`: `{ "now": "sensor.…" (W oder kW), "energy": "sensor.…" (Zählerstand mit Statistik) }`, optional.
- `views`: `{ "licht": "<path der Ansicht>", … }`, optional. Titel und Reiter (`licht`, `klima`, `storen`,
  `energie`, `protokoll`) öffnen dann diese Ansicht desselben HA-Dashboards statt der Seite in der App.
- `?wand&seite=licht` (`klima`, `storen`, `energie`, `protokoll`) zeigt nur diese Detailseite, gedacht als
  Webseiten-Karte in einer eigenen Ansicht. `views.start` ist die Ansicht, zu der sie nach 5 Minuten zurückkehrt.
- `zones`: `{ "Wohnen & Essen": ["Wohnzimmer", "Esszimmer"] }`, optional: Räume hinter einem Szenen-Bereich, der
  selbst kein Raum ist. Danach richten sich die Lampen auf der Seite „Licht“.
- Am Handy (kurze Bildschirmseite unter 600 px) zeigt `?wand` die normale App statt der Kacheln.
- Thermostate: `temp` und `humid` (optional) sind die Fühler für den 24-Stunden-Verlauf.
- Das Protokoll auf der Seite „Aktivität“ kommt über `history()` aus dem Logbuch von HA.
- Solltemperaturen gehen erst 0,8 s nach dem letzten Tipp hinaus, damit mehrere Tipps ein Funkbefehl sind.

## 4. Konfiguration (`js/config.js`)

| Feld | Bedeutung |
| --- | --- |
| `HOME_CONFIG.mode`, `baseUrl`, `token` | Steuerung, siehe oben |
| `HOME_CONFIG.sync.firebaseUrl` | Firebase Realtime Database |
| `HOME_CONFIG.push.vapidPublicKey` | öffentlicher Schlüssel für Push |

Die Datei gilt für alle Handys zugleich. Eine Änderung von `mode` auf `main` schaltet sofort beide um.
HA-Adresse und Anmeldung daher **pro Gerät** in `localStorage` ablegen. Vorbild ist der
Claude-Schlüssel (`forestHome.claude`, `js/app/claude.js`): in den Einstellungen eintragen, nie
synchronisieren, ohne Eintrag bleibt die Demo.

## 5. Gemeinsame Daten (Firebase) und Gerätezustand

Unter `{firebaseUrl}/homes/{CODE}/` (REST und Live-Ereignisse, `js/sync.js`):

| Pfad | Inhalt |
| --- | --- |
| `v2/{sammlung}/{id}` | ein Eintrag als **JSON-Text**, `_u` = Zeitstempel (ms), `_d: 1` = gelöscht |
| `v2/_meta/{schlüssel}` | übrige Werte als `{ v, _u }`, z. B. `log` |
| `push/{id}` | Push-Anmeldungen der Handys (nicht anfassen) |
| `pushlog/{…}` | bereits gesendete Erinnerungen (nicht anfassen) |
| `state` | altes Format v1, nur noch zum Übernehmen |

Sammlungen: `lists`, `items`, `events`, `maint`, `plants`, `tasks`, `ideas`, `members`, `devices`,
`history`, `recipes`, `meals`, `away`, `moments`, `bucket`.

- Pro Eintrag gewinnt das grössere `_u`. Wer schreibt, setzt `_u: Date.now()` und löscht nur per `_d`.
- **Der Haushalt-Code ist das einzige Schloss.** Wer ihn kennt, liest und schreibt alles, auch
  private Bereiche. HA soll nur lesen, was es braucht, und der Code gehört dort in `secrets.yaml`.
- **Firebase darf nie Geräte schalten.** Eine Änderung unter `devices` ist kein Befehl. Befehle
  gehen nur mit Anmeldung an HA.

**Lücke, die der HA-Adapter schliessen muss:** `S.devices` wird heute synchronisiert, und die App
fragt den echten Zustand nirgends ab. Ein Lichtschalter an der Wand oder eine HA-Automation käme in
der App nie an, auch `cur` der Thermostate bleibt stehen. Mit HA ist HA die einzige Quelle:

1. Zustände beim Start laden und Änderungen abonnieren, in `S.devices` übernehmen, `softRender()`
   aufrufen und dabei nur `store()` benutzen, nicht `save()` (das würde synchronisieren).
2. `devices` vom Sync ausnehmen: in `js/sync.js` aus `COLLS` streichen **und** in `LOCAL_ONLY`
   aufnehmen. Nur streichen reicht nicht, dann landet es unter `_meta`.

## 6. Wanddisplay (`?wand`)

Adresse: `https://dasuka1337-boop.github.io/Home-App/?wand`, optional `&dunkel` oder `&hell`.
Ausgelegt auf 1280 × 752 px (Shelly Wall Display XL) ohne Scrollen, auch bei 696 px Höhe unter der
HA-Leiste. Zeigt Termine, Essen, Aufgaben, Einkauf, Szenen, Licht/Storen und Klima/Strom.

Als Webseiten-Karte, am besten allein in einer Ansicht vom Typ „Panel“:

```yaml
type: iframe
url: https://dasuka1337-boop.github.io/Home-App/?wand
aspect_ratio: "1280:696"
```

**Einmalig den Haushalt verbinden.** Ohne diesen Schritt legt das Display einen eigenen
Haushalt mit Beispieldaten an:

1. In der Karte vorübergehend den Einladungslink als `url` eintragen (App → Einstellungen →
   Gemeinsam nutzen) und die Karte **auf dem Display selbst** einmal laden.
2. Danach die `url` auf `…/Home-App/?wand` ändern.

Beides zusammen (`?wand&haushalt=…`) geht nicht: Die App entfernt den Code aus der Adresse und mit
ihm `wand`, es erscheint die Handy-Ansicht. Der Code liegt im Browser-Speicher des Displays; in einem
normalen Tab statt in der Karte zu verbinden reicht je nach Browser nicht. Nach dem Löschen der
App-Daten wiederholen.

Achtung: Am Wanddisplay schaltet ein einzelner Tipp auf `d1` das Türschloss, ohne Rückfrage.

## 7. HA-Adapter: was es braucht

### Verbindung

WebSocket-API (`wss://<ha>/api/websocket`), weil sie Änderungen sofort meldet:

1. Auf `auth_required` mit `{ "type": "auth", "access_token": "…" }` antworten.
2. `get_states` für den Anfangszustand, `subscribe_events` mit `state_changed` für Änderungen.
3. `call_service` zum Schalten, danach den Zustand aus HA übernehmen.

Stromwerte pro Stunde liefert der Befehl `recorder/statistics_during_period`. Fertige Bibliothek
inklusive Anmeldung: `home-assistant-js-websocket`. Da die App keinen Build hat, gebündelt nach
`js/vendor/` legen, wie das Anthropic-SDK (README).

Es braucht eine Zuordnung App-ID → `entity_id`, z. B. `l1` → `light.stehlampe`. Entitätsnamen sind
keine Geheimnisse, im öffentlichen Repo verraten sie aber die Ausstattung der Wohnung. Besser pro
Gerät speichern oder aus HA lesen (Label oder Bereich).

### Anmeldung

- **Empfohlen:** Anmeldung über HA selbst (`/auth/authorize`, `/auth/token`). `client_id` ist die
  Adresse der App, `redirect_uri` muss auf demselben Host liegen. Das Zugriffstoken gilt 30 Minuten und
  wird per Refresh-Token erneuert. Jede Person meldet sich mit ihrem HA-Konto an und ist einzeln abmeldbar.
- **Einfacher Anfang:** langlebiges Token, von Hand pro Gerät eingetragen.
- In beiden Fällen ein eigenes HA-Konto **ohne Adminrechte** benutzen. Ein Token darf trotzdem alles
  schalten, was dieses Konto darf.

### CORS

Für REST-Aufrufe (`/api/…`) die App-Adresse freigeben. Eingetragen wird nur die Origin, ohne Pfad:
`https://dasuka1337-boop.github.io`.

- Ab HA 2026.8: Einstellungen → System → Netzwerk → HTTP-Server → erlaubte CORS-Origins. HA startet
  neu und verlangt innert 5 Minuten eine Bestätigung, sonst nimmt es die Änderung zurück.
- Davor: `http: cors_allowed_origins:` in `configuration.yaml`.

Der WebSocket-Weg braucht diese Freigabe nicht, `/auth/token` erlaubt fremde Origins von sich aus.
Die Freigabe gilt für alles unter `dasuka1337-boop.github.io`, also auch andere Pages-Projekte dort.

### Erreichbarkeit

Die App kommt über HTTPS. Browser blockieren von dort grundsätzlich `http://` und `ws://`, HA muss
also **über HTTPS** erreichbar sein, zuhause und unterwegs:

| Weg | Bewertung |
| --- | --- |
| Home Assistant Link (Nabu Casa, früher „Cloud“) | am einfachsten, HTTPS inklusive, keine offenen Ports, kostenpflichtig |
| Tailscale | nichts öffentlich, aber VPN auf jedem Handy; Tailscale-Zertifikat für HTTPS einrichten |
| Eigener Reverse Proxy mit Zertifikat | mehr Pflege; Proxy in HA als vertrauenswürdig eintragen |
| Port einfach öffnen | nicht machen |

Auf `http://homeassistant.local` oder eine lokale IP nicht bauen: Chrome fragt seit Version 142 nach
einer Erlaubnis für das lokale Netz, das geht nur auf sicheren Seiten und in einer Karte nur mit
passendem `allow`. Neue HA-OS-Installationen ab 2026.8 nutzen ausserdem Port 80 statt 8123.

### Variante: App auf HA selbst ablegen

Dateien nach `<config>/www/home-app/`, Aufruf `/local/home-app/index.html?wand`. App und HA haben dann
dieselbe Origin, CORS und Mixed Content entfallen. Dafür:

- Updates kommen nicht mehr automatisch von GitHub Pages, und `/local/` ist ohne Anmeldung lesbar.
- Bei HTTPS legt `sw.js` alle GET-Antworten derselben Origin in den Cache, auch `/api/…`. Vorher dort
  `/api/` und `/auth/` ausnehmen, sonst liegen HA-Daten im Cache und es erscheinen offline alte Werte.

## 8. Reihenfolge und Abnahme

1. HA über HTTPS erreichbar machen, eigenes Konto ohne Adminrechte anlegen.
2. Wanddisplay als Karte einbinden und mit dem Haushalt verbinden (geht unabhängig vom Rest).
3. Adapter `ha` mit **einem Licht** bauen: schalten, dimmen, Änderung am Wandschalter erscheint in der App.
4. Sync für `devices` abschalten, dann Thermostate, Rollläden, Sensoren und Szenen.
5. Türschloss zuletzt, mit Rückfrage vor dem Entriegeln (Handy und Wanddisplay).
6. Prüfen: ohne Netz klare Meldung statt falschem Zustand, falsches Token, Neustart von HA, zwei
   Handys gleichzeitig, Zugriff von unterwegs.

Im Repo: Änderungen per Pull Request. Bei App-Änderungen die Version in `js/version.js` **und** `sw.js`
erhöhen, neue Dateien in `index.html` **und** `SHELL` (`sw.js`) eintragen, bei neuer Schnittstelle
diese Datei nachführen.

## 9. Noch von Philipp bzw. der Smarthome-Seite zu klären

- `entity_id` je Gerät, und welche Geräte es wirklich gibt (die Liste oben ist Demo).
- Zugriff von aussen: Home Assistant Link oder Tailscale?
- Welche Sensoren für CO₂, Feuchte, Temperatur und Strom vorhanden sind.
- HA-Version und Port.

## Quellen

[HTTP-Einstellungen](https://www.home-assistant.io/integrations/http/) ·
[Webseiten-Karte](https://www.home-assistant.io/dashboards/iframe/) ·
[Fernzugriff](https://www.home-assistant.io/docs/configuration/remote/) ·
[Entwickler-Doku (REST, WebSocket, Anmeldung)](https://github.com/home-assistant/developers.home-assistant/tree/master/docs) ·
[Chrome: Zugriff aufs lokale Netz](https://developer.chrome.com/blog/local-network-access)
