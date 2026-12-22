/* Forest Wohnung – Wanddisplay (Shelly Wall Display XL, 1280 × 752, Querformat).
   Startseite ohne Kopf und Navigation, alles auf einen Blick. Einträge antippen = bearbeiten, „+“ = hinzufügen,
   Kachel-Titel = ganzer Bereich (normale Seite, kehrt nach 5 Min. ohne Berührung zurück).
   Zahnrad: Personen verwalten, Ansicht anpassen (Reihenfolge, Grösse, Ausblenden; in S.wand, synchronisiert).
   Einschalten mit ?wand in der Adresse, z. B. https://…/Home-App/?wand
   Optional: ?wand&dunkel bzw. ?wand&hell erzwingt ein Farbschema (sonst wie in der App eingestellt).
   Teil der App (js/app/*.js). Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich und
   werden in index.html in fester Reihenfolge geladen. */
const WQ = new URLSearchParams(location.search);
// Am Handy zeigt dasselbe HA-Dashboard die normale App statt der Kacheln
const WAND =
  WQ.has("wand") && Math.min(screen.width, screen.height) >= 600;
// ?wand&seite=licht: nur diese Detailseite, ohne Kopf und Navigation (für die Reiter im HA-Dashboard)
const SEITE =
  STABS.some((x) => x[0] === WQ.get("seite")) ? WQ.get("seite") : "";
if (SEITE) {
  STAB = SEITE;
  document.documentElement.classList.add("wpage", "wseite");
  history.replaceState(null, "", location.pathname + location.search + "#steuerung");
}
if (WAND) {
  document.documentElement.classList.add("wand");
  if (WQ.has("dunkel")) document.documentElement.dataset.wtheme = "dark";
  if (WQ.has("hell")) document.documentElement.dataset.wtheme = "light";
}
// höchstens n Zeilen zeigen, bei mehr ist die letzte „+ x weitere“ (öffnet den ganzen Bereich)
const wMore = (L, n, f, go) =>
  L.slice(0, (n = L.length > n ? Math.max(1, n - 1) : n)).map(f).join("") +
  (L.length > n
    ? `<a class="wmore" href="#${go}">+ ${L.length - n} weitere</a>`
    : "");
// go: Seite hinter dem Titel, add: Formular hinter „+“
const wCard = (id, t, ico, html, o = {}) => {
  const [w, h] = wSize(id);
  return `<section class="wc ${id}${w > 1 ? " w2" : ""}${h > 1 ? " h2" : ""}" data-w="${id}"><div class="whd"><a class="wgo" href="#${o.go}"${o.tab ? ` data-a="stab" data-id="${o.tab}"` : ""}>${ic(ico)}<h3>${t}</h3>${o.extra || ""}<span class="wfwd">${ic("fwd")}</span></a>${o.add ? `<button class="wadd" data-a="wadd" data-k="${o.add}" aria-label="${t}: hinzufügen">${ic("plus")}</button>` : ""}</div><div class="wbd">${html}</div></section>`;
};
const wEmpty = (t) => `<div class="wempty">${ic("chk")}<span>${t}</span></div>`;

/* Heute & Morgen: Termine, Gießen, Wartung */
const wAgenda = () => {
  const k = wCap("ag");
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
        h: `<span class="wt">${e.time ? esc(e.time) : "ganztags"}</span><span class="grow"${edA("event", e.id)}><b>${esc(e.title)}</b>${e.for && mName(e.for) ? `<small>für ${esc(mName(e.for))}</small>` : e.note ? `<small>${esc(e.note)}</small>` : ""}</span>`,
      }),
    );
  S.plants.forEach((p) => {
    const n = left(p);
    if (n <= 1)
      L.push({
        d: n < 1 ? t : tm,
        s: "98",
        k: "pl",
        h: `<span class="wt">${ic("drop")}</span><span class="grow"${edA("plant", p.id)}>${esc(p.name)} gießen<small>${esc(p.room)}${n < 0 ? " · überfällig" : ""}</small></span><button class="wbtn" data-a="water" data-id="${p.id}" aria-label="${esc(p.name)} gegossen">${ic("chk")}</button>`,
      });
  });
  S.maint.forEach((m) => {
    const n = left(m);
    if (n <= 1)
      L.push({
        d: n < 1 ? t : tm,
        s: "97",
        k: "mt",
        h: `<span class="wt">${ic("wr")}</span><span class="grow"${edA("maint", m.id)}>${esc(m.title)}<small>${n < 0 ? -n + (n == -1 ? " Tag" : " Tage") + " überfällig" : n === 0 ? "heute fällig" : "morgen fällig"}</small></span><button class="wbtn" data-a="donem" data-id="${m.id}" aria-label="${esc(m.title)} erledigt">${ic("chk")}</button>`,
      });
  });
  L.sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s));
  const grp = (lbl, F, n) =>
    `<div class="wday">${lbl}</div>` +
    (F.length
      ? wMore(F, n, (x) => `<div class="wit ${x.k}">${x.h}</div>`, "termine")
      : `<div class="wnone">Nichts geplant</div>`);
  const later = L.filter((x) => x.d > tm);
  return wCard(
    "ag",
    "Termine",
    "cal",
    grp(
      "Heute",
      L.filter((x) => x.d === t),
      k < 2 ? 3 : k > 2 ? 10 : 5,
    ) +
      grp(
        "Morgen",
        L.filter((x) => x.d === tm),
        k < 2 ? 1 : k > 2 ? 6 : 3,
      ) +
      (later.length && k > 1
        ? `<div class="wday">Später</div>` +
          wMore(
            later.filter((x) => x.k === "ev"),
            3,
            (x) =>
              `<div class="wit ev sm"><span class="wt">${esc(fmt(x.d, { weekday: "short" }).replace(".", ""))}</span>${x.h.replace(/^<span class="wt">.*?<\/span>/, "")}</div>`,
            "termine",
          )
        : ""),
    { go: "termine", add: "event" },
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
const wmA = (d, w) =>
  ` data-a="mpick" data-d="${d}" data-w="${w}" role="button" tabindex="0"`;
const wMealDay = (d) => {
  const sh = mealOf(d, "all");
  if (sh)
    return `<div class="wmeal"${wmA(d, "all")}>${present(d).map(av).join("")}${wMealTxt(sh)}${sh.r ? hBadge(rec(sh.r)?.health) : ""}</div>`;
  // noch gar nichts geplant: eine Zeile für alle statt je eine
  if (!mem().some((m) => away(d, m.id) || mealOf(d, m.id)))
    return `<div class="wmeal"${wmA(d, "all")}>${present(d).map(av).join("")}${wMealTxt(null)}</div>`;
  return mem()
    .map((m) => {
      if (away(d, m.id))
        return `<div class="wmeal off"${wmA(d, m.id)}>${av(m.id)}<span class="grow mut">nicht da</span></div>`;
      const x = mealOf(d, m.id);
      return `<div class="wmeal"${wmA(d, m.id)}>${av(m.id)}${wMealTxt(x)}${x && x.r ? hBadge(rec(x.r)?.health) : ""}</div>`;
    })
    .join("");
};
const wEssen = () =>
  wCard(
    "es",
    "Essen",
    "meal",
    `<div class="wday">Heute Abend</div>${wMealDay(today())}<div class="wday">Morgen</div>${wMealDay(addD(today(), 1))}`,
    { go: "essen" },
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
          4 * wCap("au"),
          (x) =>
            `<div class="wit">${chk(false, "task", x.id, x.title)}<span class="grow"${edA("task", x.id)}>${esc(x.title)}<small>${FQ[x.freq]}${x.rot ? " · ↻" : ""}</small></span>${mName(x.as) ? `<span class="wwho">${av(x.as)}${esc(mName(x.as))}</span>` : ""}</div>`,
          "aufgaben",
        )
      : wEmpty("Alles erledigt"),
    {
      go: "aufgaben",
      add: "task",
      extra: done ? `<span class="wcount">✓ ${done}</span>` : "",
    },
  );
};

/* Einkauf: offene Einträge aller Listen, nach Liste gruppiert, antippen = abhaken */
const wEinkauf = () => {
  const open = S.items.filter((i) => !i.done);
  let n = 0,
    html = "";
  const MAX = [0, 3, 9, 16, 24][wCap("ek")];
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
    html += `<a class="wmore" href="#einkauf">+ ${open.length - n} weitere</a>`;
  return wCard(
    "ek",
    "Einkauf",
    "cart",
    open.length ? html : wEmpty("Nichts einzukaufen"),
    {
      go: "einkauf",
      add: "witem",
      extra: `<span class="wcount">${open.length} offen</span>`,
    },
  );
};

/* Szenenleiste für die ganze Wohnung, immer sichtbar unter der Kopfzeile */
const wScenes = () => {
  const L = scHome().slice(0, 6);
  return L.length
    ? `<div class="wbar">${L.map((x) => `<button class="wscn" data-a="scene" data-id="${esc(x.id)}">${scIcon(x)}<span>${esc(x.name)}</span></button>`).join("")}</div>`
    : "";
};

// Titel ohne eigene Kachel: führt auf die Detailseite; x = Knöpfe oder Wert daneben.
// Entfällt, wenn oben im HA-Dashboard schon ein Reiter dafür steht und es hier nichts zu bedienen gibt.
const wLink = (tab, t, ico, x = "") =>
  !x && homeApi.hasView && homeApi.hasView(tab) ? "" :
  `<div class="wlk"><a class="wgo" href="#steuerung" data-a="stab" data-id="${tab}">${ic(ico)}<h3>${t}</h3>${x.startsWith("<span class=\"wc") ? x : ""}<span class="wfwd">${ic("fwd")}</span></a>${x.startsWith("<span class=\"wc") ? "" : x}</div>`;

/* Licht: ein Knopf pro Raum, antippen = schalten; darunter Storen, Energie und Aktivität */
const wSteuerung = () => {
  const L = devs("light").filter((d) => !d.sub),
    B = devs("blind"),
    p = SENS && SENS.power,
    n = L.filter((d) => d.on).length,
    off = L.filter((d) => d.na),
    all = off.length === L.length; // z. B. Verbindung weg: dann alle Räume zeigen
  const links =
    wLink("storen", "Storen", "blind", B.length ? blBtns("", "Alle Storen") : "") +
    wLink("energie", "Energie", "bolt", p ? `<span class="wcount">${nums(p.now)} W</span>` : "") +
    wLink("protokoll", "Aktivität", "clock");
  const btns = L.filter((d) => all || !d.na).map(
    (d) =>
      `<button class="wlt${d.on ? " on" : ""}" data-a="dev" data-id="${esc(d.id)}" aria-pressed="${d.on}"${d.na ? " disabled" : ""}><span>${esc(d.name === d.room ? d.room : d.name)}<small>${d.na ? "offline" : d.on ? (d.val != null ? d.val + " %" : "an") : "aus"}</small></span></button>`,
  ).join("");
  return wCard(
    "st",
    "Licht",
    "bulb",
    `${btns ? `<div class="wlts">${btns}</div>` : wEmpty("Lade …")}${off.length && !all ? `<div class="wna">Nicht erreichbar: ${off.map((d) => esc(d.name === d.room ? d.room : d.name)).join(", ")}</div>` : ""}${links ? `<div class="wlinks">${links}</div>` : ""}`,
    {
      go: "steuerung",
      tab: "licht",
      extra: `<span class="wcount">${n ? n + " an" : btns ? "alles aus" : ""}</span>`,
    },
  );
};

/* Klima & Strom */
const wKlima = () => {
  const a = (SENS && SENS.air) || [],
    p = !homeApi.live && SENS && SENS.power; // mit echten Geräten hat Strom eine eigene Seite
  const rooms = a
    .map((x) => {
      const c = x.co2 == null ? null : co2c(x.co2);
      const h = devs("heat").find((d) => d.room === x.room && !d.na);
      return `<div class="wair"><b>${esc(x.room)}</b><span class="wtemp">${nums(x.temp.toFixed(1))}°</span><span class="mut whum">${x.hum == null ? "" : x.hum + " %"}</span>${h ? `<span class="wsoll">${h.target == null ? "aus" : `Soll ${nums(h.target.toFixed(1))}°`}</span>` : ""}${c ? `<span class="badge ${c[1]}">${x.co2} ppm</span>` : ""}</div>`;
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
    p ? "Klima & Strom" : "Klima",
    "therm",
    rooms ? rooms + pw : wEmpty(SENS ? "Keine Messwerte" : "Lade …"),
    { go: "steuerung", tab: "klima" },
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
      : a.some((x) => x.co2 != null)
        ? `<span class="wchip ok">${ic("leaf")}Luft gut</span>`
        : "",
  ].join("");
  return `<div class="wtop"><div class="wclock"><b id="wtime">${hm()}</b><span><span class="wgreet">${h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend"}</span><span id="wdate">${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</span></span></div><div class="wchips">${chips}</div><div class="wppl">${mem()
    .map(
      (m) =>
        `<button class="wp${pres.includes(m.id) ? "" : " off"}" data-a="wpres" data-id="${esc(m.id)}">${av(m.id)}<span>${esc(m.name)}<small>${pres.includes(m.id) ? "isst mit" : "weg"}</small></span></button>`,
    )
    .join(
      "",
    )}</div><button class="wgear" data-a="wset" aria-label="Einstellungen">${ic("gear")}</button></div>`;
};

/* ---- Anordnung ----
   Raster 4 × 2. S.wand = { o: Reihenfolge, h: ausgeblendet, s: { id: [Spalten, Zeilen] } }.
   Platziert wird spaltenweise an der ersten freien Stelle. */
const WCARDS = {
  ag: ["Termine", wAgenda, [1, 2]],
  es: ["Essen", wEssen, [1, 1]],
  au: ["Aufgaben", wAufgaben, [1, 1]],
  ek: ["Einkauf", wEinkauf, [1, 1]],
  st: ["Licht & mehr", wSteuerung, [1, 2]],
  kl: ["Klima & Strom", wKlima, [1, 1]],
};
const wLay = () => {
  const x = S.wand && typeof S.wand === "object" ? S.wand : {},
    ids = Object.keys(WCARDS),
    arr = (v) =>
      Array.isArray(v) ? [...new Set(v)].filter((i) => ids.includes(i)) : [];
  const o = arr(x.o),
    s = {};
  ids.forEach((i, k) => o.includes(i) || o.splice(k, 0, i));
  ids.forEach((i) => {
    const z = (x.s || {})[i];
    s[i] =
      Array.isArray(z) && [1, 2].includes(z[0]) && [1, 2].includes(z[1])
        ? z.slice()
        : WCARDS[i][2].slice();
  });
  return { o, h: arr(x.h), s };
};
// { id: [Spalte, Zeile, Breite, Höhe] } oder null, wenn nicht alles Platz hat; fill = Lücken auffüllen
const wPack = (l, fill) => {
  const g = Array.from({ length: 4 }, () => [0, 0]),
    out = {};
  const free = (c, r, w, h) => {
    if (c + w > 4 || r + h > 2) return false;
    for (let x = c; x < c + w; x++)
      for (let y = r; y < r + h; y++) if (g[x][y]) return false;
    return true;
  };
  const take = (c, r, w, h) => {
    for (let x = c; x < c + w; x++) for (let y = r; y < r + h; y++) g[x][y] = 1;
  };
  for (const id of l.o.filter((i) => !l.h.includes(i))) {
    const [w, h] = l.s[id];
    let hit = null;
    for (let c = 0; c < 4 && !hit; c++)
      for (let r = 0; r < 2 && !hit; r++) if (free(c, r, w, h)) hit = [c, r];
    if (!hit) return null;
    take(...hit, w, h);
    out[id] = [...hit, w, h];
  }
  if (fill)
    Object.values(out).forEach((p) => {
      if (p[3] === 1 && free(p[0], 1 - p[1], p[2], 1)) {
        take(p[0], 1 - p[1], p[2], 1);
        p[1] = 0;
        p[3] = 2;
      }
      while (free(p[0] + p[2], p[1], 1, p[3])) {
        take(p[0] + p[2], p[1], 1, p[3]);
        p[2]++;
      }
      while (p[0] > 0 && free(p[0] - 1, p[1], 1, p[3])) {
        take(p[0] - 1, p[1], 1, p[3]);
        p[0]--;
        p[2]++;
      }
    });
  return out;
};
let WPOS = {},
  WEDIT = false;
const wSize = (id) => (WPOS[id] || [0, 0, 1, 1]).slice(2);
// Platz einer Kachel in Einheiten (1 = klein … 4), bestimmt, wie viele Einträge gezeigt werden
const wCap = (id) => {
  const [w, h] = wSize(id);
  return Math.min(4, w * h);
};
// Kacheln am Wanddisplay oder eine normale Seite (Adresse mit #einkauf usw.)?
/* Ausgelegt auf 1280 × 690. Ist weniger Platz (z. B. offene Seitenleiste von HA: 1024 breit), wird die Startseite
   im Ganzen verkleinert statt abgeschnitten. */
const wFit = () =>
  document.documentElement.style.setProperty(
    "--wz",
    Math.max(0.5, Math.min(1, innerWidth / 1280, innerHeight / 690)).toFixed(3),
  );
if (WAND) {
  wFit();
  addEventListener("resize", wFit);
}
const wandHome = () => {
  const home = cur === "uebersicht";
  document.documentElement.classList.toggle("wand", home);
  document.documentElement.classList.toggle("wpage", !home);
  document.documentElement.classList.toggle("wseite", !!SEITE);
  return home;
};
const wEditTop = (l) =>
  `<div class="wtop wetop"><b class="wetit">Ansicht anpassen</b><div class="wchips">${
    l.h.length
      ? l.h
          .map(
            (id) =>
              `<button class="wchip" data-a="wshow" data-id="${id}">${ic("plus")}${WCARDS[id][0]}</button>`,
          )
          .join("")
      : '<span class="wehint">Gilt für alle Wanddisplays im Haushalt</span>'
  }</div><button class="wchip" data-a="wreset">Standard</button><button class="wchip warn" data-a="wdone">${ic("chk")}Fertig</button></div>`;
const wEditOv = (id, l) => {
  const [w, h] = l.s[id],
    n = WCARDS[id][0],
    b = (a, t, x = "", al = "") =>
      `<button data-a="${a}" data-id="${id}"${x}${al ? ` aria-label="${n} ${al}"` : ""}>${t}</button>`;
  return `<div class="wov"><b>${n}</b><div>${b("wmv", "‹", ' data-v="-1"', "nach vorne")}${b("wmv", "›", ' data-v="1"', "nach hinten")}</div><div>${b("wsz", "Breit", ` data-v="0" aria-pressed="${w > 1}"`)}${b("wsz", "Hoch", ` data-v="1" aria-pressed="${h > 1}"`)}</div><div>${b("whide", "Ausblenden")}</div></div>`;
};
// Zuletzt gezeichneter Inhalt; bei gleicher Anordnung werden nur geänderte Kacheln ersetzt (schwache Hardware)
let WLAST = null;
const wPlace = (c) => {
  const [x, y, w, h] = WPOS[c.dataset.w];
  c.style.gridArea = `${y + 1} / ${x + 1} / span ${h} / span ${w}`;
};
const wandRender = () => {
  document.title = "Wanddisplay – Forest Wohnung";
  let l = wLay();
  WPOS = wPack(l, !WEDIT);
  if (!WPOS) {
    // passt nicht (z. B. unvollständige Daten): Standard zeigen
    l = { ...wLay(), h: [], s: {} };
    l.o = Object.keys(WCARDS);
    l.o.forEach((i) => (l.s[i] = WCARDS[i][2].slice()));
    WPOS = wPack(l, !WEDIT);
  }
  const ids = l.o.filter((id) => WPOS[id]),
    pos = JSON.stringify([ids, WPOS, SCN.length]),
    grid = $("#app > .wgrid"),
    top = WEDIT ? "" : wTop(),
    bar = WEDIT ? "" : wScenes(),
    html = {};
  ids.forEach((id) => (html[id] = WCARDS[id][1]()));
  const old = WLAST;
  WLAST = null;
  if (!WEDIT && old && old.grid === grid && old.pos === pos) {
    if (old.top !== top) $("#app > .wtop").outerHTML = top;
    ids.forEach((id) => {
      if (old.html[id] === html[id]) return;
      const c = grid.querySelector(`:scope > [data-w="${id}"]`),
        y = c.querySelector(".wbd").scrollTop;
      c.outerHTML = html[id];
      const n = grid.querySelector(`:scope > [data-w="${id}"]`);
      wPlace(n);
      if (y) n.querySelector(".wbd").scrollTop = y;
    });
    WLAST = { grid, pos, top, html };
    return;
  }
  // Scrollstand der Kacheln und Fokus über das Neuzeichnen (jede Minute) retten
  const keep = {};
  document
    .querySelectorAll(".wc")
    .forEach((c) => (keep[c.dataset.w] = c.querySelector(".wbd").scrollTop));
  $("#app").innerHTML =
    (WEDIT ? wEditTop(l) : top + bar) +
    `<div class="wgrid${WEDIT ? " wedit" : ""}">${ids.map((id) => html[id]).join("")}</div>`;
  if (!WEDIT) WLAST = { grid: $("#app > .wgrid"), pos, top, html };
  document.querySelectorAll(".wc").forEach((c) => {
    const id = c.dataset.w;
    wPlace(c);
    if (keep[id]) c.querySelector(".wbd").scrollTop = keep[id];
    if (WEDIT) {
      c.querySelector(".whd").inert = c.querySelector(".wbd").inert = true;
      c.insertAdjacentHTML("beforeend", wEditOv(id, l));
    }
  });
};
// Neue Anordnung übernehmen, wenn sie ins Raster passt
const wSet = (l) => {
  if (!wPack(l)) return false;
  S.wand = l;
  save();
  render();
  return true;
};
F.witem = {
  t: "Artikel hinzufügen",
  f: [
    ...F.item.f,
    [
      "list",
      "Liste",
      "select",
      () => S.cur,
      0,
      () => S.lists.map((l) => [l.id, l.name]),
    ],
  ],
  ok: (d) => {
    if (S.lists.some((l) => l.id === d.list)) S.cur = d.list;
    F.item.ok(d);
  },
};
Object.assign(A, {
  wadd(el) {
    form(el.dataset.k);
  },
  wset() {
    openSheet(
      "Wanddisplay",
      `<button class="ml" data-a="pers">${ic("user")}Personen & Geräte verwalten</button><button class="ml" data-a="wedit">${ic("gear")}Ansicht anpassen</button><button class="ml" data-a="more">${ic("info")}Alle Einstellungen</button><div class="day">Weitere Bereiche</div>${[
        "pflanzen",
        "wartung",
        "wuensche",
      ]
        .map((id) => modules.find((m) => m.id === id))
        .map((m) => `<a class="ml" href="#${m.id}">${ic(m.icon)}${m.title}</a>`)
        .join("")}`,
      1,
    );
  },
  wpres(el) {
    const m = el.dataset.id,
      d = today(),
      flip = () => {
        S.away = S.away || [];
        const n = S.away.length;
        S.away = S.away.filter((a) => !(a.date === d && a.m === m));
        if (S.away.length === n) S.away.push({ id: uid(), date: d, m });
        save();
        render();
      };
    flip();
    toast(mName(m) + (away(d, m) ? " ist heute weg" : " isst heute mit"), flip);
  },
  wedit() {
    WEDIT = true;
    close();
    render();
  },
  wdone() {
    WEDIT = false;
    render();
  },
  wreset() {
    const old = S.wand;
    S.wand = null;
    save();
    render();
    toast("Standard-Ansicht", () => {
      S.wand = old || null;
      save();
      render();
    });
  },
  wmv(el) {
    const l = wLay(),
      id = el.dataset.id,
      v = +el.dataset.v,
      was = JSON.stringify(wPack(l));
    // weiterschieben, bis sich sichtbar etwas ändert und alles Platz hat
    for (let i = l.o.indexOf(id) + v; i >= 0 && i < l.o.length; i += v) {
      const o = l.o.filter((x) => x !== id);
      o.splice(i, 0, id);
      const n = { ...l, o },
        p = wPack(n);
      if (p && wDiff(p, was)) return wSet(n);
    }
    toast("Weiter geht es in diese Richtung nicht");
  },
  wsz(el) {
    const l = wLay(),
      z = l.s[el.dataset.id],
      i = +el.dataset.v;
    z[i] = z[i] > 1 ? 1 : 2;
    if (!wSet(l))
      toast("Kein Platz. Zuerst eine Kachel verkleinern oder ausblenden");
  },
  whide(el) {
    const l = wLay();
    if (l.h.length >= l.o.length - 1)
      return toast("Eine Kachel muss sichtbar bleiben");
    l.h.push(el.dataset.id);
    if (!wSet(l)) toast("So passen die übrigen Kacheln nicht");
  },
  wshow(el) {
    const l = wLay(),
      id = el.dataset.id;
    l.h = l.h.filter((x) => x !== id);
    if (wSet(l)) return;
    l.s[id] = [1, 1]; // klein versuchen
    if (!wSet(l))
      toast("Kein Platz. Zuerst eine Kachel verkleinern oder ausblenden");
  },
});
const wDiff = (p, was) => {
  const q = JSON.parse(was) || {};
  return Object.keys(p).some((k) => String(p[k]) !== String(q[k]));
};
Object.assign(HK, {
  wadd: "light",
  wpres: "select",
  wmv: "select",
  wsz: "select",
  whide: "select",
  wshow: "success",
  wdone: "success",
});
if (WAND) {
  // Uhr alle 10 s prüfen; bei neuer Minute neu zeichnen (Uhr, Tageswechsel, fällige Einträge)
  let lastMin = "",
    lastUse = Date.now();
  ["pointerdown", "touchmove", "keydown", "input", "wheel", "scroll"].forEach(
    (t) =>
      document.addEventListener(t, () => (lastUse = Date.now()), {
        passive: true,
        capture: true,
      }),
  );
  setInterval(() => {
    const m = hm();
    if (m !== lastMin && lastMin && cur === "uebersicht") softRender();
    lastMin = m;
    // 5 Min. unberührt: zurück zu den Kacheln (offene Blätter, z. B. ein Rezept beim Kochen, bleiben)
    if (Date.now() - lastUse > 3e5 && $("#sh").hidden) {
      if (SEITE) return void (homeApi.openView && homeApi.openView("start"));
      WEDIT = false;
      if (cur !== "uebersicht") location.hash = "#uebersicht";
    }
  }, 10000);
}
