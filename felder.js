'use strict';
/* Füllt das Formular aus erkanntem Text. Eingabe: Seiten mit Zeilen {s: Text, x, y, h: Schrifthöhe};
   y wächst nach unten. Gesetzt wird nur, was noch leer ist; vor dem Speichern sieht man alles im Formular. */
const Felder=(()=>{
  const heute=()=>new Date().toLocaleDateString('sv-SE');
  const iso=(j,m,t)=>{const d=new Date(Date.UTC(j,m-1,t));return d.getUTCMonth()===m-1&&d.getUTCDate()===+t?d.toISOString().slice(0,10):''};
  const MON={jan:1,feb:2,'mär':3,mar:3,mrz:3,apr:4,mai:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dez:12,dec:12};
  const MR='(jan|feb|mär|mar|mrz|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zä]*\\.?';
  const UHR=/(?<![\d.:,])([01]?\d|2[0-3])[:.]([0-5]\d)(?![\d.]*\d)(?!\s?(?:€|EUR))/g;
  const NEBEN=/bestell|rechnung|gekauft|gebucht|buchungsdatum|druck|erstellt|ausgestellt|kaufdatum|geburt|stand\b|issued|purchase/i;
  const hhmm=m=>m[1].padStart(2,'0')+':'+m[2];
  const zeitIn=s=>{for(const m of s.matchAll(UHR))if(!/einlass|einlaß|doors|boarding|ankunft|\ban\s*$|bis\s*$|ende/i.test(s.slice(Math.max(0,m.index-14),m.index)))return hhmm(m);return ''};

  function daten(txt){
    const out=[];
    const add=(m,j,mo,t)=>{
      let d;
      if(j){j=+j;if(j<100)j+=2000;d=j>2000&&j<2100?iso(j,+mo,+t):''}
      else{const y=new Date().getFullYear();d=iso(y,+mo,+t);if(d&&d<heute())d=iso(y+1,+mo,+t)} // ohne Jahr: der nächste solche Tag
      if(d) out.push({i:m.index,d,j:!!j,z:zeitIn(txt.slice(m.index+m[0].length,m.index+m[0].length+70)),vor:txt.slice(Math.max(0,m.index-32),m.index),zeile:txt.slice(txt.lastIndexOf('\n',m.index-1)+1,m.index)});
    };
    for(const m of txt.matchAll(/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})\b(?![:.]\d)/g)) add(m,m[3],m[2],m[1]);
    for(const m of txt.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/g)) add(m,m[3],m[2],m[1]);
    for(const m of txt.matchAll(new RegExp('\\b(\\d{1,2})\\.?\\s*'+MR+'\\s*(20\\d\\d)?\\b','gi'))) if(m[3]||/^\d{1,2}\.|\s/.test(m[0])) add(m,m[3],MON[m[2].toLowerCase()],m[1]);
    for(const m of txt.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) add(m,m[1],m[2],m[3]);
    for(const m of txt.matchAll(/\b(?:Mo|Di|Mi|Do|Fr|Sa|So)[a-z]*\.?,?\s+(\d{1,2})\.\s?(\d{1,2})\.(?!\s?\d{2,4}\b(?!:))/g)) add(m,'',m[2],m[1]);
    return out.sort((a,b)=>a.i-b.i);
  }
  // Wert zu einer Beschriftung: dahinter, rechts daneben oder direkt darunter
  function feld(z,label,wert=/\S/){
    const re=new RegExp('^\\W*(?:'+label+')(?:\\s*[:|]\\s*|\\s{2,}|\\s+|$)(.*)$','i');
    for(const a of z){
      const m=a.s.match(re); if(!m) continue;
      const rest=m[1].trim(); if(rest){if(wert.test(rest)&&/[:|]|\s{2}/.test(a.s)||wert!==FREI&&wert.test(rest))return rest;continue}
      const gut=b=>b!==a&&wert.test(b.s);
      const re2=z.filter(b=>gut(b)&&Math.abs(b.y-a.y)<a.h*.7&&b.x>a.x&&b.x-a.x<a.h*22).sort((p,q)=>p.x-q.x)[0];
      const un=z.filter(b=>gut(b)&&b.y-a.y>a.h*.5&&b.y-a.y<a.h*4.5&&Math.abs(b.x-a.x)<a.h*3).sort((p,q)=>p.y-q.y)[0];
      if(un&&(!re2||/^[^\d]*$/.test(re2.s)&&!/:\s*$/.test(a.s))) return un.s.trim(); // Tabelle: Kopfzeile, Werte darunter
      if(re2) return re2.s.trim();
    }
    return '';
  }
  const FREI=/\S/;
  const SITZ=[['bereich','Block|Bereich|Sektor|Section|Area'],['reihe','Reihe|Row'],['tisch','Tisch'],['wagen','Wagen|Wg\\.?|Coach'],['platz','Platz|Sitzplatz|Sitz|Seat|Pl\\.?']];
  const NAME={reihe:'Reihe',tisch:'Tisch',wagen:'Wagen',platz:'Platz'};
  const ZONE=/(?<!\p{L})((?:Hoch)?Parkett(?: (?:links|rechts|mitte))?|Innenraum(?: \p{L}+)?|(?:Front of Stage)|Stehplatz|Stehplätze|(?:Ober|Unter|Mittel)rang|\d\. ?Rang(?: (?:links|rechts|mitte))?|Balkon|Loge(?: \d+)?|Galerie|Empore)(?!\p{L})/iu;
  // Angaben zum Sitz: {bereich, reihe, tisch, wagen, platz}
  function sitz(z){
    const t=z.map(a=>a.s).join('\n'), W='[A-Z]{0,2}\\d{1,4}[A-Z]?', o={};
    for(const [n,l] of SITZ){
      const alle=n==='bereich'||n==='reihe'?W+'|[A-Z]{1,2}':W;
      const m=t.match(new RegExp('(?:^|[^\\p{L}])('+l.replace(/[A-Za-z]/g,c=>'['+c.toUpperCase()+c.toLowerCase()+']')+')[ \\t]*[:.]?[ \\t]*('+alle+')(?![\\p{L}\\d])','u'));
      const w=m?.[2]||feld(z,l,new RegExp('^(?:'+alle+')$')); if(w) o[n]=n==='bereich'&&/^block$/i.test(m?.[1]||'Block')?'Block '+w:w;
    }
    if(!o.bereich){const f=feld(z,'Bereich|Sektor|Area',/^\p{L}[\p{L}\d .-]{2,24}$/u);o.bereich=f||t.match(ZONE)?.[1]||''}
    if(!o.bereich&&o.tisch) o.bereich='Tisch '+o.tisch;
    if(o.bereich&&!/^Block|^Tisch/.test(o.bereich)&&/^[A-Z\d]{1,5}$/.test(o.bereich)&&/block/i.test(t)) o.bereich='Block '+o.bereich;
    return o;
  }
  const sitzText=o=>[o.bereich,...['reihe','wagen','platz'].map(k=>o[k]&&NAME[k]+' '+o[k])].filter(Boolean).join(', ');
  const KEIN_TITEL=/ticket|boarding|bordkarte|bestell|rechnung|www\.|https?:|@|€|\buhr\b|^datum|seite \d|google|wallet|einlass|eintrittskarte|print|herzlich|vielen dank|gültig|buchung|auftrag|gutscheincode|\bpin\b|preis|reihe|platz|scannen|strichcode|barcode|fahrkarte|reiseplan/i;
  const saeubern=s=>s.replace(/[|_~»«"“”„©®*]+/g,' ').replace(/\s+/g,' ').replace(/^[\s\-–.,:]+|[\s\-–.,:]+$/g,'').trim();
  function titel(z,g){
    const k=z.map(a=>({...a,s:saeubern(g?a.s.replace(/\b(geschenk)?gutschein\w*|geschenkkarte|voucher|\büber\b/gi,' '):a.s)}))
      .filter(a=>/\p{L}{3}/u.test(a.s)&&a.s.length>=3&&a.s.length<=70&&!KEIN_TITEL.test(a.s)&&!daten(a.s).length&&(a.s.match(/[\p{L}\s]/gu)||[]).length>a.s.length*.6);
    if(!k.length) return '';
    const max=k.reduce((a,b)=>b.h>a.h*1.04?b:a), i=k.indexOf(max); let s=max.s;
    for(let n=i+1,v=max;n<k.length&&Math.abs(k[n].h-max.h)<max.h*.12&&k[n].y-v.y>0&&k[n].y-v.y<max.h*2.2&&s.length+k[n].s.length<80;v=k[n++]) s+=' '+k[n].s;
    return s;
  }
  const ORTE=/(halle|theater|arena|stadion|philharmonie|museum|oper|kino|kinos|club|saal|kirche|schauspielhaus|bühne|planetarium|zentrum|center|forum|schloss|palast|palais|park|zoo|haus)\b/i;
  const geld=s=>{const m=s.match(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d{1,5})(?:,(\d\d|-))?(?:\.(\d\d))?\s?(?:€|EUR\b|Euro\b)/i)||s.match(/(?:€|\bEUR)\s?(\d{1,5})(?:[.,](\d\d))?()(?!\d)/i);return m?+m[1].replace(/\./g,'')+(+(m[2]&&m[2]!=='-'?m[2]:m[3]||0))/100:null};

  function fuelle(seiten,d){
    const z=seiten.flat(), txt=z.map(a=>a.s).join('\n'), l=txt.toLowerCase();
    const setze=(k,v)=>{if(v&&!d[k])d[k]=v};
    if(!d.art) d.art=/boarding ?pass|bordkarte|flugnummer|flight|abflug|\bgate\b/.test(l)?'flug':/fahrkarte|deutsche bahn|\bice ?\d|\bhbf\b|zugbindung|flixtrain|sparpreis/.test(l)?'bahn':/gutschein|geschenkkarte|voucher|gift ?card/.test(l)?'gutschein':'event';
    const ds=daten(txt), g=d.art==='gutschein';
    if(g){
      const e=ds.filter(x=>x.d>=heute()), b=e.find(x=>/gültig|einlösbar|bis|valid|expir|ablauf/i.test(x.vor)); setze('datum',b?.d);
      if(d.wert==null){const k=z.filter(a=>/wert|über|betrag|guthaben/i.test(a.s)).map(a=>geld(a.s)).find(x=>x)??geld(feld(z,'(?:gutschein)?wert|betrag|guthaben',/\d/))??geld(txt); if(k) d.wert=d.rest=k}
      setze('pin',(txt.match(/\bPIN\b[^\d\n]{0,14}(\d{3,10})\b/i)||[])[1]||(feld(z,'PIN(?:-Code)?',/^\d{3,10}$/)));
    }else{
      const k=ds.filter(x=>x.d>=heute()&&!NEBEN.test(x.zeile)), t=k.find(x=>x.z)||k.find(x=>x.j)||k[0]||ds.find(x=>x.z&&!NEBEN.test(x.zeile));
      setze('datum',t?.d);
      const label=feld(z,'beginn|start|uhrzeit|abflug|abfahrt|departure|showtime|zeit',/\d[:.]\d\d/), nach=txt.match(/(?:beginn|abflug|abfahrt|start|departure|\bab)\b[^\d\n]{0,12}(\d{1,2}[:.]\d\d)/i), vor=txt.match(/(\d{1,2}[:.]\d\d)(?:\s?Uhr)?\s*(?:beginn|abflug|abfahrt)/i);
      setze('zeit',zeitIn(nach?.[1]||label||vor?.[1]||'')||t?.z||(d.datum&&(txt.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s?Uhr/)?zeitIn(txt):'')));
      if(!d.codes?.some(c=>c.sitz)){
        const o=sitz(z);
        if(d.art==='event'){for(const k of ['bereich','reihe','platz'])setze(k,o[k])}
        else setze('platz',d.art==='flug'?o.platz:sitzText({wagen:o.wagen,reihe:o.reihe,platz:o.platz}));
      }
      const ein=txt.match(/(?:einlass|einlaß|doors)\D{0,14}(\d{1,2}[:.]\d\d)/i); if(ein&&!d.notiz) d.notiz='Einlass '+ein[1].replace('.',':')+' Uhr';
    }
    if(!d.titel&&d.art==='flug'){
      const p=txt.match(/\b([A-Z]{3})\s*(?:[-–—→>✈]+|nach|to)\s*([A-Z]{3})\b/), von=feld(z,'von|from',/^\p{Lu}/u), nach=feld(z,'nach|to',/^\p{Lu}/u);
      const f=(feld(z,'flug(?:nummer|nr\\.?)?|flight(?: no\\.?)?',/^[A-Z0-9]{2}\s?\d{1,4}\b/).match(/^[A-Z0-9]{2}\s?\d{1,4}/)||[])[0];
      d.titel=[p?p[1]+' → '+p[2]:von&&nach?von+' → '+nach:'',f?.replace(/^(..)\s?/,'$1 ')].filter(Boolean).join(' · ');
    }
    if(!d.titel&&d.art==='bahn'){
      const p=txt.match(/^(?:.*?:\s*)?(\p{Lu}[\p{L}.()\/ -]{2,30}?)\s*(?:→|➔|>|–|—| - | nach )\s*(\p{Lu}[\p{L}.()\/ ]{2,30}?)\s*(?:,|\(|\d|$)/mu), von=feld(z,'von',/^\p{Lu}/u), nach=feld(z,'nach',/^\p{Lu}/u);
      d.titel=von&&nach?von+' → '+nach:p?p[1].trim()+' → '+p[2].trim():'';
    }
    if(!d.titel) d.titel=titel(seiten.find(s=>s.length)||[],g);
    if(!g){
      if(d.art==='flug') setze('ort',(feld(z,'gate',/^[A-Z]?\d{1,3}[A-Z]?$/)||'').replace(/^/,'Gate ').replace(/^Gate $/,''));
      else if(d.art!=='bahn') setze('ort',saeubern(feld(z,'(?:veranstaltungs|spiel)?ort|venue|location|spielst[äa]tte|veranstaltungsst[äa]tte|adresse',/\p{L}{3}/u)||z.find(a=>ORTE.test(a.s)&&a.s.length<=60&&!KEIN_TITEL.test(a.s)&&!daten(a.s).length&&!d.titel.includes(saeubern(a.s)))?.s||''));
    }
    const NR=(g?'gutschein(?:nummer|code|[- ]?nr\\.?)|karten(?:nummer|nr\\.?)|code|':'')+'buchungs(?:nummer|code|nr\\.?)|auftrags(?:nummer|nr\\.?)|bestell(?:nummer|nr\\.?)|reservierungs(?:nummer|code)|ticket(?:nummer|[- ]?nr\\.?|[- ]?id)|booking (?:reference|code|number)|order (?:number|id)|pnr';
    const nm=txt.match(new RegExp('(?:'+NR+')\\s*[:#.]?[ \\t]*([A-Z0-9][A-Z0-9 -]{3,28}[A-Z0-9])(?![\\p{L}\\d])','iu')), ok=s=>/\d/.test(s)||/^[A-Z]{6}$/.test(s);
    if(nm&&ok(nm[1])&&!/[a-z]{3}/.test(nm[1])) setze('nr',nm[1].trim()); else setze('nr',feld(z,NR,/^(?=.*\d|[A-Z]{6}$)[A-Z0-9][A-Z0-9 -]{3,28}$/));
  }
  // Einträge aus der ersten Fassung hatten nur ein Feld „Platz“
  const alt=t=>{if(t.art!=='event'||t.reihe!=null||!/Reihe|Block|,/.test(t.platz||''))return t;const o=sitz(t.platz.split(/,\s*/).map((s,i)=>({s,x:0,y:i*99,h:9})));return o.platz||o.reihe||o.bereich?{...t,bereich:o.bereich||'',reihe:o.reihe||'',platz:o.platz||(t.platz.split(/,\s*/).find(x=>/^\d{1,4}$/.test(x))||'')}:t};
  return {fuelle,sitz,sitzText,alt};
})();
