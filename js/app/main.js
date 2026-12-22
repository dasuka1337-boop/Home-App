/* Forest Wohnung – Start: Ereignisse verdrahten, Sync starten.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
Object.assign(A, EA);
const theme = () => {
  S.theme === 'auto'
    ? document.documentElement.removeAttribute('data-theme')
    : (document.documentElement.dataset.theme = S.theme);
};
document.addEventListener('click', e => {
  {
    const a = e.target.closest('#sb a');
    if (a) {
      if (a.target === '_blank') return; // externe Seite (z. B. Claude Console) öffnet daneben, Blatt bleibt offen
      const h = a.getAttribute('href') || '';
      if (h[0] === '#') {
        e.preventDefault();
        close(() => (location.hash = h));
      } else close();
      return;
    }
  }
  if (e.target.closest('nav a')) hap('select');
  {
    const g = e.target.closest('section.card[data-go]');
    if (g && !e.target.closest('[data-a],a,input,button,select,label')) {
      hap('select');
      location.hash = '#' + g.dataset.go;
      return;
    }
  }
  const el = e.target.closest('[data-a]');
  if (el && A[el.dataset.a]) {
    if (!el.disabled) hap(HK[el.dataset.a] || 'light');
    A[el.dataset.a](el, e);
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target,
    k = f.dataset.form;
  if (!F[k]) return;
  const d = Object.fromEntries(new FormData(f));
  if (F[k].f.some(x => x[4] && !String(d[x[0]] || '').trim())) return;
  const nx = F[k].ok(d); // darf eine Funktion zurückgeben, die nach dem Schliessen läuft; false = Eingabe passt nicht
  if (nx === false) return;
  hap('success');
  save();
  close(typeof nx === 'function' ? nx : undefined);
  render();
});
document.addEventListener('input', e => {
  const r = e.target.closest('[data-r]');
  if (r) {
    const v = r.closest('.it').querySelector('.rv');
    if (v) v.textContent = r.value;
    r.style.setProperty('--f', (r.value - r.min) / (r.max - r.min || 1));
  }
});

/* Regler auf dem Handy: Scrollen über einen Regler verstellt ihn nicht mehr.
   Die Regler selbst nehmen keine Berührung an (.touch input[type=range] in polish.css); hier entscheidet
   die erste Bewegung: senkrecht = Seite scrollen, waagrecht = Regler ziehen, Antippen = Wert dorthin. */
if (matchMedia('(pointer: coarse)').matches) {
  document.documentElement.classList.add('touch');
  const TH = 26; // Daumengrösse aus polish.css
  let rg = null,
    lastScroll = 0;
  addEventListener('scroll', () => (lastScroll = Date.now()), { passive: true });
  const rangeAt = (x, y) =>
    [...document.querySelectorAll('input[type=range]')].find(r => {
      const b = r.getBoundingClientRect();
      return !r.disabled && b.width && x >= b.left - 4 && x <= b.right + 4 && y >= b.top && y <= b.bottom;
    });
  const setR = (r, x) => {
    const b = r.getBoundingClientRect(),
      min = +r.min || 0,
      max = r.max === '' ? 100 : +r.max,
      st = +r.step || 1,
      f = Math.min(1, Math.max(0, (x - b.left - TH / 2) / (b.width - TH))),
      v = Math.min(max, Math.max(min, min + Math.round((f * (max - min)) / st) * st));
    if (String(v) !== r.value) {
      r.value = v;
      r.dispatchEvent(new Event('input', { bubbles: true }));
      hap('select');
    }
  };
  document.addEventListener(
    'touchstart',
    e => {
      const t = e.touches[0],
        r = e.touches.length === 1 && rangeAt(t.clientX, t.clientY);
      rg = r
        ? { r, x: t.clientX, y: t.clientY, v: r.value, t: Date.now(), fling: Date.now() - lastScroll < 250 }
        : null;
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    e => {
      if (!rg) return;
      const t = e.touches[0],
        dx = t.clientX - rg.x,
        dy = t.clientY - rg.y;
      if (!rg.drag) {
        if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) return void (rg = null); // scrollen
        if (Math.abs(dx) < 8) return;
        rg.drag = true;
        rg.r.classList.add('drag');
      }
      if (e.cancelable) e.preventDefault();
      setR(rg.r, t.clientX);
    },
    { passive: false },
  );
  document.addEventListener('touchend', e => {
    if (!rg) return;
    const g = rg;
    rg = null;
    g.r.classList.remove('drag');
    if (!g.drag && !g.fling && Date.now() - g.t < 500) setR(g.r, e.changedTouches[0].clientX);
    if (g.r.value !== g.v) g.r.dispatchEvent(new Event('change', { bubbles: true }));
  });
  document.addEventListener('touchcancel', () => {
    if (rg) rg.r.classList.remove('drag');
    rg = null;
  });
}
document.addEventListener('change', e => {
  const r = e.target.closest('[data-r]');
  if (r) {
    hap('select');
    act(r.dataset.id, r.dataset.r, r.value);
    render();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sh').hidden) close();
  // Antippbare Einträge (role=button) auch per Tastatur öffnen
  const r = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[role="button"][data-a]');
  if (r && r === e.target) {
    e.preventDefault();
    r.click();
  }
});
/* Neuzeichnen von aussen (Sync, Sensoren): nicht mitten in einen Tipp oder eine Eingabe hinein –
   sonst geht der Tipp verloren oder die Tastatur schliesst sich. Dann kurz später nachholen. */
let lastTouch = 0;
['touchstart', 'touchmove', 'pointerdown'].forEach(t =>
  document.addEventListener(t, () => (lastTouch = Date.now()), { passive: true, capture: true }),
);
const softRender = () => {
  clearTimeout(softRender.t);
  const ae = document.activeElement,
    typing = ae && ae !== document.body && ae.closest('#app') && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && !(ae.type === 'range' && !ae.matches(':active, .drag'));
  if (Date.now() - lastTouch < 1200 || typing) softRender.t = setTimeout(softRender, 900);
  else render();
};
window.addEventListener('hashchange', go);
theme();
/* Aus einer anderen App geteilt (Android: Teilen → Forest Wohnung, share_target im Manifest):
   Link oder Text gleich als Rezept übernehmen – mit Claude, sonst mit dem eingebauten Erkenner. */
{
  const q = new URLSearchParams(location.search),
    parts = [];
  // Titel zuerst (wird ohne Claude zum Namen); was schon in einem anderen Teil steht, nicht doppelt
  ['teilen_titel', 'teilen_text', 'teilen_link'].forEach(k => {
    const v = (q.get(k) || '').trim();
    if (!v || parts.some(x => x.includes(v))) return;
    for (let i = parts.length - 1; i >= 0; i--) if (v.includes(parts[i])) parts.splice(i, 1);
    parts.push(v);
  });
  if (parts.length) {
    history.replaceState(null, '', location.pathname + '#essen');
    setTimeout(() => recForm(null, { txt: parts.join('\n'), go: true }), 400);
  }
}
go();
if (window.HomePush) HomePush.getMember = () => me();
Promise.resolve()
  .then(() => homeApi.scenes && homeApi.scenes())
  .then(r => {
    SCN = r || [];
    if (cur === 'uebersicht' || cur === 'steuerung') softRender();
  })
  .catch(() => {});
loadSens();
setInterval(loadSens, 30000);
if (!ich() && !WAND && !SEITE)
  setTimeout(() => {
    if (!ich() && $('#sh').hidden) pickWho();
  }, 1200);
/* Blatt per Wischen nach unten schliessen */
{
  const pn = $('.pn');
  let y0 = null,
    dy = 0;
  pn.addEventListener(
    'touchstart',
    e => {
      if (pn.scrollTop > 0 && !e.target.closest('.grab,h2')) return;
      y0 = e.touches[0].clientY;
      dy = 0;
      pn.style.transition = 'none';
    },
    { passive: true },
  );
  pn.addEventListener(
    'touchmove',
    e => {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy > 0) {
        pn.style.transform = `translateY(${dy}px)`;
        if (e.cancelable) e.preventDefault();
      } else {
        y0 = null;
        pn.style.transform = '';
      }
    },
    { passive: false },
  );
  pn.addEventListener('touchend', () => {
    if (y0 === null) return;
    y0 = null;
    pn.style.transition = 'transform .2s ease-out';
    if (dy > 90) {
      hap('light');
      pn.style.transform = 'translateY(100%)';
      setTimeout(() => {
        close();
        pn.style.transform = '';
        pn.style.transition = '';
      }, 200);
    } else pn.style.transform = '';
  });
}
if (window.HomeSync) {
  HomeSync.onSynced(() => {
    const c1 = migR(),
      c2 = migM(),
      c3 = pruneEv();
    if (c1 || c2 || c3) {
      save();
      render();
    }
    // nach „Anderem Haushalt beitreten“: Erinnerungen beim neuen Haushalt wieder einschalten
    let mv = null;
    try {
      mv = localStorage.getItem('forestHome.pushMove');
      localStorage.removeItem('forestHome.pushMove');
    } catch (e) {}
    if (mv && window.HomePush)
      HomePush.enable(me(), true).then(
        () => toast('Erinnerungen sind auch im neuen Haushalt an'),
        () => {},
      );
  });
  HomeSync.start(
    () => {
      if (!S.lists.some(l => l.id === S.cur) && S.lists[0]) S.cur = S.lists[0].id;
      store();
      softRender();
    },
    () => S,
  );
  HomeSync.onStatus(() => {
    const x = $('#syncst');
    if (x) x.textContent = HomeSync.status();
  });
}

/* Tastatur: Blatt bleibt darüber sichtbar.
   Android nutzt interactive-widget=resizes-content (index.html); iOS verkleinert nur den sichtbaren
   Bereich – dort schieben wir das Blatt um die Tastaturhöhe nach oben. */
if (window.visualViewport) {
  const vv = window.visualViewport;
  const kb = () =>
    document.documentElement.style.setProperty(
      '--kb',
      Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px',
    );
  vv.addEventListener('resize', kb);
  vv.addEventListener('scroll', kb);
}
document.addEventListener('focusin', e => {
  const f = e.target.closest('#sb input, #sb textarea, #sb select');
  if (f) setTimeout(() => f.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
});

/* Tastatur offen (sichtbare Höhe deutlich kleiner als ohne Eingabe) → body.kbd:
   untere Leiste weg, Suchfeld unter den Kopf scrollen, damit die Treffer darunter sichtbar sind. */
const editable = el =>
  !!el &&
  (el.tagName === 'TEXTAREA' ||
    el.isContentEditable ||
    (el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|reset|color|file|image)$/.test(el.type)));
const visH = () => (window.visualViewport ? visualViewport.height : innerHeight);
let baseH = visH();
const toTop = f => {
  const hd = $('header');
  scrollTo({ top: Math.max(0, f.getBoundingClientRect().top + scrollY - (hd ? hd.offsetHeight : 0) - 10) });
};
const kbd = () => {
  const ae = document.activeElement,
    h = visH();
  if (!editable(ae)) baseH = h;
  const on = editable(ae) && h < baseH - 120,
    was = document.body.classList.contains('kbd');
  document.body.classList.toggle('kbd', on);
  if (on && !was && ae.matches('main .srch')) setTimeout(() => toTop(ae), 60);
};
if (window.visualViewport) visualViewport.addEventListener('resize', kbd);
addEventListener('resize', kbd);
document.addEventListener('focusin', e => {
  kbd();
  if (document.body.classList.contains('kbd') && e.target.matches('main .srch')) setTimeout(() => toTop(e.target), 60);
});
document.addEventListener('focusout', () => setTimeout(kbd, 50));
document.addEventListener(
  'scroll',
  e => e.target.classList && e.target.classList.contains('chips') && fadeRow(e.target),
  { capture: true, passive: true },
);
addEventListener('resize', fadeRows);
