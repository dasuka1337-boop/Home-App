// Push-Erinnerungen für Forest Wohnung.
// Läuft per GitHub Actions (.github/workflows/reminders.yml) alle 15 Minuten.
// Liest den Haushalt aus Firebase, entscheidet, was fällig ist, und schickt Web-Push an die Handys.
//
// Umgebungsvariablen:
//   FIREBASE_URL       Adresse der Realtime Database
//   HOUSEHOLD_CODE     Haushalts-Code (Secret)
//   VAPID_PUBLIC_KEY   öffentlicher Schlüssel (steht auch in js/config.js)
//   VAPID_PRIVATE_KEY  privater Schlüssel (Secret)
//   TZ_NAME            Standard-Zeitzone (Europe/Zurich), falls ein Handy keine eigene meldet.
//                      Jedes Handy speichert seine Zeitzone beim Anmelden: Erinnerungen kommen in dessen Ortszeit.
//   MORNING_HOUR       Standard-Uhrzeit der Tagesübersicht (7), falls ein Handy nichts eingestellt hat
//   Pro Handy einstellbar (push/<id>.prefs): Vorlauf Termine, Übersicht morgens, Vorschau abends, Inhalte, Ruhezeit.
//   DRY_RUN=1          nichts senden, nur ausgeben
import webpush from 'web-push';

const env = process.env;
const need = ['FIREBASE_URL', 'HOUSEHOLD_CODE', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'];
const missing = need.filter(k => !env[k]);
if (missing.length) {
  console.log('Erinnerungen noch nicht eingerichtet, es fehlt: ' + missing.join(', '));
  process.exit(0);
}

const BASE = env.FIREBASE_URL.replace(/\/$/, '') + '/homes/' + encodeURIComponent(env.HOUSEHOLD_CODE);
const TZ = env.TZ_NAME || 'Europe/Zurich';
const MORNING = +(env.MORNING_HOUR || 7);
const DRY = env.DRY_RUN === '1';
webpush.setVapidDetails('mailto:noreply@example.com', env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

const D = s => new Date(s + 'T12:00:00Z');
const iso = d => d.toISOString().slice(0, 10);
const addD = (s, n) => {
  const d = D(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const wk = s => {
  const d = D(s);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return iso(d);
};
// n Monate weiter, am Monatsende begrenzt (wie in der App: 31.1. → 28./29.2.)
const addMon = (s, n) => {
  const [y, m, d] = s.split('-').map(Number),
    t = new Date(Date.UTC(y, m - 1 + n, 1)),
    last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return iso(t);
};
// k-tes Vorkommen eines Serientermins, immer vom Startdatum aus gerechnet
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
const validTz = z => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: z });
    return true;
  } catch {
    return false;
  }
};

// ---- Firebase ----
// Firebase ist selten kurz nicht erreichbar (z. B. Verbindungs-Timeout): bis zu 3 Versuche mit kurzer Pause
const fetchRetry = async (url, opt, n = 3) => {
  for (let i = 1; ; i++) {
    try {
      return await fetch(url, { ...opt, signal: AbortSignal.timeout(15000) });
    } catch (e) {
      if (i >= n) throw e;
      console.log(`Firebase nicht erreichbar (${e.cause?.code || e.name}), Versuch ${i + 1} …`);
      await new Promise(r => setTimeout(r, 3000 * i));
    }
  }
};
const get = async p => {
  const r = await fetchRetry(BASE + p + '.json');
  if (!r.ok) throw new Error('GET ' + p + ' ' + r.status);
  return r.json();
};
const parse = v => {
  try {
    return typeof v === 'string' ? JSON.parse(v) : v;
  } catch {
    return null;
  }
};
const coll = (tree, c) =>
  Object.values((tree || {})[c] || {})
    .map(parse)
    .filter(x => x && !x._d);

const tree = await get('/v2');
const subs = Object.entries((await get('/push')) || {})
  .map(([id, v]) => ({ id, ...parse(v) }))
  .filter(s => s.sub);
const sent = (await get('/pushlog')) || {};
if (!subs.length) {
  console.log('Keine Handys für Erinnerungen angemeldet.');
  process.exit(0);
}

const NOW = env.NOW ? new Date(env.NOW) : new Date();
const S = {
  events: coll(tree, 'events'),
  plants: coll(tree, 'plants'),
  maint: coll(tree, 'maint'),
  tasks: coll(tree, 'tasks'),
  members: coll(tree, 'members'),
};

// ---- Einstellungen pro Handy (Mehr → Erinnerungen anpassen); ohne Einstellungen wie bisher ----
const hm = t => {
  const [h, m] = String(t || '')
    .split(':')
    .map(Number);
  return isNaN(h) ? null : h * 60 + (m || 0);
};
const pad = n => String(n).padStart(2, '0');
const DEF = {
  ev: 1,
  lead: [60],
  am: 1,
  amT: pad(MORNING) + ':00',
  pm: 0,
  pmT: '20:00',
  inc: { ev: 1, tk: 1, pl: 1, wt: 1 },
  q: 0,
  qF: '22:00',
  qT: '07:00',
};
const prefsOf = s => {
  const p = s.prefs && typeof s.prefs === 'object' ? s.prefs : {};
  const lead = (Array.isArray(p.lead) ? p.lead : DEF.lead).map(Number).filter(n => n > 0 && n <= 1440);
  return { ...DEF, ...p, inc: { ...DEF.inc, ...(p.inc || {}) }, lead };
};
const inQuiet = (p, min) => {
  if (!p.q) return false;
  const f = hm(p.qF),
    t = hm(p.qT);
  if (f == null || t == null || f === t) return false;
  return f < t ? min >= f && min < t : min >= f || min < t;
};

// ---- Was ist fällig? (für ein Handy, in dessen Ortszeit) ----
function clock(tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(NOW)
      .map(p => [p.type, p.value]),
  );
  return {
    today: `${parts.year}-${parts.month}-${parts.day}`,
    min: +parts.hour * 60 + +parts.minute,
    label: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`,
  };
}

function dueFor(s, tz) {
  // Person inzwischen entfernt oder als gemeinsames Gerät eingetragen: wie ein Handy ohne Person behandeln
  if (s.member && !S.members.some(m => m.id === s.member && m.role !== 'geraet')) s = { ...s, member: '', name: '' };
  const { today: TODAY, min: MIN } = clock(tz);
  const P = prefsOf(s);
  const z = tz.replace(/[^A-Za-z0-9]/g, '_');
  const msgs = []; // { key, old?, title, body, url, tag }
  if (inQuiet(P, MIN)) return { today: TODAY, msgs, quiet: true };
  const TOMORROW = addD(TODAY, 1);
  const left = o => diff(TODAY, addD(o.last, o.days));
  const isDone = t =>
    t.freq === 'd' ? t.done === TODAY : t.freq === 'w' ? !!t.done && wk(t.done) === wk(TODAY) : !!t.done;
  const occursOn = (e, day) => {
    if (!e.rep) return e.date === day;
    let k = 0,
      d = e.date;
    while (d < day && k < 3000) d = occ(e.date, e.rep, ++k);
    return d === day;
  };
  const names = Object.fromEntries(S.members.map(m => [m.id, m.name]));
  // Termin „für“ eine Person: nur deren Handys (Handys ohne Person bekommen alles)
  const mine = e => !e.for || !s.member || e.for === s.member;
  const evList = day =>
    S.events
      .filter(e => mine(e) && occursOn(e, day))
      .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))
      .map(e => (e.time ? e.time + ' ' : '') + e.title);
  const myTasks = () => {
    const open = S.tasks.filter(t => !isDone(t) && t.as);
    if (s.member) return open.filter(t => t.as === s.member).map(t => t.title);
    return open.map(t => (names[t.as] ? names[t.as] + ': ' : '') + t.title);
  };

  // 1) Termine: zur Vorlaufzeit des Termins (falls dort festgelegt), sonst zur Vorlaufzeit des Handys.
  //    Kam die Zeit schon (z. B. Ruhezeit), nur die nächstliegende – keine Flut.
  //    Ganztägige Termine nur mit eigener Erinnerung, dann ab der Uhrzeit der Tagesübersicht gerechnet.
  const WD = day =>
    D(day).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  if (P.ev)
    for (const e of S.events) {
      if (!mine(e) || e.rem === 'off') continue;
      const own = +e.rem > 0 ? [Math.min(+e.rem, 10080)] : null,
        lead = own || P.lead,
        t = e.time ? hm(e.time) : own ? (hm(P.amT) ?? 420) : null;
      if (t == null || !lead.length) continue;
      const maxD = Math.ceil(Math.max(...lead) / 1440);
      for (let off = 0; off <= maxD; off++) {
        const day = addD(TODAY, off),
          at = off * 1440 + t;
        if (at <= MIN || !occursOn(e, day)) continue;
        // ohne eigene Erinnerung: „Am Vortag“ (1440) nur für morgige Termine
        const L = lead.filter(l => at - l <= MIN && (own || l < 1440 || off)).sort((a, b) => a - b)[0];
        if (!L) continue;
        const inMin = at - MIN,
          when = off === 0 ? 'Heute' : off === 1 ? 'Morgen' : WD(day);
        msgs.push({
          key: `ev-${e.id}-${day}-${L}`,
          old: L === 60 ? `ev-${e.id}-${day}-${z}` : '',
          title: !e.time
            ? `${when}: ${e.title}`
            : (inMin >= 720 || off > 1 ? when + ' um ' : 'Um ') + `${e.time} Uhr: ${e.title}`,
          body:
            e.note ||
            (!e.time
              ? 'Ganztägig'
              : inMin >= 720
                ? 'Termin'
                : inMin >= 90
                  ? `In etwa ${Math.round(inMin / 60)} Stunden`
                  : `In ${inMin} Minuten`),
          url: './#termine',
          tag: 'ev-' + e.id,
        });
      }
    }

  const name = s.member ? names[s.member] || s.name || '' : '';
  // 2) Tagesübersicht am Morgen
  const amT = hm(P.amT);
  if (P.am && amT != null && MIN >= amT) {
    const lines = [];
    const evs = P.inc.ev ? evList(TODAY) : [];
    const tasks = P.inc.tk ? myTasks() : [];
    const plants = P.inc.pl ? S.plants.filter(p => left(p) <= 0).map(p => p.name) : [];
    const maint = P.inc.wt ? S.maint.filter(m => left(m) <= 0).map(m => m.title) : [];
    if (evs.length) lines.push('📅 ' + evs.join(', '));
    if (tasks.length) lines.push((s.member ? '🧹 Du bist dran: ' : '🧹 Dran: ') + tasks.join(', '));
    if (plants.length) lines.push('🌿 Gießen: ' + plants.join(', '));
    if (maint.length) lines.push('🔧 Wartung: ' + maint.join(', '));
    if (lines.length)
      msgs.push({
        key: `morning-${TODAY}`,
        old: `morning-${TODAY}-${s.member || 'all'}-${z}`,
        title: name ? 'Guten Morgen, ' + name : 'Heute in der Wohnung',
        body: lines.join('\n'),
        url: './#uebersicht',
        tag: 'morning',
      });
  }

  // 3) Vorschau am Abend auf morgen
  const pmT = hm(P.pmT);
  if (P.pm && pmT != null && MIN >= pmT) {
    const lines = [];
    const evs = P.inc.ev ? evList(TOMORROW) : [];
    const tasks = P.inc.tk ? myTasks() : [];
    const plants = P.inc.pl ? S.plants.filter(p => left(p) <= 1).map(p => p.name) : [];
    const maint = P.inc.wt ? S.maint.filter(m => left(m) <= 1).map(m => m.title) : [];
    if (evs.length) lines.push('📅 Morgen: ' + evs.join(', '));
    if (tasks.length) lines.push('🧹 Noch offen: ' + tasks.join(', '));
    if (plants.length) lines.push('🌿 Gießen: ' + plants.join(', '));
    if (maint.length) lines.push('🔧 Wartung: ' + maint.join(', '));
    if (lines.length)
      msgs.push({
        key: `evening-${TODAY}`,
        title: name ? 'Vorschau auf morgen, ' + name : 'Morgen in der Wohnung',
        body: lines.join('\n'),
        url: './#uebersicht',
        tag: 'evening',
      });
  }
  return { today: TODAY, msgs };
}

// ---- Senden (jedes Handy einzeln, mit seinen Einstellungen) ----
const tzOf = s => (s.tz && validTz(s.tz) ? s.tz : TZ);
const log = {},
  gone = [],
  info = new Set();
let todoN = 0,
  TODAY = '';
for (const s of subs) {
  const tz = tzOf(s);
  info.add(clock(tz).label + ' (' + tz + ')');
  const r = dueFor(s, tz);
  TODAY = TODAY || r.today;
  if (r.quiet) console.log('Ruhezeit:', s.name || s.id);
  const sid = s.id.replace(/[^A-Za-z0-9_-]/g, '_');
  // „old“: Schlüssel aus Version ≤ 1.12 (pro Zeitzone) – damit nach dem Umstieg nichts doppelt kommt
  const todo = r.msgs.filter(m => !sent[m.key + '-' + sid] && !(m.old && sent[m.old]));
  todoN += todo.length;
  for (const m of todo) {
    const payload = JSON.stringify({ title: m.title, body: m.body, url: m.url, tag: m.tag });
    if (DRY) {
      console.log('[DRY]', s.name || s.id, '→', m.title, '|', m.body.replace(/\n/g, ' / '));
      continue;
    }
    try {
      await webpush.sendNotification(s.sub, payload, { TTL: 3600 });
      console.log('gesendet:', s.name || s.id, '→', m.title);
      log[m.key + '-' + sid] = r.today;
    } catch (e) {
      console.log('Fehler', s.name || s.id, e.statusCode || e.message);
      if (e.statusCode === 404 || e.statusCode === 410) {
        gone.push(s.id);
        break;
      }
      // sonst: vorübergehender Fehler, beim nächsten Lauf (15 Min.) nochmals versuchen
    }
  }
}
if (!TODAY) TODAY = iso(NOW);
// Protokoll schreiben, alte Einträge (älter als 7 Tage) entfernen, abgelaufene Abos löschen
for (const [k, d] of Object.entries(sent)) if (diff(d, TODAY) > 7) log[k] = null;
for (const id of gone) log['../push/' + id] = null;
if (!DRY && Object.keys(log).length) {
  const body = {};
  for (const [k, v] of Object.entries(log)) body[k.startsWith('../') ? k.slice(3) : 'pushlog/' + k] = v;
  const r = await fetchRetry(BASE + '.json', { method: 'PATCH', body: JSON.stringify(body) });
  if (!r.ok) console.log('Protokoll konnte nicht gespeichert werden:', r.status);
}
console.log(`${[...info].join(', ')} · ${subs.length} Handy(s) · ${todoN} neue Erinnerung(en)`);
