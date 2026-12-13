/* Forest Wohnung – Erinnerungen anpassen (pro Handy): Termine, Morgen-Übersicht, Abend-Vorschau, Ruhezeit.
   Gespeichert über HomePush.setPrefs → im Haushalt beim Abo dieses Handys; verschickt von scripts/remind.mjs. */
const LEADS = [
  [15, '15 Min.'],
  [30, '30 Min.'],
  [60, '1 Std.'],
  [120, '2 Std.'],
  [1440, 'Am Vortag'],
];
const INC = [
  ['ev', '📅 Termine'],
  ['tk', '🧹 Meine Aufgaben'],
  ['pl', '🌿 Gießen'],
  ['wt', '🔧 Wartung'],
];
const times = (from, to) => {
  const r = [];
  for (let m = from * 60; m <= to * 60; m += 30)
    r.push(String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  return r;
};
const tSel = (k, v, L) =>
  `<select class="rsel" data-rp="${k}" aria-label="Uhrzeit">${(L.includes(v) ? L : L.concat(v).sort())
    .map(t => `<option value="${t}"${t === v ? ' selected' : ''}>${t}</option>`)
    .join('')}</select>`;
const leadTxt = l => {
  const x = LEADS.find(a => a[0] === l);
  return l === 1440 ? 'am Vortag' : x ? x[1] + ' vorher' : l + ' Min. vorher';
};
/* Kurzfassung für die Einstellungen */
const remSum = () => {
  const p = HomePush.prefs(),
    a = [];
  if (p.ev && p.lead.length)
    a.push(
      'Termine ' +
        p.lead
          .slice()
          .sort((x, y) => y - x)
          .map(leadTxt)
          .join(' + '),
    );
  if (p.am) a.push('Übersicht ' + p.amT);
  if (p.pm) a.push('Vorschau ' + p.pmT);
  if (p.q) a.push('Ruhe ' + p.qF + '–' + p.qT);
  return a.length ? a.join(' · ') : 'Alles aus – es kommen keine Erinnerungen';
};
const remHtml = () => {
  const p = HomePush.prefs(),
    off = v => (v ? '' : ' style="opacity:.45;pointer-events:none"');
  return `<p class="mut" style="margin-top:0">Gilt nur für dieses Handy. Erinnerungen können bis zu 15 Minuten später kommen.</p>
<div class="day">Termine</div><div class="it"><span class="grow"><b>Vor Terminen erinnern</b><div class="mut">Für Termine mit Uhrzeit</div></span>${sw(!!p.ev, 'rpt', 'ev', 'Vor Terminen erinnern')}</div>
<div class="chips wrap" style="gap:8px;margin-top:8px"${off(p.ev)}>${LEADS.map(l => `<button class="chip sm" aria-pressed="${p.lead.includes(l[0])}" data-a="rpl" data-id="${l[0]}">${l[1]}</button>`).join('')}</div>
<p class="mut">Mehrere möglich, z. B. am Vortag und 1 Std. vorher.</p>
<div class="day">Übersicht</div><div class="it"><span class="grow"><b>Tagesübersicht</b><div class="mut">Was heute ansteht</div></span>${tSel('amT', p.amT, times(0, 23.5))}${sw(!!p.am, 'rpt', 'am', 'Tagesübersicht am Morgen')}</div>
<div class="day">Vorschau</div><div class="it"><span class="grow"><b>Vorschau auf morgen</b><div class="mut">Termine, Gießen und Wartung für morgen</div></span>${tSel('pmT', p.pmT, times(0, 23.5))}${sw(!!p.pm, 'rpt', 'pm', 'Vorschau am Abend')}</div>
<div class="day">Was soll drin sein</div><div class="chips wrap" style="gap:8px"${off(p.am || p.pm)}>${INC.map(i => `<button class="chip sm" aria-pressed="${!!p.inc[i[0]]}" data-a="rpi" data-id="${i[0]}">${i[1]}</button>`).join('')}</div>
<div class="day">Ruhezeit</div><div class="it"><span class="grow"><b>Nicht stören</b><div class="mut">Was in der Zeit fällig wird, kommt danach</div></span>${sw(!!p.q, 'rpt', 'q', 'Ruhezeit')}</div>
<div class="row" style="gap:8px;align-items:center;margin-top:8px"${off(p.q)}><span class="mut">von</span>${tSel('qF', p.qF, times(0, 23.5))}<span class="mut">bis</span>${tSel('qT', p.qT, times(0, 23.5))}</div>`;
};
const remSheet = () => openSheet('⏰ Erinnerungen anpassen', `<div id="remp">${remHtml()}</div>`, 1);
// Änderung speichern, Blatt an Ort und Stelle neu füllen (Scrollposition bleibt)
const remSet = f => {
  const p = HomePush.prefs();
  f(p);
  HomePush.setPrefs(p).then(ok => ok || toast('Konnte nicht gespeichert werden – bitte Verbindung prüfen'));
  const b = $('#remp');
  if (b) b.innerHTML = remHtml();
};
const RA = {
  remset() {
    remSheet();
  },
  rpt(el) {
    const k = el.dataset.id;
    remSet(p => {
      p[k] = p[k] ? 0 : 1;
      if (k === 'ev' && p.ev && !p.lead.length) p.lead = [60];
    });
  },
  rpl(el) {
    const l = +el.dataset.id;
    remSet(p => {
      p.lead = p.lead.includes(l) ? p.lead.filter(x => x !== l) : p.lead.concat(l);
      if (!p.lead.length) p.ev = 0;
    });
  },
  rpi(el) {
    remSet(p => (p.inc[el.dataset.id] = p.inc[el.dataset.id] ? 0 : 1));
  },
};
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-rp]');
  if (!s) return;
  hap('select');
  remSet(p => (p[s.dataset.rp] = s.value));
});
Object.assign(A, RA);
