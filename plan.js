'use strict';
/* Lage der Karte als selbst gezeichnete Skizze, dazu der nächste Eingang des Volksparkstadions.
   Volksparkstadion: 28 Blöcke im Uhrzeigersinn ab der Ecke Nord/Ost, 1–7 Ost, 8 Ecke Süd/Ost, 9–13 Süd, 14 Ecke Süd/West (Gäste),
   15–21 West, 22 Ecke Nord/West, 23–27 Nord, 28 Ecke Nord/Ost; A, B und C sind Unter-, Mittel- und Oberrang. Die vier Eingänge liegen
   an den Ecken. Laut hsv.de gelten alle für alle Gäste, bei Risikospielen gehört Süd/West nur dem Gästebereich (Stand 12/2026).
   Gerechnet wird ab dem Fahrradparkplatz zwischen Parkplatz Weiß und Gelb (Ingos Angabe). Wege aus OpenStreetMap (ODbL, 12/2026), ungefähr:
   Nord/Ost 200 m, Nord/West 440 m, Süd/Ost 490 m, Süd/West 750 m, dazu der Weg im Umlauf (zwischen zwei Ecken rund 230 m, im Gedränge
   mit 1,3 gewichtet). Süd/West lohnt sich deshalb nur für den Gästeblock 14, ein Risikospiel ändert an der Empfehlung nichts. */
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
  const RAD='<circle cx="6" cy="16" r="4.500"/><circle cx="22" cy="16" r="4.500"/><path d="M6 16l4.500-8h8L14 16H6M10.500 8 14 16M18.500 8 22 16M17.300 4.500h2.700M18.500 8l-1.200-3.500M8.500 6h4"/>';
  const eingang=n=>n===14?'Süd/West':n>14&&n<24?'Nord/West':n>7&&n<14?'Süd/Ost':'Nord/Ost';
  /* Weg außen um das Stadion zum Eingang, innen im Umlauf zum Block. s läuft im Uhrzeigersinn ab der Mitte der Osttribüne (oben),
     gerechnet in Vierteln: k ganze Seiten und Ecken plus Anteil, damit außen und innen dieselbe Stelle denselben Wert hat. */
  function punkt(s,r){ // 0–8: Seite Ost ab Mitte, Ecke, Süd, Ecke, West, Ecke, Nord, Ecke, Ost bis Mitte
    s=(s%8+8)%8; const bogen=(cx,cy,w,a)=>[MX+cx+r*Math.cos(w+a*Math.PI/2),MY+cy+r*Math.sin(w+a*Math.PI/2)];
    if(s<.5) return [MX+2*s*SX,MY-SY-r]; if(s<1.5) return bogen(SX,-SY,-Math.PI/2,s-.5); if(s<2.5) return [MX+SX+r,MY-SY+(s-1.5)*2*SY]; if(s<3.5) return bogen(SX,SY,0,s-2.5);
    if(s<4.5) return [MX+SX-(s-3.5)*2*SX,MY+SY+r]; if(s<5.5) return bogen(-SX,SY,Math.PI/2,s-4.5); if(s<6.5) return [MX-SX-r,MY+SY-(s-5.5)*2*SY]; if(s<7.5) return bogen(-SX,-SY,Math.PI,s-6.5);
    return [MX-SX+2*(s-7.5)*SX,MY-SY-r];
  }
  const stelle=n=>n<8?(n-4)/7:n===8?1:n<14?1.5+(n-8.5)/5:n===14?3:n<22?3.5+(n-14.5)/7:n===22?5:n<28?5.5+(n-22.5)/5:7, TOR={'Süd/Ost':1,'Süd/West':3,'Nord/West':5,'Nord/Ost':7};
  function weg(n,rang,tor){
    const zug=(a,b,r)=>{let d=((b-a)%8+12)%8-4;const m=Math.max(1,Math.ceil(Math.abs(d)*12));return Array.from({length:m+1},(_,i)=>punkt(a+d*i/m,r))}, pfad=l=>'M'+l.map(q=>q.map(z).join(' ')).join('L');
    const [ra,rb]=RANG[rang]||RANG.C, ziel=stelle(n), [fx]=punkt(-.2,61), aussen=[[fx,MY-SY-68],...zug(-.2,TOR[tor],61)], innen=[punkt(TOR[tor],61),...zug(TOR[tor],ziel,39),punkt(ziel,(ra+rb)/2)], [tx,ty]=punkt(TOR[tor],61), [zx,zy]=innen.at(-1);
    return `<path class="saum" d="${pfad(aussen)}"/><path class="saum" d="${pfad(innen)}"/><path class="weg" d="${pfad(aussen)}"/><path class="weg drin" d="${pfad(innen)}"/><circle class="torpunkt" cx="${z(tx)}" cy="${z(ty)}" r="4.500"/><circle class="ziel" cx="${z(zx)}" cy="${z(zy)}" r="3"/>
      <g class="rad" transform="translate(${z(fx-14)} -27)">${RAD}</g><text class="da" x="${z(fx+20)}" y="-9">Fahrrad</text>`;
  }
  const svg=(h,name,x,o=0)=>`<svg class="plan" viewBox="-8 ${-o} 376 ${h+o}" role="img" aria-label="${name}">${x}</svg>`;
  function stadion(volkspark,n,rang,tribuene,best){
    let vorn='', s='<rect class="rasen" x="118" y="67" width="124" height="80" rx="3"/><path class="linie" d="M180 67v80M118 90h16v34h-16M242 90h-16v34h16"/><circle class="linie" cx="180" cy="107" r="13"/>';
    for(let i=1;i<29;i++) for(const r of volkspark?'ABC':'A') if(!volkspark||i!==4||r!=='B'){ // einen Block 4B gibt es nicht
      const [a,b]=volkspark?RANG[r]:[10,46], an=n?i===n&&(!rang||rang===r):SEITEN[tribuene]?.includes(i);
      const f=`<path class="block${an?' an':''}" d="${flaeche(i,a,b)}"/>`; if(an) vorn+=f; else s+=f} // der Rand des eigenen Blocks liegt obenauf
    s+=vorn;
    const wo=n?seite(n):tribuene, name=volkspark?{Ost:'Ost','Süd':'Süd',West:'West',Nord:'Nord'}:{Ost:'Gegengerade','Süd':'Süd',West:'Haupttribüne',Nord:'Nord'};
    for(const [t,x,y] of [['Ost',180,81],['Süd',224,111],['West',180,142],['Nord',137,111]]) s+=`<text class="${t===wo?'da':''}" x="${x}" y="${y}" text-anchor="middle">${name[t]}</text>`;
    if(volkspark) for(const [e,[x,y]] of Object.entries(ECKEN)) s+=`<text class="tor${best===e?' da':''}" x="${MX+x*124}" y="${MY+(y<0?-90:99)}" text-anchor="${x<0?'end':'start'}">${e}</text>`;
    if(best) s+=weg(n,rang,best);
    return svg(214,n?`Block ${n}${rang} im Stadion, Weg vom Fahrrad über Eingang ${best}`:'Tribüne im Stadion',s,best?30:0);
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
  /* Punkte am Volksparkstadion für die Navigation */
  const PUNKT={Fahrrad:'53.5873322,9.9031150','Nord/Ost':'53.58808,9.90086','Nord/West':'53.58850,9.89740','Süd/West':'53.58620,9.89607','Süd/Ost':'53.58578,9.90010'}; // Eingänge: knapp außerhalb der Tore
  const zeile=(ziel,art,bild,text)=>`<a class="zeile" href="https://www.google.com/maps/dir/?api=1${art?'&amp;travelmode='+art:''}&amp;destination=${encodeURIComponent(ziel)}" target="_blank" rel="noopener noreferrer"><svg viewBox="${bild===RAD?'0 2 28 20':'0 0 24 24'}" width="26" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${bild}</svg><span>${text}</span></a>`;
  const NADEL='<path d="M12 21.500c4.200-4.600 6.500-8 6.500-11.300a6.500 6.500 0 0 0-13 0c0 3.300 2.300 6.700 6.500 11.300z"/><circle cx="12" cy="10" r="2.400"/>', GEHEN='<circle cx="13" cy="4.200" r="1.800"/><path d="M9 21.500l2.300-6.200-1.800-2.600.8-5 2.700.3 2 3.200 2.700.9M10.300 7.700 7.300 9.400 6.700 12.700M11.300 15.300l3.200 1.700 1 4.500"/>';
  const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* t: {ort}, S: {bereich, reihe, platz} der gezeigten Karte. vorn: bester Eingang, bild: Lageplan (leer, wenn die Angaben
     nicht reichen), wege: Links zu Google Maps. Übergeben wird dabei nur das Ziel. */
  function teile(t,S){
    const o=(t.ort||'').trim(), b=[S.bereich,S.platz].filter(Boolean).join(' '), r={vorn:'',bild:'',wege:o?zeile(o,'',NADEL,'Route: '+esc(o)):''}, rahmen=bild=>bild?`<figure>${bild}</figure>`:'';
    const trib=/nord/i.test(b)?'Nord':/süd/i.test(b)?'Süd':/west|haupttrib/i.test(b)?'West':/\bost|gegengerade/i.test(b)?'Ost':'';
    if(/volkspark/i.test(o)){
      r.wege=zeile(PUNKT.Fahrrad,'bicycling',RAD,'Mit dem Rad zum Fahrradparkplatz');
      const m=/(?:^|[^\d])0?(\d{1,2})\s?([ABC])(?![a-zäöüß])/i.exec(b)||/block\s*0?(\d{1,2})(?!\d)/i.exec(b), n=m?+m[1]:0, rang=(m?.[2]||'').toUpperCase();
      if(n<1||n>28){if(trib)r.bild=rahmen(stadion(true,0,'',trib,''));return r}
      const best=eingang(n);
      r.vorn=`<div class="eingang"><span>Bester Eingang</span><b>${best}</b></div>`;
      r.bild=rahmen(stadion(true,n,rang,'',best)); r.wege+=zeile(PUNKT[best],'walking',GEHEN,'Zu Fuß zum Eingang '+best);
    }else if(/millerntor/i.test(o)) r.bild=trib?rahmen(stadion(false,0,'',trib,'')):'';
    // Arenen und die Elbphilharmonie sind anders gebaut als ein Saal mit Bühne vorn
    else if(!/arena|stadion|elbphilharmonie|sporthalle|open.?air|waldbühne|stadtpark/i.test(o)) r.bild=rahmen(saal(S.bereich||'',S.reihe));
    return r;
  }
  return {teile,eingang};
})();
