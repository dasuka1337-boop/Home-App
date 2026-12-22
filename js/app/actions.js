/* Forest Wohnung – Aktionen (data-a="…" in der Oberfläche).
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
/* ---- Aktionen ---- */
// Ausgeblendete Kacheln bleiben über die Einstellungen erreichbar
const hiddenTiles = () => {
  const L = layout().th.filter(id => MORE.includes(id));
  return L.length
    ? `<div class="day">Ausgeblendete Kacheln</div>${L.map(id => {
        const x = modules.find(m => m.id === id);
        return `<a class="ml" href="#${id}">${ic(x.icon)}${x.title}</a>`;
      }).join('')}`
    : '';
};
const A = {
  add() {
    const m = modules.find(x => x.id === cur);
    if (m.add === 'quick')
      openSheet(
        'Hinzufügen',
        QUICK.map(q => `<button class="ml" data-a="qa" data-id="${q[0]}">${ic(q[2])}${q[1]}</button>`).join(''),
      );
    else if (m.add) form(m.add);
  },
  qa(el) {
    form(el.dataset.id);
  },
  pastt() {
    PAST = !PAST;
    render();
  },
  edit(el) {
    const k = el.dataset.k,
      o = (S[EDC[k]] || []).find(x => x.id === el.dataset.id);
    if (o) form(k, o);
    else render();
  },
  close,
  undo() {
    toast.u && toast.u();
    $('#tw').innerHTML = '';
  },
  back() {
    // Kam man von der Startseite, einfach zurück – so bleibt der Verlauf für die Android-Zurück-Taste sauber.
    if (from === 'uebersicht' && history.length > 1) history.back();
    else location.hash = '#uebersicht';
  },
  more() {
    openSheet(
      'Einstellungen',
      `<div class="day" style="margin-top:0">Personen</div><p class="mut">Du bist <b>${esc(who() || 'noch niemand')}</b>. Im Haushalt: ${mem()
        .map(m => esc(m.name))
        .join(
          ', ',
        )}</p><button class="btn p w" data-a="pers" style="margin-bottom:8px">👥 Personen & Geräte verwalten</button><button class="btn w" data-a="whoami">Person wechseln</button>${mem()
        .map(
          m =>
            `<button class="btn w" data-a="prefs" data-id="${esc(m.id)}" style="margin-top:8px">🍽 Essensvorlieben ${esc(m.name)}</button>`,
        )
        .join(
          '',
        )}${shareHtml()}${pushHtml()}${claudeHtml()}${hiddenTiles()}<div class="day">Darstellung</div><div class="seg2">${[
        ['auto', 'Auto'],
        ['light', 'Hell'],
        ['dark', 'Dunkel'],
      ]
        .map(t => `<button aria-pressed="${S.theme === t[0]}" data-a="theme" data-id="${t[0]}">${t[1]}</button>`)
        .join(
          '',
        )}</div><div class="it"><span class="grow"><b>Haptisches Feedback</b><div class="mut">Vibration beim Tippen</div></span>${sw(!window.haptic || haptic.enabled(), 'haptoggle', 'hap', 'Haptisches Feedback')}</div><p class="mut" style="text-align:center;margin-top:18px">Forest Wohnung · Version ${esc(window.APP_VERSION || '?')} (${esc(window.APP_BUILD || '')})</p>`,
    );
  },
  theme(el) {
    S.theme = el.dataset.id;
    theme();
    save();
    A.more();
  },
  invite() {
    const l = HomeSync.inviteLink();
    const ok = () => toast('Einladungslink kopiert');
    if (navigator.share)
      navigator.share({ title: 'Forest Wohnung', text: 'Unsere Wohnungs-App', url: l }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(l).then(ok, () => prompt('Link kopieren:', l));
    else prompt('Link kopieren:', l);
  },
  list(el) {
    S.cur = el.dataset.id;
    save();
    render();
  },
  addlist() {
    form('list');
  },
  renlist() {
    const l = S.lists.find(x => x.id === S.cur);
    if (!l) return;
    openSheet(
      'Liste umbenennen',
      `<form data-form="lren"><label class="fld">Name<input name="name" type="text" maxlength="40" value="${esc(l.name)}" required></label><button class="btn p w" type="submit">Speichern</button></form>`,
    );
  },
  dellist() {
    const l = S.lists.find(x => x.id === S.cur);
    del(
      () => {
        S.items = S.items.filter(i => i.list !== l.id);
        S.lists = S.lists.filter(x => x.id !== l.id);
        if (!S.lists.length) S.lists.push({ id: uid(), name: 'Allgemein' });
        S.cur = S.lists[0].id;
      },
      'Liste „' + l.name + '“ gelöscht',
    );
  },
  tick(el) {
    const i = S.items.find(x => x.id === el.dataset.id);
    if (!i) return render();
    i.done = !i.done;
    i.doneBy = i.done ? who() : '';
    save();
    render();
  },
  delitem(el) {
    del(() => (S.items = S.items.filter(i => i.id !== el.dataset.id)));
  },
  clear() {
    del(() => (S.items = S.items.filter(i => i.list !== S.cur || !i.done)), 'Erledigte gelöscht');
  },
  delev(el) {
    if (!$('#sh').hidden) close();
    del(() => (S.events = S.events.filter(i => i.id !== el.dataset.id)));
  },
  delm(el) {
    if (!$('#sh').hidden) close();
    del(() => (S.maint = S.maint.filter(i => i.id !== el.dataset.id)));
  },
  delp(el) {
    if (!$('#sh').hidden) close();
    del(() => (S.plants = S.plants.filter(i => i.id !== el.dataset.id)));
  },
  vote(el) {
    const w = S.ideas.find(x => x.id === el.dataset.id);
    if (!w) return;
    let v = voted();
    if (v.includes(w.id)) {
      v = v.filter(x => x !== w.id);
      w.votes = Math.max(0, (w.votes || 0) - 1);
    } else {
      v.push(w.id);
      w.votes = (w.votes || 0) + 1;
    }
    try {
      localStorage.setItem(VOTED, JSON.stringify(v));
    } catch (e) {}
    save();
    render();
  },
  istat(el) {
    const w = S.ideas.find(x => x.id === el.dataset.id);
    if (!w) return render();
    const o = ['neu', 'geplant', 'fertig'];
    w.status = o[(o.indexOf(w.status || 'neu') + 1) % 3];
    save();
    render();
  },
  delidea(el) {
    del(() => (S.ideas = S.ideas.filter(i => i.id !== el.dataset.id)));
  },
  ideacopy() {
    const t =
      'Wünsche für die Wohnungs-App:\n' +
      S.ideas
        .filter(w => w.status !== 'fertig')
        .sort((a, b) => (b.votes || 0) - (a.votes || 0))
        .map(
          w =>
            `- ${w.title}${w.note ? ' (' + w.note.replace(/\s+/g, ' ') + ')' : ''} [${w.votes || 0} Stimmen${w.by ? ', von ' + w.by : ''}]`,
        )
        .join('\n');
    const ok = () => toast('Kopiert – einfach Claude schicken');
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => prompt('Kopieren:', t));
    else prompt('Kopieren:', t);
  },
  delt(el) {
    if (!$('#sh').hidden) close();
    del(() => (S.tasks = S.tasks.filter(i => i.id !== el.dataset.id)));
  },
  donem(el) {
    const m = S.maint.find(x => x.id === el.dataset.id);
    if (!m) return render();
    m.last = today();
    m.lastBy = who();
    save();
    render();
  },
  water(el) {
    const p = S.plants.find(x => x.id === el.dataset.id);
    if (!p) return render();
    p.last = today();
    p.lastBy = who();
    save();
    render();
  },
  task(el) {
    const t = S.tasks.find(x => x.id === el.dataset.id),
      H = (S.history = S.history || []);
    if (!t) return render();
    if (isDone(t)) {
      t.done = '';
      t.doneBy = '';
      if (t.asPrev !== undefined) {
        t.as = t.asPrev;
        delete t.asPrev;
      }
      const i = H.findIndex(h => h.t === t.id && h.date === today());
      if (i >= 0) H.splice(i, 1);
    } else {
      t.done = today();
      t.doneBy = who();
      const m = me();
      H.push({ id: uid(), t: t.id, title: t.title, by: who(), byId: m ? m.id : '', date: today() });
      if (H.length > 300) H.splice(0, H.length - 300);
      if (t.rot && mem().length) {
        t.asPrev = t.as;
        const L = mem(),
          i = Math.max(
            0,
            L.findIndex(x => x.id === (m ? m.id : t.as)),
          );
        t.as = L[(i + 1) % L.length].id;
      }
    }
    save();
    render();
  },
  iam(el) {
    try {
      localStorage.setItem(ME, el.dataset.id);
    } catch (e) {}
    close();
    render();
    window.HomePush && HomePush.refresh(me());
    toast('Hallo ' + who() + '!');
  },
  whoami() {
    pickWho();
  },
  async pushtoggle() {
    const P = window.HomePush;
    try {
      if (P.enabled()) {
        await P.disable();
        toast('Erinnerungen aus');
      } else {
        await P.enable(me());
        toast('Erinnerungen an');
      }
    } catch (e) {
      toast(e.message || 'Fehler');
    }
    A.more();
  },
  pushcode() {
    const c = HomeSync.code();
    const ok = () => toast('Code kopiert');
    if (navigator.clipboard) navigator.clipboard.writeText(c).then(ok, () => prompt('Code:', c));
    else prompt('Code:', c);
  },
  tas(el) {
    const t = S.tasks.find(x => x.id === el.dataset.id),
      L = mem();
    const st = [{ rot: true, as: (me() || L[0] || {}).id || '' }].concat(
      L.map(m => ({ rot: false, as: m.id })),
      [{ rot: false, as: '' }],
    );
    const i = st.findIndex(x => x.rot === !!t.rot && (x.rot || x.as === (t.as || '')));
    const n = st[(i + 1) % st.length];
    t.rot = n.rot;
    t.as = n.as;
    save();
    render();
  },
  dash() {
    dashSheet();
  },
  haptoggle() {
    if (window.haptic) {
      haptic.set(!haptic.enabled());
      if (haptic.enabled()) haptic('success');
    }
    A.more();
  },
  wtog(el) {
    const l = layout(),
      id = el.dataset.id;
    l.hidden = l.hidden.includes(id) ? l.hidden.filter(x => x !== id) : l.hidden.concat(id);
    setLayout(l);
    dashSheet();
    render();
  },
  ttog(el) {
    const l = layout(),
      id = el.dataset.id;
    l.th = l.th.includes(id) ? l.th.filter(x => x !== id) : l.th.concat(id);
    setLayout(l);
    dashSheet();
    render();
  },
  wmove(el) {
    const l = layout(),
      i = l.order.indexOf(el.dataset.id),
      j = i + +el.dataset.v;
    if (j < 0 || j >= l.order.length) return;
    [l.order[i], l.order[j]] = [l.order[j], l.order[i]];
    setLayout(l);
    dashSheet();
    render();
  },
  async scene(el) {
    let r;
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 1500);
    try {
      r = await homeApi.scene(el.dataset.id, S.devices);
    } catch (e) {
      r = { ok: false, msg: 'Steuerung nicht erreichbar' };
    }
    if (!r || !r.ok) {
      toast((r && r.msg) || 'Szene fehlgeschlagen');
      return;
    }
    (r.patches || []).forEach(x => {
      const d = dev(x.id);
      if (d) Object.assign(d, x.patch);
    });
    S.log.unshift({ t: hm(), m: r.msg, by: who() });
    S.log = S.log.slice(0, 12);
    toast(r.msg + ' aktiviert');
    if (homeApi.live) return void setTimeout(store, 1500); // Lampen melden sich selbst
    save();
    render();
  },
  dev(el) {
    act(el.dataset.id, 'toggle');
    render();
  },
  scroom(el) {
    SCROOM = el.dataset.id;
    render();
  },
  blind(el) {
    const v = el.dataset.v,
      id = el.dataset.id;
    S.devices.filter(d => d.type === 'blind' && !d.na && (!id || d.id === id)).forEach(d => act(d.id, v));
  },
  temp(el) {
    const d = dev(el.dataset.id);
    if (!d || d.na || d.target == null) return;
    act(d.id, 'temp', d.target + +el.dataset.v);
    render();
  },
};
