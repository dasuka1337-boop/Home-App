/* Forest Wohnung – Wanddisplay (Shelly Wall Display XL, 1280 × 752, Querformat).
   Eigene Ansicht ohne Kopf und Navigation, alles auf einen Blick, ohne Scrollen.
   Einschalten mit ?wand in der Adresse, z. B. https://…/Home-App/?wand
   Optional: ?wand&dunkel bzw. ?wand&hell erzwingt ein Farbschema (sonst wie in der App eingestellt).
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
const WQ = new URLSearchParams(location.search);
const WAND = WQ.has("wand");
if (WAND) {
  document.documentElement.classList.add("wand");
  if (WQ.has("dunkel")) document.documentElement.dataset.wtheme = "dark";
  if (WQ.has("hell")) document.documentElement.dataset.wtheme = "light";
}
// höchstens n Einträge zeigen, Rest als „+ x weitere“
const wMore = (L, n, f) =>
  L.slice(0, n).map(f).join("") +
  (L.length > n ? `<div class="wmore">+ ${L.length - n} weitere</div>` : "");
const wCard = (cls, t, ico, html, extra) =>
  `<section class="wc ${cls}"><div class="whd">${ic(ico)}<h3>${t}</h3>${extra || ""}</div><div class="wbd">${html}</div></section>`;
const wEmpty = (t) => `<div class="wempty">${ic("chk")}<span>${t}</span></div>`;

/* Heute & Morgen: Termine, Gießen, Wartung */
const wAgenda = () => {
  const t = today(),
    tm = addD(t, 1),
    end = addD(t, 6),
    L = [];
  evs(7)
    .filter((e) => e.date <= end)
    .forEach((e) =>
      L.push({
        d: e.date,
        s: e.time || "99",
        k: "ev",
        h: `<span class="wt">${e.time ? esc(e.time) : "ganztags"}</span><span class="grow"><b>${esc(e.title)}</b>${e.for && mName(e.for) ? `<small>für ${esc(mName(e.for))}</small>` : e.note ? `<small>${esc(e.note)}</small>` : ""}</span>`,
      }),
    );
  S.plants.forEach((p) => {
    const n = left(p);
    if (n <= 1)
      L.push({
        d: n < 1 ? t : tm,
        s: "98",
        k: "pl",
        h: `<span class="wt">${ic("drop")}</span><span class="grow">${esc(p.name)} gießen<small>${esc(p.room)}${n < 0 ? " · überfällig" : ""}</small></span><button class="wbtn" data-a="water" data-id="${p.id}" aria-label="${esc(p.name)} gegossen">${ic("chk")}</button>`,
      });
  });
  S.maint.forEach((m) => {
    const n = left(m);
    if (n <= 1)
      L.push({
        d: n < 1 ? t : tm,
        s: "97",
        k: "mt",
        h: `<span class="wt">${ic("wr")}</span><span class="grow">${esc(m.title)}<small>${n < 0 ? -n + (n == -1 ? " Tag" : " Tage") + " überfällig" : n === 0 ? "heute fällig" : "morgen fällig"}</small></span><button class="wbtn" data-a="donem" data-id="${m.id}" aria-label="${esc(m.title)} erledigt">${ic("chk")}</button>`,
      });
  });
  L.sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s));
  const grp = (lbl, F, n) =>
    `<div class="wday">${lbl}</div>` +
    (F.length
      ? wMore(F, n, (x) => `<div class="wit ${x.k}">${x.h}</div>`)
      : `<div class="wnone">Nichts geplant</div>`);
  const later = L.filter((x) => x.d > tm);
  return wCard(
    "ag",
    "Heute & Morgen",
    "cal",
    grp(
      "Heute",
      L.filter((x) => x.d === t),
      5,
    ) +
      grp(
        "Morgen",
        L.filter((x) => x.d === tm),
        3,
      ) +
      (later.length
        ? `<div class="wday">Später</div>` +
          wMore(
            later.filter((x) => x.k === "ev"),
            3,
            (x) =>
              `<div class="wit ev sm"><span class="wt">${esc(fmt(x.d, { weekday: "short" }).replace(".", ""))}</span>${x.h.replace(/^<span class="wt">.*?<\/span>/, "")}</div>`,
          )
        : ""),
  );
};

/* Essen heute (und morgen): gemeinsam oder pro Person */
const wMealTxt = (x) => {
  const r = x && rec(x.r);
  return r
    ? `<span class="wemo">${r.emoji}</span><span class="grow">${esc(r.name)}</span>`
    : x && x.t
      ? `<span class="grow">${esc(x.t)}</span>`
      : '<span class="grow mut">noch offen</span>';
};
const wMealDay = (d) => {
  const sh = mealOf(d, "all");
  if (sh)
    return `<div class="wmeal">${present(d).map(av).join("")}${wMealTxt(sh)}${sh.r ? hBadge(rec(sh.r)?.health) : ""}</div>`;
  return mem()
    .map((m) => {
      if (away(d, m.id))
        return `<div class="wmeal off">${av(m.id)}<span class="grow mut">nicht da</span></div>`;
      const x = mealOf(d, m.id);
      return `<div class="wmeal">${av(m.id)}${wMealTxt(x)}${x && x.r ? hBadge(rec(x.r)?.health) : ""}</div>`;
    })
    .join("");
};
const wEssen = () =>
  wCard(
    "es",
    "Essen",
    "meal",
    `<div class="wday">Heute Abend</div>${wMealDay(today())}<div class="wday">Morgen</div>${wMealDay(addD(today(), 1))}`,
  );

/* Putzplan: offene Aufgaben mit „wer ist dran“ */
const wAufgaben = () => {
  const L = S.tasks
    .filter((x) => !isDone(x))
    .sort((a, b) => "dwo".indexOf(a.freq) - "dwo".indexOf(b.freq));
  const done = S.tasks.filter(isDone).length;
  return wCard(
    "au",
    "Aufgaben",
    "list",
    L.length
      ? wMore(
          L,
          4,
          (x) =>
            `<div class="wit">${chk(false, "task", x.id, x.title)}<span class="grow">${esc(x.title)}<small>${FQ[x.freq]}${x.rot ? " · ↻" : ""}</small></span>${mName(x.as) ? `<span class="wwho">${av(x.as)}${esc(mName(x.as))}</span>` : ""}</div>`,
        )
      : wEmpty("Alles erledigt"),
    done ? `<span class="wcount">${done} erledigt</span>` : "",
  );
};

/* Einkauf: offene Einträge aller Listen, nach Liste gruppiert, antippen = abhaken */
const wEinkauf = () => {
  const open = S.items.filter((i) => !i.done);
  let n = 0,
    html = "";
  const MAX = 11;
  S.lists.forEach((l) => {
    const I = open.filter((i) => i.list === l.id);
    if (!I.length || n >= MAX) return;
    const take = I.slice(0, MAX - n);
    n += take.length;
    html +=
      `<div class="wday">${esc(l.name)}<span>${I.length}</span></div>` +
      take
        .map(
          (i) =>
            `<button class="wit wshop" data-a="tick" data-id="${i.id}" aria-label="${esc(i.text)} abhaken"><span class="wbox"></span><span class="grow">${esc(i.text)}</span>${i.qty ? `<span class="mut">${esc(i.qty)}</span>` : ""}</button>`,
        )
        .join("");
  });
  if (open.length > n)
    html += `<div class="wmore">+ ${open.length - n} weitere</div>`;
  return wCard(
    "ek",
    "Einkauf",
    "cart",
    open.length ? html : wEmpty("Nichts einzukaufen"),
    `<span class="wcount">${open.length} offen</span>`,
  );
};

/* Steuerung: Szenen + wichtigste Schalter */
const wSteuerung = () => {
  const sc = SCN.slice(0, 4)
    .map(
      (x) =>
        `<button class="wscn" data-a="scene" data-id="${esc(x.id)}">${ic(P[x.icon] ? x.icon : "bulb")}<span>${esc(x.name)}</span></button>`,
    )
    .join("");
  const sws = ["l1", "l2", "d1"]
    .map((id) => {
      const d = dev(id);
      if (!d) return "";
      const on = d.type === "lock" ? d.locked : d.on;
      return `<div class="wit wsw${on ? " on" : ""}">${ic(d.type === "lock" ? "lock" : "bulb")}<span class="grow">${esc(d.name)}<small>${esc(d.room)} · ${d.type === "lock" ? (on ? "verriegelt" : "offen") : on ? "an" + (d.val != null ? " · " + d.val + " %" : "") : "aus"}</small></span>${sw(on, "dev", id, d.name)}</div>`;
    })
    .join("");
  return wCard(
    "st",
    "Szenen & Licht",
    "bulb",
    `<div class="wscns">${sc}</div>${sws}`,
  );
};

/* Klima & Strom */
const wKlima = () => {
  const a = (SENS && SENS.air) || [],
    p = SENS && SENS.power;
  const rooms = a
    .map((x) => {
      const c = co2c(x.co2);
      return `<div class="wair"><b>${esc(x.room)}</b><span class="wtemp">${nums(x.temp.toFixed(1))}°</span><span class="mut">${x.hum} %</span><span class="badge ${c[1]}">${x.co2} ppm</span></div>`;
    })
    .join("");
  let pw = "";
  if (p) {
    const mx = Math.max(...p.hours, 0.01),
      h = new Date().getHours();
    pw = `<div class="wpw"><div><span class="mut">Strom jetzt</span><b>${nums(p.now)} W</b></div><div><span class="mut">Heute</span><b>${nums(p.today.toFixed(1))} kWh</b></div></div><div class="bars wbars">${p.hours.map((v, i) => `<i style="height:${Math.max(3, (v / mx) * 100)}%"${i === h ? ' class="now"' : ""}></i>`).join("")}</div>`;
  }
  return wCard(
    "kl",
    "Klima & Strom",
    "therm",
    rooms ? rooms + pw : wEmpty("Lade …"),
  );
};

/* Kopfzeile: Uhr, Datum, Kurzstatus */
const wTop = () => {
  const d = new Date(),
    h = d.getHours(),
    a = (SENS && SENS.air) || [],
    wz = a[0],
    bad = a.filter((x) => x.co2 >= 1200),
    t = today(),
    pres = present(t);
  const chips = [
    wz
      ? `<span class="wchip">${ic("therm")}${nums(wz.temp.toFixed(1))} °C innen</span>`
      : "",
    bad.length
      ? `<span class="wchip warn">${ic("info")}${esc(bad.map((x) => x.room).join(", "))} lüften</span>`
      : a.length
        ? `<span class="wchip ok">${ic("leaf")}Luft gut</span>`
        : "",
    dev("d1")
      ? `<span class="wchip${dev("d1").locked ? "" : " warn"}">${ic("lock")}Haustür ${dev("d1").locked ? "zu" : "offen"}</span>`
      : "",
  ].join("");
  return `<div class="wtop"><div class="wclock"><b id="wtime">${hm()}</b><span><span class="wgreet">${h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend"}</span><span id="wdate">${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</span></span></div><div class="wchips">${chips}</div><div class="wppl">${mem()
    .map(
      (m) =>
        `<span class="wp${pres.includes(m.id) ? "" : " off"}">${av(m.id)}<span>${esc(m.name)}<small>${pres.includes(m.id) ? "isst mit" : "weg"}</small></span></span>`,
    )
    .join("")}</div></div>`;
};

const wandRender = () => {
  document.title = "Wanddisplay – Forest Wohnung";
  $("#app").innerHTML =
    wTop() +
    `<div class="wgrid">${wAgenda()}${wEssen()}${wAufgaben()}${wEinkauf()}${wSteuerung()}${wKlima()}</div>`;
};
if (WAND) {
  // Uhr alle 10 s prüfen; bei neuer Minute neu zeichnen (Uhr, Tageswechsel, fällige Einträge)
  let lastMin = "";
  setInterval(() => {
    const m = hm();
    if (m !== lastMin && lastMin) softRender();
    lastMin = m;
  }, 10000);
}
