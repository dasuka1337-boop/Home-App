/* Forest Wohnung – Grundlagen: Helfer, Datum, Icons.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
const K = 'forestHome.v1',
  $ = s => document.querySelector(s);
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const uid = () => Math.random().toString(36).slice(2, 9);
/* ---- Datum ---- */
const D = s => new Date(s + 'T12:00:00'),
  iso = d =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date()),
  addD = (s, n) => {
    const d = D(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
/* n Monate weiter, am Monatsende begrenzt (31.1. + 1 Monat = 28./29.2., nicht 3.3.) */
const addMon = (s, n) => {
  const [y, m, d] = s.split('-').map(Number),
    t = new Date(y, m - 1 + n, 1),
    last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(d, last));
  return iso(t);
};
const wk = s => {
  const d = D(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};
const fmt = (s, o) => D(s).toLocaleDateString('de-DE', o || { day: 'numeric', month: 'long' });
// Kurzes „zuletzt“-Datum: heute / gestern / vorgestern / 8. Dez. (Jahr nur, wenn nicht dieses Jahr)
const ago = s => {
  const n = diff(s, today());
  if (n >= 0 && n < 3) return ['heute', 'gestern', 'vorgestern'][n];
  return fmt(s, { day: 'numeric', month: 'short', ...(s.slice(0, 4) !== today().slice(0, 4) && { year: 'numeric' }) });
};
const dayLbl = s => {
  const n = diff(today(), s);
  return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
};
const hm = () => new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
/* ---- Icons ---- */
const P = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  rc: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  wr: 'M14 7a4 4 0 105 5l-9 9a2 2 0 01-3-3l9-9',
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8',
  list: 'M4 6l2 2 3-3M12 7h8M4 14l2 2 3-3M12 15h8',
  screen: 'M3 5h18v11H3zM9 20h6M12 16v4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 4-6 8-6s8 2 8 6',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5',
  film: 'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4',
  power: 'M12 3v9M6.3 7.3a8 8 0 1 0 11.4 0',
  idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M5 12l7 7 7-7',
  stop: 'M7 7h10v10H7z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 00-4-10z',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  blind: 'M4 4h16M6 8h12M6 12h12M6 16h12M12 16v4',
  therm: 'M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0z',
  chk: 'M4 12l5 5L20 6',
  meal: 'M7 3v8M4 3v5a3 3 0 006 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  back: 'M15 5l-7 7 7 7',
  fwd: 'M9 5l7 7-7 7',
  bolt: 'M13 2L5 14h6l-1 8 8-12h-6z',
  clock: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18',
  drop: 'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z',
  info: 'M12 8h.01M11 12h1v5h1M3 12a9 9 0 1018 0 9 9 0 10-18 0',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z',
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
