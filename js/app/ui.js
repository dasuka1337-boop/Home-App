/* Forest Wohnung – Haptik, Personen, Formulare, Rendering, Teilen, Erinnerungen.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
/* ---- Haptik ---- */
const hap = k => {
  try {
    window.haptic && haptic(k);
  } catch (e) {}
};
const HK = {
  rsv: 'select',
  cook: 'select',
  rpd: 'select',
  rpw: 'select',
  rpgo: 'success',
  tas: 'select',
  tick: 'medium',
  task: 'medium',
  dev: 'medium',
  vote: 'medium',
  temp: 'select',
  theme: 'select',
  list: 'select',
  wtog: 'select',
  ttog: 'select',
  wmove: 'select',
  istat: 'select',
  scene: 'success',
  mset: 'success',
  rtoday: 'success',
  eshop: 'success',
  rshop: 'success',
  pref: 'select',
  rreg: 'select',
  rate: 'success',
  auto: 'medium',
  apres: 'select',
  atog: 'select',
  afull: 'success',
  a3: 'medium',
  apk: 'success',
  arer: 'select',
  askp: 'light',
  prefi: 'select',
  prefadd: 'success',
  step: 'select',
  etab: 'select',
  rfor: 'select',
  rfil: 'select',
  ewk: 'select',
  mtog: 'select',
  maway: 'select',
  back: 'light',
  rdel: 'warn',
  water: 'success',
  donem: 'success',
  iam: 'success',
  delitem: 'warn',
  delt: 'warn',
  delev: 'warn',
  delidea: 'warn',
  dellist: 'warn',
  delm: 'warn',
  delp: 'warn',
  clear: 'warn',
  undo: 'medium',
};
const TABS = ['uebersicht', 'essen', 'steuerung'],
  MORE = ['einkauf', 'termine', 'aufgaben', 'pflanzen', 'wartung', 'wuensche', 'zwei'];
const QUICK = [
  ['item', 'Einkauf', 'cart'],
  ['event', 'Termin', 'cal'],
  ['task', 'Aufgabe', 'list'],
  ['plant', 'Pflanze', 'leaf'],
  ['maint', 'Wartung', 'wr'],
  ['idea', 'Wunsch', 'idea'],
  ['recipe', 'Rezept', 'meal'],
];
const IST = { neu: 'Neu', geplant: 'Geplant', fertig: 'Fertig' },
  NAME = 'forestHome.name',
  VOTED = 'forestHome.voted';
/* ---- Personen & Rollen ---- */
const ROLES = { user: 'Mitglied' }; /* weitere Rollen hier ergaenzen, z. B. admin, gast */
const ME = 'forestHome.me';
const me = () => {
  let id;
  try {
    id = localStorage.getItem(ME);
  } catch (e) {}
  return (S.members || []).find(m => m.id === id) || null;
};
const who = () => (me() || {}).name || '';
const von = (n, pre = 'von ') => (n ? `<div class="mut by">${pre}${esc(n)}</div>` : '');
const pickWho = () =>
  openSheet(
    'Wer bist du?',
    `<p class="mut">Damit alle sehen, wer was gemacht hat. Wird nur auf diesem Gerät gemerkt.</p>${(S.members || []).map(m => `<button class="ml" data-a="iam" data-id="${m.id}">${ic('user')}${esc(m.name)}<span class="mut" style="margin-left:auto">${esc(ROLES[m.role] || m.role)}</span></button>`).join('')}<div class="day">Jemand anderes</div><form data-form="member">${F.member.f.map(field).join('')}<button class="btn p w" type="submit">Hinzufügen</button></form>`,
    1,
  );
const voted = () => {
  try {
    return JSON.parse(localStorage.getItem(VOTED)) || [];
  } catch (e) {
    return [];
  }
};
const fmtD = d => (d ? new Date(d + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) : '');
/* ---- Formulare ---- */
// Erinnerung pro Termin: '' = wie in den Erinnerungs-Einstellungen des Handys, 'off' = keine, sonst Minuten vorher
const REM = [
  ['', 'Standard (wie eingestellt)'],
  ['off', 'Keine Erinnerung'],
  ['15', '15 Min. vorher', '15 Min.'],
  ['30', '30 Min. vorher', '30 Min.'],
  ['60', '1 Std. vorher', '1 Std.'],
  ['120', '2 Std. vorher', '2 Std.'],
  ['240', '4 Std. vorher', '4 Std.'],
  ['1440', '1 Tag vorher', '1 Tag'],
  ['2880', '2 Tage vorher', '2 Tage'],
  ['10080', '1 Woche vorher', '1 Woche'],
];
const remLbl = e => {
  const r = e.rem && REM.find(x => x[0] === e.rem);
  return !r ? '' : r[0] === 'off' ? '🔕' : '🔔 ' + r[2] + ' vorher';
};
const F = {
  item: {
    t: 'Artikel hinzufügen',
    f: [
      ['text', 'Artikel', 'text', '', 1],
      ['qty', 'Menge (optional)', 'text', ''],
    ],
    ok: d => {
      if (!S.lists.some(l => l.id === S.cur)) {
        if (!S.lists.length) S.lists.push({ id: uid(), name: 'Allgemein' });
        S.cur = S.lists[0].id;
      }
      S.items.push({ id: uid(), list: S.cur, text: d.text.trim(), qty: d.qty.trim(), done: false, by: who() });
    },
  },
  list: {
    t: 'Neue Liste',
    f: [['name', 'Name', 'text', '', 1]],
    ok: d => {
      const l = { id: uid(), name: d.name.trim() };
      S.lists.push(l);
      S.cur = l.id;
    },
  },
  event: {
    t: 'Termin hinzufügen',
    f: [
      ['title', 'Titel', 'text', '', 1],
      ['date', 'Datum', 'date', () => today(), 1],
      ['time', 'Uhrzeit (optional)', 'time', ''],
      [
        'rep',
        'Wiederholen',
        'select',
        '',
        0,
        [
          ['', 'nie'],
          ['w', 'wöchentlich'],
          ['2w', 'alle 2 Wochen'],
          ['m', 'monatlich'],
          ['y', 'jährlich'],
        ],
      ],
      ['for', 'Für wen', 'select', '', 0, () => [['', 'Alle']].concat((S.members || []).map(m => [m.id, m.name]))],
      ['rem', 'Erinnerung', 'select', '', 0, () => REM.map(r => [r[0], r[1]])],
      ['note', 'Notiz (optional)', 'text', ''],
    ],
    e: {
      t: 'Termin bearbeiten',
      del: 'delev',
      hint: e => (e.rep ? 'Serientermin: Änderungen gelten für alle Termine der Serie.' : ''),
    },
    ok: d => {
      const o = {
          title: d.title.trim(),
          date: d.date,
          time: d.time,
          rep: d.rep || '',
          rem: d.rem || '',
          for: d.for || '',
          note: d.note.trim(),
        },
        e = d.id && S.events.find(x => x.id === d.id);
      if (e) {
        Object.assign(e, o);
        toast('Termin gespeichert');
      } else S.events.push(Object.assign({ id: uid() }, o, { by: who() }));
    },
  },
  maint: {
    t: 'Wartung hinzufügen',
    f: [
      ['title', 'Bezeichnung', 'text', '', 1],
      ['days', 'Intervall in Tagen', 'number', '90', 1, 'min="1" max="3650" inputmode="numeric"'],
      ['last', 'Zuletzt erledigt', 'date', () => today(), 1],
    ],
    e: { t: 'Wartung bearbeiten', del: 'delm' },
    ok: d => {
      const o = { title: d.title.trim(), days: Math.max(1, +d.days || 1), last: d.last },
        m = d.id && S.maint.find(x => x.id === d.id);
      if (m) {
        Object.assign(m, o);
        toast('Wartung gespeichert');
      } else S.maint.push(Object.assign({ id: uid() }, o));
    },
  },
  plant: {
    t: 'Pflanze hinzufügen',
    f: [
      ['name', 'Name', 'text', '', 1],
      ['room', 'Raum', 'text', '', 1],
      ['days', 'Gießen alle (Tage)', 'number', '7', 1, 'min="1" max="365" inputmode="numeric"'],
      ['last', 'Zuletzt gegossen', 'date', () => today(), 1],
    ],
    e: { t: 'Pflanze bearbeiten', del: 'delp' },
    ok: d => {
      const o = { name: d.name.trim(), room: d.room.trim(), days: Math.max(1, +d.days || 1), last: d.last },
        p = d.id && S.plants.find(x => x.id === d.id);
      if (p) {
        Object.assign(p, o);
        toast('Pflanze gespeichert');
      } else S.plants.push(Object.assign({ id: uid() }, o));
    },
  },
  idea: {
    t: 'Funktion wünschen',
    f: [
      ['title', 'Was soll die App können?', 'text', '', 1],
      ['note', 'Details (optional)', 'textarea', ''],
      [
        'by',
        'Dein Name',
        'text',
        () => {
          try {
            return who() || localStorage.getItem(NAME) || '';
          } catch (e) {
            return '';
          }
        },
      ],
    ],
    ok: d => {
      try {
        localStorage.setItem(NAME, d.by.trim());
      } catch (e) {}
      (S.ideas = S.ideas || []).push({
        id: uid(),
        title: d.title.trim(),
        note: (d.note || '').trim(),
        by: d.by.trim(),
        status: 'neu',
        votes: 0,
        created: today(),
      });
    },
  },
  task: {
    t: 'Aufgabe hinzufügen',
    f: [
      ['title', 'Aufgabe', 'text', '', 1],
      [
        'freq',
        'Wiederholung',
        'select',
        'w',
        0,
        [
          ['d', 'täglich'],
          ['w', 'wöchentlich'],
          ['o', 'einmalig'],
        ],
      ],
      [
        'as',
        'Zuständig',
        'select',
        'rot',
        0,
        () =>
          [
            ['rot', 'Im Wechsel'],
            ['all', 'Alle'],
          ].concat((S.members || []).map(m => [m.id, m.name])),
      ],
    ],
    e: {
      t: 'Aufgabe bearbeiten',
      del: 'delt',
      v: t => ({ title: t.title, freq: t.freq, as: t.rot ? 'rot' : t.as || 'all' }),
      hint: t => (t.rot && mName(t.as) ? 'Im Wechsel – gerade dran: ' + esc(mName(t.as)) : ''),
    },
    ok: d => {
      const t = d.id && S.tasks.find(x => x.id === d.id),
        rot = d.as === 'rot',
        as = rot ? (me() || S.members[0] || {}).id || '' : d.as === 'all' ? '' : d.as;
      if (t) {
        // Im Wechsel bleibt, wer gerade dran ist
        Object.assign(t, { title: d.title.trim(), freq: d.freq, as: rot && t.rot ? t.as : as, rot });
        delete t.asPrev;
        toast('Aufgabe gespeichert');
      } else S.tasks.push({ id: uid(), title: d.title.trim(), freq: d.freq, done: '', by: who(), rot, as });
    },
  },
  recipe: {
    t: 'Rezept hinzufügen', // Formular: recForm() in essen.js (Neu & Anpassen)
    f: [['name', 'Name', 'text', '', 1]],
    ok: d => {
      const tags = TAGS.map(t => t[0]).filter(t => d['tag_' + t]);
      if (!tags.some(t => MEAT.includes(t))) tags.unshift('veggie');
      const o = {
        name: d.name.trim(),
        emoji: (d.emoji || '').trim().slice(0, 8) || '🍽',
        tags,
        mins: Math.min(600, Math.max(1, Math.round(+d.mins) || 30)),
        health: +d.health || 60,
        region: d.region || 'int',
        season: Object.keys(SEAS).filter(k => d['sea_' + k]),
        serv: Math.min(24, Math.max(1, Math.round(+d.serv) || 2)),
        ing: ingLines(d.ing),
        steps: stepLines(d.steps),
      };
      const r = d.id && rec(d.id);
      if (r) {
        Object.assign(r, o, { ed: who() || 1 }); // ed = angepasst: Standard-Rezept wird nicht mehr ergänzt
        toast('Rezept gespeichert');
        return () => recSheet(r.id);
      }
      (S.recipes = S.recipes || []).push(Object.assign({ id: uid() }, o, { by: who() }));
      toast('Rezept hinzugefügt');
    },
  },
  lren: {
    t: 'Liste umbenennen',
    f: [['name', 'Name', 'text', '', 1]],
    ok: d => {
      const l = S.lists.find(x => x.id === S.cur);
      if (l) l.name = d.name.trim();
    },
  },
  member: {
    t: 'Person hinzufügen',
    f: [['name', 'Name', 'text', '', 1]],
    ok: d => {
      const m = { id: uid(), name: d.name.trim(), role: 'user' };
      (S.members = S.members || []).push(m);
      try {
        localStorage.setItem(ME, m.id);
      } catch (e) {}
    },
  },
};
const field = (f, ov) => {
  const v = ov !== undefined && ov !== null ? String(ov) : typeof f[3] === 'function' ? f[3]() : f[3];
  return f[2] === 'textarea'
    ? `<label class="fld">${f[1]}<textarea name="${f[0]}" rows="4" maxlength="600">${esc(v)}</textarea></label>`
    : `<label class="fld">${f[1]}${f[2] === 'select' ? `<select name="${f[0]}">${(typeof f[5] === 'function' ? f[5]() : f[5]).map(o => `<option value="${esc(o[0])}"${o[0] === v ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>` : `<input name="${f[0]}" type="${f[2]}" value="${esc(v)}"${f[4] ? ' required' : ''} ${(typeof f[5] === 'function' ? f[5]() : f[5]) || ''} autocomplete="off" maxlength="80">`}</label>`;
};
/* Blatt & Zurück-Taste: Beim Öffnen ein eigener Verlaufseintrag, damit Android-Zurück zuerst das Blatt
   schliesst. Schliesst man es in der App, wird der Eintrag wieder entfernt (history.back, Ereignis ignoriert).
   Wird gleich danach ein neues Blatt geöffnet, bleibt der Eintrag einfach bestehen. */
let shPushed = false,
  popSkip = false,
  popNext = null;
// Aufräumen, sobald das Blatt verschwindet oder ein anderes kommt (z. B. laufendes Rezept-Erkennen abbrechen)
const sheetBye = [];
const sheetGone = () =>
  sheetBye.splice(0).forEach(f => {
    try {
      f();
    } catch (e) {}
  });
const openSheet = (title, html, nf) => {
  sheetGone();
  $('#st').textContent = title;
  $('#sb').innerHTML = html;
  $('#sh').hidden = false;
  const pn = $('#sh .pn');
  if (pn) pn.scrollTop = 0; // neues Blatt (z. B. Rezept → Anpassen) beginnt oben
  if (!shPushed) {
    try {
      history.pushState({ sh: 1 }, '');
      shPushed = true;
    } catch (e) {}
  }
  const i = !nf && $('#sb input,#sb select,#sb a');
  if (i) setTimeout(() => i.focus(), 50);
};
const hideSheet = () => {
  sheetGone();
  $('#sh').hidden = true;
  $('#sb').innerHTML = '';
};
const close = next => {
  hideSheet();
  const n = typeof next === 'function' ? next : null;
  setTimeout(() => {
    if (shPushed && $('#sh').hidden) {
      shPushed = false;
      popSkip = true;
      popNext = n;
      history.back();
    } else if (n) n();
  }, 0);
};
window.addEventListener('popstate', () => {
  if (popSkip) {
    popSkip = false;
    const n = popNext;
    popNext = null;
    if (n) n();
    return;
  }
  if (shPushed) {
    shPushed = false;
    if (!$('#sh').hidden) {
      hap('light');
      hideSheet();
    }
  }
});
// o = bestehender Eintrag → Formular zum Bearbeiten (vorausgefüllt, mit Löschen)
const form = (k, o) => {
  if (k === 'recipe') return recForm();
  const E = o && F[k].e,
    vals = E ? (E.v ? E.v(o) : o) : {};
  openSheet(
    E ? E.t : F[k].t,
    `<form data-form="${k}" autocomplete="off">${E ? `<input type="hidden" name="id" value="${esc(o.id)}">` : ''}${F[k].f.map(f => field(f, vals[f[0]])).join('')}${E && E.hint ? `<p class="mut">${E.hint(o)}</p>` : ''}${!E && F[k].x ? F[k].x() : ''}<button class="btn p w" type="submit">${E ? 'Speichern' : F[k].b || 'Hinzufügen'}</button>${E ? `<button class="btn w dz" type="button" data-a="${E.del}" data-id="${esc(o.id)}" style="margin-top:8px">${ic('trash')}Löschen</button>` : ''}</form>`,
  );
};
// Eintrag zum Bearbeiten finden (Sammlung je Formular)
const EDC = { event: 'events', task: 'tasks', maint: 'maint', plant: 'plants' };
const toast = (m, undo) => {
  $('#tw').innerHTML =
    `<div class="toast" role="status"><span>${esc(m)}</span>${undo ? '<button data-a="undo">Rückgängig</button>' : ''}</div>`;
  toast.u = undo;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => {
    $('#tw').innerHTML = '';
  }, 5000);
};
/* ---- Rendering ---- */
// Waagrecht scrollbare Chip-Reihen: Rand ausblenden, wo es weitergeht
const fadeRow = el => {
  el.classList.toggle('ovl', el.scrollLeft > 4);
  el.classList.toggle('ovr', el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
};
const fadeRows = () => document.querySelectorAll('.chips:not(.wrap)').forEach(fadeRow);
let cur = 'uebersicht',
  last = '';
const route = () => {
  const h = location.hash.slice(1);
  return modules.some(m => m.id === h) ? h : 'uebersicht';
};
const render = () => {
  if (WAND) return wandRender();
  const m = modules.find(x => x.id === cur);
  const home = cur === 'uebersicht',
    h = new Date().getHours();
  $('#ht').textContent = home
    ? (h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend') + (who() ? ', ' + who() : '')
    : m.title;
  $('#hs').textContent = home
    ? new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
    : 'Forest Wohnung';
  document.title = m.title + ' – Forest Wohnung';
  const bk = $('#hbk');
  bk.hidden = TABS.includes(cur);
  bk.innerHTML = ic('back');
  const hg = $('#hg');
  hg.hidden = !home;
  hg.innerHTML = ic('gear');
  const a = $('#ha');
  a.hidden = !m.add;
  a.innerHTML = ic('plus');
  const rows = '#app .chips:not(.wrap)',
    keep = last === cur ? [...document.querySelectorAll(rows)].map(x => x.scrollLeft) : [];
  $('#app').innerHTML =
    m.render() +
    (home
      ? `<p class="foot">${window.HomeSync && HomeSync.configured() ? 'Gemeinsame Daten – synchronisiert' : 'Beispieldaten – alles wird lokal auf diesem Gerät gespeichert'} · Version ${esc(window.APP_VERSION || '?')}</p>`
      : '');
  $('#nav').innerHTML = TABS.map(id => {
    const x = modules.find(y => y.id === id);
    return `<a href="#${id}"${cur === id || (id === 'uebersicht' && MORE.includes(cur)) ? ' aria-current="page"' : ''}>${ic(x.icon)}${x.title}</a>`;
  }).join('');
  if (last !== cur) {
    scrollTo(0, 0);
    last = cur;
  }
  document.querySelectorAll(rows).forEach((x, i) => keep[i] && (x.scrollLeft = keep[i]));
  fadeRows();
};
let from = ''; // vorherige Seite, nur bei Navigation innerhalb der App (für den Zurück-Knopf)
const go = ev => {
  const prev = cur;
  from = ev ? prev : '';
  cur = route();
  render();
  if (prev !== cur) window.scrollTo(0, 0);
};
/* ---- Gemeinsam nutzen ---- */
const shareHtml = () => {
  const H = window.HomeSync;
  if (!H || !H.configured())
    return `<div class="day">Gemeinsam nutzen</div><p class="mut">Noch nicht eingerichtet – Daten bleiben auf diesem Gerät.</p>`;
  return `<div class="day">Gemeinsam nutzen</div><p class="mut">Status: <span id="syncst">${esc(H.status())}</span>. Wer den Einladungslink öffnet, sieht dieselben Listen, Termine und Aufgaben.</p><button class="btn p w" data-a="invite">Einladungslink teilen</button>${syncInfo()}`;
};
const syncInfo = () => {
  const i = HomeSync.info ? HomeSync.info() : null;
  if (!i) return '';
  return `<p class="mut" style="margin-top:10px">Haushalt <b>…${esc(i.code)}</b> · ${i.live ? 'live verbunden' : 'nicht live'}${i.last >= 0 ? ' · letztes Signal vor ' + i.last + ' s' : ''}${i.pending ? ' · ' + i.pending + ' Änderung(en) warten' : ''}<br>Auf beiden Handys muss dieselbe Haushalt-Endung stehen.</p><button class="btn w" data-a="resync">🔄 Jetzt abgleichen</button><button class="btn w" data-a="joinh" style="margin-top:8px">🏠 Anderem Haushalt beitreten</button>`;
};
const joinSheet = () =>
  openSheet(
    'Haushalt beitreten',
    `<p class="mut">Dein aktueller Haushalts-Code:</p><p style="font:700 18px/1.3 ui-monospace,monospace;word-break:break-all;user-select:all">${esc(HomeSync.fullCode())}</p><button class="btn w" data-a="copycode">Code kopieren</button>
<div class="day">Beitreten</div><p class="mut">Code oder Einladungslink der anderen Person einfügen. <b>Achtung:</b> Die Daten auf diesem Handy werden durch die des anderen Haushalts ersetzt. Erinnerungen danach neu einschalten.</p>
<label class="fld">Code oder Link<input id="joinin" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. a1b2c3d4e5f6"></label><button class="btn p w" data-a="joindo">Beitreten</button>`,
    1,
  );
/* ---- Erinnerungen (Push) ---- */
const pushHtml = () => {
  const P = window.HomePush;
  if (!P) return '';
  const b = P.blocker(),
    on = P.enabled();
  return `<div class="day">Erinnerungen</div><div class="it"><span class="grow"><b>Push-Erinnerungen</b><div class="mut">Termine, Gießen, Wartung und „Du bist dran“ – auch wenn die App zu ist. Kommt automatisch in deiner Ortszeit, auch auf Reisen</div></span>${b && !on ? '' : sw(on, 'pushtoggle', 'push', 'Push-Erinnerungen')}</div>${b && !on ? `<p class="mut">${esc(b)}</p>` : ''}${on && typeof remSum === 'function' ? `<button class="btn w" data-a="remset" style="margin-top:8px">⏰ Erinnerungen anpassen</button><p class="mut" style="margin-top:6px">${esc(remSum())}</p>` : ''}${window.HomeSync && HomeSync.code() ? `<button class="btn w ghost" data-a="pushcode" style="margin-top:6px">Haushalts-Code kopieren (für Einrichtung)</button>` : ''}`;
};
