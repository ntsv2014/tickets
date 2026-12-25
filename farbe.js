'use strict';
/* Farbrechnung für die App und die Ansicht für Mitkommende. h = Farbton 0–359, k = Kräftigkeit 0–100 */
const Farbe=(()=>{
  function rgb(h,s,l){s/=100;l/=100;const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0),f(8),f(4)]}
  const hell=c=>c.map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  // weiße Schrift bleibt lesbar: Gelb und Grün werden dafür dunkler
  function dunkelheit(h,k){let a=34;while(1.05/(hell(rgb(h,75*k/100,a))+.05)<5) a--;return a}
  return {rgb,dunkelheit,karte:(h,k)=>`hsl(${h} ${Math.round(75*k/100)}% ${dunkelheit(h,k)}%)`};
})();
