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
  async function bild(c,klar){
    if(c.img) return c.img;
    const z=await zxing();
    const r=await z.writeBarcode(c.b?unb64(c.b):c.t,{format:c.f,scale:1,addQuietZones:true,...(c.o?{options:c.o}:{})});
    if(r.error||!r.svg) throw new Error(r.error||'Code nicht darstellbar');
    // der Schreiber setzt keine viewBox; ohne sie würde der Code beim Vergrößern abgeschnitten
    const svg=new DOMParser().parseFromString(r.svg,'image/svg+xml').documentElement;
    if(!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox','0 0 '+parseFloat(svg.getAttribute('width'))+' '+parseFloat(svg.getAttribute('height')));
    if(LINEAR.test(c.f)) svg.setAttribute('preserveAspectRatio','none');
    // ohne weißen Grund, damit im Vollbild der hellere Grund dahinter zu sehen ist
    if(klar) svg.querySelectorAll('rect[fill="#fff"],rect[fill="#FFF"],rect[fill="#ffffff"],rect[fill="#FFFFFF"],rect[fill="white"]').forEach(r=>r.remove());
    svg.setAttribute('shape-rendering','crispEdges');
    return 'data:image/svg+xml;base64,'+b64(new TextEncoder().encode(new XMLSerializer().serializeToString(svg)));
  }
  // Anzeigebreite: 240 px sind auf Handys rund 38 mm samt weißem Rand; dichte Codes (Bahn) bis 300 px, damit die Punkte groß genug bleiben
  const groesse=im=>{if(im.src.startsWith('data:image/svg'))im.style.setProperty('--q',Math.min(300,Math.max(240,im.naturalWidth*4))+'px')};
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
  async function text(canvas,art=''){
    clearTimeout(ocrEnde);
    ocr??=(async()=>{
      if(!window.Tesseract) await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/tesseract.min.js';s.onload=ok;s.onerror=()=>no(new Error('Die Texterkennung konnte nicht geladen werden.'));document.head.append(s)});
      const u=f=>new URL('lib/'+f,document.baseURI).href;
      return Tesseract.createWorker('deu',1,{workerPath:u('tesseract.worker.min.js'),corePath:u('tesseract-core-simd-lstm.wasm.js'),langPath:u('').replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none'});
    })().catch(e=>{ocr=null;throw e});
    const w=await ocr; clearTimeout(ocrEnde);
    const lies=async (c,art,nur='')=>{ // Wörter mit Rahmen, dazu die Neigung der Zeilen
      await w.setParameters({tessedit_pageseg_mode:art,tessedit_char_whitelist:nur});
      const r=await w.recognize(c,{},{blocks:true,text:false}), W=[], N=[];
      for(const b of r.data.blocks||[]) for(const p of b.paragraphs) for(const z of p.lines){
        const g=z.baseline; if(g&&g.x1-g.x0>c.width*.12&&z.confidence>60) N.push([(g.y1-g.y0)/(g.x1-g.x0),g.x1-g.x0]);
        let nach=false; // hinter „Reihe“ oder „Platz“ zählt auch eine unsicher gelesene Zahl
        for(const v of z.words){const t=v.text.trim(), b=/^(?:Reihe|Platz|Sitz|Sitzplatz|Block|Loge)[:.]?$/i.test(t), z=nach&&/^\d{1,3}[A-Z]?$/.test(t); nach=b; if(!(v.confidence>=(b||z?12:35)&&/[\p{L}\d|→➔>–—-]/u.test(t))) continue; const {x0,x1,y0,y1}=v.bbox;W.push({s:v.text.trim(),x:x0,r:x1,y:(y0+y1)/2,h:y1-y0,c:b||z?Math.max(60,v.confidence):v.confidence})}
      }
      return {W,N,gut:W.filter(v=>v.c>70&&/[\p{L}\d]{3}/u.test(v.s)).length};
    };
    try{
      // zweimal lesen: ausgeglichen (Schatten, helle Schrift auf dunklem Grund, kleine Zahlen) und unverändert (große Überschriften)
      let f=await lies(flach(canvas),'3'), o=null; const bild0=canvas;
      // Quer fotografiert? Tesseract liest auch senkrechte Zeilen, aber schlecht; verraten tun es Wörter, die höher als breit sind.
      const lage=x=>{const g=x.W.filter(v=>v.c>70&&/[\p{L}\d]{3}/u.test(v.s)), auf=g.filter(v=>v.s.length<4||v.r-v.x>v.h).length;return {auf,quer:auf<g.length/2,klar:auf>=5&&auf>x.W.length*.4}};
      const erst=lage(f);
      if(!erst.klar){ // auf dem Kopf stehende Schrift ergibt viele unsichere Wörter
        let n=erst.auf+(erst.quer?0:2);
        for(const grad of erst.quer?[270,90,180]:[180,90,270]){const c=dreh(bild0,grad), x=await lies(flach(c),'3'), l=lage(x); if(l.auf>n){n=l.auf;f=x;canvas=c} if(l.klar&&l.auf>8)break}
      }
      // der Bereich mit Text noch einmal, gerade gerückt und formatfüllend, mit größerem Umfeld für große Überschriften
      const k=neigung(f.N), nah=f.W.filter(v=>v.c>70&&v.s.length>1), q=(a,n)=>a.sort((x,y)=>x-y)[Math.round((a.length-1)*n)];
      let e={W:[]};
      if(nah.length>4){
        const h=q(nah.map(v=>v.h),.5), Y=nah.map(v=>v.y-k*(v.x+v.r)/2), x0=Math.max(0,q(nah.map(v=>v.x),.02)-h*3), x1=Math.min(canvas.width,q(nah.map(v=>v.r),.98)+h*8), y0=q(Y,.02)-h*6, y1=q(Y,.98)+h*6;
        const z=Math.min(2,2200/Math.max(x1-x0,y1-y0),Math.max(1,34/h)), c=document.createElement('canvas'), g=c.getContext('2d'); c.width=Math.round((x1-x0)*z); c.height=Math.round((y1-y0)*z);
        g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality='high'; g.setTransform(z,-k*z,0,z,-x0*z,-y0*z); g.drawImage(canvas,0,0);
        e=await lies(flach(c,Math.round(h*z*3)),'3'); e.W=e.W.map(v=>{const x=v.x/z+x0,r=v.r/z+x0;return {...v,x,r,y:v.y/z+y0+k*(x+r)/2,h:v.h/z}});
      }
      o=await lies(canvas,'3');
      const Z=await nachlesen(canvas,zeilen(k,f,e,o),lies);
      if(art==='ausweis'){ // maschinenlesbare Zeilen von Pass und Personalausweis: nur Großbuchstaben, Ziffern und „<“
        await w.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<'});
        Z.mrz=''; for(const c of [canvas,flach(canvas)]){Z.mrz+=(await w.recognize(c,{},{text:true})).data.text+'\n';const m=Felder.mrz(Z.mrz);if(m.nr&&m.datum)break}
      }
      return Z;
    }finally{ocrEnde=setTimeout(()=>{ocr=null;w.terminate()},60000)} // Speicher wieder freigeben
  }
  function dreh(c,grad){
    const o=document.createElement('canvas'); const quer=grad%180; o.width=quer?c.height:c.width; o.height=quer?c.width:c.height; const g=o.getContext('2d');
    g.translate(o.width/2,o.height/2); g.rotate(grad*Math.PI/180); g.drawImage(c,-c.width/2,-c.height/2); return o;
  }
  // Wörter aus allen Durchgängen vereinen (an jeder Stelle das sicherere) und wieder zu Zeilen verbinden
  // mittlere Neigung der Zeilen, lange zählen mehr
  function neigung(N){N=[...N].sort((a,b)=>a[0]-b[0]);const ges=N.reduce((n,x)=>n+x[1],0);let s=0;for(const [n,l] of N){s+=l;if(s>=ges/2)return n}return 0}
  function zeilen(k,f,...mehr){
    const W=[...f.W], decken=(a,b)=>{const w=Math.min(a.r,b.r)-Math.max(a.x,b.x);return w>0&&Math.abs(a.y-b.y)<Math.max(a.h,b.h)*.5&&w>Math.min(a.r-a.x,b.r-b.x)*.4};
    const wert=l=>l.reduce((n,v)=>n+v.c*v.s.length,0)/Math.max(1,l.reduce((n,v)=>n+v.s.length,0));
    for(const v of mehr.flatMap(o=>o.W)){
      const da=W.filter(x=>decken(x,v)); if(!da.length){W.push(v);continue}
      const len=da.reduce((n,x)=>n+x.s.length,0);
      if(v.c>wert(da)+3&&v.s.length>=len*.7||v.s.length>len*1.5&&v.c>60){for(const x of da)W.splice(W.indexOf(x),1);W.push(v)}
    }
    // Neigung herausrechnen, damit nebeneinander Stehendes auf gleicher Höhe liegt
    for(const v of W) v.y-=k*(v.x+v.r)/2;
    return Object.assign(verbinde(W),{k});
  }
  function verbinde(W){
    const wert=l=>l.reduce((n,v)=>n+v.c*v.s.length,0)/Math.max(1,l.reduce((n,v)=>n+v.s.length,0));
    // ein Rahmen um „Reihe C“ kann das C mit umfassen: dann endet „Reihe“ davor
    for(const v of W) if(v.s.length<3) for(const l of W) if(l!==v&&/^(?:Reihe|Platz|Sitz|Block)/i.test(l.s)&&Math.abs(l.y-v.y)<l.h*.5&&v.x>(l.x+l.r)/2&&v.x<l.r) l.r=v.x-2;
    const out=[]; W.sort((a,b)=>a.x-b.x);
    for(const v of W){
      const l=out.filter(l=>{const e=l.w[l.w.length-1],h=Math.max(e.h,v.h);return Math.abs(e.y-v.y)<Math.min(Math.max(Math.min(e.h,v.h),h*.5),h)*.5&&v.x-e.r<h*1.4&&v.x-e.r>-h*.6&&(h<Math.min(e.h,v.h)*1.9||v.s.length<3||e.s.length<3)}).sort((p,q)=>Math.abs(p.w[p.w.length-1].y-v.y)-Math.abs(q.w[q.w.length-1].y-v.y))[0];
      if(l) l.w.push(v); else out.push({w:[v]});
    }
    // Mittlere Höhe der größeren Hälfte: einzelne Kommas oder Kleinbuchstaben verfälschen sonst die Schriftgröße
    for(const l of out) l.w=l.w.filter((v,_,w)=>w.length<2||v.s.length>3||v.h<1.9*Math.max(...w.filter(x=>x!==v).map(x=>x.h))); // Flecken und Kanten neben der Schrift
    return out.map(({w})=>{const hs=w.map(v=>v.h).sort((a,b)=>b-a);return {s:w.map(v=>v.s).join(' '),x:w[0].x,y:w.reduce((n,v)=>n+v.y,0)/w.length,h:hs[Math.floor((hs.length-1)/2)],c:wert(w),w}})
      .filter(l=>l.c>50&&/[\p{L}\d]/u.test(l.s)).sort((a,b)=>Math.abs(a.y-b.y)<Math.min(a.h,b.h)*.4?a.x-b.x:a.y-b.y);
  }
  /* Wichtige Zeilen einzeln und größer nachlesen: Überschrift, Datum und Sitzplatz. Fehlt zu „Reihe“, „Platz“ oder „Block“
     die Angabe, wird gezielt rechts daneben und darunter nach einer Zahl gesucht; einzelne Ziffern übersieht die Texterkennung sonst. */
  async function nachlesen(bild,Z,lies){
    const k=Z.k, alle=()=>Z.flatMap(z=>z.w), rand=Math.min(bild.width,Math.max(0,...alle().map(v=>v.r))+60);
    const stueck=(x,y,b,h,hell,kk=k)=>{ // Ausschnitt, gerade gerückt und so vergrößert, dass die Schrift gut 40 Punkte hoch ist
      const f=Math.max(.6,Math.min(3,hell)), c=document.createElement('canvas'), g=c.getContext('2d'); c.width=Math.max(8,Math.round(b*f)+40); c.height=Math.max(8,Math.round(h*f)+40);
      g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.save(); g.beginPath(); g.rect(20,20,c.width-40,c.height-40); g.clip(); g.imageSmoothingQuality='high'; g.setTransform(f,-kk*f,0,f,20-x*f,20-y*f); g.drawImage(bild,0,0); g.restore();
      // Papier wird weiß, Schrift schwarz; der hellere Rand würde sonst als Rahmen gelesen. Dunkler Grund wird umgekehrt.
      const im=g.getImageData(20,20,c.width-40,c.height-40), p=im.data, v=new Uint8Array(p.length/4); for(let i=0,j=0;j<p.length;i++,j+=4) v[i]=.3*p[j]+.59*p[j+1]+.11*p[j+2];
      const o=[...v].filter((_,i)=>i%7===0).sort((a,b)=>a-b), q=n=>o[Math.floor((o.length-1)*n)], um=q(.5)-q(.02)<q(.98)-q(.5), grund=q(.5), tinte=um?q(.98):q(.02), sp=Math.max(40,Math.abs(grund-tinte))*.8;
      for(let i=0,j=0;j<p.length;i++,j+=4) p[j]=p[j+1]=p[j+2]=Math.max(0,Math.min(255,255-(Math.abs(grund-v[i])*(um===(v[i]>grund)?1:0)-sp*.15)/sp*255));
      g.putImageData(im,20,20); return {c,f};
    };
    const summe=W=>W.reduce((n,v)=>n+Math.max(0,v.c-40)*v.s.replace(/[^\p{L}\d]/gu,'').length**1.5,0); // ganze Wörter zählen mehr als Bruchstücke
    const DATUM=/\d{1,2}\.\s?(?:\d{1,2}\.|\p{L}{3})/u, SITZ=/(?<!\p{L})(?:Reihe|Platz|Sitz|Block|Rang|Loge)(?!\p{L})/iu;
    const gross=[...Z].filter(z=>/\p{L}{2}/u.test(z.s)).sort((a,b)=>b.h-a.h).slice(0,2), kopf=gross.find(z=>/\p{L}{4}/u.test(z.s));
    const unter=kopf&&Z.find(b=>b.y-kopf.y>kopf.h*.6&&b.y-kopf.y<kopf.h*2.2&&Math.abs(b.x-kopf.x)<kopf.h&&/\p{L}{3}/u.test(b.s)&&!gross.includes(b)); if(unter) gross.push(unter); // Untertitel
    for(const z of [...new Set([...gross,...Z.filter(z=>DATUM.test(z.s)).slice(0,2),...(Z.some(z=>SITZ.test(z.s))?Z.filter(z=>SITZ.test(z.s)&&/\d/.test(z.s)).slice(0,2):[...Z].sort((a,b)=>a.s.length-b.s.length).slice(0,8))])]){
      if(!Z.includes(z)) continue;
      let x0=z.x, a=z.w[0]; const kz=gross.includes(z), ende=b=>b.w[b.w.length-1].r; let best=null, h=z.h, bis=rand;
      if(kz){ // schräge Wörter haben zu hohe Rahmen; Bruchstücke derselben Zeile zeigen die wahre Größe und das Ende
        const nah=Z.filter(b=>b!==z&&Math.abs(b.y-z.y)<z.h*.55&&b.h>z.h*.35).sort((p,q)=>p.x-q.x), kette=[z]; let r=ende(z);
        for(const b of [...nah].reverse()) if(b.x<x0&&x0-ende(b)<z.h*2){kette.push(b);x0=b.x;a=b.w[0]}
        for(const b of nah) if(b.x>x0&&!kette.includes(b)&&b.x-r<z.h*2){kette.push(b);r=Math.max(r,ende(b))}
        h=Math.max(z.h*.4,Math.min(z.h,...kette.flatMap(b=>b.w).filter(v=>/\p{L}{3}/u.test(v.s)).map(v=>v.h))); bis=Math.min(rand,r+h*2);
      }
      const x=Math.max(0,x0-h*.6), hoch=kz?1.2:.85;
      for(const dk of kz?[0,.02,-.02,.04,-.04,.06,-.06]:[0]){ // Überschriften auf gewölbtem Papier laufen anders schräg als der Rest
        const y=dk?a.y:z.y, m=X=>y+dk*(X-(a.x+a.r)/2), {c,f}=stueck(x,y-h*hoch-dk*(a.x+a.r)/2,bis-x,h*2*hoch,44/h,k+dk);
        const n=(await lies(c,'7')).W.filter(v=>v.c>=50), band=Z.filter(b=>b.x>x-1&&b.x<bis&&Math.abs(b.y-m((b.x+b.w[b.w.length-1].r)/2))<h*(kz?.75:.45)||b===z), wert=summe(n);
        if(n.length&&wert>summe(band.flatMap(b=>b.w))*1.05&&wert>(best?best.wert*(best.dk?1.02:1.1):0)) best={wert,dk,band,n:n.map(v=>({...v,x:(v.x-20)/f+x,r:(v.r-20)/f+x,y:z.y,h:Math.min(v.h/f,h*1.2)}))};
        if(!dk&&n.length&&n.every(v=>v.c>=90)&&n[n.length-1].r>(bis-x-h*3)*f) break; // schon gerade und vollständig
      }
      if(best) Z=[...Z.filter(b=>!best.band.includes(b)),...verbinde(best.n)];
    }
    // Bei gewölbtem Papier bleiben Bruchstücke der Überschrift knapp darüber oder darunter stehen
    const nur=t=>t.toLowerCase().replace(/[^\p{L}\d]/gu,'');
    Z=Z.filter(b=>!Z.some(z=>z!==b&&z.h>b.h&&Math.abs(z.y-b.y)<z.h&&b.x>z.x&&b.x<z.w[z.w.length-1].r&&nur(z.s).length>nur(b.s).length&&nur(b.s).length>2&&nur(z.s).includes(nur(b.s))));
    // Steht über oder unter der Überschrift eine Lücke von einer Zeile, fehlt dort vielleicht ihr anderer Teil
    const top=[...Z].filter(z=>/\p{L}{3}/u.test(z.s)).sort((a,b)=>b.h-a.h)[0];
    if(top) for(const d of [-1,1]){
      const h=Math.min(top.h,...top.w.filter(v=>v.s.length>2).map(v=>v.h)), y=top.y+d*h*1.2; if(Z.some(b=>b!==top&&Math.abs(b.y-y)<h*.75)) continue;
      const x=Math.max(0,top.x-h*.6), {c,f}=stueck(x,y-h*.8,rand-x,h*1.6,44/h), n=(await lies(c,'7')).W.filter(v=>v.c>=75&&v.h/f>h*.6&&/\p{L}{3}/u.test(v.s));
      if(n.length) Z.push(...verbinde(n.map(v=>({...v,x:(v.x-20)/f+x,r:(v.r-20)/f+x,y,h:v.h/f}))));
    }
    const zahl=/^(?:[A-Z]{0,2}\d{1,4}[A-Z]?|[A-Z]{1,2})$/;
    for(const v of alle().filter(v=>/^(?:Reihe|Platz|Sitz|Sitzplatz|Block)[:.]?$/i.test(v.s)).slice(0,6)){
      const W=alle(), h=v.h, daneben=W.find(b=>b!==v&&Math.abs(b.y-v.y)<h*.6&&b.x>=v.r-2&&b.x-v.r<h*2.5&&/\d|^[A-Z]{1,2}$/.test(b.s));
      const drunter=W.find(b=>b.y-v.y>h*.6&&b.y-v.y<h*3.2&&b.r>v.x-h&&b.x<v.r+h&&/\d|^[A-Z]{1,2}$/.test(b.s)); if(daneben||drunter) continue;
      const recht=W.filter(b=>Math.abs(b.y-v.y)<h*.6&&b.x>v.r).reduce((m,b)=>Math.min(m,b.x),v.r+h*4.5);
      for(const [x,y,b,hh] of [[v.x-h*.7,v.y+h*.65,v.r-v.x+h*1.4,h*1.8],...(recht-v.r>h*.8?[[v.r+h*.1,v.y-h*.9,recht-v.r-h*.2,h*1.8]]:[])]){
        const {c,f}=stueck(x,y,b,hh,40/h); let n=[];
        for(const art of ['7','8']) if(!n.length) n=(await lies(c,art,'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ')).W.filter(q=>q.c>=80&&zahl.test(q.s)&&q.h/f>h*.6);
        if(n.length===1){const q=n[0],qx=(q.x-20)/f+x;Z.push(...verbinde([{...q,x:qx,r:(q.r-20)/f+x,y:(q.y-20)/f+y,h:q.h/f}]));break}
      }
    }
    return verbinde(alle());
  }
  // Helligkeit gegen die Umgebung: gleicht Schatten aus und macht aus heller Schrift auf dunklem Grund dunkle auf hellem
  function flach(q,umfeld){
    const c=document.createElement('canvas'); c.width=q.width; c.height=q.height; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(q,0,0);
    const W=c.width,H=c.height,N=W*H,im=g.getImageData(0,0,W,H),p=im.data,v=new Float32Array(N),R=umfeld||Math.round(Math.max(W,H)/70);
    for(let i=0,j=0;i<N;i++,j+=4) v[i]=.3*p[j]+.59*p[j+1]+.11*p[j+2];
    const t=new Float32Array(N), mittel=a=>{ // gleitender Mittelwert über ein Quadrat
      const o=new Float32Array(N), s=new Float64Array(W); let n=0;
      for(let y=0,b=0;y<H;y++,b+=W){let s=0,n=0;for(let x=0;x<Math.min(R,W);x++){s+=a[b+x];n++}for(let x=0;x<W;x++){if(x+R<W){s+=a[b+x+R];n++}if(x>R){s-=a[b+x-R-1];n--}t[b+x]=s/n}}
      for(let y=0;y<Math.min(R,H);y++){n++;for(let x=0;x<W;x++)s[x]+=t[y*W+x]}
      for(let y=0;y<H;y++){if(y+R<H){n++;const b=(y+R)*W;for(let x=0;x<W;x++)s[x]+=t[b+x]}if(y>R){n--;const b=(y-R-1)*W;for(let x=0;x<W;x++)s[x]-=t[b+x]}for(let x=0,b=y*W;x<W;x++)o[b+x]=s[x]/n}
      return o;
    };
    const m=mittel(v); for(let i=0;i<N;i++) v[i]-=m[i];
    const s2=mittel(v.map(x=>x*x)), s3=mittel(mittel(v.map(x=>x*x*x))); // Streuung und Schiefe: Schrift ist immer die Minderheit der Fläche
    for(let i=0,j=0;i<N;i++,j+=4){const z=(s3[i]>0?-1:1)*v[i]/Math.max(Math.sqrt(s2[i]),9);p[j]=p[j+1]=p[j+2]=z>-.3?255:Math.max(0,300+z*150)}
    g.putImageData(im,0,0); return c;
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
    return {art:'flug',titel:f(30,33)+' → '+f(33,36)+' · '+flug,start:f(30,33),ziel:f(33,36),linie:flug,datum:best.toISOString().slice(0,10),platz:sitz,nr:f(23,30),l:f(2,22).split('/').reverse().join(' ').toLowerCase().replace(/(^|[\s-])\p{L}/gu,x=>x.toUpperCase())};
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
  /* Manche Vereine kürzen den Namen schon in der Wallet-Datei („vs. Bayer 04 Le...“) und lassen den eigenen weg.
     Erst wird in der Datei nach der vollen Fassung gesucht, dann hilft diese Liste. */
  const VEREINE=['Bayer 04 Leverkusen','Borussia Dortmund','Borussia Mönchengladbach','FC Bayern München','RB Leipzig','VfB Stuttgart','Eintracht Frankfurt','SC Freiburg','1. FC Union Berlin','TSG Hoffenheim','SV Werder Bremen','1. FSV Mainz 05','FC Augsburg','1. FC Köln','VfL Wolfsburg','1. FC Heidenheim','FC St. Pauli','Hamburger SV','FC Schalke 04','Hertha BSC','Hannover 96','1. FC Nürnberg','Fortuna Düsseldorf','1. FC Kaiserslautern','SV Darmstadt 98','Karlsruher SC','SC Paderborn 07','SV Elversberg','1. FC Magdeburg','VfL Bochum','Holstein Kiel','Dynamo Dresden','Arminia Bielefeld','Preußen Münster','SpVgg Greuther Fürth','Eintracht Braunschweig'];
  const HEIM=[[/\bhsv\b|hamburger sv/i,'HSV','Volksparkstadion'],[/st\.? ?pauli/i,'FC St. Pauli','Millerntor-Stadion']];
  const ORT=v=>/\p{L}{3}/u.test(v)&&!/\d{1,2}\.\d{1,2}\.\d{2}/.test(v); // ein Datum ist kein Ort
  function paarung(s,alles,heim){
    const kurz=/\s*(?:\.{2,}|…)$/;
    if(kurz.test(s)){
      const a=s.replace(kurz,'').trim(), n=a.toLowerCase(), da=alles.flatMap(x=>x.split('\n')).filter(x=>!kurz.test(x)&&x.length<90&&x.length>a.length&&x.toLowerCase().includes(n)).sort((x,y)=>x.length-y.length)[0];
      const gast=a.replace(/^.*\b(?:vs?\.?|gegen)\s+|^.*\s[-–]\s+/i,''), v=VEREINE.filter(x=>x.toLowerCase().startsWith(gast.toLowerCase()));
      if(da){s=da.replace(/^(?:event|spiel|veranstaltung|partie)\s*:\s*/i,'').trim()} else if(gast.length>4&&v.length===1){s=a.slice(0,a.length-gast.length)+v[0]}
    }
    return heim&&/^(?:vs?\.?|gegen)\s/i.test(s)?heim+' '+s:s;
  }
  async function pkpass(bytes,ziel){
    const z=await entpacke(bytes);
    if(!z.has('pass.json')){let n=0;for(const [k,f] of z)if(/\.pkpass$/i.test(k)){await pkpass(await f(),ziel);n++}if(!n)throw new Error('Das ist keine Wallet-Datei.');return}
    const d={art:ziel.art,titel:'',datum:'',zeit:'',ort:'',bereich:'',reihe:'',platz:'',nr:'',notiz:'',codes:[]};
    const j=JSON.parse(new TextDecoder().decode(await z.get('pass.json')())), tr={};
    const lp=['de','en'].map(x=>[...z.keys()].find(k=>k.toLowerCase()===x+'.lproj/pass.strings')).find(Boolean);
    if(lp){const b=await z.get(lp)(), s=new TextDecoder(b[0]===0xff?'utf-16le':b[0]===0xfe||b[0]===0?'utf-16be':'utf-8').decode(b);for(const m of s.matchAll(/"((?:[^"\\]|\\.)*)"\s*=\s*"((?:[^"\\]|\\.)*)"/g))tr[m[1]]=m[2].replace(/\\n/g,'\n').replace(/\\(.)/g,'$1')}
    const T=x=>x==null?'':String(tr[x]??x).replace(/<[^>]+>/g,'').trim();
    const art=['boardingPass','eventTicket','coupon','storeCard','generic'].find(k=>j[k]), g=j[art]||{}, prim=g.primaryFields||[];
    const F=[...(g.headerFields||[]),...prim,...(g.secondaryFields||[]),...(g.auxiliaryFields||[])].map(f=>({k:(f.key||'').toLowerCase(),l:T(f.label),v:wert(f,T)})).filter(f=>f.v);
    if(!d.art) d.art=art==='boardingPass'?(g.transitType==='PKTransitTypeAir'?'flug':g.transitType==='PKTransitTypeTrain'?'bahn':'sonst'):art==='eventTicket'?'event':art==='storeCard'?'ausweis':'sonst';
    // neuere Karten nennen Haus, Beginn und Plätze eindeutig in „semantics“, am Pass oder an einem Feld
    const sem=Object.assign({},...['headerFields','primaryFields','secondaryFields','auxiliaryFields','backFields'].flatMap(k=>(g[k]||[]).map(f=>f.semantics||{})),j.semantics||{});
    const find=(re,ok=()=>true)=>(F.find(f=>re.test(f.l)&&ok(f))||F.find(f=>re.test(f.k)&&ok(f)))?.v; // die Beschriftung sagt mehr als der interne Name
    if(d.art==='event'){
      const hinten=(g.backFields||[]).map(f=>wert(f,T)), kopf=[T(j.logoText),T(j.organizationName),T(j.description)], h=HEIM.find(x=>[...kopf,String(j.passTypeIdentifier||'')].some(t=>x[0].test(t)))||HEIM.find(x=>x[0].test(T(sem.homeTeamName)));
      const e=(prim[0]&&wert(prim[0],T))||find(/^(?:event|veranstaltung|spiel|partie|begegnung|match|titel|title)\b/i,f=>/\p{L}{3}/u.test(f.v));
      if(sem.homeTeamName&&sem.awayTeamName) d.titel=T(sem.homeTeamName)+' vs. '+T(sem.awayTeamName);
      else if(e){const m=paarung(e,[T(sem.eventName),...kopf,...hinten,...Object.values(tr)],h?.[1]);d.titel=m;if(h&&m!==e&&m.startsWith(h[1]+' ')&&!sem.venueName)d.ort=find(/venue|location|\bort\b|spielort|stadion/i,f=>ORT(f.v))||h[2]}
      else d.titel=T(sem.eventName);
    }
    if(!d.titel) d.titel=art==='boardingPass'&&prim.length>1?prim.slice(0,2).map(f=>wert(f,T)).join(' → '):art==='eventTicket'&&prim[0]?wert(prim[0],T):[T(j.logoText)||T(j.organizationName),art==='coupon'?wert(prim[0]||{},T):''].filter(Boolean).join(' · ')||T(j.description);
    if(d.art==='event'){
      if(!d.ort) d.ort=T(sem.venueName);
      const e=[].concat(sem.seats||[]); if(e.length===1){const q=e[0];d.bereich||=T(q.seatSection);d.reihe||=T(q.seatRow);d.platz||=T(q.seatNumber)}
    }
    const rd=(d.art==='event'&&sem.eventStartDate)||j.relevantDate||j.relevantDates?.[0]?.date||j.relevantDates?.[0]?.startDate, dt=d.art==='ausweis'?j.expirationDate:rd;
    if(dt&&!d.datum){const x=new Date(dt);if(!isNaN(x)){d.datum=x.toLocaleDateString('sv-SE');if(d.art!=='ausweis')d.zeit=x.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}}
    {const s=find(/seat|sitz|platz/i,f=>d.art!=='event'||!/block|bereich|sektor|section|reihe|\brow\b/i.test(f.l))||'';
      if(d.art==='event'){const o=Felder.sitz([{s,x:0,y:0,h:9}]);{const b=F.find(f=>/^block$/i.test(f.l));if(b&&/^[A-Z\d]{1,5}$/.test(b.v))d.bereich||='Block '+b.v} d.bereich||=find(/section|block|bereich|sektor/i,f=>!/reihe|sitz|platz|datum/i.test(f.l))||o.bereich||'';d.reihe||=find(/\brow\b|^row|reihe/i,f=>!/block|sitz|platz/i.test(f.l))||o.reihe||'';d.platz||=o.platz||(/^.*,\s*(\w+)$/.exec(s)?.[1])||s}
      else d.platz||=s} if(d.art==='event') d.ort||=find(/venue|location|\bort\b|spielort|stadion/i,f=>ORT(f.v))||'';
    // was dann noch fehlt (etwa das Datum als reiner Text), aus den beschrifteten Feldern lesen
    Felder.fuelle([F.map((f,i)=>({s:f.l&&!/^\W*$/.test(f.l)?f.l+': '+f.v:f.v,x:0,y:i*40,h:10}))],d);
    d.notiz=[d.notiz,F.filter(f=>![d.titel,d.platz,d.ort,d.bereich.replace(/^Block /,''),d.bereich,d.reihe].includes(f.v)&&!(d.art==='event'&&/^(?:event|veranstaltung|spiel|partie)$/i.test(f.l)&&/\.{2,}$|…$/.test(f.v))&&!(d.datum&&/^\D{0,14}\d{1,2}\.\d{1,2}\.\d{4}(?:\D{1,4}\d{1,2}:\d\d)?(?: Uhr)?$/.test(f.v))).map(f=>(f.l?f.l+': ':'')+f.v).join('\n')].filter(Boolean).join('\n\n');
    const seen=new Set();
    for(const c of j.barcodes?.length?j.barcodes.slice(0,1):[j.barcode]){
      if(!c?.message||seen.has(c.message)) continue; seen.add(c.message);
      const f={PKBarcodeFormatQR:'QRCode',PKBarcodeFormatPDF417:'PDF417',PKBarcodeFormatAztec:'Aztec',PKBarcodeFormatCode128:'Code128'}[c.format]; if(!f) continue;
      let b=null; if(!ascii(c.message)) b=b64(/utf-?8/i.test(c.messageEncoding||'')?new TextEncoder().encode(c.message):Uint8Array.from(c.message,x=>x.charCodeAt(0)&255));
      d.codes.push({f,t:c.message,b,l:T(c.altText)===c.message?'':T(c.altText)});
    }
    // mehrere Karten in einem Eintrag: der Platz gehört zum Code, Gemeinsames legt dateien() zusammen
    if(d.art==='event'&&d.codes.length&&(d.bereich||d.reihe||d.platz)){const o={};for(const k of ['bereich','reihe','platz']){if(d[k])o[k]=d[k];d[k]=''}for(const c of d.codes){c.sitz=o;c.l=''}}
    if(ziel.titel&&ziel.titel===d.titel) d.notiz='';
    const {codes,notiz,...rest}=d; for(const k in rest) if(rest[k]&&!ziel[k]) ziel[k]=rest[k];
    ziel.notiz=[ziel.notiz,notiz].filter(Boolean).join('\n\n'); ziel.codes.push(...codes);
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
  const alsJpg=name=>({name:name.replace(/\.[^.]+$/,'')+'.jpg',typ:'image/jpeg'});
  // Beschnitten wird nur, wenn danach alle Codes des Fotos noch lesbar sind
  async function beschneide(bm,cs){
    try{
      const b=await Zuschnitt.blatt(bm); if(!b) return null; const nur=cs.filter(c=>!c.img); if(!nur.length) return b;
      const n=await createImageBitmap(new Blob([b],{type:'image/jpeg'})), da=await alleCodes([2400,1200],m=>pixel(n,m)); n.close();
      const id=c=>c.f+'|'+(c.b||c.t); return nur.every(c=>da.some(x=>id(x)===id(c)))?b:null;
    }catch{return null}
  }
  // nachträglich aus dem Formular
  async function beschnitten(d,bytes){
    const bm=await createImageBitmap(new Blob([bytes],{type:d.typ})), cs=await alleCodes([2400,1200],m=>pixel(bm,m)), b=await beschneide(bm,cs); bm.close(); return b&&{...alsJpg(d.name),bytes:b,ganz:{name:d.name,typ:d.typ,bytes}};
  }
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
            if(!z.length&&i<=3&&lang===2000){melde('Lese den Text …');try{z=await text(k,d.art)}catch{ohneText=true}}
            k.width=0; return px;
          });
          sitzZu(cs,z);
          seiten.push(z); d.codes.push(...cs);
        }
        p.loadingTask?.destroy?.();
        anh.push({name:f.name,typ:'application/pdf',bytes:b});
      }else if(a==='bild'){
        let bm; try{bm=await createImageBitmap(f)}catch{throw new Error('„'+f.name+'“ lässt sich nicht als Bild öffnen.')}
        const cs=await alleCodes([2400,1200,...(Math.max(bm.width,bm.height)>2600?[5000]:[])],m=>pixel(bm,m)); d.codes.push(...cs); melde('Lese den Text …'); try{const z=await text(fuerText(bm),d.art); seiten.push(z); sitzZu(cs,z)}catch{ohneText=true}
        const kurz=Zuschnitt.istFoto(f.type,bm.width,bm.height)?await beschneide(bm,cs):null; bm.close();
        anh.push(kurz?{...alsJpg(f.name),bytes:kurz,ganz:{name:f.name,typ:f.type||'image/jpeg',bytes:b}}:{name:f.name,typ:f.type||'image/jpeg',bytes:b});
      }else throw new Error('„'+f.name+'“ ist weder PDF noch Bild noch Wallet-Datei.');
    }
    // erneut gelesene Codes nicht doppelt führen, aber die Zuordnung zum Strichcode übernehmen
    const seen=new Map(); d.codes=d.codes.filter(c=>{const k=c.f+'|'+(c.b||c.t),da=seen.get(k);if(da){da.g??=c.g;return false}seen.set(k,c);return true});
    for(const c of d.codes){const k=bordkarte(c.t);if(k){const {l,...r}=k;c.l=c.l||l;for(const x in r)if(!d[x])d[x]=r[x]}}
    if(seiten.some(z=>z.length)){ // merken, was aus dem Text kam: Wird die Art im Formular geändert, liest neuArt() daraus noch einmal
      const vor={...d}; Felder.fuelle(seiten,d); d.z=[...(d.z||[]),...seiten]; d.auto={...d.auto};
      for(const k of ['titel','datum','zeit','ort','bereich','reihe','platz','nr','tnr','start','ziel','linie','notiz']) if(d[k]&&!vor[k]) d.auto[k]=d[k];
    }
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
  return {bild,groesse,dateien,beschnitten,pdfSeiten,linear:f=>LINEAR.test(f)};
})();
