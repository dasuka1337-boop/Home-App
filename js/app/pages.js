/* Forest Wohnung – Seiten (Module) und Startseite.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
/* ---- Module ---- */
// Antippen eines Eintrags öffnet „Bearbeiten“
const edA = (k, id) => ` data-a="edit" data-k="${k}" data-id="${id}" role="button" tabindex="0"`;
const REP = { w: 'wöchentlich', '2w': 'alle 2 Wochen', m: 'monatlich', y: 'jährlich' };
/* k-tes Vorkommen eines Serientermins – immer vom Startdatum aus, damit nichts „wandert“ */
const occ = (d, r, k) =>
  r === 'w'
    ? addD(d, 7 * k)
    : r === '2w'
      ? addD(d, 14 * k)
      : r === 'm'
        ? addMon(d, k)
        : r === 'y'
          ? addMon(d, 12 * k)
          : d;
const evs = (days = 90) => {
  const t = today(),
    end = addD(t, days),
    out = [];
  S.events.forEach(e => {
    if (!e.rep) {
      if (e.date >= t) out.push(e);
      return;
    }
    let k = e.rep === 'w' || e.rep === '2w' ? Math.max(0, Math.floor(diff(e.date, t) / (e.rep === 'w' ? 7 : 14))) : 0,
      d = occ(e.date, e.rep, k),
      g = 0;
    while (d < t && g++ < 3000) d = occ(e.date, e.rep, ++k);
    while (d <= end && g++ < 3200) {
      out.push(Object.assign({}, e, { date: d, occ: d !== e.date }));
      d = occ(e.date, e.rep, ++k);
    }
  });
  return out.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
};
/* Vergangene Einzeltermine: die letzten 30 Tage aufklappbar unter der Liste (neueste zuerst).
   Serien tauchen hier nicht auf – sie zeigen immer den nächsten Termin. */
let PAST = false;
const pastEvs = () => {
  const t = today(),
    from = addD(t, -30);
  return S.events
    .filter(e => !e.rep && e.date < t && e.date >= from)
    .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
};
// Aufräumen: Einzeltermine, die über ein Jahr zurückliegen, werden gelöscht (nach dem Sync, auf allen Geräten gleich)
const pruneEv = () => {
  const lim = addD(today(), -365),
    n = S.events.length;
  S.events = S.events.filter(e => e.rep || !e.date || e.date >= lim);
  return S.events.length !== n;
};
const evRow = (e, past) =>
  `<div class="it${past ? ' past' : ''}"><div class="grow ed"${edA('event', e.id)}><b>${esc(e.title)}</b><div class="mut">${past ? esc(fmtD(e.date)) + ' · ' : ''}${e.time ? esc(e.time) + ' Uhr' : 'ganztägig'}${e.rep ? ' · ↻ ' + REP[e.rep] : ''}${e.for && mName(e.for) ? ' · für ' + esc(mName(e.for)) : ''}${!past && remLbl(e) ? ' · ' + remLbl(e) : ''}${e.note ? ' · ' + esc(e.note) : ''}${e.by ? ' · ' + esc(e.by) : ''}</div></div>${delb('delev', e.id, e.title + (e.rep ? ' (Serie)' : ''))}</div>`;
const modules = [
  {
    id: 'uebersicht',
    title: 'Übersicht',
    icon: 'home',
    add: 'quick',
    render() {
      return (
        launcher() +
        layout()
          .order.filter(id => !layout().hidden.includes(id))
          .map(id => {
            const w = WIDGETS.find(x => x.id === id);
            return w ? w.r() : '';
          })
          .join('') +
        `<button class="btn w" data-a="dash">${ic('sliders')}Übersicht anpassen</button>`
      );
    },
  },
  {
    id: 'einkauf',
    title: 'Einkauf',
    icon: 'cart',
    add: 'item',
    render() {
      if (!S.lists.some(l => l.id === S.cur)) S.cur = S.lists[0]?.id;
      const its = S.items.filter(i => i.list === S.cur),
        op = its.filter(i => !i.done),
        dn = its.filter(i => i.done);
      const row = i =>
        `<div class="it ${i.done ? 'done' : ''}">${chk(i.done, 'tick', i.id, i.text)}<div class="grow">${esc(i.text)}${i.done ? von(i.doneBy, 'abgehakt von ') : von(i.by)}</div>${i.qty ? `<span class="mut">${esc(i.qty)}</span>` : ''}${delb('delitem', i.id, i.text)}</div>`;
      return `<div class="chips" role="group" aria-label="Listen">${S.lists.map(l => `<button class="chip" aria-pressed="${l.id === S.cur}" data-a="list" data-id="${l.id}">${esc(l.name)} ${S.items.filter(i => i.list === l.id && !i.done).length}</button>`).join('')}<button class="chip" data-a="addlist">+ Liste</button></div>
<section class="card">${its.length ? op.map(row).join('') + (dn.length ? `<div class="day">Erledigt</div>` + dn.map(row).join('') : '') : empty('Diese Liste ist leer', 'cart', 'Artikel hinzufügen')}</section>
${dn.length ? `<button class="btn w" data-a="clear">${ic('chk')}Erledigte löschen (${dn.length})</button>` : ''}<div class="row lact"><button class="btn grow" data-a="renlist">Umbenennen</button><button class="btn grow dz" data-a="dellist">${ic('trash')}Liste löschen</button></div>`;
    },
  },
  {
    id: 'termine',
    title: 'Termine',
    icon: 'cal',
    add: 'event',
    render() {
      const l = evs(),
        days = [...new Set(l.map(e => e.date))],
        pa = pastEvs();
      return (
        (days.length
          ? days
              .map(
                d =>
                  `<div class="day">${esc(dayLbl(d))}</div><section class="card">${l
                    .filter(e => e.date === d)
                    .map(e => evRow(e))
                    .join('')}</section>`,
              )
              .join('')
          : `<section class="card">${empty('Keine anstehenden Termine', 'cal', 'Termin eintragen')}</section>`) +
        (pa.length
          ? `<button class="btn w ghost pastb" data-a="pastt" aria-expanded="${PAST}">${PAST ? '▾' : '▸'} Vergangene (${pa.length})</button>${PAST ? `<p class="mut pasth">Letzte 30 Tage. Ältere Termine werden nach einem Jahr automatisch gelöscht.</p><section class="card">${pa.map(e => evRow(e, 1)).join('')}</section>` : ''}`
          : '')
      );
    },
  },
  {
    id: 'wartung',
    title: 'Wartung',
    icon: 'wr',
    add: 'maint',
    render() {
      return (
        [...S.maint]
          .sort((a, b) => left(a) - left(b))
          .map(m => {
            const n = left(m),
              d = n <= 0;
            return `<section class="card ${d ? 'due' : ''}"><div class="row"><h3 class="grow ed"${edA('maint', m.id)}>${esc(m.title)}</h3>${delb('delm', m.id, m.title)}</div>
<span class="badge ${d ? 'd' : ''}">${lbl(n)}</span><div class="bar ${d ? 'd' : ''}" role="progressbar" aria-valuenow="${pct(m)}" aria-valuemin="0" aria-valuemax="100" aria-label="Intervall"><i style="width:${pct(m)}%"></i></div>
<div class="row"><span class="mut grow">alle ${m.days} Tage · zuletzt ${ago(m.last)}${m.lastBy ? ' von ' + esc(m.lastBy) : ''}</span><button class="btn ${d ? 'a' : 'p'}" data-a="donem" data-id="${m.id}">Erledigt</button></div></section>`;
          })
          .join('') || `<section class="card">${empty('Keine Wartungspunkte', 'wr', 'Wartung hinzufügen')}</section>`
      );
    },
  },
  {
    id: 'pflanzen',
    title: 'Pflanzen',
    icon: 'leaf',
    add: 'plant',
    render() {
      return (
        [...S.plants]
          .sort((a, b) => left(a) - left(b))
          .map(p => {
            const n = left(p),
              d = n <= 0;
            return `<section class="card ${d ? 'due' : ''}"><div class="row"><div class="grow ed"${edA('plant', p.id)}><h3>${esc(p.name)}</h3><div class="mut">${esc(p.room)}</div></div>${delb('delp', p.id, p.name)}</div>
<span class="badge ${d ? 'd' : ''}">${n < 0 ? `seit ${-n} ${-n == 1 ? 'Tag' : 'Tagen'} durstig` : n === 0 ? 'heute gießen' : `gießen in ${n} ${n == 1 ? 'Tag' : 'Tagen'}`}</span><div class="bar ${d ? 'd' : ''}"><i style="width:${pct(p)}%"></i></div>
<div class="row"><span class="mut grow">alle ${p.days} Tage · zuletzt ${ago(p.last)}${p.lastBy ? ' von ' + esc(p.lastBy) : ''}</span><button class="btn ${d ? 'a' : 'p'}" data-a="water" data-id="${p.id}">${ic('drop')}Gegossen</button></div></section>`;
          })
          .join('') || `<section class="card">${empty('Keine Pflanzen', 'leaf', 'Pflanze hinzufügen')}</section>`
      );
    },
  },
  {
    id: 'wuensche',
    title: 'Wünsche',
    icon: 'idea',
    add: 'idea',
    render() {
      const L = S.ideas || [];
      const one = w => {
        const v = voted().includes(w.id);
        return `<div class="it idea"><button class="vote" aria-pressed="${v}" data-a="vote" data-id="${w.id}" aria-label="Dafür stimmen"><span>${ic('up')}</span><b>${w.votes || 0}</b></button><div class="grow"><b>${esc(w.title)}</b>${w.note ? `<div class="mut pre">${esc(w.note)}</div>` : ''}<div class="mut">${w.by ? esc(w.by) + ' · ' : ''}${fmtD(w.created)}</div><button class="badge ${w.status === 'geplant' ? 'd' : ''}" data-a="istat" data-id="${w.id}" aria-label="Status ändern">${IST[w.status] || IST.neu}</button></div>${delb('delidea', w.id, w.title)}</div>`;
      };
      return (
        `<div class="ban">${ic('idea')}<span>Was soll die App noch können? Wünsche eintragen und abstimmen – Claude baut sie ein.</span></div>` +
        (['neu', 'geplant', 'fertig']
          .map(st => {
            const l = L.filter(w => (w.status || 'neu') === st).sort((a, b) => (b.votes || 0) - (a.votes || 0));
            return l.length
              ? `<div class="day">${IST[st]}</div><section class="card">${l.map(one).join('')}</section>`
              : '';
          })
          .join('') || `<section class="card">${empty('Noch keine Wünsche', 'idea', 'Wunsch eintragen')}</section>`) +
        (L.some(w => w.status !== 'fertig')
          ? `<button class="btn w" data-a="ideacopy" style="margin-top:12px">Offene Wünsche kopieren</button>`
          : '')
      );
    },
  },
  {
    id: 'aufgaben',
    title: 'Aufgaben',
    icon: 'list',
    add: 'task',
    render() {
      const mine = S.tasks.filter(t => !isDone(t) && me() && t.as === me().id);
      return (
        taskStats() +
          ['d', 'w', 'o']
            .map(f => {
              const l = S.tasks.filter(t => t.freq === f);
              return l.length
                ? `<div class="day">${FQ[f]}</div><section class="card">${l.map(t => `<div class="it ${isDone(t) ? 'done' : ''}">${chk(isDone(t), 'task', t.id, t.title)}<div class="grow"><span class="ed"${edA('task', t.id)}>${esc(t.title)}</span>${isDone(t) ? von(t.doneBy, 'erledigt von ') + (t.rot && mName(t.as) ? `<div class="mut by">als Nächstes: ${esc(mName(t.as))}</div>` : '') : `<button class="by asb" data-a="tas" data-id="${t.id}" aria-label="Zuständigkeit ändern">${asLbl(t)}</button>`}</div>${delb('delt', t.id, t.title)}</div>`).join('')}</section>`
                : '';
            })
            .join('') || `<section class="card">${empty('Keine Aufgaben', 'list', 'Aufgabe hinzufügen')}</section>`
      );
    },
  },
  { id: 'essen', title: 'Essen', icon: 'meal', add: 'recipe', render: () => essen() },
  { id: 'zwei', title: 'Wir zwei', icon: 'heart', add: 'bucket', render: () => zwei() },
  {
    id: 'steuerung',
    title: 'Steuerung',
    icon: 'rc',
    render() {
      const rooms = [...new Set(S.devices.map(d => d.room))];
      const one = d => {
        const n = esc(d.name);
        if (d.type === 'light')
          return `<div class="it dv" style="flex-wrap:wrap"><span class="row grow">${ic('bulb')}<b>${n}</b></span><span class="mut"><span class="rv">${d.on ? d.val : 0}</span> %</span>${sw(d.on, 'dev', d.id, d.name)}<input type="range" min="0" max="100" step="5" value="${d.on ? d.val : 0}" data-r="dim" data-id="${d.id}" aria-label="${n} Helligkeit" style="flex-basis:100%;--f:${(d.on ? d.val : 0) / 100}"></div>`;
        if (d.type === 'heat')
          return `<div class="it dv"><span class="row grow">${ic('therm')}<span><b>${n}</b><div class="mut">Aktuell ${nums(d.cur)} °C</div></span></span><span class="step"><button class="ib" data-a="temp" data-id="${d.id}" data-v="-0.5" aria-label="Kälter">${ic('minus')}</button><b>${nums(d.target.toFixed(1))}°</b><button class="ib" data-a="temp" data-id="${d.id}" data-v="0.5" aria-label="Wärmer">${ic('plus')}</button></span></div>`;
        if (d.type === 'blind')
          return `<div class="it dv" style="flex-wrap:wrap"><span class="row grow">${ic('blind')}<b>${n}</b></span><span class="mut"><span class="rv">${d.pos}</span> % offen</span><input type="range" min="0" max="100" step="5" value="${d.pos}" data-r="pos" data-id="${d.id}" aria-label="${n} Position" style="flex-basis:100%;--f:${d.pos / 100}"></div>`;
        return `<div class="it dv"><span class="row grow">${ic('lock')}<span><b>${n}</b><div class="mut">${d.locked ? 'Verriegelt' : 'Entriegelt'}</div></span></span><button class="btn ${d.locked ? '' : 'a'}" data-a="dev" data-id="${d.id}">${d.locked ? 'Entriegeln' : 'Verriegeln'}</button></div>`;
      };
      return (
        (((window.HOME_CONFIG || {}).mode || 'mock') === 'mock'
          ? `<div class="ban">${ic('info')}<span>Demo – noch nicht mit der echten Steuerung verbunden</span></div>`
          : '') +
        (SCN.length
          ? `<div class="day">Lichtszenen</div><section class="card"><div class="scn">${SCN.map(x => `<button class="scb" data-a="scene" data-id="${esc(x.id)}">${ic(P[x.icon] ? x.icon : 'bulb')}<span>${esc(x.name)}</span></button>`).join('')}</div></section>`
          : '') +
        rooms
          .map(
            r =>
              `<div class="day">${esc(r)}</div><section class="card">${S.devices
                .filter(d => d.room === r)
                .map(one)
                .join('')}</section>`,
          )
          .join('') +
        `<div class="day">Aktivität</div><section class="card"><ul class="log">${S.log.map(l => `<li><time>${esc(l.t)}</time><span>${esc(l.m)}${l.by ? ` <em class="mut">· ${esc(l.by)}</em>` : ''}</span></li>`).join('') || '<li>Noch nichts</li>'}</ul></section>`
      );
    },
  },
];
/* ---- Startseite: Kachel-Menü ---- */
const TILE = {
  einkauf: () => {
    const n = S.items.filter(i => !i.done).length;
    return [n, 'Artikel offen', 'nichts offen'];
  },
  termine: () => {
    const n = evs(7).length;
    return [n, 'diese Woche', 'keine diese Woche'];
  },
  aufgaben: () => {
    const n = S.tasks.filter(t => !isDone(t) && (!me() || !t.as || t.as === me().id)).length;
    return [n, me() ? 'für dich offen' : 'offen', 'alles erledigt'];
  },
  pflanzen: () => {
    const n = S.plants.filter(p => left(p) <= 0).length;
    return [n, 'durstig', 'alle versorgt'];
  },
  wartung: () => {
    const n = S.maint.filter(m => left(m) <= 0).length;
    return [n, 'fällig', 'nichts fällig'];
  },
  wuensche: () => {
    const n = (S.ideas || []).filter(w => w.status !== 'fertig').length;
    return [n, 'offen', 'keine offen'];
  },
  zwei: () => {
    const m = today().slice(0, 7),
      n = (S.moments || []).filter(x => x.date.slice(0, 7) === m).length;
    return [n, (n == 1 ? 'Moment im ' : 'Momente im ') + new Date().toLocaleDateString('de-DE', { month: 'short' })];
  },
};
const launcher = () => {
  const t = today(),
    sh = mealOf(t, 'all');
  let food;
  if (sh)
    food = `<div class="lfm">${present(t).map(av).join('')}<span>${mealTxt(sh) || 'Zusammen – noch offen'}</span></div>`;
  else {
    const L = mem().map(m => [m.id, away(t, m.id), mealTxt(mealOf(t, m.id))]);
    food = L.every(x => !x[1] && !x[2])
      ? '<div class="lfm"><span><i>noch nichts geplant</i></span></div>'
      : L.map(
          x =>
            `<div class="lfm">${av(x[0])}<span>${x[1] ? '<i>weg</i>' : x[2] || '<i>noch nichts geplant</i>'}</span></div>`,
        ).join('');
  }
  return `<button type="button" class="ltile lfood" data-a="food"><span class="lic">${ic('meal')}</span><span class="grow"><small>Heute essen</small>${food}</span><span class="lgo">›</span></button>
<div class="lgrid">${MORE.filter(id => !layout().th.includes(id))
    .map(id => {
      const x = modules.find(y => y.id === id),
        c = TILE[id]();
      return `<a class="ltile${c[0] && (id === 'pflanzen' || id === 'wartung') ? ' warn' : ''}${id === 'zwei' ? ' rose' : ''}" href="#${id}"><span class="lic">${ic(x.icon)}</span><b>${x.title}</b>${c[0] || !c[2] ? `<span class="lnum${c[0] ? '' : ' zero'}">${c[0]}<small> ${c[1]}</small></span>` : `<span class="lnum zero ok">${ic('chk')}<small>${c[2]}</small></span>`}</a>`;
    })
    .join('')}</div>`;
};
