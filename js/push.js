/* Push-Erinnerungen: Abo im Browser anlegen und im Haushalt (Firebase) hinterlegen.
   Verschickt werden die Nachrichten von scripts/remind.mjs (GitHub Actions, alle 15 Min.). */
window.HomePush = (function () {
  const cfg = (window.HOME_CONFIG || {}).push || {};
  const KEY = 'forestHome.push';
  const b64 = s => {
    const p = '='.repeat((4 - (s.length % 4)) % 4),
      r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(r, c => c.charCodeAt(0));
  };
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent);
  const supported = () =>
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!cfg.vapidPublicKey;
  const subId = sub => {
    let h = 0;
    for (const c of sub.endpoint) h = (h * 31 + c.charCodeAt(0)) | 0;
    return 'p' + (h >>> 0).toString(36);
  };
  const url = id => window.HomeSync.baseUrl() + '/push/' + id + '.json';
  const tz = () => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
      return '';
    }
  };
  /* Einstellungen pro Handy (werden mit dem Abo im Haushalt gespeichert, remind.mjs liest sie) */
  const DEF = {
    ev: 1, // vor Terminen erinnern
    lead: [60], // Minuten vorher: 15, 30, 60, 120, 1440 (= am Vortag)
    am: 1, // Tagesübersicht am Morgen
    amT: '07:00',
    pm: 0, // Vorschau am Abend auf morgen
    pmT: '20:00',
    inc: { ev: 1, tk: 1, pl: 1, wt: 1 }, // was in Übersicht/Vorschau kommt
    q: 0, // Ruhezeit
    qF: '22:00',
    qT: '07:00',
  };
  function prefs() {
    let p = {};
    try {
      p = JSON.parse(localStorage.getItem(KEY + '.p') || '{}') || {};
    } catch (e) {}
    return Object.assign({}, DEF, p, {
      inc: Object.assign({}, DEF.inc, p.inc),
      lead: Array.isArray(p.lead) ? p.lead : DEF.lead,
    });
  }
  let pt = 0;
  /* Speichern und (kurz verzögert) beim Haushalt nachtragen */
  function setPrefs(p) {
    try {
      localStorage.setItem(KEY + '.p', JSON.stringify(p));
    } catch (e) {}
    clearTimeout(pt);
    return new Promise(res => {
      pt = setTimeout(() => {
        if (!enabled() || blocker()) return res(true);
        enable(api.getMember ? api.getMember() : JSON.parse(localStorage.getItem(KEY + '.m') || 'null'), true).then(
          () => res(true),
          () => res(false),
        );
      }, 700);
    });
  }
  const enabled = () => {
    try {
      return !!localStorage.getItem(KEY);
    } catch (e) {
      return false;
    }
  };

  /* Warum es (noch) nicht geht – oder '' wenn alles passt */
  function blocker() {
    if (!window.HomeSync || !HomeSync.configured() || !HomeSync.code()) return 'Erst „Gemeinsam nutzen“ einrichten.';
    if (ios() && !standalone())
      return 'Auf dem iPhone erst „Zum Home-Bildschirm“ hinzufügen und die App von dort öffnen.';
    if (!supported()) return 'Dieser Browser unterstützt keine Benachrichtigungen.';
    if (Notification.permission === 'denied') return 'Benachrichtigungen sind in den Einstellungen blockiert.';
    return '';
  }

  async function enable(member, quiet) {
    const b = blocker();
    if (b) throw new Error(b);
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('Benachrichtigungen nicht erlaubt.');
    const reg = await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(cfg.vapidPublicKey) }));
    const id = subId(sub);
    const r = await fetch(url(id), {
      method: 'PUT',
      body: JSON.stringify(
        JSON.stringify({
          sub: sub.toJSON(),
          member: member ? member.id : '',
          name: member ? member.name : '',
          tz: tz(),
          prefs: prefs(),
          at: Date.now(),
        }),
      ),
    });
    if (!r.ok) throw new Error('Speichern fehlgeschlagen (' + r.status + ')');
    localStorage.setItem(KEY, id);
    localStorage.setItem(KEY + '.tz', tz());
    localStorage.setItem(KEY + '.m', JSON.stringify(member ? { id: member.id, name: member.name } : null));
    if (quiet) return;
    reg.showNotification('Erinnerungen sind an', {
      body: 'Du bekommst Hinweise zu Terminen, Gießen, Wartung und deinen Aufgaben.',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: 'push-on',
    });
  }

  async function disable() {
    try {
      const reg = await navigator.serviceWorker.ready,
        sub = await reg.pushManager.getSubscription();
      const id = localStorage.getItem(KEY) || (sub && subId(sub));
      if (id && window.HomeSync && HomeSync.configured()) await fetch(url(id), { method: 'DELETE' }).catch(() => {});
      if (sub) await sub.unsubscribe();
    } finally {
      localStorage.removeItem(KEY);
      localStorage.removeItem(KEY + '.tz');
    }
  }

  /* Zuständige Person aktualisieren, falls am Gerät gewechselt wird */
  async function refresh(member, quiet) {
    if (enabled() && !blocker())
      try {
        await enable(member, quiet);
      } catch (e) {}
  }

  /* Zeitzone geändert (z. B. auf Reisen)? Dann still neu melden – Erinnerungen kommen in Ortszeit */
  function checkTz() {
    try {
      if (!enabled() || blocker() || Notification.permission !== 'granted') return;
      if (localStorage.getItem(KEY + '.tz') === tz()) return;
      enable(api.getMember ? api.getMember() : JSON.parse(localStorage.getItem(KEY + '.m') || 'null'), true).catch(
        () => {},
      );
    } catch (e) {}
  }
  setTimeout(checkTz, 4000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkTz();
  });

  const api = { supported, tz, enabled, blocker, enable, disable, refresh, prefs, setPrefs, DEF };
  return api;
})();
