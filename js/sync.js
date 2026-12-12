/* Gemeinsame Daten für mehrere Personen (z. B. Einkaufsliste für zwei).
   Speicher: Firebase Realtime Database über REST, ohne SDK.
   Ein Haushalt = zufälliger Code; wer den Einladungslink (?haushalt=CODE) öffnet, teilt die Daten.
   Ohne sync.firebaseUrl in js/config.js bleibt alles nur lokal auf dem Gerät. */
window.HomeSync = (function () {
  const cfg = (window.HOME_CONFIG || {}).sync || {};
  const LOCAL_ONLY = ['cur', 'theme'];           // pro Gerät, wird nicht geteilt
  const CODE_KEY = 'forestHome.household';
  const me = Math.random().toString(36).slice(2);
  let code = null, onRemote = null, getState = null, timer = null, es = null;
  let status = 'aus', listeners = [];

  try {
    const q = new URLSearchParams(location.search).get('haushalt');
    if (q && /^[a-z0-9]{8,40}$/i.test(q)) {
      localStorage.setItem(CODE_KEY, q);
      history.replaceState(null, '', location.pathname + location.hash);   // Code nicht in der Adresszeile lassen
    }
    code = localStorage.getItem(CODE_KEY);
  } catch (e) {}

  const configured = () => !!cfg.firebaseUrl;
  const url = () => cfg.firebaseUrl.replace(/\/$/, '') + '/homes/' + encodeURIComponent(code) + '/state.json';
  const setStatus = s => { status = s; listeners.forEach(f => f(s)); };
  const shared = S => { const o = {}; for (const k in S) if (!LOCAL_ONLY.includes(k)) o[k] = S[k]; return o; };

  function newCode() {
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    return Array.from(a, b => (b % 36).toString(36)).join('');
  }

  function push(S) {
    if (!configured() || !code) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Als JSON-Text speichern: Firebase verwirft sonst leere Listen.
      const body = JSON.stringify({ json: JSON.stringify(shared(S)), by: me, at: Date.now() });
      fetch(url(), { method: 'PUT', body })
        .then(r => setStatus(r.ok ? 'verbunden' : 'Fehler ' + r.status))
        .catch(() => setStatus('offline'));
    }, 400);
  }

  function listen() {
    if (es) es.close();
    es = new EventSource(url());
    es.addEventListener('put', e => {
      setStatus('verbunden');
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.path !== '/') return;
      if (!m.data || !m.data.json) { push(getState()); return; }   // Haushalt neu: lokale Daten hochladen
      if (m.data.by === me) return;                                  // eigenes Echo
      try { onRemote(JSON.parse(m.data.json)); } catch (x) {}
    });
    es.onerror = () => setStatus('offline');
  }

  return {
    configured, code: () => code, status: () => status,
    onStatus(f) { listeners.push(f); },
    push,
    /* start(onRemote(data), getState()) – einmal beim App-Start aufrufen */
    start(cb, get) {
      onRemote = cb; getState = get;
      if (!configured()) return;
      if (!code) { code = newCode(); try { localStorage.setItem(CODE_KEY, code); } catch (e) {} }
      setStatus('verbinde …');
      listen();
    },
    inviteLink() { return code ? location.origin + location.pathname + '?haushalt=' + code : ''; }
  };
})();
