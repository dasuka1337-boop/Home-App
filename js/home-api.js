/* Smart-Home-Adapter für Forest Wohnung.
   Einheitliche Schnittstelle: send(device, action, value) -> Promise<{ ok, patch, msg }>
     device: Gerätezustand aus der App, z. B. { id, type, room, name, on, val, target, pos, locked }
     action: 'toggle' (Licht/Schloss), 'dim' (0-100), 'temp' (Zieltemperatur °C), 'pos' (Rollladen 0-100)
     patch:  neuer (Teil-)Zustand des Geräts, msg: Text fürs Aktivitätsprotokoll
   Neue Anbindungen (z. B. Home Assistant, MQTT-Bridge) als weiteren Eintrag in ADAPTERS ergänzen. */
(function () {
  const label = d => d.room + ' ' + d.name + ': ';

  // Demo: rechnet den neuen Zustand lokal aus, ohne echtes Gerät.
  function mockAdapter() {
    return {
      async send(d, action, value) {
        const n = label(d); let p, m;
        if (action === 'toggle' && d.type === 'light') { p = { on: !d.on }; m = n + (p.on ? 'an' : 'aus'); }
        else if (action === 'toggle' && d.type === 'lock') { p = { locked: !d.locked }; m = n + (p.locked ? 'verriegelt' : 'entriegelt'); }
        else if (action === 'dim') { p = { val: +value, on: +value > 0 }; m = n + value + ' %'; }
        else if (action === 'temp') { p = { target: Math.min(30, Math.max(5, +value)) }; m = n + 'Soll ' + p.target.toFixed(1).replace('.', ',') + ' °C'; }
        else if (action === 'pos') { p = { pos: +value }; m = n + value + ' %'; }
        else return { ok: false, patch: {}, msg: 'Aktion nicht unterstützt' };
        return { ok: true, patch: p, msg: m };
      }
    };
  }

  // Echtes Backend: POST {baseUrl}/devices/{id}/actions  Body {action, value}
  // Erwartete Antwort (JSON): { ok: true, patch: {...}, msg: '...' }
  function httpAdapter(cfg) {
    if (!cfg.baseUrl) throw new Error('HOME_CONFIG.baseUrl fehlt');
    const base = cfg.baseUrl.replace(/\/$/, '');
    return {
      async send(d, action, value) {
        const res = await fetch(base + '/devices/' + encodeURIComponent(d.id) + '/actions', {
          method: 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json' }, cfg.token ? { Authorization: 'Bearer ' + cfg.token } : {}),
          body: JSON.stringify({ action, value })
        });
        if (!res.ok) return { ok: false, patch: {}, msg: 'Steuerung meldet Fehler ' + res.status };
        const r = await res.json();
        return { ok: r.ok !== false, patch: r.patch || {}, msg: r.msg || label(d) + action };
      }
    };
  }

  const ADAPTERS = { mock: mockAdapter, http: httpAdapter };

  window.createHomeApi = function (cfg) {
    const make = ADAPTERS[(cfg && cfg.mode) || 'mock'] || mockAdapter;
    return make(cfg || {});
  };
})();
