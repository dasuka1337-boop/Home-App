/* Smart-Home-Adapter für Forest Wohnung.
   Einheitliche Schnittstelle: send(device, action, value) -> Promise<{ ok, patch, msg }>
     device: Gerätezustand aus der App, z. B. { id, type, room, name, on, val, target, pos, locked }
     action: 'toggle' (Licht/Schloss), 'dim' (0-100), 'temp' (Zieltemperatur °C), 'pos' (Rollladen 0-100)
     patch:  neuer (Teil-)Zustand des Geräts, msg: Text fürs Aktivitätsprotokoll
   Zusätzlich (für Dashboard-Kacheln):
     sensors() -> Promise<{ power: { now: W, today: kWh, hours: [24 x kWh] }, air: [{ room, co2, hum, temp }] }>
     scenes()  -> Promise<[{ id, name, icon }]>
     scene(id, devices) -> Promise<{ ok, patches: [{ id, patch }], msg }>
   Neue Anbindungen (z. B. Home Assistant, MQTT-Bridge) als weiteren Eintrag in ADAPTERS ergänzen. */
(function () {
  const label = d => d.room + ' ' + d.name + ': ';

  // Demo: rechnet den neuen Zustand lokal aus, ohne echtes Gerät.
  function mockAdapter() {
    return {
      async send(d, action, value) {
        const n = label(d);
        let p, m;
        if (action === 'toggle' && d.type === 'light') {
          p = { on: !d.on };
          m = n + (p.on ? 'an' : 'aus');
        } else if (action === 'toggle' && d.type === 'lock') {
          p = { locked: !d.locked };
          m = n + (p.locked ? 'verriegelt' : 'entriegelt');
        } else if (action === 'dim') {
          p = { val: +value, on: +value > 0 };
          m = n + value + ' %';
        } else if (action === 'temp') {
          p = { target: Math.min(30, Math.max(5, +value)) };
          m = n + 'Soll ' + p.target.toFixed(1).replace('.', ',') + ' °C';
        } else if (action === 'pos') {
          p = { pos: +value };
          m = n + value + ' %';
        } else return { ok: false, patch: {}, msg: 'Aktion nicht unterstützt' };
        return { ok: true, patch: p, msg: m };
      },
      // Demo-Werte, die sich realistisch über den Tag verändern
      async sensors() {
        const d = new Date(),
          h = d.getHours() + d.getMinutes() / 60,
          w = x => Math.sin(x) * 0.5 + 0.5;
        const load = x => 0.12 + 0.25 * w((x - 7) / 3) + (x > 18 && x < 23 ? 0.35 : 0) + (x > 6 && x < 8 ? 0.2 : 0);
        const hours = Array.from({ length: 24 }, (_, i) => (i <= d.getHours() ? +load(i).toFixed(2) : 0));
        const today = hours.reduce((a, b) => a + b, 0);
        const co2 = (base, people) => Math.round(base + people * 350 * w(h / 2) + (d.getMinutes() % 7) * 6);
        return {
          power: { now: Math.round(load(h) * 1000 + (d.getSeconds() % 10) * 8), today: +today.toFixed(1), hours },
          air: [
            { room: 'Wohnzimmer', co2: co2(520, 1.6), hum: 46, temp: 21.4 },
            { room: 'Schlafzimmer', co2: co2(600, h < 8 || h > 22 ? 2.2 : 0.4), hum: 52, temp: 18.6 },
            { room: 'Küche', co2: co2(480, 0.8), hum: 55, temp: 20.9 },
          ],
        };
      },
      async scenes() {
        return MOCK_SCENES.map(({ id, name, icon }) => ({ id, name, icon }));
      },
      async scene(id, devices) {
        const sc = MOCK_SCENES.find(x => x.id === id);
        if (!sc) return { ok: false, patches: [], msg: 'Szene unbekannt' };
        const patches = devices.map(d => ({ id: d.id, patch: sc.apply(d) })).filter(x => x.patch);
        return { ok: true, patches, msg: 'Szene „' + sc.name + '“' };
      },
    };
  }

  const MOCK_SCENES = [
    {
      id: 'morgen',
      name: 'Guten Morgen',
      icon: 'sun',
      apply: d =>
        d.type === 'blind' ? { pos: 100 } : d.type === 'light' && d.room === 'Küche' ? { on: true, val: 100 } : null,
    },
    {
      id: 'abend',
      name: 'Gemütlich',
      icon: 'moon',
      apply: d =>
        d.type === 'light'
          ? d.room === 'Wohnzimmer'
            ? { on: true, val: 40 }
            : d.room === 'Küche'
              ? { on: true, val: 30 }
              : { on: false }
          : null,
    },
    {
      id: 'film',
      name: 'Film',
      icon: 'film',
      apply: d =>
        d.type === 'light'
          ? d.room === 'Wohnzimmer'
            ? { on: true, val: 10 }
            : { on: false }
          : d.type === 'blind' && d.room === 'Wohnzimmer'
            ? { pos: 0 }
            : null,
    },
    {
      id: 'aus',
      name: 'Alles aus',
      icon: 'power',
      apply: d => (d.type === 'light' ? { on: false } : d.type === 'lock' ? { locked: true } : null),
    },
  ];

  // Echtes Backend: POST {baseUrl}/devices/{id}/actions  Body {action, value}
  // Erwartete Antwort (JSON): { ok: true, patch: {...}, msg: '...' }
  function httpAdapter(cfg) {
    if (!cfg.baseUrl) throw new Error('HOME_CONFIG.baseUrl fehlt');
    const base = cfg.baseUrl.replace(/\/$/, '');
    const hdr = () =>
      Object.assign({ 'Content-Type': 'application/json' }, cfg.token ? { Authorization: 'Bearer ' + cfg.token } : {});
    return {
      async send(d, action, value) {
        const res = await fetch(base + '/devices/' + encodeURIComponent(d.id) + '/actions', {
          method: 'POST',
          headers: Object.assign(
            { 'Content-Type': 'application/json' },
            cfg.token ? { Authorization: 'Bearer ' + cfg.token } : {},
          ),
          body: JSON.stringify({ action, value }),
        });
        if (!res.ok) return { ok: false, patch: {}, msg: 'Steuerung meldet Fehler ' + res.status };
        const r = await res.json();
        return { ok: r.ok !== false, patch: r.patch || {}, msg: r.msg || label(d) + action };
      },
      async sensors() {
        const r = await fetch(base + '/sensors', { headers: hdr() });
        return r.json();
      },
      async scenes() {
        const r = await fetch(base + '/scenes', { headers: hdr() });
        return r.json();
      },
      async scene(id) {
        const r = await fetch(base + '/scenes/' + encodeURIComponent(id), { method: 'POST', headers: hdr() });
        return r.ok ? r.json() : { ok: false, patches: [], msg: 'Szene fehlgeschlagen' };
      },
    };
  }

  const ADAPTERS = { mock: mockAdapter, http: httpAdapter };

  window.createHomeApi = function (cfg) {
    const make = ADAPTERS[(cfg && cfg.mode) || 'mock'] || mockAdapter;
    return make(cfg || {});
  };
})();
