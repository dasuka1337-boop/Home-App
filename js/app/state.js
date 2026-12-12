/* Forest Wohnung – Zustand, Migrationen, Smart-Home-Adapter, kleine Helfer.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
/* ---- State ---- */
const seed = () => {
  const t = today(),
    a = n => addD(t, n);
  return {
    cur: 'l1',
    theme: 'auto',
    lists: [
      { id: 'l1', name: 'Supermarkt' },
      { id: 'l2', name: 'Drogerie' },
      { id: 'l3', name: 'Baumarkt' },
    ],
    items: [
      ['l1', 'Milch', '2 l'],
      ['l1', 'Eier', '10'],
      ['l1', 'Vollkornbrot', '1'],
      ['l1', 'Tomaten', '500 g'],
      ['l1', 'Haferflocken', '1', 1],
      ['l2', 'Zahnpasta', '1'],
      ['l2', 'Spülmittel', '2'],
      ['l2', 'Müllbeutel 35 l', '1 Rolle'],
      ['l3', 'Glühbirne E27', '2'],
      ['l3', 'Dübel 6 mm', '1 Pkg.'],
    ].map(x => ({ id: uid(), list: x[0], text: x[1], qty: x[2], done: !!x[3] })),
    events: [
      [0, '17:00', 'Paket beim Nachbarn abholen', ''],
      [1, '09:30', 'Handwerker: Wasserhahn Küche', 'Schlüssel bereitlegen'],
      [3, '14:15', 'Zahnarzt', 'Kontrolle'],
      [6, '', 'Geburtstag Oma', 'Kuchen mitbringen'],
      [9, '10:00', 'Zählerablesung Vermieter', ''],
    ].map(x => ({ id: uid(), date: a(x[0]), time: x[1], title: x[2], note: x[3] })),
    maint: [
      ['Heizung entlüften', 180, -190],
      ['Rauchmelder testen', 30, -12],
      ['Filter Dunstabzug reinigen', 90, -80],
      ['Entkalken Kaffeemaschine', 60, -61],
      ['Siphon Waschbecken reinigen', 120, -30],
    ].map(x => ({ id: uid(), title: x[0], days: x[1], last: a(x[2]) })),
    plants: [
      ['Monstera', 'Wohnzimmer', 7, -7],
      ['Ficus', 'Wohnzimmer', 10, -4],
      ['Küchenkräuter', 'Küche', 3, -4],
      ['Bogenhanf', 'Schlafzimmer', 14, -5],
      ['Orchidee', 'Bad', 7, -2],
    ].map(x => ({ id: uid(), name: x[0], room: x[1], days: x[2], last: a(x[3]) })),
    ideas: [],
    history: [],
    recipes: [],
    recDel: [],
    meals: [],
    away: [],
    members: [
      { id: 'm1', name: 'Philipp', role: 'user' },
      { id: 'm2', name: 'Géraldine', role: 'user' },
    ],
    tasks: [
      ['Geschirrspüler ausräumen', 'd', ''],
      ['Bett lüften', 'd', t],
      ['Müll rausbringen', 'w', ''],
      ['Staubsaugen', 'w', a(-8)],
      ['Bad putzen', 'w', a(-9)],
      ['Glühbirne im Flur wechseln', 'o', ''],
    ].map(x => ({ id: uid(), title: x[0], freq: x[1], done: x[2] })),
    devices: [
      { id: 'l1', type: 'light', room: 'Wohnzimmer', name: 'Stehlampe', on: true, val: 70 },
      { id: 'l2', type: 'light', room: 'Küche', name: 'Deckenlicht', on: false, val: 100 },
      { id: 'l3', type: 'light', room: 'Schlafzimmer', name: 'Nachttischlampe', on: false, val: 40 },
      { id: 'h1', type: 'heat', room: 'Wohnzimmer', name: 'Thermostat', cur: 20.5, target: 21 },
      { id: 'h2', type: 'heat', room: 'Schlafzimmer', name: 'Thermostat', cur: 18.2, target: 18 },
      { id: 'b1', type: 'blind', room: 'Wohnzimmer', name: 'Rollladen', pos: 100 },
      { id: 'b2', type: 'blind', room: 'Schlafzimmer', name: 'Rollladen', pos: 40 },
      { id: 'd1', type: 'lock', room: 'Flur', name: 'Haustür', locked: true },
    ],
    log: [
      { t: '07:12', m: 'Haustür: verriegelt' },
      { t: '06:45', m: 'Schlafzimmer Rollladen: 40 %' },
    ],
  };
};
let S;
try {
  S = JSON.parse(localStorage.getItem(K));
} catch (e) {}
S = Object.assign(seed(), S && typeof S === 'object' ? S : {});
const migR = (add = true) => {
  let ch = false;
  S.recipes = S.recipes || [];
  const del = S.recDel || [];
  RSEED.forEach(b => {
    const x = S.recipes.find(r => r.id === b.id);
    if (x) {
      if (!x.by && !x.ed && x.name === b.name) {
        if (!x.steps || !x.steps.length) {
          x.steps = b.steps.slice();
          ch = true;
        }
        if (!x.region) {
          x.region = b.region;
          ch = true;
        }
        if (!x.season) {
          x.season = b.season.slice();
          ch = true;
        }
      }
    } else if (add && !del.includes(b.id)) {
      S.recipes.push(JSON.parse(JSON.stringify(b)));
      ch = true;
    }
  });
  return ch;
};
if (!(window.HomeSync && HomeSync.configured())) migR();
/* Personen-Anpassungen erst NACH dem Abgleich mit dem Netz – sonst überschreibt ein veraltetes Handy neuere Vorlieben */
const migM = () => {
  let ch = false;
  (S.members || []).forEach(m => {
    if (m.name === 'Geraldine') {
      m.name = 'Géraldine';
      ch = true;
    }
    if (!m.no) {
      m.no = m.name === 'Géraldine' ? ['rind', 'schwein', 'lamm'] : [];
      ch = true;
    }
  });
  return ch;
};
if (!(window.HomeSync && HomeSync.configured())) migM();
const store = () => {
  try {
    localStorage.setItem(K, JSON.stringify(S));
  } catch (e) {}
};
const save = () => {
  store();
  window.HomeSync && HomeSync.push(S);
};
/* ---- Smart-Home-Adapter ---- */
/* Alle Geraeteaktionen laufen ueber homeApi (js/home-api.js). Modus/URL in js/config.js. */
const homeApi = createHomeApi(window.HOME_CONFIG || {});
const act = async (id, a, v) => {
  const d = S.devices.find(x => x.id === id);
  if (!d) return;
  let r;
  try {
    r = await homeApi.send(d, a, v);
  } catch (e) {
    r = { ok: false, msg: 'Steuerung nicht erreichbar' };
  }
  if (!r || !r.ok) {
    toast((r && r.msg) || 'Aktion fehlgeschlagen');
    return;
  }
  Object.assign(d, r.patch);
  S.log.unshift({ t: hm(), m: r.msg, by: who() });
  S.log = S.log.slice(0, 12);
  save();
  render();
};
/* ---- Helfer ---- */
const left = o => diff(today(), addD(o.last, o.days));
const lbl = n =>
  n < 0
    ? `seit ${-n} ${-n == 1 ? 'Tag' : 'Tagen'} überfällig`
    : n === 0
      ? 'heute fällig'
      : `fällig in ${n} ${n == 1 ? 'Tag' : 'Tagen'}`;
const pct = o => Math.min(100, Math.max(0, Math.round((diff(o.last, today()) / o.days) * 100)));
const isDone = t =>
  t.freq === 'd' ? t.done === today() : t.freq === 'w' ? !!t.done && wk(t.done) === wk(today()) : !!t.done;
const FQ = { d: 'täglich', w: 'wöchentlich', o: 'einmalig' };
const dev = id => S.devices.find(x => x.id === id);
const empty = t => `<p class="empty">${t}</p>`;
const del = (fn, msg) => {
  const snap = JSON.stringify(S);
  fn();
  save();
  render();
  toast(msg || 'Gelöscht', () => {
    S = JSON.parse(snap);
    save();
    render();
  });
};
const nums = a => String(a).replace('.', ',');
const sw = (on, a, id, label) =>
  `<button class="sw" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-a="${a}" data-id="${id}"></button>`;
const chk = (on, a, id, label) =>
  `<button class="chk" role="checkbox" aria-checked="${on}" aria-label="${esc(label)}" data-a="${a}" data-id="${id}"><i>${ic('chk')}</i></button>`;
const delb = (a, id, l) =>
  `<button class="ib" data-a="${a}" data-id="${id}" aria-label="${esc(l)} löschen">${ic('trash')}</button>`;
