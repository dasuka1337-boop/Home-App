/* Forest Wohnung – Seite „Steuerung“: Szenen, Licht, Storen, Klima.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
let SCROOM = ''; // gewählter Raum bei den Szenen, leer = ganze Wohnung
const scHome = () => SCN.filter(x => !x.room);
const scIcon = x => ic(P[x.icon] ? x.icon : 'bulb');
const scBtn = x =>
  `<button class="scb" data-a="scene" data-id="${esc(x.id)}">${scIcon(x)}<span>${esc(x.name)}</span></button>`;
const devs = t => S.devices.filter(d => d.type === t);
// Name in der Zeile: „Wohnzimmer“ für den ganzen Raum, sonst Raum und Gerät
const dName = d => (d.name === d.room ? esc(d.room) : `${esc(d.name)}<small>${esc(d.room)}</small>`);
const dFull = d => esc(d.name === d.room ? d.room : d.room + ' ' + d.name);

const stSzenen = () => {
  if (!SCN.length) return '';
  const rooms = [...new Set(['', ...SCN.map(x => x.room || ''), ...devs('light').map(d => d.room)])],
    L = SCN.filter(x => (x.room || '') === SCROOM);
  const chips =
    rooms.length > 1
      ? `<div class="chips strm">${rooms
          .map(
            r =>
              `<button class="chip" data-a="scroom" data-id="${esc(r)}" aria-pressed="${r === SCROOM}">${esc(r || 'Ganze Wohnung')}</button>`,
          )
          .join('')}</div>`
      : '';
  return `<section class="stsc"><div class="day">Szenen</div>${chips}${L.length ? `<div class="scn">${L.map(scBtn).join('')}</div>` : '<p class="mut">Für diesen Raum gibt es noch keine Szenen.</p>'}</section>`;
};

const stLight = d => {
  const v = d.on ? (d.val ?? 100) : 0;
  return `<div class="it dv strow${d.sub ? ' sub' : ''}${d.on ? ' on' : ''}">${ic('bulb')}<b class="grow">${d.sub ? esc(d.name) : dName(d)}</b>${
    d.na
      ? '<span class="mut">nicht erreichbar</span>'
      : `<input type="range" min="0" max="100" step="5" value="${v}" data-r="dim" data-id="${esc(d.id)}" aria-label="${dFull(d)} Helligkeit" style="--f:${v / 100}"><span class="mut stv"><span class="rv">${v}</span> %</span>${sw(d.on, 'dev', d.id, dFull(d))}`
  }</div>`;
};
const blBtns = (id, n) =>
  `<span class="blb">${[
    ['open', 'up', 'auf'],
    ['stop', 'stop', 'anhalten'],
    ['close', 'down', 'zu'],
  ]
    .map(
      x =>
        `<button class="ib" data-a="blind" data-v="${x[0]}"${id ? ` data-id="${esc(id)}"` : ''} aria-label="${n} ${x[2]}">${ic(x[1])}</button>`,
    )
    .join('')}</span>`;
const stBlind = d =>
  `<div class="it dv strow">${ic('blind')}<b class="grow">${dName(d)}</b>${
    d.na
      ? '<span class="mut">nicht erreichbar</span>'
      : (d.set === false
          ? ''
          : `<input type="range" min="0" max="100" step="5" value="${d.pos}" data-r="pos" data-id="${esc(d.id)}" aria-label="${dFull(d)} Position" style="--f:${d.pos / 100}"><span class="mut stv"><span class="rv">${d.pos}</span> %</span>`) +
        blBtns(d.id, dFull(d))
  }</div>`;
const stHeat = d =>
  `<div class="it dv strow">${ic('therm')}<b class="grow">${esc(d.room)}<small>${d.na || d.cur == null ? 'nicht erreichbar' : `jetzt ${nums(d.cur.toFixed(1))} °C${d.hum == null ? '' : ` · ${d.hum} % Feuchte`}`}</small></b>${
    d.na
      ? ''
      : d.target == null
        ? '<span class="mut">aus</span>'
        : `<span class="step"><button class="ib" data-a="temp" data-id="${esc(d.id)}" data-v="-0.5" aria-label="${esc(d.room)} kälter">${ic('minus')}</button><b>${nums(d.target.toFixed(1))}°</b><button class="ib" data-a="temp" data-id="${esc(d.id)}" data-v="0.5" aria-label="${esc(d.room)} wärmer">${ic('plus')}</button></span>`
  }</div>`;

/* Detailseiten am Wanddisplay, erreichbar über die Kachel-Titel und die Reiter */
const STABS = [
  ['szenen', 'Szenen', 'heart'],
  ['licht', 'Licht', 'bulb'],
  ['klima', 'Klima', 'therm'],
  ['storen', 'Storen', 'blind'],
  ['energie', 'Energie', 'bolt'],
  ['protokoll', 'Aktivität', 'clock'],
];
let STAB = 'szenen',
  HIST = null; // { t, L } aus dem Logbuch von HA; L = null: nicht abrufbar
const stNone = t => `<section class="card stnone">${ic('info')}<p>${esc(t)}</p></section>`;
const logLi = l =>
  `<li><time>${esc(l.t)}</time><span>${esc(l.m)}${l.by ? ` <em class="mut">· ${esc(l.by)}</em>` : ''}</span></li>`;
const stEnergie = () => {
  const p = SENS && SENS.power;
  if (!p) return stNone(SENS ? (homeApi.note && homeApi.note('power')) || 'Kein Stromzähler verbunden' : 'Lade …');
  const mx = Math.max(...p.hours, 0.01),
    h = new Date().getHours(),
    top = p.hours.indexOf(Math.max(...p.hours));
  return `<div class="ste"><section class="card"><span class="mut">Jetzt</span><b>${nums(p.now)} W</b></section><section class="card"><span class="mut">Heute</span><b>${nums(p.today.toFixed(1))} kWh</b></section><section class="card"><span class="mut">Stärkste Stunde</span><b>${p.hours[top] ? `${top}–${top + 1} Uhr` : '–'}</b></section></div><section class="card"><div class="day">Verbrauch pro Stunde</div><div class="bars">${p.hours
    .map(
      (v, i) =>
        `<i style="height:${Math.max(2, (v / mx) * 100)}%" title="${i} Uhr: ${nums(v)} kWh"${i === h ? ' class="now"' : ''}></i>`,
    )
    .join(
      '',
    )}</div><div class="row mut" style="justify-content:space-between"><span>0 Uhr</span><span>12</span><span>23</span></div></section>`;
};
const loadHist = () => {
  HIST = Object.assign(HIST || {}, { t: Date.now() });
  homeApi
    .history()
    .then(L => (HIST = { t: Date.now(), L }))
    .catch(() => {
      HIST = { t: Date.now() - 10000, L: null };
      setTimeout(() => cur === 'steuerung' && STAB === 'protokoll' && softRender(), 6000);
    })
    .then(() => cur === 'steuerung' && STAB === 'protokoll' && softRender());
};
/* Klima der letzten 24 Stunden: eine Linie je Raum, antippen oder ziehen zeigt die Werte zu dieser Zeit */
let CLI = null, // { t, L }; L = null: nicht abrufbar
  CLK = 'temp';
const CLS = 'forest-klima24'; // letzter Verlauf auf diesem Gerät: sofort sichtbar, bis der neue da ist
const loadCli = () => {
  if (!CLI)
    try {
      const o = JSON.parse(localStorage.getItem(CLS));
      if (o && Date.now() - o.t < 432e5) CLI = { L: o.L };
    } catch (e) {}
  CLI = Object.assign(CLI || {}, { t: Date.now() });
  homeApi
    .climate24()
    .then(L => {
      CLI = { t: Date.now(), L };
      try {
        localStorage.setItem(CLS, JSON.stringify(CLI));
      } catch (e) {}
    })
    .catch(() => {
      CLI = { t: Date.now() - 295000, L: CLI.L || null }; // gleich nochmals, z. B. Verbindung noch im Aufbau
      setTimeout(() => cur === 'steuerung' && STAB === 'klima' && softRender(), 6000);
    })
    .then(() => cur === 'steuerung' && STAB === 'klima' && softRender());
};
const cliAt = (P, t) => {
  // letzter Wert vor t, höchstens 30 Minuten alt
  let v = null;
  for (const p of P) if (p[0] <= t && t - p[0] < 18e5) v = p[1];
  return v;
};
const cliVal = v => (v == null ? '–' : CLK === 'temp' ? nums(v.toFixed(1)) + '°' : Math.round(v) + ' %');
const stVerlauf = () => {
  if (!homeApi.climate24) return '';
  if (!CLI || Date.now() - CLI.t > 3e5) loadCli();
  if (CLI.L === undefined) return '<section class="card stcl load"><div class="day">Letzte 24 Stunden</div><p class="mut">Lade …</p></section>';
  const L = (CLI.L || []).filter(x => x[CLK].length);
  if (!L.length) return '';
  const W = 1000,
    H = 170,
    t1 = CLI.t,
    t0 = t1 - 864e5,
    V = L.flatMap(x => x[CLK].map(p => p[1])),
    st = CLK === 'temp' ? 1 : 10,
    lo = Math.floor(Math.min(...V) / st) * st,
    hi = Math.max(lo + 2 * st, Math.ceil(Math.max(...V) / st) * st),
    X = t => (((t - t0) / (t1 - t0)) * W).toFixed(1),
    Y = v => (H - ((v - lo) / (hi - lo)) * H).toFixed(1),
    path = P =>
      P.filter(p => p[0] >= t0)
        .map((p, i, A) => (i && p[0] - A[i - 1][0] < 18e5 ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1]))
        .join('');
  const ys = [lo, (lo + hi) / 2, hi],
    xs = [0, 6, 12, 18, 24].map(h => new Date(t0 + h * 36e5).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }));
  xs[4] = 'jetzt';
  const col = x => CLI.L.indexOf(x) % 5;
  return `<section class="card stcl"><div class="stclh"><div class="day">Letzte 24 Stunden</div><span class="stclt mut">jetzt</span><div class="chips">${[
    ['temp', 'Temperatur'],
    ['hum', 'Feuchte'],
  ]
    .map(([k, t]) => `<button class="chip" data-a="clk" data-id="${k}" aria-pressed="${k === CLK}">${t}</button>`)
    .join(
      '',
    )}</div></div><div class="stlg">${L.map(x => `<span><i class="c${col(x)}"></i>${esc(x.room)} <b data-room="${esc(x.room)}">${cliVal(x[CLK][x[CLK].length - 1][1])}</b></span>`).join('')}</div><div class="stgr"><div class="sty">${ys
    .slice()
    .reverse()
    .map(v => `<span>${nums(+v.toFixed(1))}${CLK === 'temp' ? '°' : ' %'}</span>`)
    .join('')}</div><div class="stpl" data-t0="${t0}" data-t1="${t1}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Verlauf ${CLK === 'temp' ? 'Temperatur' : 'Feuchte'} je Raum">${[0, H / 2, H].map(y => `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="gr"/>`).join('')}${L.map(x => `<path class="c${col(x)}" d="${path(x[CLK])}"/>`).join('')}</svg><i class="stx" hidden></i></div></div><div class="stxs">${xs.map(x => `<span>${x}</span>`).join('')}</div></section>`;
};
const cliMove = e => {
  const b = e.target.closest && e.target.closest('.stpl');
  if (!b || !CLI || !CLI.L || (e.type === 'pointermove' && e.pointerType === 'touch' && !e.isPrimary)) return;
  const q = b.getBoundingClientRect(),
    f = Math.min(1, Math.max(0, (e.clientX - q.left) / q.width)),
    t = +b.dataset.t0 + f * (b.dataset.t1 - b.dataset.t0),
    x = b.querySelector('.stx'),
    box = b.closest('.stcl');
  x.hidden = false;
  x.style.left = f * 100 + '%';
  box.querySelector('.stclt').textContent = new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  box.querySelectorAll('[data-room]').forEach(n => {
    const r = CLI.L.find(y => y.room === n.dataset.room);
    if (r) n.textContent = cliVal(cliAt(r[CLK], t));
  });
};
['pointerdown', 'pointermove'].forEach(t => document.addEventListener(t, cliMove, { passive: true }));

const stProtokoll = () => {
  if (homeApi.history && (!HIST || Date.now() - HIST.t > 15000)) loadHist();
  if (homeApi.history && HIST.L === undefined) return stNone('Lade …');
  const own = S.log.filter(l => l.d === today());
  // Solltemperaturen und Storen-Positionen kennt nur die App, alles andere steht im Logbuch
  const L =
    homeApi.history && HIST.L
      ? HIST.L.concat(own.filter(l => /Soll |% offen/.test(l.m))).sort((a, b) => b.t.localeCompare(a.t))
      : own.length
        ? own
        : S.log;
  if (!L.length) return stNone('Heute noch nichts geschaltet');
  const h = Math.ceil(Math.min(L.length, 40) / 2),
    col = x => `<div class="card"><ul class="log">${x.map(logLi).join('')}</ul></div>`;
  return `<div class="day">Heute</div><div class="stg">${L.length < 9 ? col(L) : col(L.slice(0, h)) + col(L.slice(h, 40))}</div>`;
};

const steuerung = () => {
  const note = k => (homeApi.note && homeApi.note(k)) || '';
  // Lampen eines Raums direkt unter den Raum; oben gewählter Raum gilt auch hier
  const zone = SCROOM && SCN.length ? (homeApi.zone ? homeApi.zone(SCROOM) : [SCROOM]) : null,
    L = devs('light').filter(d => !zone || zone.includes(d.room)),
    rooms = [...new Set(L.map(d => d.room))],
    lights = rooms.flatMap(r => L.filter(d => d.room === r).sort((a, b) => !!a.sub - !!b.sub));
  const sec = (t, D, f, k, extra = '') => {
    const n = note(k);
    if (!D.length && !n) return '';
    return `<section class="stse"><div class="day">${t}${extra}</div><div class="card">${D.map(f).join('')}${n ? `<p class="stnote">${esc(n)}</p>` : ''}</div></section>`;
  };
  const B = devs('blind'),
    allB = B.length > 1 ? blBtns('', 'Alle Storen') : '';
  if (WAND || SEITE) {
    // Wanddisplay: jeder Bereich eine eigene Seite, zwei Spalten
    const two = (D, f, none) => {
      // Lampen eines Raums bleiben zusammen: nur vor einem neuen Raum trennen; ein einzelner Raum steht allein
      let h = Math.ceil(D.length / 2);
      while (h < D.length && D[h].sub) h++;
      const col = L => `<div class="card">${L.map(f).join('')}</div>`;
      if (h >= D.length && D.length) return col(D);
      return D.length ? `<div class="stg">${col(D.slice(0, h))}${col(D.slice(h))}</div>` : stNone(none);
    };
    const hint = k => (note(k) ? `<p class="stnote">${esc(note(k))}</p>` : '');
    const page = {
      szenen: () => stSzenen() || stNone('Keine Szenen'),
      licht: () => (SEITE ? stSzenen() + '<div class="day">Lampen</div>' : '') + two(lights, stLight, 'Keine Lampen'),
      klima: () => two(devs('heat'), stHeat, 'Keine Thermostate') + stVerlauf() + hint('heat'),
      storen: () =>
        (allB ? `<div class="card stall"><b class="grow">Alle Storen</b>${allB}</div>` : '') +
        two(B, stBlind, note('blind') || 'Keine Storen verbunden'),
      energie: stEnergie,
      protokoll: stProtokoll,
    }[STAB];
    if (SEITE) return page(); // Reiter stehen schon oben im HA-Dashboard
    return `<div class="stab">${STABS.map(
      ([id, t, i]) =>
        `<button data-a="stab" data-id="${id}" aria-pressed="${id === STAB}">${ic(i)}<span>${t}</span></button>`,
    ).join('')}</div>${page()}`;
  }
  const blinds = sec('Storen', B, stBlind, 'blind', allB),
    heat = sec('Klima', devs('heat'), stHeat, 'heat');
  return (
    (((window.HOME_CONFIG || {}).mode || 'mock') === 'mock'
      ? `<div class="ban">${ic('info')}<span>Demo – noch nicht mit der echten Steuerung verbunden</span></div>`
      : '') +
    stSzenen() +
    `<div class="stg"><div>${sec('Licht', lights, stLight, 'light')}</div><div>${B.length ? blinds + heat : heat + blinds}</div></div>` +
    `<div class="day">Aktivität</div><section class="card"><ul class="log">${S.log.map(logLi).join('') || '<li>Noch nichts</li>'}</ul></section>`
  );
};
Object.assign(EA, {
  clk(el) {
    CLK = el.dataset.id;
    render();
  },
  stab(el, e) {
    if (WAND && homeApi.openView && homeApi.openView(el.dataset.id)) {
      if (e) e.preventDefault();
      return;
    }
    STAB = el.dataset.id;
    HIST = null;
    if (cur === 'steuerung') {
      render();
      scrollTo(0, 0);
    } else location.hash = '#steuerung';
  },
});
