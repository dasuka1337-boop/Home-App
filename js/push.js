/* Push-Erinnerungen: Abo im Browser anlegen und im Haushalt (Firebase) hinterlegen.
   Verschickt werden die Nachrichten von scripts/remind.mjs (GitHub Actions, alle 15 Min.). */
window.HomePush = (function () {
  const cfg = (window.HOME_CONFIG || {}).push || {};
  const KEY = 'forestHome.push';
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent);
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!cfg.vapidPublicKey;
  const subId = sub => { let h = 0; for (const c of sub.endpoint) h = (h * 31 + c.charCodeAt(0)) | 0; return 'p' + (h >>> 0).toString(36); };
  const url = id => window.HomeSync.baseUrl() + '/push/' + id + '.json';
  const enabled = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };

  /* Warum es (noch) nicht geht – oder '' wenn alles passt */
  function blocker() {
    if (!window.HomeSync || !HomeSync.configured() || !HomeSync.code()) return 'Erst „Gemeinsam nutzen“ einrichten.';
    if (ios() && !standalone()) return 'Auf dem iPhone erst „Zum Home-Bildschirm“ hinzufügen und die App von dort öffnen.';
    if (!supported()) return 'Dieser Browser unterstützt keine Benachrichtigungen.';
    if (Notification.permission === 'denied') return 'Benachrichtigungen sind in den Einstellungen blockiert.';
    return '';
  }

  async function enable(member) {
    const b = blocker(); if (b) throw new Error(b);
    if (await Notification.requestPermission() !== 'granted') throw new Error('Benachrichtigungen nicht erlaubt.');
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ||
      await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(cfg.vapidPublicKey) });
    const id = subId(sub);
    const r = await fetch(url(id), { method: 'PUT', body: JSON.stringify(JSON.stringify({ sub: sub.toJSON(), member: member ? member.id : '', name: member ? member.name : '', at: Date.now() })) });
    if (!r.ok) throw new Error('Speichern fehlgeschlagen (' + r.status + ')');
    localStorage.setItem(KEY, id);
    reg.showNotification('Erinnerungen sind an', { body: 'Du bekommst Hinweise zu Terminen, Gießen, Wartung und deinen Aufgaben.', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'push-on' });
  }

  async function disable() {
    try {
      const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      const id = localStorage.getItem(KEY) || (sub && subId(sub));
      if (id && window.HomeSync && HomeSync.configured()) await fetch(url(id), { method: 'DELETE' }).catch(() => {});
      if (sub) await sub.unsubscribe();
    } finally { localStorage.removeItem(KEY); }
  }

  /* Zuständige Person aktualisieren, falls am Gerät gewechselt wird */
  async function refresh(member) { if (enabled() && !blocker()) try { await enable(member); } catch (e) {} }

  return { supported, enabled, blocker, enable, disable, refresh };
})();
