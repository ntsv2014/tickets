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
    const r=await z.writeBarcode(c.b?unb64(c.b):c.t,{format:c.f,scale:1,addQuietZones:true,...(c.o?{options:c.o}:{})});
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
      // kurze Strichcodes dieser Arten sind meist Fehltreffer in Text oder Grafik
      if(/^(ITF|Codabar)/.test(r.format)&&r.text.length<6||LINEAR.test(r.format)&&r.lineCount<2) continue;
      const c={f:r.format,t:r.text,b:ascii(r.text)&&r.text.length===r.bytes.length?null:b64(r.bytes),l:''}, P=r.position;
      c.p=[(P.topLeft.x+P.bottomRight.x)/2/img.width,(P.topLeft.y+P.bottomRight.y)/2/img.height];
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
  // liest in mehreren Größen, bis QR-Code und Strichcode gefunden sind; gehören beide zusammen, bekommen sie dieselbe Gruppe g
  async function alleCodes(groessen,hole){
    const cs=[];
    for(const m of groessen){
      for(const c of await lies(await hole(m))) if(!cs.some(x=>x.f===c.f&&(x.b||x.t)===(c.b||c.t))) cs.push(c);
      if(cs.some(c=>LINEAR.test(c.f))&&cs.some(c=>!LINEAR.test(c.f))) break;
    }
    const li=cs.filter(c=>LINEAR.test(c.f)), ma=cs.filter(c=>!LINEAR.test(c.f));
    if(li.length&&li.length===ma.length) for(const m of ma){
      const n=li.filter(c=>!c.g).sort((a,b)=>Math.hypot(a.p[0]-m.p[0],a.p[1]-m.p[1])-Math.hypot(b.p[0]-m.p[0],b.p[1]-m.p[1]))[0]; m.g=n.g=Krypto.id();
    }
    for(const c of cs) delete c.p;
    return cs;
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

  // Textzeilen einer PDF-Seite; große Lücken trennen Spalten
  function pdfZeilen(items){
    const w=items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:-i.transform[5],b:i.width,h:Math.hypot(i.transform[2],i.transform[3])||i.height||10})).sort((p,q)=>Math.abs(p.y-q.y)<Math.min(p.h,q.h)*.4?p.x-q.x:p.y-q.y), out=[]; let l=null;
    for(const i of w){
      const lk=l?i.x-(l.x+l.b):0;
      if(l&&Math.abs(i.y-l.y)<Math.min(i.h,l.h)*.4&&lk<l.h*1.0&&lk>-l.h){l.s+=(lk>l.h*.15&&!/\s$/.test(l.s)?' ':'')+i.s;l.b=i.x+i.b-l.x;l.h=Math.max(l.h,i.h)}
      else out.push(l={...i});
    }
    return out.map(z=>({...z,s:z.s.trim()}));
  }
  /* Texterkennung (Tesseract) direkt auf dem Gerät; wird erst geladen, wenn ein Foto oder Scan kommt */
  let ocr=null, ocrEnde=0;
  async function text(canvas){
    clearTimeout(ocrEnde);
    ocr??=(async()=>{
      if(!window.Tesseract) await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/tesseract.min.js';s.onload=ok;s.onerror=()=>no(new Error('Die Texterkennung konnte nicht geladen werden.'));document.head.append(s)});
      const u=f=>new URL('lib/'+f,document.baseURI).href;
      return Tesseract.createWorker('deu',1,{workerPath:u('tesseract.worker.min.js'),corePath:u('tesseract-core-simd-lstm.wasm.js'),langPath:u('').replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none'});
    })().catch(e=>{ocr=null;throw e});
    const w=await ocr, r=await w.recognize(canvas,{},{blocks:true,text:false}), out=[];
    ocrEnde=setTimeout(()=>{ocr=null;w.terminate()},60000); // Speicher wieder freigeben
    for(const b of r.data.blocks||[]) for(const p of b.paragraphs) for(const z of p.lines){
      let l=null;
      for(const v of z.words){
        if(v.confidence<35||!v.text.trim()) continue;
        const {x0,x1,y0,y1}=v.bbox, h=y1-y0;
        if(l&&x0-l.r<l.h*1.4){l.s+=' '+v.text;l.r=x1;l.hs.push(h);l.c.push(v.confidence)} else out.push(l={s:v.text,x:x0,y:(z.bbox.y0+z.bbox.y1)/2,h,r:x1,hs:[h],c:[v.confidence]});
      }
    }
    // Mittlere Höhe der größeren Hälfte: einzelne Kommas oder Kleinbuchstaben verfälschen sonst die Schriftgröße
    return out.map(l=>{const hs=l.hs.sort((a,b)=>b-a);return {s:l.s,x:l.x,y:l.y,h:hs[Math.floor((hs.length-1)/2)],c:l.c.reduce((a,b)=>a+b)/l.c.length}}).filter(l=>l.c>50&&/[\p{L}\d]/u.test(l.s)).sort((a,b)=>Math.abs(a.y-b.y)<Math.min(a.h,b.h)*.4?a.x-b.x:a.y-b.y);
  }
  function fuerText(q){ // Bild in eine Größe bringen, mit der die Texterkennung gut arbeitet
    const m=Math.max(q.width,q.height), s=m>2200?2200/m:m<1300?Math.min(2,1800/m):1, c=document.createElement('canvas');
    c.width=Math.round(q.width*s);c.height=Math.round(q.height*s);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(q,0,0,c.width,c.height);return c;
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
    {const s=find(/seat|sitz|platz/i)||'';
      if(d.art==='event'){const o=Felder.sitz([{s,x:0,y:0,h:9}]);d.bereich||=find(/section|block|bereich|sektor/i)||o.bereich||'';d.reihe||=find(/\brow\b|^row|reihe/i)||o.reihe||'';d.platz||=o.platz||(/^.*,\s*(\w+)$/.exec(s)?.[1])||s}
      else d.platz||=s} if(d.art==='event') d.ort||=find(/venue|location|\bort\b|spielort/i)||'';
    d.notiz=[d.notiz,F.filter(f=>![d.titel,d.platz,d.ort,d.bereich,d.reihe].includes(f.v)).map(f=>(f.l?f.l+': ':'')+f.v).join('\n')].filter(Boolean).join('\n\n');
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
  // eine Karte je Seite oder Foto: ihr Platz gehört zu ihrem Code
  const sitzZu=(cs,z)=>{if(cs.length===1||cs.length===2&&cs[0].g){const o=Felder.sitz(z);if(o.platz||o.reihe||o.bereich)for(const c of cs)c.sitz=o}};
  async function dateien(files,d,melde=()=>{}){
    const anh=[]; const seiten=[]; let ohneText=false;
    for(const f of files){
      const b=new Uint8Array(await f.arrayBuffer()), a=art(f,b);
      if(b.length>20e6) throw new Error('„'+f.name+'“ ist größer als 20 MB.');
      if(a==='pkpass'){await pkpass(b,d);anh.push({name:f.name,typ:'application/vnd.apple.pkpass',bytes:b})}
      else if(a==='pdf'){
        let p; try{p=await oeffnePdf(b)}catch(e){throw new Error(e?.name==='PasswordException'?'„'+f.name+'“ ist mit einem Passwort geschützt.':'„'+f.name+'“ lässt sich nicht öffnen.')}
        for(let i=1;i<=Math.min(p.numPages,20);i++){
          const s=await p.getPage(i), c=await s.getTextContent();
          let z=pdfZeilen(c.items);
          const cs=await alleCodes([2000,3400],async lang=>{
            const k=await seite(s,lang), px=k.getContext('2d').getImageData(0,0,k.width,k.height);
            if(!z.length&&i<=3&&lang===2000){melde('Lese den Text …');try{z=await text(k)}catch{ohneText=true}}
            k.width=0; return px;
          });
          sitzZu(cs,z);
          seiten.push(z); d.codes.push(...cs);
        }
        p.loadingTask?.destroy?.();
        anh.push({name:f.name,typ:'application/pdf',bytes:b});
      }else if(a==='bild'){
        let bm; try{bm=await createImageBitmap(f)}catch{throw new Error('„'+f.name+'“ lässt sich nicht als Bild öffnen.')}
        const cs=await alleCodes([2400,1200,...(Math.max(bm.width,bm.height)>2600?[5000]:[])],m=>pixel(bm,m)); d.codes.push(...cs); melde('Lese den Text …'); try{const z=await text(fuerText(bm)); seiten.push(z); sitzZu(cs,z)}catch{ohneText=true} bm.close();
        anh.push({name:f.name,typ:f.type||'image/jpeg',bytes:b});
      }else throw new Error('„'+f.name+'“ ist weder PDF noch Bild noch Wallet-Datei.');
    }
    // erneut gelesene Codes nicht doppelt führen, aber die Zuordnung zum Strichcode übernehmen
    const seen=new Map(); d.codes=d.codes.filter(c=>{const k=c.f+'|'+(c.b||c.t),da=seen.get(k);if(da){da.g??=c.g;return false}seen.set(k,c);return true});
    for(const c of d.codes){const k=bordkarte(c.t);if(k){const {l,...r}=k;c.l=c.l||l;for(const x in r)if(!d[x])d[x]=r[x]}}
    if(seiten.some(z=>z.length)) Felder.fuelle(seiten,d);
    // was bei allen Karten gleich ist (etwa Block und Reihe), gilt für den Eintrag, der Rest steht beim Code
    const mit=d.codes.filter(c=>c.sitz);
    if(mit.length){
      const gl={}; for(const k of ['bereich','reihe','platz']){const w=mit[0].sitz[k];if(w&&d.art==='event'&&(!d[k]||d[k]===w)&&mit.every(c=>c.sitz[k]===w)){gl[k]=1;if(!d[k])d[k]=w}}
      const eine=d.art!=='event'&&!d.platz&&mit.every(c=>c===mit[0]||c.g&&c.g===mit[0].g); if(eine) d.platz=d.art==='flug'?mit[0].sitz.platz||'':Felder.sitzText({...mit[0].sitz,bereich:''});
      for(const c of mit){if(eine){delete c.sitz;continue} const o={...c.sitz};for(const k in gl)delete o[k];if(!c.l)c.l=Felder.sitzText(o);delete c.sitz}
    }
    d.art||='event';
    d.titel||=((anh.find(a=>a.typ==='application/pdf')?.name||'').replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')).trim();
    anh.ohneText=ohneText; return anh;
  }
  async function pdfSeiten(bytes,ziel){
    const p=await oeffnePdf(bytes), w=Math.min(2400,Math.max(1400,innerWidth*devicePixelRatio*1.6));
    for(let i=1;i<=p.numPages;i++) ziel.append(await seite(await p.getPage(i),w));
  }
  return {bild,dateien,pdfSeiten,linear:f=>LINEAR.test(f)};
})();
