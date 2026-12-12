/* Forest Wohnung – Mengen & Rezepttext: Zutaten lesen, auf Portionen umrechnen, Rezepte aus Text erkennen.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */

/* ---- Zutat lesen: "1,5 kg Kartoffeln" → { v: 1.5, v2: null, u: 'kg', n: 'Kartoffeln', q: '1,5 kg' } ---- */
const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const UNITS =
  /^(kg|g|mg|ml|cl|dl|l|EL|TL|Msp\.?|Prise[n]?|Dose[n]?|Bund|Pck\.?|Päckchen|Stk\.?|Stück|Becher|Tasse[n]?|Glas|Gläser|Scheibe[n]?|Zehe[n]?|Zweig[e]?|Handvoll|Liter|Gramm)(?=\s|$)/;
const num = t => {
  let m;
  if ((m = t.match(/^(\d+)\s+(\d+)\/(\d+)/))) return [+m[1] + m[2] / m[3], m[0]];
  if ((m = t.match(/^(\d+)\/(\d+)/))) return [m[1] / m[2], m[0]];
  if ((m = t.match(/^(\d+(?:[.,]\d+)?)\s*([½¼¾⅓⅔⅛])?/)))
    return [parseFloat(m[1].replace(',', '.')) + (m[2] ? FRAC[m[2]] : 0), m[0]];
  if ((m = t.match(/^[½¼¾⅓⅔⅛]/))) return [FRAC[m[0]], m[0]];
  return null;
};
const parseIng = s => {
  const t = String(s).trim();
  const a = num(t);
  if (!a) return { v: null, v2: null, u: '', n: t, q: '' };
  let rest = t.slice(a[1].length),
    v2 = null,
    m;
  if ((m = rest.match(/^\s*[-–]\s*/)) && num(rest.slice(m[0].length))) {
    const b = num(rest.slice(m[0].length));
    v2 = b[0];
    rest = rest.slice(m[0].length + b[1].length);
  }
  rest = rest.trim();
  let u = '';
  if ((m = rest.match(UNITS))) {
    u = m[1] === 'Liter' ? 'l' : m[1] === 'Gramm' ? 'g' : m[1];
    rest = rest.slice(m[0].length).trim();
  }
  return { v: a[0], v2, u, n: rest || t, q: t.slice(0, t.length - rest.length).trim() };
};

/* ---- Menge schön schreiben: Gramm auf runde Werte, Stück/EL auf ¼ bzw. ½ ---- */
const fmtNum = (x, quarters) => {
  const q = quarters ? Math.round(x * 4) / 4 : Math.round(x * 2) / 2,
    w = Math.floor(q),
    f = q - w,
    fr = f === 0.25 ? '¼' : f === 0.5 ? '½' : f === 0.75 ? '¾' : '';
  return (w || !fr ? String(w) : '') + fr;
};
const dec = x => String(Math.round(x * 10) / 10).replace('.', ',');
const fmtQ = (v, u) => {
  if (u === 'g' || u === 'ml') {
    if (v >= 1000) return fmtQ(v / 1000, u === 'g' ? 'kg' : 'l');
    const st = v >= 250 ? 25 : v >= 50 ? 10 : v >= 10 ? 5 : 1;
    return Math.max(st, Math.round(v / st) * st) + ' ' + u;
  }
  if (u === 'kg' || u === 'l')
    return v < 1
      ? fmtQ(v * 1000, u === 'kg' ? 'g' : 'ml')
      : String(v >= 3 ? Math.round(v * 10) / 10 : Math.round(v * 20) / 20).replace('.', ',') + ' ' + u;
  if (u === 'dl' || u === 'cl' || u === 'mg') return dec(v) + ' ' + u;
  return (v < 1 ? fmtNum(Math.max(0.25, v), true) : fmtNum(v, v < 3)) + (u ? ' ' + u : '');
};
/* Einzahl/Mehrzahl an die neue Menge anpassen: "1 Eier" → "1 Ei", "2 Zwiebel" → "2 Zwiebeln", "2 Dose" → "2 Dosen" */
const PL = [
  ['Ei', 'Eier'],
  ['Zwiebel', 'Zwiebeln'],
  ['Frühlingszwiebel', 'Frühlingszwiebeln'],
  ['Schalotte', 'Schalotten'],
  ['Karotte', 'Karotten'],
  ['Kartoffel', 'Kartoffeln'],
  ['Süsskartoffel', 'Süsskartoffeln'],
  ['Süßkartoffel', 'Süßkartoffeln'],
  ['Tomate', 'Tomaten'],
  ['Zitrone', 'Zitronen'],
  ['Limette', 'Limetten'],
  ['Orange', 'Orangen'],
  ['Gurke', 'Gurken'],
  ['Aubergine', 'Auberginen'],
  ['Avocado', 'Avocados'],
  ['Banane', 'Bananen'],
  ['Knoblauchzehe', 'Knoblauchzehen'],
  ['Zehe', 'Zehen'],
  ['Dose', 'Dosen'],
  ['Tasse', 'Tassen'],
  ['Scheibe', 'Scheiben'],
  ['Zweig', 'Zweige'],
  ['Prise', 'Prisen'],
  ['Pouletbrust', 'Pouletbrüste'],
  ['Hähnchenbrust', 'Hähnchenbrüste'],
  ['Lachsfilet', 'Lachsfilets'],
  ['Tortilla', 'Tortillas'],
];
const agree = (w, many) => {
  const x = PL.find(p => p[0] === w || p[1] === w);
  return x ? x[many ? 1 : 0] : w;
};
const agreeAll = (t, many) =>
  t.replace(/^(\S+)(\s+\S+)?/, (m, a, b) => agree(a, many) + (b ? ' ' + agree(b.trim(), many) : ''));
/* Für den Einkauf: Stückzahlen, Dosen, Bund … aufrunden (man kauft keine ¾ Zwiebel), Gewichte normal runden */
const COUNTU = /^(|Dose[n]?|Bund|Pck\.?|Päckchen|Stk\.?|Stück|Becher|Glas|Gläser|Tasse[n]?)$/;
const fmtShop = (v, u) => (COUNTU.test(u) ? Math.max(1, Math.ceil(v - 0.05)) + (u ? ' ' + u : '') : fmtQ(v, u));
/* Zutat auf Faktor f umrechnen (f = gewünschte / Original-Portionen). Ohne Zahl bleibt sie wie sie ist. */
const scaleIng = (s, f, shop) => {
  if (!f || (Math.abs(f - 1) < 0.001 && !shop)) return s;
  const p = parseIng(s);
  if (p.v === null) return s;
  const fq = shop ? fmtShop : fmtQ,
    v = p.v * f,
    q = p.v2 !== null && !shop ? fq(v, p.u).replace(/\s.*$/, '') + '–' + fq(p.v2 * f, p.u) : fq(v, p.u),
    many = p.v2 !== null || (shop ? Math.ceil(v - 0.05) : v) > 1;
  return agreeAll(q + ' ' + p.n, many);
};
const servOf = r => Math.max(1, +(r && r.serv) || 2);

/* ---- Zutaten-Zeilen: pro Zeile, oder mit Komma/Semikolon getrennt ("200 g Reis, 1 Zwiebel, Salz").
   "1,5 kg" bleibt ganz (kein Leerzeichen nach dem Komma); Zusätze wie ", fein gehackt" bleiben bei der Zutat. ---- */
const PREP =
  /^(fein|grob|klein|gross|groß|in\s|zum\s|nach\s|optional|etwas\s|frisch\s|ca\.|oder\s|z\.\s?B\.|ohne\s|mit\s|je\s|plus\s|à\s)/i;
const isPrep = s => !/^\d|^[½¼¾]/.test(s) && (PREP.test(s) || (/^[a-zäöü]/.test(s) && !/\s/.test(s)));
const cleanIng = s =>
  String(s)
    .replace(/\t/g, ' ')
    .replace(/^[\s\-–*•·▢☐□✓✔○●◦>]+/, '')
    .replace(/^(\d+(?:[.,]\d+)?|[½¼¾])(kg|g|mg|ml|cl|dl|l|EL|TL)\b/, '$1 $2')
    .replace(/\((n|s|e|en|er|nen)\)|\/(n|s|e|en)\b/g, '')
    .replace(/\s+([,.)])/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:]$/, '')
    .trim();
const ingLines = txt => {
  const out = [];
  let qty = ''; // Menge allein auf einer Zeile (z. B. aus Tabellen kopiert) → mit der nächsten Zeile verbinden
  String(txt || '')
    .split(/\n/)
    .forEach(l => {
      const line = cleanIng(l);
      if (!line) return;
      const p = parseIng(line);
      if (
        p.v !== null &&
        p.n === line &&
        /^[\d.,/½¼¾\s–-]+(kg|g|mg|ml|cl|dl|l|EL|TL|Msp|Prise|Dose|Bund|Pck|Stk|Stück|Becher|Tasse|Glas|Scheibe[n]?|Zehe[n]?|Zweig[e]?)?\.?$/.test(
          line,
        )
      ) {
        qty = line;
        return;
      }
      const segs = line.split(/\s*[;•·]\s*|,\s+(?![\d½¼¾]+\s*(?:cm|mm|%)\b)/);
      segs.forEach((seg, k) => {
        let x = cleanIng(seg);
        if (!x) return;
        if (k === 0 && qty) {
          x = qty + ' ' + x;
          qty = '';
        }
        if (out.length && k > 0 && isPrep(x)) out[out.length - 1] += ', ' + x;
        else out.push(x);
      });
    });
  if (qty) out.push(qty);
  return out;
};
const stepLines = txt =>
  String(txt || '')
    .split(/\n/)
    .map(l =>
      l
        .replace(/\t/g, ' ')
        .replace(/^\s*(schritt\s*)?\d{1,2}\s*[.):]\s*/i, '')
        .replace(/^[\s\-–*•·]+/, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(l => l && !/^(schritt\s*)?\d{1,2}[.):]?$/i.test(l));

/* ---- Rezept aus Fliesstext erkennen (z. B. von einer Webseite oder aus WhatsApp kopiert) ---- */
const H_ING =
  /^(zutaten|ingredients|einkaufsliste|du brauchst|das brauchst du|was du brauchst|für den teig|für die sauce|für die füllung|für das dressing)\b/i;
const H_STEP =
  /^(zubereitung|anleitung|so geht'?s|so wird'?s gemacht|schritte|arbeitsschritte|instructions|method|directions|preparation|vorgehen|kochanleitung|und so geht'?s)\b/i;
const META =
  /(portion|personen|servings|\bmin\b|min\.|minuten|stunde|\bstd\b|kcal|kalorien|schwierigkeit|arbeitszeit|kochzeit|backzeit|gesamtzeit|ruhezeit|zubereitungszeit|vorbereitungszeit|bewertung|sterne|rezept drucken|merken|teilen)/i;
/* reine Info-Zeilen ("Zubereitung: 30 Min.", "Für 4 Personen", "4,6 (312)") – gehören weder zu Zutaten noch Schritten */
const META_LINE =
  /^((ca\.\s*)?(zubereitung|zubereitungszeit|arbeitszeit|kochzeit|backzeit|koch-\/backzeit|gesamtzeit|ruhezeit|vorbereitung|vorbereitungszeit|garzeit|wartezeit|portionen?|personen|menge|schwierigkeit|schwierigkeitsgrad|kalorien|kcal|brennwert|nährwerte|dauer|zeit|bewertung)\b[^!?]{0,40}|(für\s+)?\d+\s*(portionen?|personen|pers\.?)|(ca\.\s*)?\d+\s*(min\.?|minuten|std\.?|stunden?)|\d+([.,]\d)?\s*\(\d+\)|einfach|normal|mittel|schwer|pfiffig|simpel)$/i;
const TIME_INFO =
  /(arbeitszeit|zubereitungszeit|zubereitung|vorbereitungszeit|vorbereitung|koch-?\/?\s*(?:back)?zeit|backzeit|kochzeit|garzeit|ruhezeit|gesamtzeit|wartezeit)\s*:?\s*(ca\.\s*)?\d+([.,]\d+)?\s*(min\.?|minuten|std\.?|stunden?|h)\b\.?(\s*\d+\s*(min\.?|minuten)\b\.?)?/gi;
const isInfo = l =>
  META_LINE.test(l) || (l.search(TIME_INFO) >= 0 && !l.replace(TIME_INFO, '').replace(/[\s,;|·•/-]+/g, ''));
const looksIng = l =>
  l.length <= 70 &&
  !/[.!?]$/.test(l) &&
  (!!num(l) ||
    /^(salz|pfeffer|öl|olivenöl|butter|zucker|wasser|etwas|prise|mehl|zitrone|knoblauch|zwiebel)\b/i.test(l));
const looksStep = l => l.length > 80 || /[.!?]$/.test(l);
const sentences = t =>
  t
    .split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9])/)
    .map(x => x.trim())
    .filter(Boolean);
/* Dauer in Minuten aus "1 Stunde 20 Minuten", "1 Std. 20 Min.", "1h20", "1,5 Stunden", "45 Min" */
const dur = t => {
  const m = String(t).match(
    /(\d+(?:[.,]\d+)?)\s*(std\.?|stunden?|h)\b\.?\s*(?:(\d+)\s*(min|minuten)?\.?)?|(\d+)\s*(min\.?|minuten)\b/i,
  );
  if (!m) return 0;
  return m[1] ? Math.round(parseFloat(m[1].replace(',', '.')) * 60 + (+m[3] || 0)) : +m[5];
};
const findDur = (raw, re) => {
  const m = raw.match(re);
  return m ? dur(raw.slice(m.index + m[0].length, m.index + m[0].length + 40)) : 0;
};
const parseRecipeText = txt => {
  const raw = String(txt || '')
    .replace(/\r/g, '')
    .replace(/ /g, ' ')
    .replace(/\t/g, ' ');
  let lines = raw
    .split('\n')
    .map(l =>
      l
        .replace(/\s+/g, ' ')
        .replace(/^[\-–*•·▢☐□✓✔○●◦>]+\s*/, '')
        .trim(),
    )
    .filter(Boolean);
  const res = { name: '', serv: 0, mins: 0, ing: [], steps: [], tags: [] };
  // Portionen
  const sv =
    raw.match(/(\d+)\s*(portionen|portion|personen|pers\.|servings|esser)\b/i) ||
    raw.match(/(?:portionen|personen|portion|menge)\s*:?\s*(\d+)\b/i) ||
    raw.match(/\bfür\s+(\d+)\s*(?:$|\n|:|personen|portionen|leute)/im);
  if (sv && +sv[1] >= 1 && +sv[1] <= 24) res.serv = +sv[1];
  // Zeit: Gesamtzeit, sonst Arbeits- + Koch-/Backzeit, sonst Angabe vor der Anleitung, sonst aus den Schritten schätzen
  res.mins = findDur(raw, /gesamtzeit|gesamt\b|total\s*time|gesamt-?dauer/i);
  if (!res.mins) {
    const a = findDur(raw, /arbeitszeit|zubereitungszeit|vorbereitungszeit|vorbereitung:|aktive zeit|zubereitung:/i),
      b = findDur(raw, /koch-?\/?\s*(?:back)?zeit|backzeit|garzeit|kochzeit/i);
    res.mins = a + b;
  }
  const stepAt = lines.findIndex(l => H_STEP.test(l) && !dur(l));
  if (!res.mins)
    res.mins = dur(
      lines
        .slice(0, stepAt < 0 ? lines.length : stepAt)
        .filter(isInfo)
        .join(' '),
    );
  if (res.mins > 600) res.mins = 0;
  // WhatsApp-Stil "Name: Zutaten … . Schritte …" auf einer Zeile → in Name und Sätze aufteilen
  if (lines.length && !lines.some(l => H_ING.test(l) || H_STEP.test(l))) {
    const m = lines[0].match(/^([^:\d]{3,60}):\s*(.+)$/);
    if (m) {
      res.name = m[1].trim();
      lines[0] = m[2];
    }
    lines = lines.flatMap(l => (l.length > 80 && /[.!?]\s/.test(l) ? sentences(l) : [l]));
  }
  let mode = '',
    hadHead = false;
  let ingRaw = [],
    stepRaw = [];
  const head = () => {
    if (!hadHead) {
      hadHead = true;
      ingRaw = []; // was vor der ersten Überschrift stand (Bewertungen, Werbung …), ist kein Rezeptinhalt
      stepRaw = [];
    }
  };
  lines.forEach(l => {
    if (H_ING.test(l) && l.length < 60) {
      mode = 'ing';
      head();
      const rest = l.replace(H_ING, '').replace(/^[^A-Za-zÄÖÜäöü0-9½¼¾]+/, '');
      if (rest && !META.test(rest)) ingRaw.push(rest);
      return;
    }
    if (H_STEP.test(l) && l.length < 80 && !dur(l)) {
      mode = 'step';
      head();
      const rest = l.replace(H_STEP, '').replace(/^[^A-Za-zÄÖÜäöü0-9]+/, '');
      if (rest && !(META.test(rest) && rest.length < 80)) stepRaw.push(rest);
      return;
    }
    if (isInfo(l)) return;
    if (!res.name && !mode && !num(l) && l.length <= 80 && !looksStep(l) && !META.test(l)) {
      res.name = l.replace(/^rezept:?\s*/i, '');
      return;
    }
    if (mode === 'ing') {
      if (looksStep(l) && !num(l) && ingRaw.length) {
        mode = 'step';
        stepRaw.push(l);
      } else ingRaw.push(l);
    } else if (mode === 'step') stepRaw.push(l);
    else if (!hadHead) {
      // ohne Überschriften: kurze Zeilen mit Menge oder Komma-Listen = Zutaten, Sätze und nummerierte Zeilen = Schritte
      if (
        !stepRaw.length &&
        !/^\d{1,2}[.)]\s+[A-ZÄÖÜ]/.test(l) &&
        (looksIng(l) || (l.split(',').length > 2 && /\d/.test(l)) || (!looksStep(l) && l.length < 50))
      )
        ingRaw.push(l.replace(/[.]$/, ''));
      else stepRaw.push(l);
    }
  });
  res.ing = ingLines(ingRaw.join('\n'));
  let st = stepLines(stepRaw.join('\n'));
  // Zeilenumbrüche mitten im Satz (aus Webseiten kopiert) wieder zusammenfügen
  st = st.reduce((a, l) => {
    if (a.length && !/[.!?:)]$/.test(a[a.length - 1]) && /^[a-zäöü(]/.test(l)) a[a.length - 1] += ' ' + l;
    else a.push(l);
    return a;
  }, []);
  // ein einziger langer Absatz → in Sätze teilen
  if (st.length === 1 && st[0].length > 160) st = sentences(st[0]);
  res.steps = st;
  // keine Zeitangabe: aus den Schritten schätzen (Summe der genannten Zeiten + 10 Min. Vorbereitung)
  if (!res.mins) {
    const t = st.reduce(
      (a, l) => a + [...l.matchAll(/(\d+)\s*(min\.?|minuten)\b/gi)].reduce((x, m) => x + +m[1], 0),
      0,
    );
    if (t) res.mins = Math.min(240, Math.round((t + 10) / 5) * 5);
  }
  res.tags = guessTags(res.ing.join(' ') + ' ' + res.name);
  return res;
};
/* Merkmale aus den Zutaten raten – im Formular sichtbar und korrigierbar */
const TAGW = {
  huhn: /hähnchen|hühner|huhn|poulet|chicken|pute|truthahn/i,
  speck: /speck|bacon|pancetta|guanciale|lardons/i,
  rind: /rind(?!e)|beef|kalb|hackfleisch|siedfleisch|entrecôte|tatar/i,
  schwein:
    /schwein|schinken|salami|chorizo|bratwurst|cervelat|wienerli|kassler|(?<!lamm)kotelett|prosciutto|mortadella/i,
  lamm: /lamm/i,
  fisch:
    /lachs|fisch|thunfisch|kabeljau|dorsch|forelle|saibling|egli|zander|sardelle|sardine|makrele|pangasius|seelachs|felchen/i,
  meer: /garnele|crevette|scampi|muschel|tintenfisch|calamar|krabbe|shrimp|hummer|meeresfrüchte/i,
  scharf: /chili|sambal|cayenne|sriracha|jalape|harissa|peperoncino|tabasco|scharf/i,
  laktose:
    /(?<!kokos|hafer|mandel|soja|reis|cashew)milch|(?<!kokos)rahm|sahne|käse|(?<!erdnuss|mandel|cashew)butter|joghurt|jogurt|quark|parmesan|mozzarella|feta|mascarpone|crème|creme fraîche|ricotta|gruyère|greyerzer|emmentaler|raclette|burrata|halloumi/i,
  gluten:
    /mehl|(?<!reis|glas|soba)nudel|spaghetti|pasta|penne|brot|teig|couscous|bulgur|paniermehl|weizen|dinkel|gerste|lasagne|(?<!mais)tortilla|wrap|pizza|gnocchi|spätzli|spätzle|bier|sojasauce/i,
  nuss: /(?<!muskat|kokos)nuss|(?<!muskat|kokos)nüsse|mandel|cashew|pinienkern|pistazie|pekan|macadamia/i,
};
const guessTags = t => Object.keys(TAGW).filter(k => TAGW[k].test(t));
