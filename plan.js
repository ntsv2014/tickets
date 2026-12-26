'use strict';
/* Lage der Karte als selbst gezeichnete Skizze, dazu der nächste Eingang des Volksparkstadions.
   Volksparkstadion: 28 Blöcke im Uhrzeigersinn ab der Ecke Nord/Ost, 1–7 Ost, 8 Ecke Süd/Ost, 9–13 Süd, 14 Ecke Süd/West (Gäste),
   15–21 West, 22 Ecke Nord/West, 23–27 Nord, 28 Ecke Nord/Ost; A, B und C sind Unter-, Mittel- und Oberrang. Die vier Eingänge liegen
   an den Ecken. Laut hsv.de gelten alle für alle Gäste, nur bei Risikospielen gehört Süd/West dem Gästebereich (Stand 12/2026). */
const Plan=(()=>{
  const RANG={A:[8,23],B:[25,38],C:[40,54]}, MX=180, MY=107, SX=78, SY=40, z=n=>Math.round(n*10)/10;
  // Fläche eines Blocks zwischen den Abständen a und b vom Spielfeld; oben liegt Ost, rechts Süd
  function flaeche(n,a,b){
    const eck=(cx,cy,w)=>{const p=(r,g)=>[z(MX+cx+r*Math.cos(g)),z(MY+cy+r*Math.sin(g))].join(' '),e=w+Math.PI/2;return `M${p(a,w)}A${a} ${a} 0 0 1 ${p(a,e)}L${p(b,e)}A${b} ${b} 0 0 0 ${p(b,w)}z`};
    const recht=(x1,y1,x2,y2)=>`M${z(MX+x1)} ${z(MY+y1)}H${z(MX+x2)}V${z(MY+y2)}H${z(MX+x1)}z`, u=2*SX/7, v=2*SY/5;
    if(n===8) return eck(SX,-SY,-Math.PI/2); if(n===14) return eck(SX,SY,0); if(n===22) return eck(-SX,SY,Math.PI/2); if(n===28) return eck(-SX,-SY,Math.PI);
    if(n<8) return recht(-SX+(n-1)*u,-SY-b,-SX+n*u,-SY-a); if(n<14) return recht(SX+a,-SY+(n-9)*v,SX+b,-SY+(n-8)*v);
    if(n<22) return recht(SX-(n-14)*u,SY+a,SX-(n-15)*u,SY+b); return recht(-SX-b,SY-(n-22)*v,-SX-a,SY-(n-23)*v);
  }
  const seite=n=>n<8?'Ost':n<15?'Süd':n<22?'West':'Nord', SEITEN={Ost:[1,2,3,4,5,6,7],'Süd':[8,9,10,11,12,13,14],West:[15,16,17,18,19,20,21],Nord:[22,23,24,25,26,27,28]};
  const ECKEN={'Nord/Ost':[-1,-1],'Süd/Ost':[1,-1],'Süd/West':[1,1],'Nord/West':[-1,1]};
  function eingang(n){ // [nächster, zweiter]; in der Mitte einer Tribüne sind beide gleich weit
    const e=n===28?['Nord/Ost','']:n<4?['Nord/Ost','Süd/Ost']:n===4?['Nord/Ost oder Süd/Ost','']:n<8?['Süd/Ost','Nord/Ost']:n===8?['Süd/Ost','']:n<11?['Süd/Ost','Süd/West']:n===11?['Süd/Ost oder Süd/West','']:n<14?['Süd/West','Süd/Ost']:n===14?['Süd/West','']:
      n<18?['Süd/West','Nord/West']:n===18?['Nord/West oder Süd/West','']:n<22?['Nord/West','Süd/West']:n===22?['Nord/West','']:n<25?['Nord/West','Nord/Ost']:n===25?['Nord/West oder Nord/Ost','']:['Nord/Ost','Nord/West'];
    return e;
  }
  const svg=(h,name,x)=>`<svg class="plan" viewBox="0 0 360 ${h}" role="img" aria-label="${name}">${x}</svg>`;
  function stadion(volkspark,n,rang,tribuene,best){
    let vorn='', s='<rect class="rasen" x="118" y="67" width="124" height="80" rx="3"/><path class="linie" d="M180 67v80M118 90h16v34h-16M242 90h-16v34h16"/><circle class="linie" cx="180" cy="107" r="13"/>';
    for(let i=1;i<29;i++) for(const r of volkspark?'ABC':'A') if(!volkspark||i!==4||r!=='B'){ // einen Block 4B gibt es nicht
      const [a,b]=volkspark?RANG[r]:[10,46], an=n?i===n&&(!rang||rang===r):SEITEN[tribuene]?.includes(i);
      const f=`<path class="block${an?' an':''}" d="${flaeche(i,a,b)}"/>`; if(an) vorn+=f; else s+=f} // der Rand des eigenen Blocks liegt obenauf
    s+=vorn;
    const wo=n?seite(n):tribuene, name=volkspark?{Ost:'Ost','Süd':'Süd',West:'West',Nord:'Nord'}:{Ost:'Gegengerade','Süd':'Süd',West:'Haupttribüne',Nord:'Nord'};
    for(const [t,x,y] of [['Ost',180,81],['Süd',224,111],['West',180,142],['Nord',137,111]]) s+=`<text class="${t===wo?'da':''}" x="${x}" y="${y}" text-anchor="middle">${name[t]}</text>`;
    if(volkspark) for(const [e,[x,y]] of Object.entries(ECKEN)) s+=`<text class="tor${best.includes(e)?' da':''}" x="${MX+x*120}" y="${MY+(y<0?-86:95)}" text-anchor="${x<0?'end':'start'}">${e}</text>`;
    return svg(214,n?`Block ${n}${rang} im Stadion`:'Tribüne im Stadion',s);
  }
  function saal(b,reihe){ // Bühne oben, Parkett davor, Ränge dahinter
    const rang=/rang|galerie|balkon|empore/i.test(b), loge=/loge/i.test(b), n=rang?Math.min(3,+(/(\d)\s*\.?\s*(?:ober)?(?:rang|balkon|galerie)/i.exec(b)?.[1]||1)):0;
    const lr=/links/i.test(b)?0:/rechts/i.test(b)?2:/mitte/i.test(b)?1:-1; if(!rang&&!/parkett|sperrsitz/i.test(b)&&!(loge&&(lr===0||lr===2))) return '';
    let s='<path class="buehne" d="M110 8h140l-14 24H124z"/><text x="180" y="24" text-anchor="middle">Bühne</text>', y=44;
    const feld=(x,y,w,h,an)=>s+=`<rect class="block${an?' an':''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`;
    const zone=(name,h,an,max)=>{ // drei Teile; die Reihe erscheint als Linie in der ungefähren Tiefe
      for(let i=0;i<3;i++) feld(72+i*73,y,70,h,an&&(lr<0||lr===i));
      const r=/^\d+$/.test(reihe||'')?+reihe:0; if(an&&r){const t=y+4+(h-8)*Math.min(1,(r-1)/Math.max(max-1,r)), i=Math.max(0,lr);s+=`<path class="reihe" d="M${76+i*73} ${z(t)}H${lr<0?284:138+i*73}"/>`}
      s+=`<text class="${an?'da':''}" x="298" y="${y+h/2+4}">${name}</text>`; y+=h+7};
    if(loge&&!rang){feld(34,44,26,72,lr===0);feld(300,44,26,72,lr===2)}
    zone(loge&&!rang?'':'Parkett',72,!rang&&!loge,20);
    if(rang) for(let i=1;i<=n;i++) zone(/galerie/i.test(b)?'Galerie':/balkon/i.test(b)?'Balkon':/empore/i.test(b)?'Empore':i+'. Rang',26,i===n,6);
    return svg(y,'Lage im Saal',s);
  }
  /* t: {ort, spiel}, S: {bereich, reihe, platz} der gezeigten Karte. Leer, wenn die Angaben für eine Skizze nicht reichen. */
  function html(t,S){
    const o=t.ort||'', b=[S.bereich,S.platz].filter(Boolean).join(' '), rahmen=(bild,text)=>bild?`<figure>${bild}<figcaption>${text}</figcaption></figure>`:'';
    const trib=/nord/i.test(b)?'Nord':/süd/i.test(b)?'Süd':/west|haupttrib/i.test(b)?'West':/\bost|gegengerade/i.test(b)?'Ost':'';
    if(/volkspark/i.test(o)){
      const m=/(?:^|[^\d])0?(\d{1,2})\s?([ABC])(?![a-zäöüß])/i.exec(b)||/block\s*0?(\d{1,2})(?!\d)/i.exec(b), n=m?+m[1]:0, r=(m?.[2]||'').toUpperCase();
      if(n<1||n>28) return trib?rahmen(stadion(true,0,'',trib,''),'Skizze, Tribüne ungefähr'):'';
      const [best,sonst]=eingang(n), gast=t.spiel&&best==='Süd/West'&&sonst?`Bei Risikospielen nur für Gäste, dann ${sonst}`:'';
      return `<div class="eingang"><span>Nächster Eingang</span><b>${best}</b>${gast?`<small>${gast}</small>`:''}</div>`+rahmen(stadion(true,n,r,'',best),'Skizze, nicht maßstäblich');
    }
    if(/millerntor/i.test(o)) return trib?rahmen(stadion(false,0,'',trib,''),'Skizze, Tribüne ungefähr'):'';
    // Arenen und die Elbphilharmonie sind anders gebaut als ein Saal mit Bühne vorn
    if(/arena|stadion|elbphilharmonie|sporthalle|open.?air|waldbühne|stadtpark/i.test(o)) return '';
    return rahmen(saal(S.bereich||'',S.reihe),'Skizze, kein genauer Saalplan');
  }
  return {html,eingang};
})();
