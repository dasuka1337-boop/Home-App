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
    A[el.dataset.a](el);
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target,
    k = f.dataset.form;
  if (!F[k]) return;
  hap('success');
  const d = Object.fromEntries(new FormData(f));
  if (F[k].f.some(x => x[4] && !String(d[x[0]] || '').trim())) return;
  F[k].ok(d);
  save();
  close();
  render();
});
document.addEventListener('input', e => {
  const r = e.target.closest('[data-r]');
  if (r) {
    const v = r.closest('.it').querySelector('.rv');
    if (v) v.textContent = r.value;
  }
});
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
});
window.addEventListener('hashchange', go);
theme();
go();
if (window.HomePush) HomePush.getMember = () => me();
Promise.resolve()
  .then(() => homeApi.scenes && homeApi.scenes())
  .then(r => {
    SCN = r || [];
    if (cur === 'uebersicht' || cur === 'steuerung') render();
  })
  .catch(() => {});
loadSens();
setInterval(loadSens, 30000);
if (!me())
  setTimeout(() => {
    if (!me() && $('#sh').hidden) pickWho();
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
      c2 = migM();
    if (c1 || c2) {
      save();
      render();
    }
  });
  HomeSync.start(
    () => {
      if (!S.lists.some(l => l.id === S.cur) && S.lists[0]) S.cur = S.lists[0].id;
      store();
      render();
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
