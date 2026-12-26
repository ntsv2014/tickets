'use strict';
// Dateiname ohne Umlaute und Sonderzeichen
const dateiname=s=>s.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
/* Ein einzelnes Ticket als Adresse: gepackt hinter dem #, also ohne Server und ohne Zugang zu den übrigen Daten */
const Weitergabe=(()=>{
  const {b64,unb64}=Krypto, strom=(b,s)=>new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer().then(x=>new Uint8Array(x));
  const FELD=['a','ti','d','z','o','b','r','p','l','w'];
  return {
    async adresse(k){ // {a:Art, ti:Titel, d:Datum, z:Zeit, o:Ort, b:Bereich, r:Reihe, p:Platz, l:Bezeichnung, w:Person, codes}
      const o=[1,...FELD.map(x=>k[x]||''),k.codes.map(c=>c.b?[c.f,c.b,1]:[c.f,c.t]),...(k.farbe||k.kat?[k.farbe||'']:[]),...(k.kat?[k.kat]:[])]; // Farbe und Kategorie kamen später dazu und fehlen in älteren Links
      const p=await strom(new TextEncoder().encode(JSON.stringify(o)),new CompressionStream('deflate-raw'));
      return new URL('gast.html',document.baseURI).href+'#'+b64(p).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    },
    async lies(h){
      const o=JSON.parse(new TextDecoder().decode(await strom(unb64(h.replace(/-/g,'+').replace(/_/g,'/')),new DecompressionStream('deflate-raw'))));
      if(o[0]!==1||!Array.isArray(o[11])) throw new Error('Format');
      const k=Object.fromEntries(FELD.map((x,i)=>[x,String(o[i+1])]));
      k.farbe=/^hs:\d{1,3},\d{1,3}$/.test(o[12]||'')?o[12]:''; k.kat=typeof o[13]==='string'?o[13]:'';
      k.codes=o[11].map(c=>({f:String(c[0]),t:c[2]?'':String(c[1]),b:c[2]?String(c[1]):null})); return k;
    }
  };
})();
