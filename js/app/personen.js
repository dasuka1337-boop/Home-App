/* Forest Wohnung – Personen & Geräte: hinzufügen, bearbeiten, entfernen, „Wer bist du?“.
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
const setMe = id => {
  try {
    id ? localStorage.setItem(ME, id) : localStorage.removeItem(ME);
  } catch (e) {}
};
const nameKey = n =>
  String(n || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '')
    .toLowerCase();
const sameName = (n, not) => (S.members || []).find(m => m.id !== not && nameKey(m.name) === nameKey(n));
// Namen, die klar ein gemeinsames Gerät sind
const DEVNAME = /^(wand|wall)(display|panel|tablet)/;

/* Zuständigkeiten lösen, wenn jemand entfernt wird oder zum Gerät wird. Gibt eine Funktion zurück, die alles
   wieder herstellt (über die ID, weil der Abgleich Einträge austauschen kann). */
const release = id => {
  const back = [],
    L = S.members || [],
    at = L.findIndex(m => m.id === id),
    next = L.slice(at + 1)
      .concat(L.slice(0, Math.max(0, at)))
      .find(m => !isDev(m) && m.id !== id),
    from = wk(today());
  const set = (c, o, k, v) => {
    const old = o[k],
      oid = o.id;
    o[k] = v;
    back.push(() => {
      const x = (S[c] || []).find(y => y.id === oid);
      if (x && x[k] === v) x[k] = old;
    });
  };
  const drop = (c, f) => {
    const out = (S[c] || []).filter(f);
    if (!out.length) return;
    S[c] = S[c].filter(x => !f(x));
    back.push(() => out.forEach(x => S[c].some(y => y.id === x.id) || S[c].push(x)));
  };
  (S.tasks || []).forEach(t => {
    const n = t.rot && next ? next.id : '';
    if (t.as === id) set('tasks', t, 'as', n);
    if (t.asPrev === id) set('tasks', t, 'asPrev', n);
  });
  (S.events || []).forEach(e => {
    if (e.for === id && (e.rep || e.date >= today())) set('events', e, 'for', '');
  });
  drop('meals', x => x.who === id && x.date >= from);
  drop('away', x => x.m === id && x.date >= from);
  return () => back.forEach(f => f());
};

/* Früher wurde das Wanddisplay als Person angelegt: einmalig zum Gerät machen (nicht, wenn jemand den Eintrag
   selbst bearbeitet hat). Läuft wie alle Anpassungen erst nach dem Abgleich (migM). */
const devFix = () => {
  let ch = false;
  mem().forEach(m => {
    if (m.ed || !DEVNAME.test(nameKey(m.name)) || !mem().some(x => !DEVNAME.test(nameKey(x.name)))) return;
    release(m.id);
    m.role = 'geraet';
    ch = true;
  });
  return ch;
};
if (!(window.HomeSync && HomeSync.configured())) migM();

/* ---- Blätter ---- */
const persIcon = m => (isDev(m) ? ic('screen') : av(m.id));
const persRow = (m, a, sub) =>
  `<button class="ml pm" data-a="${a}" data-id="${esc(m.id)}">${persIcon(m)}<span class="grow">${esc(m.name)}${sub ? `<small>${sub}</small>` : ''}</span>${a === 'pedit' ? '<span class="mut">›</span>' : ''}</button>`;
const TYPES = [
  ['user', 'Person'],
  ['geraet', 'Gemeinsames Gerät (z. B. Wanddisplay)'],
];
const pickWho = () => {
  const G = (S.members || []).filter(isDev);
  openSheet(
    'Wer bist du?',
    `<p class="mut">Damit alle sehen, wer was gemacht hat. Wird nur auf diesem Gerät gemerkt.</p>${mem()
      .map(m => persRow(m, 'iam'))
      .join(
        '',
      )}${G.length ? `<div class="day">Gemeinsames Gerät</div>${G.map(m => persRow(m, 'iam')).join('')}` : ''}<div class="day">Nicht dabei?</div><form data-form="member"><input type="hidden" name="self" value="1">${field(F.member.f[0])}${field(F.member.f[1])}<button class="btn p w" type="submit">Hinzufügen</button></form>`,
    1,
  );
};
const persSub = m => {
  const n = (S.tasks || []).filter(t => t.as === m.id && !isDone(t)).length;
  return [
    ich() && ich().id === m.id ? (isDev(m) ? 'dieses Gerät' : 'das bist du') : '',
    !isDev(m) && n ? `${n} ${n === 1 ? 'Aufgabe' : 'Aufgaben'} offen` : '',
  ]
    .filter(Boolean)
    .join(' · ');
};
const persSheet = () => {
  const G = (S.members || []).filter(isDev),
    ok = WAND || !!ich(), // auch am Wanddisplay und an gemeinsamen Geräten
    row = m =>
      ok
        ? persRow(m, 'pedit', persSub(m))
        : `<div class="ml pm">${persIcon(m)}<span class="grow">${esc(m.name)}<small>${persSub(m)}</small></span></div>`;
  openSheet(
    'Personen & Geräte',
    `<p class="mut" style="margin-top:0">${ok ? 'Antippen zum Bearbeiten. Alle im Haushalt dürfen hier alles ändern, es gilt auf allen Geräten.' : 'Wähle zuerst, wer du bist. Danach kannst du hier alles bearbeiten.'}</p>${ok ? '' : '<button class="btn p w" data-a="whoami">Person auswählen</button>'}
<div class="day">Personen</div>${mem().map(row).join('')}
<div class="day">Gemeinsame Geräte</div>${G.map(row).join('')}<p class="mut">${G.length ? 'Geräte essen nicht mit und sind nie im Putzplan dran.' : 'Keine. Zum Beispiel ein Wanddisplay: Es isst nicht mit und ist nie im Putzplan dran.'}</p>
${ok ? `<button class="btn p w" data-a="padd">${ic('plus')}Hinzufügen</button>` : ''}${ok && window.HomeSync && HomeSync.inviteLink() ? '<button class="btn w" data-a="wlink" style="margin-top:8px">🖥 Link fürs Wanddisplay kopieren</button>' : ''}<button class="btn w" data-a="more" style="margin-top:8px">Fertig</button>`,
    1,
  );
};
const lastPerson = m => !isDev(m) && mem().length < 2;
const persForm = m => {
  const used = mem().map(avc),
    col = m && !isDev(m) ? avc(m) : [0, 1, 2, 3, 4, 5, 6, 7].find(i => !used.includes(i)) || 0;
  openSheet(
    m ? m.name : 'Hinzufügen',
    `<form data-form="member" autocomplete="off">${m ? `<input type="hidden" name="id" value="${esc(m.id)}">` : ''}${field(F.member.f[0], m && m.name)}${m && lastPerson(m) ? '' : field(F.member.f[1], m && m.role)}<fieldset class="pcol"><legend>Farbe</legend>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<label><input type="radio" name="col" value="${i}" aria-label="Farbe ${i + 1}"${i === col ? ' checked' : ''}><span class="av av${i}">✓</span></label>`).join('')}</fieldset><button class="btn p w" type="submit">${m ? 'Speichern' : 'Hinzufügen'}</button></form>${m && !isDev(m) ? `<button class="btn w" data-a="prefs" data-id="${esc(m.id)}" style="margin-top:8px">🍽 Essensvorlieben</button>` : ''}${
      !m
        ? ''
        : lastPerson(m)
          ? '<p class="mut">Mindestens eine Person muss im Haushalt bleiben.</p>'
          : `<button class="btn w dz" data-a="prm" data-id="${esc(m.id)}" style="margin-top:8px">${ic('trash')}Entfernen</button>`
    }<button class="btn w ghost" data-a="pers" style="margin-top:8px">Zurück</button>`,
    1,
  );
};
const persBy = id => (S.members || []).find(x => x.id === id);

F.member = {
  t: 'Hinzufügen',
  f: [
    ['name', 'Name', 'text', '', 1],
    ['role', 'Art', 'select', 'user', 0, TYPES],
  ],
  ok: d => {
    const name = d.name.trim(),
      m = d.id && persBy(d.id),
      // gleicher Name nur gesperrt, wenn er neu vergeben wird (alte Doppel lassen sich weiter bearbeiten)
      twin = m && nameKey(m.name) === nameKey(name) ? null : sameName(name, d.id);
    if (d.id && !m) {
      toast('Diesen Eintrag gibt es nicht mehr');
      return persSheet;
    }
    if (twin) {
      if (!d.self) {
        toast(`„${twin.name}“ gibt es schon`);
        return false;
      }
      // „Wer bist du?“ mit bekanntem Namen: kein Doppel anlegen, sondern den vorhandenen Eintrag nehmen
      setMe(twin.id);
      toast('Dieses Gerät ist jetzt ' + twin.name);
      window.HomePush && HomePush.refresh(me());
      return;
    }
    const role = ROLES[d.role] ? d.role : m ? m.role : 'user',
      o = { name, role, ed: 1 }; // ed = selbst bearbeitet, wird nicht mehr automatisch zum Gerät
    if (role === 'user' && d.col !== undefined) o.col = +d.col;
    if (m) {
      if (role === 'geraet' && !isDev(m)) {
        if (lastPerson(m)) {
          toast('Mindestens eine Person muss bleiben');
          return false;
        }
        release(m.id);
      }
      Object.assign(m, o);
      toast('Gespeichert');
      if (ich() === m) window.HomePush && HomePush.refresh(me(), true);
    } else {
      const n = Object.assign({ id: uid(), no: [] }, o);
      (S.members = S.members || []).push(n);
      if (d.self) setMe(n.id);
      toast(name + ' hinzugefügt');
      if (d.self) {
        window.HomePush && HomePush.refresh(me());
        return;
      }
    }
    return persSheet;
  },
};

Object.assign(A, {
  pers: persSheet,
  padd() {
    persForm();
  },
  pedit(el) {
    const m = persBy(el.dataset.id);
    m ? persForm(m) : persSheet();
  },
  prm(el) {
    const m = persBy(el.dataset.id);
    if (!m) return persSheet();
    const self = ich() && ich().id === m.id;
    openSheet(
      `${m.name} entfernen?`,
      `<p>${isDev(m) ? 'Das Gerät verschwindet aus der Liste. Die Anzeige darauf läuft weiter.' : 'Aufgaben im Wechsel gehen an die nächste Person, feste Aufgaben und Termine an alle. Vorlieben und die Essensplanung dieser Person ab dieser Woche werden gelöscht.'}</p>${self ? '<p><b>Das bist du auf diesem Gerät.</b> Danach wählst du neu aus, wer du bist.</p>' : ''}<button class="btn w dz" data-a="prmgo" data-id="${esc(m.id)}">${ic('trash')}Entfernen</button><button class="btn w" data-a="pedit" data-id="${esc(m.id)}" style="margin-top:8px">Abbrechen</button>`,
      1,
    );
  },
  prmgo(el) {
    const m = persBy(el.dataset.id);
    if (!m) return persSheet();
    if (lastPerson(m)) return toast('Mindestens eine Person muss bleiben');
    const self = ich() && ich().id === m.id,
      at = S.members.indexOf(m),
      back = release(m.id);
    S.members = S.members.filter(x => x.id !== m.id);
    if (self) {
      setMe('');
      window.HomePush && HomePush.refresh(null, true);
    }
    save();
    render();
    self && !WAND ? pickWho() : persSheet();
    toast(m.name + ' entfernt', () => {
      if (!persBy(m.id)) S.members.splice(Math.min(at, S.members.length), 0, m);
      back();
      if (self && !ich()) {
        setMe(m.id);
        window.HomePush && HomePush.refresh(me(), true);
      }
      save();
      render();
      if (!$('#sh').hidden) persSheet();
    });
  },
  wlink() {
    const l = HomeSync.inviteLink() + '&wand',
      ask = () => prompt('Link kopieren:', l);
    if (navigator.clipboard) navigator.clipboard.writeText(l).then(() => toast('Link fürs Wanddisplay kopiert'), ask);
    else ask();
  },
});
Object.assign(HK, { prm: 'warn', prmgo: 'warn', wlink: 'success' });
