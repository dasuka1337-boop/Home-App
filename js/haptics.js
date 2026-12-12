/* Haptisches Feedback.
   Android/Chrome: Vibration-API. iPhone (Safari ab iOS 18): Trick über einen versteckten
   System-Schalter (<input type=checkbox switch>), dessen Umschalten das Taptic Engine auslöst. */
window.haptic = (function () {
  const P = { light: 8, medium: 14, heavy: 24, success: [10, 50, 14], warn: [24, 60, 24], select: 5 };
  let ios = null;
  const iosHost = () => {
    if (ios !== null) return ios;
    ios = false;
    if (
      !/iP(hone|ad|od)/.test(navigator.userAgent) &&
      !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    )
      return ios;
    const l = document.createElement('label'),
      i = document.createElement('input');
    i.type = 'checkbox';
    i.setAttribute('switch', '');
    l.appendChild(i);
    l.setAttribute('aria-hidden', 'true');
    l.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9px;top:-9px';
    document.body.appendChild(l);
    ios = l;
    return ios;
  };
  let on = true;
  try {
    on = localStorage.getItem('forestHome.haptics') !== '0';
  } catch (e) {}
  function haptic(kind) {
    if (!on) return;
    // Vor dem ersten Tippen (z. B. App über „Teilen“ geöffnet) blockiert der Browser Vibration ohnehin
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    const p = P[kind] || P.light;
    try {
      if (navigator.vibrate) {
        navigator.vibrate(p);
        return;
      }
      const l = iosHost();
      if (!l) return;
      const n = Array.isArray(p) ? 2 : 1;
      for (let k = 0; k < n; k++) setTimeout(() => l.click(), k * 70);
    } catch (e) {}
  }
  haptic.enabled = () => on;
  haptic.set = v => {
    on = !!v;
    try {
      localStorage.setItem('forestHome.haptics', on ? '1' : '0');
    } catch (e) {}
  };
  return haptic;
})();
