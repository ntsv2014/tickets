'use strict';
/* Import: liest Barcodes und Angaben aus PDF, Bild und Wallet-Datei (.pkpass). Alles läuft auf dem Gerät. */
const Import=(()=>{
  const {b64,unb64}=Krypto;
  let zx=null, pdf=null;
  function zxing(){
    return zx??=new Promise((ok,no)=>{
      const s=document.createElement('script'); s.src='lib/zxing.js';
      s.onload=()=>{ZXingWASM.prepareZXingModule({overrides:{locateFile:p=>new URL('lib/'+p,document.baseURI).href}});ok(ZXingWASM)};
      s.onerror=()=>{zx=null;no(new Error('Der Barcode-Leser konnte nicht geladen werden.'))};
      document.head.append(s);
    });
  }
  async function pdfjs(){
    if(!pdf){const m=await import(new URL('lib/pdf.min.mjs',document.baseURI));m.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.mjs',document.baseURI).href;pdf=m}
    return pdf;
  }
  const oeffnePdf=async bytes=>(await pdfjs()).getDocument({data:bytes.slice(),wasmUrl:new URL('lib/',document.baseURI).href,isEvalSupported:false}).promise;
  const LINEAR=/^(Code|EAN|UPC|ITF|Codabar|DataBar|DX|Telepen|PZN|LOGMARS|ISBN)/i;
  const ascii=s=>/^[\x20-\x7e]*$/.test(s);
  const gleich=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);

  // ein Code als Bild: aus dem Inhalt neu gezeichnet, sonst der Ausschnitt aus dem Original
  async function bild(c){
    if(c.img) return c.img;
    const z=await zxing();
    const r=await z.writeBarcode(c.b?unb64(c.b):c.t,{format:c.f,scale:1,addQuietZones:true});
    if(r.error||!r.svg) throw new Error(r.error||'Code nicht darstellbar');
    // der Schreiber setzt keine viewBox; ohne sie würde der Code beim Vergrößern abgeschnitten
    const svg=new DOMParser().parseFromString(r.svg,'image/svg+xml').documentElement;
    if(!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox','0 0 '+parseFloat(svg.getAttribute('width'))+' '+parseFloat(svg.getAttribute('height')));
    if(LINEAR.test(c.f)) svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('shape-rendering','crispEdges');
    return 'data:image/svg+xml;base64,'+b64(new TextEncoder().encode(new XMLSerializer().serializeToString(svg)));
  }
  function ausschnitt(img,p){
    const xs=['topLeft','topRight','bottomLeft','bottomRight'].map(k=>p[k].x), ys=['topLeft','topRight','bottomLeft','bottomRight'].map(k=>p[k].y);
    const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(Math.max(...ys)-y0,w*.12),m=Math.max(w,h)*.06;
    const src=new OffscreenCanvas(img.width,img.height); src.getContext('2d').putImageData(img,0,0);
    const s=Math.min(1,700/(w+2*m)), c=document.createElement('canvas'); c.width=(w+2*m)*s; c.height=(h+2*m)*s;
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height);
    g.drawImage(src,x0-m,y0-m,w+2*m,h+2*m,0,0,c.width,c.height);
    return c.toDataURL('image/png');
  }
  async function lies(img){
    const z=await zxing(), out=[];
    const rs=await z.readBarcodes(img,{tryHarder:true,tryRotate:true,tryInvert:true,tryDownscale:true,maxNumberOfSymbols:20});
    for(const r of rs){
      if(!r.isValid||!r.bytes.length) continue;
      const c={f:r.format,t:r.text,b:ascii(r.text)&&r.text.length===r.bytes.length?null:b64(r.bytes),l:''};
      // Gegenprobe: der neu gezeichnete Code muss genau denselben Inhalt haben, sonst das Originalbild behalten
      let ok=false;
      try{
        const w=await z.writeBarcode(c.b?r.bytes:c.t,{format:c.f,scale:4});
        const back=w.image&&(await z.readBarcodes(w.image,{tryHarder:true}))[0];
        ok=!!back&&back.symbology===r.symbology&&gleich(back.bytes,r.bytes)&&back.symbologyIdentifier===r.symbologyIdentifier&&back.hasECI===r.hasECI;
      }catch{}
      if(!ok) c.img=ausschnitt(img,r.position);
      out.push(c);
    }
    return out;
  }
  async function pixel(quelle,max){
    const s=Math.min(1,max/Math.max(quelle.width,quelle.height)), c=new OffscreenCanvas(Math.round(quelle.width*s),Math.round(quelle.height*s)), g=c.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(quelle,0,0,c.width,c.height);
    return g.getImageData(0,0,c.width,c.height);
  }
  async function seite(p,lang){
    const v0=p.getViewport({scale:1}), v=p.getViewport({scale:lang/Math.max(v0.width,v0.height)}), c=document.createElement('canvas');
    c.width=v.width; c.height=v.height;
    await p.render({canvas:c,canvasContext:c.getContext('2d'),viewport:v}).promise;
    return c;
  }

  const iso=(j,m,t)=>{const d=new Date(Date.UTC(j,m-1,t));return d.getUTCMonth()===m-1&&d.getUTCDate()===+t?d.toISOString().slice(0,10):''};
  const heute=()=>new Date().toLocaleDateString('sv-SE');
  const MON={jan:1,feb:2,'mär':3,mar:3,mrz:3,apr:4,mai:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dez:12,dec:12};
  function daten(txt){
    const out=[]; let m;
    const add=(j,mo,t)=>{j=+j;if(j<100)j+=2000;const d=j>2000&&j<2100&&mo?iso(j,+mo,+t):'';if(!d)return;
      const z=txt.slice(m.index+m[0].length,m.index+m[0].length+45).match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d|\.\d)/);
      out.push({d,z:z?z[1].padStart(2,'0')+':'+z[2]:'',vor:txt.slice(Math.max(0,m.index-40),m.index)})};
    const r1=/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})\b/g; while(m=r1.exec(txt)) add(m[3],m[2],m[1]);
    const r2=/\b(\d{1,2})\.?\s+(jan|feb|mär|mar|mrz|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zä]*\.?\s+(\d{4})\b/gi; while(m=r2.exec(txt)) add(m[3],MON[m[2].toLowerCase()],m[1]);
    const r3=/\b(20\d\d)-(\d\d)-(\d\d)\b/g; while(m=r3.exec(txt)) add(m[1],m[2],m[3]);
    return out;
  }
  // Vorschläge aus dem Text; der Nutzer sieht und ändert sie vor dem Speichern
  function ausText(txt,d){
    const l=txt.toLowerCase();
    if(!d.art) d.art=/gutschein|geschenkkarte|voucher/.test(l)?'gutschein':/boarding|bordkarte|flugnummer|flight/.test(l)?'flug':/fahrkarte|deutsche bahn|\bice \d|zugbindung|flixtrain/.test(l)?'bahn':'event';
    const ds=daten(txt);
    if(d.art==='gutschein'){
      const g=ds.find(x=>/gültig|einlösbar|bis|valid|expir/i.test(x.vor)&&x.d>=heute()); if(g&&!d.datum) d.datum=g.d;
      const w=txt.match(/(\d{1,4}(?:[.,]\d\d)?)\s?(?:€|EUR|Euro)/i)||txt.match(/(?:€|EUR)\s?(\d{1,4}(?:[.,]\d\d)?)/i); if(w&&d.wert==null) d.wert=d.rest=+w[1].replace(',','.');
      const p=txt.match(/\bPIN\b[^\d\n]{0,12}(\d{3,10})\b/i); if(p&&!d.pin) d.pin=p[1];
    }else if(!d.datum){
      const k=ds.filter(x=>x.d>=heute()), g=k.find(x=>x.z)||k[0]||ds.find(x=>x.z);
      if(g){d.datum=g.d;d.zeit=d.zeit||g.z}
    }
    if(!d.nr){const n=txt.match(/(?:Buchungs(?:nummer|code|nr\.?)|Auftrags(?:nummer|nr\.?)|Bestell(?:nummer|nr\.?)|Ticket(?:nummer|nr\.?)|Gutschein(?:nummer|code|nr\.?)|Booking reference|PNR)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,24})\b/i); if(n&&/\d|^[A-Z]{6}$/.test(n[1])) d.nr=n[1]}
  }
  // Bordkarten-Code nach IATA-Standard (BCBP)
  function bordkarte(t){
    if(!/^M[1-9].{20}[E ]/.test(t)||t.length<58) return null;
    const f=(a,b)=>t.slice(a,b).trim(), tag=+f(44,47), jetzt=new Date();
    if(!/^[A-Z]{3}$/.test(f(30,33))||!/^[A-Z]{3}$/.test(f(33,36))||!(tag>=1&&tag<=366)) return null;
    let best=null; for(const j of [-1,0,1]){const d=new Date(Date.UTC(jetzt.getFullYear()+j,0,tag)); if(!best||Math.abs(d-jetzt)<Math.abs(best-jetzt)) best=d}
    const flug=f(36,39)+' '+f(39,44).replace(/^0+/,''), sitz=f(48,52).replace(/^0+/,'');
    return {art:'flug',titel:f(30,33)+' → '+f(33,36)+' · '+flug,datum:best.toISOString().slice(0,10),platz:sitz,nr:f(23,30),l:f(2,22).split('/').reverse().join(' ').toLowerCase().replace(/(^|[\s-])\p{L}/gu,x=>x.toUpperCase())};
  }

  async function entpacke(b){
    const v=new DataView(b.buffer,b.byteOffset,b.byteLength), out=new Map(); let e=b.length-22;
    while(e>=0&&v.getUint32(e,true)!==0x06054b50) e--;
    if(e<0) throw new Error('Die Wallet-Datei ist beschädigt.');
    let p=v.getUint32(e+16,true);
    for(let n=v.getUint16(e+10,true);n--;){
      const art=v.getUint16(p+10,true),gr=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),kl=v.getUint16(p+32,true),o=v.getUint32(p+42,true);
      const name=new TextDecoder().decode(b.subarray(p+46,p+46+nl)), s=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true), roh=b.subarray(s,s+gr);
      out.set(name,async()=>art===0?roh:new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
      p+=46+nl+xl+kl;
    }
    return out;
  }
  async function pkpass(bytes,d){
    const z=await entpacke(bytes);
    if(!z.has('pass.json')){let n=0;for(const [k,f] of z)if(/\.pkpass$/i.test(k)){await pkpass(await f(),d);n++}if(!n)throw new Error('Das ist keine Wallet-Datei.');return}
    const j=JSON.parse(new TextDecoder().decode(await z.get('pass.json')())), tr={};
    const lp=['de','en'].map(x=>[...z.keys()].find(k=>k.toLowerCase()===x+'.lproj/pass.strings')).find(Boolean);
    if(lp){const b=await z.get(lp)(), s=new TextDecoder(b[0]===0xff?'utf-16le':b[0]===0xfe||b[0]===0?'utf-16be':'utf-8').decode(b);for(const m of s.matchAll(/"((?:[^"\\]|\\.)*)"\s*=\s*"((?:[^"\\]|\\.)*)"/g))tr[m[1]]=m[2].replace(/\\n/g,'\n').replace(/\\(.)/g,'$1')}
    const T=x=>x==null?'':String(tr[x]??x).replace(/<[^>]+>/g,'').trim();
    const art=['boardingPass','eventTicket','coupon','storeCard','generic'].find(k=>j[k]), g=j[art]||{}, prim=g.primaryFields||[];
    const F=[...(g.headerFields||[]),...prim,...(g.secondaryFields||[]),...(g.auxiliaryFields||[])].map(f=>({k:(f.key||'').toLowerCase(),l:T(f.label),v:wert(f,T)})).filter(f=>f.v);
    if(!d.art) d.art=art==='boardingPass'?(g.transitType==='PKTransitTypeAir'?'flug':g.transitType==='PKTransitTypeTrain'?'bahn':'sonst'):art==='eventTicket'?'event':art==='coupon'||art==='storeCard'?'gutschein':'sonst';
    if(!d.titel) d.titel=art==='boardingPass'&&prim.length>1?prim.slice(0,2).map(f=>wert(f,T)).join(' → '):art==='eventTicket'&&prim[0]?wert(prim[0],T):[T(j.logoText)||T(j.organizationName),art==='coupon'?wert(prim[0]||{},T):''].filter(Boolean).join(' · ')||T(j.description);
    const rd=j.relevantDate||j.relevantDates?.[0]?.date||j.relevantDates?.[0]?.startDate, dt=d.art==='gutschein'?j.expirationDate:rd;
    if(dt&&!d.datum){const x=new Date(dt);if(!isNaN(x)){d.datum=x.toLocaleDateString('sv-SE');if(d.art!=='gutschein')d.zeit=x.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}}
    const find=re=>F.find(f=>re.test(f.k)||re.test(f.l))?.v;
    d.platz||=find(/seat|sitz|platz/i)||''; if(d.art==='event') d.ort||=find(/venue|location|\bort\b|spielort/i)||'';
    d.notiz=[d.notiz,F.filter(f=>![d.titel,d.platz,d.ort].includes(f.v)).map(f=>(f.l?f.l+': ':'')+f.v).join('\n')].filter(Boolean).join('\n\n');
    const seen=new Set();
    for(const c of j.barcodes?.length?j.barcodes.slice(0,1):[j.barcode]){
      if(!c?.message||seen.has(c.message)) continue; seen.add(c.message);
      const f={PKBarcodeFormatQR:'QRCode',PKBarcodeFormatPDF417:'PDF417',PKBarcodeFormatAztec:'Aztec',PKBarcodeFormatCode128:'Code128'}[c.format]; if(!f) continue;
      let b=null; if(!ascii(c.message)) b=b64(/utf-?8/i.test(c.messageEncoding||'')?new TextEncoder().encode(c.message):Uint8Array.from(c.message,x=>x.charCodeAt(0)&255));
      d.codes.push({f,t:c.message,b,l:T(c.altText)===c.message?'':T(c.altText)});
    }
  }
  function wert(f,T){
    const v=f.value; if(v==null) return '';
    if(f.currencyCode&&!isNaN(v)) return new Intl.NumberFormat('de-DE',{style:'currency',currency:f.currencyCode}).format(v);
    if((f.dateStyle||f.timeStyle)&&!isNaN(new Date(v))) return new Date(v).toLocaleString('de-DE',{...(f.dateStyle!=='PKDateStyleNone'&&f.dateStyle?{day:'2-digit',month:'2-digit',year:'numeric'}:{}),...(f.timeStyle&&f.timeStyle!=='PKDateStyleNone'?{hour:'2-digit',minute:'2-digit'}:{})});
    return T(v);
  }
  const art=(f,b)=>b[0]===0x25&&b[1]===0x50?'pdf':b[0]===0x50&&b[1]===0x4b?'pkpass':/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name)?'bild':'';

  // liest Dateien in den Entwurf d: {codes, art, titel, datum, …}; gibt [{name,typ,bytes}] zum Ablegen zurück
  async function dateien(files,d){
    const anh=[]; let text='', gross='';
    for(const f of files){
      const b=new Uint8Array(await f.arrayBuffer()), a=art(f,b);
      if(b.length>20e6) throw new Error('„'+f.name+'“ ist größer als 20 MB.');
      if(a==='pkpass'){await pkpass(b,d);anh.push({name:f.name,typ:'application/vnd.apple.pkpass',bytes:b})}
      else if(a==='pdf'){
        let p; try{p=await oeffnePdf(b)}catch(e){throw new Error(e?.name==='PasswordException'?'„'+f.name+'“ ist mit einem Passwort geschützt.':'„'+f.name+'“ lässt sich nicht öffnen.')}
        for(let i=1;i<=Math.min(p.numPages,20);i++){
          const s=await p.getPage(i), c=await s.getTextContent();
          text+=c.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('')+'\n';
          if(i===1){const its=c.items.filter(x=>x.str.trim().length>3&&/\p{L}{3}/u.test(x.str)).sort((x,y)=>y.height-x.height);if(its[0]){const h=its[0].height;gross=its.filter(x=>x.height>=h*.95).slice(0,3).map(x=>x.str.trim()).join(' ')}}
          let cs=[]; for(const lang of [2000,3400]){const k=await seite(s,lang);cs=await lies(k.getContext('2d').getImageData(0,0,k.width,k.height));k.width=0;if(cs.length)break}
          d.codes.push(...cs);
        }
        p.loadingTask?.destroy?.();
        anh.push({name:f.name,typ:'application/pdf',bytes:b});
      }else if(a==='bild'){
        let bm; try{bm=await createImageBitmap(f)}catch{throw new Error('„'+f.name+'“ lässt sich nicht als Bild öffnen.')}
        let cs=[]; for(const m of [2400,1200,5000]){cs=await lies(await pixel(bm,m));if(cs.length)break}
        d.codes.push(...cs); bm.close();
        anh.push({name:f.name,typ:f.type||'image/jpeg',bytes:b});
      }else throw new Error('„'+f.name+'“ ist weder PDF noch Bild noch Wallet-Datei.');
    }
    const seen=new Set(); d.codes=d.codes.filter(c=>{const k=c.f+'|'+(c.b||c.t);return seen.has(k)?false:seen.add(k)});
    for(const c of d.codes){const k=bordkarte(c.t);if(k){const {l,...r}=k;c.l=c.l||l;for(const x in r)if(!d[x])d[x]=r[x]}}
    if(text) ausText(text,d);
    d.art||='event';
    d.titel||=(gross.length>3&&gross.length<=70?gross:(anh.find(a=>a.typ==='application/pdf')?.name||'').replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')).trim();
    return anh;
  }
  async function pdfSeiten(bytes,ziel){
    const p=await oeffnePdf(bytes), w=Math.min(2400,Math.max(1400,innerWidth*devicePixelRatio*1.6));
    for(let i=1;i<=p.numPages;i++) ziel.append(await seite(await p.getPage(i),w));
  }
  return {bild,dateien,pdfSeiten,linear:f=>LINEAR.test(f)};
})();
