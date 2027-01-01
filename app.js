'use strict';
{
const LS='tickets.cfg', THEME='tickets.theme', $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Fußball aus der Hallenrunde (ICON_BALL): Ausschnitt genau um den Ball, app.css schneidet ihn rund ab
const BALL='<svg class="ball" viewBox="1 1 22 22" width="28" height="28" aria-hidden="true"><path d="M12.00 8.30 L15.52 10.86 L14.17 14.99 L9.83 14.99 L8.48 10.86Z M12.00 5.30 L8.48 2.74 L9.83 -1.39 L14.17 -1.39 L15.52 2.74Z M18.37 9.93 L19.72 5.79 L24.07 5.79 L25.41 9.93 L21.89 12.49Z M15.94 17.42 L20.29 17.42 L21.63 21.56 L18.11 24.11 L14.59 21.56Z M8.06 17.42 L9.41 21.56 L5.89 24.11 L2.37 21.56 L3.71 17.42Z M5.63 9.93 L2.11 12.49 L-1.41 9.93 L-0.07 5.79 L4.28 5.79Z" fill="currentColor"/><path d="M12.00 8.30 L12.00 5.30 M15.52 10.86 L18.37 9.93 M14.17 14.99 L15.94 17.42 M9.83 14.99 L8.06 17.42 M8.48 10.86 L5.63 9.93" stroke="currentColor" stroke-width="1.1" fill="none"/><circle cx="12" cy="12" r="10.4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
const ico=(d,n=24,w=1.8)=>`<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={
  event:'<path d="M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a1.5 1.5 0 0 0 0 3V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a1.5 1.5 0 0 0 0-3z"/><path d="M14.5 7v2M14.5 11v2M14.5 15v2"/>',
  theater:'<path d="M2.500 4.500c2.900 1 6.600 1 9.500 0v5.700c0 3.300-2 5.500-4.750 6.600C4.500 15.700 2.500 13.500 2.500 10.200z"/><path d="M5.200 8.300h.01M9.300 8.300h.01M5.300 11.500c1 1.500 2.900 1.500 3.900 0"/><path d="M15 7.700c2.200.3 4.500.1 6.500-.6v5.800c0 3.300-2 5.500-4.750 6.600-1.700-.7-3.100-1.800-3.900-3.300M15.600 11.200h.01M19 10.800h.01M15.200 15.300c1-1.300 2.700-1.300 3.700-.2"/>',
  comedy:'<path d="M2.800 5.300C4.300 3.600 7 3.400 9 4.700M21.200 5.300C19.700 3.600 17 3.400 15 4.700"/><circle cx="6.800" cy="10" r="3.300"/><circle cx="17.200" cy="10" r="3.300"/><path d="M10.100 9.500c1.200-.8 2.600-.8 3.800 0M10.700 9.800c-.2 2-1.500 3-1.500 4.600 0 1.300 1.200 2 2.800 2s2.800-.7 2.800-2c0-1.600-1.300-2.600-1.500-4.600"/><path d="M12 17.700c-1.600-1-3.700-.9-5 .4-.9.900-2 1.200-3.200.9 1.300 2.300 6 2.700 8.200.4 2.200 2.300 6.900 1.900 8.200-.4-1.200.3-2.300 0-3.200-.9-1.300-1.300-3.400-1.400-5-.4z" fill="currentColor"/>',
  klassik:'<path d="M9.300 19.500c-.3 1.300.6 2.300 1.900 2.300 1.500 0 2.300-1.100 2.100-2.500L11.300 6.200C11 4 11.900 2.200 13.100 2.200c1.300 0 1.700 1.800 1.200 3.500C13.500 8.500 7 9.900 7 14.300c0 2.500 2.200 4.100 4.800 4.100 2.700 0 4.500-1.600 4.500-3.800 0-2-1.500-3.300-3.300-3.300-1.700 0-3 1.100-3 2.600 0 1 .5 1.700 1.300 2.100"/>',
  pop:'<circle cx="15.800" cy="8.200" r="4.700"/><path d="M12.500 4.900l6.600 6.600M11.300 9.700 3.800 18.300l1.900 1.900 8.600-7.500"/>',
  eis:'<path d="M6 3h6.500v5.500l5 2c1.700.7 2.500 1.800 2.500 3.500v1.500H6z"/><path d="M12.500 5.800H10M12.500 8.500H10M9 15.500v4M16 15.500v4M3.500 19.500h14.700c1.500 0 2.500-.7 2.800-2"/>',
  person:'<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.7-4 3.500-6 7.500-6s6.800 2 7.500 6"/>',
  flug:'<path d="M12 3c-.9 0-1.5 1-1.5 2.3V9L3 13.5v2l7.500-2.300v4L8 19v1.500l4-1 4 1V19l-2.500-1.800v-4L21 15.500v-2L13.500 9V5.300C13.500 4 12.900 3 12 3z"/>',
  bahn:'<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 20.500l1.500-3.500M15 20.500 13.500 17M9.500 14h.01M14.500 14h.01"/>',
  ausweis:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10.500" r="2"/><path d="M5.500 15.500c.5-1.600 1.600-2.300 3-2.300s2.500.7 3 2.300M14.500 9.500h3.500M14.500 13h3.500"/>',
  sonst:'<rect x="4" y="4" width="16" height="16" rx="2.500"/><path d="M8 9h8M8 13h8M8 17h4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', zurueck:'<path d="M15 5l-7 7 7 7"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  stift:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>', datei:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  kamera:'<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>', teilen:'<path d="M12 15V4M8 7.500 12 4l4 3.500M5 12v8h14v-8"/>', weg:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', kal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM20 14v3M17 20h3M14 20h.01"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>'};
// Symbol eines Eintrags: Kategorie des Events, sonst die Art
const katBild=(t,k=Farbe.kat(t))=>k==='fussball'?BALL:ico(I[k]||I[t.art],k?32:26,k?1.5:1.8);
const ART={event:'Event',flug:'Flug',bahn:'Bahn',ausweis:'Ausweis',sonst:'Sonstiges'};
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
// „Wer kommt mit?“ fragen nur die Geräte der Eltern; den Namen kennt die Einkaufsliste
const FAMILIE=['Barbara','Ingo','Jette','Johannes'], ELTERN=['Barbara','Ingo'];
const ich=()=>read('einkauf.cfg')?.name||'', eltern=()=>!FAMILIE.includes(ich())||ELTERN.includes(ich());
/* Alle Geräte der Familie haben denselben Schlüssel und denselben Bestand. ICH gilt bis zum nächsten Laden der Seite. */
const ICH=FAMILIE.includes(ich())?ich():'Ingo', INDEX='index.enc', TRESOR='tresor.json';
/* „Wer sieht die Tickets?“ hält nur die Liste übersichtlich, es ist kein Schutz vor den anderen in der Familie: ohne Angabe
   zeigt die App den Eintrag nur dem, der ihn angelegt hat (t.von, ohne Angabe Ingo), bei „teilnehmer“ auch den Mitkommenden.
   Geteiltes ändern die Eltern und wer es angelegt hat. */
const gt=t=>t.sicht==='teilnehmer'&&!t.del, von=t=>t.von||'Ingo', sieht=t=>FAMILIE.filter(n=>n===von(t)||t.mit?.includes(n)),
  meins=t=>!t.del&&(von(t)===ICH||(gt(t)&&sieht(t).includes(ICH))), darf=t=>von(t)===ICH||ELTERN.includes(ICH);
const FILTER=[['alle','Alle'],['tickets','Tickets'],['ausweis','Ausweise']];

/* ---------- Speicher auf dem Gerät: verschlüsselte Daten und der Familienschlüssel ---------- */
let dbp=null;
const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('tickets',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=(mode,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=f(t.objectStore('kv'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)}));
const get=k=>kv('readonly',s=>s.get(k)), put=(k,v)=>kv('readwrite',s=>s.put(v,k)), del=k=>kv('readwrite',s=>s.delete(k));

let cfg=read(LS);
// Alle Apps unter ntsv2014.github.io teilen sich den Speicher: Schlüssel der Einkaufsliste übernehmen
const shopKey=()=>read('einkauf.cfg')?.token||'';
if(!cfg&&shopKey()){cfg={owner:'ntsv2014',repo:'tickets-daten',token:shopKey()};localStorage.setItem(LS,JSON.stringify(cfg))}
let key=null, tresor=null, items=[], up=[], weg=[], roh=null, neuerRoh=null, filter='alle', entwurf=null, geteilt=[], fehler='', laeuft=false, nochmal=false, phase='start', gezeigt='';

/* App-Farbe über den Farbkreis (wie in School Desk): „hs:<Farbton>,<Kräftigkeit 0–100>“, leer = Standard, das Rot von Ingos Handy (hs:348,100), fest in app.css.
   Ticket-Karten folgen ihr, außer ein Ticket hat eine eigene Farbe (t.farbe, gleiche Schreibweise). Die Art zeigt das Symbol. */
const FARBE='tickets.farbe', hs=(w=localStorage.getItem(FARBE))=>(/^hs:(\d{1,3}),(\d{1,3})$/.exec(w||'')||[]).slice(1).map(Number);
const {rgb,dunkelheit}=Farbe;
const kartenFarbe=w=>{const [h,k]=hs(w);return h==null?'':Farbe.karte(h,k)}, kFarbe=t=>kartenFarbe(t.farbe||'')||(Farbe.hsv(t)?Farbe.HSVBLAU:''), kStil=t=>{const f=kFarbe(t);return f?` style="--c:${f}"`:''};
/* Balken über dem Homebutton: Chrome nimmt dafür die theme_color aus dem Manifest, das es bei der Installation speichert und
   etwa einmal am Tag erneut liest. Deshalb liegt ein Manifest mit der gewählten Farbe im Cache, der Service Worker liefert es aus. */
let lt=0;
function leiste(){clearTimeout(lt);lt=setTimeout(async()=>{try{
  if(!('caches' in window)) return;
  // „Automatisch“: wie das Handy gerade aussieht. Neu gerechnet wird nur nach einer anderen Wahl, sonst wechselte die Farbe morgens und abends.
  const T=localStorage.getItem(THEME)||'auto', wahl=(localStorage.getItem(FARBE)||'')+'|'+T; if(localStorage.getItem('tickets.leiste')===wahl&&await caches.has('tickets-manifest')) return;
  const [h,k]=hs(), dunkel=T==='dark'||T==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches, L=h==null?0:dunkel?14:Math.min(dunkelheit(h,k),24), S=(dunkel?60:70)*(k||0)/100;
  const farbe=h==null?(dunkel?'#390e17':'#681223'):'#'+rgb(h,S,L).map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
  const m=await (await fetch('manifest.webmanifest?original')).json(), c=await caches.open('tickets-manifest'), da=await c.match('manifest.webmanifest');
  const neu=JSON.stringify({...m,theme_color:farbe}); if(!da||await da.text()!==neu) await c.put('manifest.webmanifest',new Response(neu,{headers:{'content-type':'application/manifest+json'}}));
  localStorage.setItem('tickets.leiste',wahl);
}catch{}},800)}
function faerbe(){
  leiste();
  let el=$('#farbe'); if(!el){el=document.createElement('style');el.id='farbe';document.head.append(el)}
  const [h,k]=hs(); if(h==null){el.textContent='';return}
  const c=(s,l)=>`hsl(${h} ${Math.round(s*k/100)}% ${l}%)`;
  const a=dunkelheit(h,k), v=o=>Object.entries(o).map(([n,w])=>`--${n}:${w}`).join(';'), hd=Math.min(a,24),
    H=v({bg:c(30,96),line:c(22,89),soft:c(35,92),mute:c(9,39),hdr:c(70,hd),tab:c(70,hd),acc:c(75,a),karte:c(75,a)}),
    D=v({bg:c(20,8),card:c(16,13),line:c(16,22),soft:c(18,18),mute:c(14,66),hdr:c(60,14),tab:c(70,hd),acc:c(70,78),on:c(60,12),karte:c(75,a)});
  el.textContent=`:root{${H}}@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${D}}}:root[data-theme=dark]{${D}}`;
}
const thema=t=>{faerbe();if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--hdr').trim()||'#681223'};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>thema(localStorage.getItem(THEME)||'auto'));
thema(localStorage.getItem(THEME)||'auto');

/* ---------- GitHub ---------- */
class ApiFehler extends Error{constructor(s,m){super(m);this.status=s}}
async function gh(pfad,o={}){
  const hole=token=>fetch('https://api.github.com/repos/'+cfg.owner+'/'+cfg.repo+pfad,{cache:'no-store',...o,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...o.headers}});
  let r; try{
    r=await hole(cfg.token);
    // hier veraltet, in der Einkaufsliste schon erneuert: deren Schlüssel übernehmen, wenn GitHub ihn annimmt
    const neu=shopKey(); if(r.status===401&&neu&&neu!==cfg.token){const x=await hole(neu);if(x.status!==401){r=x;cfg={...cfg,token:neu};localStorage.setItem(LS,JSON.stringify(cfg))}}
  }catch{throw new ApiFehler(0,'Keine Verbindung')}
  if(!r.ok) throw new ApiFehler(r.status,r.status===401?'GitHub lehnt den GitHub-Schlüssel ab. Er ist ungültig oder abgelaufen. Der Familienschlüssel ist davon nicht betroffen.':r.status===403||r.status===404?`Der Schlüssel darf „${cfg.repo}“ nicht lesen oder schreiben. Bei GitHub im Token das Repository ergänzen (Contents: Read and write).`:'GitHub antwortet mit '+r.status);
  return r;
}
async function heil(b,sha){ // Git-Prüfsumme des Inhalts
  const kopf=new TextEncoder().encode(`blob ${b.length}\0`), x=new Uint8Array(kopf.length+b.length); x.set(kopf); x.set(b,kopf.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1',x))].map(v=>v.toString(16).padStart(2,'0')).join('')===sha;
}
async function lade(pfad){ // {bytes, sha} oder null
  let j; try{j=await (await gh('/contents/'+pfad)).json()}catch(e){if(e.status!==404) throw e; await gh('');return null} // Repo erreichbar, nur die Datei fehlt
  // ab 1 MB liefert GitHub den Inhalt nur über die Blob-Schnittstelle
  if(j.encoding!=='base64'||(!j.content&&j.size)) j={sha:j.sha,content:(await (await gh('/git/blobs/'+j.sha)).json()).content};
  let bytes=Krypto.unb64(j.content);
  // GitHub hält verschlüsselte Bytes manchmal für Text und wandelt sie in UTF-8 um (25.12.2026: 797 statt 535 Byte). Die Blob-Schnittstelle liefert sie immer roh.
  if(!await heil(bytes,j.sha)) bytes=Krypto.unb64((await (await gh('/git/blobs/'+j.sha)).json()).content);
  return {bytes,sha:j.sha};
}
const lege=(pfad,bytes,sha)=>gh('/contents/'+pfad,{method:'PUT',body:JSON.stringify({message:'Aktualisiert',content:Krypto.b64(bytes),...(sha?{sha}:{})})});

/* ---------- Abgleich: je Eintrag gewinnt die neuere Fassung ---------- */
function mische(a,b){const m=new Map(a.map(x=>[x.id,x]));for(const y of b){const x=m.get(y.id);if(!x||y.upd>x.upd)m.set(y.id,y)}return [...m.values()]}
let kette=Promise.resolve();
const sichere=()=>kette=kette.catch(()=>{}).then(async()=>{if(!key)return;await put('index',await Krypto.zuJson(key,INDEX,items));await put('up',up);await put('weg',weg)});
// Die Farbe gilt auf allen Geräten einer Person: Sie reist verschlüsselt mit, als Eintrag, den die Liste nie zeigt (del)
const FID='farbe'+(ich()?'-'+ich():''); // jede Person hat ihre eigene
function farbeMerken(){const w=localStorage.getItem(FARBE)||'';if((items.find(x=>x.id===FID)?.farbe||'')!==w)setze({id:FID,del:true,farbe:w})}
function farbeHolen(){const t=items.find(x=>x.id===FID);if(!t||t.farbe===(localStorage.getItem(FARBE)||'')||zieht)return;localStorage.setItem(FARBE,t.farbe);thema(localStorage.getItem(THEME)||'auto')}
let zieht=false;
/* ---------- Familienschlüssel ----------
   tresor.json Fassung 2: {v:2, probe, kal}. „probe“ zeigt, ob ein Schlüssel passt. „kal“ ist der Familienschlüssel,
   verschlüsselt mit dem Kalender-Schlüssel aus School Desk (ka.kalkey, liegt im selben Browser): So richten sich Geräte
   selbst ein. Verschlüsselt wird nie direkt mit dem Kalender-Schlüssel, er darf sich also ändern.
   Fassung 1 hatte den Schlüssel hinter Ingos Passwort; die Daten sind dieselben. */
const text=b=>new TextDecoder().decode(b), tresorText=t=>new TextEncoder().encode(JSON.stringify(t,null,1)+'\n');
const kalKey=()=>{try{const b=Krypto.unb64((localStorage.getItem('ka.kalkey')||'').trim().replace(/-/g,'+').replace(/_/g,'/'));return b.length===32?b:null}catch{return null}};
const alsText=b=>Krypto.b64(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function ausText(s){ // Schlüssel oder ganzer Link
  const m=/#fs=([\w-]{43})(?![\w-])/.exec(s)||/^\s*([\w-]{43})\s*$/.exec(s); return m?Krypto.unb64(m[1].replace(/-/g,'+').replace(/_/g,'/')):null;
}
async function holeTresor(){const r=await lade(TRESOR);return r?{t:JSON.parse(text(r.bytes)),sha:r.sha}:null}
async function passt(raw,t){try{return (await Krypto.aufJson(await Krypto.schluessel(raw),'probe',Krypto.unb64(t.probe))).ok===1}catch{return false}}
async function ausKalender(t){const k=kalKey();if(k&&t?.kal) try{const raw=await Krypto.auf(await Krypto.ausKalender(k),'familie',Krypto.unb64(t.kal));if(await passt(raw,t)) return raw}catch{}return null}
async function neuerTresor(raw){
  const k=kalKey(); return {v:2,probe:Krypto.b64(await Krypto.zuJson(await Krypto.schluessel(raw),'probe',{ok:1})),...(k?{kal:Krypto.b64(await Krypto.zu(await Krypto.ausKalender(k),'familie',raw))}:{})};
}
async function nimm(raw,t){roh=raw;tresor=t;key=await Krypto.schluessel(raw);await put('tresor',t);await put('roh',raw);await put('key',key)}
// Fassung 1 auf 2: gleicher Schlüssel, nur das Passwort entfällt
async function umstellen(pw){
  const a=await holeTresor(); if(!a) throw new Error('tresor.json fehlt im Repository.');
  if(a.t.v===2) throw new Error('Schon auf einem anderen Gerät umgestellt. Bitte die App neu öffnen.');
  const raw=await Krypto.roh(a.t,pw), t=await neuerTresor(raw); await lege(TRESOR,tresorText(t),a.sha); await nimm(raw,t); await put('kk',alsText(kalKey()||new Uint8Array()));
}
async function tresorAb(){
  if(!roh){ // Gerät aus der Zeit mit Passwort
    const a=await holeTresor(); if(!a) return; tresor=a.t; await put('tresor',tresor);
    const raw=await ausKalender(tresor); if(raw) await nimm(raw,tresor); return;
  }
  // neuer Kalender-Schlüssel auf Ingos Gerät: einmal nachtragen
  const k=kalKey(), kt=k?alsText(k):''; if(ich()!=='Ingo'||!k||await get('kk')===kt) return;
  const a=await holeTresor(); if(a?.t.v!==2||!await passt(roh,a.t)) return;
  if(!await ausKalender(a.t)){const t=await neuerTresor(roh);await lege(TRESOR,tresorText(t),a.sha);tresor=t;await put('tresor',t)}
  await put('kk',kt);
}
function kopieDialog(titel,hinweis){
  const d=$('#dlg'), s=alsText(roh);
  d.innerHTML=`<h3>${titel}</h3><p class="note">${hinweis}</p><p class="einmal" id="fsText">${s}</p><div class="knoepfe"><button class="btn sec" id="fNo">Schließen</button><button class="btn" id="fKop">Kopieren</button></div>`;
  d.onclose=null; if(!d.open) d.showModal(); $('#fNo').onclick=()=>d.close(); $('#fKop').onclick=()=>navigator.clipboard.writeText(s).then(()=>toast('Kopiert'),()=>toast('Kopieren ging nicht.'));
}
const KOPIE='Eine Kopie im Passwort-Manager aufbewahren. Sie wird nur gebraucht, falls einmal alle Geräte weg sind.';
async function verbinden(){
  const d=$('#dlg'), u=new URL('./',document.baseURI).href+'#fs='+alsText(roh), bild=await Import.bild({f:'QRCode',t:u});
  d.innerHTML=`<h3>Weiteres Gerät verbinden</h3><img class="gibqr" alt="QR-Code mit dem Familienschlüssel" src="${bild}"><p class="note">Auf dem anderen Gerät scannen. Dort muss die Einkaufsliste im selben Browser eingerichtet sein. Der Code enthält den Schlüssel zu allen Tickets, bitte nur in der Familie verwenden.</p><div class="knoepfe"><button class="btn sec" id="gNo">Schließen</button><button class="btn" id="gLink">Link kopieren</button></div>`;
  d.onclose=null; d.showModal(); $('#gNo').onclick=()=>d.close(); $('#gLink').onclick=()=>navigator.clipboard.writeText(u).then(()=>toast('Link kopiert'),()=>toast('Kopieren ging nicht.'));
}
// Liest die Liste aus dem Repository. Passt etwas nicht, wird nie geschrieben, sondern erst die Ursache gesucht:
// Übertragung beschädigt (nochmal laden), Schlüssel im Speicher verdorben (aus „roh“ neu), Gerät mit falschem Schlüssel (richtigen holen)
const auf1=async(k,b)=>{try{return {o:await Krypto.aufJson(k,INDEX,b)}}catch(e){return {e}}};
async function ladeListe(){
  let r=await lade(INDEX); if(!r) return {fern:[]};
  let x=await auf1(key,r.bytes); if(x.o) return {fern:x.o,sha:r.sha};
  r=await lade(INDEX); if(!r) return {fern:[]};
  x=await auf1(key,r.bytes); if(x.o) return {fern:x.o,sha:r.sha};
  const nein=(t,c)=>new Error(`${t} Auf diesem Gerät und im Repository bleibt alles, wie es ist. (${c}, ${x.e?.name||'?'}, ${r.bytes.length} Byte)`);
  if(!await heil(r.bytes,r.sha)) throw nein('Die Liste kam unvollständig von GitHub an.','A');
  const t=(await holeTresor())?.t, gut=roh&&t?.v===2&&await passt(roh,t), raw=gut?roh:t?.v!==2?null:neuerRoh&&await passt(neuerRoh,t)?neuerRoh:await ausKalender(t);
  if(!raw) throw nein(t?.v===2?'Dieses Gerät hat einen anderen Familienschlüssel als das Repository. Bitte einmal den QR-Code eines anderen Geräts scannen (dort ⓘ → „Weiteres Gerät verbinden“).':'Die Liste im Repository lässt sich nicht öffnen.','B');
  const y=await auf1(await Krypto.schluessel(raw),r.bytes); if(!y.o) throw nein('Die Liste im Repository lässt sich mit dem Familienschlüssel nicht öffnen.','C');
  await wechsle(raw,t); return {fern:y.o,sha:r.sha};
}
// Richtigen Schlüssel übernehmen: Einträge und Dateien dieses Geräts neu verpacken, der alte Schlüssel bleibt unter „alt“ liegen
async function wechsle(raw,t){
  const alt=key, k=await Krypto.schluessel(raw), neu=[];
  for(const n of await kv('readonly',s=>s.getAllKeys())) if(String(n).startsWith('f:')){
    const pfad='dateien/'+n.slice(2)+'.enc', b=await get(n);
    try{neu.push([n,await Krypto.zu(k,pfad,await Krypto.auf(alt,pfad,b))])}catch{} // schon mit dem richtigen Schlüssel verpackt
  }
  const liste=await Krypto.zuJson(k,INDEX,items);
  await kette.catch(()=>{});
  await kv('readwrite',s=>{s.put({key:alt,roh},'alt');for(const [n,b] of neu)s.put(b,n);s.put(liste,'index');s.put(t,'tresor');s.put(raw,'roh');return s.put(k,'key')}); // alles oder nichts
  key=k; roh=raw; tresor=t;
}
async function abgleich(){
  if(!key||!cfg) return;
  if(laeuft){nochmal=true;return}
  laeuft=true; fehler=''; kopf();
  const bild=()=>JSON.stringify([items,!!roh,tresor?.v]), vorher=bild(), alterFehler=gezeigt;
  try{
    await tresorAb();
    for(let v=0;;v++){
      let {fern,sha}=await ladeListe();
      // Dateien erst, wenn der Schlüssel sicher passt, und vor der Liste, die auf sie verweist
      for(const id of [...up]){
        const b=await get('f:'+id);
        if(b) try{await lege('dateien/'+id+'.enc',b)}catch(e){if(e.status!==422) throw e} // 422: liegt schon dort
        up=up.filter(x=>x!==id); await sichere();
      }
      // v7 und v8 ließen für Geteiltes nur einen Vermerk stehen: übergehen, damit der ganze Eintrag wieder hochgeladen wird
      fern=fern.filter(y=>!y.geteilt);
      items=mische(items,fern);
      const da=new Map(fern.map(x=>[x.id,x.upd]));
      // erst nach dem Mischen: Ein auf einem anderen Gerät verschobener Termin zählt dann schon
      farbeHolen(); raeumeAuf();
      if(!items.some(x=>!(da.get(x.id)>=x.upd))) break;
      try{await lege(INDEX,await Krypto.zuJson(key,INDEX,items),sha);break}
      catch(e){if(![409,422].includes(e.status)||v>4) throw e} // gleichzeitig geändert: neu lesen und mischen
    }
    await sichere(); if(neuerRoh){neuerRoh=null;await del('neuerRoh')}
    const loesche=async pfad=>{try{const j=await (await gh('/contents/'+pfad)).json();await gh('/contents/'+pfad,{method:'DELETE',body:JSON.stringify({message:'Aktualisiert',sha:j.sha})})}catch(e){if(e.status!==404) throw e}};
    for(const id of [...weg]){await loesche('dateien/'+id+'.enc');weg=weg.filter(x=>x!==id);await sichere()}
    vorrat();
  }catch(e){fehler=e.status===0?'offline':e.message}
  laeuft=false;
  if(nochmal){nochmal=false;return abgleich()}
  // nur neu zeichnen, wenn sich etwas geändert hat; ein offenes Formular bleibt unberührt
  if(phase==='offen'&&!entwurf&&location.hash!=='#info'&&(vorher!==bild()||(fehler!==alterFehler&&!location.hash))) zeichne(); else kopf();
  neuLaden();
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
  try{for(const t of items) if(meins(t)&&!alt(t)) for(const d of t.dateien||[]) await anhang(d,true)}catch{}
}
// kurze Zeit (v7, v8) hatten Originale einen eigenen Schlüssel, der im Eintrag steht
const dKey=d=>d.k?Krypto.schluessel(d.k):key;
async function anhang(d,nurHolen){
  const id=d.id; let b=await get('f:'+id);
  if(!b){const r=await lade('dateien/'+id+'.enc');if(!r)throw new Error('Die Datei fehlt im Repository.');b=r.bytes;await put('f:'+id,b)}
  return nurHolen?null:Krypto.auf(await dKey(d),'dateien/'+id+'.enc',b);
}

/* ---------- Angaben ---------- */
const lokal=d=>new Date(d+'T12:00:00');
const dLang=d=>lokal(d).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const dKurz=d=>{const x=lokal(d);return x.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric',...(x.getFullYear()!==new Date().getFullYear()?{year:'2-digit'}:{})})};
// ein Termin gilt bis 6 Uhr am Folgetag, damit das Ticket am späten Abend nicht verschwindet
const tagJetzt=()=>new Date(Date.now()-6*36e5).toLocaleDateString('sv-SE');
const alt=t=>!!t.fertig||(!!t.datum&&t.datum<tagJetzt());
const relTag=d=>{const n=Math.round((lokal(d)-lokal(new Date().toLocaleDateString('sv-SE')))/864e5);return n===0?'Heute':n===1?'Morgen':n>1&&n<7?'in '+n+' Tagen':''};
const finde=id=>{const t=items.find(x=>x.id===id&&meins(x));return t&&Felder.alt(t)};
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
    (offen&&!unter?`<button class="ib" id="inf" aria-label="Info und Einstellungen">${ico(I.info,24)}</button><button class="ib" id="add" aria-label="Hinzufügen">${ico(I.plus,24,2.2)}</button>`:'')+
    (t&&darf(t)?`<button class="ib" id="edit" aria-label="Bearbeiten">${ico(I.stift,22)}</button>`:'');
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f};
  on('#zur',zurueck); on('#inf',()=>location.hash='info'); on('#add',neu);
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
  if(phase==='offen'&&location.hash!=='#form'&&entwurf){entwurf=null;merke([])}
  kopf();
  if(phase==='start'){$('#main').innerHTML='';return}
  if(phase!=='offen') return zugang();
  const h=location.hash;
  if(h==='#info') return info();
  if(h==='#form'&&entwurf) return formular();
  if(h.startsWith('#t-')&&finde(h.slice(3))) return ansicht(finde(h.slice(3)));
  if(h){ersetze(location.pathname);kopf()}
  liste(); neuLaden();
}
function liste(){
  gezeigt=fehler;
  const da=items.filter(t=>meins(t)&&(filter==='alle'||(filter==='ausweis')===(t.art==='ausweis')));
  const s=(a,b)=>(a.datum||'9999')+(a.zeit||'99')<(b.datum||'9999')+(b.zeit||'99')?-1:1;
  const akt=da.filter(t=>!alt(t)).sort(s), alte=da.filter(alt).sort((a,b)=>s(b,a));
  const zeile=t=>{const g=t.art==='ausweis', n=t.codes?gruppen(t.codes).length:0;
    const u=(g?[(t.mit||[]).join(', '),t.datum&&'bis '+dKurz(t.datum)]:[t.datum&&dKurz(t.datum)+(t.zeit?', '+t.zeit+' Uhr':''),t.ort]).filter(Boolean).join(' · ')||ART[t.art];
    const r=g||alt(t)?'':t.datum&&relTag(t.datum)||'';
    return `<a class="t ${t.art}${Farbe.spiel(t)?' spiel':''}${alt(t)?' alt':''}" href="#t-${t.id}"${kStil(t)}><div class="sym">${katBild(t)}</div><div><b>${esc(t.titel)}</b><span>${esc(u)}${n>1?' · '+n+(g?' Codes':' Tickets'):''}</span></div><div class="r">${esc(r)}</div></a>`};
  const T=akt.filter(t=>t.art!=='ausweis'), A=akt.filter(t=>t.art==='ausweis').sort((a,b)=>a.titel.localeCompare(b.titel,'de'));
  const block=(n,l)=>l.length?(filter==='alle'?`<h2>${n}</h2>`:'')+`<div class="liste">${l.map(zeile).join('')}</div>`:'';
  $('#main').innerHTML=(fehler&&fehler!=='offline'?`<div class="hinweis" role="alert">${esc(fehler)}</div>`:'')+
    (!roh&&tresor?.v===1?'<div class="hinweis">Ab jetzt ohne Passwort. Dafür bitte noch einmal das bisherige eingeben. Die Tickets bleiben erhalten.<br><button class="btn" id="ums" style="margin-top:10px">Umstellen</button></div>':'')+
    (geteilt.length?'<div class="hinweis">Geteilte Datei wird gelesen …</div>':'')+
    (akt.length?block('Tickets',T)+block('Ausweise',A):`<div class="leer">${alte.length?'Nichts Aktuelles.':'Noch nichts abgelegt.'}<br><button class="btn" id="erst">Hinzufügen</button></div>`)+
    (alte.length?`<details class="alt"><summary>Vergangen und abgelaufen (${alte.length})</summary><div class="liste">${alte.map(zeile).join('')}</div></details>`:'')+
    `<p class="foot" id="stand">${stand()}</p>`;
  $('#erst')&&($('#erst').onclick=neu); $('#ums')&&($('#ums').onclick=()=>{phase='pw';zeichne()});
}
// Barcode und QR-Code derselben Karte stehen untereinander; jede Gruppe ist eine Seite zum Wischen
function gruppen(cs){
  const out=[], lin=c=>Import.linear(c.f), zwei=cs.length===2&&!cs[0].g&&!cs[1].g&&lin(cs[0])!==lin(cs[1]);
  cs.forEach((c,i)=>{const g=zwei?'z':c.g, da=g&&out.find(x=>x.g===g);if(da)da.i.push(i);else out.push({g,i:[i]})});
  for(const x of out) x.i.sort((a,b)=>lin(cs[a])-lin(cs[b]));
  return out.map(x=>x.i);
}
const klasse=c=>/PDF417/i.test(c.f)?'pdf417':Import.linear(c.f)?'breit':'';
function codeHtml(t,i,l=true){const c=t.codes[i];return `<button class="code ${klasse(c)}" data-i="${i}" aria-label="Code groß zeigen"><img alt="${esc(c.f)}" data-c="${i}">${l&&c.l&&c.l!==c.wer?`<small>${esc(c.l)}</small>`:''}${Import.linear(c.f)||(t.art==='ausweis'&&c.t.length<=30)?`<small>${esc(c.t)}</small>`:''}</button>`}
async function male(el,codes,klar){for(const im of el.querySelectorAll('img[data-c]')) try{im.src=await Import.bild(codes[+im.dataset.c],klar);await im.decode();Import.groesse(im)}catch{im.replaceWith('Code lässt sich nicht zeichnen, bitte das Original zeigen.')}}
// alle Tickets derselben Veranstaltung, auch wenn sie in getrennten Einträgen liegen: [{t, i:[Codes]}]
const norm=x=>(x||'').toLowerCase().replace(/[^\p{L}\d]/gu,'');
function karten(t){
  const gl=t.datum&&t.art!=='ausweis'?items.filter(x=>meins(x)&&x.id!==t.id&&x.art===t.art&&x.datum===t.datum&&norm(x.titel)===norm(t.titel)&&(!x.zeit||!t.zeit||x.zeit===t.zeit)&&!x.fertig===!t.fertig).map(Felder.alt):[];
  return [t,...gl].sort((a,b)=>a.id<b.id?-1:1).flatMap(x=>gruppen(x.codes||[]).map(i=>({t:x,i})));
}
const werHtml=(c,klein)=>c.wer?`<div class="wer">${klein?`<span>${ico(I.person,24,2)}${esc(c.wer)}</span>`:esc(c.wer)}</div>`:'';
function blaettern(box,fertig){let z=0;const f=()=>{clearTimeout(z);z=setTimeout(()=>fertig(Math.round(box.scrollLeft/box.clientWidth)),90)};box.addEventListener('scroll',f,{passive:true})}
function ansicht(t){
  const K=karten(t), n=K.length; const mein=k=>k.t.id===t.id&&k.t.codes[k.i[0]].wer===ICH;
  let nr=Math.max(0,K.some(mein)?K.findIndex(mein):K.findIndex(k=>k.t.id===t.id)); // zuerst das eigene Ticket
  $('#main').innerHTML=`<div class="eng"><div class="pass ${t.art}${Farbe.spiel(t)?' spiel':''}"${kStil(t)}><div class="kopf">${Farbe.spiel(t)?Farbe.feld:''}<b>${esc(t.titel)}</b>${t.datum?`<span>${t.art==='ausweis'?'Gültig bis ':''}${dLang(t.datum)}${t.zeit?', '+t.zeit+' Uhr':''}</span>`:''}</div>
    ${n&&t.codes.length?`<div class="codes" id="codes">${K.map((k,x)=>`<div class="seite" data-k="${x}">${werHtml(k.t.codes[k.i[0]],true)}${k.i.map((i,j)=>codeHtml(k.t,i,k.t.art==='ausweis'?j===k.i.length-1||k.t.codes[i].l!==k.t.codes[k.i[k.i.length-1]].l:k.t.codes[i].l!==k.t.codes[k.i[0]].l)).join('')}</div>`).join('')}</div>${n>1?`<div class="punkte" id="zahl"></div>`:''}`:''}
    <div id="unten"></div></div></div>`;
  const da=!!$('#codes'), zahl=()=>{if($('#zahl'))$('#zahl').textContent=nr+1+' / '+n};
  mehr=false; einzelheiten(t,da?K[nr]:null,K); zahl();
  if(da){
    document.querySelectorAll('.seite').forEach(s=>{const k=K[+s.dataset.k];male(s,k.t.codes);s.querySelectorAll('.code').forEach(b=>b.onclick=()=>gross(K,+s.dataset.k,+b.dataset.i))});
    const c=$('#codes'); c.scrollLeft=nr*c.clientWidth;
    // beim Wischen gehören Angaben und Knöpfe immer zum gezeigten Ticket
    blaettern(c,x=>{if(x===nr||!K[x]||!c.isConnected)return;const alt=K[nr].t.id;nr=x;zahl();if(K[x].t.id!==alt){ersetze('#t-'+K[x].t.id);kopf();$('.pass').style.setProperty('--c',kFarbe(K[x].t)||'var(--karte)')}einzelheiten(K[x].t,K[x],K)});
  }
  scrollTo(0,0); wach(da);
}
// Bereich, Reihe und Platz der gezeigten Karte; was am Code steht, geht vor
function sitzVon(t,k,K){
  const o={bereich:t.bereich||'',reihe:t.reihe||'',platz:t.platz||''}, c=k&&t.codes[k.i[0]]; if(!c) return o;
  if(c.l&&c.l!==c.wer){
    const s=t.art==='event'&&/reihe|block|,/i.test(c.l)?Felder.sitz(c.l.split(/,\s*/).map((s,i)=>({s,x:0,y:i*99,h:9}))):{};
    if(s.platz||s.reihe) for(const n in o) o[n]=s[n]||o[n]; else o.platz=c.l.replace(/^(?:Sitz)?Platz\s+(?=\S+$)/i,'');
  }else{ // „14, 15“ bei zwei Karten: der Reihe nach
    const eigene=K.filter(x=>x.t===t), p=o.platz.split(/\s*[,;/+]\s*|\s+und\s+/).filter(Boolean); if(eigene.length>1&&p.length===eigene.length) o.platz=p[eigene.indexOf(k)];
  }
  return o;
}
let mehr=false; // ⓘ aufgeklappt?
function einzelheiten(t,k,K=[]){
  const g=t.art==='ausweis', ev=t.art==='event', f=(l,v,c='')=>v||v===0?`<div class="${c}"><span>${l}</span><b>${esc(v)}</b></div>`:'';
  const frist=ev&&t.datum&&t.dateien?.length?lokal(t.datum):null; frist?.setDate(frist.getDate()+1);
  const wer=k&&t.codes[k.i[0]].wer, zeile=(id,i,n)=>`<button class="zeile" id="${id}">${ico(i)}<span>${esc(n)}</span></button>`;
  const S=sitzVon(t,k,K), P=ev?Plan.teile({ort:t.ort},S):{vorn:'',bild:'',wege:''};
  // sichtbar bleiben Ort, Bereich, Reihe und Platz der gezeigten Karte (Ingos Vorgabe), alles andere steht hinter ⓘ
  const vorn=g?f('Inhaber',(t.mit||[]).join(', '),'ganz')+f(feldName('ausweis','nr'),t.nr,'ganz'):f(ev?'Ort':'Ort / Gate',t.ort,'ganz')+
    (ev?S.bereich||S.reihe||S.platz?`<div class="drei ganz">${f('Bereich',S.bereich)+f('Reihe',S.reihe)+f('Platz',S.platz)}</div>`:'':f('Platz',S.platz,'ganz'));
  const hinten=(g?'':f('Wer kommt mit',(t.mit||[]).join(', '),'ganz'))+(gt(t)?f('Sichtbar für',sieht(t).join(', '),'ganz')+f('Angelegt von',von(t)===ICH?'':von(t),'ganz'):'')+f('Notiz',t.notiz,'ganz txt')+(g?'':f(feldName(t.art,'nr'),t.nr,'ganz')+f('Ticketnummer',t.tnr,'ganz'));
  $('#unten').innerHTML=`<div class="vorn"><div class="felder">${vorn}</div>${P.vorn}<button class="mehr" id="mehr" aria-label="Weitere Angaben" aria-expanded="${mehr}" aria-controls="hinten">${ico(I.info,26)}</button></div>
    <div id="hinten" ${mehr?'':'hidden'}>${P.bild}${P.wege}${hinten?`<div class="felder">${hinten}</div>`:''}
    ${k&&!g?zeile('gib',I.qr,wer&&wer!==ich()?'Ticket an '+wer+' weitergeben':'Dieses Ticket weitergeben'):''}${t.datum&&!g?zeile('kal',I.kal,'In den Kalender'):''}
    ${(t.dateien||[]).map((d,i)=>`<button class="zeile" data-d="${i}">${ico(d.typ.startsWith('image/')?I.kamera:I.datei)}<span>${esc(d.name)}</span></button>`).join('')}
    ${frist?`<p class="note" style="margin:0;padding:0 16px 14px">Original verfügbar bis ${frist.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}</p>`:''}
    ${darf(t)?`<div class="knoepfe" style="padding:14px 16px;border-top:1px solid var(--line)"><button class="btn sec" id="fertig">${t.fertig?'Wieder aktiv':g?'Nicht mehr gültig':'Benutzt'}</button></div>`:''}</div>`;
  $('#mehr').onclick=()=>{mehr=!mehr;$('#hinten').hidden=!mehr;$('#mehr').setAttribute('aria-expanded',mehr);if(mehr)$('#hinten').scrollIntoView({block:'nearest',behavior:'smooth'})};
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>original(t.dateien[+b.dataset.d]));
  $('#gib')&&($('#gib').onclick=()=>weitergeben(t,k)); $('#kal')&&($('#kal').onclick=()=>kalender(t));
  $('#fertig')&&($('#fertig').onclick=()=>{setze({...t,fertig:!t.fertig});if(!t.fertig)zurueck();else zeichne()});
}
/* Mitkommende scannen den QR-Code und sehen nur dieses eine Ticket */
async function weitergeben(t,k){
  const cs=k.i.map(i=>t.codes[i]), geht=cs.filter(c=>!c.img), d=$('#dlg');
  if(!geht.length) return toast('Dieser Code geht nur als Original: Datei unten öffnen und teilen.');
  const u=await Weitergabe.adresse({a:t.art,ti:t.titel,d:t.datum,z:t.zeit,o:t.ort,b:t.bereich,r:t.reihe,p:t.platz,l:cs[0].l,w:cs[0].wer,farbe:t.farbe||(Farbe.hsv(t)?'':localStorage.getItem(FARBE)||''),kat:t.kat,codes:geht}), kurz=u.length<=1300;
  const bild=kurz?await Import.bild({f:'QRCode',t:u,o:'ecLevel=L'}):'';
  d.innerHTML=`<h3>${cs[0].wer?'Ticket für '+esc(cs[0].wer):'Ticket weitergeben'}</h3>${kurz?`<img class="gibqr" alt="QR-Code zum Weitergeben" src="${bild}"><p class="note">Mit der Handykamera scannen. Dann öffnet sich nur dieses Ticket. Das ist nicht der Code für den Einlass.</p>`:'<p class="note">Der Code dieses Tickets ist für einen QR-Code zu lang. Der Link funktioniert.</p>'}<p class="note">Wer den Code oder Link hat, kann das Ticket nutzen.</p><div class="knoepfe"><button class="btn sec" id="gNo">Schließen</button><button class="btn" id="gLink">Link teilen</button></div>`;
  d.onclose=null; d.showModal(); $('#gNo').onclick=()=>d.close();
  $('#gLink').onclick=async()=>{try{if(navigator.share)await navigator.share({title:t.titel,url:u});else{await navigator.clipboard.writeText(u);toast('Link kopiert')}}catch(e){if(e.name!=='AbortError')toast('Teilen ging nicht.')}};
}
/* Kalender: nur als .ics-Datei (Ingos Vorgabe, kein Google Kalender) */
const P2=n=>String(n).padStart(2,'0'), kUtc=x=>x.toISOString().replace(/[-:]|\.\d+/g,''), kTag=x=>`${x.getFullYear()}${P2(x.getMonth()+1)}${P2(x.getDate())}`;
function kDaten(t){
  const a=t.zeit?new Date(t.datum+'T'+t.zeit):lokal(t.datum), b=new Date(a); if(t.zeit)b.setHours(b.getHours()+2);else b.setDate(b.getDate()+1);
  return {von:t.zeit?kUtc(a):kTag(a),bis:t.zeit?kUtc(b):kTag(b),text:[t.mit?.length?'Mit: '+t.mit.join(', '):'',[t.bereich,t.reihe&&'Reihe '+t.reihe,t.platz&&'Platz '+t.platz].filter(Boolean).join(', '),'Tickets in der Tickets-App'].filter(Boolean).join('\n')};
}
function kIcs(t,min){
  const k=kDaten(t), e=x=>String(x).replace(/([\\;,])/g,'\\$1').replace(/\n/g,'\\n'), D=t.zeit?'':';VALUE=DATE';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Familie//Tickets//DE','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+t.id+'@tickets','DTSTAMP:'+kUtc(new Date()),'SUMMARY:'+e(t.titel),`DTSTART${D}:${k.von}`,`DTEND${D}:${k.bis}`,...(t.ort?['LOCATION:'+e(t.ort)]:[]),'DESCRIPTION:'+e(k.text)];
  if(min!=='') L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+e(t.titel),'TRIGGER:-PT'+min+'M','END:VALARM');
  // Zeilen über 75 Byte werden laut Standard umgebrochen
  return [...L,'END:VEVENT','END:VCALENDAR'].map(z=>{let o='',n=0;for(const c of z){const b=new TextEncoder().encode(c).length;if(n+b>73){o+='\r\n ';n=1}o+=c;n+=b}return o}).join('\r\n')+'\r\n';
}
function kalender(t){
  const d=$('#dlg');
  d.innerHTML=`<h3>In den Kalender</h3><p class="note">${esc(t.titel)} · ${dKurz(t.datum)}${t.zeit?', '+t.zeit+' Uhr':''}</p><label for="kErin">Erinnerung</label><select id="kErin"><option value="">Keine</option><option value="60">1 Stunde vorher</option><option value="180" selected>3 Stunden vorher</option><option value="1440">1 Tag vorher</option></select>
    <p class="note" style="margin-top:12px">Die ICS-Datei öffnen und den Kalender auswählen. Titel, Ort und Namen stehen dort unverschlüsselt.</p><div class="knoepfe"><button class="btn sec" id="kNo">Schließen</button><button class="btn" id="kI">ICS-Datei</button></div>`;
  d.onclose=null; d.showModal(); $('#kNo').onclick=()=>d.close();
  $('#kI').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([kIcs(t,$('#kErin').value)],{type:'text/calendar'}));a.href=u;a.download=(dateiname(t.titel)||'Termin')+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);d.close()};
}

/* Vollbild für Code und Original; Bildschirm bleibt an */
let lock=null, wachSoll=false;
async function wach(an){wachSoll=an;try{if(an){if(!lock||lock.released)lock=await navigator.wakeLock?.request('screen');if(!wachSoll){lock?.release();lock=null}}else{lock?.release();lock=null}}catch{}}
let vollUrl='';
function vollZu(){const v=$('#voll');if(v.hidden)return;v.hidden=true;v.innerHTML='';if(vollUrl)URL.revokeObjectURL(vollUrl);vollUrl='';document.body.style.overflow='';if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function vollAuf(html){const v=$('#voll');v.innerHTML=`<button class="ib zu" aria-label="Schließen">${ico(I.x,24,2)}</button>`+html;v.hidden=false;document.body.style.overflow='hidden';history.pushState({t:++tief},'');v.querySelector('.zu').onclick=()=>history.back();v.querySelector('.zu').focus();return v}
function gross(K,x,i){
  // je Ticket dieselbe Art Code wie der angetippte, damit beim Einlass nur gewischt werden muss
  const lin=Import.linear(K[x].t.codes[i].f), W=K.map((k,j)=>j===x?i:k.i.find(n=>Import.linear(k.t.codes[n].f)===lin)??k.i[0]), n=K.length;
  // Helligkeit: Browser lassen sie nicht stellen. Der HDR-Grund (hell.avif, 1000 cd/m²) leuchtet auf HDR-Bildschirmen heller als normales Weiß.
  const v=vollAuf(`<img class="hell" src="hell.avif" alt=""><div class="codes">${K.map((k,j)=>`<div class="seite" data-k="${j}">${werHtml(k.t.codes[W[j]])}${codeHtml(k.t,W[j])}</div>`).join('')}</div>${n>1?`<div class="punkte">${x+1} / ${n}</div>`:''}`), c=v.querySelector('.codes');
  c.querySelectorAll('.seite').forEach(s=>{male(s,K[+s.dataset.k].t.codes,true)}); c.scrollLeft=x*c.clientWidth;
  const p=v.querySelector('.punkte');
  // beim Schließen steht darunter dasselbe Ticket
  if(n>1) c.addEventListener('scroll',()=>{const j=Math.round(c.scrollLeft/c.clientWidth);p.textContent=j+1+' / '+n;const u=$('#codes');if(u)u.scrollLeft=j*u.clientWidth},{passive:true});
  c.querySelectorAll('.code').forEach(b=>b.onclick=()=>history.back());
  v.requestFullscreen?.().then(()=>{c.scrollLeft=Math.round(c.scrollLeft/c.clientWidth)*c.clientWidth}).catch(()=>{});
}
async function original(d){
  try{
    toast('Öffne …'); const b=await anhang(d); $('#toast').hidden=true;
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
const leer=()=>({neu:true,id:Krypto.id(),art:'',titel:'',datum:'',zeit:'',ort:'',bereich:'',reihe:'',platz:'',nr:'',notiz:'',start:'',ziel:'',linie:'',tnr:'',von:ICH,mit:FAMILIE.includes(ich())?[ich()]:[],codes:[],dateien:[],anh:[],raus:[]});
/* Erst alle Scans, Fotos und Dateien sammeln; das Formular öffnet sich nach dem letzten */
let stapel=[], bilder=[], liest=false, neueFassung=false;
/* Was hinzugefügt, aber noch nicht gespeichert ist, liegt verschlüsselt auf dem Gerät. Startet die App dazwischen neu
   (Android räumt Speicher frei, neue Fassung), sind die Fotos beim nächsten Öffnen wieder da. */
/* Je Art die Felder, die auf der Karte stehen sollten. Fehlen sie nach dem Lesen, werden sie markiert; gespeichert werden kann trotzdem. */
const PFLICHT={event:['titel','datum','zeit','ort','platz'],flug:['start','ziel','datum','zeit','linie','nr','tnr'],bahn:['start','ziel','datum','zeit','nr'],ausweis:['titel','nr','datum'],sonst:['titel']};
const NAMEN={event:{titel:'Titel',datum:'Datum',zeit:'Beginn',ort:'Ort',platz:'Platz',nr:'Buchungsnummer'},flug:{datum:'Datum',zeit:'Abflug',nr:'Reservierungscode',linie:'Flugnummer'},bahn:{datum:'Datum',zeit:'Abfahrt',nr:'Auftragsnummer',linie:'Zug'},ausweis:{titel:'Bezeichnung',nr:'Ausweis- oder Mitgliedsnummer',datum:'Gültig bis'}};
const feldName=(art,k)=>NAMEN[art]?.[k]||{titel:'Titel',datum:'Datum',zeit:'Uhrzeit',ort:'Ort / Gate',platz:'Platz',nr:'Buchungsnummer',tnr:'Ticketnummer',start:'Start',ziel:'Ziel'}[k];
const reise=t=>t.art==='flug'||t.art==='bahn';
// Strecke älterer Einträge und aus Wallet-Dateien steht nur im Titel
function zerlege(e){const m=reise(e)&&!e.start&&!e.ziel&&Felder.teile(e.titel);if(m){e.start=m.start;e.ziel=m.ziel;e.linie||=m.linie}}
// Art im Formular geändert: was aus dem Text kam und nicht von Hand geändert wurde, für die neue Art noch einmal suchen
function neuArt(e,art){
  e.art=art; if(!e.z?.length) return; const vor=e.auto||{};
  for(const k in vor) if(e[k]===vor[k]) e[k]='';
  const leer={...e}; Felder.fuelle(e.z,e); e.auto={}; for(const k in {...vor,start:1,ziel:1,linie:1,tnr:1,nr:1,titel:1,datum:1,zeit:1,ort:1,bereich:1,reihe:1,platz:1,notiz:1}) if(e[k]&&!leer[k]) e.auto[k]=e[k];
  inhaber(e);
}
// Steht ein Name aus der Familie auf dem Ausweis, gehört er dieser Person
function inhaber(e){
  if(e.art!=='ausweis'||!e.neu||!e.z?.length||!eltern()) return; const t=e.z.map(s=>s.map(a=>a.s).join(' ')+' '+(s.mrz||'')).join(' '), da=FAMILIE.filter(p=>new RegExp('(?<!\\p{L})'+p+'(?!\\p{L})','iu').test(t)); if(da.length===1&&(e.mit||[]).join()===ich()) e.mit=da;
}
let gemerkt=[], merkKette=Promise.resolve();
function merke(files){
  if(!files.length&&!gemerkt.length) return; gemerkt=files;
  merkKette=merkKette.then(async()=>{
    if(gemerkt!==files||!key) return; if(!files.length) return del('stapel');
    const l=[]; for(const f of files) l.push(f.zu??={name:f.name,typ:f.type,foto:f.foto,b:await Krypto.zu(key,'stapel',new Uint8Array(await f.arrayBuffer()))});
    if(gemerkt===files) await put('stapel',l);
  }).catch(()=>{});
}
async function holeGemerkt(){
  if(geteilt.length||stapel.length||entwurf||liest||gemerkt.length) return; const l=await get('stapel').catch(()=>null); if(!l?.length) return;
  try{const fs=[];for(const zu of l) fs.push(Object.assign(new File([await Krypto.auf(key,'stapel',zu.b)],zu.name,{type:zu.typ}),{foto:zu.foto,zu}));if(stapel.length||entwurf||liest||location.hash||$('#dlg').open) return;stapel=fs;gemerkt=[...fs];sammeln('','Noch nicht gespeichert. Die Art antippen, dann werden sie erneut gelesen.')}catch{await del('stapel')}
}
// neue Fassung zeigen, aber nie, während gelesen, eingegeben, abgeglichen oder ein Ticket gezeigt wird
const neuLaden=()=>{if(neueFassung&&!liest&&!laeuft&&!entwurf&&!location.hash&&!$('#dlg').open&&phase==='offen')location.reload()};
function neu(){stapel=[];if(!liest)merke([]);sammeln()}
function sammeln(err='',hinweis=''){
  const d=$('#dlg'), n=stapel.length; bilder.forEach(URL.revokeObjectURL); bilder=[];
  const vorschau=f=>{if(!f.type.startsWith('image/'))return ico(I.datei);const u=URL.createObjectURL(f);bilder.push(u);return `<img src="${u}" alt="">`};
  d.innerHTML=`<h3>${n?n+(n===1?' Datei':' Dateien'):'Hinzufügen'}</h3>${n?`<div class="stapel">${stapel.map((f,i)=>`<div class="fc"><div class="mini">${vorschau(f)}</div><span>${esc(f.foto?'Foto '+f.foto:f.name)}</span><button class="ib" style="background:none;color:var(--mute)" data-sx="${i}" aria-label="Entfernen">${ico(I.weg,22)}</button></div>`).join('')}</div>`:''}
    ${hinweis?`<p class="note" style="margin:12px 0">${hinweis}</p>`:''}${err?`<p class="err" role="alert">${esc(err)}</p>`:''}<button class="wahl" id="w2">${ico(I.kamera)}<span>${n?'Weiteres Foto':'Foto aufnehmen'}</span></button><button class="wahl" id="w1">${ico(I.datei)}<span>${n?'Weitere Dateien':'PDF, Bild oder Wallet-Datei'}</span></button>${n?'':`<button class="wahl" id="w3">${ico(I.stift)}<span>Von Hand eingeben</span></button>`}
    ${n?`<div class="was"><p id="wasT">Was ist das? Ein Tipp startet das Lesen.</p><div class="arten" role="group" aria-labelledby="wasT">${Object.entries(ART).map(([k,v])=>`<button type="button" class="${k}" data-art="${k}">${v}</button>`).join('')}<button type="button" id="wOk">Automatisch</button></div></div>`:''}
    <div class="knoepfe"><button class="btn sec" id="w0">Abbrechen</button></div>`;
  d.onclose=()=>{bilder.forEach(URL.revokeObjectURL);bilder=[]}; if(!d.open){d.showModal();$('.was button')?.focus({focusVisible:false})}
  $('#w0').onclick=()=>{stapel=[];if(!liest)merke([]);d.close()}; $('#w1').onclick=()=>$('#pick').click(); $('#w2').onclick=()=>$('#cam').click();
  d.querySelectorAll('[data-sx]').forEach(b=>b.onclick=()=>{stapel.splice(+b.dataset.sx,1);merke([...stapel]);sammeln()});
  if(n) d.querySelectorAll('.was button').forEach(b=>b.onclick=()=>{const f=stapel;stapel=[];d.close();hinein(f,b.dataset.art)});
  else $('#w3').onclick=()=>{d.close();entwurf={...leer(),art:filter==='ausweis'?'ausweis':'event'};location.hash='form'};
}
function dazu(files,foto){
  if(!files.length) return;
  if(location.hash==='#form'&&entwurf){merke([...gemerkt,...files]);return hinein(files)} // im offenen Formular direkt ergänzen
  for(const f of files){if(foto)f.foto=Math.max(0,...stapel.map(x=>x.foto||0))+1;stapel.push(f)}
  merke([...stapel]); sammeln();
}
async function hinein(files,art){
  if(!files.length) return;
  // im offenen Formular ergänzen, sonst neuer Eintrag
  const d=entwurf||leer(), form=location.hash==='#form'&&entwurf; if(form) uebernimm(); else if(art) d.art=art; else if(filter==='ausweis') d.art='ausweis'; // in der Rubrik Ausweise hinzugefügt
  toast('Lese '+(files.length>1?files.length+' Dateien':'Datei')+' …'); clearTimeout(tt); liest=true;
  try{
    const vor=d.codes.length, a=await Import.dateien(files,d,s=>{toast(s);clearTimeout(tt)});
    d.anh.push(...a.map(x=>({...x,id:Krypto.id()})));
    const n=d.codes.length-vor; toast(a.ohneText?'Text nicht lesbar, bitte von Hand ergänzen':n?(n===1?'Ein Code erkannt':n+' Codes erkannt')+', Angaben bitte prüfen':'Kein Code erkannt, Angaben bitte prüfen');
    d.gelesen=true; zerlege(d); inhaber(d); entwurf=d; verteile(d); if(location.hash==='#form') zeichne(); else location.hash='form';
  }catch(e){if(form)toast(e.message);else{$('#toast').hidden=true;stapel=files;sammeln(e.message)}} // Scans nicht verlieren
  liest=false;
}
for(const id of ['pick','cam']) $('#'+id).onchange=e=>{const f=[...e.target.files];e.target.value='';dazu(f,id==='cam')};
function uebernimm(){
  const e=entwurf, v=id=>$('#'+id)?.value.trim()??'';
  for(const k of ['titel','datum','zeit','ort','bereich','reihe','platz','nr','tnr','start','ziel','linie','notiz']) if($('#'+k)) e[k]=v(k);
  document.querySelectorAll('[data-l]').forEach(x=>x.dataset.l.split(',').forEach(i=>e.codes[i].l=x.value.trim()));
  document.querySelectorAll('[data-w]').forEach(x=>x.dataset.w.split(',').forEach(i=>e.codes[i].wer=x.value));
  if($('#kalJa')) e.kal=$('#kalJa').checked;
}
// Tickets ohne Person der Reihe nach an Mitkommende ohne Ticket geben; steht der Name schon am Code, gilt er
function verteile(e){
  const G=gruppen(e.codes), mit=e.mit||[];
  for(const c of e.codes) if(c.wer&&!mit.includes(c.wer)) c.wer='';
  const frei=mit.filter(p=>!e.codes.some(c=>c.wer===p));
  const gib=(i,p)=>{i.forEach(n=>e.codes[n].wer=p);frei.splice(frei.indexOf(p),1)}, offen=()=>G.filter(i=>!e.codes[i[0]].wer);
  for(const i of offen()){const p=frei.find(p=>new RegExp('(^|\\s)'+p.split(' ')[0].replace(/[^\p{L}\d]/gu,'.')+'(\\s|$)','iu').test(e.codes[i[0]].l||''));if(p)gib(i,p)}
  for(const i of offen()) if(frei[0]) gib(i,frei[0]);
}
function mitHtml(e){
  const n=gruppen(e.codes).length, m=e.mit||[], gast=m.filter(p=>!FAMILIE.includes(p));
  const g=e.art==='ausweis'; return `<label>${g?'Wem gehört der Ausweis?':'Wer kommt mit?'}</label><div class="arten event familie" role="group" aria-label="Familie">${FAMILIE.map(p=>`<button type="button" data-p="${p}" class="${m.includes(p)?'on':''}" aria-pressed="${m.includes(p)}">${p}</button>`).join('')}</div>
    ${gast.length?`<div class="arten event" style="margin-top:6px">${gast.map(p=>`<button type="button" data-p="${esc(p)}" class="on gast" aria-label="${esc(p)} entfernen">${esc(p)} ✕</button>`).join('')}</div>`:''}
    <div class="gastneu"><input id="gast" placeholder="${g?'Andere Person':'Freunde und Bekannte'}" aria-label="${g?'Name einer anderen Person':'Name von Freunden oder Bekannten'}" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button type="button" class="btn sec" id="gastOk">Dazu</button></div>
    ${!g&&n&&m.length&&n!==m.length?`<p class="note" style="margin:8px 0 0">${n} ${n===1?'Ticket':'Tickets'}, ${m.length} ${m.length===1?'Person':'Personen'}</p>`:''}`;
}
function sichtHtml(e){
  if(!e.neu&&von(e)!==ICH) return `<p class="note" style="margin:14px 0 0">Angelegt von ${esc(von(e))}, sichtbar für: ${esc(sieht(e).join(', '))}</p>`;
  const g=e.art==='ausweis', frage=g?'Wer sieht den Ausweis?':'Wer sieht die Tickets?', T=e.sicht==='teilnehmer', wer=sieht(e).filter(n=>n!==ICH);
  return `<label>${frage}</label><div class="arten event" role="group" aria-label="${frage}">${[['','Ich'],['teilnehmer',g?'Inhaber':'Teilnehmer']].map(([k,n])=>`<button type="button" data-si="${k}" class="${T===!!k?'on':''}" aria-pressed="${T===!!k}">${n}</button>`).join('')}</div>
    ${T?`<p class="note" id="siNote" style="margin:8px 0 0">${wer.length?'Sichtbar für '+esc([ICH,...wer].join(', '))+'.':'Noch niemand aus der Familie ausgewählt, bis dahin nur für '+ICH+' sichtbar.'}</p>`:''}`;
}
function formular(){
  zerlege(entwurf); const e=entwurf, g=e.art==='ausweis', rs=reise(e), F=(id,x)=>inp(id,feldName(e.art,id),x), inp=(id,l,x='')=>`<div class="feld"><label for="${id}">${l}</label><input id="${id}" value="${esc(e[id]??'')}" autocomplete="off" ${x}></div>`;
  $('#main').innerHTML=`<div class="eng"><form class="card ${e.art}" id="f"${kStil(e)} novalidate>
    <div class="arten" role="group" aria-label="Art">${Object.entries(ART).map(([k,n])=>`<button type="button" data-a="${k}" class="${k} ${k===e.art?'on':''}" aria-pressed="${k===e.art}">${n}</button>`).join('')}</div>
    <p class="fehltT" id="fehlt" hidden></p>
    ${rs&&e.titel&&!e.start&&!e.ziel?F('titel'):''}${rs?`<div class="zwei">${F('start')}${F('ziel')}</div>${F('linie')}`:F('titel')}
    ${g?F('nr')+F('datum','type="date"'):`<div class="zwei">${F('datum','type="date"')}${F('zeit','type="time"')}</div>`}
    ${rs?F('nr')+(e.art==='flug'?F('tnr'):''):''}
    ${g?'':inp('ort',e.art==='event'?'Ort':'Ort / Gate')}
    ${g?'':e.art==='event'?`<div class="drei">${inp('bereich','Bereich')}${inp('reihe','Reihe')}${inp('platz','Platz')}</div>`:inp('platz','Platz')}
    ${e.art==='event'?`<label id="lKat">Kategorie</label><div class="kat" role="group" aria-labelledby="lKat">${Object.entries(Farbe.KAT).map(([k,n])=>`<button type="button" data-k="${k}">${katBild(e,k==='allg'?'':k)}<span>${n}</span></button>`).join('')}</div>`:''}
    <button type="button" class="farbknopf" id="tFarbe"><span class="punkt"></span><span>Farbe</span><span class="note">${e.farbe?'eigene':Farbe.hsv(e)?'HSV-Blau':'wie die App'}</span></button>
    <label for="notiz">Notiz</label><textarea id="notiz" rows="3">${esc(e.notiz)}</textarea>
    ${g||rs?'':inp('nr','Buchungsnummer')}
    ${eltern()?mitHtml(e)+sichtHtml(e):''}
    <label>${g?'Codes':'Tickets'}</label>${gruppen(e.codes).map((G,x)=>`<div class="karte">${G.map((i,j)=>{const c=e.codes[i];return `<div class="fc"><div class="bild"><img data-c="${i}" alt=""></div>${j?`<span class="note" style="flex:1;margin:0">Barcode dazu</span>`:`<div style="flex:1"><input data-l="${G}" value="${esc(c.l)}" placeholder="${g?'Bezeichnung':'Platz'}" aria-label="Platz oder Bezeichnung für Ticket ${x+1}" autocomplete="off">${!g&&e.mit?.length?`<select data-w="${G}" aria-label="Person für Ticket ${x+1}"><option value="">Für wen?</option>${e.mit.map(p=>`<option ${p===c.wer?'selected':''}>${esc(p)}</option>`).join('')}</select>`:''}</div>`}<button type="button" class="ib" style="background:none;color:var(--mute)" data-cx="${i}" aria-label="Code entfernen">${ico(I.weg,22)}</button></div>`}).join('')}</div>`).join('')}
    <button type="button" class="btn sec" id="cneu" style="width:100%">Code eintippen</button>
    <label>Originale</label>${[...e.dateien.map((d,i)=>['d'+i,d]),...e.anh.map((d,i)=>['a'+i,d])].map(([k,d])=>`<div class="fc"><span style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(d.name)}</span>${d.typ.startsWith('image/')?`<button type="button" class="zu" data-zu="${k}">${d.ganz?'Ganzes Foto':'Beschneiden'}</button>`:''}<button type="button" class="ib" style="background:none;color:var(--mute)" data-dx="${k}" aria-label="Datei entfernen">${ico(I.weg,22)}</button></div>`).join('')}
    <button type="button" class="btn sec" id="dneu" style="width:100%">Datei hinzufügen</button>
    ${g?'':`<label class="haken"><input type="checkbox" id="kalJa" ${e.kal?'checked':''}><span>Nach dem Speichern in den Kalender eintragen</span></label>`}
    <p class="err" id="fErr" role="alert"></p>
    <div class="knoepfe" style="margin-top:14px">${e.neu?'':'<button type="button" class="btn rot" id="loe">Löschen</button>'}<button class="btn" type="submit">Speichern</button></div></form></div>`;
  male($('#f'),e.codes);
  const neuZ=()=>{uebernimm();const y=scrollY;formular();scrollTo(0,y)};
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{uebernimm();neuArt(e,b.dataset.a);const y=scrollY;formular();scrollTo(0,y)});
  document.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>{uebernimm();e.codes.splice(+b.dataset.cx,1);verteile(e);formular()});
  document.querySelectorAll('[data-dx]').forEach(b=>b.onclick=()=>{uebernimm();const k=b.dataset.dx,i=+k.slice(1);if(k[0]==='a')e.anh.splice(i,1);else e.raus.push(...e.dateien.splice(i,1).map(x=>x.id));formular()});
  const mitNeu=f=>{uebernimm();f(e.mit=[...(e.mit||[])]);verteile(e);const y=scrollY;formular();scrollTo(0,y)};
  document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>mitNeu(m=>{const p=b.dataset.p,i=m.indexOf(p);if(i<0)m.push(p);else m.splice(i,1)}));
  document.querySelectorAll('[data-si]').forEach(b=>b.onclick=()=>{e.sicht=b.dataset.si;neuZ()});
  if($('#gast')){const los=()=>{const p=$('#gast').value.split(',').map(x=>x.replace(/\s+/g,' ').trim().slice(0,40)).filter(Boolean);if(!p.length)return;mitNeu(m=>{for(const x of p)if(!m.includes(x))m.push(x)});$('#gast').focus({preventScroll:true})};$('#gastOk').onclick=los;$('#gast').onkeydown=x=>{if(x.key==='Enter'){x.preventDefault();los()}}}
  // nach dem Lesen zeigen, was noch fehlt; verschwindet beim Ausfüllen
  const fehltZ=()=>{
    if(!e.gelesen) return; const l=PFLICHT[e.art].filter(k=>$('#'+k)&&!$('#'+k).value.trim()&&!(k==='platz'&&e.codes.some(c=>c.l)));
    document.querySelectorAll('#f .feld').forEach(d=>d.classList.toggle('fehlt',l.includes(d.querySelector('input').id)));
    const p=$('#fehlt'); p.hidden=!l.length; p.textContent='Nicht gefunden: '+l.map(k=>feldName(e.art,k)).join(', ')+'. Bitte ergänzen, falls es auf der Karte steht.';
  };
  fehltZ(); $('#f').addEventListener('input',fehltZ);
  // die Kategorie folgt Titel und Ort, bis eine andere angetippt wird
  const katZ=()=>{const j=Farbe.kat({art:e.art,kat:e.kat,titel:$('#titel').value,ort:$('#ort')?.value})||'allg';document.querySelectorAll('.kat [data-k]').forEach(b=>{b.classList.toggle('on',b.dataset.k===j);b.setAttribute('aria-pressed',b.dataset.k===j)})};
  if(e.art==='event'){katZ();$('#titel').addEventListener('input',katZ);$('#ort').addEventListener('input',katZ);
    document.querySelectorAll('.kat [data-k]').forEach(b=>b.onclick=()=>{uebernimm();e.kat=b.dataset.k===(Farbe.erkannt(e)||'allg')?'':b.dataset.k;neuZ()})}
  $('#tFarbe').onclick=()=>farbDialog(e,neuZ);
  /* Fotos: beschneiden oder zurück zum ganzen Bild. Gespeicherte Fotos werden erst beim Speichern ersetzt. */
  document.querySelectorAll('[data-zu]').forEach(b=>b.onclick=async()=>{
    uebernimm(); const k=b.dataset.zu, i=+k.slice(1); b.disabled=true;
    try{
      if(k[0]==='a'&&e.anh[i].ganz) e.anh[i]={...e.anh[i].ganz,id:e.anh[i].id};
      else{
        toast('Beschneide …'); const d=k[0]==='a'?e.anh[i]:e.dateien[i], n=await Import.beschnitten(d,k[0]==='a'?d.bytes:await anhang(d)); if(entwurf!==e) return;
        if(!n){b.disabled=false;return toast('Kein Blattrand gefunden, oder die Codes wären danach nicht mehr lesbar.')}
        toast('Foto beschnitten'); if(k[0]==='a') e.anh[i]={...n,id:d.id}; else{e.dateien.splice(i,1);e.raus.push(d.id);e.anh.push({...n,id:Krypto.id()})}
      }
      neuZ();
    }catch(x){b.disabled=false;toast(x.status===0?'Ohne Netz ist diese Datei noch nicht da.':x.message)}
  });
  $('#dneu').onclick=()=>$('#pick').click(); $('#cneu').onclick=()=>codeTippen(neuZ);
  $('#loe')&&($('#loe').onclick=async()=>{const t=finde(e.id);if(!t||!await frage('Endgültig löschen?',e.titel+(gt(t)?' wird für alle gelöscht, die es sehen.':''),'Löschen'))return;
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
    uebernimm();entwurf.codes.push(c);verteile(entwurf);d.close();formular()};
}
async function speichern(){
  // ein eingetippter, noch nicht bestätigter Name zählt mit
  if($('#gast')?.value.trim()) $('#gastOk').click();
  uebernimm(); const e=entwurf, err=s=>$('#fErr').textContent=s;
  if(reise(e)&&(e.start||e.ziel)){if(!e.start||!e.ziel){err('Bitte Start und Ziel eingeben.');$(e.start?'#ziel':'#start').focus();return} e.titel=Felder.strecke(e)} // die Liste zeigt die Strecke als Titel
  if(!e.titel&&reise(e)){err('Bitte Start und Ziel eingeben.');$('#start').focus();return}
  if(!e.titel) {err('Bitte einen Titel eingeben.');$('#titel').focus();return}
  if(e.art==='ausweis'){e.zeit=e.ort=e.bereich=e.reihe=e.platz='';for(const c of e.codes)delete c.wer}
  else if(e.art!=='event'){e.platz=[e.bereich,e.reihe&&'Reihe '+e.reihe,e.platz].filter(Boolean).join(', ');e.bereich=e.reihe=''}
  const b=$('#f button[type=submit]'); b.disabled=true;
  try{
    e.von=von(e); if(!sieht(e).some(n=>n!==e.von)) e.sicht='';
    for(const a of [...e.anh]){await put('f:'+a.id,await Krypto.zu(key,'dateien/'+a.id+'.enc',a.bytes));up.push(a.id);e.dateien.push({id:a.id,name:a.name,typ:a.typ,gr:a.bytes.length});e.anh=e.anh.filter(x=>x!==a)}
    for(const id of e.raus){weg.push(id);up=up.filter(x=>x!==id);await del('f:'+id)}
    const {neu:n,anh,raus,kal,z,auto,gelesen,...t}=e; for(const k of ['start','ziel','linie','tnr']) if(!t[k]||!reise(t)||k==='tnr'&&t.art!=='flug') delete t[k];
    entwurf=null; merke([]); setze(t); navigator.storage?.persist?.().catch(()=>{});
    if(n){ersetze('#t-'+t.id);zeichne()}else zurueck();
    if(kal&&t.art!=='ausweis'){if(t.datum)kalender(t);else toast('Ohne Datum kein Kalendereintrag.')}
  }catch(x){b.disabled=false;err('Speichern auf dem Gerät ging nicht: '+x.message)}
}

/* ---------- Zugang und Einstellungen ---------- */
// Link aus Family Apps (#ein=): Name, GitHub-Schlüssel und Familienschlüssel in einem. Danach neu laden, weil ICH beim Laden feststeht.
function einLink(s){try{const v=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(/#ein=([\w-]+)/.exec(s)[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));return v.n&&/^(github_pat_|gh[a-z]_)\w{20,}$/.test(v.t)?v:null}catch{return null}}
async function nimmLink(v){
  const n=ich(); if(n&&n!==v.n) throw new Error(`Auf diesem Gerät ist schon ${n} angemeldet.`);
  const raw=v.f&&ausText(v.f); if(raw) await put('neuerRoh',raw);
  localStorage.setItem('einkauf.cfg',JSON.stringify({owner:'ntsv2014',repo:'einkaufsliste-daten',path:'liste.json',name:v.n,token:v.t}));
  localStorage.setItem(LS,JSON.stringify({owner:'ntsv2014',repo:'tickets-daten',token:v.t}));
  if(/^[\w-]{43}$/.test(v.k||'')) localStorage.setItem('ka.kalkey',v.k);
  location.reload();
}
function zugang(){
  const c=cfg||{owner:'ntsv2014',repo:'tickets-daten',token:''}, m=$('#main');
  if(phase==='token'){
    m.innerHTML=`<div class="eng"><div class="card"><h2>Mit Link anmelden</h2><p class="note">Der Link kommt aus Family Apps, dort auf „Tickets“ tippen.</p><button class="btn" id="lp" type="button">Einladungslink einfügen</button><label for="li" style="margin-top:12px">oder hier hineinkopieren</label><input id="li" type="password" autocomplete="off"><p class="err" id="le" role="alert"></p></div><form class="card" id="z"><h2>Ohne Link</h2><p class="note">Am einfachsten: die Einkaufsliste in diesem Browser anmelden und Tickets neu öffnen. Dann geht es von selbst.</p><p class="note">Sonst hier den GitHub-Schlüssel einfügen. Er beginnt mit „github_pat_“ und braucht Zugriff auf „${esc(c.repo)}“ (Contents: Read and write). Der Familienschlüssel ist ein anderer.</p>
      <label for="zt">GitHub-Schlüssel</label><input id="zt" type="password" autocomplete="new-password" placeholder="github_pat_…"><p class="err" role="alert">${esc(fehler)}</p><div class="knoepfe" style="margin-top:14px"><button class="btn">Weiter</button></div></form></div>`;
    const link=async s=>{const v=einLink(s);if(!v){$('#le').textContent=s?'Das ist kein Link aus Family Apps.':'';return}try{await nimmLink(v)}catch(x){$('#le').textContent=x.message}};
    $('#li').oninput=()=>link($('#li').value);
    $('#lp').onclick=async()=>{let s;try{s=await navigator.clipboard.readText()}catch{$('#le').textContent='Kein Zugriff auf die Zwischenablage. Bitte den Link in das Feld kopieren.';return}if(s) link(s);else $('#le').textContent='Die Zwischenablage ist leer.'};
    $('#z').onsubmit=e=>{e.preventDefault();const t=$('#zt').value.replace(/[\s"'„“]/g,'');if(!t)return;
      // verwechselt: Der Familienschlüssel darf nie als GitHub-Schlüssel verschickt werden
      if(ausText(t)){neuerRoh=ausText(t);put('neuerRoh',neuerRoh).catch(()=>{});fehler='Das ist der Familienschlüssel. Er ist gemerkt, jetzt fehlt noch der GitHub-Schlüssel.';return zeichne()}
      if(!/^(github_pat_|gh[a-z]_)\w{20,}$/.test(t)){fehler='Das ist kein GitHub-Schlüssel. Er beginnt mit „github_pat_“.';return zeichne()}
      cfg={owner:c.owner,repo:c.repo,token:t};localStorage.setItem(LS,JSON.stringify(cfg));fehler='';start()};
    return;
  }
  const P={
    neu:eltern()?['Noch keine Tickets. Die App legt einen Familienschlüssel an, mit dem alles verschlüsselt wird. Ein Passwort gibt es nicht.','','Einrichten']:['Die App ist noch nicht eingerichtet. Das machen Ingo oder Barbara auf ihrem Gerät.'],
    pw:ICH!=='Ingo'?['Ingo muss die App zuerst auf dem eigenen Gerät umstellen. Danach hier neu öffnen.']:['Ab jetzt ohne Passwort. Dafür bitte noch einmal das bisherige eingeben. Die Tickets bleiben erhalten.','<label for="p1">Bisheriges Passwort</label><input id="p1" type="password" autocomplete="current-password">','Umstellen'],
    schluessel:['Dieses Gerät braucht einmal den Familienschlüssel. Auf Ingos oder Barbaras Gerät ⓘ und „Weiteres Gerät verbinden“ antippen. Dann den QR-Code mit diesem Gerät scannen oder den Link hier einfügen.','<label for="p1">Link oder Schlüssel</label><input id="p1" type="password" autocomplete="off">','Verbinden']}[phase];
  m.innerHTML=`<div class="eng"><form class="card" id="z">${ich()?`<h2>Tickets von ${ICH}</h2>`:''}<p class="note">${P[0]}</p>${P[1]||''}<p class="err" id="zErr" role="alert">${esc(fehler)}</p><div class="knoepfe" style="margin-top:14px">${key?'<button type="button" class="btn sec" id="zSp">Später</button>':''}${P[2]?`<button class="btn">${P[2]}</button>`:''}</div></form></div>`;
  $('#p1')?.focus(); $('#zSp')&&($('#zSp').onclick=()=>{phase='offen';zeichne()});
  $('#z').onsubmit=async e=>{
    e.preventDefault(); if(!P[2]) return; const b=$('#z .btn:not(.sec)'), w=$('#p1')?.value||''; b.disabled=true; $('#zErr').textContent='';
    try{
      if(phase==='pw') await umstellen(w);
      else if(phase==='neu'){
        const raw=Krypto.unb64(Krypto.neuerSchluessel()), t=await neuerTresor(raw);
        try{await lege(TRESOR,tresorText(t))}catch(x){if([409,422].includes(x.status)) return start();throw x} // inzwischen auf einem anderen Gerät eingerichtet
        await nimm(raw,t);
      }else{
        const raw=ausText(w); if(!raw) throw new Error('Das ist kein Familienschlüssel.'); if(!await passt(raw,tresor)) throw new Error('Dieser Schlüssel passt nicht zu den Tickets.');
        await nimm(raw,tresor);
      }
      const zeigen=phase!=='schluessel'; await oeffne(); if(zeigen) kopieDialog('Fertig, ab jetzt ohne Passwort',KOPIE);
    }catch(x){$('#zErr').textContent=x.message;b.disabled=false}
  };
}
async function oeffne(){
  const b=await get('index'); items=[]; up=await get('up')||[]; weg=await get('weg')||[];
  if(b) try{items=(await Krypto.aufJson(key,INDEX,b)).filter(t=>!t.geteilt)}catch{}
  phase='offen'; fehler=''; zeichne(); abgleich(); teilen(); holeGemerkt();
}
async function start(){
  if(await get('bereich')) await kv('readwrite',s=>s.clear()); // Rest eines persönlichen Bereichs (v7, v8)
  key=await get('key')||null; roh=await get('roh')||null; tresor=await get('tresor')||null;
  // bis v28 ließ sich hier aus Versehen der Familienschlüssel als GitHub-Schlüssel speichern
  if(cfg&&ausText(cfg.token||'')){neuerRoh??=ausText(cfg.token);localStorage.removeItem(LS);cfg=shopKey()?{owner:cfg.owner,repo:cfg.repo,token:shopKey()}:null;if(cfg)localStorage.setItem(LS,JSON.stringify(cfg))}
  if(neuerRoh) await put('neuerRoh',neuerRoh); else neuerRoh=await get('neuerRoh')||null; // Link gescannt, bevor der GitHub-Schlüssel da ist
  if(roh||(key&&!neuerRoh)) return oeffne(); // ein gescannter Schlüssel hilft im Abgleich, falls der eigene nicht passt
  if(!cfg){phase='token';return zeichne()}
  try{
    tresor=(await holeTresor())?.t||null; fehler='';
    if(tresor?.v===2){
      const raw=neuerRoh&&await passt(neuerRoh,tresor)?neuerRoh:await ausKalender(tresor), falsch=neuerRoh&&!raw; neuerRoh=null; await del('neuerRoh');
      if(raw){await nimm(raw,tresor);return oeffne()}
      if(key) return oeffne();
      phase='schluessel'; if(falsch) fehler='Der gescannte Schlüssel passt nicht zu den Tickets.';
    }else phase=tresor?'pw':'neu';
  }catch(e){if(key) return oeffne();phase='token';fehler=e.message}
  zeichne();
}
function info(){
  const th=localStorage.getItem(THEME)||'auto', akt=items.filter(meins);
  $('#main').innerHTML=`<div class="eng"><div class="card"><h2>Design</h2><div class="arten sonst">${[['auto','Automatisch'],['light','Hell'],['dark','Dunkel']].map(([k,n])=>`<button data-th="${k}" class="${k===th?'on':''}" aria-pressed="${k===th}">${n}</button>`).join('')}</div>
      <div class="farbwahl">${RAD}
        <div><p class="note">Tippen oder ziehen: außen kräftig, zur Mitte hin grau.</p><button class="btn sec" id="std">Standard (Rot)</button></div></div></div>
    <div class="card"><h2>Hinzufügen</h2><p class="note" style="margin:0 4px">Mit + oben rechts, oder auf Android direkt aus Mail, Browser und Galerie: „Teilen“ und dann „Tickets“. Alle Tickets einer Veranstaltung nacheinander scannen, dann „Fertig“. Beim Einlass ein Ticket antippen und zur Seite wischen.</p></div>
    ${eltern()&&roh?`<div class="card"><h2>Familie</h2><p class="note" style="margin:0 4px 14px">${tresor?.kal?'Geräte mit dem Kalender-Schlüssel von School Desk verbinden sich von selbst. Alle anderen einmal per QR-Code oder Link.':'Jedes Gerät einmal per QR-Code oder Link verbinden.'}</p><div class="knoepfe unter"><button class="btn sec" id="verb">Weiteres Gerät verbinden</button><button class="btn sec" id="kopie">Familienschlüssel anzeigen</button></div></div>`:''}
    <div class="card"><h2>Sicherheit</h2><p class="note" style="margin:0 4px 14px">Titel, Codes und Originale werden auf dem Gerät mit AES-256 verschlüsselt. Im Repository „${esc(cfg.repo)}“ liegen nur unlesbare Dateien. Den Schlüssel haben nur die Geräte der Familie. Originale von Events werden nach dem Tag nach dem Event gelöscht.</p>
      <div class="knoepfe unter"><button class="btn sec" id="tk">GitHub-Schlüssel ändern</button></div></div>
    <p class="foot">${akt.length} ${akt.length===1?'Eintrag':'Einträge'}${up.length?', '+up.length+' Dateien warten auf Netz':''}<br><br>Erstellt von Ingo mit Claude</p></div>`;
  document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{localStorage.setItem(THEME,b.dataset.th);thema(b.dataset.th);info()});
  farbrad({lies:()=>localStorage.getItem(FARBE),setz:w=>{localStorage.setItem(FARBE,w);thema(localStorage.getItem(THEME)||'auto')},fertig:farbeMerken});
  $('#verb')&&($('#verb').onclick=verbinden); $('#kopie')&&($('#kopie').onclick=()=>kopieDialog('Familienschlüssel',KOPIE));
  $('#tk').onclick=()=>{const d=$('#dlg');d.innerHTML=`<h3>GitHub-Schlüssel</h3><label for="nt">Neuer Schlüssel</label><input id="nt" type="password" autocomplete="off" placeholder="github_pat_…"><div class="knoepfe"><button class="btn sec" id="tNo">Abbrechen</button><button class="btn" id="tOk">Speichern</button></div>`;d.onclose=null;d.showModal();$('#tNo').onclick=()=>d.close();
    $('#tOk').onclick=()=>{const t=$('#nt').value.replace(/[\s"'„“]/g,'');if(!t)return;if(!/^(github_pat_|gh[a-z]_)\w{20,}$/.test(t))return toast(ausText(t)?'Das ist der Familienschlüssel, nicht der GitHub-Schlüssel.':'Ein GitHub-Schlüssel beginnt mit „github_pat_“.');cfg={...cfg,token:t};localStorage.setItem(LS,JSON.stringify(cfg));d.close();zurueck();abgleich()}};
}

const RAD='<div class="frad" id="rad" role="slider" tabindex="0" aria-label="Farbe wählen: Richtung ist der Farbton, Abstand zur Mitte die Kräftigkeit" aria-valuemin="0" aria-valuemax="359"><span class="knob" id="knob"></span></div>';
function farbDialog(e,fertig){
  const d=$('#dlg'), n={art:e.art,kat:e.kat,titel:$('#titel').value.trim()}, sp=Farbe.spiel(n); let w=e.farbe||'';
  const zeig=()=>{$('#fMuster').setAttribute('style',kStil({...n,farbe:w}).slice(8,-1))};
  d.innerHTML=`<h3>Farbe des Tickets</h3><div class="pass${sp?' spiel':''}" id="fMuster"><div class="kopf">${sp?Farbe.feld:''}<b>${esc(n.titel||'Ticket')}</b></div></div><div class="farbwahl mitte">${RAD}</div><button class="btn sec" id="std" style="width:100%;margin-top:14px">${Farbe.hsv(n)?'HSV-Blau':'Wie die App'}</button><div class="knoepfe"><button class="btn sec" id="faNo">Abbrechen</button><button class="btn" id="faOk">Übernehmen</button></div>`;
  d.onclose=()=>{d.innerHTML=''}; d.showModal(); zeig();
  farbrad({lies:()=>w||localStorage.getItem(FARBE),setz:x=>{w=x;zeig()},fertig(){}});
  $('#faNo').onclick=()=>d.close(); $('#faOk').onclick=()=>{e.farbe=w;d.close();fertig()};
}
// o: {lies, setz, fertig}; für die App-Farbe unter ⓘ und für einzelne Tickets
function farbrad(o){
  const rad=$('#rad'), knob=$('#knob');
  const zeig=()=>{const [h=348,k=100]=hs(o.lies()||''),r=k/2,a=h*Math.PI/180;knob.style.left=50+r*Math.sin(a)+'%';knob.style.top=50-r*Math.cos(a)+'%';knob.style.background=`hsl(${h} ${75*k/100}% 32%)`;rad.setAttribute('aria-valuenow',h)};
  const setz=w=>{o.setz(w);zeig()};
  const nimm=e=>{const b=rad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;setz(`hs:${Math.round(Math.atan2(x,-y)*180/Math.PI+360)%360},${Math.min(100,Math.round(Math.hypot(x,y)/(b.width/2)*100))}`)};
  rad.onpointerdown=e=>{zieht=true;rad.setPointerCapture(e.pointerId);nimm(e)};
  rad.onpointermove=e=>{if(zieht)nimm(e)};
  rad.onpointerup=rad.onpointercancel=()=>{if(zieht){zieht=false;o.fertig()}};
  rad.onkeydown=e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key];if(!d)return;e.preventDefault();const [h=348,k=100]=hs(o.lies()||'');setz(`hs:${(h+d+360)%360},${k}`);o.fertig()};
  $('#std').onclick=()=>{setz('');o.fertig()};
  zeig();
}

/* ---------- Von anderen Apps geteilte Dateien ---------- */
async function holeGeteilt(){
  if(!('caches' in window)||!await caches.has('tickets-geteilt')) return;
  const c=await caches.open('tickets-geteilt');
  for(const q of await c.keys()){const r=await c.match(q),b=await r.blob();geteilt.push(new File([b],decodeURIComponent(r.headers.get('x-name')||'Datei'),{type:r.headers.get('content-type')||''}))}
  await caches.delete('tickets-geteilt');
}
function teilen(){if(phase!=='offen'||!geteilt.length)return;const f=geteilt;geteilt=[];entwurf=null;stapel=[];zeichne();dazu(f)}

addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#ein=')){const v=einLink(location.hash);ersetze(location.pathname,0);if(v) nimmLink(v).catch(x=>toast(x.message));return}
  if(location.hash.startsWith('#fs=')){neuerRoh=ausText(location.hash);ersetze(location.pathname,0);if(phase!=='offen') start();else abgleich();return}
  vollZu();if(!location.hash.startsWith('#t-'))wach(false);zeichne()});
// jeder Verlaufseintrag merkt sich seine Tiefe, damit „Zurück“ nie aus der App führt
addEventListener('popstate',()=>{if(history.state?.t==null)ersetze('',tief+1);else tief=history.state.t;vollZu()});
addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(wachSoll)wach(true);if(phase==='offen')abgleich()});
addEventListener('online',()=>{if(phase==='offen')abgleich()});
(async()=>{
  // Familienschlüssel aus dem QR-Code: übernehmen und sofort aus Adresse und Verlauf entfernen
  if(location.hash.startsWith('#fs=')){neuerRoh=ausText(location.hash);ersetze(location.pathname,0)}
  if(location.hash.startsWith('#ein=')){const v=einLink(location.hash);ersetze(location.pathname,0);if(v) try{return await nimmLink(v)}catch(x){toast(x.message)}}
  if(location.search){await holeGeteilt();ersetze(location.pathname,0)}
  else if(location.hash==='#form') ersetze(location.pathname);
  try{await start()}catch(e){$('#main').innerHTML='<div class="leer">Der Speicher dieses Browsers ist gesperrt, etwa im privaten Modus. Die App braucht ihn.</div>'}
})();
if('serviceWorker' in navigator){
  const alteFassung=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  // neue Fassung sofort zeigen, außer es wird gerade etwas eingegeben oder ein Ticket gezeigt
  navigator.serviceWorker.addEventListener('controllerchange',()=>{neueFassung=alteFassung;neuLaden()});
}
}
