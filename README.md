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
| `js/app.js` | Module Übersicht, Einkauf, Termine, Wartung, Pflanzen, Aufgaben, Steuerung |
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
