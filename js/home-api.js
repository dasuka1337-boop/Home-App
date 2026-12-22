/* Smart-Home-Adapter für Forest Wohnung.
   Einheitliche Schnittstelle: send(device, action, value) -> Promise<{ ok, patch, msg }>
     device: Gerätezustand aus der App, z. B. { id, type, room, name, on, val, target, pos }
     action: 'toggle' (Licht), 'dim' (0-100), 'temp' (Zieltemperatur °C), 'pos' (Storen 0-100, 100 = offen),
             'open' / 'stop' / 'close' (Storen)
     patch:  neuer (Teil-)Zustand des Geräts, msg: Text fürs Aktivitätsprotokoll
   Zusätzlich (für Dashboard-Kacheln):
     sensors() -> Promise<{ power: { now: W, today: kWh, hours: [24 x kWh] }, air: [{ room, co2, hum, temp }] }>
     history() -> Promise<[{ t: 'HH:MM', m }]>  heutige Ereignisse, neuste zuerst (nur Home Assistant)
     climate24() -> Promise<[{ room, temp: [[ms, °C]], hum: [[ms, %]] }]>  Verlauf der letzten 24 h (nur Home Assistant)
     scenes()  -> Promise<[{ id, name, icon, room }]>  (ohne room = ganze Wohnung)
     scene(id, devices) -> Promise<{ ok, patches: [{ id, patch }], msg }>
   Mit live: true (Home Assistant) kommt der Zustand vom Gerät statt aus der App:
     devices() -> [device], onChange(f) -> f() bei jeder Änderung; na: true = nicht erreichbar
   Neue Anbindungen (z. B. MQTT-Bridge) als weiteren Eintrag in ADAPTERS ergänzen. */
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
        } else if (action === 'dim') {
          p = { val: +value, on: +value > 0 };
          m = n + value + ' %';
        } else if (action === 'temp') {
          p = { target: Math.min(30, Math.max(5, +value)) };
          m = n + 'Soll ' + p.target.toFixed(1).replace('.', ',') + ' °C';
        } else if (action === 'pos') {
          p = { pos: +value };
          m = n + value + ' %';
        } else if (action === 'open' || action === 'close') {
          p = { pos: action === 'open' ? 100 : 0 };
          m = n + (action === 'open' ? 'auf' : 'zu');
        } else if (action === 'stop') {
          p = {};
          m = n + 'Stopp';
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
      apply: d => (d.type === 'light' ? { on: false } : null),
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
          headers: hdr(),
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

  /* Home Assistant: Die App liegt in HA selbst (/local/home-app/) und läuft dort in einer Webseiten-Karte.
     Sie benutzt die angemeldete Verbindung der umgebenden HA-Seite (window.hassConnection) – es braucht kein Token.
     Welche Geräte gezeigt werden, steht in ha.json neben index.html (nur auf HA, nicht im Repo; Vorlage: docs/ha.beispiel.json).
     Der Zustand kommt immer von HA; patch bleibt leer. Damit der Schalter sofort reagiert, gilt der gewünschte
     Zustand kurz als Vorschau (hope): bis HA ihn meldet, der Befehl scheitert oder WAIT ms vorbei sind. */
  const parentConn = () => {
    try {
      return window.parent !== window ? window.parent.hassConnection || null : null;
    } catch (e) {
      return null; // andere Herkunft, z. B. GitHub Pages in einer HA-Karte
    }
  };
  function haAdapter() {
    let conn = null,
      conf = { devices: [], air: [], scenes: [], notes: {}, power: null, views: {}, zones: {} },
      hours = null, // kWh je Stunde heute, { t, v }
      loaded, // löst scenes() aus, sobald ha.json gelesen ist
      states = {},
      hope = {}, // gerade geschaltet, Bestätigung von HA steht noch aus: { id: { on, val, t } } bzw. { target, t }
      cb = null,
      timer = null;
    const ready = new Promise(ok => (loaded = ok));
    const WAIT = 4000,
      WAIT_HEAT = 20000, // Thermostate melden per Funk zurück, das dauert
      SETTLE = 800; // mehrere Tipps auf + / − als ein Funkbefehl
    const TYPES = { light: 'light.', heat: 'climate.', blind: 'cover.' };
    const NO = 'Home Assistant ist nicht erreichbar';
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(() => cb && cb(), 80);
    };
    const online = () => !!conn && conn.connected !== false;
    const known = e => online() && !!states[e] && !['unavailable', 'unknown'].includes(states[e].s);
    // Raumgruppen melden weiter „an“, wenn alle Lampen stromlos sind; of = Lampen der Gruppe
    const usable = d => known(d.entity) && (!d.of || d.of.some(known));
    const num = v => (typeof v === 'number' ? v : null);
    const met = (d, h) =>
      d.type === 'heat' ? states[d.entity].a.temperature === h.target : (states[d.entity].s === 'on') === h.on;
    // direkt nach dem Öffnen: warten, bis die Verbindung steht (höchstens 10 s)
    const up = async () => {
      for (let i = 0; !online(); i++) {
        if (i > 100) throw new Error(NO);
        await new Promise(r => setTimeout(r, 100));
      }
    };
    const midnight = () => new Date(new Date().setHours(0, 0, 0, 0));
    // Verbrauch je Stunde aus der HA-Statistik, höchstens alle 5 Minuten neu
    const loadHours = async () => {
      if (hours && Date.now() - hours.t < 3e5 && new Date(hours.t) >= midnight()) return hours.v;
      const e = conf.power.energy,
        r = await conn.sendMessagePromise({
          type: 'recorder/statistics_during_period',
          start_time: midnight().toISOString(),
          statistic_ids: [e],
          period: 'hour',
          types: ['change'],
          units: { energy: 'kWh' },
        }),
        v = Array(24).fill(0);
      (r[e] || []).forEach(x => (v[new Date(x.start).getHours()] += Math.max(0, x.change || 0)));
      hours = { t: Date.now(), v: v.map(x => +x.toFixed(2)) };
      return hours.v;
    };
    const call = async (entity, service, data) => {
      let t;
      try {
        await Promise.race([
          conn.sendMessagePromise({
            type: 'call_service',
            domain: entity.split('.')[0],
            service,
            service_data: data || {},
            target: { entity_id: entity },
          }),
          new Promise((_, no) => (t = setTimeout(() => no({ timeout: true }), 8000))),
        ]);
      } finally {
        clearTimeout(t);
      }
    };
    const expect = (id, h, ms) => {
      h.t = Date.now() + ms;
      hope[id] = h;
      setTimeout(() => {
        if (hope[id] !== h) return;
        delete hope[id];
        changed();
      }, ms);
      return h;
    };
    // Format von subscribe_entities: a = neu, c = geändert (+ / -), r = entfernt
    const onMsg = m => {
      for (const e in m.a || {}) states[e] = { s: m.a[e].s, a: m.a[e].a || {} };
      for (const e in m.c || {}) {
        const x = states[e],
          add = m.c[e]['+'],
          rem = m.c[e]['-'];
        if (!x) continue;
        if (add && add.s !== undefined) x.s = add.s;
        if (add && add.a) x.a = Object.assign({}, x.a, add.a);
        if (rem && rem.a) {
          x.a = Object.assign({}, x.a);
          rem.a.forEach(k => delete x.a[k]);
        }
      }
      (m.r || []).forEach(e => delete states[e]);
      conf.devices.forEach(d => {
        const h = hope[d.id];
        if (h && !h.wait && (!known(d.entity) || met(d, h))) delete hope[d.id];
      });
      changed();
    };
    const start = async () => {
      const r = await fetch('ha.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('ha.json fehlt');
      const j = await r.json();
      conf = {
        devices: (j.devices || []).filter(d => d && d.id && d.entity && d.entity.startsWith(TYPES[d.type] || '?')),
        air: (j.air || []).filter(x => x && x.room && x.entity),
        scenes: (j.scenes || []).filter(x => x && x.id && x.name && /^(scene|script)\./.test(x.entity)),
        notes: j.notes || {},
        views: j.views || {},
        zones: j.zones || {},
        power: j.power && j.power.now && j.power.energy ? j.power : null,
      };
      loaded();
      changed();
      const c = (await parentConn()) || {};
      if (!c.conn) throw new Error('nicht in Home Assistant geöffnet');
      const ids = [...new Set(conf.devices.concat(conf.air, conf.power ? { entity: conf.power.now } : []).flatMap(x => [x.entity, ...(x.of || [])]))];
      if (ids.length) await c.conn.subscribeMessage(onMsg, { type: 'subscribe_entities', entity_ids: ids });
      conn = c.conn;
      // Nach einem Abbruch meldet HA alle Zustände neu; bis dahin gilt keiner der alten
      conn.addEventListener('disconnected', () => {
        states = {};
        hope = {};
        changed();
      });
      conn.addEventListener('ready', changed);
      changed();
    };
    const boot = () => start().catch(() => setTimeout(boot, 15000));
    boot();
    return {
      live: true,
      onChange(f) {
        cb = f;
      },
      note: k => conf.notes[k] || '',
      // Räume eines Szenen-Bereichs, z. B. „Wohnen & Essen“ -> Wohnzimmer, Esszimmer
      zone: r => conf.zones[r] || [r],
      hasView: k => !!conf.views[k],
      // Detailseite als eigene Ansicht im umgebenden HA-Dashboard öffnen; false: gibt es nicht
      openView(k) {
        const v = conf.views[k];
        if (!v || window.parent === window) return false;
        try {
          const p = window.parent,
            dash = p.location.pathname.split('/')[1];
          p.history.pushState(null, '', '/' + dash + '/' + v);
          p.dispatchEvent(new p.CustomEvent('location-changed', { detail: { replace: false } }));
          return true;
        } catch (e) {
          return false;
        }
      },
      // na = kein Zustand bekannt (Lampe stromlos, HA weg): nicht als „aus“ anzeigen
      devices() {
        return conf.devices.map(c => {
          const { id, type, room, name } = c,
            d = { id, type, room, name },
            ok = usable(c),
            x = ok ? states[c.entity] : { s: '', a: {} },
            h = hope[id] && hope[id].t > Date.now() ? hope[id] : null;
          if (c.sub) d.sub = true; // einzelne Lampe eines Raums: nur auf der Seite „Steuerung“
          if (!ok) d.na = true;
          if (type === 'heat')
            return Object.assign(d, {
              cur: num(x.a.current_temperature),
              hum: num(x.a.current_humidity),
              target: ok && h ? h.target : x.s === 'off' ? null : num(x.a.temperature),
            });
          if (type === 'blind')
            return Object.assign(d, {
              pos: num(x.a.current_position) ?? (x.s === 'closed' ? 0 : 100),
              set: num(x.a.current_position) != null, // ohne Positionsangabe nur auf / Stopp / zu
              move: x.s === 'opening' || x.s === 'closing',
            });
          if (!ok) return Object.assign(d, { on: false, val: null });
          if (h) return Object.assign(d, { on: h.on, val: h.on ? h.val : null });
          const on = x.s === 'on',
            b = x.a.brightness;
          return Object.assign(d, { on, val: on && b != null ? Math.max(1, Math.round(b / 2.55)) : null });
        });
      },
      async send(d, action, value) {
        const c = conf.devices.find(x => x.id === d.id);
        if (!c) return { ok: false, msg: 'Gerät unbekannt' };
        if (!online()) return { ok: false, msg: NO };
        if (!usable(c)) return { ok: false, msg: label(d) + 'nicht erreichbar' };
        const x = states[c.entity],
          h0 = hope[c.id];
        let service, data, m, h;
        if (c.type === 'light' && action === 'toggle') {
          const now = h0 && h0.t > Date.now() ? h0.on : x.s === 'on';
          service = now ? 'turn_off' : 'turn_on';
          m = now ? 'aus' : 'an';
        } else if (c.type === 'light' && action === 'dim') {
          const v = Math.min(100, Math.max(0, Math.round(+value)));
          service = v ? 'turn_on' : 'turn_off';
          if (v) data = { brightness_pct: v };
          m = v + ' %';
        } else if (c.type === 'heat' && action === 'temp' && Number.isFinite(+value)) {
          const v = Math.min(x.a.max_temp ?? 30, Math.max(x.a.min_temp ?? 5, Math.round(+value * 2) / 2));
          service = 'set_temperature';
          data = { temperature: v };
          m = 'Soll ' + v.toFixed(1).replace('.', ',') + ' °C';
          h = expect(c.id, { target: v, wait: true }, WAIT_HEAT);
          await new Promise(ok => setTimeout(ok, SETTLE));
          if (hope[c.id] !== h) return { ok: true, skip: true }; // inzwischen weiter verstellt
          h.wait = false;
        } else if (c.type === 'blind' && action === 'pos') {
          const v = Math.min(100, Math.max(0, Math.round(+value)));
          service = 'set_cover_position';
          data = { position: v };
          m = v + ' % offen';
        } else if (c.type === 'blind' && ['open', 'stop', 'close'].includes(action)) {
          service = action + '_cover';
          m = { open: 'auf', stop: 'Stopp', close: 'zu' }[action];
        } else return { ok: false, msg: 'Aktion nicht unterstützt' };
        if (c.type === 'light')
          h = expect(c.id, { on: service === 'turn_on', val: data ? data.brightness_pct : null }, WAIT);
        try {
          await call(c.entity, service, data);
        } catch (e) {
          if (h && hope[c.id] === h) delete hope[c.id];
          return { ok: false, msg: e && e.timeout ? NO : label(d) + 'Befehl fehlgeschlagen' };
        }
        return { ok: true, patch: {}, msg: label(d) + m };
      },
      // Raumwerte aus Thermostaten; CO₂ und Strom gibt es (noch) nicht und fehlen darum ganz
      async sensors() {
        const air = conf.air
          .filter(x => known(x.entity) && typeof states[x.entity].a.current_temperature === 'number')
          .map(x => {
            const a = states[x.entity].a;
            return { room: x.room, temp: a.current_temperature, hum: a.current_humidity ?? null };
          });
        let power = null;
        if (conf.power && known(conf.power.now)) {
          const x = states[conf.power.now],
            w = parseFloat(x.s) * (x.a.unit_of_measurement === 'kW' ? 1000 : 1);
          try {
            const h = await loadHours();
            if (Number.isFinite(w)) power = { now: Math.round(w), today: h.reduce((a, b) => a + b, 0), hours: h };
          } catch (e) {}
        }
        return { power, air };
      },
      // Verlauf aus der HA-Statistik (5-Minuten-Mittel) der Fühler temp / humid je Thermostat
      async climate24() {
        await up();
        const H = conf.devices.filter(d => d.type === 'heat' && d.temp);
        if (!H.length) return [];
        const r = await conn.sendMessagePromise({
            type: 'recorder/statistics_during_period',
            start_time: new Date(Date.now() - 864e5).toISOString(),
            statistic_ids: H.flatMap(d => [d.temp, d.humid]).filter(Boolean),
            period: '5minute',
            types: ['mean'],
          }),
          pts = e => (r[e] || []).filter(x => x.mean != null).map(x => [+new Date(x.start), x.mean]);
        return H.map(d => ({ room: d.room, temp: pts(d.temp), hum: pts(d.humid) }));
      },
      // Aus dem Logbuch von HA: enthält auch Wandschalter, Hue-App und Automationen
      async history() {
        await up();
        const D = {};
        conf.devices.filter(d => !d.sub).forEach(d => (D[d.entity] = d));
        conf.scenes.forEach(x => (D[x.entity] = D[x.entity] || Object.assign({ type: 'scene' }, x)));
        const r = await conn.sendMessagePromise({
          type: 'logbook/get_events',
          start_time: midnight().toISOString(),
          entity_ids: Object.keys(D),
        });
        const TXT = {
          light: { on: 'an', off: 'aus' },
          blind: { open: 'offen', closed: 'zu' },
          heat: { off: 'Heizung aus', heat: 'Heizung manuell', auto: 'Heizung nach Zeitplan' },
        };
        return r
          .map(e => {
            const d = D[e.entity_id];
            if (!d) return null;
            const t = new Date(e.when * 1000).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
            if (d.type === 'scene') {
              // Skripte melden Start und Ende, Szenen ihren Zeitpunkt
              if (e.state === 'off' || e.state === 'unavailable' || e.state === 'unknown') return null;
              return { w: e.when, t, k: 'scene', m: 'Szene „' + (d.room ? d.room + ': ' : '') + d.name + '“' };
            }
            const s = (TXT[d.type] || {})[e.state];
            return s ? { w: e.when, t, k: d.type, m: (d.name === d.room ? d.room : d.room + ' ' + d.name) + ': ' + s } : null;
          })
          .filter(Boolean)
          .sort((a, b) => b.w - a.w)
          .slice(0, 60);
      },
      async scenes() {
        await ready;
        return conf.scenes.map(({ id, name, icon, room }) => ({ id, name, icon, room }));
      },
      async scene(id) {
        const x = conf.scenes.find(y => y.id === id);
        if (!x) return { ok: false, patches: [], msg: 'Szene unbekannt' };
        if (!online()) return { ok: false, patches: [], msg: NO };
        try {
          await call(x.entity, 'turn_on');
        } catch (e) {
          return { ok: false, patches: [], msg: e && e.timeout ? NO : 'Szene „' + x.name + '“ fehlgeschlagen' };
        }
        return { ok: true, patches: [], msg: 'Szene „' + (x.room ? x.room + ': ' : '') + x.name + '“' };
      },
    };
  }

  const ADAPTERS = { mock: mockAdapter, http: httpAdapter, ha: haAdapter };

  /* Auf HA abgelegt oder in HA eingebettet (gleiche Herkunft): immer echte Geräte, nie Demo-Werte.
     js/sync.js liest HOME_LIVE: Geräte und Protokoll werden dann nicht mit den Handys geteilt. */
  window.HOME_LIVE = location.pathname.startsWith('/local/') || !!parentConn();
  if (window.HOME_LIVE) (window.HOME_CONFIG = window.HOME_CONFIG || {}).mode = 'ha';

  window.createHomeApi = function (cfg) {
    const make = ADAPTERS[(cfg && cfg.mode) || 'mock'] || mockAdapter;
    return make(cfg || {});
  };
})();
