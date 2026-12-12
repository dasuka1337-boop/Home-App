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
//   MORNING_HOUR       ab wann die Tageszusammenfassung kommt (Standard 7)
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
const get = async p => {
  const r = await fetch(BASE + p + '.json');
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

// ---- Was ist fällig? (pro Zeitzone, in deren Ortszeit) ----
function dueFor(tz) {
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
  const TODAY = `${parts.year}-${parts.month}-${parts.day}`;
  const MIN = +parts.hour * 60 + +parts.minute;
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
  const occursToday = e => occursOn(e, TODAY);
  const TOMORROW = addD(TODAY, 1);
  const msgs = []; // { key, member|null, title, body, url, tag }
  const hm = t => {
    const [h, m] = (t || '').split(':').map(Number);
    return isNaN(h) ? null : h * 60 + (m || 0);
  };

  // 1) Termine: 60 Minuten vorher (für Termine kurz nach Mitternacht schon am Vorabend)
  for (const e of S.events) {
    const t = hm(e.time);
    if (t == null) continue;
    const day =
      MIN >= t - 60 && MIN < t && occursToday(e)
        ? TODAY
        : t < 60 && MIN >= t + 1380 && occursOn(e, TOMORROW)
          ? TOMORROW
          : '';
    if (day)
      msgs.push({
        key: `ev-${e.id}-${day}`,
        member: null,
        title: `Um ${e.time} Uhr: ${e.title}`,
        body: e.note || 'Termin in Kürze',
        url: './#termine',
        tag: 'ev-' + e.id,
      });
  }

  // 2) Tageszusammenfassung am Morgen, pro Person
  if (MIN >= MORNING * 60) {
    const plants = S.plants.filter(p => left(p) <= 0).map(p => p.name);
    const maint = S.maint.filter(m => left(m) <= 0).map(m => m.title);
    const evs = S.events
      .filter(occursToday)
      .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))
      .map(e => (e.time ? e.time + ' ' : '') + e.title);
    const people = S.members.length ? S.members : [{ id: '', name: '' }];
    for (const m of people) {
      const tasks = S.tasks.filter(t => !isDone(t) && t.as && t.as === m.id).map(t => t.title);
      const lines = [];
      if (evs.length) lines.push('📅 ' + evs.join(', '));
      if (tasks.length) lines.push('🧹 Du bist dran: ' + tasks.join(', '));
      if (plants.length) lines.push('🌿 Gießen: ' + plants.join(', '));
      if (maint.length) lines.push('🔧 Wartung: ' + maint.join(', '));
      if (lines.length)
        msgs.push({
          key: `morning-${TODAY}-${m.id || 'all'}`,
          member: m.id || null,
          title: m.name ? 'Guten Morgen, ' + m.name : 'Heute in der Wohnung',
          body: lines.join('\n'),
          url: './#uebersicht',
          tag: 'morning',
        });
    }
  }
  const z = tz.replace(/[^A-Za-z0-9]/g, '_');
  return {
    today: TODAY,
    label: `${TODAY} ${parts.hour}:${parts.minute}`,
    msgs: msgs.map(m => Object.assign(m, { key: m.key + '-' + z })),
  };
}

// ---- Senden ----
const tzOf = s => (s.tz && validTz(s.tz) ? s.tz : TZ);
const log = {},
  gone = [],
  info = [];
let todoN = 0,
  TODAY = '';
for (const tz of [...new Set(subs.map(tzOf))]) {
  const r = dueFor(tz);
  TODAY = TODAY || r.today;
  info.push(r.label + ' (' + tz + ')');
  const todo = r.msgs.filter(m => !sent[m.key]);
  todoN += todo.length;
  for (const m of todo) {
    const targets = subs.filter(s => tzOf(s) === tz && (!m.member || !s.member || s.member === m.member));
    let ok = false,
      retry = false;
    for (const s of targets) {
      const payload = JSON.stringify({ title: m.title, body: m.body, url: m.url, tag: m.tag });
      if (DRY) {
        console.log('[DRY]', s.name || s.id, '→', m.title, '|', m.body.replace(/\n/g, ' / '));
        continue;
      }
      try {
        await webpush.sendNotification(s.sub, payload, { TTL: 3600 });
        console.log('gesendet:', s.name || s.id, '→', m.title);
        ok = true;
      } catch (e) {
        console.log('Fehler', s.name || s.id, e.statusCode || e.message);
        if (e.statusCode === 404 || e.statusCode === 410) gone.push(s.id);
        else retry = true; // vorübergehender Fehler: beim nächsten Lauf (15 Min.) nochmals versuchen
      }
    }
    if (ok || !retry) log[m.key] = r.today;
  }
}
if (!TODAY) TODAY = iso(NOW);
// Protokoll schreiben, alte Einträge (älter als 7 Tage) entfernen, abgelaufene Abos löschen
for (const [k, d] of Object.entries(sent)) if (diff(d, TODAY) > 7) log[k] = null;
for (const id of gone) log['../push/' + id] = null;
if (!DRY && Object.keys(log).length) {
  const body = {};
  for (const [k, v] of Object.entries(log)) body[k.startsWith('../') ? k.slice(3) : 'pushlog/' + k] = v;
  const r = await fetch(BASE + '.json', { method: 'PATCH', body: JSON.stringify(body) });
  if (!r.ok) console.log('Protokoll konnte nicht gespeichert werden:', r.status);
}
console.log(`${info.join(', ')} · ${subs.length} Handy(s) · ${todoN} neue Erinnerung(en)`);
