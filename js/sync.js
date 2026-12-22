/* Gemeinsame Daten für mehrere Personen (z. B. Einkaufsliste für zwei).
   Speicher: Firebase Realtime Database über REST, ohne SDK.
   Ein Haushalt = zufälliger Code; wer den Einladungslink (?haushalt=CODE) öffnet, teilt die Daten.
   Ohne sync.firebaseUrl in js/config.js bleibt alles nur lokal auf dem Gerät.

   Robust (v2):
   - Jeder Eintrag (Artikel, Termin, Aufgabe …) wird einzeln gespeichert: homes/CODE/v2/<sammlung>/<id>.
     Gleichzeitige Änderungen an verschiedenen Einträgen gehen nicht mehr verloren.
   - Pro Eintrag gewinnt die neueste Änderung (Zeitstempel _u). Gelöschtes bleibt als Grabstein (_d).
   - Änderungen ohne Netz landen in einer Warteschlange (localStorage) und werden nachgeschickt. */
window.HomeSync = (function () {
  const cfg = (window.HOME_CONFIG || {}).sync || {};
  const LOCAL_ONLY = ['cur', 'theme']; // pro Gerät, wird nicht geteilt
  const COLLS = [
    'lists',
    'items',
    'events',
    'maint',
    'plants',
    'tasks',
    'ideas',
    'members',
    'devices',
    'history',
    'recipes',
    'meals',
    'away',
    'moments',
    'bucket',
  ];
  // Echte Geräte (Home Assistant): Zustand kommt von dort und bleibt auf diesem Gerät
  const DEV_LOCAL = window.HOME_LIVE ? ['devices', 'log'] : [];
  DEV_LOCAL.forEach(k => {
    LOCAL_ONLY.push(k);
    if (COLLS.includes(k)) COLLS.splice(COLLS.indexOf(k), 1);
  });
  const META = '_meta'; // alles andere (z. B. Protokoll) als Ganzes
  const CODE_KEY = 'forestHome.household';
  const LS = k => 'forestHome.sync.' + k;
  let code = null,
    onChange = null,
    getState = null,
    timer = null,
    es = null,
    retry = null,
    lastMsg = 0;
  let status = 'aus',
    listeners = [],
    ready = false,
    synced = [];
  let shadow = {},
    pending = {}; // shadow: zuletzt bekannter Inhalt je Schlüssel, pending: noch nicht gesendet

  try {
    const q = new URLSearchParams(location.search).get('haushalt');
    if (q && /^[a-z0-9]{8,40}$/i.test(q)) {
      localStorage.setItem(CODE_KEY, q.toLowerCase());
      // Code nicht in der Adresszeile lassen, anderes (z. B. ?wand) behalten
      const p = new URLSearchParams(location.search);
      p.delete('haushalt');
      const r = p.toString().replace(/=(?=&|$)/g, '');
      history.replaceState(null, '', location.pathname + (r ? '?' + r : '') + location.hash);
    }
    code = localStorage.getItem(CODE_KEY);
  } catch (e) {}

  const configured = () => !!cfg.firebaseUrl;
  const base = () => cfg.firebaseUrl.replace(/\/$/, '') + '/homes/' + encodeURIComponent(code);
  const nPending = () => Object.keys(pending).length;
  const setStatus = s => {
    status = s;
    listeners.forEach(f => f(s));
  };
  const load = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(LS(k) + '.' + code)) || d;
    } catch (e) {
      return d;
    }
  };
  const persist = () => {
    try {
      localStorage.setItem(LS('shadow') + '.' + code, JSON.stringify(shadow));
      localStorage.setItem(LS('pending') + '.' + code, JSON.stringify(pending));
      localStorage.setItem(LS('ready') + '.' + code, ready ? '1' : '');
    } catch (e) {}
  };
  const strip = o => {
    const c = Object.assign({}, o);
    delete c._u;
    return JSON.stringify(c);
  };

  /* Alle geteilten Einträge des Zustands als {schlüssel: objekt} */
  function entries(S) {
    const out = {};
    COLLS.forEach(c =>
      (S[c] || []).forEach(e => {
        if (e && e.id) out[c + '/' + e.id] = e;
      }),
    );
    for (const k in S) if (!COLLS.includes(k) && !LOCAL_ONLY.includes(k)) out[META + '/' + k] = { v: S[k] };
    return out;
  }

  /* Lokale Änderungen erkennen, mit Zeitstempel versehen und vormerken */
  function stamp(S) {
    const now = Date.now(),
      cur = entries(S);
    for (const k in cur) {
      const c = strip(cur[k]);
      if (shadow[k] !== c) {
        shadow[k] = c;
        const e = Object.assign({}, cur[k], { _u: now });
        if (!k.startsWith(META)) cur[k]._u = now;
        pending[k] = e;
      }
    }
    for (const k in shadow)
      if (!(k in cur) && shadow[k] !== 'DEL') {
        shadow[k] = 'DEL';
        pending[k] = { _d: 1, _u: now };
      }
    persist();
  }

  function flush() {
    clearTimeout(timer);
    if (!configured() || !code || !ready || !nPending()) {
      if (ready) setStatus(es ? 'verbunden' : status);
      return;
    }
    const sent = {},
      body = {};
    for (const k in pending) {
      sent[k] = pending[k]._u;
      body['v2/' + k] = JSON.stringify(pending[k]);
    }
    fetch(base() + '.json', { method: 'PATCH', body: JSON.stringify(body) })
      .then(r => {
        if (!r.ok) throw new Error(r.status);
        for (const k in sent) if (pending[k] && pending[k]._u === sent[k]) delete pending[k];
        persist();
        setStatus('verbunden');
      })
      .catch(() => {
        setStatus('offline – ' + nPending() + ' Änderung(en) warten');
        clearTimeout(retry);
        retry = setTimeout(flush, 15000);
      });
  }

  /* Einen Eintrag aus dem Netz übernehmen (neueste Änderung gewinnt) */
  function applyOne(S, k, raw) {
    if (raw == null) return false;
    let r;
    try {
      r = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (e) {
      return false;
    }
    const p = pending[k];
    if (p && p._u >= (r._u || 0)) return false; // eigene, neuere Änderung wartet noch
    if (p) delete pending[k];
    const [c, id] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)];
    if (c === META) {
      if (r._d || DEV_LOCAL.includes(id)) return false;
      const nv = JSON.stringify({ v: r.v });
      if (shadow[k] === nv) return false;
      shadow[k] = nv;
      S[id] = r.v;
      return true;
    }
    if (!COLLS.includes(c)) return false;
    const arr = (S[c] = S[c] || []),
      i = arr.findIndex(e => e.id === id);
    if (r._d) {
      shadow[k] = 'DEL';
      if (i < 0) return false;
      arr.splice(i, 1);
      return true;
    }
    const e = Object.assign({}, r);
    const nv = strip(e);
    if (shadow[k] === nv && i >= 0) return false;
    shadow[k] = nv;
    if (i >= 0) arr[i] = e;
    else arr.push(e);
    return true;
  }

  /* Firebase-Ereignis (put/patch) in einzelne Schlüssel zerlegen */
  function pairs(path, data) {
    const segs = path.split('/').filter(Boolean),
      out = [];
    const walk = (segs, d) => {
      if (segs.length >= 2) {
        out.push([segs[0] + '/' + segs.slice(1).join('/'), d]);
        return;
      }
      if (!d || typeof d !== 'object') return;
      for (const k in d) walk(segs.concat(k.split('/').filter(Boolean)), d[k]);
    };
    walk(segs, data);
    return out;
  }

  async function firstSync(tree) {
    const S = getState();
    if (tree) {
      // Haushalt hat schon Daten: diese übernehmen
      const keep = {};
      for (const k in pending) keep[k] = pending[k];
      COLLS.forEach(c => {
        S[c] = [];
      });
      shadow = {};
      pending = {};
      pairs('/', tree).forEach(([k, v]) => applyOne(S, k, v));
      for (const k in keep) pending[k] = keep[k];
    } else {
      // noch leer: alte Version (v1) übernehmen, sonst lokale Daten
      try {
        const old = await fetch(base() + '/state.json').then(r => r.json());
        if (old && old.json) {
          const o = JSON.parse(old.json);
          delete o.cur; // Geräte-Einstellungen nicht übernehmen
          delete o.theme;
          DEV_LOCAL.forEach(k => delete o[k]);
          Object.assign(S, o);
        }
      } catch (e) {}
      shadow = {};
    }
    ready = true;
    stamp(S);
    onChange();
    flush();
    synced.forEach(f => f());
  }

  function listen() {
    if (es) es.close();
    setStatus('verbinde …');
    es = new EventSource(base() + '/v2.json');
    lastMsg = Date.now();
    es.addEventListener('keep-alive', () => {
      lastMsg = Date.now();
    });
    let first = !ready;
    es.addEventListener('put', e => handle(e, 'put'));
    es.addEventListener('patch', e => handle(e, 'patch'));
    function handle(e, kind) {
      lastMsg = Date.now();
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      if (first && kind === 'put' && m.path === '/') {
        first = false;
        firstSync(m.data);
        return;
      }
      const S = getState();
      let changed = false;
      pairs(m.path, m.data).forEach(([k, v]) => {
        if (applyOne(S, k, v)) changed = true;
      });
      persist();
      if (changed) onChange();
      if (kind === 'put' && m.path === '/') synced.forEach(f => f());
      if (!nPending()) setStatus('verbunden');
      else flush();
    }
    es.onopen = () => {
      if (ready) flush();
    };
    es.onerror = () => setStatus(nPending() ? 'offline – ' + nPending() + ' Änderung(en) warten' : 'offline');
  }

  return {
    configured,
    code: () => code,
    status: () => status,
    baseUrl: () => (configured() && code ? base() : ''),
    onStatus(f) {
      listeners.push(f);
    },
    /* nach jedem vollständigen Abgleich mit dem Netz (Start, Neuverbindung) */
    onSynced(f) {
      synced.push(f);
    },
    /* nach jeder lokalen Änderung aufrufen */
    push(S) {
      if (!configured() || !code) return;
      if (ready) stamp(S);
      clearTimeout(timer);
      timer = setTimeout(flush, 300);
    },
    /* start(onChange(), getState()) – einmal beim App-Start; onChange: Zustand wurde aus dem Netz geändert */
    start(cb, get) {
      onChange = cb;
      getState = get;
      if (!configured()) return;
      if (!code) {
        const a = new Uint8Array(12);
        crypto.getRandomValues(a);
        code = Array.from(a, b => (b % 36).toString(36)).join('');
        try {
          localStorage.setItem(CODE_KEY, code);
        } catch (e) {}
      }
      shadow = load('shadow', {});
      pending = load('pending', {});
      // Reste von früher vergessen, sonst würden sie als „gelöscht“ an die Handys gemeldet
      DEV_LOCAL.forEach(d =>
        [shadow, pending].forEach(o =>
          Object.keys(o).forEach(k => (k.startsWith(d + '/') || k === META + '/' + d) && delete o[k]),
        ),
      );
      try {
        ready = localStorage.getItem(LS('ready') + '.' + code) === '1';
      } catch (e) {}
      if (ready) stamp(getState()); // Änderungen seit dem letzten Start vormerken
      listen();
      window.addEventListener('online', () => {
        listen();
      });
      /* Handys schlafen im Hintergrund ein und die Live-Verbindung stirbt oft still:
         beim Zurückkehren und regelmässig prüfen, sonst neu verbinden (lädt alle Änderungen nach) */
      const wake = force => {
        if (document.hidden || !navigator.onLine) return;
        if (force || !es || es.readyState === 2 || Date.now() - lastMsg > 70000) listen();
      };
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) wake(Date.now() - lastMsg > 15000);
      });
      window.addEventListener('pageshow', e => {
        if (e.persisted) wake(true);
      });
      window.addEventListener('focus', () => wake(false));
      setInterval(() => wake(false), 30000);
    },
    /* Diagnose & manuelles Nachladen (Einstellungen → Gemeinsam nutzen) */
    info() {
      return {
        code: code ? code.slice(-4).toUpperCase() : '–',
        pending: nPending(),
        last: lastMsg ? Math.round((Date.now() - lastMsg) / 1000) : -1,
        live: !!es && es.readyState === 1,
      };
    },
    fullCode: () => code || '',
    /* Einem anderen Haushalt beitreten: Code oder ganzer Einladungslink. Danach lädt die App neu und übernimmt dessen Daten. */
    /* Code aus Eingabe lesen: ganzer Einladungslink (…?haushalt=CODE) oder nur der Code */
    parseCode(input) {
      const t = String(input || '').trim(),
        m = t.match(/[?&]haushalt=([a-z0-9]{8,40})\b/i) || t.match(/^([a-z0-9]{8,40})$/i);
      return m ? m[1].toLowerCase() : null;
    },
    join(input) {
      const c = this.parseCode(input);
      if (!c) return false;
      try {
        localStorage.setItem(CODE_KEY, c);
        localStorage.removeItem('forestHome.push');
      } catch (e) {
        return false;
      }
      location.reload();
      return true;
    },
    resync() {
      if (configured() && code) {
        flush();
        listen();
      }
    },
    inviteLink() {
      return code ? location.origin + location.pathname + '?haushalt=' + code : '';
    },
  };
})();
