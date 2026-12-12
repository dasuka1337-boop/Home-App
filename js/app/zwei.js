/* Forest Wohnung – „Wir zwei“: Momente-Tagebuch (ein Tipp = ein Eintrag, Zähler pro Woche/Monat/Jahr,
   Kalender) und eine gemeinsame Ideenliste zum Abhaken. Bewusst neutral benannt: Die Kachel lässt sich pro
   Gerät ausblenden (Übersicht anpassen), der Bereich ist dann über die Einstellungen erreichbar.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
let ZM = 0, // Kalender: Monate zurück (0 = dieser Monat)
  ZALL = false, // Tagebuch: alle Einträge zeigen
  ZLAST = ''; // zuletzt gezogene Zufalls-Idee
const ZSUG = [
  'Massage-Abend mit Kerzen',
  'Hotelnacht in der Stadt',
  'Wellness-Tag mit Sauna',
  'Frühstück im Bett',
  'Zusammen baden',
  'Picknick bei Sonnenuntergang',
  'Tanzabend zu zweit',
  'Wochenende ohne Handy',
];
const zDay = s => {
  const n = diff(s, today());
  if (n === 0) return 'Heute';
  if (n === 1) return 'Gestern';
  return fmt(s, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(s.slice(0, 4) !== today().slice(0, 4) && { year: 'numeric' }),
  });
};
const zStats = () => {
  const M = S.moments || [],
    t = today(),
    w = wk(t),
    c = f => M.filter(f).length;
  const first = M.reduce((a, x) => (x.date < a ? x.date : a), t),
    weeks = Math.min(12, Math.max(1, Math.ceil((diff(first, t) + 1) / 7))),
    from = addD(t, -weeks * 7);
  return {
    w: c(x => wk(x.date) === w),
    m: c(x => x.date.slice(0, 7) === t.slice(0, 7)),
    y: c(x => x.date.slice(0, 4) === t.slice(0, 4)),
    avg: c(x => x.date > from && x.date <= t) / weeks,
    last: M.reduce((a, x) => (x.date <= t && x.date > a ? x.date : a), ''),
  };
};
const zAdd = (date, t, note) => {
  const x = { id: uid(), date, t, note, by: who(), byId: (me() || {}).id || '' };
  (S.moments = S.moments || []).push(x);
  save();
  render();
  toast('Moment eingetragen', () => {
    S.moments = (S.moments || []).filter(y => y.id !== x.id);
    save();
    render();
  });
};
const zRow = (x, d) =>
  `<div class="it"><span class="zh">${ic('heart')}</span><div class="grow"><b>${d ? (x.t ? esc(x.t) + ' Uhr' : 'Moment') : zDay(x.date) + (x.t ? ', ' + esc(x.t) : '')}</b>${x.note ? `<div class="pre">${esc(x.note)}</div>` : ''}${x.by ? `<div class="mut by">${esc(x.by)}</div>` : ''}</div>${delb('zdel', x.id, 'Eintrag')}</div>`;
const zHero = () => {
  const st = zStats(),
    t = today(),
    n = st.last ? diff(st.last, t) : -1,
    mon = new Date().toLocaleDateString('de-DE', { month: 'long' });
  return `<section class="card zhero"><div class="zst">${[
    [st.w, 'diese Woche'],
    [st.m, 'im ' + mon],
    [st.y, 'im Jahr ' + t.slice(0, 4)],
  ]
    .map(x => `<div><b>${x[0]}</b><small>${x[1]}</small></div>`)
    .join(
      '',
    )}</div><button class="btn zbtn w" data-a="zlog">${ic('heart')}Moment eintragen</button><div class="zsub"><span class="mut">${n < 0 ? 'Ein Tipp genügt – Datum und Notiz sind freiwillig.' : `Ø ${nums(st.avg.toFixed(1))} pro Woche · zuletzt ${n === 0 ? 'heute' : n === 1 ? 'gestern' : 'vor ' + n + ' Tagen'}`}</span><button class="lnk" data-a="zform">Mit Datum/Notiz</button></div></section>`;
};
const zCal = () => {
  const t = today(),
    b = new Date();
  b.setDate(1);
  b.setMonth(b.getMonth() - ZM);
  const y = b.getFullYear(),
    mo = b.getMonth(),
    n = new Date(y, mo + 1, 0).getDate(),
    off = (new Date(y, mo, 1).getDay() + 6) % 7,
    ym = iso(b).slice(0, 7),
    cnt = {};
  (S.moments || []).forEach(x => (cnt[x.date] = (cnt[x.date] || 0) + 1));
  let cells = '<span></span>'.repeat(off);
  for (let d = 1; d <= n; d++) {
    const s = iso(new Date(y, mo, d)),
      k = cnt[s] || 0;
    cells += `<button class="zd${k ? ' on' : ''}${s === t ? ' td' : ''}" data-a="zday" data-d="${s}"${s > t ? ' disabled' : ''} aria-label="${fmt(s, { weekday: 'long', day: 'numeric', month: 'long' })}${k ? ', ' + k + (k == 1 ? ' Moment' : ' Momente') : ''}"><span>${d}</span>${k > 1 ? `<i>${k}</i>` : ''}</button>`;
  }
  const mc = (S.moments || []).filter(x => x.date.slice(0, 7) === ym).length;
  return `<section class="card"><div class="wnav"><button class="ib" data-a="zmon" data-v="1" aria-label="Voriger Monat">‹</button><b>${b.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</b><span class="mut">${mc} ${mc == 1 ? 'Moment' : 'Momente'}</span><button class="ib" data-a="zmon" data-v="-1" aria-label="Nächster Monat"${ZM ? '' : ' disabled'}>›</button></div><div class="zcal">${[
    'Mo',
    'Di',
    'Mi',
    'Do',
    'Fr',
    'Sa',
    'So',
  ]
    .map(x => `<small>${x}</small>`)
    .join('')}${cells}</div></section>`;
};
const zLog = () => {
  const L = [...(S.moments || [])].sort((a, b) => (b.date + (b.t || '')).localeCompare(a.date + (a.t || '')));
  if (!L.length) return '';
  return `<div class="day">Tagebuch</div><section class="card">${(ZALL ? L : L.slice(0, 5)).map(x => zRow(x)).join('')}${L.length > 5 ? `<button class="btn w ghost" data-a="zall" style="margin-top:8px">${ZALL ? 'Weniger anzeigen' : 'Alle ' + L.length + ' Einträge anzeigen'}</button>` : ''}</section>`;
};
const zIdeas = () => {
  const B = S.bucket || [],
    open = B.filter(x => !x.done),
    done = B.filter(x => x.done).sort((a, b) => b.done.localeCompare(a.done));
  const row = x =>
    `<div class="it ${x.done ? 'done' : ''}">${chk(!!x.done, 'zidone', x.id, x.title)}<div class="grow">${esc(x.title)}${x.note ? `<div class="mut pre">${esc(x.note)}</div>` : ''}${x.done ? `<div class="mut by">✓ ${zDay(x.done)}${x.doneBy ? ' · ' + esc(x.doneBy) : ''}</div>` : von(x.by, 'Idee von ')}</div>${delb('zidel', x.id, x.title)}</div>`;
  return `<div class="day">Ideen</div><section class="card">${
    open.length
      ? open.map(row).join('') +
        `<div class="row zact"><button class="btn grow" data-a="add">${ic('plus')}Idee</button>${open.length > 1 ? `<button class="btn grow" data-a="zrand">🎲 Zufällige Idee</button>` : ''}</div>`
      : empty(done.length ? 'Alles ausprobiert – Zeit für neue Ideen' : 'Noch keine Ideen', 'idea', 'Idee hinzufügen')
  }</section>${done.length ? `<div class="day">Ausprobiert</div><section class="card">${done.map(row).join('')}</section>` : ''}`;
};
const zwei = () => zHero() + zCal() + zLog() + zIdeas();
const zDaySheet = d => {
  const L = (S.moments || []).filter(x => x.date === d).sort((a, b) => (a.t || '').localeCompare(b.t || ''));
  openSheet(
    fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }),
    (L.length
      ? `<section class="card">${L.map(x => zRow(x, 1)).join('')}</section>`
      : `<p class="mut">An diesem Tag ist nichts eingetragen.</p>`) +
      (d <= today()
        ? `<button class="btn zbtn w" data-a="zlogd" data-d="${d}">${ic('heart')}${L.length ? 'Noch einen Moment eintragen' : 'Moment für diesen Tag eintragen'}</button>`
        : ''),
    1,
  );
};
const ZF = {
  moment: {
    t: 'Moment eintragen',
    f: [
      ['date', 'Datum', 'date', () => today(), 1, () => `max="${today()}"`],
      ['note', 'Notiz (optional)', 'textarea', ''],
    ],
    ok: d => {
      const t = today(),
        date = !d.date || d.date > t ? t : d.date;
      zAdd(date, date === t ? hm() : '', (d.note || '').trim());
    },
  },
  bucket: {
    t: 'Idee hinzufügen',
    f: [
      ['title', 'Idee', 'text', '', 1],
      ['note', 'Details (optional)', 'textarea', ''],
    ],
    x: () => {
      const have = new Set((S.bucket || []).map(b => b.title));
      const L = ZSUG.filter(s => !have.has(s));
      return L.length
        ? `<div class="day">Vorschläge</div><div class="chips wrap zsug">${L.map(s => `<button type="button" class="chip" data-a="zsug" data-t="${esc(s)}">${esc(s)}</button>`).join('')}</div>`
        : '';
    },
    ok: d => {
      (S.bucket = S.bucket || []).push({
        id: uid(),
        title: d.title.trim(),
        note: (d.note || '').trim(),
        by: who(),
        created: today(),
        done: '',
      });
    },
  },
};
const ZA = {
  zlog(el) {
    const t = today(),
      td = (S.moments || []).filter(x => x.date === t);
    if (td.length && !el.dataset.f)
      return openSheet(
        'Noch ein Moment?',
        `<p>Heute ist schon ${td.length == 1 ? 'ein Moment' : td.length + ' Momente'} eingetragen: ${td.map(x => esc([x.t && x.t + ' Uhr', x.by].filter(Boolean).join(' · ') || 'ohne Uhrzeit')).join(', ')}.</p><p class="mut">Falls ihr beide getippt habt, zählt es sonst doppelt.</p><button class="btn zbtn w" data-a="zlog" data-f="1">${ic('heart')}Ja, noch einen eintragen</button><button class="btn w" data-a="close" style="margin-top:8px">Abbrechen</button>`,
        1,
      );
    if (!$('#sh').hidden) close();
    zAdd(t, hm(), '');
  },
  zform() {
    form('moment');
  },
  zday(el) {
    zDaySheet(el.dataset.d);
  },
  zlogd(el) {
    const d = el.dataset.d;
    close();
    zAdd(d, d === today() ? hm() : '', '');
  },
  zdel(el) {
    if (!$('#sh').hidden) close();
    del(() => (S.moments = (S.moments || []).filter(x => x.id !== el.dataset.id)), 'Eintrag gelöscht');
  },
  zidone(el) {
    const x = (S.bucket || []).find(b => b.id === el.dataset.id);
    if (!x) return render();
    x.done = x.done ? '' : today();
    x.doneBy = x.done ? who() : '';
    save();
    render();
    if (x.done) toast('Ausprobiert ✓');
  },
  zidel(el) {
    const x = (S.bucket || []).find(b => b.id === el.dataset.id);
    if (!x) return render();
    del(() => (S.bucket = S.bucket.filter(b => b.id !== x.id)), '„' + x.title + '“ gelöscht');
  },
  zrand() {
    const L = (S.bucket || []).filter(x => !x.done);
    if (!L.length) return;
    let x = L[Math.floor(Math.random() * L.length)];
    if (L.length > 1 && x.id === ZLAST) x = L[(L.indexOf(x) + 1) % L.length];
    ZLAST = x.id;
    openSheet(
      'Zufällige Idee',
      `<div class="zrand"><span>🎲</span><b>${esc(x.title)}</b>${x.note ? `<p class="mut pre">${esc(x.note)}</p>` : ''}</div>${L.length > 1 ? '<button class="btn w" data-a="zrand">Andere Idee</button>' : ''}`,
      1,
    );
  },
  zmon(el) {
    ZM = Math.max(0, ZM + +el.dataset.v);
    render();
  },
  zall() {
    ZALL = !ZALL;
    render();
  },
  zsug(el) {
    const i = $('#sb input[name=title]');
    if (!i) return;
    i.value = el.dataset.t;
    i.focus();
  },
};
Object.assign(F, ZF);
Object.assign(A, ZA);
Object.assign(HK, {
  zlog: 'success',
  zlogd: 'success',
  zidone: 'medium',
  zmon: 'select',
  zday: 'select',
  zrand: 'select',
  zsug: 'select',
  zall: 'select',
  zdel: 'warn',
  zidel: 'warn',
});
