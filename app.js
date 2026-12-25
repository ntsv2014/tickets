'use strict';
{
const LS='tickets.cfg', THEME='tickets.theme', INDEX='index.enc', $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const ico=(d,n=24,w=1.8)=>`<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={
  event:'<path d="M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a1.5 1.5 0 0 0 0 3V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a1.5 1.5 0 0 0 0-3z"/><path d="M14.5 7v2M14.5 11v2M14.5 15v2"/>',
  flug:'<path d="M12 3c-.9 0-1.5 1-1.5 2.3V9L3 13.5v2l7.500-2.300v4L8 19v1.500l4-1 4 1V19l-2.500-1.800v-4L21 15.500v-2L13.500 9V5.300C13.500 4 12.900 3 12 3z"/>',
  bahn:'<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 20.500l1.500-3.500M15 20.500 13.500 17M9.500 14h.01M14.500 14h.01"/>',
  gutschein:'<rect x="3.500" y="9" width="17" height="4" rx="1"/><path d="M5 13v7h14v-7M12 9v11M12 9S10.800 4 8.300 4.500 8.500 9 12 9zM12 9s1.200-5 3.700-4.500S15.500 9 12 9z"/>',
  sonst:'<rect x="4" y="4" width="16" height="16" rx="2.500"/><path d="M8 9h8M8 13h8M8 17h4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', zurueck:'<path d="M15 5l-7 7 7 7"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  neu:'<path d="M20 12a8 8 0 1 1-2.340-5.660"/><path d="M20 4v5h-5"/>', stift:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>', datei:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  kamera:'<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>', teilen:'<path d="M12 15V4M8 7.500 12 4l4 3.500M5 12v8h14v-8"/>', weg:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>'};
const ART={event:'Event',flug:'Flug',bahn:'Bahn',gutschein:'Gutschein',sonst:'Sonstiges'};
const FILTER=[['alle','Alle'],['tickets','Tickets'],['gutschein','Gutscheine']];

/* ---------- Speicher auf dem Gerät: nur Verschlüsseltes und der nicht auslesbare Schlüssel ---------- */
let dbp=null;
const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('tickets',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=(mode,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=f(t.objectStore('kv'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)}));
const get=k=>kv('readonly',s=>s.get(k)), put=(k,v)=>kv('readwrite',s=>s.put(v,k)), del=k=>kv('readwrite',s=>s.delete(k));

const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
let cfg=read(LS);
// Alle Apps unter ntsv2014.github.io teilen sich den Speicher: Schlüssel der Einkaufsliste übernehmen
const shopKey=()=>read('einkauf.cfg')?.token||'';
if(!cfg&&shopKey()){cfg={owner:'ntsv2014',repo:'tickets-daten',token:shopKey()};localStorage.setItem(LS,JSON.stringify(cfg))}
let key=null, tresor=null, items=[], up=[], weg=[], filter='alle', entwurf=null, geteilt=[], fehler='', laeuft=false, nochmal=false, phase='start', gezeigt='';

/* App-Farbe über den Farbkreis (wie in School Desk): „hs:<Farbton>,<Kräftigkeit 0–100>“, leer = Violett.
   Die Farben der Ticketarten bleiben, damit man sie weiter unterscheidet. */
const FARBE='tickets.farbe', hs=()=>(/^hs:(\d{1,3}),(\d{1,3})$/.exec(localStorage.getItem(FARBE)||'')||[]).slice(1).map(Number);
function rgb(h,s,l){s/=100;l/=100;const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0),f(8),f(4)]}
const hell=c=>c.map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
function faerbe(){
  let el=$('#farbe'); if(!el){el=document.createElement('style');el.id='farbe';document.head.append(el)}
  const [h,k]=hs(); if(h==null){el.textContent='';return}
  const c=(s,l)=>`hsl(${h} ${Math.round(s*k/100)}% ${l}%)`;
  // weiße Schrift bleibt lesbar: Gelb und Grün werden dafür dunkler
  let a=34; while(1.05/(hell(rgb(h,75*k/100,a))+.05)<5) a--;
  const v=o=>Object.entries(o).map(([n,w])=>`--${n}:${w}`).join(';'), hd=Math.min(a,24),
    H=v({bg:c(30,96),line:c(22,89),soft:c(35,92),mute:c(9,39),hdr:c(70,hd),tab:c(70,hd),acc:c(75,a)}),
    D=v({bg:c(20,8),card:c(16,13),line:c(16,22),soft:c(18,18),mute:c(14,66),hdr:c(60,14),tab:c(70,hd),acc:c(70,78),on:c(60,12)});
  el.textContent=`:root{${H}}@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${D}}}:root[data-theme=dark]{${D}}`;
}
const thema=t=>{faerbe();if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--hdr').trim()||'#3d2352'};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>thema(localStorage.getItem(THEME)||'auto'));
thema(localStorage.getItem(THEME)||'auto');

/* ---------- GitHub ---------- */
class ApiFehler extends Error{constructor(s,m){super(m);this.status=s}}
async function gh(pfad,o={}){
  let r; try{r=await fetch('https://api.github.com/repos/'+cfg.owner+'/'+cfg.repo+pfad,{cache:'no-store',...o,headers:{Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json',...o.headers}})}
  catch{throw new ApiFehler(0,'Keine Verbindung')}
  if(!r.ok) throw new ApiFehler(r.status,r.status===401?'GitHub lehnt den Schlüssel ab. Er ist ungültig oder abgelaufen.':r.status===403||r.status===404?`Der Schlüssel darf „${cfg.repo}“ nicht lesen oder schreiben. Bei GitHub im Token das Repository ergänzen (Contents: Read and write).`:'GitHub antwortet mit '+r.status);
  return r;
}
async function lade(pfad){ // {bytes, sha} oder null
  let j; try{j=await (await gh('/contents/'+pfad)).json()}catch(e){if(e.status!==404) throw e; await gh('');return null} // Repo erreichbar, nur die Datei fehlt
  // ab 1 MB liefert GitHub den Inhalt nur über die Blob-Schnittstelle
  if(j.encoding!=='base64'||(!j.content&&j.size)) j={sha:j.sha,content:(await (await gh('/git/blobs/'+j.sha)).json()).content};
  return {bytes:Krypto.unb64(j.content),sha:j.sha};
}
const lege=(pfad,bytes,sha)=>gh('/contents/'+pfad,{method:'PUT',body:JSON.stringify({message:'Aktualisiert',content:Krypto.b64(bytes),...(sha?{sha}:{})})});

/* ---------- Abgleich: je Eintrag gewinnt die neuere Fassung ---------- */
function mische(a,b){const m=new Map(a.map(x=>[x.id,x]));for(const y of b){const x=m.get(y.id);if(!x||y.upd>x.upd)m.set(y.id,y)}return [...m.values()]}
let kette=Promise.resolve();
const sichere=()=>kette=kette.catch(()=>{}).then(async()=>{if(!key)return;await put('index',await Krypto.zuJson(key,INDEX,items));await put('up',up);await put('weg',weg)});
// Die Farbe gilt auf allen Geräten: Sie reist verschlüsselt mit, als Eintrag, den die Liste nie zeigt (del)
const FID='farbe';
function farbeMerken(){const w=localStorage.getItem(FARBE)||'';if((items.find(x=>x.id===FID)?.farbe||'')!==w)setze({id:FID,del:true,farbe:w})}
function farbeHolen(){const t=items.find(x=>x.id===FID);if(!t||t.farbe===(localStorage.getItem(FARBE)||'')||zieht)return;localStorage.setItem(FARBE,t.farbe);thema(localStorage.getItem(THEME)||'auto')}
let zieht=false;
async function abgleich(){
  if(!key||!cfg) return;
  if(laeuft){nochmal=true;return}
  laeuft=true; fehler=''; kopf();
  const vorher=JSON.stringify(items), alterFehler=gezeigt;
  try{
    for(const id of [...up]){
      const b=await get('f:'+id);
      if(b) try{await lege('dateien/'+id+'.enc',b)}catch(e){if(e.status!==422) throw e} // 422: liegt schon dort
      up=up.filter(x=>x!==id); await sichere();
    }
    for(let v=0;;v++){
      const r=await lade(INDEX); let fern=[];
      if(r) try{fern=await Krypto.aufJson(key,INDEX,r.bytes)}catch{throw new Error('Die Daten im Repository gehören zu einem anderen Passwort. Unter ⓘ sperren und neu entsperren.')}
      if(!key) throw new Error('');
      items=mische(items,fern);
      const da=new Map(fern.map(x=>[x.id,x.upd]));
      // erst nach dem Mischen: Ein auf einem anderen Gerät verschobener Termin zählt dann schon
      farbeHolen(); raeumeAuf();
      if(!items.some(x=>!(da.get(x.id)>=x.upd))) break;
      try{await lege(INDEX,await Krypto.zuJson(key,INDEX,items),r?.sha);break}
      catch(e){if(![409,422].includes(e.status)||v>4) throw e} // gleichzeitig geändert: neu lesen und mischen
    }
    await sichere();
    for(const id of [...weg]){
      try{const j=await (await gh('/contents/dateien/'+id+'.enc')).json();await gh('/contents/dateien/'+id+'.enc',{method:'DELETE',body:JSON.stringify({message:'Aktualisiert',sha:j.sha})})}catch(e){if(e.status!==404) throw e}
      weg=weg.filter(x=>x!==id); await sichere();
    }
    vorrat();
  }catch(e){fehler=e.status===0?'offline':e.message}
  laeuft=false;
  if(nochmal){nochmal=false;return abgleich()}
  // nur neu zeichnen, wenn sich etwas geändert hat; ein offenes Formular bleibt unberührt
  if(phase==='offen'&&!entwurf&&location.hash!=='#info'&&(vorher!==JSON.stringify(items)||(fehler!==alterFehler&&!location.hash))) zeichne(); else kopf();
}
// Originale von Events: am Tag nach dem Event noch da, danach gelöscht. Der Eintrag selbst bleibt.
function raeumeAuf(){
  const g=new Date();g.setDate(g.getDate()-1);const gestern=g.toLocaleDateString('sv-SE');
  items=items.map(t=>{
    if(t.del||t.art!=='event'||!t.datum||t.datum>=gestern||!t.dateien?.length||entwurf?.id===t.id) return t;
    const ids=t.dateien.map(d=>d.id); weg.push(...ids); up=up.filter(x=>!ids.includes(x));
    return {...t,dateien:[],upd:Math.max(Date.now(),t.upd+1)};
  });
}
// Anhänge anstehender Tickets im Voraus holen, damit sie ohne Netz da sind
async function vorrat(){
  // Kopien auf diesem Gerät löschen, die zu keinem Eintrag mehr gehören
  try{for(const k of await kv('readonly',s=>s.getAllKeys())) if(String(k).startsWith('f:')&&!up.includes(k.slice(2))&&!items.some(t=>t.dateien?.some(d=>d.id===k.slice(2)))) await del(k)}catch{}
  try{for(const t of items) if(!t.del&&!alt(t)) for(const d of t.dateien||[]) await anhang(d.id,true)}catch{}
}
async function anhang(id,nurHolen){
  let b=await get('f:'+id);
  if(!b){const r=await lade('dateien/'+id+'.enc');if(!r)throw new Error('Die Datei fehlt im Repository.');b=r.bytes;await put('f:'+id,b)}
  return nurHolen?null:Krypto.auf(key,'dateien/'+id+'.enc',b);
}

/* ---------- Angaben ---------- */
const lokal=d=>new Date(d+'T12:00:00');
const dLang=d=>lokal(d).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const dKurz=d=>{const x=lokal(d);return x.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric',...(x.getFullYear()!==new Date().getFullYear()?{year:'2-digit'}:{})})};
// ein Termin gilt bis 6 Uhr am Folgetag, damit das Ticket am späten Abend nicht verschwindet
const tagJetzt=()=>new Date(Date.now()-6*36e5).toLocaleDateString('sv-SE');
const alt=t=>!!t.fertig||(!!t.datum&&t.datum<tagJetzt());
const relTag=d=>{const n=Math.round((lokal(d)-lokal(new Date().toLocaleDateString('sv-SE')))/864e5);return n===0?'Heute':n===1?'Morgen':n>1&&n<7?'in '+n+' Tagen':''};
const finde=id=>{const t=items.find(x=>x.id===id&&!x.del);return t&&Felder.alt(t)};
function setze(t){t.upd=Math.max(Date.now(),(items.find(x=>x.id===t.id)?.upd||0)+1);items=items.filter(x=>x.id!==t.id).concat(t);sichere().then(abgleich)}

/* ---------- Oberfläche ---------- */
let tt=0;
function toast(s){const e=$('#toast');e.textContent=s;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3200)}
function frage(titel,text,ja,cls=''){
  return new Promise(ok=>{const d=$('#dlg');d.innerHTML=`<h3>${esc(titel)}</h3>${text?`<p class="note">${esc(text)}</p>`:''}<div class="knoepfe"><button class="btn sec" value="0">Abbrechen</button><button class="btn ${cls}" value="1">${esc(ja)}</button></div>`;
    d.querySelectorAll('button').forEach(b=>b.onclick=()=>d.close(b.value));d.onclose=()=>ok(d.returnValue==='1');d.returnValue='';d.showModal()});
}
function kopf(){
  const h=location.hash, offen=phase==='offen', unter=offen&&h&&h!=='#';
  const t=h.startsWith('#t-')?finde(h.slice(3)):null;
  const titel=!unter?'Tickets':h==='#info'?'Info':h==='#form'?(entwurf?.neu?'Neu':'Bearbeiten'):ART[t?.art]||'';
  $('#top').innerHTML=(unter?`<button class="ib plain" id="zur" aria-label="Zurück">${ico(I.zurueck,26,2.4)}</button>`:'')+`<h1>${titel}</h1>`+
    (offen&&!unter?`<button class="ib${laeuft?' spin':''}" id="syn" aria-label="Abgleichen" ${laeuft?'disabled':''}>${ico(I.neu,22)}</button><button class="ib" id="inf" aria-label="Info und Einstellungen">${ico(I.info,24)}</button><button class="ib" id="add" aria-label="Hinzufügen">${ico(I.plus,24,2.2)}</button>`:'')+
    (t?`<button class="ib" id="edit" aria-label="Bearbeiten">${ico(I.stift,22)}</button>`:'');
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f};
  on('#zur',zurueck); on('#syn',abgleich); on('#inf',()=>location.hash='info'); on('#add',neu);
  on('#edit',()=>{entwurf={...structuredClone(t),anh:[],raus:[]};location.hash='form'});
  const tb=$('#tabs'); tb.hidden=!offen||unter;
  if(!tb.hidden){tb.innerHTML=FILTER.map(([k,n])=>`<button data-f="${k}" class="${k===filter?'on':''}" aria-pressed="${k===filter}">${n}</button>`).join('');tb.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;zeichne()})}
  const st=$('#stand'); if(st) st.innerHTML=stand();
}
const stand=()=>laeuft?'Gleiche ab …':fehler==='offline'?'Ohne Netz. Änderungen werden später abgeglichen.':fehler?'':'Verschlüsselt abgeglichen';
let tief=history.state?.t||0;
function ersetze(url,t=tief){tief=t;history.replaceState({t},'',url||location.href)}
function zurueck(){if(tief>0)history.back();else{ersetze(location.pathname,0);zeichne()}}
function zeichne(){
  if(phase==='offen'&&location.hash!=='#form') entwurf=null;
  kopf();
  if(phase==='start'){$('#main').innerHTML='';return}
  if(phase!=='offen') return zugang();
  const h=location.hash;
  if(h==='#info') return info();
  if(h==='#form'&&entwurf) return formular();
  if(h.startsWith('#t-')&&finde(h.slice(3))) return ansicht(finde(h.slice(3)));
  if(h){ersetze(location.pathname);kopf()}
  liste();
}
function liste(){
  gezeigt=fehler;
  const da=items.filter(t=>!t.del&&(filter==='alle'||(filter==='gutschein')===(t.art==='gutschein')));
  const s=(a,b)=>(a.datum||'9999')+(a.zeit||'99')<(b.datum||'9999')+(b.zeit||'99')?-1:1;
  const akt=da.filter(t=>!alt(t)).sort(s), alte=da.filter(alt).sort((a,b)=>s(b,a));
  const zeile=t=>{const g=t.art==='gutschein', n=(t.codes||[]).length;
    const u=[t.datum?(g?'bis '+dKurz(t.datum):dKurz(t.datum)+(t.zeit?', '+t.zeit+' Uhr':'')):'',g?'':t.ort].filter(Boolean).join(' · ')||ART[t.art];
    const r=g?(t.rest!=null?eur.format(t.rest):''):alt(t)?'':t.datum&&relTag(t.datum)||'';
    return `<a class="t ${t.art}${alt(t)?' alt':''}" href="#t-${t.id}"><div class="sym">${ico(I[t.art],26)}</div><div><b>${esc(t.titel)}</b><span>${esc(u)}${n>1?' · '+n+' Codes':''}</span></div><div class="r">${esc(r)}</div></a>`};
  const T=akt.filter(t=>t.art!=='gutschein'), G=akt.filter(t=>t.art==='gutschein');
  const block=(n,l)=>l.length?(filter==='alle'?`<h2>${n}</h2>`:'')+`<div class="liste">${l.map(zeile).join('')}</div>`:'';
  $('#main').innerHTML=(fehler&&fehler!=='offline'?`<div class="hinweis" role="alert">${esc(fehler)}</div>`:'')+
    (geteilt.length?'<div class="hinweis">Geteilte Datei wird gelesen …</div>':'')+
    (akt.length?block('Tickets',T)+block('Gutscheine',G):`<div class="leer">${alte.length?'Nichts Aktuelles.':'Noch nichts abgelegt.'}<br><button class="btn" id="erst">Hinzufügen</button></div>`)+
    (alte.length?`<details class="alt"><summary>Vergangen und eingelöst (${alte.length})</summary><div class="liste">${alte.map(zeile).join('')}</div></details>`:'')+
    `<p class="foot" id="stand">${stand()}</p>`;
  $('#erst')&&($('#erst').onclick=neu);
}
// Barcode und QR-Code derselben Karte stehen untereinander; jede Gruppe ist eine Seite zum Wischen
function gruppen(cs){
  const out=[], lin=c=>Import.linear(c.f), zwei=cs.length===2&&!cs[0].g&&!cs[1].g&&lin(cs[0])!==lin(cs[1]);
  cs.forEach((c,i)=>{const g=zwei?'z':c.g, da=g&&out.find(x=>x.g===g);if(da)da.i.push(i);else out.push({g,i:[i]})});
  for(const x of out) x.i.sort((a,b)=>lin(cs[a])-lin(cs[b]));
  return out.map(x=>x.i);
}
const klasse=c=>/PDF417/i.test(c.f)?'pdf417':Import.linear(c.f)?'breit':'';
function codeHtml(t,i,l=true){const c=t.codes[i];return `<button class="code ${klasse(c)}" data-i="${i}" aria-label="Code groß zeigen"><img alt="${esc(c.f)}" data-c="${i}">${l&&c.l?`<small>${esc(c.l)}</small>`:''}${Import.linear(c.f)||(t.art==='gutschein'&&c.t.length<=30)?`<small>${esc(c.t)}</small>`:''}</button>`}
async function male(el,codes){for(const im of el.querySelectorAll('img[data-c]')) try{im.src=await Import.bild(codes[+im.dataset.c])}catch{im.replaceWith('Code lässt sich nicht zeichnen, bitte das Original zeigen.')}}
function zaehler(box,anz,out){box.addEventListener('scroll',()=>{out.textContent=Math.round(box.scrollLeft/box.clientWidth)+1+' / '+anz},{passive:true})}
function ansicht(t){
  const g=t.art==='gutschein', f=(l,v,c='')=>v||v===0?`<div class="${c}"><span>${l}</span><b>${esc(v)}</b></div>`:'';
  const G=gruppen(t.codes), n=G.length, ev=t.art==='event', frist=ev&&t.datum&&t.dateien?.length?lokal(t.datum):null; frist?.setDate(frist.getDate()+1);
  $('#main').innerHTML=`<div class="eng"><div class="pass ${t.art}"><div class="kopf"><b>${esc(t.titel)}</b>${t.datum?`<span>${g?'Gültig bis ':''}${dLang(t.datum)}${t.zeit?', '+t.zeit+' Uhr':''}</span>`:''}</div>
    ${n?`<div class="codes" id="codes">${G.map(g=>`<div class="seite">${g.map((i,k)=>codeHtml(t,i,k===g.length-1||t.codes[i].l!==t.codes[g[g.length-1]].l)).join('')}</div>`).join('')}</div>${n>1?`<div class="punkte" id="zahl">1 / ${n}</div>`:''}`:''}
    <div class="felder">${g?f('Restwert',t.rest!=null?eur.format(t.rest):'')+f('Ursprünglich',t.wert!=null&&t.wert!==t.rest?eur.format(t.wert):'')+f('PIN',t.pin):''}${f(t.art==='event'?'Ort':'Ort / Gate',g?'':t.ort,'ganz')}${ev?[['Bereich',t.bereich],['Reihe',t.reihe],['Platz',t.platz]].some(x=>x[1])?`<div class="drei ganz">${f('Bereich',t.bereich)+f('Reihe',t.reihe)+f('Platz',t.platz)}</div>`:'':f('Platz',t.platz)}${f('Notiz',t.notiz,'ganz txt')}${f(g?'Gutscheinnummer':'Buchungsnummer',t.nr,'ganz')}</div>
    ${(t.dateien||[]).map((d,i)=>`<button class="zeile" data-d="${i}">${ico(d.typ.startsWith('image/')?I.kamera:I.datei)}<span>${esc(d.name)}</span></button>`).join('')}</div>${frist?`<p class="foot" style="margin:-4px 0 14px">Original verfügbar bis ${frist.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}</p>`:''}
    <div class="knoepfe">${g&&t.rest!=null&&!t.fertig?'<button class="btn" id="ein">Einlösen</button>':''}<button class="btn sec" id="fertig">${t.fertig?'Wieder aktiv':g?'Aufgebraucht':'Benutzt'}</button></div></div>`;
  if(!$('.felder').children.length) $('.felder').remove();
  if(n){male($('#codes'),t.codes);if(n>1)zaehler($('#codes'),n,$('#zahl'));document.querySelectorAll('.code').forEach(b=>b.onclick=()=>gross(t,+b.dataset.i))}
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>original(t.dateien[+b.dataset.d]));
  $('#fertig').onclick=()=>{setze({...t,fertig:!t.fertig});if(!t.fertig)zurueck();else zeichne()};
  $('#ein')&&($('#ein').onclick=()=>einloesen(t));
  scrollTo(0,0); wach(n>0);
}
function einloesen(t){
  const d=$('#dlg');
  d.innerHTML=`<h3>Einlösen</h3><p class="note">Restwert ${eur.format(t.rest)}</p><label for="bet">Betrag in €</label><input id="bet" inputmode="decimal" autocomplete="off"><p class="err" id="bErr"></p><div class="knoepfe"><button class="btn sec" id="bNo">Abbrechen</button><button class="btn" id="bOk">Abziehen</button></div>`;
  d.onclose=null; d.showModal(); $('#bet').focus();
  $('#bNo').onclick=()=>d.close();
  const los=()=>{const b=zahl($('#bet').value);if(!(b>0)||b>t.rest+.001){$('#bErr').textContent='Bitte einen Betrag bis '+eur.format(t.rest)+' eingeben.';return}
    const rest=Math.max(0,Math.round((t.rest-b)*100)/100);d.close();setze({...t,rest,fertig:rest===0});toast('Restwert '+eur.format(rest));zeichne()};
  $('#bOk').onclick=los; $('#bet').onkeydown=e=>{if(e.key==='Enter')los()};
}
const zahl=s=>{s=String(s).replace(/[€\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return s===''?null:/^\d+(\.\d+)?$/.test(s)?Math.round(+s*100)/100:NaN};

/* Vollbild für Code und Original; Bildschirm bleibt an */
let lock=null, wachSoll=false;
async function wach(an){wachSoll=an;try{if(an){if(!lock||lock.released)lock=await navigator.wakeLock?.request('screen');if(!wachSoll){lock?.release();lock=null}}else{lock?.release();lock=null}}catch{}}
let vollUrl='';
function vollZu(){const v=$('#voll');if(v.hidden)return;v.hidden=true;v.innerHTML='';if(vollUrl)URL.revokeObjectURL(vollUrl);vollUrl='';document.body.style.overflow='';if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function vollAuf(html){const v=$('#voll');v.innerHTML=`<button class="ib zu" aria-label="Schließen">${ico(I.x,24,2)}</button>`+html;v.hidden=false;document.body.style.overflow='hidden';history.pushState({t:++tief},'');v.querySelector('.zu').onclick=()=>history.back();v.querySelector('.zu').focus();return v}
function gross(t,i){
  const v=vollAuf(`<div class="codes">${t.codes.map((c,k)=>codeHtml(t,k)).join('')}</div>${t.codes.length>1?`<div class="punkte">${i+1} / ${t.codes.length}</div>`:''}`), c=v.querySelector('.codes');
  male(c,t.codes); c.scrollLeft=i*c.clientWidth; if(t.codes.length>1) zaehler(c,t.codes.length,v.querySelector('.punkte'));
  c.querySelectorAll('.code').forEach(b=>b.onclick=()=>history.back());
  v.requestFullscreen?.().catch(()=>{});
}
async function original(d){
  try{
    toast('Öffne …'); const b=await anhang(d.id); $('#toast').hidden=true;
    const datei=new File([b],d.name,{type:d.typ});
    if(d.typ!=='application/pdf'&&!d.typ.startsWith('image/')) return weiter(datei);
    const v=vollAuf('<div class="seiten"></div><button class="zeile" id="wtr" style="background:#fff;color:#111">'+ico(I.teilen)+'<span>Teilen oder speichern</span></button>'), s=v.querySelector('.seiten');
    $('#wtr').onclick=()=>weiter(datei);
    if(d.typ==='application/pdf') await Import.pdfSeiten(b,s); else{vollUrl=URL.createObjectURL(datei);const im=new Image();im.src=vollUrl;im.alt=d.name;s.append(im)}
  }catch(e){toast(e.status===0?'Ohne Netz ist diese Datei noch nicht da.':e.message)}
}
async function weiter(f){
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches) try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);
}

/* ---------- Hinzufügen und Bearbeiten ---------- */
const leer=()=>({neu:true,id:Krypto.id(),art:'',titel:'',datum:'',zeit:'',ort:'',bereich:'',reihe:'',platz:'',nr:'',pin:'',wert:null,rest:null,notiz:'',codes:[],dateien:[],anh:[],raus:[]});
function neu(){
  const d=$('#dlg');
  d.innerHTML=`<h3>Hinzufügen</h3><button class="wahl" id="w1">${ico(I.datei)}<span>PDF, Bild oder Wallet-Datei</span></button><button class="wahl" id="w2">${ico(I.kamera)}<span>Foto aufnehmen</span></button><button class="wahl" id="w3">${ico(I.stift)}<span>Von Hand eingeben</span></button><div class="knoepfe"><button class="btn sec" id="w0">Abbrechen</button></div>`;
  d.onclose=null; d.showModal();
  $('#w0').onclick=()=>d.close(); $('#w1').onclick=()=>{d.close();$('#pick').click()}; $('#w2').onclick=()=>{d.close();$('#cam').click()};
  $('#w3').onclick=()=>{d.close();entwurf={...leer(),art:'event'};location.hash='form'};
}
async function hinein(files){
  if(!files.length) return;
  // im offenen Formular ergänzen, sonst neuer Eintrag
  const d=entwurf||leer(), form=location.hash==='#form'&&entwurf; if(form) uebernimm();
  toast('Lese '+(files.length>1?files.length+' Dateien':'Datei')+' …'); clearTimeout(tt);
  try{
    const vor=d.codes.length, a=await Import.dateien(files,d,s=>{toast(s);clearTimeout(tt)});
    d.anh.push(...a.map(x=>({...x,id:Krypto.id()})));
    const n=d.codes.length-vor; toast(a.ohneText?'Text nicht lesbar, bitte von Hand ergänzen':n?(n===1?'Ein Code erkannt':n+' Codes erkannt')+', Angaben bitte prüfen':'Kein Code erkannt, Angaben bitte prüfen');
    entwurf=d; if(location.hash==='#form') zeichne(); else location.hash='form';
  }catch(e){toast(e.message)}
}
$('#pick').onchange=$('#cam').onchange=e=>{const f=[...e.target.files];e.target.value='';hinein(f)};
function uebernimm(){
  const e=entwurf, v=id=>$('#'+id)?.value.trim()??'';
  for(const k of ['titel','datum','zeit','ort','bereich','reihe','platz','nr','pin','notiz']) if($('#'+k)) e[k]=v(k);
  if($('#wert')){e.wertTxt=v('wert');e.restTxt=v('rest')}
  document.querySelectorAll('[data-l]').forEach(x=>e.codes[+x.dataset.l].l=x.value.trim());
}
const betrag=n=>n==null?'':n.toLocaleString('de-DE',{minimumFractionDigits:2,useGrouping:false});
function formular(){
  const e=entwurf, g=e.art==='gutschein', inp=(id,l,x='')=>`<div><label for="${id}">${l}</label><input id="${id}" value="${esc(e[id])}" autocomplete="off" ${x}></div>`;
  $('#main').innerHTML=`<div class="eng"><form class="card ${e.art}" id="f" novalidate>
    <div class="arten" role="group" aria-label="Art">${Object.entries(ART).map(([k,n])=>`<button type="button" data-a="${k}" class="${k} ${k===e.art?'on':''}" aria-pressed="${k===e.art}">${n}</button>`).join('')}</div>
    ${inp('titel',g?'Geschäft oder Bezeichnung':'Titel')}
    <div class="zwei">${inp('datum',g?'Gültig bis':'Datum','type="date"')}${g?inp('pin','PIN','inputmode="numeric"'):inp('zeit','Uhrzeit','type="time"')}</div>
    ${g?`<div class="zwei"><div><label for="wert">Wert in €</label><input id="wert" inputmode="decimal" autocomplete="off" value="${esc(e.wertTxt??betrag(e.wert))}"></div><div><label for="rest">Restwert in €</label><input id="rest" inputmode="decimal" autocomplete="off" value="${esc(e.restTxt??betrag(e.rest))}"></div></div>`:inp('ort',e.art==='event'?'Ort':'Ort / Gate')}
    ${g?inp('nr','Gutscheinnummer'):e.art==='event'?`<div class="drei">${inp('bereich','Bereich')}${inp('reihe','Reihe')}${inp('platz','Platz')}</div>`:inp('platz','Platz')}
    <label for="notiz">Notiz</label><textarea id="notiz" rows="3">${esc(e.notiz)}</textarea>
    ${g?'':inp('nr','Buchungsnummer')}
    <label>Codes</label>${e.codes.map((c,i)=>`<div class="fc"><div class="bild"><img data-c="${i}" alt=""></div><input data-l="${i}" value="${esc(c.l)}" placeholder="Name oder Platz" aria-label="Bezeichnung für Code ${i+1}" autocomplete="off"><button type="button" class="ib" style="background:none;color:var(--mute)" data-cx="${i}" aria-label="Code entfernen">${ico(I.weg,22)}</button></div>`).join('')}
    <button type="button" class="btn sec" id="cneu" style="width:100%">Code eintippen</button>
    <label>Originale</label>${[...e.dateien.map((d,i)=>['d'+i,d.name]),...e.anh.map((d,i)=>['a'+i,d.name])].map(([k,n])=>`<div class="fc"><span style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(n)}</span><button type="button" class="ib" style="background:none;color:var(--mute)" data-dx="${k}" aria-label="Datei entfernen">${ico(I.weg,22)}</button></div>`).join('')}
    <button type="button" class="btn sec" id="dneu" style="width:100%">Datei hinzufügen</button>
    <p class="err" id="fErr" role="alert"></p>
    <div class="knoepfe" style="margin-top:14px">${e.neu?'':'<button type="button" class="btn rot" id="loe">Löschen</button>'}<button class="btn" type="submit">Speichern</button></div></form></div>`;
  male($('#f'),e.codes);
  const neuZ=()=>{uebernimm();const y=scrollY;formular();scrollTo(0,y)};
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{uebernimm();e.art=b.dataset.a;const y=scrollY;formular();scrollTo(0,y)});
  document.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>{uebernimm();e.codes.splice(+b.dataset.cx,1);formular()});
  document.querySelectorAll('[data-dx]').forEach(b=>b.onclick=()=>{uebernimm();const k=b.dataset.dx,i=+k.slice(1);if(k[0]==='a')e.anh.splice(i,1);else e.raus.push(...e.dateien.splice(i,1).map(x=>x.id));formular()});
  $('#dneu').onclick=()=>$('#pick').click(); $('#cneu').onclick=()=>codeTippen(neuZ);
  $('#loe')&&($('#loe').onclick=async()=>{if(!await frage('Endgültig löschen?',e.titel,'Löschen'))return;const t=finde(e.id);
    weg.push(...(t.dateien||[]).map(d=>d.id));for(const d of t.dateien||[])await del('f:'+d.id);
    entwurf=null;setze({id:e.id,del:true});history.go(-Math.min(tief,2));toast('Gelöscht')});
  $('#f').onsubmit=ev=>{ev.preventDefault();speichern()};
}
function codeTippen(fertig){
  const d=$('#dlg'), F=[['QRCode','QR-Code'],['Code128','Strichcode (Code 128)'],['EAN13','EAN-13'],['Aztec','Aztec'],['PDF417','PDF417'],['DataMatrix','Data Matrix'],['Code39','Code 39'],['ITF','Interleaved 2/5']];
  d.innerHTML=`<h3>Code eintippen</h3><label for="ct">Inhalt</label><input id="ct" autocomplete="off" autocapitalize="off"><label for="cf">Art</label><select id="cf">${F.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><p class="err" id="cErr"></p><div class="knoepfe"><button class="btn sec" id="cNo">Abbrechen</button><button class="btn" id="cOk">Übernehmen</button></div>`;
  d.onclose=null; d.showModal(); $('#cNo').onclick=()=>d.close();
  $('#cOk').onclick=async()=>{const t=$('#ct').value.trim(),c={f:$('#cf').value,t,b:/^[\x20-\x7e]*$/.test(t)?null:Krypto.b64(new TextEncoder().encode(t)),l:''};
    try{if(!t)throw 0;await Import.bild(c)}catch{$('#cErr').textContent='Dieser Inhalt passt nicht zur gewählten Art.';return}
    uebernimm();entwurf.codes.push(c);d.close();formular()};
}
async function speichern(){
  uebernimm(); const e=entwurf, err=s=>$('#fErr').textContent=s;
  if(!e.titel) {err('Bitte einen Titel eingeben.');$('#titel').focus();return}
  if(e.art==='gutschein'){
    const w=zahl(e.wertTxt??betrag(e.wert)), r=zahl(e.restTxt??betrag(e.rest));
    if(Number.isNaN(w)||Number.isNaN(r)){err('Bitte beim Wert nur einen Betrag eingeben, zum Beispiel 25,00.');return}
    e.wert=w; e.rest=r??w; e.zeit=e.ort=e.bereich=e.reihe=e.platz='';
  }else{
    e.wert=e.rest=null;e.pin='';
    if(e.art!=='event'){e.platz=[e.bereich,e.reihe&&'Reihe '+e.reihe,e.platz].filter(Boolean).join(', ');e.bereich=e.reihe=''}
  }
  const b=$('#f button[type=submit]'); b.disabled=true;
  try{
    for(const a of e.anh){await put('f:'+a.id,await Krypto.zu(key,'dateien/'+a.id+'.enc',a.bytes));up.push(a.id);e.dateien.push({id:a.id,name:a.name,typ:a.typ,gr:a.bytes.length})}
    e.anh=[]; for(const id of e.raus){weg.push(id);up=up.filter(x=>x!==id);await del('f:'+id)}
    const {neu:n,anh,raus,wertTxt,restTxt,...t}=e;
    entwurf=null; setze(t); navigator.storage?.persist?.().catch(()=>{});
    if(n){ersetze('#t-'+t.id);zeichne()}else zurueck();
  }catch(x){b.disabled=false;err('Speichern auf dem Gerät ging nicht: '+x.message)}
}

/* ---------- Zugang und Einstellungen ---------- */
function zugang(){
  const c=cfg||{owner:'ntsv2014',repo:'tickets-daten',token:''}, m=$('#main');
  if(phase==='token'){
    m.innerHTML=`<div class="eng"><form class="card" id="z"><p class="note">Die Tickets liegen verschlüsselt im privaten Repository „${esc(c.repo)}“. Dafür braucht die App einen GitHub-Schlüssel mit Zugriff darauf (Contents: Read and write).</p>
      <label for="zt">GitHub-Schlüssel</label><input id="zt" type="password" value="${esc(c.token)}" autocomplete="off" placeholder="github_pat_…"><p class="err" role="alert">${esc(fehler)}</p><div class="knoepfe" style="margin-top:14px"><button class="btn">Weiter</button></div></form></div>`;
    $('#z').onsubmit=e=>{e.preventDefault();const t=$('#zt').value.replace(/[\s"'„“]/g,'');if(!t)return;cfg={owner:c.owner,repo:c.repo,token:t};localStorage.setItem(LS,JSON.stringify(cfg));fehler='';start()};
    return;
  }
  const neu=phase==='neu';
  m.innerHTML=`<div class="eng"><form class="card" id="z"><p class="note">${neu?'Mit diesem Passwort werden alle Tickets verschlüsselt. Es lässt sich nicht zurücksetzen: Ohne Passwort sind die Daten verloren. Am besten gleich im Passwort-Manager ablegen.':'Passwort eingeben, um die Tickets auf diesem Gerät zu entsperren.'}</p>
    <input type="text" name="username" value="Tickets" autocomplete="username" hidden><label for="p1">Passwort</label><input id="p1" type="password" autocomplete="${neu?'new':'current'}-password">
    ${neu?'<label for="p2">Passwort wiederholen</label><input id="p2" type="password" autocomplete="new-password">':''}<p class="err" id="zErr" role="alert"></p><div class="knoepfe" style="margin-top:14px"><button class="btn">${neu?'Einrichten':'Entsperren'}</button></div></form></div>`;
  $('#p1').focus();
  $('#z').onsubmit=async e=>{e.preventDefault();const p=$('#p1').value,b=$('#z .btn'),err=s=>{$('#zErr').textContent=s;b.disabled=false};
    if(neu){if(p.length<10)return err('Bitte mindestens 10 Zeichen.');if(p!==$('#p2').value)return err('Die Passwörter sind verschieden.')}
    b.disabled=true;
    try{
      if(neu){const n=await Krypto.neu(p);
        try{await lege('tresor.json',new TextEncoder().encode(JSON.stringify(n.tresor,null,1)+'\n'))}catch(x){if([409,422].includes(x.status)){start();return}throw x} // inzwischen auf einem anderen Gerät eingerichtet
        tresor=n.tresor;key=n.key}
      else key=await Krypto.oeffnen(tresor,p);
      await put('tresor',tresor); await put('key',key); await oeffne();
    }catch(x){err(x.message)}
  };
}
async function oeffne(){
  const b=await get('index'); items=[]; up=await get('up')||[]; weg=await get('weg')||[];
  if(b) try{items=await Krypto.aufJson(key,INDEX,b)}catch{}
  phase='offen'; zeichne(); abgleich(); teilen();
}
async function start(){
  key=await get('key')||null; tresor=await get('tresor')||null;
  if(key) return oeffne();
  if(!cfg){phase='token';return zeichne()}
  try{const r=await lade('tresor.json');tresor=r?JSON.parse(new TextDecoder().decode(r.bytes)):null;phase=r?'pw':'neu'}
  catch(e){if(tresor&&e.status===0)phase='pw';else{phase='token';fehler=e.message}}
  zeichne();
}
async function sperren(){key=null;items=[];entwurf=null;await kette.catch(()=>{});await del('key');ersetze(location.pathname,0);phase='start';start()}
function info(){
  const th=localStorage.getItem(THEME)||'auto', akt=items.filter(t=>!t.del);
  $('#main').innerHTML=`<div class="eng"><div class="card"><h2>Design</h2><div class="arten sonst">${[['auto','Automatisch'],['light','Hell'],['dark','Dunkel']].map(([k,n])=>`<button data-th="${k}" class="${k===th?'on':''}" aria-pressed="${k===th}">${n}</button>`).join('')}</div>
      <div class="farbwahl"><div class="frad" id="rad" role="slider" tabindex="0" aria-label="Farbe wählen: Richtung ist der Farbton, Abstand zur Mitte die Kräftigkeit" aria-valuemin="0" aria-valuemax="359"><span class="knob" id="knob"></span></div>
        <div><p class="note">Tippen oder ziehen: außen kräftig, zur Mitte hin grau.</p><button class="btn sec" id="std">Standard (Violett)</button></div></div></div>
    <div class="card"><h2>Hinzufügen</h2><p class="note" style="margin:0 4px">Mit + oben rechts, oder auf Android direkt aus Mail, Browser und Galerie: „Teilen“ und dann „Tickets“. Mehrere Dateien zusammen ergeben einen Eintrag mit mehreren Codes.</p></div>
    <div class="card"><h2>Sicherheit</h2><p class="note" style="margin:0 4px 14px">Titel, Codes und Originale werden auf dem Gerät mit AES-256 verschlüsselt. Im Repository „${esc(cfg.repo)}“ liegen nur unlesbare Dateien. Dieses Gerät bleibt entsperrt, bis es hier gesperrt wird. Originale von Events werden nach dem Tag nach dem Event gelöscht.</p>
      <div class="knoepfe unter"><button class="btn sec" id="sp">Jetzt sperren</button><button class="btn sec" id="pw">Passwort ändern</button><button class="btn sec" id="tk">GitHub-Schlüssel ändern</button></div></div>
    <p class="foot">${akt.length} ${akt.length===1?'Eintrag':'Einträge'}${up.length?', '+up.length+' Dateien warten auf Netz':''}<br><br>Erstellt von Ingo mit Claude</p></div>`;
  document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{localStorage.setItem(THEME,b.dataset.th);thema(b.dataset.th);info()});
  farbrad();
  $('#sp').onclick=sperren;
  $('#tk').onclick=()=>{const d=$('#dlg');d.innerHTML=`<h3>GitHub-Schlüssel</h3><label for="nt">Neuer Schlüssel</label><input id="nt" type="password" autocomplete="off" placeholder="github_pat_…"><div class="knoepfe"><button class="btn sec" id="tNo">Abbrechen</button><button class="btn" id="tOk">Speichern</button></div>`;d.onclose=null;d.showModal();$('#tNo').onclick=()=>d.close();
    $('#tOk').onclick=()=>{const t=$('#nt').value.replace(/[\s"'„“]/g,'');if(!t)return;cfg={...cfg,token:t};localStorage.setItem(LS,JSON.stringify(cfg));d.close();zurueck();abgleich()}};
  $('#pw').onclick=()=>{const d=$('#dlg');d.innerHTML=`<h3>Passwort ändern</h3><label for="a0">Bisheriges Passwort</label><input id="a0" type="password" autocomplete="current-password"><label for="a1">Neues Passwort</label><input id="a1" type="password" autocomplete="new-password"><label for="a2">Neues Passwort wiederholen</label><input id="a2" type="password" autocomplete="new-password"><p class="err" id="aErr"></p><div class="knoepfe"><button class="btn sec" id="aNo">Abbrechen</button><button class="btn" id="aOk">Ändern</button></div>`;d.onclose=null;d.showModal();$('#aNo').onclick=()=>d.close();
    $('#aOk').onclick=async()=>{const b=$('#aOk'),err=s=>{$('#aErr').textContent=s;b.disabled=false},n=$('#a1').value;if(n.length<10)return err('Bitte mindestens 10 Zeichen.');if(n!==$('#a2').value)return err('Die neuen Passwörter sind verschieden.');b.disabled=true;
      try{const r=await lade('tresor.json');if(!r)throw new Error('tresor.json fehlt im Repository.');const t=await Krypto.wechseln(JSON.parse(new TextDecoder().decode(r.bytes)),$('#a0').value,n);await lege('tresor.json',new TextEncoder().encode(JSON.stringify(t,null,1)+'\n'),r.sha);tresor=t;await put('tresor',t);d.close();toast('Passwort geändert')}catch(x){err(x.message)}}};
}

function farbrad(){
  const rad=$('#rad'), knob=$('#knob');
  const zeig=()=>{const [h=275,k=60]=hs(),r=k/2,a=h*Math.PI/180;knob.style.left=50+r*Math.sin(a)+'%';knob.style.top=50-r*Math.cos(a)+'%';knob.style.background=`hsl(${h} ${75*k/100}% 32%)`;rad.setAttribute('aria-valuenow',h)};
  const setz=w=>{localStorage.setItem(FARBE,w);thema(localStorage.getItem(THEME)||'auto');zeig()};
  const nimm=e=>{const b=rad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;setz(`hs:${Math.round(Math.atan2(x,-y)*180/Math.PI+360)%360},${Math.min(100,Math.round(Math.hypot(x,y)/(b.width/2)*100))}`)};
  rad.onpointerdown=e=>{zieht=true;rad.setPointerCapture(e.pointerId);nimm(e)};
  rad.onpointermove=e=>{if(zieht)nimm(e)};
  rad.onpointerup=rad.onpointercancel=()=>{if(zieht){zieht=false;farbeMerken()}};
  rad.onkeydown=e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key];if(!d)return;e.preventDefault();const [h=275,k=60]=hs();setz(`hs:${(h+d+360)%360},${k}`);farbeMerken()};
  $('#std').onclick=()=>{setz('');farbeMerken()};
  zeig();
}

/* ---------- Von anderen Apps geteilte Dateien ---------- */
async function holeGeteilt(){
  if(!('caches' in window)||!await caches.has('tickets-geteilt')) return;
  const c=await caches.open('tickets-geteilt');
  for(const q of await c.keys()){const r=await c.match(q),b=await r.blob();geteilt.push(new File([b],decodeURIComponent(r.headers.get('x-name')||'Datei'),{type:r.headers.get('content-type')||''}))}
  await caches.delete('tickets-geteilt');
}
function teilen(){if(phase!=='offen'||!geteilt.length)return;const f=geteilt;geteilt=[];entwurf=null;hinein(f)}

addEventListener('hashchange',()=>{vollZu();if(!location.hash.startsWith('#t-'))wach(false);zeichne()});
// jeder Verlaufseintrag merkt sich seine Tiefe, damit „Zurück“ nie aus der App führt
addEventListener('popstate',()=>{if(history.state?.t==null)ersetze('',tief+1);else tief=history.state.t;vollZu()});
addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(wachSoll)wach(true);if(phase==='offen')abgleich()});
addEventListener('online',()=>{if(phase==='offen')abgleich()});
(async()=>{
  if(location.search){await holeGeteilt();ersetze(location.pathname,0)}
  else if(location.hash==='#form') ersetze(location.pathname);
  try{await start()}catch(e){$('#main').innerHTML='<div class="leer">Der Speicher dieses Browsers ist gesperrt, etwa im privaten Modus. Die App braucht ihn.</div>'}
})();
if('serviceWorker' in navigator){
  const alteFassung=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  // neue Fassung sofort zeigen, außer es wird gerade etwas eingegeben oder ein Ticket gezeigt
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alteFassung&&!location.hash&&!$('#dlg').open&&phase==='offen')location.reload()});
}
}
