{
const K='forestHome.v1',$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
/* ---- Datum ---- */
const D=s=>new Date(s+'T12:00:00'),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date()),addD=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
const wk=s=>{const d=D(s);d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const fmt=(s,o)=>D(s).toLocaleDateString('de-DE',o||{day:'numeric',month:'long'});
const dayLbl=s=>{const n=diff(today(),s);return n===0?'Heute':n===1?'Morgen':fmt(s,{weekday:'long',day:'numeric',month:'long'})};
const hm=()=>new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
/* ---- Icons ---- */
const P={home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',cart:'M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
rc:'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',more:'M5 12h.01M12 12h.01M19 12h.01',wr:'M14 7a4 4 0 105 5l-9 9a2 2 0 01-3-3l9-9',
leaf:'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8',list:'M4 6l2 2 3-3M12 7h8M4 14l2 2 3-3M12 15h8',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 4-6 8-6s8 2 8 6',sliders:'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',sun:'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',moon:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5',film:'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4',power:'M12 3v9M6.3 7.3a8 8 0 1 0 11.4 0',idea:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3',up:'M12 19V5M5 12l7-7 7 7',plus:'M12 5v14M5 12h14',minus:'M5 12h14',
trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',bulb:'M9 18h6M10 21h4M12 3a6 6 0 00-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 00-4-10z',
lock:'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',blind:'M4 4h16M6 8h12M6 12h12M6 16h12M12 16v4',therm:'M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0z',
chk:'M4 12l5 5L20 6',meal:'M7 3v8M4 3v5a3 3 0 006 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3',gear:'M12 15a3 3 0 100-6 3 3 0 000 6M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',back:'M15 5l-7 7 7 7',drop:'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z',info:'M12 8h.01M11 12h1v5h1M3 12a9 9 0 1018 0 9 9 0 10-18 0'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/* ==== Essen: Wochenplan, Rezepte, Vorlieben ==== */
const TAGS=[['huhn','Hähnchen','🐔'],['speck','Speck','🥓'],['rind','Rind','🐄'],['schwein','Schwein','🐖'],['lamm','Lamm','🐑'],['fisch','Fisch','🐟'],['meer','Meeresfrüchte','🦐'],['veggie','Vegetarisch','🥦'],['scharf','Scharf','🌶️'],['laktose','Milchprodukte','🧀'],['gluten','Gluten','🌾'],['nuss','Nüsse','🥜']];
const tagE=t=>(TAGS.find(x=>x[0]===t)||[])[2]||'';
const RSEED=(window.RECIPES||[]).map(r=>({id:r[0],name:r[1],emoji:r[2],tags:r[3],mins:r[4],health:r[5],ing:r[6],steps:r[7]||[],region:r[8]||'int',season:r[9]||[]}));
const SEAS={fr:'🌱 Frühling',so:'☀️ Sommer',he:'🍂 Herbst',wi:'❄️ Winter'};
const curSeason=()=>{const m=new Date().getMonth();return m<2||m===11?'wi':m<5?'fr':m<8?'so':'he'};
const inSeason=r=>!(r.season||[]).length||r.season.includes(curSeason());
const seasE=r=>(r.season||[]).map(k=>SEAS[k].split(' ')[0]).join('');
const REG=[['ch','🇨🇭 Schweiz'],['de','🇩🇪 Deutschland & Österreich'],['it','🇮🇹 Italien'],['med','🫒 Mittelmeer & Orient'],['asia','🥢 Asien'],['ind','🇮🇳 Indien'],['lat','🌮 Lateinamerika'],['int','🥗 International']];
const regL=k=>(REG.find(x=>x[0]===k)||[])[1]||'';
const rateOf=(r,id)=>((r.rate||{})[id])|0;
let RREG='';
let ETAB='plan',EWEEK=0,RFOR='all',RQ='',RFIL='';
const mem=()=>S.members||[];
const INGS=[['paprika','Paprika','paprika(?!pulver)'],['zucchini','Zucchini'],['aubergine','Aubergine'],['pilze','Pilze','champignon|pilz'],['zwiebel','Zwiebeln','zwiebel'],['knoblauch','Knoblauch'],['brokkoli','Brokkoli'],['blumenkohl','Blumenkohl'],['spinat','Spinat'],['tomate','Tomaten','tomate'],['karotte','Karotten','karotte|möhre'],['erbsen','Erbsen','(^|\\s)erbse'],['mais','Mais','(^|\\s)mais'],['bohnen','Bohnen','bohne'],['linsen','Linsen','linse'],['kichererbsen','Kichererbsen','kichererbse'],['avocado','Avocado'],['gurke','Gurke'],['sellerie','Sellerie'],['lauch','Lauch','lauch|porree'],['kohl','Kohl','kohl(?!rabi)'],['spargel','Spargel'],['suesskart','Süßkartoffel','süßkartoffel'],['oliven','Oliven','olive(?!nöl)'],['koriander','Koriander'],['kokos','Kokos'],['ei','Eier','(^|\\s)(ei|eier)(\\s|$)'],['ingwer','Ingwer'],['chili','Chili','chili']];
const ingRx=w=>{const d=INGS.find(x=>x[0]===w);try{return new RegExp(d?(d[2]||d[0]):w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i')}catch(e){return/^$/}};
const ingHit=(r,w)=>{const x=ingRx(w);return(r.ing||[]).some(s=>x.test(splitIng(s).n))};
const okFor=(r,ids)=>ids.every(id=>{const m=mem().find(x=>x.id===id);return!m||(rateOf(r,id)>=0&&!(r.tags||[]).some(t=>(m.no||[]).includes(t))&&!(m.noi||[]).some(w=>ingHit(r,w)))});
const rec=id=>(S.recipes||[]).find(r=>r.id===id);
const away=(d,m)=>(S.away||[]).some(a=>a.date===d&&a.m===m);
const mealOf=(d,w)=>(S.meals||[]).find(x=>x.date===d&&x.who===w);
const present=d=>mem().filter(m=>!away(d,m.id)).map(m=>m.id);
const av=id=>{const i=mem().findIndex(m=>m.id===id),m=mem()[i];return m?`<span class="av av${i%4}" title="${esc(m.name)}">${esc(m.name[0])}</span>`:''};
const hBadge=h=>h==null?'':`<span class="hb2 ${h>=80?'g':h>=60?'m':'l'}">♥ ${h}</span>`;
const mealTxt=x=>{const r=x&&rec(x.r);return r?`${r.emoji} <b>${esc(r.name)}</b>`:x&&x.t?`<b>${esc(x.t)}</b>`:''};
const weekDays=()=>{const s=addD(wk(today()),EWEEK*7);return[0,1,2,3,4,5,6].map(i=>addD(s,i))};
const wdS=d=>D(d).toLocaleDateString('de-DE',{weekday:'short'}).replace('.','').toUpperCase();
const mealsIn=days=>(S.meals||[]).filter(x=>days.includes(x.date));
const essPlan=()=>{const days=weekDays(),t=today();
const kw=(()=>{const d=D(days[3]),y=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-y)/864e5-3+(y.getDay()+6)%7)/7)})();
const rows=days.map(d=>{const sh=mealOf(d,'all'),pres=present(d);let inner;
if(sh)inner=`<button class="meal" data-a="mpick" data-d="${d}" data-w="all">${pres.map(av).join('')}<div class="mt">${mealTxt(sh)||'<span class="mut">zusammen – noch offen</span>'}</div>${sh.r?hBadge(rec(sh.r)?.health):''}</button>`;
else inner=`<div class="split">${mem().map(m=>{if(away(d,m.id))return`<button class="meal away" data-a="mpick" data-d="${d}" data-w="${m.id}">${av(m.id)}<div class="mt mut">weg</div></button>`;
const x=mealOf(d,m.id);return`<button class="meal${x?'':' empty'}" data-a="mpick" data-d="${d}" data-w="${m.id}">${av(m.id)}<div class="mt">${mealTxt(x)||'<span class="mut">＋ planen</span>'}</div></button>`}).join('')}</div>`;
return`<div class="mday${d===t?' today':''}"><div class="dn">${wdS(d)}<small>${D(d).getDate()}.</small></div>${inner}</div>`}).join('');
const ms=mealsIn(days),rs=ms.map(x=>rec(x.r)).filter(Boolean),avg=rs.length?Math.round(rs.reduce((a,r)=>a+r.health,0)/rs.length):0,veg=rs.filter(r=>r.tags.includes('veggie')).length;
const need=shopNeed(days);
return`<div class="wnav"><button class="ib" data-a="ewk" data-v="-1" aria-label="Vorige Woche">‹</button><b>${EWEEK===0?'Diese Woche':EWEEK===1?'Nächste Woche':'KW '+kw}</b><span class="mut">KW ${kw}</span><button class="ib" data-a="ewk" data-v="1" aria-label="Nächste Woche">›</button></div><button class="btn p w auto" data-a="auto">✨ Woche automatisch planen</button>
<section class="card">${rows}</section>
<section class="card"><div class="hd"><h3>Gesund-Bilanz</h3><span class="mut">${rs.length} Rezepte geplant</span></div>
<div class="hrow"><div class="hring" style="--p:${avg}"><b>${rs.length?avg:'–'}</b></div><div class="grow mut">${!rs.length?'Plane Rezepte, dann siehst du hier, wie ausgewogen eure Woche ist.':avg>=80?'Top! Sehr ausgewogene Woche.':avg>=65?'Gut – noch 1–2 Gemüsegerichte und es wird top.':'Eher deftig – wie wäre es mit '+esc((S.recipes||[]).filter(r=>r.health>=85).slice(0,2).map(r=>r.name).join(' oder '))+'?'}<br>🥦 ${veg}× vegetarisch</div></div></section>
${need.length?`<button class="btn p w" data-a="eshop">${ic('cart')}${need.length} Zutaten auf die Einkaufsliste</button>`:rs.length?`<p class="mut" style="text-align:center">✓ Alle Zutaten der Woche stehen auf der Einkaufsliste</p>`:''}`};
const splitIng=s=>{const m=String(s).match(/^([\d.,/½¼]+\s*(?:g|kg|ml|l|L|EL|TL|Dose[n]?|Stk|Pck|Bund)?)\s+(.+)$/);return m?{q:m[1],n:m[2]}:{q:'',n:String(s)}};
const shopNeed=days=>{const open=S.items.filter(i=>!i.done).map(i=>i.text.toLowerCase()),seen=new Set(),out=[];
mealsIn(days).forEach(x=>{const r=rec(x.r);if(r&&x.date>=today())(r.ing||[]).forEach(s=>{const g=splitIng(s),k=g.n.toLowerCase();if(!seen.has(k)&&!open.includes(k)){seen.add(k);out.push({...g,r:r.name})}})});return out};
const essRez=()=>{const L=(S.recipes||[]).filter(r=>(RFOR==='all'?okFor(r,mem().map(m=>m.id)):RFOR==='any'?true:okFor(r,[RFOR]))&&(!RREG||r.region===RREG)&&(!RFIL||(RFIL==='fit'?r.health>=80:RFIL==='fast'?r.mins<=25:RFIL==='fav'?mem().some(m=>rateOf(r,m.id)>0):RFIL==='saison'?(r.season||[]).includes(curSeason()):r.tags.includes(RFIL)))).sort((a,b)=>b.health-a.health);
return`<div class="chips">${[['all','Für beide']].concat(mem().map(m=>[m.id,'Für '+m.name]),[['any','Alle Rezepte']]).map(c=>`<button class="chip" aria-pressed="${RFOR===c[0]}" data-a="rfor" data-id="${c[0]}">${esc(c[1])}</button>`).join('')}</div>
<div class="chips">${[['','Alle'],['saison',SEAS[curSeason()]+' jetzt'],['fav','❤️ Favoriten'],['fit','♥ Gesund'],['fast','⏱ Schnell'],['veggie','🥦 Veggie'],['huhn','🐔 Hähnchen'],['fisch','🐟 Fisch']].map(c=>`<button class="chip sm" aria-pressed="${RFIL===c[0]}" data-a="rfil" data-id="${c[0]}">${c[1]}</button>`).join('')}</div>
<div class="chips">${[['','🌍 Alle Regionen']].concat(REG).map(c=>`<button class="chip sm" aria-pressed="${RREG===c[0]}" data-a="rreg" data-id="${c[0]}">${c[1]} <span class="mut">${c[0]?(S.recipes||[]).filter(r=>r.region===c[0]).length:(S.recipes||[]).length}</span></button>`).join('')}</div>
<input class="srch" id="rsearch" type="search" placeholder="Rezept suchen …" value="${esc(RQ)}" autocomplete="off">
<p class="mut" style="margin:-4px 0 8px">${L.length} Rezepte</p><div id="rlist">${L.map(r=>`<button class="card rcard" data-a="ropen" data-id="${r.id}" data-n="${esc(r.name.toLowerCase())}"><span class="remo">${esc(r.emoji||'🍽')}</span><span class="grow"><b>${esc(r.name)}</b><span class="rmeta">${hBadge(r.health)}<span class="mut">⏱ ${r.mins} Min</span><span>${r.tags.map(tagE).join(' ')}</span>${seasE(r)?`<span class="tg">${seasE(r)}</span>`:''}${mem().map(m=>{const v=rateOf(r,m.id);return v?`<span class="rt ${v>0?'up':'dn'}">${v>0?'❤️':'👎'}${esc(m.name[0])}</span>`:''}).join('')}</span><span class="mut rfit">${esc(regL(r.region))} · passt: ${mem().filter(m=>okFor(r,[m.id])).map(m=>esc(m.name)).join(', ')||'niemandem'}</span></span></button>`).join('')||`<section class="card">${empty('Keine passenden Rezepte')}</section>`}</div>`};
const essPref=()=>mem().map(m=>{const own=(m.noi||[]).filter(w=>!INGS.some(x=>x[0]===w));return`<section class="card"><div class="hd"><h3>${av(m.id)} ${esc(m.name)} möchte nicht …</h3></div><div class="day" style="margin-top:4px">Fleisch, Fisch & Sonstiges</div><div class="chips wrap">${TAGS.map(t=>`<button class="chip sm ${(m.no||[]).includes(t[0])?'no':''}" data-a="pref" data-m="${m.id}" data-id="${t[0]}">${t[2]} ${t[1]}</button>`).join('')}</div>
<div class="day">Gemüse & Zutaten</div><div class="chips wrap">${INGS.map(t=>`<button class="chip sm ${(m.noi||[]).includes(t[0])?'no':''}" data-a="prefi" data-m="${m.id}" data-id="${t[0]}">${t[1]}</button>`).join('')}${own.map(w=>`<button class="chip sm no" data-a="prefi" data-m="${m.id}" data-id="${esc(w)}">${esc(w)} ✕</button>`).join('')}</div>
<div class="row" style="gap:8px;margin-top:10px"><input class="srch" style="margin:0" id="noi-${m.id}" type="text" maxlength="30" placeholder="Andere Zutat, z. B. Rosinen" autocomplete="off"><button class="btn" data-a="prefadd" data-m="${m.id}">Hinzufügen</button></div>
<p class="mut">Durchgestrichen = Rezepte damit werden für ${esc(m.name)} ausgeblendet.</p></section>`}).join('')+`<p class="mut" style="text-align:center">Rezepte für „beide“ berücksichtigen die Vorlieben von allen.</p>`;
const essen=()=>`<div class="seg2">${[['plan','Plan'],['rez','Rezepte'],['pref','Vorlieben']].map(t=>`<button aria-pressed="${ETAB===t[0]}" data-a="etab" data-id="${t[0]}">${t[1]}</button>`).join('')}</div>`+(ETAB==='rez'?essRez():ETAB==='pref'?essPref():essPlan());
const mealSheet=(d,w)=>{const isAll=w==='all',m=mem().find(x=>x.id===w),x=mealOf(d,w),ids=isAll?present(d):[w];
const L=(S.recipes||[]).filter(r=>okFor(r,ids)).sort((a,b)=>b.health-a.health);
openSheet(`${dayLbl(d)} · ${isAll?'Zusammen':esc(m?m.name:'')}`,
`<div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px"><button class="chip" aria-pressed="${isAll}" data-a="mtog" data-d="${d}">${isAll?'✓ Zusammen essen':'Zusammen essen'}</button>${mem().map(p=>`<button class="chip ${away(d,p.id)?'no':''}" data-a="maway" data-d="${d}" data-m="${p.id}" data-w="${w}">${esc(p.name)} ${away(d,p.id)?'ist weg':'da'}</button>`).join('')}</div>
<label class="fld">Eigenes Gericht / Notiz<input id="mfree" type="text" maxlength="80" value="${esc(x&&!x.r?x.t:'')}" placeholder="z. B. Reste, Pizza, Kantine" autocomplete="off"></label>
<div class="row" style="gap:8px"><button class="btn p grow" data-a="mfree" data-d="${d}" data-w="${w}">Speichern</button>${x?`<button class="btn grow" data-a="mclr" data-d="${d}" data-w="${w}">Leeren</button>`:''}</div>
<div class="day">Passende Rezepte (${L.length})</div>${L.map(r=>`<button class="ml rpick${x&&x.r===r.id?' sel':''}" data-a="mset" data-d="${d}" data-w="${w}" data-r="${r.id}"><span class="remo sm">${esc(r.emoji)}</span><span class="grow">${esc(r.name)}<span class="rmeta">${hBadge(r.health)}<span class="mut">⏱ ${r.mins}</span></span></span></button>`).join('')}`,1)};
/* ---- Auto-Planer ---- */
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const MAIN=['huhn','speck','rind','schwein','lamm','fisch','meer','veggie'];
const mainOf=r=>(r.tags||[]).find(t=>MAIN.includes(t))||'';
const ATOG={};
const planDays=()=>weekDays().filter(d=>d>=today());
const together=d=>{const sh=mealOf(d,'all');if(sh)return true;if(mem().some(m=>mealOf(d,m.id)))return false;return ATOG[d]!==false&&present(d).length>=2};
const slotsOf=d=>{const sh=mealOf(d,'all'),pres=present(d);if(sh)return sh.r||sh.t?[]:['all'];if(together(d))return['all'];return pres.filter(id=>!mealOf(d,id))};
const scoreR=(r,ids,ctx,R)=>{let sc=r.health+R()*35;ids.forEach(id=>{if(rateOf(r,id)>0)sc+=25});if(mainOf(r)===ctx.prev)sc-=25;if(ctx.wd&&r.mins>40)sc-=15;if(mainOf(r)==='veggie'&&ctx.veg<2)sc+=8;if((r.season||[]).length)sc+=inSeason(r)?12:-15;return sc};
const cands=(d,w,n,seed,skip)=>{const R=rng(seed),ids=w==='all'?present(d):[w],used=new Set(mealsIn(weekDays()).map(x=>x.r).filter(Boolean)),pd=addD(d,-1),pm=(mealOf(pd,'all')||mealOf(pd,w)||{}).r;
const ctx={prev:pm&&rec(pm)?mainOf(rec(pm)):'',wd:(D(d).getDay()+6)%7<5,veg:mealsIn(weekDays()).filter(x=>rec(x.r)&&mainOf(rec(x.r))==='veggie').length};
return(S.recipes||[]).filter(r=>!/oats|müesli|toast|porridge|granola/i.test(r.name)&&!used.has(r.id)&&!(skip&&skip.has(r.id))&&okFor(r,ids)).map(r=>[scoreR(r,ids,ctx,R),r]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]).reduce((o,r,i,L)=>{if(o.length<n&&!o.some(y=>mainOf(y)===mainOf(r)))o.push(r);if(i===L.length-1)L.forEach(z=>{if(o.length<n&&!o.includes(z))o.push(z)});return o},[])};
const autoPlan=seed=>{const out=[];planDays().forEach((d,i)=>slotsOf(d).forEach((w,j)=>{const c=cands(d,w,1,seed+i*31+j);if(c[0]){setMeal(d,w,{r:c[0].id});out.push(1)}}));save();return out};
const presHtml=()=>planDays().map(d=>{const sh=mealOf(d,'all'),fixed=!!sh||mem().some(m=>mealOf(d,m.id)),tg=together(d);
return`<div class="prow"><span class="dn sm">${wdS(d)}<small>${D(d).getDate()}.</small></span><div class="grow pchips">${mem().map(m=>`<button class="chip sm${away(d,m.id)?' no':' here'}" data-a="apres" data-d="${d}" data-m="${m.id}">${av(m.id)} ${away(d,m.id)?'weg':'da'}</button>`).join('')}${present(d).length>=2?`<button class="chip sm" aria-pressed="${tg}" data-a="atog" data-d="${d}"${fixed?' disabled':''}>${tg?'🍽 zusammen':'getrennt'}</button>`:''}</div></div>`}).join('');
const autoSheet=()=>{const ds=planDays();openSheet('Woche planen',ds.length?`<div class="day" style="margin-top:0">1 · Wer ist wann da?</div><p class="mut">Tippe auf eine Person, um sie für den Tag ab- oder anzumelden.</p>${presHtml()}
<div class="day">2 · Planen</div><p class="mut">Nur freie Mahlzeiten werden geplant, schon Geplantes bleibt stehen.</p>
<button class="btn p w" data-a="a3">🗓 Tag für Tag – je 3 Vorschläge</button><button class="btn w" data-a="afull" style="margin-top:8px">⚡ Alles automatisch planen</button>`:empty('Diese Woche ist vorbei – wechsle zur nächsten Woche.'),1)};
let AQ=[],AI=0,ASEED=0,ASKIP=new Set();
const stepSheet=()=>{while(AI<AQ.length&&!slotsOf(AQ[AI].d).includes(AQ[AI].w))AI++;
if(AI>=AQ.length){close();ETAB='plan';render();toast('Woche geplant');return}
const x=AQ[AI],C=cands(x.d,x.w,3,ASEED,ASKIP),who2=x.w==='all'?present(x.d).map(av).join('')+' Zusammen':av(x.w)+' '+esc(mName(x.w));
openSheet(`${dayLbl(x.d)}`,`<div class="row" style="gap:8px;margin-bottom:6px"><span class="grow">${who2}</span><span class="mut">${AI+1} von ${AQ.length}</span></div><div class="sbar" style="margin-bottom:14px"><i style="width:${AI/AQ.length*100}%"></i></div>
${C.map(r=>`<button class="card rcard" data-a="apk" data-r="${r.id}"><span class="remo">${esc(r.emoji)}</span><span class="grow"><b>${esc(r.name)}</b><span class="rmeta">${hBadge(r.health)}<span class="mut">⏱ ${r.mins} Min</span><span>${r.tags.map(tagE).join(' ')}</span></span><span class="mut rfit">${esc(regL(r.region))}</span></span></button>`).join('')||empty('Keine passenden Rezepte')}
<div class="row" style="gap:8px"><button class="btn grow" data-a="arer">🔀 Andere</button><button class="btn grow" data-a="askp">Überspringen</button></div><button class="btn w ghost" style="margin-top:8px" data-a="aend">Fertig</button>`,1)};

const setMeal=(d,w,o)=>{S.meals=S.meals||[];let x=mealOf(d,w);if(!o){if(x)S.meals=S.meals.filter(y=>y!==x);return}if(!x){x={id:uid(),date:d,who:w,by:who()};S.meals.push(x)}Object.assign(x,{r:'',t:''},o)};
const recSheet=id=>{const r=rec(id);if(!r)return;openSheet(`${r.emoji} ${r.name}`,`<div class="rmeta" style="margin-bottom:10px">${hBadge(r.health)}<span class="mut">⏱ ${r.mins} Min</span>${r.tags.map(t=>`<span class="tg">${tagE(t)} ${(TAGS.find(x=>x[0]===t)||[])[1]||t}</span>`).join('')}</div>
<div class="rate">${me()?`<button class="chip grow${rateOf(r,me().id)>0?' on':''}" data-a="rate" data-id="${r.id}" data-v="1">❤️ Lieblingsgericht</button><button class="chip grow${rateOf(r,me().id)<0?' bad':''}" data-a="rate" data-id="${r.id}" data-v="-1">👎 Mag ich nicht</button>`:''}</div>${mem().filter(m=>rateOf(r,m.id)&&(!me()||m.id!==me().id)).map(m=>`<p class="mut">${esc(m.name)}: ${rateOf(r,m.id)>0?'❤️ Lieblingsgericht':'👎 mag es nicht'}</p>`).join('')}<p class="mut">${esc(regL(r.region))} · ${(r.season||[]).length?'Saison: '+r.season.map(k=>SEAS[k]).join(', '):'ganzjährig'}</p><p class="mut">Passt für: ${mem().filter(m=>okFor(r,[m.id])).map(m=>esc(m.name)).join(', ')||'niemanden'}</p>
<div class="day">Zutaten</div><ul class="ing">${(r.ing||[]).map(s=>{const g=splitIng(s);return`<li><span>${esc(g.n)}</span><span class="mut">${esc(g.q)}</span></li>`}).join('')}</ul>${(r.steps||[]).length?`<div class="day">Zubereitung</div><ol class="steps">${r.steps.map((x,i)=>`<li data-a="step" role="button" tabindex="0"><span class="sn">${i+1}</span><span>${esc(x)}</span></li>`).join('')}</ol><p class="mut" style="font-size:13px">Tipp: Schritt antippen, um ihn abzuhaken.</p>`:''}
<div class="row" style="gap:8px;margin-top:12px"><button class="btn p grow" data-a="rtoday" data-id="${r.id}">Heute kochen</button><button class="btn grow" data-a="rshop" data-id="${r.id}">${ic('cart')}Einkaufen</button></div>
<button class="btn w ghost" style="margin-top:10px" data-a="rdel" data-id="${r.id}">Rezept löschen</button>`,1)};
document.addEventListener('input',e=>{if(e.target.id==='rsearch'){RQ=e.target.value.toLowerCase();document.querySelectorAll('#rlist .rcard').forEach(c=>c.hidden=!!RQ&&!c.dataset.n.includes(RQ))}});
const addIngs=(list,label)=>{const L=S.lists[0];if(!L)return 0;let n=0;list.forEach(g=>{S.items.push({id:uid(),list:L.id,text:g.n,qty:g.q,done:false,by:who(),note:label||g.r||''});n++});return n};
const EA={
etab(el){ETAB=el.dataset.id;render()},ewk(el){EWEEK+=+el.dataset.v;render()},
rfor(el){RFOR=el.dataset.id;render()},rfil(el){RFIL=el.dataset.id;render()},ropen(el){recSheet(el.dataset.id)},
mpick(el){mealSheet(el.dataset.d,el.dataset.w)},
mset(el){const{d,w,r}=el.dataset;setMeal(d,w,{r});save();close();render();toast(rec(r).name+' geplant')},
mfree(el){const{d,w}=el.dataset,v=$('#mfree').value.trim();setMeal(d,w,v?{t:v}:null);save();close();render()},
mclr(el){setMeal(el.dataset.d,el.dataset.w,null);save();close();render()},
mtog(el){const d=el.dataset.d,sh=mealOf(d,'all');
if(sh){S.meals=S.meals.filter(x=>x!==sh);mem().forEach(m=>{if(!mealOf(d,m.id)&&(sh.r||sh.t))S.meals.push({id:uid(),date:d,who:m.id,r:sh.r,t:sh.t,by:who()})})}
else{const first=mem().map(m=>mealOf(d,m.id)).find(Boolean);S.meals=S.meals.filter(x=>!(x.date===d&&x.who!=='all'));S.meals.push({id:uid(),date:d,who:'all',r:first?first.r:'',t:first?first.t:'',by:who()})}
save();close();render();mealSheet(d,mealOf(d,'all')?'all':(me()||mem()[0]).id)},
maway(el){const{d,m}=el.dataset;S.away=S.away||[];const i=S.away.findIndex(a=>a.date===d&&a.m===m);if(i>=0)S.away.splice(i,1);else S.away.push({id:uid(),date:d,m});save();render();
let w=el.dataset.w;if(w==='all'&&!mealOf(d,'all'))w=(me()||mem()[0]).id;if(w!=='all'&&!mem().some(x=>x.id===w))w='all';mealSheet(d,w)},
pref(el){const m=mem().find(x=>x.id===el.dataset.m);m.no=m.no||[];const t=el.dataset.id;m.no=m.no.includes(t)?m.no.filter(x=>x!==t):m.no.concat(t);save();render()},
eshop(){const n=addIngs(shopNeed(weekDays()));save();render();toast(n+' Zutaten auf „'+S.lists[0].name+'“')},
rshop(el){const r=rec(el.dataset.id),open=S.items.filter(i=>!i.done).map(i=>i.text.toLowerCase());const n=addIngs((r.ing||[]).map(splitIng).filter(g=>!open.includes(g.n.toLowerCase())),r.name);save();close();render();toast(n?n+' Zutaten auf die Einkaufsliste':'Alles schon auf der Liste')},
rtoday(el){const d=today(),w=mealOf(d,'all')||mem().every(m=>!mealOf(d,m.id))?'all':(me()||mem()[0]).id;setMeal(d,w,{r:el.dataset.id});save();close();ETAB='plan';EWEEK=0;render();toast('Für heute geplant')},
joinh(){joinSheet()},
copycode(){const c=HomeSync.fullCode(),ok=()=>toast('Code kopiert');if(navigator.clipboard)navigator.clipboard.writeText(c).then(ok,()=>prompt('Code kopieren:',c));else prompt('Code kopieren:',c)},
joindo(){const v=$('#joinin').value;if(v.includes(HomeSync.fullCode())&&HomeSync.fullCode()){toast('Das ist schon dein Haushalt');return}if(!HomeSync.join(v))toast('Ungültiger Code')},
resync(){HomeSync.resync();toast('Wird abgeglichen …');setTimeout(()=>{if(!$('#sh').hidden&&$('#syncst'))A.more()},1500)},
rreg(el){RREG=el.dataset.id;render()},
rate(el){const r=rec(el.dataset.id),id=me()&&me().id;if(!r||!id)return;const v=+el.dataset.v;r.rate=Object.assign({},r.rate);if(r.rate[id]===v)delete r.rate[id];else r.rate[id]=v;save();render();recSheet(r.id)},
auto(){autoSheet()},
apres(el){const{d,m}=el.dataset;S.away=S.away||[];const k=S.away.findIndex(a=>a.date===d&&a.m===m);if(k>=0)S.away.splice(k,1);else S.away.push({id:uid(),date:d,m});save();render();autoSheet()},
atog(el){const d=el.dataset.d;ATOG[d]=!together(d);autoSheet()},
afull(){const L=autoPlan(Date.now());close();ETAB='plan';render();toast(L.length?L.length+' Mahlzeiten geplant':'Alles schon geplant')},
a3(){AQ=[];planDays().forEach(d=>slotsOf(d).forEach(w=>AQ.push({d,w})));AI=0;ASEED=Date.now();ASKIP=new Set();if(!AQ.length){close();toast('Alles schon geplant');return}stepSheet()},
apk(el){const x=AQ[AI];setMeal(x.d,x.w,{r:el.dataset.r});save();render();AI++;ASKIP=new Set();stepSheet()},
arer(){cands(AQ[AI].d,AQ[AI].w,3,ASEED,ASKIP).forEach(r=>ASKIP.add(r.id));ASEED++;stepSheet()},
askp(){AI++;ASKIP=new Set();stepSheet()},aend(){close();ETAB='plan';render()},
rdel(el){const id=el.dataset.id;close();del(()=>{S.recipes=S.recipes.filter(r=>r.id!==id);if(RSEED.some(b=>b.id===id))S.recDel=(S.recDel||[]).concat(id)},'Rezept gelöscht')},
step(el){el.classList.toggle('done')},
prefi(el){const m=mem().find(x=>x.id===el.dataset.m),w=el.dataset.id;m.noi=m.noi||[];m.noi=m.noi.includes(w)?m.noi.filter(x=>x!==w):m.noi.concat(w);save();render()},
prefadd(el){const m=mem().find(x=>x.id===el.dataset.m),i=$('#noi-'+m.id),w=(i.value||'').trim();if(!w)return;m.noi=m.noi||[];if(!m.noi.some(x=>x.toLowerCase()===w.toLowerCase()))m.noi.push(w);save();render();toast('„'+w+'“ wird bei '+m.name+' ausgeblendet')}};

/* ---- State ---- */
const seed=()=>{const t=today(),a=n=>addD(t,n);return{
cur:'l1',theme:'auto',
lists:[{id:'l1',name:'Supermarkt'},{id:'l2',name:'Drogerie'},{id:'l3',name:'Baumarkt'}],
items:[['l1','Milch','2 l'],['l1','Eier','10'],['l1','Vollkornbrot','1'],['l1','Tomaten','500 g'],['l1','Haferflocken','1',1],['l2','Zahnpasta','1'],['l2','Spülmittel','2'],['l2','Müllbeutel 35 l','1 Rolle'],['l3','Glühbirne E27','2'],['l3','Dübel 6 mm','1 Pkg.']].map(x=>({id:uid(),list:x[0],text:x[1],qty:x[2],done:!!x[3]})),
events:[[0,'17:00','Paket beim Nachbarn abholen',''],[1,'09:30','Handwerker: Wasserhahn Küche','Schlüssel bereitlegen'],[3,'14:15','Zahnarzt','Kontrolle'],[6,'','Geburtstag Oma','Kuchen mitbringen'],[9,'10:00','Zählerablesung Vermieter','']].map(x=>({id:uid(),date:a(x[0]),time:x[1],title:x[2],note:x[3]})),
maint:[['Heizung entlüften',180,-190],['Rauchmelder testen',30,-12],['Filter Dunstabzug reinigen',90,-80],['Entkalken Kaffeemaschine',60,-61],['Siphon Waschbecken reinigen',120,-30]].map(x=>({id:uid(),title:x[0],days:x[1],last:a(x[2])})),
plants:[['Monstera','Wohnzimmer',7,-7],['Ficus','Wohnzimmer',10,-4],['Küchenkräuter','Küche',3,-4],['Bogenhanf','Schlafzimmer',14,-5],['Orchidee','Bad',7,-2]].map(x=>({id:uid(),name:x[0],room:x[1],days:x[2],last:a(x[3])})),
ideas:[],history:[],recipes:[],recDel:[],meals:[],away:[],
members:[{id:'m1',name:'Philipp',role:'user'},{id:'m2',name:'Géraldine',role:'user'}],
tasks:[['Geschirrspüler ausräumen','d',''],['Bett lüften','d',t],['Müll rausbringen','w',''],['Staubsaugen','w',a(-8)],['Bad putzen','w',a(-9)],['Glühbirne im Flur wechseln','o','']].map(x=>({id:uid(),title:x[0],freq:x[1],done:x[2]})),
devices:[{id:'l1',type:'light',room:'Wohnzimmer',name:'Stehlampe',on:true,val:70},{id:'l2',type:'light',room:'Küche',name:'Deckenlicht',on:false,val:100},{id:'l3',type:'light',room:'Schlafzimmer',name:'Nachttischlampe',on:false,val:40},
{id:'h1',type:'heat',room:'Wohnzimmer',name:'Thermostat',cur:20.5,target:21},{id:'h2',type:'heat',room:'Schlafzimmer',name:'Thermostat',cur:18.2,target:18},
{id:'b1',type:'blind',room:'Wohnzimmer',name:'Rollladen',pos:100},{id:'b2',type:'blind',room:'Schlafzimmer',name:'Rollladen',pos:40},
{id:'d1',type:'lock',room:'Flur',name:'Haustür',locked:true}],
log:[{t:'07:12',m:'Haustür: verriegelt'},{t:'06:45',m:'Schlafzimmer Rollladen: 40 %'}]}};
let S;
try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
S=Object.assign(seed(),S&&typeof S==='object'?S:{});
const migR=(add=true)=>{let ch=false;S.recipes=S.recipes||[];const del=S.recDel||[];
RSEED.forEach(b=>{const x=S.recipes.find(r=>r.id===b.id);if(x){if(!x.by&&x.name===b.name){if(!x.steps||!x.steps.length){x.steps=b.steps.slice();ch=true}if(!x.region){x.region=b.region;ch=true}if(!x.season){x.season=b.season.slice();ch=true}}}else if(add&&!del.includes(b.id)){S.recipes.push(JSON.parse(JSON.stringify(b)));ch=true}});return ch};
if(!(window.HomeSync&&HomeSync.configured()))migR();
/* Personen-Anpassungen erst NACH dem Abgleich mit dem Netz – sonst überschreibt ein veraltetes Handy neuere Vorlieben */
const migM=()=>{let ch=false;(S.members||[]).forEach(m=>{if(m.name==='Geraldine'){m.name='Géraldine';ch=true}if(!m.no){m.no=m.name==='Géraldine'?['rind','schwein','lamm']:[];ch=true}});return ch};
if(!(window.HomeSync&&HomeSync.configured()))migM();
const store=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
const save=()=>{store();window.HomeSync&&HomeSync.push(S)};
/* ---- Smart-Home-Adapter ---- */
/* Alle Geraeteaktionen laufen ueber homeApi (js/home-api.js). Modus/URL in js/config.js. */
const homeApi=createHomeApi(window.HOME_CONFIG||{});
const act=async(id,a,v)=>{const d=S.devices.find(x=>x.id===id);if(!d)return;let r;
try{r=await homeApi.send(d,a,v)}catch(e){r={ok:false,msg:'Steuerung nicht erreichbar'}}
if(!r||!r.ok){toast((r&&r.msg)||'Aktion fehlgeschlagen');return}
Object.assign(d,r.patch);S.log.unshift({t:hm(),m:r.msg,by:who()});S.log=S.log.slice(0,12);save();render()};
/* ---- Helfer ---- */
const left=o=>diff(today(),addD(o.last,o.days));
const lbl=n=>n<0?`seit ${-n} ${-n==1?'Tag':'Tagen'} überfällig`:n===0?'heute fällig':`fällig in ${n} ${n==1?'Tag':'Tagen'}`;
const pct=o=>Math.min(100,Math.max(0,Math.round(diff(o.last,today())/o.days*100)));
const isDone=t=>t.freq==='d'?t.done===today():t.freq==='w'?!!t.done&&wk(t.done)===wk(today()):!!t.done;
const FQ={d:'täglich',w:'wöchentlich',o:'einmalig'};
const dev=id=>S.devices.find(x=>x.id===id);
const empty=t=>`<p class="empty">${t}</p>`;
const del=(fn,msg)=>{const snap=JSON.stringify(S);fn();save();render();toast(msg||'Gelöscht',()=>{S=JSON.parse(snap);save();render()})};
const nums=(a,b)=>String(a).replace('.',',');
const sw=(on,a,id,label)=>`<button class="sw" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-a="${a}" data-id="${id}"></button>`;
const chk=(on,a,id,label)=>`<button class="chk" role="checkbox" aria-checked="${on}" aria-label="${esc(label)}" data-a="${a}" data-id="${id}"><i>${ic('chk')}</i></button>`;
const delb=(a,id,l)=>`<button class="ib" data-a="${a}" data-id="${id}" aria-label="${esc(l)} löschen">${ic('trash')}</button>`;
/* ---- Module ---- */
const REP={w:'wöchentlich','2w':'alle 2 Wochen',m:'monatlich',y:'jährlich'};
const nextOcc=(d,r)=>{const x=D(d);if(r==='w')x.setDate(x.getDate()+7);else if(r==='2w')x.setDate(x.getDate()+14);else if(r==='m')x.setMonth(x.getMonth()+1);else if(r==='y')x.setFullYear(x.getFullYear()+1);return iso(x)};
const evs=(days=90)=>{const t=today(),end=addD(t,days),out=[];
S.events.forEach(e=>{if(!e.rep){if(e.date>=t)out.push(e);return}let d=e.date,g=0;while(d<t&&g++<2000)d=nextOcc(d,e.rep);while(d<=end&&g++<2200){out.push(Object.assign({},e,{date:d,occ:d!==e.date}));d=nextOcc(d,e.rep)}});
return out.sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))};
const evRow=e=>`<div class="it"><div class="grow"><b>${esc(e.title)}</b><div class="mut">${e.time?esc(e.time)+' Uhr':'ganztägig'}${e.note?' · '+esc(e.note):''}${e.by?' · '+esc(e.by):''}</div></div></div>`;
const modules=[
{id:'uebersicht',title:'Übersicht',icon:'home',add:'quick',render(){
return launcher()+layout().order.filter(id=>!layout().hidden.includes(id)).map(id=>{const w=WIDGETS.find(x=>x.id===id);return w?w.r():''}).join('')+`<button class="btn w" data-a="dash">${ic('sliders')}Übersicht anpassen</button>`}},
{id:'einkauf',title:'Einkauf',icon:'cart',add:'item',render(){
if(!S.lists.some(l=>l.id===S.cur))S.cur=S.lists[0]?.id;
const its=S.items.filter(i=>i.list===S.cur),op=its.filter(i=>!i.done),dn=its.filter(i=>i.done);
const row=i=>`<div class="it ${i.done?'done':''}">${chk(i.done,'tick',i.id,i.text)}<div class="grow">${esc(i.text)}${i.done?von(i.doneBy,'abgehakt von '):von(i.by)}</div>${i.qty?`<span class="mut">${esc(i.qty)}</span>`:''}${delb('delitem',i.id,i.text)}</div>`;
return`<div class="chips" role="group" aria-label="Listen">${S.lists.map(l=>`<button class="chip" aria-pressed="${l.id===S.cur}" data-a="list" data-id="${l.id}">${esc(l.name)} ${S.items.filter(i=>i.list===l.id&&!i.done).length}</button>`).join('')}<button class="chip" data-a="addlist">+ Liste</button></div>
<section class="card">${its.length?op.map(row).join('')+(dn.length?`<div class="day">Erledigt</div>`+dn.map(row).join(''):''):empty('Diese Liste ist leer')}</section>
<div class="row" style="flex-wrap:wrap">${dn.length?`<button class="btn grow" data-a="clear">Erledigte löschen</button>`:''}<button class="btn grow" data-a="renlist">Umbenennen</button><button class="btn grow" data-a="dellist">Liste löschen</button></div>`}},
{id:'termine',title:'Termine',icon:'cal',add:'event',render(){
const l=evs(),days=[...new Set(l.map(e=>e.date))];
return days.length?days.map(d=>`<div class="day">${esc(dayLbl(d))}</div><section class="card">${l.filter(e=>e.date===d).map(e=>`<div class="it"><div class="grow"><b>${esc(e.title)}</b><div class="mut">${e.time?esc(e.time)+' Uhr':'ganztägig'}${e.rep?' · ↻ '+REP[e.rep]:''}${e.note?' · '+esc(e.note):''}${e.by?' · '+esc(e.by):''}</div></div>${delb('delev',e.id,e.title+(e.rep?' (Serie)':''))}</div>`).join('')}</section>`).join(''):`<section class="card">${empty('Keine anstehenden Termine')}</section>`}},
{id:'wartung',title:'Wartung',icon:'wr',add:'maint',render(){
return[...S.maint].sort((a,b)=>left(a)-left(b)).map(m=>{const n=left(m),d=n<=0;return`<section class="card ${d?'due':''}"><div class="row"><h3 class="grow">${esc(m.title)}</h3>${delb('delm',m.id,m.title)}</div>
<span class="badge ${d?'d':''}">${lbl(n)}</span><div class="bar ${d?'d':''}" role="progressbar" aria-valuenow="${pct(m)}" aria-valuemin="0" aria-valuemax="100" aria-label="Intervall"><i style="width:${pct(m)}%"></i></div>
<div class="row"><span class="mut grow">alle ${m.days} Tage · zuletzt ${fmt(m.last,{day:'numeric',month:'short',year:'numeric'})}${m.lastBy?' von '+esc(m.lastBy):''}</span><button class="btn ${d?'a':'p'}" data-a="donem" data-id="${m.id}">Erledigt</button></div></section>`}).join('')||`<section class="card">${empty('Keine Wartungspunkte')}</section>`}},
{id:'pflanzen',title:'Pflanzen',icon:'leaf',add:'plant',render(){
return[...S.plants].sort((a,b)=>left(a)-left(b)).map(p=>{const n=left(p),d=n<=0;return`<section class="card ${d?'due':''}"><div class="row"><div class="grow"><h3>${esc(p.name)}</h3><div class="mut">${esc(p.room)}</div></div>${delb('delp',p.id,p.name)}</div>
<span class="badge ${d?'d':''}">${n<0?`seit ${-n} ${-n==1?'Tag':'Tagen'} durstig`:n===0?'heute gießen':`gießen in ${n} ${n==1?'Tag':'Tagen'}`}</span><div class="bar ${d?'d':''}"><i style="width:${pct(p)}%"></i></div>
<div class="row"><span class="mut grow">alle ${p.days} Tage · zuletzt ${fmt(p.last)}${p.lastBy?' von '+esc(p.lastBy):''}</span><button class="btn ${d?'a':'p'}" data-a="water" data-id="${p.id}">${ic('drop')}Gegossen</button></div></section>`}).join('')||`<section class="card">${empty('Keine Pflanzen')}</section>`}},
{id:'wuensche',title:'Wünsche',icon:'idea',add:'idea',render(){const L=S.ideas||[];
const one=w=>{const v=voted().includes(w.id);return`<div class="it idea"><button class="vote" aria-pressed="${v}" data-a="vote" data-id="${w.id}" aria-label="Dafür stimmen"><span>${ic('up')}</span><b>${w.votes||0}</b></button><div class="grow"><b>${esc(w.title)}</b>${w.note?`<div class="mut pre">${esc(w.note)}</div>`:''}<div class="mut">${w.by?esc(w.by)+' · ':''}${fmtD(w.created)}</div><button class="badge ${w.status==='geplant'?'d':''}" data-a="istat" data-id="${w.id}" aria-label="Status ändern">${IST[w.status]||IST.neu}</button></div>${delb('delidea',w.id,w.title)}</div>`};
return`<div class="ban">${ic('idea')}<span>Was soll die App noch können? Wünsche eintragen, abstimmen, und Claude baut sie ein.</span></div>`+
(['neu','geplant','fertig'].map(st=>{const l=L.filter(w=>(w.status||'neu')===st).sort((a,b)=>(b.votes||0)-(a.votes||0));return l.length?`<div class="day">${IST[st]}</div><section class="card">${l.map(one).join('')}</section>`:''}).join('')||`<section class="card">${empty('Noch keine Wünsche – tippe auf +')}</section>`)
+(L.some(w=>w.status!=='fertig')?`<button class="btn w" data-a="ideacopy" style="margin-top:12px">Offene Wünsche kopieren</button>`:'')}},
{id:'aufgaben',title:'Aufgaben',icon:'list',add:'task',render(){
const mine=S.tasks.filter(t=>!isDone(t)&&me()&&t.as===me().id);
return taskStats()+['d','w','o'].map(f=>{const l=S.tasks.filter(t=>t.freq===f);return l.length?`<div class="day">${FQ[f]}</div><section class="card">${l.map(t=>`<div class="it ${isDone(t)?'done':''}">${chk(isDone(t),'task',t.id,t.title)}<div class="grow">${esc(t.title)}${isDone(t)?von(t.doneBy,'erledigt von ')+(t.rot&&mName(t.as)?`<div class="mut by">als Nächstes: ${esc(mName(t.as))}</div>`:''):`<button class="by asb" data-a="tas" data-id="${t.id}" aria-label="Zuständigkeit ändern">${asLbl(t)}</button>`}</div>${delb('delt',t.id,t.title)}</div>`).join('')}</section>`:''}).join('')||`<section class="card">${empty('Keine Aufgaben')}</section>`}},
{id:'essen',title:'Essen',icon:'meal',add:'recipe',render:()=>essen()},
{id:'steuerung',title:'Steuerung',icon:'rc',render(){
const rooms=[...new Set(S.devices.map(d=>d.room))];
const one=d=>{const n=esc(d.name);
if(d.type==='light')return`<div class="it" style="flex-wrap:wrap"><span class="row grow">${ic('bulb')}<b>${n}</b></span><span class="mut"><span class="rv">${d.on?d.val:0}</span> %</span>${sw(d.on,'dev',d.id,d.name)}<input type="range" min="0" max="100" step="5" value="${d.on?d.val:0}" data-r="dim" data-id="${d.id}" aria-label="${n} Helligkeit" style="flex-basis:100%"></div>`;
if(d.type==='heat')return`<div class="it"><span class="row grow">${ic('therm')}<span><b>${n}</b><div class="mut">Aktuell ${nums(d.cur)} °C</div></span></span><span class="step"><button class="ib" data-a="temp" data-id="${d.id}" data-v="-0.5" aria-label="Kälter">${ic('minus')}</button><b>${nums(d.target.toFixed(1))}°</b><button class="ib" data-a="temp" data-id="${d.id}" data-v="0.5" aria-label="Wärmer">${ic('plus')}</button></span></div>`;
if(d.type==='blind')return`<div class="it" style="flex-wrap:wrap"><span class="row grow">${ic('blind')}<b>${n}</b></span><span class="mut"><span class="rv">${d.pos}</span> % offen</span><input type="range" min="0" max="100" step="5" value="${d.pos}" data-r="pos" data-id="${d.id}" aria-label="${n} Position" style="flex-basis:100%"></div>`;
return`<div class="it"><span class="row grow">${ic('lock')}<span><b>${n}</b><div class="mut">${d.locked?'Verriegelt':'Entriegelt'}</div></span></span><button class="btn ${d.locked?'':'a'}" data-a="dev" data-id="${d.id}">${d.locked?'Entriegeln':'Verriegeln'}</button></div>`};
return(((window.HOME_CONFIG||{}).mode||'mock')==='mock'?`<div class="ban">${ic('info')}<span>Demo – noch nicht mit der echten Steuerung verbunden</span></div>`:'')+(SCN.length?`<div class="day">Lichtszenen</div><section class="card"><div class="scn">${SCN.map(x=>`<button class="scb" data-a="scene" data-id="${esc(x.id)}">${ic(P[x.icon]?x.icon:'bulb')}<span>${esc(x.name)}</span></button>`).join('')}</div></section>`:'')+rooms.map(r=>`<div class="day">${esc(r)}</div><section class="card">${S.devices.filter(d=>d.room===r).map(one).join('')}</section>`).join('')+`<div class="day">Aktivität</div><section class="card"><ul class="log">${S.log.map(l=>`<li><time>${esc(l.t)}</time><span>${esc(l.m)}${l.by?` <em class="mut">· ${esc(l.by)}</em>`:''}</span></li>`).join('')||'<li>Noch nichts</li>'}</ul></section>`}}];
/* ---- Startseite: Kachel-Menü ---- */
const TILE={einkauf:()=>{const n=S.items.filter(i=>!i.done).length;return[n,n==1?'Artikel offen':'Artikel offen']},
termine:()=>{const n=evs(7).length;return[n,'diese Woche']},
aufgaben:()=>{const n=S.tasks.filter(t=>!isDone(t)&&(!me()||!t.as||t.as===me().id)).length;return[n,me()?'für dich offen':'offen']},
pflanzen:()=>{const n=S.plants.filter(p=>left(p)<=0).length;return[n,n?'durstig':'alle versorgt']},
wartung:()=>{const n=S.maint.filter(m=>left(m)<=0).length;return[n,'fällig']},
wuensche:()=>{const n=(S.ideas||[]).filter(w=>w.status!=='fertig').length;return[n,'offen']}};
const launcher=()=>{const t=today(),sh=mealOf(t,'all');let food;
if(sh)food=`<div class="lfm">${present(t).map(av).join('')}<span>${mealTxt(sh)||'Zusammen – noch offen'}</span></div>`;
else food=mem().map(m=>{const x=mealOf(t,m.id);return`<div class="lfm">${av(m.id)}<span>${away(t,m.id)?'<i>weg</i>':mealTxt(x)||'<i>noch nichts geplant</i>'}</span></div>`}).join('');
return`<a class="ltile lfood" href="#essen"><span class="lic">${ic('meal')}</span><span class="grow"><small>Heute essen</small>${food}</span><span class="lgo">›</span></a>
<div class="lgrid">${MORE.map(id=>{const x=modules.find(y=>y.id===id),c=TILE[id]();return`<a class="ltile${c[0]&&(id==='pflanzen'||id==='wartung')?' warn':''}" href="#${id}"><span class="lic">${ic(x.icon)}</span><b>${x.title}</b><span class="lnum">${c[0]}<small> ${c[1]}</small></span></a>`}).join('')}</div>`};
/* ---- Übersicht-Kacheln (ein-/ausblendbar, pro Gerät) ---- */
const CGO={'Stromverbrauch':'steuerung','Luftqualität':'steuerung'};
const card=(t,link,lt,html)=>{const g=link||CGO[t]||'';return`<section class="card${g?' go':''}"${g?` data-go="${g}"`:''}><div class="hd"><h3>${t}</h3>${g?`<a href="#${g}">${lt||'Öffnen'} ›</a>`:''}</div>${html}</section>`};
const co2c=v=>v<800?['gut','ok']:v<1200?['mittel','d']:['lüften!','bad'];
const WIDGETS=[
{id:'termine',t:'Nächste Termine',r:()=>{const e3=evs().slice(0,3);return card('Nächste Termine','termine','Alle',e3.length?e3.map(e=>`<div class="it"><div class="grow"><b>${esc(e.title)}</b><div class="mut">${dayLbl(e.date)}${e.time?', '+esc(e.time)+' Uhr':''}</div></div></div>`).join(''):empty('Keine anstehenden Termine'))}},
{id:'woche',t:'Diese Woche',r:()=>{const t=today(),end=addD(t,6),L=[];
evs(7).filter(e=>e.date<=end).forEach(e=>L.push({d:e.date,s:(e.time||'99'),i:'cal',h:`<b>${esc(e.title)}</b>${e.time?' <span class="mut">'+esc(e.time)+'</span>':''}${e.rep?' <span class="mut">↻</span>':''}`}));
S.plants.forEach(p=>{const d=addD(p.last,p.days);if(d<=end)L.push({d:d<t?t:d,s:'98',i:'leaf',h:`${esc(p.name)} gießen`})});
S.maint.forEach(m=>{const d=addD(m.last,m.days);if(d<=end)L.push({d:d<t?t:d,s:'98',i:'wr',h:esc(m.title)})});
if(me())S.tasks.filter(x=>!isDone(x)&&x.as===me().id).forEach(x=>L.push({d:t,s:'97',i:'list',h:`${esc(x.title)} <span class="who me">du</span>`}));
L.sort((a,b)=>(a.d+a.s).localeCompare(b.d+b.s));const days=[...new Set(L.map(x=>x.d))];
return card('Diese Woche','termine','Termine',L.length?days.map(d=>`<div class="wkd">${esc(dayLbl(d))}</div>`+L.filter(x=>x.d===d).map(x=>`<div class="it wki">${ic(x.i)}<div class="grow">${x.h}</div></div>`).join('')).join(''):empty('Nichts geplant'))}},
{id:'zahlen',t:'Aufgaben & Einkauf',r:()=>{const tk=S.tasks.filter(t=>!isDone(t)).length,sh=S.items.filter(i=>!i.done).length;return`<div class="grid" style="margin-bottom:14px"><a class="stat" href="#aufgaben"><span class="mut">Offene Aufgaben</span><b>${tk}</b></a><a class="stat" href="#einkauf"><span class="mut">Einkauf offen</span><b>${sh}</b></a></div>`}},
{id:'szenen',t:'Lichtszenen',r:()=>card('Lichtszenen','steuerung','Steuerung',SCN.length?`<div class="scn">${SCN.map(x=>`<button class="scb" data-a="scene" data-id="${esc(x.id)}">${ic(P[x.icon]?x.icon:'bulb')}<span>${esc(x.name)}</span></button>`).join('')}</div>`:empty('Keine Szenen'))},
{id:'strom',t:'Stromverbrauch',r:()=>{const p=SENS&&SENS.power;if(!p)return card('Stromverbrauch','','',empty('Lade …'));const mx=Math.max(...p.hours,0.01);
return card('Stromverbrauch','','',`<div class="grid"><div><span class="mut">Jetzt</span><b class="big">${nums(p.now)} W</b></div><div><span class="mut">Heute</span><b class="big">${nums(p.today.toFixed(1))} kWh</b></div></div><div class="bars" aria-label="Verbrauch pro Stunde">${p.hours.map((v,i)=>`<i style="height:${Math.max(2,v/mx*100)}%" title="${i} Uhr: ${nums(v)} kWh"${i===new Date().getHours()?' class="now"':''}></i>`).join('')}</div><div class="row mut" style="justify-content:space-between;font-size:12px"><span>0 Uhr</span><span>12</span><span>23</span></div>`)}},
{id:'luft',t:'Luftqualität',r:()=>{const a=SENS&&SENS.air;if(!a)return card('Luftqualität','','',empty('Lade …'));
return card('Luftqualität','','',a.map(x=>{const c=co2c(x.co2);return`<div class="it"><div class="grow"><b>${esc(x.room)}</b><div class="mut">${nums(x.temp.toFixed(1))} °C · ${x.hum} % Feuchte</div></div><span class="mut">${x.co2} ppm</span><span class="badge ${c[1]}">${c[0]}</span></div>`}).join(''))}},
{id:'giessen',t:'Heute gießen',r:()=>{const pl=S.plants.filter(p=>left(p)<=0);return card('Heute gießen','pflanzen','Pflanzen',pl.length?pl.map(p=>`<div class="it"><div class="grow">${esc(p.name)} <span class="mut">· ${esc(p.room)}</span></div><span class="badge d">${left(p)<0?'überfällig':'heute'}</span></div>`).join(''):empty('Alle Pflanzen sind versorgt'))}},
{id:'wartung',t:'Wartung',r:()=>{const mt=S.maint.filter(m=>left(m)<=0).sort((a,b)=>left(a)-left(b));return card('Wartung','wartung','Alle',mt.length?mt.map(m=>`<div class="it"><div class="grow">${esc(m.title)}</div><span class="badge d">${lbl(left(m)).replace('seit ','')}</span></div>`).join(''):empty('Nichts fällig'))}},
{id:'schalter',t:'Schnellschalter',r:()=>card('Schnellschalter','steuerung','Steuerung',['l1','l2','d1'].map(id=>{const d=dev(id);if(!d)return'';const on=d.type==='lock'?d.locked:d.on;return`<div class="it"><span class="grow">${esc(d.name)} <span class="mut">· ${esc(d.room)}</span></span><span class="mut">${d.type==='lock'?(on?'zu':'offen'):(on?'an':'aus')}</span>${sw(on,'dev',id,d.name)}</div>`}).join(''))}
];
const LAYOUT='forestHome.layout';
const layout=()=>{let l;try{l=JSON.parse(localStorage.getItem(LAYOUT))}catch(e){}l=l&&Array.isArray(l.order)?l:{order:[],hidden:[]};
const ids=WIDGETS.map(w=>w.id);l.order=l.order.filter(i=>ids.includes(i));ids.forEach((i,k)=>{if(!l.order.includes(i))l.order.splice(Math.min(k,l.order.length),0,i)});l.hidden=l.hidden||[];return l};
const setLayout=l=>{try{localStorage.setItem(LAYOUT,JSON.stringify(l))}catch(e){}};
const dashSheet=()=>{const l=layout();openSheet('Übersicht anpassen',`<p class="mut">Gilt nur für dieses Gerät – so kann z. B. das Home-Assistant-Tablet anders aussehen als dein Handy.</p>`+l.order.map((id,i)=>{const w=WIDGETS.find(x=>x.id===id);return`<div class="it"><span class="grow"><b>${w.t}</b></span><button class="ib" data-a="wmove" data-id="${id}" data-v="-1" aria-label="${w.t} nach oben"${i?'':' disabled'}>${ic('up')}</button><button class="ib" data-a="wmove" data-id="${id}" data-v="1" aria-label="${w.t} nach unten"${i<l.order.length-1?'':' disabled'}><span style="display:inline-flex;transform:rotate(180deg)">${ic('up')}</span></button>${sw(!l.hidden.includes(id),'wtog',id,w.t+' anzeigen')}</div>`}).join(''),1)};
let SENS=null,SCN=[];
const loadSens=()=>Promise.resolve().then(()=>homeApi.sensors&&homeApi.sensors()).then(r=>{if(r){SENS=r;if(cur==='uebersicht'&&$('#sh').hidden)render()}}).catch(()=>{});
/* ---- Putzplan: Zuständigkeit & Statistik ---- */
const mName=id=>((S.members||[]).find(m=>m.id===id)||{}).name||'';
const asLbl=t=>{const n=mName(t.as);if(!n)return'<span class="mut">Alle</span>';const mine=me()&&t.as===me().id;return`<span class="who${mine?' me':''}">${mine?'Du bist dran':esc(n)+' ist dran'}</span>${t.rot?' <span class="mut">· im Wechsel</span>':''}`};
const taskStats=()=>{const H=S.history||[],w=wk(today()),m=today().slice(0,7),L=S.members||[];if(!L.length)return'';
const cnt=f=>L.map(x=>({n:x.name,c:H.filter(h=>(h.byId?h.byId===x.id:h.by===x.name)&&f(h)).length}));
const wkc=cnt(h=>wk(h.date)===w),moc=cnt(h=>h.date.slice(0,7)===m),mx=Math.max(1,...wkc.map(x=>x.c));
return`<section class="card"><div class="hd"><h3>Diese Woche erledigt</h3></div>${wkc.map((x,i)=>`<div class="srow"><b>${esc(x.n)}</b><div class="sbar"><i style="width:${x.c/mx*100}%"></i></div><span class="snum">${x.c}</span></div>`).join('')}<div class="mut" style="margin-top:8px">Im Monat: ${moc.map(x=>esc(x.n)+' '+x.c).join(' · ')}</div></section>`};
/* ---- Haptik ---- */
const hap=k=>{try{window.haptic&&haptic(k)}catch(e){}};
const HK={tas:'select',tick:'medium',task:'medium',dev:'medium',vote:'medium',temp:'select',theme:'select',list:'select',wtog:'select',wmove:'select',istat:'select',
scene:'success',mset:'success',rtoday:'success',eshop:'success',rshop:'success',pref:'select',rreg:'select',rate:'success',auto:'medium',apres:'select',atog:'select',afull:'success',a3:'medium',apk:'success',arer:'select',askp:'light',prefi:'select',prefadd:'success',step:'select',etab:'select',rfor:'select',rfil:'select',ewk:'select',mtog:'select',maway:'select',back:'light',rdel:'warn',water:'success',donem:'success',iam:'success',delitem:'warn',delt:'warn',delev:'warn',delidea:'warn',dellist:'warn',delm:'warn',delp:'warn',clear:'warn',undo:'medium'};
const TABS=['uebersicht','essen','steuerung'],MORE=['einkauf','termine','aufgaben','pflanzen','wartung','wuensche'];
const QUICK=[['item','Einkauf','cart'],['event','Termin','cal'],['task','Aufgabe','list'],['plant','Pflanze','leaf'],['maint','Wartung','wr'],['idea','Wunsch','idea'],['recipe','Rezept','meal']];
const IST={neu:'Neu',geplant:'Geplant',fertig:'Fertig'},NAME='forestHome.name',VOTED='forestHome.voted';
/* ---- Personen & Rollen ---- */
const ROLES={user:'Mitglied'};   /* weitere Rollen hier ergaenzen, z. B. admin, gast */
const ME='forestHome.me';
const me=()=>{let id;try{id=localStorage.getItem(ME)}catch(e){}return(S.members||[]).find(m=>m.id===id)||null};
const who=()=>(me()||{}).name||'';
const von=(n,pre='von ')=>n?`<div class="mut by">${pre}${esc(n)}</div>`:'';
const pickWho=()=>openSheet('Wer bist du?',`<p class="mut">Damit alle sehen, wer was gemacht hat. Wird nur auf diesem Gerät gemerkt.</p>${(S.members||[]).map(m=>`<button class="ml" data-a="iam" data-id="${m.id}">${ic('user')}${esc(m.name)}<span class="mut" style="margin-left:auto">${ROLES[m.role]||m.role}</span></button>`).join('')}<div class="day">Jemand anderes</div><form data-form="member">${F.member.f.map(field).join('')}<button class="btn p w" type="submit">Hinzufügen</button></form>`,1);
const voted=()=>{try{return JSON.parse(localStorage.getItem(VOTED))||[]}catch(e){return[]}};
const fmtD=d=>d?new Date(d+'T12:00').toLocaleDateString('de-DE',{day:'numeric',month:'short'}):'';
/* ---- Formulare ---- */
const F={
item:{t:'Artikel hinzufügen',f:[['text','Artikel','text','',1],['qty','Menge (optional)','text','']],ok:d=>S.items.push({id:uid(),list:S.cur,text:d.text.trim(),qty:d.qty.trim(),done:false,by:who()})},
list:{t:'Neue Liste',f:[['name','Name','text','',1]],ok:d=>{const l={id:uid(),name:d.name.trim()};S.lists.push(l);S.cur=l.id}},
event:{t:'Termin hinzufügen',f:[['title','Titel','text','',1],['date','Datum','date',today(),1],['time','Uhrzeit (optional)','time',''],['rep','Wiederholen','select','',0,[['','nie'],['w','wöchentlich'],['2w','alle 2 Wochen'],['m','monatlich'],['y','jährlich']]],['note','Notiz (optional)','text','']],ok:d=>S.events.push({id:uid(),title:d.title.trim(),date:d.date,time:d.time,rep:d.rep||'',note:d.note.trim(),by:who()})},
maint:{t:'Wartung hinzufügen',f:[['title','Bezeichnung','text','',1],['days','Intervall in Tagen','number','90',1,'min="1" max="3650" inputmode="numeric"'],['last','Zuletzt erledigt','date',today(),1]],ok:d=>S.maint.push({id:uid(),title:d.title.trim(),days:Math.max(1,+d.days||1),last:d.last})},
plant:{t:'Pflanze hinzufügen',f:[['name','Name','text','',1],['room','Raum','text','',1],['days','Gießen alle (Tage)','number','7',1,'min="1" max="365" inputmode="numeric"'],['last','Zuletzt gegossen','date',today(),1]],ok:d=>S.plants.push({id:uid(),name:d.name.trim(),room:d.room.trim(),days:Math.max(1,+d.days||1),last:d.last})},
idea:{t:'Funktion wünschen',f:[['title','Was soll die App können?','text','',1],['note','Details (optional)','textarea',''],['by','Dein Name','text',()=>{try{return who()||localStorage.getItem(NAME)||''}catch(e){return''}}]],ok:d=>{try{localStorage.setItem(NAME,d.by.trim())}catch(e){}(S.ideas=S.ideas||[]).push({id:uid(),title:d.title.trim(),note:(d.note||'').trim(),by:d.by.trim(),status:'neu',votes:0,created:today()})}},
task:{t:'Aufgabe hinzufügen',f:[['title','Aufgabe','text','',1],['freq','Wiederholung','select','w',0,[['d','täglich'],['w','wöchentlich'],['o','einmalig']]],['as','Zuständig','select','rot',0,()=>[['rot','Im Wechsel'],['all','Alle']].concat((S.members||[]).map(m=>[m.id,m.name]))]],ok:d=>S.tasks.push({id:uid(),title:d.title.trim(),freq:d.freq,done:'',by:who(),rot:d.as==='rot',as:d.as==='rot'?((me()||S.members[0]||{}).id||''):d.as==='all'?'':d.as})},
recipe:{t:'Rezept hinzufügen',f:[['name','Name','text','',1],['emoji','Symbol (Emoji)','text','🍽'],['meat','Fleisch / Fisch','select','',0,[['','keins (vegetarisch)'],['huhn','Hähnchen'],['speck','Speck'],['rind','Rind'],['schwein','Schwein'],['lamm','Lamm'],['fisch','Fisch'],['meer','Meeresfrüchte']]],['mins','Zeit in Minuten','number','30',1,'min="1" max="600" inputmode="numeric"'],['health','Wie gesund?','select','65',0,[['90','sehr gesund'],['75','gesund'],['60','ausgewogen'],['40','Gönn-Essen']]],['region','Region','select','ch',0,REG],['season','Saison','select','',0,[['','ganzjährig'],['fr','Frühling'],['so','Sommer'],['he','Herbst'],['wi','Winter']]],['extra','Weitere Merkmale','select','',0,[['','—'],['scharf','scharf'],['laktose','mit Milchprodukten'],['gluten','mit Gluten']]],['ing','Zutaten (eine pro Zeile, z. B. 200 g Reis)','textarea',''],['steps','Zubereitung (ein Schritt pro Zeile, optional)','textarea','']],ok:d=>{const tags=[d.meat||'veggie'].concat(d.extra?[d.extra]:[]);(S.recipes=S.recipes||[]).push({id:uid(),name:d.name.trim(),emoji:(d.emoji||'🍽').trim().slice(0,4),tags,mins:Math.max(1,+d.mins||30),region:d.region||'int',season:d.season?[d.season]:[],health:+d.health||65,ing:d.ing.split('\n').map(x=>x.trim()).filter(Boolean),steps:(d.steps||'').split('\n').map(x=>x.trim()).filter(Boolean),by:who()})}},
lren:{t:'Liste umbenennen',f:[['name','Name','text','',1]],ok:d=>{const l=S.lists.find(x=>x.id===S.cur);if(l)l.name=d.name.trim()}},
member:{t:'Person hinzufügen',f:[['name','Name','text','',1]],ok:d=>{const m={id:uid(),name:d.name.trim(),role:'user'};(S.members=S.members||[]).push(m);try{localStorage.setItem(ME,m.id)}catch(e){}}}};
const field=f=>{const v=typeof f[3]==='function'?f[3]():f[3];return f[2]==='textarea'?`<label class="fld">${f[1]}<textarea name="${f[0]}" rows="4" maxlength="600">${esc(v)}</textarea></label>`:`<label class="fld">${f[1]}${f[2]==='select'?`<select name="${f[0]}">${(typeof f[5]==='function'?f[5]():f[5]).map(o=>`<option value="${o[0]}"${o[0]===f[3]?' selected':''}>${o[1]}</option>`).join('')}</select>`:`<input name="${f[0]}" type="${f[2]}" value="${esc(v)}"${f[4]?' required':''} ${f[5]||''} autocomplete="off" maxlength="80">`}</label>`};
const openSheet=(title,html,nf)=>{$('#st').textContent=title;$('#sb').innerHTML=html;$('#sh').hidden=false;const i=!nf&&$('#sb input,#sb select,#sb a');if(i)setTimeout(()=>i.focus(),50)};
const close=()=>{$('#sh').hidden=true;$('#sb').innerHTML=''};
const form=k=>openSheet(F[k].t,`<form data-form="${k}">${F[k].f.map(field).join('')}<button class="btn p w" type="submit">Hinzufügen</button></form>`);
const toast=(m,undo)=>{$('#tw').innerHTML=`<div class="toast" role="status"><span>${esc(m)}</span>${undo?'<button data-a="undo">Rückgängig</button>':''}</div>`;toast.u=undo;clearTimeout(toast.t);toast.t=setTimeout(()=>{$('#tw').innerHTML=''},5000)};
/* ---- Rendering ---- */
let cur='uebersicht',last='';
const route=()=>{const h=location.hash.slice(1);return modules.some(m=>m.id===h)?h:'uebersicht'};
const render=()=>{
const m=modules.find(x=>x.id===cur);
const home=cur==='uebersicht',h=new Date().getHours();$('#ht').textContent=home?(h<11?'Guten Morgen':h<18?'Hallo':'Guten Abend')+(who()?', '+who():''):m.title;$('#hs').textContent=home?new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}):'Forest Wohnung';document.title=m.title+' – Forest Wohnung';
const bk=$('#hbk');bk.hidden=TABS.includes(cur);bk.innerHTML=ic('back');const hg=$('#hg');hg.hidden=!home;hg.innerHTML=ic('gear');
const a=$('#ha');a.hidden=!m.add;a.innerHTML=ic('plus');
$('#app').innerHTML=m.render()+`<p class="foot">${window.HomeSync&&HomeSync.configured()?'Gemeinsame Daten – synchronisiert':'Beispieldaten – alles wird lokal auf diesem Gerät gespeichert'} · Version ${esc(window.APP_VERSION||'?')}</p>`;
$('#nav').innerHTML=TABS.map(id=>{const x=modules.find(y=>y.id===id);return`<a href="#${id}"${cur===id||(id==='uebersicht'&&MORE.includes(cur))?' aria-current="page"':''}>${ic(x.icon)}${x.title}</a>`}).join('');
if(last!==cur){scrollTo(0,0);last=cur}};
const go=()=>{const prev=cur;cur=route();render();if(prev!==cur)window.scrollTo(0,0)};
/* ---- Gemeinsam nutzen ---- */
const shareHtml=()=>{const H=window.HomeSync;if(!H||!H.configured())return`<div class="day">Gemeinsam nutzen</div><p class="mut">Noch nicht eingerichtet – Daten bleiben auf diesem Gerät.</p>`;
return`<div class="day">Gemeinsam nutzen</div><p class="mut">Status: <span id="syncst">${esc(H.status())}</span>. Wer den Einladungslink öffnet, sieht dieselben Listen, Termine und Aufgaben.</p><button class="btn p w" data-a="invite">Einladungslink teilen</button>${syncInfo()}`};
const syncInfo=()=>{const i=HomeSync.info?HomeSync.info():null;if(!i)return'';return`<p class="mut" style="margin-top:10px">Haushalt <b>…${esc(i.code)}</b> · ${i.live?'live verbunden':'nicht live'}${i.last>=0?' · letztes Signal vor '+i.last+' s':''}${i.pending?' · '+i.pending+' Änderung(en) warten':''}<br>Auf beiden Handys muss dieselbe Haushalt-Endung stehen.</p><button class="btn w" data-a="resync">🔄 Jetzt abgleichen</button><button class="btn w" data-a="joinh" style="margin-top:8px">🏠 Anderem Haushalt beitreten</button>`};
const joinSheet=()=>openSheet('Haushalt beitreten',`<p class="mut">Dein aktueller Haushalts-Code:</p><p style="font:700 18px/1.3 ui-monospace,monospace;word-break:break-all;user-select:all">${esc(HomeSync.fullCode())}</p><button class="btn w" data-a="copycode">Code kopieren</button>
<div class="day">Beitreten</div><p class="mut">Code oder Einladungslink der anderen Person einfügen. <b>Achtung:</b> Die Daten auf diesem Handy werden durch die des anderen Haushalts ersetzt. Erinnerungen danach neu einschalten.</p>
<label class="fld">Code oder Link<input id="joinin" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. a1b2c3d4e5f6"></label><button class="btn p w" data-a="joindo">Beitreten</button>`,1);
/* ---- Erinnerungen (Push) ---- */
const pushHtml=()=>{const P=window.HomePush;if(!P)return'';const b=P.blocker(),on=P.enabled();
return`<div class="day">Erinnerungen</div><div class="it"><span class="grow"><b>Push-Erinnerungen</b><div class="mut">Termine, Gießen, Wartung und „Du bist dran“ – auch wenn die App zu ist. Kommt automatisch in deiner Ortszeit, auch auf Reisen</div></span>${b&&!on?'':sw(on,'pushtoggle','push','Push-Erinnerungen')}</div>${b&&!on?`<p class="mut">${esc(b)}</p>`:''}${window.HomeSync&&HomeSync.code()?`<button class="btn w ghost" data-a="pushcode" style="margin-top:6px">Haushalts-Code kopieren (für Einrichtung)</button>`:''}`};
/* ---- Aktionen ---- */
const A={
add(){const m=modules.find(x=>x.id===cur);if(m.add==='quick')openSheet('Hinzufügen',QUICK.map(q=>`<button class="ml" data-a="qa" data-id="${q[0]}">${ic(q[2])}${q[1]}</button>`).join(''));else if(m.add)form(m.add)},
qa(el){form(el.dataset.id)},close,undo(){toast.u&&toast.u();$('#tw').innerHTML=''},
back(){location.hash='#uebersicht'},
more(){openSheet('Einstellungen',`<div class="day" style="margin-top:0">Personen</div><p class="mut">Du bist <b>${esc(who()||'noch niemand')}</b>. Im Haushalt: ${(S.members||[]).map(m=>esc(m.name)+' ('+(ROLES[m.role]||m.role)+')').join(', ')}</p><button class="btn w" data-a="whoami">Person wechseln</button>${shareHtml()}${pushHtml()}<div class="day">Darstellung</div><div class="row">${[['auto','Auto'],['light','Hell'],['dark','Dunkel']].map(t=>`<button class="chip grow" aria-pressed="${S.theme===t[0]}" data-a="theme" data-id="${t[0]}">${t[1]}</button>`).join('')}</div><div class="it" style="margin-top:10px"><span class="grow"><b>Haptisches Feedback</b><div class="mut">Vibration beim Tippen</div></span>${sw(!window.haptic||haptic.enabled(),'haptoggle','hap','Haptisches Feedback')}</div><p class="mut" style="text-align:center;margin-top:18px">Forest Wohnung · Version ${esc(window.APP_VERSION||'?')} (${esc(window.APP_BUILD||'')})</p>`)},
theme(el){S.theme=el.dataset.id;theme();save();A.more()},
invite(){const l=HomeSync.inviteLink();const ok=()=>toast('Einladungslink kopiert');
if(navigator.share)navigator.share({title:'Forest Wohnung',text:'Unsere Wohnungs-App',url:l}).catch(()=>{});
else if(navigator.clipboard)navigator.clipboard.writeText(l).then(ok,()=>prompt('Link kopieren:',l));else prompt('Link kopieren:',l)},
list(el){S.cur=el.dataset.id;save();render()},addlist(){form('list')},
renlist(){const l=S.lists.find(x=>x.id===S.cur);if(!l)return;openSheet('Liste umbenennen',`<form data-form="lren"><label class="fld">Name<input name="name" type="text" maxlength="40" value="${esc(l.name)}" required></label><button class="btn p w" type="submit">Speichern</button></form>`)},
dellist(){const l=S.lists.find(x=>x.id===S.cur);del(()=>{S.items=S.items.filter(i=>i.list!==l.id);S.lists=S.lists.filter(x=>x.id!==l.id);if(!S.lists.length)S.lists.push({id:uid(),name:'Allgemein'});S.cur=S.lists[0].id},'Liste „'+l.name+'“ gelöscht')},
tick(el){const i=S.items.find(x=>x.id===el.dataset.id);i.done=!i.done;i.doneBy=i.done?who():'';save();render()},
delitem(el){del(()=>S.items=S.items.filter(i=>i.id!==el.dataset.id))},
clear(){del(()=>S.items=S.items.filter(i=>i.list!==S.cur||!i.done),'Erledigte gelöscht')},
delev(el){del(()=>S.events=S.events.filter(i=>i.id!==el.dataset.id))},
delm(el){del(()=>S.maint=S.maint.filter(i=>i.id!==el.dataset.id))},
delp(el){del(()=>S.plants=S.plants.filter(i=>i.id!==el.dataset.id))},
vote(el){const w=S.ideas.find(x=>x.id===el.dataset.id);if(!w)return;let v=voted();if(v.includes(w.id)){v=v.filter(x=>x!==w.id);w.votes=Math.max(0,(w.votes||0)-1)}else{v.push(w.id);w.votes=(w.votes||0)+1}try{localStorage.setItem(VOTED,JSON.stringify(v))}catch(e){}save();render()},
istat(el){const w=S.ideas.find(x=>x.id===el.dataset.id);const o=['neu','geplant','fertig'];w.status=o[(o.indexOf(w.status||'neu')+1)%3];save();render()},
delidea(el){del(()=>S.ideas=S.ideas.filter(i=>i.id!==el.dataset.id))},
ideacopy(){const t='Wünsche für die Wohnungs-App:\n'+S.ideas.filter(w=>w.status!=='fertig').sort((a,b)=>(b.votes||0)-(a.votes||0)).map(w=>`- ${w.title}${w.note?' ('+w.note.replace(/\s+/g,' ')+')':''} [${w.votes||0} Stimmen${w.by?', von '+w.by:''}]`).join('\n');
const ok=()=>toast('Kopiert – einfach Claude schicken');if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,()=>prompt('Kopieren:',t));else prompt('Kopieren:',t)},
delt(el){del(()=>S.tasks=S.tasks.filter(i=>i.id!==el.dataset.id))},
donem(el){const m=S.maint.find(x=>x.id===el.dataset.id);m.last=today();m.lastBy=who();save();render()},
water(el){const p=S.plants.find(x=>x.id===el.dataset.id);p.last=today();p.lastBy=who();save();render()},
task(el){const t=S.tasks.find(x=>x.id===el.dataset.id),H=S.history=S.history||[];
if(isDone(t)){t.done='';t.doneBy='';if(t.asPrev!==undefined){t.as=t.asPrev;delete t.asPrev}const i=H.findIndex(h=>h.t===t.id&&h.date===today());if(i>=0)H.splice(i,1)}
else{t.done=today();t.doneBy=who();const m=me();H.push({id:uid(),t:t.id,title:t.title,by:who(),byId:m?m.id:'',date:today()});if(H.length>300)H.splice(0,H.length-300);
if(t.rot&&S.members&&S.members.length){t.asPrev=t.as;const L=S.members,i=Math.max(0,L.findIndex(x=>x.id===(m?m.id:t.as)));t.as=L[(i+1)%L.length].id}}
save();render()},
iam(el){try{localStorage.setItem(ME,el.dataset.id)}catch(e){}close();render();window.HomePush&&HomePush.refresh(me());toast('Hallo '+who()+'!')},whoami(){pickWho()},
async pushtoggle(){const P=window.HomePush;try{if(P.enabled()){await P.disable();toast('Erinnerungen aus')}else{await P.enable(me());toast('Erinnerungen an')}}catch(e){toast(e.message||'Fehler')}A.more()},
pushcode(){const c=HomeSync.code();const ok=()=>toast('Code kopiert');if(navigator.clipboard)navigator.clipboard.writeText(c).then(ok,()=>prompt('Code:',c));else prompt('Code:',c)},
tas(el){const t=S.tasks.find(x=>x.id===el.dataset.id),L=S.members||[];
const st=[{rot:true,as:(me()||L[0]||{}).id||''}].concat(L.map(m=>({rot:false,as:m.id})),[{rot:false,as:''}]);
const i=st.findIndex(x=>x.rot===!!t.rot&&(x.rot||x.as===(t.as||'')));const n=st[(i+1)%st.length];t.rot=n.rot;t.as=n.as;save();render()},
dash(){dashSheet()},
haptoggle(){if(window.haptic){haptic.set(!haptic.enabled());if(haptic.enabled())haptic('success')}A.more()},
wtog(el){const l=layout(),id=el.dataset.id;l.hidden=l.hidden.includes(id)?l.hidden.filter(x=>x!==id):l.hidden.concat(id);setLayout(l);dashSheet();render()},
wmove(el){const l=layout(),i=l.order.indexOf(el.dataset.id),j=i+ +el.dataset.v;if(j<0||j>=l.order.length)return;[l.order[i],l.order[j]]=[l.order[j],l.order[i]];setLayout(l);dashSheet();render()},
async scene(el){let r;try{r=await homeApi.scene(el.dataset.id,S.devices)}catch(e){r={ok:false,msg:'Steuerung nicht erreichbar'}}
if(!r||!r.ok){toast((r&&r.msg)||'Szene fehlgeschlagen');return}
(r.patches||[]).forEach(x=>{const d=dev(x.id);if(d)Object.assign(d,x.patch)});S.log.unshift({t:hm(),m:r.msg,by:who()});S.log=S.log.slice(0,12);save();render();toast(r.msg+' aktiviert')},
dev(el){act(el.dataset.id,'toggle');render()},
temp(el){const d=dev(el.dataset.id);act(d.id,'temp',d.target+ +el.dataset.v);render()}};
Object.assign(A,EA);
const theme=()=>{S.theme==='auto'?document.documentElement.removeAttribute('data-theme'):document.documentElement.dataset.theme=S.theme};
document.addEventListener('click',e=>{
if(e.target.closest('#sb a')){close();return}
if(e.target.closest('nav a'))hap('select');
{const g=e.target.closest('section.card[data-go]');if(g&&!e.target.closest('[data-a],a,input,button,select,label')){hap('select');location.hash='#'+g.dataset.go;return}}
const el=e.target.closest('[data-a]');if(el&&A[el.dataset.a]){if(!el.disabled)hap(HK[el.dataset.a]||'light');A[el.dataset.a](el)}});
document.addEventListener('submit',e=>{
e.preventDefault();const f=e.target,k=f.dataset.form;if(!F[k])return;hap('success');
const d=Object.fromEntries(new FormData(f));
if(F[k].f.some(x=>x[4]&&!String(d[x[0]]||'').trim()))return;
F[k].ok(d);save();close();render()});
document.addEventListener('input',e=>{const r=e.target.closest('[data-r]');if(r){const v=r.closest('.it').querySelector('.rv');if(v)v.textContent=r.value}});
document.addEventListener('change',e=>{const r=e.target.closest('[data-r]');if(r){hap('select');act(r.dataset.id,r.dataset.r,r.value);render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sh').hidden)close()});
window.addEventListener('hashchange',go);
theme();go();
if(window.HomePush)HomePush.getMember=()=>me();
Promise.resolve().then(()=>homeApi.scenes&&homeApi.scenes()).then(r=>{SCN=r||[];if(cur==='uebersicht'||cur==='steuerung')render()}).catch(()=>{});
loadSens();setInterval(loadSens,30000);
if(!me())setTimeout(()=>{if(!me()&&$('#sh').hidden)pickWho()},1200);
/* Blatt per Wischen nach unten schliessen */
{const pn=$('.pn');let y0=null,dy=0;
pn.addEventListener('touchstart',e=>{if(pn.scrollTop>0&&!e.target.closest('.grab,h2'))return;y0=e.touches[0].clientY;dy=0;pn.style.transition='none'},{passive:true});
pn.addEventListener('touchmove',e=>{if(y0===null)return;dy=e.touches[0].clientY-y0;if(dy>0){pn.style.transform=`translateY(${dy}px)`;if(e.cancelable)e.preventDefault()}else{y0=null;pn.style.transform=''}},{passive:false});
pn.addEventListener('touchend',()=>{if(y0===null)return;y0=null;pn.style.transition='transform .2s ease-out';
if(dy>90){hap('light');pn.style.transform='translateY(100%)';setTimeout(()=>{close();pn.style.transform='';pn.style.transition=''},200)}else pn.style.transform=''})}
if(window.HomeSync){HomeSync.onSynced(()=>{const c1=migR(),c2=migM();if(c1||c2){save();render()}});HomeSync.start(()=>{if(!S.lists.some(l=>l.id===S.cur)&&S.lists[0])S.cur=S.lists[0].id;store();render()},()=>S);HomeSync.onStatus(()=>{const x=$('#syncst');if(x)x.textContent=HomeSync.status()})}
}
