/* Forest Wohnung – Übersicht-Kacheln und Putzplan-Statistik.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
/* ---- Übersicht-Kacheln (ein-/ausblendbar, pro Gerät) ---- */
const CGO = { Stromverbrauch: 'steuerung', Luftqualität: 'steuerung' };
const card = (t, link, lt, html) => {
  const g = link || CGO[t] || '';
  return `<section class="card${g ? ' go' : ''}"${g ? ` data-go="${g}"` : ''}><div class="hd"><h3>${t}</h3>${g ? `<a href="#${g}">${lt || 'Öffnen'} ›</a>` : ''}</div>${html}</section>`;
};
const co2c = v => (v < 800 ? ['gut', 'ok'] : v < 1200 ? ['mittel', 'd'] : ['lüften!', 'bad']);
const WIDGETS = [
  {
    id: 'termine',
    t: 'Nächste Termine',
    r: () => {
      const e3 = evs().slice(0, 3);
      return card(
        'Nächste Termine',
        'termine',
        'Alle',
        e3.length
          ? e3
              .map(
                e =>
                  `<div class="it"><div class="grow"><b>${esc(e.title)}</b><div class="mut">${dayLbl(e.date)}${e.time ? ', ' + esc(e.time) + ' Uhr' : ''}</div></div></div>`,
              )
              .join('')
          : empty('Keine anstehenden Termine'),
      );
    },
  },
  {
    id: 'woche',
    t: 'Diese Woche',
    r: () => {
      const t = today(),
        end = addD(t, 6),
        L = [];
      evs(7)
        .filter(e => e.date <= end)
        .forEach(e =>
          L.push({
            d: e.date,
            s: e.time || '99',
            i: 'cal',
            h: `<b>${esc(e.title)}</b>${e.time ? ' <span class="mut">' + esc(e.time) + '</span>' : ''}${e.rep ? ' <span class="mut">↻</span>' : ''}`,
          }),
        );
      S.plants.forEach(p => {
        const d = addD(p.last, p.days);
        if (d <= end) L.push({ d: d < t ? t : d, s: '98', i: 'leaf', h: `${esc(p.name)} gießen` });
      });
      S.maint.forEach(m => {
        const d = addD(m.last, m.days);
        if (d <= end) L.push({ d: d < t ? t : d, s: '98', i: 'wr', h: esc(m.title) });
      });
      if (me())
        S.tasks
          .filter(x => !isDone(x) && x.as === me().id)
          .forEach(x => L.push({ d: t, s: '97', i: 'list', h: `${esc(x.title)} <span class="who me">du</span>` }));
      L.sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s));
      const days = [...new Set(L.map(x => x.d))];
      return card(
        'Diese Woche',
        'termine',
        'Termine',
        L.length
          ? days
              .map(
                d =>
                  `<div class="wkd">${esc(dayLbl(d))}</div>` +
                  L.filter(x => x.d === d)
                    .map(x => `<div class="it wki">${ic(x.i)}<div class="grow">${x.h}</div></div>`)
                    .join(''),
              )
              .join('')
          : empty('Nichts geplant'),
      );
    },
  },
  {
    id: 'zahlen',
    t: 'Aufgaben & Einkauf',
    r: () => {
      const tk = S.tasks.filter(t => !isDone(t)).length,
        sh = S.items.filter(i => !i.done).length;
      return `<div class="grid" style="margin-bottom:14px"><a class="stat" href="#aufgaben"><span class="mut">Offene Aufgaben</span><b>${tk}</b></a><a class="stat" href="#einkauf"><span class="mut">Einkauf offen</span><b>${sh}</b></a></div>`;
    },
  },
  {
    id: 'szenen',
    t: 'Lichtszenen',
    r: () =>
      card(
        'Lichtszenen',
        'steuerung',
        'Steuerung',
        scHome().length
          ? `<div class="scn">${scHome().map(x => `<button class="scb" data-a="scene" data-id="${esc(x.id)}">${ic(P[x.icon] ? x.icon : 'bulb')}<span>${esc(x.name)}</span></button>`).join('')}</div>`
          : empty('Keine Szenen'),
      ),
  },
  {
    id: 'strom',
    t: 'Stromverbrauch',
    r: () => {
      const p = SENS && SENS.power;
      if (!p) return card('Stromverbrauch', '', '', empty(SENS ? 'Kein Stromzähler verbunden' : 'Lade …'));
      const mx = Math.max(...p.hours, 0.01);
      return card(
        'Stromverbrauch',
        '',
        '',
        `<div class="grid"><div><span class="mut">Jetzt</span><b class="big">${nums(p.now)} W</b></div><div><span class="mut">Heute</span><b class="big">${nums(p.today.toFixed(1))} kWh</b></div></div><div class="bars" aria-label="Verbrauch pro Stunde">${p.hours.map((v, i) => `<i style="height:${Math.max(2, (v / mx) * 100)}%" title="${i} Uhr: ${nums(v)} kWh"${i === new Date().getHours() ? ' class="now"' : ''}></i>`).join('')}</div><div class="row mut" style="justify-content:space-between;font-size:12px"><span>0 Uhr</span><span>12</span><span>23</span></div>`,
      );
    },
  },
  {
    id: 'luft',
    t: 'Luftqualität',
    r: () => {
      const a = SENS && SENS.air;
      if (!a) return card('Luftqualität', '', '', empty('Lade …'));
      return card(
        'Luftqualität',
        '',
        '',
        a
          .map(x => {
            const c = x.co2 == null ? null : co2c(x.co2);
            return `<div class="it"><div class="grow"><b>${esc(x.room)}</b><div class="mut">${nums(x.temp.toFixed(1))} °C${x.hum == null ? '' : ` · ${x.hum} % Feuchte`}</div></div>${c ? `<span class="mut">${x.co2} ppm</span><span class="badge ${c[1]}">${c[0]}</span>` : ''}</div>`;
          })
          .join(''),
      );
    },
  },
  {
    id: 'giessen',
    t: 'Heute gießen',
    r: () => {
      const pl = S.plants.filter(p => left(p) <= 0);
      return card(
        'Heute gießen',
        'pflanzen',
        'Pflanzen',
        pl.length
          ? pl
              .map(
                p =>
                  `<div class="it"><div class="grow">${esc(p.name)} <span class="mut">· ${esc(p.room)}</span></div><span class="badge d">${left(p) < 0 ? 'überfällig' : 'heute'}</span></div>`,
              )
              .join('')
          : empty('Alle Pflanzen sind versorgt'),
      );
    },
  },
  {
    id: 'wartung',
    t: 'Wartung',
    r: () => {
      const mt = S.maint.filter(m => left(m) <= 0).sort((a, b) => left(a) - left(b));
      return card(
        'Wartung',
        'wartung',
        'Alle',
        mt.length
          ? mt
              .map(
                m =>
                  `<div class="it"><div class="grow">${esc(m.title)}</div><span class="badge d">${left(m) < 0 ? -left(m) + (left(m) == -1 ? ' Tag' : ' Tage') + ' überfällig' : 'heute fällig'}</span></div>`,
              )
              .join('')
          : empty('Nichts fällig'),
      );
    },
  },
  {
    id: 'schalter',
    t: 'Schnellschalter',
    r: () =>
      card(
        'Schnellschalter',
        'steuerung',
        'Steuerung',
        S.devices
          .filter(d => d.type === 'light')
          .slice(0, 3)
          .map(d => {
            const on = d.on;
            return `<div class="it"><span class="grow">${esc(d.name)} <span class="mut">· ${esc(d.room)}</span></span>${d.na ? '' : `<span class="mut">${on ? 'an' : 'aus'}</span>`}${dsw(d)}</div>`;
          })
          .join(''),
      ),
  },
];
const LAYOUT = 'forestHome.layout';
const layout = () => {
  let l;
  try {
    l = JSON.parse(localStorage.getItem(LAYOUT));
  } catch (e) {}
  l = l && Array.isArray(l.order) ? l : { order: [], hidden: [], v: 2 };
  const ids = WIDGETS.map(w => w.id);
  l.order = l.order.filter(i => ids.includes(i));
  ids.forEach((i, k) => {
    if (!l.order.includes(i)) l.order.splice(Math.min(k, l.order.length), 0, i);
  });
  l.hidden = l.hidden || [];
  l.th = l.th || []; // ausgeblendete Kacheln oben (Kachel-Menü)
  // 1.7: „Aufgaben & Einkauf“ zeigt dasselbe wie die Kacheln oben – einmalig ausblenden (wieder einschaltbar)
  if (!l.v) {
    if (!l.hidden.includes('zahlen')) l.hidden.push('zahlen');
    l.v = 2;
    setLayout(l);
  }
  return l;
};
const setLayout = l => {
  try {
    localStorage.setItem(LAYOUT, JSON.stringify(l));
  } catch (e) {}
};
const dashSheet = () => {
  const l = layout();
  openSheet(
    'Übersicht anpassen',
    `<p class="mut">Gilt nur für dieses Gerät – so kann z. B. das Home-Assistant-Tablet anders aussehen als dein Handy.</p><div class="day">Kacheln oben</div>` +
      MORE.map(id => {
        const x = modules.find(m => m.id === id);
        return `<div class="it"><span class="grow"><b>${x.title}</b></span>${sw(!l.th.includes(id), 'ttog', id, x.title + ' anzeigen')}</div>`;
      }).join('') +
      `<p class="mut" style="margin-top:6px">Ausgeblendete Kacheln findest du in den Einstellungen.</p><div class="day">Bereiche darunter</div>` +
      l.order
        .map((id, i) => {
          const w = WIDGETS.find(x => x.id === id);
          return `<div class="it"><span class="grow"><b>${w.t}</b></span><button class="ib" data-a="wmove" data-id="${id}" data-v="-1" aria-label="${w.t} nach oben"${i ? '' : ' disabled'}>${ic('up')}</button><button class="ib" data-a="wmove" data-id="${id}" data-v="1" aria-label="${w.t} nach unten"${i < l.order.length - 1 ? '' : ' disabled'}><span style="display:inline-flex;transform:rotate(180deg)">${ic('up')}</span></button>${sw(!l.hidden.includes(id), 'wtog', id, w.t + ' anzeigen')}</div>`;
        })
        .join(''),
    1,
  );
};
let SENS = null,
  SCN = [];
const loadSens = () =>
  Promise.resolve()
    .then(() => homeApi.sensors && homeApi.sensors())
    .then(r => {
      if (r) {
        const ch = JSON.stringify(r) !== JSON.stringify(SENS);
        SENS = r;
        if (ch && (cur === 'uebersicht' || (cur === 'steuerung' && (WAND || SEITE))) && $('#sh').hidden) softRender();
      }
    })
    .catch(() => {});
/* ---- Putzplan: Zuständigkeit & Statistik ---- */
const mName = id => ((S.members || []).find(m => m.id === id) || {}).name || '';
const asLbl = t => {
  const n = mName(t.as);
  if (!n) return '<span class="mut">Alle</span>';
  const mine = me() && t.as === me().id;
  return `<span class="who${mine ? ' me' : ''}">${mine ? 'Du bist dran' : esc(n) + ' ist dran'}</span>${t.rot ? ' <span class="mut">· im Wechsel</span>' : ''}`;
};
const taskStats = () => {
  const H = S.history || [],
    w = wk(today()),
    m = today().slice(0, 7),
    L = mem();
  if (!L.length) return '';
  const cnt = f =>
    L.map(x => ({ n: x.name, c: H.filter(h => (h.byId ? h.byId === x.id : h.by === x.name) && f(h)).length }));
  const wkc = cnt(h => wk(h.date) === w),
    moc = cnt(h => h.date.slice(0, 7) === m),
    mx = Math.max(1, ...wkc.map(x => x.c));
  return `<section class="card"><div class="hd"><h3>Diese Woche erledigt</h3></div>${wkc.map(x => `<div class="srow"><b>${esc(x.n)}</b><div class="sbar"><i style="width:${(x.c / mx) * 100}%"></i></div><span class="snum">${x.c}</span></div>`).join('')}<div class="mut" style="margin-top:8px">Im Monat: ${moc.map(x => esc(x.n) + ' ' + x.c).join(' · ')}</div></section>`;
};
