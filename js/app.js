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
chk:'M4 12l5 5L20 6',drop:'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z',info:'M12 8h.01M11 12h1v5h1M3 12a9 9 0 1018 0 9 9 0 10-18 0'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/* ---- State ---- */
const seed=()=>{const t=today(),a=n=>addD(t,n);return{
cur:'l1',theme:'auto',
lists:[{id:'l1',name:'Supermarkt'},{id:'l2',name:'Drogerie'},{id:'l3',name:'Baumarkt'}],
items:[['l1','Milch','2 l'],['l1','Eier','10'],['l1','Vollkornbrot','1'],['l1','Tomaten','500 g'],['l1','Haferflocken','1',1],['l2','Zahnpasta','1'],['l2','Spülmittel','2'],['l2','Müllbeutel 35 l','1 Rolle'],['l3','Glühbirne E27','2'],['l3','Dübel 6 mm','1 Pkg.']].map(x=>({id:uid(),list:x[0],text:x[1],qty:x[2],done:!!x[3]})),
events:[[0,'17:00','Paket beim Nachbarn abholen',''],[1,'09:30','Handwerker: Wasserhahn Küche','Schlüssel bereitlegen'],[3,'14:15','Zahnarzt','Kontrolle'],[6,'','Geburtstag Oma','Kuchen mitbringen'],[9,'10:00','Zählerablesung Vermieter','']].map(x=>({id:uid(),date:a(x[0]),time:x[1],title:x[2],note:x[3]})),
maint:[['Heizung entlüften',180,-190],['Rauchmelder testen',30,-12],['Filter Dunstabzug reinigen',90,-80],['Entkalken Kaffeemaschine',60,-61],['Siphon Waschbecken reinigen',120,-30]].map(x=>({id:uid(),title:x[0],days:x[1],last:a(x[2])})),
plants:[['Monstera','Wohnzimmer',7,-7],['Ficus','Wohnzimmer',10,-4],['Küchenkräuter','Küche',3,-4],['Bogenhanf','Schlafzimmer',14,-5],['Orchidee','Bad',7,-2]].map(x=>({id:uid(),name:x[0],room:x[1],days:x[2],last:a(x[3])})),
ideas:[],history:[],
members:[{id:'m1',name:'Philipp',role:'user'},{id:'m2',name:'Geraldine',role:'user'}],
tasks:[['Geschirrspüler ausräumen','d',''],['Bett lüften','d',t],['Müll rausbringen','w',''],['Staubsaugen','w',a(-8)],['Bad putzen','w',a(-9)],['Glühbirne im Flur wechseln','o','']].map(x=>({id:uid(),title:x[0],freq:x[1],done:x[2]})),
devices:[{id:'l1',type:'light',room:'Wohnzimmer',name:'Stehlampe',on:true,val:70},{id:'l2',type:'light',room:'Küche',name:'Deckenlicht',on:false,val:100},{id:'l3',type:'light',room:'Schlafzimmer',name:'Nachttischlampe',on:false,val:40},
{id:'h1',type:'heat',room:'Wohnzimmer',name:'Thermostat',cur:20.5,target:21},{id:'h2',type:'heat',room:'Schlafzimmer',name:'Thermostat',cur:18.2,target:18},
{id:'b1',type:'blind',room:'Wohnzimmer',name:'Rollladen',pos:100},{id:'b2',type:'blind',room:'Schlafzimmer',name:'Rollladen',pos:40},
{id:'d1',type:'lock',room:'Flur',name:'Haustür',locked:true}],
log:[{t:'07:12',m:'Haustür: verriegelt'},{t:'06:45',m:'Schlafzimmer Rollladen: 40 %'}]}};
let S;
try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
S=Object.assign(seed(),S&&typeof S==='object'?S:{});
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
const h=new Date().getHours(),g=h<11?'Guten Morgen':h<18?'Guten Tag':'Guten Abend';
return`<div class="hello"><h2>${g}${who()?', '+esc(who()):''}!</h2><div class="mut">${esc(new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</div></div>`+
layout().order.filter(id=>!layout().hidden.includes(id)).map(id=>{const w=WIDGETS.find(x=>x.id===id);return w?w.r():''}).join('')+`<button class="btn w" data-a="dash">${ic('sliders')}Übersicht anpassen</button>`}},
{id:'einkauf',title:'Einkauf',icon:'cart',add:'item',render(){
if(!S.lists.some(l=>l.id===S.cur))S.cur=S.lists[0]?.id;
const its=S.items.filter(i=>i.list===S.cur),op=its.filter(i=>!i.done),dn=its.filter(i=>i.done);
const row=i=>`<div class="it ${i.done?'done':''}">${chk(i.done,'tick',i.id,i.text)}<div class="grow">${esc(i.text)}${i.done?von(i.doneBy,'abgehakt von '):von(i.by)}</div>${i.qty?`<span class="mut">${esc(i.qty)}</span>`:''}${delb('delitem',i.id,i.text)}</div>`;
return`<div class="chips" role="group" aria-label="Listen">${S.lists.map(l=>`<button class="chip" aria-pressed="${l.id===S.cur}" data-a="list" data-id="${l.id}">${esc(l.name)} ${S.items.filter(i=>i.list===l.id&&!i.done).length}</button>`).join('')}<button class="chip" data-a="addlist">+ Liste</button></div>
<section class="card">${its.length?op.map(row).join('')+(dn.length?`<div class="day">Erledigt</div>`+dn.map(row).join(''):''):empty('Diese Liste ist leer')}</section>
<div class="row" style="flex-wrap:wrap">${dn.length?`<button class="btn grow" data-a="clear">Erledigte löschen</button>`:''}${S.lists.length>1?`<button class="btn grow" data-a="dellist">Liste löschen</button>`:''}</div>`}},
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
{id:'steuerung',title:'Steuerung',icon:'rc',render(){
const rooms=[...new Set(S.devices.map(d=>d.room))];
const one=d=>{const n=esc(d.name);
if(d.type==='light')return`<div class="it" style="flex-wrap:wrap"><span class="row grow">${ic('bulb')}<b>${n}</b></span><span class="mut"><span class="rv">${d.on?d.val:0}</span> %</span>${sw(d.on,'dev',d.id,d.name)}<input type="range" min="0" max="100" step="5" value="${d.on?d.val:0}" data-r="dim" data-id="${d.id}" aria-label="${n} Helligkeit" style="flex-basis:100%"></div>`;
if(d.type==='heat')return`<div class="it"><span class="row grow">${ic('therm')}<span><b>${n}</b><div class="mut">Aktuell ${nums(d.cur)} °C</div></span></span><span class="step"><button class="ib" data-a="temp" data-id="${d.id}" data-v="-0.5" aria-label="Kälter">${ic('minus')}</button><b>${nums(d.target.toFixed(1))}°</b><button class="ib" data-a="temp" data-id="${d.id}" data-v="0.5" aria-label="Wärmer">${ic('plus')}</button></span></div>`;
if(d.type==='blind')return`<div class="it" style="flex-wrap:wrap"><span class="row grow">${ic('blind')}<b>${n}</b></span><span class="mut"><span class="rv">${d.pos}</span> % offen</span><input type="range" min="0" max="100" step="5" value="${d.pos}" data-r="pos" data-id="${d.id}" aria-label="${n} Position" style="flex-basis:100%"></div>`;
return`<div class="it"><span class="row grow">${ic('lock')}<span><b>${n}</b><div class="mut">${d.locked?'Verriegelt':'Entriegelt'}</div></span></span><button class="btn ${d.locked?'':'a'}" data-a="dev" data-id="${d.id}">${d.locked?'Entriegeln':'Verriegeln'}</button></div>`};
return(((window.HOME_CONFIG||{}).mode||'mock')==='mock'?`<div class="ban">${ic('info')}<span>Demo – noch nicht mit der echten Steuerung verbunden</span></div>`:'')+rooms.map(r=>`<div class="day">${esc(r)}</div><section class="card">${S.devices.filter(d=>d.room===r).map(one).join('')}</section>`).join('')+`<div class="day">Aktivität</div><section class="card"><ul class="log">${S.log.map(l=>`<li><time>${esc(l.t)}</time><span>${esc(l.m)}${l.by?` <em class="mut">· ${esc(l.by)}</em>`:''}</span></li>`).join('')||'<li>Noch nichts</li>'}</ul></section>`}}];
/* ---- Übersicht-Kacheln (ein-/ausblendbar, pro Gerät) ---- */
const card=(t,link,lt,html)=>`<section class="card"><div class="hd"><h3>${t}</h3>${link?`<a href="#${link}">${lt}</a>`:''}</div>${html}</section>`;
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
scene:'success',water:'success',donem:'success',iam:'success',delitem:'warn',delt:'warn',delev:'warn',delidea:'warn',dellist:'warn',delm:'warn',delp:'warn',clear:'warn',undo:'medium'};
const TABS=['uebersicht','einkauf','termine','steuerung'],MORE=['wartung','pflanzen','aufgaben','wuensche'];
const QUICK=[['item','Einkauf','cart'],['event','Termin','cal'],['task','Aufgabe','list'],['plant','Pflanze','leaf'],['maint','Wartung','wr'],['idea','Wunsch','idea']];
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
$('#ht').textContent=m.title;document.title=m.title+' – Forest Wohnung';
const a=$('#ha');a.hidden=!m.add;a.innerHTML=ic('plus');
$('#app').innerHTML=m.render()+`<p class="foot">${window.HomeSync&&HomeSync.configured()?'Gemeinsame Daten – synchronisiert':'Beispieldaten – alles wird lokal auf diesem Gerät gespeichert'} · Version ${esc(window.APP_VERSION||'?')}</p>`;
$('#nav').innerHTML=TABS.map(id=>{const x=modules.find(y=>y.id===id);return`<a href="#${id}"${cur===id?' aria-current="page"':''}>${ic(x.icon)}${x.title}</a>`}).join('')+`<button data-a="more"${MORE.includes(cur)?' aria-current="page"':''}>${ic('more')}Mehr</button>`;
if(last!==cur){scrollTo(0,0);last=cur}};
const go=()=>{const prev=cur;cur=route();render();if(prev!==cur)window.scrollTo(0,0)};
/* ---- Gemeinsam nutzen ---- */
const shareHtml=()=>{const H=window.HomeSync;if(!H||!H.configured())return`<div class="day">Gemeinsam nutzen</div><p class="mut">Noch nicht eingerichtet – Daten bleiben auf diesem Gerät.</p>`;
return`<div class="day">Gemeinsam nutzen</div><p class="mut">Status: <span id="syncst">${esc(H.status())}</span>. Wer den Einladungslink öffnet, sieht dieselben Listen, Termine und Aufgaben.</p><button class="btn p w" data-a="invite">Einladungslink teilen</button>`};
/* ---- Erinnerungen (Push) ---- */
const pushHtml=()=>{const P=window.HomePush;if(!P)return'';const b=P.blocker(),on=P.enabled();
return`<div class="day">Erinnerungen</div><div class="it"><span class="grow"><b>Push-Erinnerungen</b><div class="mut">Termine, Gießen, Wartung und „Du bist dran“ – auch wenn die App zu ist</div></span>${b&&!on?'':sw(on,'pushtoggle','push','Push-Erinnerungen')}</div>${b&&!on?`<p class="mut">${esc(b)}</p>`:''}${window.HomeSync&&HomeSync.code()?`<button class="btn w ghost" data-a="pushcode" style="margin-top:6px">Haushalts-Code kopieren (für Einrichtung)</button>`:''}`};
/* ---- Aktionen ---- */
const A={
add(){const m=modules.find(x=>x.id===cur);if(m.add==='quick')openSheet('Hinzufügen',QUICK.map(q=>`<button class="ml" data-a="qa" data-id="${q[0]}">${ic(q[2])}${q[1]}</button>`).join(''));else if(m.add)form(m.add)},
qa(el){form(el.dataset.id)},close,undo(){toast.u&&toast.u();$('#tw').innerHTML=''},
more(){openSheet('Mehr',MORE.map(id=>{const x=modules.find(y=>y.id===id);return`<a class="ml" href="#${id}">${ic(x.icon)}${x.title}</a>`}).join('')+`<div class="day">Personen</div><p class="mut">Du bist <b>${esc(who()||'noch niemand')}</b>. Im Haushalt: ${(S.members||[]).map(m=>esc(m.name)+' ('+(ROLES[m.role]||m.role)+')').join(', ')}</p><button class="btn w" data-a="whoami">Person wechseln</button>${shareHtml()}${pushHtml()}<div class="day">Darstellung</div><div class="row">${[['auto','Auto'],['light','Hell'],['dark','Dunkel']].map(t=>`<button class="chip grow" aria-pressed="${S.theme===t[0]}" data-a="theme" data-id="${t[0]}">${t[1]}</button>`).join('')}</div><div class="it" style="margin-top:10px"><span class="grow"><b>Haptisches Feedback</b><div class="mut">Vibration beim Tippen</div></span>${sw(!window.haptic||haptic.enabled(),'haptoggle','hap','Haptisches Feedback')}</div><p class="mut" style="text-align:center;margin-top:18px">Forest Wohnung · Version ${esc(window.APP_VERSION||'?')} (${esc(window.APP_BUILD||'')})</p>`)},
theme(el){S.theme=el.dataset.id;theme();save();A.more()},
invite(){const l=HomeSync.inviteLink();const ok=()=>toast('Einladungslink kopiert');
if(navigator.share)navigator.share({title:'Forest Wohnung',text:'Unsere Wohnungs-App',url:l}).catch(()=>{});
else if(navigator.clipboard)navigator.clipboard.writeText(l).then(ok,()=>prompt('Link kopieren:',l));else prompt('Link kopieren:',l)},
list(el){S.cur=el.dataset.id;save();render()},addlist(){form('list')},
dellist(){const l=S.lists.find(x=>x.id===S.cur);del(()=>{S.items=S.items.filter(i=>i.list!==l.id);S.lists=S.lists.filter(x=>x.id!==l.id);S.cur=S.lists[0].id},'Liste „'+l.name+'“ gelöscht')},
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
const theme=()=>{S.theme==='auto'?document.documentElement.removeAttribute('data-theme'):document.documentElement.dataset.theme=S.theme};
document.addEventListener('click',e=>{
if(e.target.closest('#sb a')){close();return}
if(e.target.closest('nav a'))hap('select');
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
Promise.resolve().then(()=>homeApi.scenes&&homeApi.scenes()).then(r=>{SCN=r||[];if(cur==='uebersicht')render()}).catch(()=>{});
loadSens();setInterval(loadSens,30000);
if(!me())setTimeout(()=>{if(!me()&&$('#sh').hidden)pickWho()},1200);
/* Blatt per Wischen nach unten schliessen */
{const pn=$('.pn');let y0=null,dy=0;
pn.addEventListener('touchstart',e=>{if(pn.scrollTop>0&&!e.target.closest('.grab,h2'))return;y0=e.touches[0].clientY;dy=0;pn.style.transition='none'},{passive:true});
pn.addEventListener('touchmove',e=>{if(y0===null)return;dy=e.touches[0].clientY-y0;if(dy>0){pn.style.transform=`translateY(${dy}px)`;if(e.cancelable)e.preventDefault()}else{y0=null;pn.style.transform=''}},{passive:false});
pn.addEventListener('touchend',()=>{if(y0===null)return;y0=null;pn.style.transition='transform .2s ease-out';
if(dy>90){hap('light');pn.style.transform='translateY(100%)';setTimeout(()=>{close();pn.style.transform='';pn.style.transition=''},200)}else pn.style.transform=''})}
if(window.HomeSync){HomeSync.start(()=>{if(!S.lists.some(l=>l.id===S.cur)&&S.lists[0])S.cur=S.lists[0].id;store();render()},()=>S);HomeSync.onStatus(()=>{const x=$('#syncst');if(x)x.textContent=HomeSync.status()})}
}
