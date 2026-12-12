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
  tas: 'select',
  tick: 'medium',
  task: 'medium',
  dev: 'medium',
  vote: 'medium',
  temp: 'select',
  theme: 'select',
  list: 'select',
  wtog: 'select',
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
  MORE = ['einkauf', 'termine', 'aufgaben', 'pflanzen', 'wartung', 'wuensche'];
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
    `<p class="mut">Damit alle sehen, wer was gemacht hat. Wird nur auf diesem Gerät gemerkt.</p>${(S.members || []).map(m => `<button class="ml" data-a="iam" data-id="${m.id}">${ic('user')}${esc(m.name)}<span class="mut" style="margin-left:auto">${ROLES[m.role] || m.role}</span></button>`).join('')}<div class="day">Jemand anderes</div><form data-form="member">${F.member.f.map(field).join('')}<button class="btn p w" type="submit">Hinzufügen</button></form>`,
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
const F = {
  item: {
    t: 'Artikel hinzufügen',
    f: [
      ['text', 'Artikel', 'text', '', 1],
      ['qty', 'Menge (optional)', 'text', ''],
    ],
    ok: d => S.items.push({ id: uid(), list: S.cur, text: d.text.trim(), qty: d.qty.trim(), done: false, by: who() }),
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
      ['date', 'Datum', 'date', today(), 1],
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
      ['note', 'Notiz (optional)', 'text', ''],
    ],
    ok: d =>
      S.events.push({
        id: uid(),
        title: d.title.trim(),
        date: d.date,
        time: d.time,
        rep: d.rep || '',
        note: d.note.trim(),
        by: who(),
      }),
  },
  maint: {
    t: 'Wartung hinzufügen',
    f: [
      ['title', 'Bezeichnung', 'text', '', 1],
      ['days', 'Intervall in Tagen', 'number', '90', 1, 'min="1" max="3650" inputmode="numeric"'],
      ['last', 'Zuletzt erledigt', 'date', today(), 1],
    ],
    ok: d => S.maint.push({ id: uid(), title: d.title.trim(), days: Math.max(1, +d.days || 1), last: d.last }),
  },
  plant: {
    t: 'Pflanze hinzufügen',
    f: [
      ['name', 'Name', 'text', '', 1],
      ['room', 'Raum', 'text', '', 1],
      ['days', 'Gießen alle (Tage)', 'number', '7', 1, 'min="1" max="365" inputmode="numeric"'],
      ['last', 'Zuletzt gegossen', 'date', today(), 1],
    ],
    ok: d =>
      S.plants.push({
        id: uid(),
        name: d.name.trim(),
        room: d.room.trim(),
        days: Math.max(1, +d.days || 1),
        last: d.last,
      }),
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
    ok: d =>
      S.tasks.push({
        id: uid(),
        title: d.title.trim(),
        freq: d.freq,
        done: '',
        by: who(),
        rot: d.as === 'rot',
        as: d.as === 'rot' ? (me() || S.members[0] || {}).id || '' : d.as === 'all' ? '' : d.as,
      }),
  },
  recipe: {
    t: 'Rezept hinzufügen',
    f: [
      ['name', 'Name', 'text', '', 1],
      ['emoji', 'Symbol (Emoji)', 'text', '🍽'],
      [
        'meat',
        'Fleisch / Fisch',
        'select',
        '',
        0,
        [
          ['', 'keins (vegetarisch)'],
          ['huhn', 'Hähnchen'],
          ['speck', 'Speck'],
          ['rind', 'Rind'],
          ['schwein', 'Schwein'],
          ['lamm', 'Lamm'],
          ['fisch', 'Fisch'],
          ['meer', 'Meeresfrüchte'],
        ],
      ],
      ['mins', 'Zeit in Minuten', 'number', '30', 1, 'min="1" max="600" inputmode="numeric"'],
      [
        'health',
        'Wie gesund?',
        'select',
        '65',
        0,
        [
          ['90', 'sehr gesund'],
          ['75', 'gesund'],
          ['60', 'ausgewogen'],
          ['40', 'Gönn-Essen'],
        ],
      ],
      ['region', 'Region', 'select', 'ch', 0, REG],
      [
        'season',
        'Saison',
        'select',
        '',
        0,
        [
          ['', 'ganzjährig'],
          ['fr', 'Frühling'],
          ['so', 'Sommer'],
          ['he', 'Herbst'],
          ['wi', 'Winter'],
        ],
      ],
      [
        'extra',
        'Weitere Merkmale',
        'select',
        '',
        0,
        [
          ['', '—'],
          ['scharf', 'scharf'],
          ['laktose', 'mit Milchprodukten'],
          ['gluten', 'mit Gluten'],
        ],
      ],
      ['ing', 'Zutaten (eine pro Zeile, z. B. 200 g Reis)', 'textarea', ''],
      ['steps', 'Zubereitung (ein Schritt pro Zeile, optional)', 'textarea', ''],
    ],
    ok: d => {
      const tags = [d.meat || 'veggie'].concat(d.extra ? [d.extra] : []);
      (S.recipes = S.recipes || []).push({
        id: uid(),
        name: d.name.trim(),
        emoji: (d.emoji || '🍽').trim().slice(0, 4),
        tags,
        mins: Math.max(1, +d.mins || 30),
        region: d.region || 'int',
        season: d.season ? [d.season] : [],
        health: +d.health || 65,
        ing: d.ing
          .split('\n')
          .map(x => x.trim())
          .filter(Boolean),
        steps: (d.steps || '')
          .split('\n')
          .map(x => x.trim())
          .filter(Boolean),
        by: who(),
      });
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
const field = f => {
  const v = typeof f[3] === 'function' ? f[3]() : f[3];
  return f[2] === 'textarea'
    ? `<label class="fld">${f[1]}<textarea name="${f[0]}" rows="4" maxlength="600">${esc(v)}</textarea></label>`
    : `<label class="fld">${f[1]}${f[2] === 'select' ? `<select name="${f[0]}">${(typeof f[5] === 'function' ? f[5]() : f[5]).map(o => `<option value="${o[0]}"${o[0] === f[3] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>` : `<input name="${f[0]}" type="${f[2]}" value="${esc(v)}"${f[4] ? ' required' : ''} ${f[5] || ''} autocomplete="off" maxlength="80">`}</label>`;
};
/* Blatt & Zurück-Taste: Beim Öffnen ein eigener Verlaufseintrag, damit Android-Zurück zuerst das Blatt
   schliesst. Schliesst man es in der App, wird der Eintrag wieder entfernt (history.back, Ereignis ignoriert).
   Wird gleich danach ein neues Blatt geöffnet, bleibt der Eintrag einfach bestehen. */
let shPushed = false,
  popSkip = false,
  popNext = null;
const openSheet = (title, html, nf) => {
  $('#st').textContent = title;
  $('#sb').innerHTML = html;
  $('#sh').hidden = false;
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
const form = k =>
  openSheet(
    F[k].t,
    `<form data-form="${k}" autocomplete="off">${F[k].f.map(field).join('')}<button class="btn p w" type="submit">Hinzufügen</button></form>`,
  );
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
let cur = 'uebersicht',
  last = '';
const route = () => {
  const h = location.hash.slice(1);
  return modules.some(m => m.id === h) ? h : 'uebersicht';
};
const render = () => {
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
  $('#app').innerHTML =
    m.render() +
    `<p class="foot">${window.HomeSync && HomeSync.configured() ? 'Gemeinsame Daten – synchronisiert' : 'Beispieldaten – alles wird lokal auf diesem Gerät gespeichert'} · Version ${esc(window.APP_VERSION || '?')}</p>`;
  $('#nav').innerHTML = TABS.map(id => {
    const x = modules.find(y => y.id === id);
    return `<a href="#${id}"${cur === id || (id === 'uebersicht' && MORE.includes(cur)) ? ' aria-current="page"' : ''}>${ic(x.icon)}${x.title}</a>`;
  }).join('');
  if (last !== cur) {
    scrollTo(0, 0);
    last = cur;
  }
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
  return `<div class="day">Erinnerungen</div><div class="it"><span class="grow"><b>Push-Erinnerungen</b><div class="mut">Termine, Gießen, Wartung und „Du bist dran“ – auch wenn die App zu ist. Kommt automatisch in deiner Ortszeit, auch auf Reisen</div></span>${b && !on ? '' : sw(on, 'pushtoggle', 'push', 'Push-Erinnerungen')}</div>${b && !on ? `<p class="mut">${esc(b)}</p>` : ''}${window.HomeSync && HomeSync.code() ? `<button class="btn w ghost" data-a="pushcode" style="margin-top:6px">Haushalts-Code kopieren (für Einrichtung)</button>` : ''}`;
};
