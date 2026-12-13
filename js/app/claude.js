/* Forest Wohnung – Rezept übernehmen: aus einem Link, kopiertem Text oder Fotos.
   Mit Claude (Anthropic-API) liest die App Rezeptseiten, Texte und Fotos und füllt das Rezept-Formular aus.
   Der API-Schlüssel bleibt nur auf diesem Gerät (localStorage forestHome.claude) und wird nie synchronisiert.
   Ohne Claude erkennt der eingebaute Erkenner (parseRecipeText in mengen.js) kopierten Text.
   Die Anthropic-Bibliothek (js/vendor/anthropic-sdk.js) wird erst beim ersten Gebrauch geladen.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */

/* ---- Schlüssel & Verbrauch – nur auf diesem Gerät ---- */
const CKEY = 'forestHome.claude'; // { key, use: { n, usd } }
const cGet = () => {
  try {
    return JSON.parse(localStorage.getItem(CKEY)) || {};
  } catch (e) {
    return {};
  }
};
const cSet = o => {
  try {
    localStorage.setItem(CKEY, JSON.stringify(Object.assign(cGet(), o)));
  } catch (e) {}
};
const cKey = () => cGet().key || '';
// „ca. 0,3 US-Cent“, „ca. 4 US-Cent“, „ca. 1,25 $“
const fmtUsd = x => {
  const c = x * 100,
    n = c < 10 ? +c.toFixed(1) : Math.round(c);
  if (c < 0.1) return 'unter 0,1 US-Cent';
  return c < 100 ? `ca. ${String(n).replace('.', ',')} US-Cent` : `ca. ${x.toFixed(2).replace('.', ',')} $`;
};
const cUse = x => {
  if (!(x > 0)) return;
  const u = cGet().use || { n: 0, usd: 0 };
  cSet({ use: { n: u.n + 1, usd: u.usd + x } });
};
// Kosten einer Antwort in Dollar. Claude Haiku 5.5 pro Million Token: 0,10 $ Eingabe / 0,50 $ Ausgabe,
// bei mehr als 100 000 Token Eingabe 0,50 $ / 2,50 $; Cache schreiben 1,25×, lesen 0,1× der Eingabe.
const cUsd = u => {
  if (!u) return 0;
  const it = (u.iterations || []).filter(x => x && typeof x.output_tokens === 'number');
  return (it.length ? it : [u]).reduce((s, x) => {
    const i = x.input_tokens || 0,
      w = x.cache_creation_input_tokens || 0,
      r = x.cache_read_input_tokens || 0,
      p = i + w + r > 1e5 ? 0.5 : 0.1;
    return s + ((i + w * 1.25 + r * 0.1) * p + (x.output_tokens || 0) * p * 5) / 1e6;
  }, 0);
};

/* ---- Anthropic-Bibliothek erst bei Bedarf laden ---- */
let CSDK = null;
const cSdk = () =>
  CSDK ||
  (CSDK = import(new URL('js/vendor/anthropic-sdk.js', document.baseURI).href).then(
    m => m.default,
    e => {
      CSDK = null;
      throw e;
    },
  ));

/* ---- Was Claude liefern soll ---- */
const CMODEL = 'claude-haiku-5-5';
const CTAGS = TAGS.map(t => t[0]).filter(t => t !== 'veggie');
const CSCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['ok', 'problem', 'name', 'emoji', 'serv', 'mins', 'health', 'region', 'season', 'tags', 'ing', 'steps'],
  properties: {
    ok: { type: 'boolean', description: 'true, wenn ein Rezept gefunden wurde' },
    problem: { type: 'string', description: 'ein Satz auf Deutsch: was los ist oder was fehlt; sonst leer' },
    name: { type: 'string' },
    emoji: { type: 'string' },
    serv: { type: 'integer', description: 'Portionen' },
    mins: { type: 'integer', description: 'Gesamtzeit in Minuten' },
    health: { type: 'integer', enum: HOPT.map(h => h[0]) },
    region: { type: 'string', enum: REG.map(r => r[0]) },
    season: { type: 'array', items: { type: 'string', enum: Object.keys(SEAS) } },
    tags: { type: 'array', items: { type: 'string', enum: CTAGS } },
    ing: { type: 'array', items: { type: 'string' }, description: 'eine Zutat pro Eintrag' },
    steps: { type: 'array', items: { type: 'string' }, description: 'ein Schritt pro Eintrag' },
  },
};
const CSYS = `Du überträgst Rezepte in die Koch-App eines Zwei-Personen-Haushalts in der Schweiz. Antworte mit dem JSON nach Schema.

Die Eingabe ist ein Link zu einer Rezeptseite, kopierter Rezepttext und/oder Fotos (Kochbuch, Zettel, Screenshot). Steht das Rezept nicht schon in der Eingabe, lade den Link mit web_fetch – rate nie ein Rezept nur aus der Adresse. Nimm das Hauptrezept der Seite, nicht Kommentare, Werbung oder verlinkte Rezepte. Gibt es mehrere Varianten, nimm die erste vollständige.

Schreibe alles auf Deutsch, wie man es in der Schweiz schreibt (ss statt ß). Übersetze fremdsprachige Rezepte.

- name: kurzer, klarer Name des Gerichts, höchstens 60 Zeichen, ohne Werbung wie „Das beste …“ oder „einfach & schnell“.
- emoji: genau ein passendes Essens-Emoji.
- serv: Portionen laut Rezept. Steht 0 oder nichts da, nimm Hinweise wie „pro Portion (1/4)“ = 4, sonst schätze aus den Mengen.
- mins: Gesamtzeit für Vorbereiten und Kochen in Minuten. Lange Wartezeiten (Marinieren, Teig über Nacht) nicht mitzählen, aber in den Schritten erwähnen.
- ing: eine Zutat pro Eintrag, mit den Mengen des Rezepts für serv Portionen. Form „Menge Einheit Zutat“, z. B. „200 g Spaghetti“, „1,5 dl Rahm“, „2 EL Olivenöl“, „1 Zwiebel“, „½ Bund Petersilie“. Die Menge steht als Zahl vorne (Dezimalkomma oder ½ ¼ ¾). Einheiten: g, kg, ml, dl, l, EL, TL, Msp., Prise, Dose, Bund, Pck., Stück, Becher, Glas, Scheibe, Zehe, Zweig, Handvoll. Rechne Cups, Unzen, Pfund und Sticks in g oder ml um. Ohne Menge nur die Zutat („Salz“, „Pfeffer“). Erfinde oder schätze nie Mengen: Steht statt einer Zahl ein Platzhalter („NaN“, „0“, leer), schreib nur die Zutat, ausser die Menge steht anderswo im Rezept (z. B. „ca. 50 g“ in Klammern oder in der Zubereitung). Zusätze in Klammern ans Ende, z. B. „1 Zwiebel (fein gehackt)“; kein Komma innerhalb einer Zutat. Zwischentitel wie „Für die Sauce“ weglassen.
- steps: die Zubereitung in klaren Schritten, je ein bis zwei Sätze, höchstens 12. Temperaturen in °C mit Ober-/Unterhitze oder Umluft, Zeiten in Minuten. Nichts dazuerfinden; fehlt die Anleitung, schreibe kurze, naheliegende Schritte.
- tags: alle zutreffenden Merkmale. huhn = Poulet, Huhn, Truthahn; speck = Speck, Bacon, Pancetta; rind = Rind, Kalb und anderes Fleisch ohne eigenen Tag (Wild, Ente, Kaninchen); schwein = Schweinefleisch, Schinken, Wurst; lamm = Lamm, Ziege; fisch = Fisch; meer = Crevetten, Muscheln, Tintenfisch und andere Meeresfrüchte; scharf = deutlich scharf; laktose = enthält Milch, Rahm, Butter, Käse oder Joghurt; gluten = enthält Weizen, Dinkel, Gerste oder Roggen (Mehl, Pasta, Brot, Couscous, normale Sojasauce); nuss = enthält Nüsse, Mandeln oder Erdnüsse. Ohne Fleisch und Fisch ist das Gericht vegetarisch – dafür gibt es keinen Tag.
- region: ch Schweiz, de Deutschland & Österreich, it Italien, med Mittelmeer & Orient (Griechenland, Spanien, Türkei, Nahost, Nordafrika), asia Asien, ind Indien, lat Lateinamerika, int alles andere.
- season: Jahreszeiten, in die das Gericht besonders passt (fr Frühling, so Sommer, he Herbst, wi Winter). Nur bei saisonalen Hauptzutaten (Spargel, Bärlauch, Beeren, Kürbis, Marroni) oder typischen Saisongerichten (Raclette, Fondue, kalte Sommersalate); sonst leer = ganzjährig.
- health: 90 sehr gesund (viel Gemüse, mager, Vollkorn), 75 gesund, 60 ausgewogen, 40 Gönn-Essen (frittiert, viel Rahm, Käse oder Zucker).
- ok und problem: Findest du kein Rezept (Seite nicht erreichbar, kein Rezept darauf, Foto unlesbar), setze ok=false, erkläre in problem in einem Satz, was los ist, und lass name, ing und steps leer. Ist das Rezept da, aber unvollständig (z. B. fehlen bei mehreren Zutaten die Mengen, weil die Seite sie erst im Browser ausrechnet), setze ok=true, übernimm alles Vorhandene und nenne in problem kurz, was fehlt. Sonst ok=true und problem leer.`;

/* ---- Eingabe ---- */
const CURL = /\bhttps?:\/\/[^\s<>"']+|\bwww\.[^\s<>"']+\.[^\s<>"']+/i;
const cUrl = t => {
  const m = String(t || '').match(CURL);
  return m ? (/^www\./i.test(m[0]) ? 'https://' : '') + m[0].replace(/[),.;:!?»"']+$/, '') : '';
};
let CIMG = []; // gewählte Fotos: { url: Vorschau (data:), parts: JPEG-Abschnitte als Base64 }
const cContent = (txt, imgs) => {
  const u = cUrl(txt); // „www.…“ ohne https:// – web_fetch lädt nur Adressen, die wörtlich dastehen
  return [
    ...imgs.map(data => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })),
    {
      type: 'text',
      text:
        (txt
          ? 'Eingabe:\n' + txt + (u && !txt.includes(u) ? '\n\nLink: ' + u : '')
          : imgs.length > 1
            ? `Das Rezept steht auf diesen ${imgs.length} Bildern.`
            : 'Das Rezept steht auf diesem Foto.') +
        (CIMG.some(x => x.parts.length > 1)
          ? '\n\nLange Screenshots sind von oben nach unten in Abschnitte geteilt, die sich leicht überlappen: Zeilen, die doppelt vorkommen, nur einmal übernehmen. Die Mengen stehen in der Zutatenliste.'
          : ''),
    },
  ];
};
// Fotos verkleinern (lange Seite höchstens 1568 px, mehr liest Claude ohnehin nicht) und als JPEG verschicken.
// Lange Screenshots in überlappende Abschnitte teilen, sonst würde die Schrift unlesbar klein.
const CTILE = 1500, // Abschnittshöhe
  CLAP = 120, // Überlappung, damit keine Zeile zerschnitten wird
  CMAXT = 12; // höchstens so viele Abschnitte pro Bild
const cShrink = async file => {
  let src,
    u = '';
  try {
    src = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (e) {
    u = URL.createObjectURL(file);
    src = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = u;
    });
  }
  const w = src.naturalWidth || src.width,
    h = src.naturalHeight || src.height,
    jpg = (sy, sh, cw, ch) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(cw));
      c.height = Math.max(1, Math.round(ch));
      c.getContext('2d').drawImage(src, 0, sy, w, sh, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85);
    },
    urls = [];
  if (h <= w * 2.2) {
    const k = Math.min(1, 1568 / Math.max(w, h));
    urls.push(jpg(0, h, w * k, h * k));
  } else {
    // Breite höchstens 1100 px; passt es nicht in CMAXT Abschnitte, weiter verkleinern
    let k = Math.min(1, 1100 / w);
    const need = sc => Math.ceil((h * sc - CLAP) / (CTILE - CLAP));
    if (need(k) > CMAXT) k = (CMAXT * (CTILE - CLAP) + CLAP) / h;
    const step = (CTILE - CLAP) / k,
      th = CTILE / k;
    for (let y = 0; y < h - CLAP / k; y += step) {
      const sh = Math.min(th, h - y);
      urls.push(jpg(y, sh, w * k, sh * k));
    }
  }
  if (src.close) src.close();
  if (u) URL.revokeObjectURL(u);
  return { url: urls[0], parts: urls.map(x => x.slice(x.indexOf(',') + 1)) };
};
const cThumbHtml = () =>
  CIMG.map(
    (x, i) =>
      `<span class="impth"><img src="${x.url}" alt="Foto ${i + 1}"><button type="button" class="impx" data-a="rfx" data-i="${i}" aria-label="Foto ${i + 1} entfernen">×</button></span>`,
  ).join('');
const cThumbs = () => {
  const b = $('#impi');
  if (b) b.innerHTML = cThumbHtml();
};

/* ---- Claude fragen ---- */
const cRun = async (SDK, job, txt, imgs, step) => {
  const client = new SDK({ apiKey: cKey(), dangerouslyAllowBrowser: true }),
    url = cUrl(txt),
    messages = [{ role: 'user', content: cContent(txt, imgs) }];
  let container = null,
    msg = null,
    wf = 'web_fetch_20260318';
  // pause_turn: Claude hat auf dem Server eine Pause eingelegt (z. B. lange Seite) – Antwort anhängen und weitermachen
  for (let turn = 0; turn < 5 && !job.dead;) {
    const s = client.messages.stream({
      model: CMODEL,
      max_tokens: 16000,
      system: CSYS,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: CSCHEMA } },
      // höchstens 3 Seiten à 30 000 Token: bleibt unter der 100 000-Token-Preisstufe
      ...(url ? { tools: [{ type: wf, name: 'web_fetch', max_uses: 3, max_content_tokens: 30000 }] } : {}),
      ...(container ? { container } : {}),
      messages,
    });
    job.stream = s;
    s.on('streamEvent', ev => {
      if (ev.type === 'content_block_start') step(ev.content_block);
    });
    try {
      msg = await s.finalMessage();
    } catch (e) {
      // Neuere web_fetch-Version abgewiesen (kostet nichts): einmal mit der einfachen Version versuchen
      if (url && wf === 'web_fetch_20260318' && !turn && !job.dead && e instanceof SDK.BadRequestError) {
        wf = 'web_fetch_20250910';
        continue;
      }
      throw e;
    }
    job.usd += cUsd(msg.usage);
    turn++;
    if (msg.stop_reason !== 'pause_turn') break;
    if (msg.container && msg.container.id) container = msg.container.id;
    messages.push({ role: 'assistant', content: msg.content });
  }
  return msg;
};
const cE = m => Object.assign(new Error(m), { cmsg: m });
const cJson = content => {
  const t = content.filter(b => b.type === 'text').map(b => b.text);
  for (const s of [t[t.length - 1], t.join('')])
    try {
      return JSON.parse(s);
    } catch (e) {}
  const all = t.join(''),
    a = all.indexOf('{'),
    b = all.lastIndexOf('}');
  try {
    return a >= 0 && b > a ? JSON.parse(all.slice(a, b + 1)) : null;
  } catch (e) {
    return null;
  }
};
// Antwort prüfen und in sichere, passende Werte für das Formular bringen
const cResult = msg => {
  if (!msg) throw cE('Abgebrochen.');
  if (msg.stop_reason === 'refusal') throw cE('Claude kann dieses Rezept leider nicht übernehmen.');
  if (msg.stop_reason === 'max_tokens') throw cE('Das Rezept wurde zu lang. Bitte nur das Rezept selbst einfügen.');
  if (msg.stop_reason === 'pause_turn') throw cE('Claude ist nicht fertig geworden. Bitte nochmal versuchen.');
  const j = cJson(msg.content || []);
  if (!j || typeof j !== 'object') throw cE('Claude hat keine lesbare Antwort geschickt. Bitte nochmal versuchen.');
  const str = (v, n) =>
      String(v == null ? '' : v)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, n),
    list = (a, n, len) =>
      (Array.isArray(a) ? a : [])
        .map(x => str(x, len))
        .filter(Boolean)
        .slice(0, n),
    int = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Math.round(+v) || d)),
    keys = (a, ok) => [...new Set((Array.isArray(a) ? a : []).filter(x => ok.includes(x)))],
    r = {
      problem: str(j.problem, 300),
      name: str(j.name, 80),
      emoji: str(j.emoji, 8),
      serv: int(j.serv, 1, 24, 2),
      mins: int(j.mins, 1, 600, 30),
      health: HOPT.some(h => h[0] === j.health) ? j.health : 60,
      region: REG.some(x => x[0] === j.region) ? j.region : 'int',
      season: keys(j.season, Object.keys(SEAS)),
      tags: keys(j.tags, CTAGS),
      ing: list(j.ing, 60, 200),
      steps: list(j.steps, 30, 600),
    };
  r.ok = j.ok !== false && !!(r.name || r.ing.length || r.steps.length);
  return r;
};
const cErr = (e, S) => {
  if (e && e.cmsg) return e.cmsg;
  if (!S) return 'Claude konnte nicht geladen werden. Bist du online?';
  if (e instanceof S.AuthenticationError) return 'Der Claude-Schlüssel stimmt nicht (mehr).';
  if (e instanceof S.PaymentRequiredError)
    return 'Das Claude-Guthaben ist aufgebraucht. In der Claude Console unter Billing aufladen.';
  if (e instanceof S.PermissionDeniedError) return 'Dieser Schlüssel darf Claude nicht verwenden.';
  if (e instanceof S.NotFoundError) return 'Dein Anthropic-Konto hat keinen Zugriff auf Claude Haiku 5.5.';
  if (S.EnforcedSpendLimitReachedError && e instanceof S.EnforcedSpendLimitReachedError)
    return 'Das Monatslimit in der Claude Console ist erreicht.';
  if (e instanceof S.RateLimitError) return 'Gerade zu viele Anfragen. Bitte in einer Minute nochmal versuchen.';
  if (e instanceof S.BadRequestError) return 'Claude hat die Anfrage nicht angenommen: ' + (e.apiMessage || e.message);
  if (e instanceof S.APIConnectionError) return 'Keine Verbindung zu Claude. Bist du online?';
  if (e instanceof S.InternalServerError) return 'Claude ist gerade überlastet. Bitte gleich nochmal versuchen.';
  if (e instanceof S.APIError)
    return e.type === 'overloaded_error' || e.type === 'api_error'
      ? 'Claude ist gerade überlastet. Bitte gleich nochmal versuchen.'
      : 'Claude meldet einen Fehler: ' + (e.apiMessage || e.message);
  return 'Claude konnte das Rezept nicht lesen. Bitte nochmal versuchen.';
};

/* ---- Formular ausfüllen (Claude oder eingebauter Erkenner) ---- */
const fillRec = (p, full) => {
  const f = $('#sb form[data-form="recipe"]');
  if (!f) return;
  const el = f.elements,
    set = (n, v) => {
      if (!el[n] || v === '' || v === 0 || v == null) return;
      el[n].value = v;
      el[n].classList.remove('flash');
      void el[n].offsetWidth;
      el[n].classList.add('flash');
    };
  set('name', p.name);
  set('serv', p.serv);
  set('mins', p.mins);
  if (p.ing.length) {
    set('ing', p.ing.join('\n'));
    el.ing.rows = Math.min(12, Math.max(4, p.ing.length + 1));
  }
  if (p.steps.length) {
    set('steps', p.steps.join('\n'));
    el.steps.rows = Math.min(14, Math.max(4, p.steps.length * 2 + 1));
  }
  TAGS.forEach(g => {
    const c = el['tag_' + g[0]];
    if (c) c.checked = p.tags.includes(g[0]);
  });
  if (full) {
    set('emoji', p.emoji);
    set('health', String(p.health));
    set('region', p.region);
    Object.keys(SEAS).forEach(k => {
      const c = el['sea_' + k];
      if (c) c.checked = p.season.includes(k);
    });
  } else if (!el.emoji.value.trim() || el.emoji.value.trim() === '🍽') {
    const e = { huhn: '🍗', rind: '🥩', schwein: '🥓', speck: '🥓', lamm: '🍖', fisch: '🐟', meer: '🦐' },
      m = p.tags.find(g => e[g]);
    el.emoji.value = m
      ? e[m]
      : /suppe/i.test(p.name)
        ? '🍲'
        : /salat/i.test(p.name)
          ? '🥗'
          : /pasta|spaghetti|nudel/i.test(p.name)
            ? '🍝'
            : '🍽';
  }
  const d = $('#sb details.imp');
  if (d) d.open = false;
  const pn = $('#sh .pn');
  if (pn) pn.scrollTo({ top: 0, behavior: 'smooth' });
};
const localImport = (txt, note) => {
  const p = parseRecipeText(txt),
    hit = p.ing.length || p.steps.length;
  fillRec(p);
  hap(hit ? 'success' : 'warn');
  toast(
    note ||
      (hit
        ? `Erkannt: ${p.ing.length} Zutaten, ${p.steps.length} Schritte – bitte kurz prüfen`
        : 'Nichts erkannt – Zutaten und Schritte bitte von Hand eintragen'),
  );
};

/* ---- Oberfläche im Rezept-Formular ---- */
const goLabel = () => (cKey() ? '✨ Mit Claude erkennen' : '✨ Erkennen');
const CHINT = 'Mit Claude klappt es auch mit einem Link oder Foto.';
const impHtml = (open, imp) => {
  if (!imp) CIMG = [];
  const k = cKey(),
    clip = navigator.clipboard && navigator.clipboard.readText;
  return `<details class="imp"${open || imp ? ' open' : ''}><summary>${k ? '✨ Rezept aus Link, Text oder Foto' : '📋 Rezept aus Text erkennen'}</summary><p class="mut">${
    k
      ? 'Link zu einem Rezept, kopierten Text oder Fotos (z. B. aus dem Kochbuch) – Claude liest alles und füllt das Formular aus.'
      : 'Rezept von einer Webseite, aus WhatsApp oder den Notizen kopieren und hier einfügen. Die App erkennt Name, Portionen, Zeit, Zutaten und Schritte.'
  } Danach kannst du alles prüfen und anpassen.</p><textarea id="impt" rows="${k ? 3 : 6}" placeholder="${k ? 'Link oder Rezepttext einfügen …' : 'Rezepttext hier einfügen …'}">${esc((imp && imp.txt) || '')}</textarea><div id="impi" class="impi">${cThumbHtml()}</div><div class="row impb">${clip ? '<button type="button" class="btn grow" data-a="rclip">📋 Einfügen</button>' : ''}${k ? '<button type="button" class="btn grow" data-a="rfoto">📷 Foto</button><input type="file" id="impf" accept="image/*" multiple hidden>' : ''}</div><button type="button" class="btn p w" id="impgo" data-a="rimp">${goLabel()}</button><p class="impst mut" id="impst" aria-live="polite">${k ? '' : esc(CHINT) + ' <button type="button" class="lnk" data-a="ckey">Claude verbinden</button>'}</p></details>`;
};
const cSt = (html, cls) => {
  const s = $('#impst');
  if (!s) return;
  s.className = 'impst mut' + (cls ? ' ' + cls : '');
  s.innerHTML = html;
};
const cBusy = on => {
  const d = $('#sb details.imp');
  if (!d) return;
  d.classList.toggle('busy', on);
  d.querySelectorAll('textarea,button:not([data-a="rstop"])').forEach(x => (x.disabled = on));
  const g = $('#impgo');
  if (g) g.innerHTML = on ? '<i class="spin" aria-hidden="true"></i>Claude arbeitet …' : goLabel();
};
const CSTEP = b =>
  b.type === 'server_tool_use'
    ? b.name === 'web_fetch'
      ? 'Claude öffnet den Link …'
      : 'Claude sucht das Rezept auf der Seite …'
    : b.type === 'web_fetch_tool_result'
      ? 'Seite geladen, Claude liest das Rezept …'
      : b.type === 'text'
        ? 'Claude füllt das Formular aus …'
        : '';
let CJOB = null; // laufendes Erkennen: { stream, dead, usd }
const cStop = job => {
  if (!job || job.dead) return;
  job.dead = true;
  try {
    if (job.stream) job.stream.abort();
  } catch (e) {}
  if (CJOB === job) CJOB = null;
};
const cImport = async txt => {
  const form = $('#sb form[data-form="recipe"]');
  if (!form || CJOB) return;
  const job = (CJOB = { stream: null, dead: false, usd: 0 }),
    bye = () => cStop(job),
    url = cUrl(txt),
    imgs = CIMG.flatMap(x => x.parts),
    step = m => {
      if (!job.dead && m) cSt(esc(m) + ' <button type="button" class="lnk" data-a="rstop">Abbrechen</button>');
    };
  sheetBye.push(bye); // Blatt zu oder ein anderes geöffnet → Erkennen abbrechen
  cBusy(true);
  step(
    CIMG.length
      ? CIMG.length > 1
        ? 'Claude liest die Fotos …'
        : 'Claude liest das Foto …'
      : url
        ? 'Claude öffnet den Link …'
        : 'Claude liest das Rezept …',
  );
  let SDK = null;
  try {
    SDK = await cSdk();
    if (job.dead) return;
    const msg = await cRun(SDK, job, txt, imgs, b => step(CSTEP(b)));
    if (job.dead || !document.contains(form)) return;
    const r = cResult(msg);
    if (!r.ok) {
      cSt(
        esc(r.problem || 'Kein Rezept gefunden.') +
          (url ? ' Tipp: Den Rezepttext auf der Seite markieren, kopieren und hier einfügen.' : ''),
        'err',
      );
      hap('warn');
      return;
    }
    fillRec(r, true);
    if (r.problem) {
      // unvollständig (z. B. Mengen fehlen): Eingabe stehen lassen, damit ein Foto dazu und nochmal geht
      $('#sb details.imp').open = true;
      cSt(
        `⚠ ${esc(r.problem)} Tipp: Screenshot der Zutatenliste mit 📷 Foto dazunehmen und nochmal erkennen. · ${fmtUsd(job.usd)}`,
        'err',
      );
      hap('warn');
      toast('Übernommen, aber unvollständig – bitte prüfen');
      return;
    }
    CIMG = [];
    cThumbs();
    $('#impt').value = '';
    cSt(`✓ Erkannt · ${r.ing.length} Zutaten, ${r.steps.length} Schritte · ${fmtUsd(job.usd)}`, 'ok');
    hap('success');
    toast(`Erkannt – bitte kurz prüfen (${fmtUsd(job.usd)})`);
  } catch (e) {
    if (job.dead) return;
    // Text ohne Link: dann eben mit dem eingebauten Erkenner
    if ((!SDK || e instanceof SDK.APIConnectionError) && txt && !url && !imgs.length) {
      cSt('Claude war nicht erreichbar, darum ohne Claude erkannt.', 'err');
      localImport(txt, 'Claude nicht erreichbar – ohne Claude erkannt, bitte prüfen');
      return;
    }
    cSt(
      esc(cErr(e, SDK)) +
        (SDK && e instanceof SDK.AuthenticationError
          ? ' <button type="button" class="lnk" data-a="ckey">Schlüssel ändern</button>'
          : ''),
      'err',
    );
    hap('warn');
  } finally {
    cUse(job.usd);
    const i = sheetBye.indexOf(bye);
    if (i >= 0) sheetBye.splice(i, 1);
    if (!job.dead) {
      if (CJOB === job) CJOB = null;
      cBusy(false);
    }
  }
};

/* ---- Einstellungen: Claude verbinden ---- */
const claudeHtml = () => {
  const k = cKey(),
    u = cGet().use;
  return `<div class="day">Claude</div><div class="it"><span class="grow"><b>Rezepte mit Claude erkennen</b><div class="mut">${
    k
      ? `Verbunden ✓ · Link, Text oder Foto → fertiges Rezept${u && u.n ? ` · bisher ${u.n}× genutzt, zusammen ${fmtUsd(u.usd)}` : ''}`
      : 'Link, Text oder Foto → fertiges Rezept. Braucht einen eigenen API-Schlüssel von Anthropic.'
  }</div></span></div><button class="btn w" data-a="ckey">${k ? 'Schlüssel ändern' : 'Claude verbinden'}</button>`;
};
let CRET = null; // nach dem Verbinden zurück ins Rezept-Formular: { id, txt }
const ckeySheet = ret => {
  CRET = ret || null;
  const k = cKey();
  openSheet(
    'Claude verbinden',
    `<p class="mut" style="margin-top:0">Claude liest Rezepte aus Links, kopiertem Text und Fotos und füllt das Formular aus. Dafür braucht die App einen API-Schlüssel von Anthropic. Er wird nur auf diesem Handy gespeichert, nicht im gemeinsamen Haushalt.</p>
<ol class="kst"><li>Auf <b>platform.claude.com</b> anmelden (eigenes Konto, unabhängig vom Claude-Abo) und unter <b>Billing</b> Guthaben laden.</li><li>Unter <b>API keys</b> einen Schlüssel erstellen und kopieren.</li><li>Hier einfügen und speichern.</li></ol>
<a class="btn w" href="https://platform.claude.com/keys/api-keys" target="_blank" rel="noopener">API-Schlüssel erstellen ↗</a>
<label class="fld" style="margin-top:14px">API-Schlüssel<input id="ckin" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k ? 'gespeichert: …' + esc(k.slice(-4)) : 'sk-ant-…'}"></label>
<button class="btn p w" data-a="cksave">Speichern & prüfen</button><p class="impst mut" id="ckst" aria-live="polite"></p>
${k ? '<button class="btn w ghost dz" data-a="ckdel">Schlüssel von diesem Handy löschen</button>' : ''}
<p class="mut">Kosten: meist unter 2 US-Cent pro Rezept (Claude Haiku 5.5), direkt über dein Anthropic-Guthaben. Tipp: In der Console ein monatliches Limit setzen.</p>`,
    1,
  );
};
const CA = {
  rimp() {
    const t = $('#impt'),
      txt = t ? t.value.trim() : '';
    if (!$('#sb form[data-form="recipe"]') || CJOB) return;
    if (!txt && !CIMG.length) {
      toast(cKey() ? 'Erst Link, Rezepttext oder Foto einfügen' : 'Erst den Rezepttext einfügen');
      if (t) t.focus();
      return;
    }
    if (cKey()) return cImport(txt);
    // Nur ein Link: den kann der Browser nicht selbst lesen
    if (cUrl(txt) && txt.replace(CURL, '').trim().length < 40) {
      cSt(
        'Links kann nur Claude öffnen. <button type="button" class="lnk" data-a="ckey">Claude verbinden</button> – oder den Rezepttext auf der Seite kopieren und hier einfügen.',
        'err',
      );
      hap('warn');
      return;
    }
    localImport(txt);
  },
  async rclip() {
    try {
      const t = await navigator.clipboard.readText(),
        el = $('#impt');
      if (!t || !t.trim()) return toast('Die Zwischenablage ist leer');
      if (!el || el.disabled) return;
      el.value = t.trim();
      // Ohne Claude gleich erkennen; mit Claude erst auf „Mit Claude erkennen“ (kostet etwas, evtl. noch Fotos dazu)
      if (!cKey()) return A.rimp();
      el.classList.remove('flash');
      void el.offsetWidth;
      el.classList.add('flash');
    } catch (e) {
      toast('Lange ins Feld tippen und „Einfügen“ wählen');
      const t = $('#impt');
      if (t) t.focus();
    }
  },
  rfoto() {
    if (CIMG.length >= 5) return toast('Höchstens 5 Fotos');
    const f = $('#impf');
    if (f) f.click();
  },
  rfx(el) {
    CIMG.splice(+el.dataset.i, 1);
    cThumbs();
  },
  rstop() {
    if (!CJOB) return;
    cStop(CJOB);
    cBusy(false);
    cSt('Abgebrochen.');
  },
  ckey() {
    const f = $('#sb form[data-form="recipe"]');
    ckeySheet(
      f ? { id: f.elements.id ? f.elements.id.value : '', txt: (($('#impt') || {}).value || '').trim() } : null,
    );
  },
  async cksave(el) {
    const inp = $('#ckin'),
      v = ((inp && inp.value) || '').replace(/\s+/g, '');
    if (!v) {
      toast('Erst den Schlüssel einfügen');
      if (inp) inp.focus();
      return;
    }
    const st = (m, c) => {
      const s = $('#ckst');
      if (s) {
        s.className = 'impst mut' + (c ? ' ' + c : '');
        s.textContent = m;
      }
    };
    el.disabled = true;
    st('Schlüssel wird geprüft …');
    let SDK = null,
      ok = false;
    try {
      SDK = await cSdk();
      await new SDK({ apiKey: v, dangerouslyAllowBrowser: true, maxRetries: 1 }).models.retrieve(CMODEL);
      ok = true;
    } catch (e) {
      // Offline: trotzdem speichern, geprüft wird beim ersten Rezept
      if (!(SDK && e instanceof SDK.APIConnectionError)) {
        el.disabled = false;
        hap('warn');
        return st(
          SDK && e instanceof SDK.AuthenticationError
            ? 'Dieser Schlüssel stimmt nicht. Bitte nochmal vollständig kopieren und einfügen.'
            : cErr(e, SDK),
          'err',
        );
      }
    }
    cSet({ key: v });
    if (!$('#ckin')) return; // Blatt inzwischen geschlossen
    hap('success');
    toast(ok ? 'Claude ist verbunden ✓' : 'Gespeichert – geprüft wird, sobald du online bist');
    const r = CRET;
    CRET = null;
    if (r) recForm(r.id || null, { txt: r.txt, go: !!(r.txt || CIMG.length) });
    else A.more();
  },
  ckdel() {
    const old = cKey();
    cSet({ key: '' });
    A.more();
    toast('Claude-Schlüssel gelöscht', () => {
      cSet({ key: old });
      if (!$('#sh').hidden && $('#st').textContent === 'Einstellungen') A.more();
    });
  },
};
// Fotos aus der Kamera oder Galerie
document.addEventListener('change', async e => {
  if (e.target.id !== 'impf') return;
  const fs = [...e.target.files].slice(0, 5 - CIMG.length);
  e.target.value = '';
  if (!fs.length) return;
  cSt('Foto wird vorbereitet …');
  for (const f of fs)
    try {
      CIMG.push(await cShrink(f));
    } catch (x) {
      toast('Dieses Foto kann ich nicht öffnen');
    }
  cThumbs();
  cSt('');
});
Object.assign(A, CA);
Object.assign(HK, {
  rimp: 'light',
  rclip: 'light',
  rfoto: 'light',
  rfx: 'select',
  rstop: 'select',
  ckey: 'light',
  cksave: 'medium',
  ckdel: 'medium',
});
