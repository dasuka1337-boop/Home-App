/* Forest Wohnung – Essen: Wochenplan, Rezepte, Vorlieben, Auto-Planer.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
/* ==== Essen: Wochenplan, Rezepte, Vorlieben ==== */
const TAGS = [
  ['huhn', 'Hähnchen', '🐔'],
  ['speck', 'Speck', '🥓'],
  ['rind', 'Rind', '🐄'],
  ['schwein', 'Schwein', '🐖'],
  ['lamm', 'Lamm', '🐑'],
  ['fisch', 'Fisch', '🐟'],
  ['meer', 'Meeresfrüchte', '🦐'],
  ['veggie', 'Vegetarisch', '🥦'],
  ['scharf', 'Scharf', '🌶️'],
  ['laktose', 'Milchprodukte', '🧀'],
  ['gluten', 'Gluten', '🌾'],
  ['nuss', 'Nüsse', '🥜'],
];
// Filter „Pizza“ (Pizzaofen): nach Namen, damit auch eigene/importierte Rezepte passen
const PIZZA = /pizza|calzone|flammkuchen|focaccia/;
const tagE = t => (TAGS.find(x => x[0] === t) || [])[2] || '';
/* Rezeptsuche: Wortteile überall, ohne Gross/klein und Akzente („rosti“ findet „Rösti“).
   Mehrere Wörter müssen alle vorkommen. Ab 3 Zeichen zählen auch Zutaten, Merkmale und Region. */
const fold = s =>
  String(s || '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const rWords = q => fold(q).split(/\s+/).filter(Boolean);
const rMore = r =>
  fold(
    [
      ...(r.ing || []),
      ...(r.tags || []).map(t => (TAGS.find(x => x[0] === t) || [])[1] || ''),
      (REG.find(x => x[0] === r.region) || [])[1] || '',
    ].join(' | '),
  );
// 2 = alle Wörter im Namen, 1 = gefunden (auch über Zutaten), 0 = kein Treffer
const rHit = (name, more, ws) =>
  !ws.length || ws.every(w => name.includes(w))
    ? 2
    : ws.every(w => name.includes(w) || (w.length > 2 && more.includes(w)))
      ? 1
      : 0;
const RSEED = (window.RECIPES || []).map(r => ({
  id: r[0],
  name: r[1],
  emoji: r[2],
  tags: r[3],
  mins: r[4],
  health: r[5],
  ing: r[6],
  steps: r[7] || [],
  region: r[8] || 'int',
  season: r[9] || [],
  serv: (window.RECIPE_SERV || {})[r[0]] || 2,
}));
const SEAS = { fr: '🌱 Frühling', so: '☀️ Sommer', he: '🍂 Herbst', wi: '❄️ Winter' };
const curSeason = () => {
  const m = new Date().getMonth();
  return m < 2 || m === 11 ? 'wi' : m < 5 ? 'fr' : m < 8 ? 'so' : 'he';
};
const inSeason = r => !(r.season || []).length || r.season.includes(curSeason());
const seasE = r => (r.season || []).map(k => SEAS[k].split(' ')[0]).join('');
const REG = [
  ['ch', '🇨🇭 Schweiz'],
  ['de', '🇩🇪 Deutschland & Österreich'],
  ['it', '🇮🇹 Italien'],
  ['med', '🫒 Mittelmeer & Orient'],
  ['asia', '🥢 Asien'],
  ['ind', '🇮🇳 Indien'],
  ['lat', '🌮 Lateinamerika'],
  ['int', '🥗 International'],
];
const regL = k => (REG.find(x => x[0] === k) || [])[1] || '';
const rateOf = (r, id) => (r.rate || {})[id] | 0;
let RREG = '';
let ETAB = 'plan',
  EWEEK = 0,
  RFOR = 'any',
  RQ = '',
  RFIL = '';
/* Personen im Haushalt. Gemeinsame Geräte (Rolle „geraet“, z. B. Wanddisplay) zählen nirgends mit:
   nicht beim Essen, nicht im Putzplan, nicht bei „Für wen“. Alle Einträge: S.members. */
const isDev = m => !!m && m.role === 'geraet';
const mem = () => (S.members || []).filter(m => !isDev(m));
const beide = () => (mem().length > 2 ? 'alle' : 'beide');
// Farbe des Namens-Kreises: selbst gewählt, sonst nach Reihenfolge
const avc = m =>
  m.col >= 0 && m.col < 8
    ? +m.col
    : Math.max(
        0,
        mem().findIndex(x => x.id === m.id),
      ) % 4;
const INGS = [
  ['paprika', 'Paprika', 'paprika(?!pulver)|peperoni'],
  ['zucchini', 'Zucchini'],
  ['aubergine', 'Aubergine'],
  ['pilze', 'Pilze', 'champignon|pilz'],
  ['zwiebel', 'Zwiebeln', 'zwiebel'],
  ['knoblauch', 'Knoblauch'],
  ['brokkoli', 'Brokkoli'],
  ['blumenkohl', 'Blumenkohl'],
  ['spinat', 'Spinat'],
  ['tomate', 'Tomaten (alle)', 'tomate|pelati|passata'],
  ['tomroh', 'Tomaten roh'],
  ['tomkoch', 'Tomaten gekocht & Sauce'],
  ['karotte', 'Karotten', 'karotte|möhre|rüebli'],
  ['erbsen', 'Erbsen', '(^|\\s)erbse'],
  ['mais', 'Mais', '(^|\\s)mais'],
  ['bohnen', 'Bohnen', 'bohne'],
  ['linsen', 'Linsen', 'linse'],
  ['kichererbsen', 'Kichererbsen', 'kichererbse'],
  ['avocado', 'Avocado'],
  ['gurke', 'Gurke'],
  ['sellerie', 'Sellerie'],
  ['lauch', 'Lauch', '(^|[\\s-])lauch|porree'],
  ['kohl', 'Kohl', 'kohl(?!rabi)'],
  ['spargel', 'Spargel'],
  ['suesskart', 'Süsskartoffel', 'süßkartoffel|süsskartoffel'],
  ['oliven', 'Oliven', 'olive(?!nöl)'],
  ['koriander', 'Koriander'],
  ['kokos', 'Kokos'],
  ['ei', 'Eier', '(^|\\s)(ei|eier)(\\s|$)'],
  ['ingwer', 'Ingwer'],
  ['chili', 'Chili', 'chili'],
  // Fisch & Meeresfrüchte einzeln (eigener Abschnitt in den Vorlieben)
  ['lachs', 'Lachs', '(?<!see)lachs(?!forelle)'],
  ['thunfisch', 'Thunfisch', 'thunfisch|thon'],
  [
    'weissfisch',
    'Weisser Fisch',
    'kabeljau|dorsch|zander|egli|seelachs|felchen|wei(ss|ß)fisch|weisse fisch|dorade|wolfsbarsch|pangasius|tilapia|barsch|scholle|forelle|fischfilet',
  ],
  ['crevetten', 'Crevetten', 'crevett|krevett|garnele|shrimp|scampi'],
  ['muscheln', 'Muscheln', 'muschel|vongole'],
  ['tintenfisch', 'Tintenfisch', 'tintenfisch|calamar|oktopus|pulpo|sepia'],
];
const FISHI = ['lachs', 'thunfisch', 'weissfisch', 'crevetten', 'muscheln', 'tintenfisch'];
/* Tomaten roh oder gekocht: Dose, passiert, Sauce, Mark = gekocht. Frische Tomaten gelten als gekocht, wenn
   ein Schritt mit Tomaten sie brät, köchelt oder backt – oder später alles in den Ofen kommt. */
const TOMP = /dose[n]? (gehackte )?tomate|gehackte tomate|passiert|tomatensauce|tomatenmark|tomatenpür|pelati|passata/i,
  TOMF = /tomate/i,
  TOMC = /mitbrat|köchel|kochen|schmor|dünst|garen|backen|zugeben|einrühren|in eine form/i;
const tomCooked = r => {
  const st = r.steps || [],
    i = st.findIndex(x => /tomat/i.test(x)),
    t = st.filter(x => /tomat/i.test(x));
  if (t.some(x => TOMC.test(x) && !/servier/i.test(x))) return true;
  return st.slice(Math.max(0, i)).some(x => /backen|ofen\b|im ofen|gratinier/i.test(x)) && !/salat/i.test(r.name);
};
const tomOf = r => {
  const ing = r.ing || [],
    proc = ing.some(x => TOMP.test(x)),
    fresh = ing.some(x => TOMF.test(x) && !TOMP.test(x));
  return { roh: fresh && !tomCooked(r), koch: proc || (fresh && tomCooked(r)) };
};
const ingRx = w => {
  const d = INGS.find(x => x[0] === w);
  try {
    return new RegExp(d ? d[2] || d[0] : w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  } catch (e) {
    return /^$/;
  }
};
// Welche Zutatenzeile im Rezept markieren? (bei Tomaten je nach roh/gekocht)
const ingLineRx = (r, w) =>
  w === 'tomkoch'
    ? (r.ing || []).some(x => TOMP.test(x))
      ? TOMP
      : TOMF
    : w === 'tomroh'
      ? { test: x => TOMF.test(x) && !TOMP.test(x) }
      : ingRx(w);
const ingHit = (r, w) => {
  if (w === 'tomroh' || w === 'tomkoch') return tomOf(r)[w === 'tomroh' ? 'roh' : 'koch'];
  const x = ingRx(w);
  return (r.ing || []).some(s => x.test(splitIng(s).n));
};
// Abgewählte Zutaten einer Person, die im Rezept vorkommen
const swapsOf = (r, m) => (m && m.noi ? m.noi.filter(w => ingHit(r, w)) : []);
const ingL = w => (INGS.find(x => x[0] === w) || [0, w])[1];
/* Passt ein Rezept? Abgewählte Fleischsorten, Merkmale und No-Go-Zutaten blenden es aus. Bei Zutaten
   „lieber nicht“ reicht es, eine wegzulassen oder zu ersetzen (wird im Rezept markiert); ab zwei ausblenden. */
const okFor = (r, ids) =>
  ids.every(id => {
    const m = mem().find(x => x.id === id);
    return (
      !m ||
      (rateOf(r, id) >= 0 &&
        !(r.tags || []).some(t => (m.no || []).includes(t)) &&
        !(m.nog || []).some(w => ingHit(r, w)) &&
        swapsOf(r, m).length < 2)
    );
  });
// Personen, die bei diesem Rezept eine Zutat weglassen oder ersetzen
const swapNote = (r, ids) => ids.map(id => mem().find(x => x.id === id)).filter(m => m && swapsOf(r, m).length);
const rec = id => (S.recipes || []).find(r => r.id === id);
const away = (d, m) => (S.away || []).some(a => a.date === d && a.m === m);
const rawMeal = (d, w) => (S.meals || []).find(x => x.date === d && x.who === w);
/* geplantes Essen – eines, dessen Rezept inzwischen gelöscht wurde, gilt als „noch offen“ */
const mealOf = (d, w) => {
  const x = rawMeal(d, w);
  return x && (rec(x.r) || x.t) ? x : undefined;
};
const present = d =>
  mem()
    .filter(m => !away(d, m.id))
    .map(m => m.id);
const av = id => {
  const m = mem().find(x => x.id === id);
  return m ? `<span class="av av${avc(m)}" title="${esc(m.name)}">${esc(m.name[0])}</span>` : '';
};
const hBadge = h => (h == null ? '' : `<span class="hb2 ${h >= 80 ? 'g' : h >= 60 ? 'm' : 'l'}">♥ ${h}</span>`);
const mealTxt = x => {
  const r = x && rec(x.r);
  return r ? `${r.emoji} <b>${esc(r.name)}</b>` : x && x.t ? `<b>${esc(x.t)}</b>` : '';
};
const weekDays = () => {
  const s = addD(wk(today()), EWEEK * 7);
  return [0, 1, 2, 3, 4, 5, 6].map(i => addD(s, i));
};
const wdS = d => D(d).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '').toUpperCase();
const mealsIn = days => (S.meals || []).filter(x => days.includes(x.date));
const essPlan = () => {
  const days = weekDays(),
    t = today();
  const kw = (() => {
    const d = D(days[3]),
      y = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d - y) / 864e5 - 3 + ((y.getDay() + 6) % 7)) / 7);
  })();
  const rows = days
    .map(d => {
      const sh = mealOf(d, 'all'),
        pres = present(d);
      let inner;
      if (sh)
        inner = `<button class="meal" data-a="mpick" data-d="${d}" data-w="all">${pres.map(av).join('')}<div class="mt">${mealTxt(sh) || '<span class="mut">zusammen – noch offen</span>'}</div>${sh.r ? hBadge(rec(sh.r)?.health) : ''}</button>`;
      else
        inner = `<div class="split">${mem()
          .map(m => {
            if (away(d, m.id))
              return `<button class="meal away" data-a="mpick" data-d="${d}" data-w="${m.id}">${av(m.id)}<div class="mt mut">weg</div></button>`;
            const x = mealOf(d, m.id);
            return `<button class="meal${x ? '' : ' empty'}" data-a="mpick" data-d="${d}" data-w="${m.id}">${av(m.id)}<div class="mt">${mealTxt(x) || '<span class="mut">＋ planen</span>'}</div></button>`;
          })
          .join('')}</div>`;
      return `<div class="mday${d === t ? ' today' : ''}"><div class="dn">${wdS(d)}<small>${D(d).getDate()}.</small></div>${inner}</div>`;
    })
    .join('');
  const ms = mealsIn(days),
    rs = ms.map(x => rec(x.r)).filter(Boolean),
    avg = rs.length ? Math.round(rs.reduce((a, r) => a + r.health, 0) / rs.length) : 0,
    veg = rs.filter(r => r.tags.includes('veggie')).length;
  const need = shopNeed(days);
  return `<div class="wnav"><button class="ib" data-a="ewk" data-v="-1" aria-label="Vorige Woche">‹</button><b>${EWEEK === 0 ? 'Diese Woche' : EWEEK === 1 ? 'Nächste Woche' : 'KW ' + kw}</b><span class="mut">KW ${kw}</span><button class="ib" data-a="ewk" data-v="1" aria-label="Nächste Woche">›</button></div><button class="btn p w auto" data-a="auto">✨ Woche automatisch planen</button>
<section class="card">${rows}</section>
<section class="card"><div class="hd"><h3>Gesund-Bilanz</h3><span class="mut">${rs.length} ${rs.length == 1 ? 'Rezept' : 'Rezepte'} geplant</span></div>
<div class="hrow"><div class="hring" style="--p:${avg}"><b>${rs.length ? avg : '–'}</b></div><div class="grow mut">${
    !rs.length
      ? 'Plane Rezepte, dann siehst du hier, wie ausgewogen eure Woche ist.'
      : avg >= 80
        ? 'Top! Sehr ausgewogene Woche.'
        : avg >= 65
          ? 'Gut – noch 1–2 Gemüsegerichte und es wird top.'
          : 'Eher deftig – wie wäre es mit ' +
            esc(
              (S.recipes || [])
                .filter(r => r.health >= 85)
                .slice(0, 2)
                .map(r => r.name)
                .join(' oder '),
            ) +
            '?'
  }${rs.length ? `<br>🥦 ${veg}× vegetarisch` : ''}</div></div></section>
${need.length ? `<button class="btn p w" data-a="eshop">${ic('cart')}${need.length} Zutaten auf die Einkaufsliste</button>` : rs.length ? `<p class="mut" style="text-align:center">✓ Alle Zutaten der Woche stehen auf der Einkaufsliste</p>` : ''}`;
};
const splitIng = s => {
  const p = parseIng(s); // mengen.js
  return p.v === null ? { q: '', n: String(s) } : { q: p.q, n: p.n };
};
/* Einkauf für geplante Essen: Mengen auf die Zahl der Esser umgerechnet (zusammen = alle Anwesenden,
   getrennt = 1 Portion), gleiche Zutaten mit gleicher Einheit zusammengezählt. */
// Vergleichsschlüssel Einkauf: ohne Akzente, Einzahl/Mehrzahl gleich („Zitrone“ = „Zitronen“)
const shopKey = w => fold(w).replace(/(e?n|e|s)$/, '');
const mealPeople = x => (x.who === 'all' ? Math.max(1, present(x.date).length) : 1);
const shopNeed = days => {
  // schon auf der Liste? Ohne Gross/klein und Akzente, mit Grundform und Einkaufsform vergleichen
  // („Zwiebel“ im Rezept, „Zwiebeln“ auf der Liste) – sonst bleiben solche Zutaten ewig „offen“
  const open = new Set(S.items.filter(i => !i.done).map(i => shopKey(i.text))),
    acc = new Map(),
    out = [];
  mealsIn(days).forEach(x => {
    const r = rec(x.r);
    if (!r || x.date < today()) return;
    const f = mealPeople(x) / servOf(r);
    (r.ing || []).forEach(s => {
      const p = parseIng(s),
        k = p.n.toLowerCase();
      if (open.has(shopKey(p.n))) return;
      const e = acc.get(k + '|' + p.u);
      if (e) {
        e.v = e.v === null || p.v === null ? null : e.v + p.v * f;
        if (!e.rs.includes(r.name)) e.rs.push(r.name);
      } else {
        const n = { n: p.n, u: p.u, v: p.v === null ? null : p.v * f, q0: p.q, rs: [r.name] };
        acc.set(k + '|' + p.u, n);
        out.push(n);
      }
    });
  });
  return out
    .map(e =>
      Object.assign(
        e.v === null
          ? { n: e.n, q: e.q0 }
          : splitIng(agreeAll(fmtShop(e.v, e.u) + ' ' + e.n, Math.ceil(e.v - 0.05) > 1)),
        { r: e.rs.join(', ') },
      ),
    )
    .filter(g => !open.has(shopKey(g.n)));
};
const essRez = () => {
  const base = (S.recipes || []).filter(
      r =>
        (RFOR === 'all'
          ? okFor(
              r,
              mem().map(m => m.id),
            )
          : RFOR === 'any'
            ? true
            : okFor(r, [RFOR])) &&
        (!RFIL ||
          (RFIL === 'fit'
            ? r.health >= 80
            : RFIL === 'fast'
              ? r.mins <= 25
              : RFIL === 'fav'
                ? mem().some(m => rateOf(r, m.id) > 0)
                : RFIL === 'saison'
                  ? (r.season || []).includes(curSeason())
                  : RFIL === 'pizza'
                    ? PIZZA.test(fold(r.name))
                    : r.tags.includes(RFIL))),
    ),
    L = base
      .filter(r => !RREG || r.region === RREG)
      .map(r => ({ r, h: rHit(fold(r.name), rMore(r), rWords(RQ)) }))
      .filter(x => x.h)
      .sort((a, b) => b.h - a.h || b.r.health - a.r.health)
      .map(x => x.r);
  return `<div class="chips">${[
    ['any', 'Alle Rezepte'],
    ['all', 'Für ' + beide()],
  ]
    .concat(mem().map(m => [m.id, 'Für ' + m.name]))
    .map(
      c => `<button class="chip" aria-pressed="${RFOR === c[0]}" data-a="rfor" data-id="${c[0]}">${esc(c[1])}</button>`,
    )
    .join('')}</div>
<div class="chips">${[
    ['', 'Alle'],
    ['saison', SEAS[curSeason()] + ' jetzt'],
    ['fav', '❤️ Favoriten'],
    ['fit', '♥ Gesund'],
    ['fast', '⏱ Schnell'],
    ['pizza', '🍕 Pizza'],
    ['veggie', '🥦 Veggie'],
    ['huhn', '🐔 Hähnchen'],
    ['rind', '🐄 Rind'],
    ['schwein', '🐖 Schwein'],
    ['speck', '🥓 Speck'],
    ['lamm', '🐑 Lamm'],
    ['fisch', '🐟 Fisch'],
    ['meer', '🦐 Meeresfrüchte'],
    ['scharf', '🌶️ Scharf'],
  ]
    .map(
      c => `<button class="chip sm" aria-pressed="${RFIL === c[0]}" data-a="rfil" data-id="${c[0]}">${c[1]}</button>`,
    )
    .join('')}</div>
<div class="chips">${[['', '🌍 Alle Regionen']]
    .concat(REG)
    .map(
      c =>
        `<button class="chip sm" aria-pressed="${RREG === c[0]}" data-a="rreg" data-id="${c[0]}">${c[1]} <span class="mut">${c[0] ? base.filter(r => r.region === c[0]).length : base.length}</span></button>`,
    )
    .join('')}</div>
<input class="srch" id="rsearch" type="search" placeholder="Rezept suchen …" value="${esc(RQ)}" autocomplete="off">
<p class="mut" id="rcount" style="margin:-4px 0 8px">${L.length ? L.length + (L.length === 1 ? ' Rezept' : ' Rezepte') : 'Keine Treffer – anderes Stichwort oder Filter versuchen'}</p><div id="rlist">${
    L.map(
      r =>
        `<button class="card rcard" data-a="ropen" data-id="${r.id}" data-n="${esc(fold(r.name))}" data-m="${esc(rMore(r))}"><span class="remo">${esc(r.emoji || '🍽')}</span><span class="grow"><b>${esc(r.name)}</b><span class="rmeta">${hBadge(r.health)}<span class="mut">⏱ ${r.mins} Min</span><span>${r.tags.map(tagE).join(' ')}</span>${seasE(r) ? `<span class="tg">${seasE(r)}</span>` : ''}${mem()
          .map(m => {
            const v = rateOf(r, m.id);
            return v ? `<span class="rt ${v > 0 ? 'up' : 'dn'}">${v > 0 ? '❤️' : '👎'}${esc(m.name[0])}</span>` : '';
          })
          .join('')}</span><span class="mut rfit">${esc(regL(r.region))} · passt: ${
          mem()
            .filter(m => okFor(r, [m.id]))
            .map(m => esc(m.name))
            .join(', ') || 'niemandem'
        }</span></span></button>`,
    ).join('') || `<section class="card">${empty('Keine passenden Rezepte', 'meal')}</section>`
  }</div>`;
};
const prefHtml = m => {
  const noi = m.noi || [],
    nog = m.nog || [],
    own = noi.concat(nog).filter(w => !INGS.some(x => x[0] === w)),
    st = w => (nog.includes(w) ? ' nogo' : noi.includes(w) ? ' no' : ''),
    lb = (w, l) => (nog.includes(w) ? '🚫 ' : '') + esc(l);
  return `<p class="mut" style="margin-top:0">Was ${esc(m.name)} nicht isst. Gilt auch für Rezepte „für ${beide()}“.</p><div class="day" style="margin-top:4px">Fleisch, Fisch & Sonstiges</div><div class="chips wrap">${TAGS.map(t => `<button class="chip sm ${(m.no || []).includes(t[0]) ? 'no' : ''}" data-a="pref" data-m="${m.id}" data-id="${t[0]}">${t[2]} ${t[1]}</button>`).join('')}</div>
<div class="day">Fisch & Meeresfrüchte einzeln</div><div class="chips wrap">${INGS.filter(t => FISHI.includes(t[0]))
    .map(
      t =>
        `<button class="chip sm${st(t[0])}" data-a="prefi" data-m="${m.id}" data-id="${t[0]}">${lb(t[0], t[1])}</button>`,
    )
    .join('')}</div>
<div class="day">Gemüse & Zutaten</div><div class="chips wrap">${INGS.filter(t => !FISHI.includes(t[0]))
    .map(
      t =>
        `<button class="chip sm${st(t[0])}" data-a="prefi" data-m="${m.id}" data-id="${t[0]}">${lb(t[0], t[1])}</button>`,
    )
    .join(
      '',
    )}${own.map(w => `<button class="chip sm${st(w)}" data-a="prefi" data-m="${m.id}" data-id="${esc(w)}">${lb(w, w)}${nog.includes(w) ? ' ✕' : ''}</button>`).join('')}</div>
<div class="row" style="gap:8px;margin-top:10px"><input class="srch" style="margin:0" id="noi-${m.id}" type="text" maxlength="30" placeholder="Andere Zutat, z. B. Rosinen" autocomplete="off"><button class="btn" data-a="prefadd" data-m="${m.id}">Hinzufügen</button></div>
<p class="mut">Zutaten antippen: 1× <span class="chip sm no">lieber nicht</span> – kommt eine vor, wird sie im Rezept zum Weglassen oder Ersetzen markiert, ab zwei wird das Rezept ausgeblendet. 2× <span class="chip sm nogo">🚫 No-Go</span> – Rezepte damit werden immer ausgeblendet. 3× zurück.</p>
<p class="mut">Fleisch, Fisch & Sonstiges: Rezepte damit werden ausgeblendet.</p>
<button class="btn w" data-a="more" style="margin-top:6px">Fertig</button>`;
};
const prefSheet = id => {
  const m = mem().find(x => x.id === id);
  if (m) openSheet(`🍽 Essensvorlieben · ${m.name}`, `<div id="prefs" data-m="${esc(m.id)}">${prefHtml(m)}</div>`, 1);
};
// nach einer Änderung: Blatt neu füllen (Scrollposition bleibt), Seite dahinter neu aufbauen
const prefRe = m => {
  const b = $('#prefs');
  if (b && b.dataset.m === m.id) b.innerHTML = prefHtml(m);
  render();
};
const essen = () =>
  `<div class="seg2">${[
    ['plan', 'Plan'],
    ['rez', 'Rezepte'],
  ]
    .map(t => `<button aria-pressed="${ETAB === t[0]}" data-a="etab" data-id="${t[0]}">${t[1]}</button>`)
    .join('')}</div>` + (ETAB === 'rez' ? essRez() : essPlan());
const mealSheet = (d, w) => {
  const isAll = w === 'all',
    m = mem().find(x => x.id === w),
    x = mealOf(d, w),
    ids = isAll ? present(d) : [w];
  const L = (S.recipes || []).filter(r => okFor(r, ids)).sort((a, b) => b.health - a.health);
  openSheet(
    `${dayLbl(d)} · ${isAll ? 'Zusammen' : esc(m ? m.name : '')}`,
    `<div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px"><button class="chip" aria-pressed="${isAll}" data-a="mtog" data-d="${d}">${isAll ? '✓ Zusammen essen' : 'Zusammen essen'}</button>${mem()
      .map(
        p =>
          `<button class="chip ${away(d, p.id) ? 'no' : ''}" data-a="maway" data-d="${d}" data-m="${p.id}" data-w="${w}">${esc(p.name)} ${away(d, p.id) ? 'ist weg' : 'da'}</button>`,
      )
      .join('')}</div>
<label class="fld">Eigenes Gericht / Notiz<input id="mfree" type="text" maxlength="80" value="${esc(x && !x.r ? x.t : '')}" placeholder="z. B. Reste, Pizza, Kantine" autocomplete="off"></label>
<div class="row" style="gap:8px"><button class="btn p grow" data-a="mfree" data-d="${d}" data-w="${w}">Speichern</button>${x ? `<button class="btn grow" data-a="mclr" data-d="${d}" data-w="${w}">Leeren</button>` : ''}</div>
<div class="day">Passende Rezepte (${L.length})</div>${L.map(r => `<button class="ml rpick${x && x.r === r.id ? ' sel' : ''}" data-a="mset" data-d="${d}" data-w="${w}" data-r="${r.id}"><span class="remo sm">${esc(r.emoji)}</span><span class="grow">${esc(r.name)}<span class="rmeta">${hBadge(r.health)}<span class="mut">⏱ ${r.mins}</span></span></span></button>`).join('')}`,
    1,
  );
};
/* ---- Auto-Planer ---- */
const rng = a => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const MAIN = ['huhn', 'speck', 'rind', 'schwein', 'lamm', 'fisch', 'meer', 'veggie'];
const mainOf = r => (r.tags || []).find(t => MAIN.includes(t)) || '';
const ATOG = {};
const planDays = () => weekDays().filter(d => d >= today());
const together = d => {
  const sh = mealOf(d, 'all');
  if (sh) return true;
  if (mem().some(m => mealOf(d, m.id))) return false;
  return ATOG[d] !== false && present(d).length >= 2;
};
const slotsOf = d => {
  const sh = mealOf(d, 'all'),
    pres = present(d);
  if (sh) return sh.r || sh.t ? [] : ['all'];
  if (together(d)) return ['all'];
  return pres.filter(id => !mealOf(d, id));
};
const scoreR = (r, ids, ctx, R) => {
  let sc = r.health + R() * 35;
  ids.forEach(id => {
    if (rateOf(r, id) > 0) sc += 25;
  });
  if (mainOf(r) === ctx.prev) sc -= 25;
  if (ctx.wd && r.mins > 40) sc -= 15;
  if (mainOf(r) === 'veggie' && ctx.veg < 2) sc += 8;
  if ((r.season || []).length) sc += inSeason(r) ? 12 : -15;
  return sc;
};
const cands = (d, w, n, seed, skip) => {
  const R = rng(seed),
    ids = w === 'all' ? present(d) : [w],
    used = new Set(
      mealsIn(weekDays())
        .map(x => x.r)
        .filter(Boolean),
    ),
    pd = addD(d, -1),
    pm = (mealOf(pd, 'all') || mealOf(pd, w) || {}).r;
  const ctx = {
    prev: pm && rec(pm) ? mainOf(rec(pm)) : '',
    wd: (D(d).getDay() + 6) % 7 < 5,
    veg: mealsIn(weekDays()).filter(x => rec(x.r) && mainOf(rec(x.r)) === 'veggie').length,
  };
  return (S.recipes || [])
    .filter(
      r =>
        !/oats|müesli|toast|porridge|granola/i.test(r.name) &&
        !used.has(r.id) &&
        !(skip && skip.has(r.id)) &&
        okFor(r, ids),
    )
    .map(r => [scoreR(r, ids, ctx, R) - 12 * swapNote(r, ids).length, r])
    .sort((a, b) => b[0] - a[0])
    .map(x => x[1])
    .reduce((o, r, i, L) => {
      if (o.length < n && !o.some(y => mainOf(y) === mainOf(r))) o.push(r);
      if (i === L.length - 1)
        L.forEach(z => {
          if (o.length < n && !o.includes(z)) o.push(z);
        });
      return o;
    }, []);
};
const autoPlan = seed => {
  const out = [];
  planDays().forEach((d, i) =>
    slotsOf(d).forEach((w, j) => {
      const c = cands(d, w, 1, seed + i * 31 + j);
      if (c[0]) {
        setMeal(d, w, { r: c[0].id });
        out.push(1);
      }
    }),
  );
  save();
  return out;
};
const presHtml = () =>
  planDays()
    .map(d => {
      const sh = mealOf(d, 'all'),
        fixed = !!sh || mem().some(m => mealOf(d, m.id)),
        tg = together(d);
      return `<div class="prow"><span class="dn sm">${wdS(d)}<small>${D(d).getDate()}.</small></span><div class="grow pchips">${mem()
        .map(
          m =>
            `<button class="chip sm${away(d, m.id) ? ' no' : ' here'}" data-a="apres" data-d="${d}" data-m="${m.id}">${av(m.id)} ${away(d, m.id) ? 'weg' : 'da'}</button>`,
        )
        .join(
          '',
        )}${present(d).length >= 2 ? `<button class="chip sm" aria-pressed="${tg}" data-a="atog" data-d="${d}"${fixed ? ' disabled' : ''}>${tg ? '🍽 zusammen' : 'getrennt'}</button>` : ''}</div></div>`;
    })
    .join('');
const autoSheet = () => {
  const ds = planDays();
  openSheet(
    'Woche planen',
    ds.length
      ? `<div class="day" style="margin-top:0">1 · Wer ist wann da?</div><p class="mut">Tippe auf eine Person, um sie für den Tag ab- oder anzumelden.</p>${presHtml()}
<div class="day">2 · Planen</div><p class="mut">Nur freie Mahlzeiten werden geplant, schon Geplantes bleibt stehen.</p>
<button class="btn p w" data-a="a3">🗓 Tag für Tag – je 3 Vorschläge</button><button class="btn w" data-a="afull" style="margin-top:8px">⚡ Alles automatisch planen</button>`
      : empty('Diese Woche ist vorbei – wechsle zur nächsten Woche.'),
    1,
  );
};
let AQ = [],
  AI = 0,
  ASEED = 0,
  ASKIP = new Set();
const stepSheet = () => {
  while (AI < AQ.length && !slotsOf(AQ[AI].d).includes(AQ[AI].w)) AI++;
  if (AI >= AQ.length) {
    close();
    ETAB = 'plan';
    render();
    toast('Woche geplant');
    return;
  }
  const x = AQ[AI],
    C = cands(x.d, x.w, 3, ASEED, ASKIP),
    who2 = x.w === 'all' ? present(x.d).map(av).join('') + ' Zusammen' : av(x.w) + ' ' + esc(mName(x.w));
  openSheet(
    `${dayLbl(x.d)}`,
    `<div class="row" style="gap:8px;margin-bottom:6px"><span class="grow">${who2}</span><span class="mut">${AI + 1} von ${AQ.length}</span></div><div class="sbar" style="margin-bottom:14px"><i style="width:${(AI / AQ.length) * 100}%"></i></div>
${C.map(r => `<button class="card rcard" data-a="apk" data-r="${r.id}"><span class="remo">${esc(r.emoji)}</span><span class="grow"><b>${esc(r.name)}</b><span class="rmeta">${hBadge(r.health)}<span class="mut">⏱ ${r.mins} Min</span><span>${r.tags.map(tagE).join(' ')}</span></span><span class="mut rfit">${esc(regL(r.region))}</span></span></button>`).join('') || empty('Keine passenden Rezepte', 'meal')}
<div class="row" style="gap:8px"><button class="btn grow" data-a="arer">🔀 Andere</button><button class="btn grow" data-a="askp">Überspringen</button></div><button class="btn w ghost" style="margin-top:8px" data-a="aend">Fertig</button>`,
    1,
  );
};

const setMeal = (d, w, o) => {
  S.meals = S.meals || [];
  let x = rawMeal(d, w);
  if (!o) {
    if (x) S.meals = S.meals.filter(y => y !== x);
    return;
  }
  if (!x) {
    x = { id: uid(), date: d, who: w, by: who() };
    S.meals.push(x);
  }
  Object.assign(x, { r: '', t: '' }, o);
};
/* Kochansicht: Portionen wählen, Zutaten (und Mengen in den Schritten) werden umgerechnet */
let RSV = { id: '', n: 2 };
const SCALE_RE = /(\d+(?:[.,]\d+)?)\s?(kg|g|ml|dl|l|EL|TL)\b/g;
const ingHtml = r => {
  const f = RSV.n / servOf(r),
    sw = mem()
      .filter(m => okFor(r, [m.id]))
      .flatMap(m => swapsOf(r, m).map(w => [m, ingLineRx(r, w), /^tom/.test(w)]));
  return (r.ing || [])
    .map(s => {
      const g = splitIng(scaleIng(s, f)),
        who = sw.filter(x => x[1].test(x[2] ? s : splitIng(s).n)).map(x => x[0].name);
      return who.length
        ? `<li class="swap"><span><s>${esc(g.n)}</s><small>Für ${esc(who.join(' & '))}: weglassen oder ersetzen</small></span><span class="mut">${esc(g.q)}</span></li>`
        : `<li><span>${esc(g.n)}</span><span class="mut">${esc(g.q)}</span></li>`;
    })
    .join('');
};
const stepHtml = (r, done = []) => {
  const f = RSV.n / servOf(r),
    sc = x =>
      Math.abs(f - 1) < 0.001
        ? esc(x)
        : esc(x).replace(SCALE_RE, (m, v, u) => `<b class="scq">${fmtQ(parseFloat(v.replace(',', '.')) * f, u)}</b>`);
  return r.steps
    .map(
      (x, i) =>
        `<li data-a="step" role="button" tabindex="0"${done.includes(i) ? ' class="done"' : ''}><span class="sn">${i + 1}</span><span>${sc(x)}</span></li>`,
    )
    .join('');
};
const rsvNote = r =>
  RSV.n === servOf(r)
    ? 'Mengen wie im Rezept'
    : `Umgerechnet von ${servOf(r)} ${servOf(r) === 1 ? 'Portion' : 'Portionen'}`;
/* Kochmodus: Bildschirm bleibt an, solange das Rezept offen ist (Screen Wake Lock) */
let COOK = false,
  CWL = null;
const cookLock = async () => {
  try {
    CWL = await navigator.wakeLock.request('screen');
    CWL.addEventListener('release', () => (CWL = null));
    return true;
  } catch (e) {
    return false;
  }
};
const cookOff = () => {
  COOK = false;
  if (CWL) CWL.release().catch(() => {});
  CWL = null;
};
// Android gibt die Sperre beim Wechsel in eine andere App frei – beim Zurückkommen neu holen
document.addEventListener('visibilitychange', () => {
  if (COOK && !CWL && document.visibilityState === 'visible') cookLock();
});
/* Rezept an einem beliebigen Tag einplanen: Tag (nächste 3 Wochen) und für wen */
let RP = null;
const rplanHtml = () => {
  const r = rec(RP.id),
    days = Array.from({ length: 21 }, (_, i) => addD(today(), i)),
    who = [['all', 'Für ' + beide()]].concat(mem().map(m => [m.id, 'Für ' + m.name])),
    cur = mealOf(RP.d, RP.w),
    cr = cur && cur.r && rec(cur.r);
  return `<div class="day" style="margin-top:0">Für wen?</div><div class="chips wrap">${who.map(x => `<button class="chip" aria-pressed="${RP.w === x[0]}" data-a="rpw" data-id="${x[0]}">${esc(x[1])}</button>`).join('')}</div>
<div class="day">Welcher Tag?</div><div class="chips wrap">${days
    .map(d => {
      const m = mealOf(d, RP.w),
        n = diff(today(), d);
      return `<button class="chip sm" aria-pressed="${RP.d === d}" data-a="rpd" data-id="${d}">${n === 0 ? 'Heute' : n === 1 ? 'Morgen' : esc(fmt(d, { weekday: 'short', day: 'numeric', month: 'short' }))}${m && (m.r || m.t) ? ' ·' : ''}</button>`;
    })
    .join('')}</div>
<p class="mut">${esc(dayLbl(RP.d))}${cr && cr.id !== r.id ? ` ist schon „${esc(cr.name)}“ geplant – wird ersetzt.` : cur && cur.t ? ` ist schon „${esc(cur.t)}“ geplant – wird ersetzt.` : '.'} Tage mit · haben schon ein Essen.</p>
<div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost" data-a="ropen" data-id="${r.id}">Zurück</button><button class="btn p grow" data-a="rpgo">${esc(r.emoji || '🍽')} Einplanen</button></div>`;
};
const rplanSheet = id => {
  const r = rec(id);
  if (!r) return;
  RP = RP && RP.id === id ? RP : { id, d: addD(today(), 1), w: 'all' };
  openSheet(`📅 ${r.name}`, `<div id="rplan">${rplanHtml()}</div>`, 1);
};
const rplanRe = () => {
  const b = $('#rplan');
  if (b) b.innerHTML = rplanHtml();
};
const recSheet = (id, people) => {
  const r = rec(id);
  if (!r) return;
  RSV = { id: r.id, n: Math.min(24, Math.max(1, people || mem().length || 2)) };
  openSheet(
    `${r.emoji} ${r.name}`,
    `<div class="rmeta" style="margin-bottom:10px">${hBadge(r.health)}<span class="mut">⏱ ${r.mins} Min</span>${r.tags.map(t => `<span class="tg">${tagE(t)} ${(TAGS.find(x => x[0] === t) || [])[1] || t}</span>`).join('')}</div>
<div class="rate">${me() ? `<button class="chip grow${rateOf(r, me().id) > 0 ? ' on' : ''}" data-a="rate" data-id="${r.id}" data-v="1">❤️ Favorit</button><button class="chip grow${rateOf(r, me().id) < 0 ? ' bad' : ''}" data-a="rate" data-id="${r.id}" data-v="-1">👎 Mag ich nicht</button>` : ''}</div>${mem()
      .filter(m => rateOf(r, m.id) && (!me() || m.id !== me().id))
      .map(m => `<p class="mut">${esc(m.name)}: ${rateOf(r, m.id) > 0 ? '❤️ Favorit' : '👎 mag es nicht'}</p>`)
      .join(
        '',
      )}<p class="mut">${esc(regL(r.region))} · ${(r.season || []).length ? 'Saison: ' + r.season.map(k => SEAS[k]).join(', ') : 'ganzjährig'}</p><p class="mut">Passt für: ${
      mem()
        .filter(m => okFor(r, [m.id]))
        .map(m => esc(m.name) + (swapsOf(r, m).length ? ` (ohne ${esc(swapsOf(r, m).map(ingL).join(', '))})` : ''))
        .join(', ') || 'niemanden'
    }</p>
<div class="psv"><span class="grow"><b>🍳 Kochmodus</b><small class="mut">Bildschirm bleibt an, solange das Rezept offen ist</small></span>${sw(false, 'cook', r.id, 'Kochmodus: Bildschirm bleibt an')}</div>
<div class="day">Zutaten</div><div class="psv"><span class="grow"><b>Portionen</b><small class="mut" id="rsvo">${rsvNote(r)}</small></span><span class="step"><button class="ib" data-a="rsv" data-v="-1" aria-label="Weniger Portionen">${ic('minus')}</button><b id="rsvn">${RSV.n}</b><button class="ib" data-a="rsv" data-v="1" aria-label="Mehr Portionen">${ic('plus')}</button></span></div><ul class="ing" id="ringl">${ingHtml(r)}</ul>${(r.steps || []).length ? `<div class="day">Zubereitung</div><ol class="steps" id="rsteps">${stepHtml(r)}</ol><p class="mut" style="font-size:13px">Tipp: Schritt antippen, um ihn abzuhaken.</p>` : ''}
<div class="row" style="gap:8px;margin-top:12px"><button class="btn p grow" data-a="rtoday" data-id="${r.id}">Heute kochen</button><button class="btn grow" data-a="rplan" data-id="${r.id}">${ic('cal')}Anderer Tag</button></div>
<div class="row" style="gap:8px;margin-top:10px"><button class="btn grow" data-a="rshop" data-id="${r.id}">${ic('cart')}Einkaufen</button></div>
<div class="row" style="gap:8px;margin-top:10px"><button class="btn grow" data-a="redit" data-id="${r.id}">✏️ Rezept anpassen</button><button class="btn ghost" data-a="rdel" data-id="${r.id}">Löschen</button></div>`,
    1,
  );
};
document.addEventListener('input', e => {
  if (e.target.id === 'rsearch') {
    RQ = e.target.value;
    const ws = rWords(RQ),
      box = $('#rlist');
    let n = 0;
    // Treffer im Namen zuerst, sonst Reihenfolge wie beim Aufbau
    [...document.querySelectorAll('#rlist .rcard')]
      .map((c, i) => ({ c, i: +(c.dataset.i || (c.dataset.i = i)), h: rHit(c.dataset.n, c.dataset.m, ws) }))
      .sort((a, b) => (b.h === 2) - (a.h === 2) || a.i - b.i)
      .forEach(x => {
        x.c.hidden = !x.h;
        if (x.h) n++;
        if (box) box.appendChild(x.c);
      });
    const k = $('#rcount');
    if (k) k.textContent = n ? n + (n === 1 ? ' Rezept' : ' Rezepte') : 'Keine Treffer – anderes Stichwort versuchen';
  }
});
const addIngs = (list, label) => {
  const L = S.lists[0];
  if (!L) return 0;
  let n = 0;
  list.forEach(g => {
    S.items.push({ id: uid(), list: L.id, text: g.n, qty: g.q, done: false, by: who(), note: label || g.r || '' });
    n++;
  });
  return n;
};
/* Rezept-Formular für Neu & Anpassen. Merkmale und Saisons als Mehrfachauswahl (Checkbox-Chips tag_*, sea_*);
   kein Fleisch/Fisch gewählt = vegetarisch. Speichern übernimmt F.recipe.ok (ui.js).
   Oben „Rezept übernehmen“ (Link, Text, Foto): impHtml() und Aktionen in claude.js. */
const MEAT = ['huhn', 'speck', 'rind', 'schwein', 'lamm', 'fisch', 'meer'];
const HOPT = [
  [90, 'sehr gesund'],
  [75, 'gesund'],
  [60, 'ausgewogen'],
  [40, 'Gönn-Essen'],
];
const recForm = (id, imp) => {
  const r = id && rec(id),
    v = r || { name: '', emoji: '🍽', tags: [], mins: 30, health: 60, region: 'ch', season: [], ing: [], steps: [] },
    ing = v.ing || [],
    steps = v.steps || [],
    ck = (n, on, l) =>
      `<label class="chip sm ck"><input type="checkbox" name="${n}"${on ? ' checked' : ''}><span>${l}</span></label>`,
    hs = HOPT.some(h => h[0] === +v.health)
      ? HOPT
      : HOPT.concat([[+v.health, 'Gesund-Wert ' + v.health]]).sort((a, b) => b[0] - a[0]);
  openSheet(
    r ? 'Rezept anpassen' : 'Rezept hinzufügen',
    `${impHtml(!r, imp)}
<form data-form="recipe" autocomplete="off">${r ? `<input type="hidden" name="id" value="${esc(r.id)}">` : ''}
<label class="fld">Name<input name="name" type="text" value="${esc(v.name)}" required maxlength="80" autocomplete="off"></label>
<label class="fld">Symbol (Emoji)<input name="emoji" type="text" value="${esc(v.emoji || '')}" maxlength="8" autocomplete="off"></label>
<div class="fld">Fleisch & Fisch <span class="fh">nichts gewählt = vegetarisch</span><div class="chips wrap">${TAGS.filter(
      t => MEAT.includes(t[0]),
    )
      .map(t => ck('tag_' + t[0], v.tags.includes(t[0]), t[2] + ' ' + t[1]))
      .join('')}</div></div>
<div class="fld">Weitere Merkmale<div class="chips wrap">${TAGS.filter(t => !MEAT.includes(t[0]) && t[0] !== 'veggie')
      .map(t => ck('tag_' + t[0], v.tags.includes(t[0]), t[2] + ' ' + t[1]))
      .join('')}</div></div>
<div class="row" style="gap:10px;align-items:flex-start"><label class="fld grow">Portionen<input name="serv" type="number" min="1" max="24" inputmode="numeric" value="${r ? servOf(r) : mem().length || 2}" required></label><label class="fld grow">Zeit (Minuten)<input name="mins" type="number" min="1" max="600" inputmode="numeric" value="${+v.mins || 30}" required></label></div>
<label class="fld">Wie gesund?<select name="health">${hs.map(h => `<option value="${h[0]}"${h[0] === +v.health ? ' selected' : ''}>${h[1]}</option>`).join('')}</select></label>
<label class="fld">Region<select name="region">${REG.map(x => `<option value="${x[0]}"${x[0] === v.region ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></label>
<div class="fld">Saison <span class="fh">nichts gewählt = ganzjährig</span><div class="chips wrap">${Object.keys(SEAS)
      .map(k => ck('sea_' + k, (v.season || []).includes(k), SEAS[k]))
      .join('')}</div></div>
<label class="fld">Zutaten <span class="fh">für die Portionen oben · eine pro Zeile oder mit Komma getrennt</span><textarea name="ing" rows="${Math.min(12, Math.max(4, ing.length + 1))}" maxlength="3000">${esc(ing.join('\n'))}</textarea></label>
<label class="fld">Zubereitung <span class="fh">ein Schritt pro Zeile</span><textarea name="steps" rows="${Math.min(14, Math.max(4, steps.length * 2 + 1))}" maxlength="6000">${esc(steps.join('\n'))}</textarea></label>
<button class="btn p w" type="submit">${r ? 'Speichern' : 'Hinzufügen'}</button></form>`,
    1,
  );
  if (imp && imp.go) setTimeout(() => A.rimp(), 80); // nach „Claude verbinden“ gleich weiter erkennen
};
/* Startseite „Heute essen“: fragen, ob man das geplante Rezept kochen oder planen will */
const fopt = (a, id, e, t, sub, p, x = '') =>
  `<button class="fopt${p ? ' p' : ''}" data-a="${a}" data-id="${id}"${x}><span class="fe">${e}</span><span class="grow"><b>${t}</b><small>${sub}</small></span><span class="lgo">›</span></button>`;
const foodSheet = () => {
  const d = today(),
    mine = me() && me().id,
    pr = present(d),
    sh = mealOf(d, 'all'),
    list = sh
      ? [[sh, '']]
      : mem()
          .filter(m => pr.includes(m.id))
          .sort((a, b) => (b.id === mine) - (a.id === mine))
          .map(m => [mealOf(d, m.id), 'für ' + esc(m.name)])
          .filter(x => x[0]),
    seen = new Set(),
    cook = list
      .filter(([x]) => rec(x.r) && !seen.has(x.r) && seen.add(x.r))
      .map(([x, f]) => {
        const r = rec(x.r),
          n = mealPeople(x);
        return fopt(
          'ropen',
          r.id,
          esc(r.emoji || '🍳'),
          'Kochen: ' + esc(r.name),
          [f, n === 1 ? '1 Portion' : n + ' Portionen', `⏱ ${r.mins} Min`].filter(Boolean).join(' · '),
          1,
          ` data-p="${n}"`,
        );
      }),
    edit = [...seen].map(id =>
      fopt('redit', id, '✏️', 'Rezept anpassen', esc(rec(id).name) + ' – Zutaten, Schritte, Merkmale'),
    ),
    free = list
      .filter(([x]) => !rec(x.r) && x.t)
      .map(([x, f]) => `<p class="mut">${f ? f + ': ' : 'Geplant: '}<b>${esc(x.t)}</b></p>`);
  openSheet(
    'Heute essen',
    cook.length || free.length
      ? cook.join('') +
          free.join('') +
          fopt('fplan', 'plan', '🗓', 'Essen planen', 'Wochenplan öffnen und ändern') +
          edit.join('')
      : `<p class="mut" style="margin-top:0">Für heute ist noch nichts geplant.</p>` +
          fopt('fplan', 'plan', '🗓', 'Jetzt planen', 'Wochenplan, Vorschläge oder alles automatisch', 1) +
          fopt('fplan', 'rez', '📖', 'Rezept aussuchen', (S.recipes || []).length + ' Rezepte durchstöbern'),
    1,
  );
};
const EA = {
  food() {
    foodSheet();
  },
  redit(el) {
    recForm(el.dataset.id);
  },
  fplan(el) {
    const t = el.dataset.id;
    close(() => {
      ETAB = t;
      if (t === 'plan') EWEEK = 0;
      if (location.hash === '#essen') render();
      else location.hash = '#essen';
    });
  },
  prefs(el) {
    prefSheet(el.dataset.id);
  },
  etab(el) {
    ETAB = el.dataset.id;
    render();
  },
  ewk(el) {
    EWEEK += +el.dataset.v;
    render();
  },
  rfor(el) {
    RFOR = el.dataset.id;
    render();
  },
  rfil(el) {
    RFIL = el.dataset.id;
    render();
  },
  ropen(el) {
    recSheet(el.dataset.id, +el.dataset.p || 0);
  },
  rsv(el) {
    const r = rec(RSV.id);
    if (!r) return;
    const n = Math.min(24, Math.max(1, RSV.n + +el.dataset.v));
    if (n === RSV.n) return;
    RSV.n = n;
    $('#rsvn').textContent = n;
    $('#rsvo').textContent = rsvNote(r);
    $('#ringl').innerHTML = ingHtml(r);
    const st = $('#rsteps');
    if (st)
      st.innerHTML = stepHtml(
        r,
        [...st.children].map((li, i) => (li.classList.contains('done') ? i : -1)),
      );
  },
  mpick(el) {
    mealSheet(el.dataset.d, el.dataset.w);
  },
  mset(el) {
    const { d, w, r } = el.dataset;
    if (!rec(r)) return close();
    setMeal(d, w, { r });
    save();
    close();
    render();
    toast(rec(r).name + ' geplant');
  },
  mfree(el) {
    const { d, w } = el.dataset,
      v = $('#mfree').value.trim();
    setMeal(d, w, v ? { t: v } : null);
    save();
    close();
    render();
  },
  mclr(el) {
    setMeal(el.dataset.d, el.dataset.w, null);
    save();
    close();
    render();
  },
  mtog(el) {
    const d = el.dataset.d,
      sh = mealOf(d, 'all');
    if (sh) {
      S.meals = S.meals.filter(x => x !== sh);
      mem().forEach(m => {
        if (!mealOf(d, m.id) && (sh.r || sh.t))
          S.meals.push({ id: uid(), date: d, who: m.id, r: sh.r, t: sh.t, by: who() });
      });
    } else {
      const first = mem()
        .map(m => mealOf(d, m.id))
        .find(Boolean);
      S.meals = S.meals.filter(x => !(x.date === d && x.who !== 'all'));
      S.meals.push({ id: uid(), date: d, who: 'all', r: first ? first.r : '', t: first ? first.t : '', by: who() });
    }
    save();
    close();
    render();
    mealSheet(d, mealOf(d, 'all') ? 'all' : (me() || mem()[0] || { id: 'all' }).id);
  },
  maway(el) {
    const { d, m } = el.dataset;
    S.away = S.away || [];
    const i = S.away.findIndex(a => a.date === d && a.m === m);
    if (i >= 0) S.away.splice(i, 1);
    else S.away.push({ id: uid(), date: d, m });
    save();
    render();
    let w = el.dataset.w;
    if (w === 'all' && !mealOf(d, 'all')) w = (me() || mem()[0] || { id: 'all' }).id;
    if (w !== 'all' && !mem().some(x => x.id === w)) w = 'all';
    mealSheet(d, w);
  },
  pref(el) {
    const m = mem().find(x => x.id === el.dataset.m);
    if (!m) return close(); // inzwischen auf einem anderen Gerät entfernt
    m.no = m.no || [];
    const t = el.dataset.id;
    m.no = m.no.includes(t) ? m.no.filter(x => x !== t) : m.no.concat(t);
    save();
    prefRe(m);
  },
  eshop() {
    if (!S.lists.length) return toast('Erst eine Einkaufsliste anlegen');
    const n = addIngs(shopNeed(weekDays()));
    save();
    render();
    toast(n + (n === 1 ? ' Zutat' : ' Zutaten') + ' auf „' + S.lists[0].name + '“');
  },
  rshop(el) {
    const r = rec(el.dataset.id);
    if (!r) return;
    if (!S.lists.length) return toast('Erst eine Einkaufsliste anlegen');
    const open = new Set(S.items.filter(i => !i.done).map(i => shopKey(i.text))),
      f = RSV.id === r.id ? RSV.n / servOf(r) : 1;
    const n = addIngs(
      (r.ing || [])
        .filter(s => !open.has(shopKey(splitIng(s).n)))
        .map(s => splitIng(scaleIng(s, f, 1)))
        .filter(g => !open.has(shopKey(g.n))),
      r.name + (Math.abs(f - 1) > 0.001 ? ` (${RSV.n} Port.)` : ''),
    );
    save();
    close();
    render();
    toast(n ? n + ' Zutaten auf die Einkaufsliste' : 'Alles schon auf der Liste');
  },
  rplan(el) {
    RP = null;
    rplanSheet(el.dataset.id);
  },
  rpd(el) {
    RP.d = el.dataset.id;
    rplanRe();
  },
  rpw(el) {
    RP.w = el.dataset.id;
    rplanRe();
  },
  rpgo() {
    const { id, d, w } = RP;
    setMeal(d, w, { r: id });
    save();
    close();
    ETAB = 'plan';
    EWEEK = Math.max(0, Math.round(diff(wk(today()), wk(d)) / 7));
    render();
    toast(`${dayLbl(d)} geplant`);
  },
  rtoday(el) {
    const d = today(),
      w = mealOf(d, 'all') || mem().every(m => !mealOf(d, m.id)) ? 'all' : (me() || mem()[0] || { id: 'all' }).id;
    setMeal(d, w, { r: el.dataset.id });
    save();
    close();
    ETAB = 'plan';
    EWEEK = 0;
    render();
    toast('Für heute geplant');
  },
  joinh() {
    joinSheet();
  },
  copycode() {
    const c = HomeSync.fullCode(),
      ok = () => toast('Code kopiert');
    if (navigator.clipboard) navigator.clipboard.writeText(c).then(ok, () => prompt('Code kopieren:', c));
    else prompt('Code kopieren:', c);
  },
  async joindo() {
    const c = HomeSync.parseCode($('#joinin').value);
    if (!c) return toast('Ungültiger Code – bitte den ganzen Link oder den 12-stelligen Code einfügen');
    if (c === HomeSync.fullCode()) return toast('Das ist schon dein Haushalt');
    // Erinnerungen ziehen mit um: beim alten Haushalt abmelden, nach dem Neustart beim neuen wieder an
    if (window.HomePush && HomePush.enabled()) {
      try {
        localStorage.setItem('forestHome.pushMove', '1');
      } catch (e) {}
      try {
        await HomePush.disable();
      } catch (e) {}
    }
    HomeSync.join(c);
  },
  resync() {
    HomeSync.resync();
    toast('Wird abgeglichen …');
    setTimeout(() => {
      if (!$('#sh').hidden && $('#syncst')) A.more();
    }, 1500);
  },
  rreg(el) {
    RREG = el.dataset.id;
    render();
  },
  rate(el) {
    const r = rec(el.dataset.id),
      id = me() && me().id;
    if (!r || !id) return;
    const v = +el.dataset.v;
    r.rate = Object.assign({}, r.rate);
    if (r.rate[id] === v) delete r.rate[id];
    else r.rate[id] = v;
    save();
    render();
    recSheet(r.id);
  },
  auto() {
    autoSheet();
  },
  apres(el) {
    const { d, m } = el.dataset;
    S.away = S.away || [];
    const k = S.away.findIndex(a => a.date === d && a.m === m);
    if (k >= 0) S.away.splice(k, 1);
    else S.away.push({ id: uid(), date: d, m });
    save();
    render();
    autoSheet();
  },
  atog(el) {
    const d = el.dataset.d;
    ATOG[d] = !together(d);
    autoSheet();
  },
  afull() {
    const L = autoPlan(Date.now());
    close();
    ETAB = 'plan';
    render();
    toast(L.length ? L.length + ' Mahlzeiten geplant' : 'Alles schon geplant');
  },
  a3() {
    AQ = [];
    planDays().forEach(d => slotsOf(d).forEach(w => AQ.push({ d, w })));
    AI = 0;
    ASEED = Date.now();
    ASKIP = new Set();
    if (!AQ.length) {
      close();
      toast('Alles schon geplant');
      return;
    }
    stepSheet();
  },
  apk(el) {
    const x = AQ[AI];
    setMeal(x.d, x.w, { r: el.dataset.r });
    save();
    render();
    AI++;
    ASKIP = new Set();
    stepSheet();
  },
  arer() {
    cands(AQ[AI].d, AQ[AI].w, 3, ASEED, ASKIP).forEach(r => ASKIP.add(r.id));
    ASEED++;
    stepSheet();
  },
  askp() {
    AI++;
    ASKIP = new Set();
    stepSheet();
  },
  aend() {
    close();
    ETAB = 'plan';
    render();
  },
  rdel(el) {
    const id = el.dataset.id;
    close();
    del(() => {
      S.recipes = S.recipes.filter(r => r.id !== id);
      S.meals = (S.meals || []).filter(m => m.r !== id);
      if (RSEED.some(b => b.id === id)) S.recDel = (S.recDel || []).concat(id);
    }, 'Rezept gelöscht');
  },
  step(el) {
    el.classList.toggle('done');
  },
  async cook(el) {
    if (COOK) {
      cookOff();
      const i = sheetBye.indexOf(cookOff);
      if (i >= 0) sheetBye.splice(i, 1);
      el.setAttribute('aria-checked', 'false');
      return toast('Kochmodus aus');
    }
    if (!('wakeLock' in navigator)) return toast('Dieser Browser kann den Bildschirm nicht wach halten');
    el.setAttribute('aria-checked', 'true');
    if (!(await cookLock())) {
      el.setAttribute('aria-checked', 'false');
      return toast('Bildschirm wach halten klappt gerade nicht (Energiesparmodus?)');
    }
    COOK = true;
    sheetBye.push(cookOff); // Rezept zu → Bildschirm darf wieder ausgehen
    toast('Kochmodus an – der Bildschirm bleibt an');
  },
  prefi(el) {
    const m = mem().find(x => x.id === el.dataset.m),
      w = el.dataset.id;
    // nichts → lieber nicht → No-Go → nichts
    if (!m) return close(); // inzwischen auf einem anderen Gerät entfernt
    const soft = (m.noi || []).includes(w),
      hard = (m.nog || []).includes(w);
    m.noi = (m.noi || []).filter(x => x !== w);
    m.nog = (m.nog || []).filter(x => x !== w);
    if (!soft && !hard) m.noi.push(w);
    else if (soft) m.nog.push(w);
    save();
    prefRe(m);
  },
  prefadd(el) {
    const m = mem().find(x => x.id === el.dataset.m);
    if (!m) return close(); // inzwischen auf einem anderen Gerät entfernt
    const w = ($('#noi-' + m.id).value || '').trim();
    if (!w) return;
    m.noi = m.noi || [];
    if (!m.noi.concat(m.nog || []).some(x => x.toLowerCase() === w.toLowerCase())) m.noi.push(w);
    save();
    prefRe(m);
    toast('„' + w + '“ ist für ' + m.name + ' abgewählt');
  },
};
