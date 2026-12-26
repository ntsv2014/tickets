'use strict';
/* Farbrechnung für die App und die Ansicht für Mitkommende. h = Farbton 0–359, k = Kräftigkeit 0–100 */
const Farbe=(()=>{
  function rgb(h,s,l){s/=100;l/=100;const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0),f(8),f(4)]}
  const hell=c=>c.map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  // weiße Schrift bleibt lesbar: Gelb und Grün werden dafür dunkler
  function dunkelheit(h,k){let a=34;while(1.05/(hell(rgb(h,75*k/100,a))+.05)<5) a--;return a}
  // Fußballspiele am Titel erkennen: zwei Mannschaften oder ein Wettbewerb. Spiele des HSV sind blau.
  const HSV=/\bHSV\b|hamburger sv\b/i, ANDERES=/handball|basketball|volleyball|hockey|quiz|museum|führung|hsv hamburg/i,
    WETTBEWERB=/fu(?:ß|ss)ball|bundesliga|\bdfb\b|länderspiel|(?:champions|europa|conference|nations) league/i,
    VEREIN=/\b(?:FC|SV|SC|VfB|VfL|VfR|TSG|TSV|FSV|BVB|SpVgg|KSC)\b|st\. ?pauli|bayer 04|borussia|werder|schalke|hertha|eintracht|leipzig|hannover 96|holstein kiel|dynamo|arminia|preußen münster|fortuna/i, GEGEN=/(?:^|\s)(?:vs?\.?|gegen|[-–:])\s/i;
  const spiel=t=>t.art==='event'&&!ANDERES.test(t.titel||'')&&(HSV.test(t.titel)||WETTBEWERB.test(t.titel)||VEREIN.test(t.titel)&&GEGEN.test(t.titel));
  const hsv=t=>spiel(t)&&HSV.test(t.titel);
  const feld='<svg class="platz" viewBox="0 0 200 100" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="#fff" stroke-width="1.2" aria-hidden="true"><path d="M138-60v220M200 18h-22v64h22M200 34h-9v32h9M178 38a14 14 0 0 0 0 24"/><circle cx="138" cy="50" r="24"/><circle cx="138" cy="50" r="1.300" fill="#fff"/></svg>';
  return {spiel,hsv,feld,HSVBLAU:'#1e5cb3',rgb,dunkelheit,karte:(h,k)=>`hsl(${h} ${Math.round(75*k/100)}% ${dunkelheit(h,k)}%)`};
})();
