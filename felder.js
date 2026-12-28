'use strict';
/* Füllt das Formular aus erkanntem Text. Eingabe: Seiten mit Zeilen {s: Text, x, y, h: Schrifthöhe};
   y wächst nach unten. Gesetzt wird nur, was noch leer ist; vor dem Speichern sieht man alles im Formular. */
const Felder=(()=>{
  const heute=()=>new Date().toLocaleDateString('sv-SE');
  const iso=(j,m,t)=>{const d=new Date(Date.UTC(j,m-1,t));return d.getUTCMonth()===m-1&&d.getUTCDate()===+t?d.toISOString().slice(0,10):''};
  const MON={jan:1,feb:2,'mär':3,mar:3,mrz:3,apr:4,mai:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dez:12,dec:12};
  const MR='(jan|feb|mär|mar|mrz|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zä]*\\.?';
  const UHR=/(?<![\d.:,])([01]?\d|2[0-3])[:.]([0-5]\d)(?![\d.]*\d)(?!:\d)(?!\s?(?:€|EUR))/g; // mit Sekunden ist es ein Druckzeitstempel
  const NEBEN=/bestell|rechnung|gekauft|gebucht|buchungsdatum|druck|erstellt|ausgestellt|kaufdatum|geburt|stand\b|issued|purchase/i;
  const hhmm=m=>m[1].padStart(2,'0')+':'+m[2];
  const zeitIn=s=>{s=s.replace(/(?<!\d)[1l|](?=[012]\d[.:][0-5]\d(?!\d))/g,' ').replace(/(\d): (\d\d)/g,'$1:$2');for(const m of s.matchAll(UHR))if(!/einlass|einlaß|doors|boarding|ankunft|\ban\s*$|bis\s*$|ende/i.test(s.slice(Math.max(0,m.index-14),m.index)))return hhmm(m);const v=/(?<![\d.:,])([01]?\d|2[0-3])\s?Uhr/i.exec(s);return v&&!/einlass|doors|bis\s*$/i.test(s.slice(Math.max(0,v.index-14),v.index))?v[1].padStart(2,'0')+':00':''};

  function daten(txt){
    const out=[];
    const add=(m,j,mo,t)=>{
      let d; if(/^\s*[,-]?\s*\d{1,2}:\d\d:\d\d/.test(txt.slice(m.index+m[0].length))) return; // gedruckt am …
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
      const un=z.filter(b=>gut(b)&&b.y-a.y>a.h*.5&&b.y-a.y<a.h*4.5&&Math.abs(b.x-a.x)<a.h*3).sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y))[0];
      if(un&&(!re2||/^[^\d]*$/.test(re2.s)&&!/:\s*$/.test(a.s))) return un.s.trim(); // Tabelle: Kopfzeile, Werte darunter
      if(re2) return re2.s.trim();
    }
    return '';
  }
  const FREI=/\S/;
  const SITZ=[['bereich','Block|Bereich|Sektor|Section|Area'],['reihe','Reihe|Row'],['tisch','Tisch'],['wagen','Wagen|Wg\\.?|Coach'],['platz','Platz|Sitzplatz|Sitz|Seat|Pl\\.?']];
  const NAME={reihe:'Reihe',tisch:'Tisch',wagen:'Wagen',platz:'Platz'};
  const LAGE='(?:[ ,/-]{1,3}(?:links|rechts|mitte|vorne|hinten|loge)(?!\\p{L}))*';
  const ZONE=new RegExp('(?<!\\p{L})(?:(?:(?:hoch|sperr|vorder|hinter)?parkett|innenraum|front of stage|stehpl[aä]tze?|stehparkett|(?:ober|unter|mittel|hoch)rang|(?:\\d\\.|I{1,3}\\.?|erster|zweiter|dritter) ?rang|rang|balkon|galerie|empore|orchestersitz\\p{L}*|(?:seiten|mittel|proszeniums)?loge|(?:ost|west|nord|süd|haupt|gegen|steh|sitz)(?:trib[uü]ne|kurve))'+LAGE+'(?: \\d{1,2}(?!\\d|[.:]\\d))?)','giu');
  const zone=t=>{let o='',e=-9;for(const m of t.matchAll(ZONE)){if(!o)o=m[0];else if(m.index-e<4)o+=' '+m[0];else break;e=m.index+m[0].length}return schoen(o.replace(/\s+/g,' ').trim())};
  // Wörter ganz in Großbuchstaben normal schreiben; kurze bleiben, das sind meist Abkürzungen
  const schoen=s=>/\p{Ll}/u.test(s)||!/\p{L}{4}/u.test(s)?s:s.replace(/\p{L}+/gu,(w,i)=>i&&/^(?:DER|DIE|DAS|DEM|DEN|DES|UND|VON|VOM|IM|IN|AM|AN|ZU|ZUM|ZUR|MIT|FÜR|AUF|BEI|EIN|EINE)$/.test(w)?w.toLowerCase():w.length>3||/^(?:DER|DIE|DAS|EIN|IM|AM)$/.test(w)?w[0]+w.slice(1).toLowerCase():w);

  /* Typische Lesefehler bei den immer gleichen Begriffen berichtigen, damit die Suche danach greift */
  const abstand=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 9;let v=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(v[j]+1,n[j-1]+1,v[j-1]+(a[i-1]!==b[j-1]));v=n}return v[b.length]};
  const KURZ=['Reihe','Platz','Block','Tisch'], LANG=['Sitzplatz','Parkett','Galerie','Balkon','Empore','Einlass','Beginn','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonnabend','Sonntag','Januar','Februar','August','September','Oktober','November','Dezember','Hamburg'];
  function berichtige(s){
    s=s.replace(/(?<![\p{L}\d])([a-z])ı(?=\d)/giu,(_,a)=>a.toUpperCase()+'1').replace(/(?<!\p{L})(Reihe|Platz|Sitzplatz|Sitz|Block|Loge|Rang|Tisch|Wagen)(?=\d|[A-Z](?![\p{L}]))/giu,'$1 ');
    s=s.replace(/(?<!\p{L})(Mitt|recht|link)\s(e|s)(?!\p{L})/giu,'$1$2');
    return s.replace(/(?<![\p{L}\d])[\p{L}\d]{4,10}(?![\p{L}\d])/gu,(w,i)=>{
      if(!/\p{L}{2}/u.test(w)) return w;
      const n=w.toLowerCase(), da=/^\s*[:.]?\s*(?:\d{1,4}[A-Z]?|[A-Z]{1,2})(?![\p{L}\d])/u.test(s.slice(i+w.length));
      const t=(da?[...KURZ,...LANG]:LANG).find(x=>x.toLowerCase()!==n&&w.length>=5&&abstand(n,x.toLowerCase())===1);
      return t&&![...KURZ,...LANG].some(x=>x.toLowerCase()===n)&&!/^(Montage?|Reise|Reine|Homburg)$/i.test(w)?(w===w.toUpperCase()?t.toUpperCase():t):w});
  }
  // Tabellenkopf wie „BLOCK REIHE PLATZ“ in einer Zeile: Kopf und Zeile darunter in einzelne Zellen teilen
  function zellen(z){
    const K=/^(?:Eingang|Tor|Block|Bereich|Reihe|Platz|Sitzplatz|Sitz|Tisch|Trib[üu]ne|Rang|Wagen|Datum|Beginn|Uhrzeit|Einlass|Row|Seat|Section|Area|Gate)[:.]?$/i, teil=new Set();
    const kopf=z.filter(a=>a.w?.length&&a.w.every(v=>K.test(v.s)));
    for(const a of kopf) if(a.w.length>1||kopf.some(b=>b!==a&&Math.abs(a.y-b.y)<a.h*.6)){teil.add(a);for(const b of z)if(b.w?.length>1&&b.w.length<=6&&b.y-a.y>a.h*.5&&b.y-a.y<a.h*3.5&&!b.w.some(v=>K.test(v.s)||/\p{L}{12}/u.test(v.s)))teil.add(b)}
    return teil.size?z.flatMap(a=>teil.has(a)?a.w.map(v=>({...v})):[a]):z;
  }
  // Angaben zum Sitz: {bereich, reihe, tisch, wagen, platz}
  const vor=z=>zellen(z).map(a=>({...a,s:berichtige(a.s)}));
  function sitz(z){
    z=vor(z); const t=z.map(a=>a.s).join('\n'), W='[A-Z]{0,2}\\d{1,4}[A-Z]?', o={};
    for(const [n,l] of SITZ){
      const alle=n==='bereich'||n==='reihe'?W+'|[A-Z]{1,2}':W;
      const m=t.match(new RegExp('(?:^|[^\\p{L}])('+l.replace(/[A-Za-z]/g,c=>'['+c.toUpperCase()+c.toLowerCase()+']')+')[ \\t]*[:.]?[ \\t]*('+alle+')(?![\\p{L}\\d])','u'));
      const w=m?.[2]||feld(z,l,new RegExp('^(?:'+alle+')[.,]?$')).replace(/[.,]$/,''); if(w) o[n]=n==='bereich'&&/^block$/i.test(m?.[1]||'Block')?'Block '+w:w;
    }
    if(!o.bereich){const f=feld(z,'Bereich|Sektor|Area',/^(?!(?:reihe|platz|sitz|block|eingang|ebene)$)\p{L}[\p{L}\d .-]{2,24}$/iu);o.bereich=f||zone(t)||''}
    if(!o.bereich&&o.tisch) o.bereich='Tisch '+o.tisch;
    if(o.bereich&&!/^Block|^Tisch/.test(o.bereich)&&/^[A-Z\d]{1,5}$/.test(o.bereich)&&/block/i.test(t)) o.bereich='Block '+o.bereich;
    return o;
  }
  const sitzText=o=>[o.bereich,...['reihe','wagen','platz'].map(k=>o[k]&&NAME[k]+' '+o[k])].filter(Boolean).join(', ');
  const KEIN_TITEL=/ticket|boarding|bordkarte|bestell|rechnung|www\.|https?:|@|€|\bEUR\b|\buhr\b|^datum|seite \d|google|wallet|einlass|eintritt|print|herzlich|vielen dank|gültig|buchung|auftrag|preis\b|preisgruppe|preiskategorie|\breihe\b|\bplatz\b|platzwahl|scannen|strichcode|barcode|fahrkarte|reiseplan|\beventim\b|reservix|\bGmbH\b|\be\. ?V\.|präsentiert|veranstalter|konzertdirektion|konzertbüro|bundesliga|\bsaison\b|spieltag|mwst|gebühr|\bAGB\b|^(?:von|regie|musik|mit)\s|^(?:kino|saal|eingang|tor|block)\s?\d*$|^bitte\b|konzertkasse|vorverkauf|theaterkasse/i;
  const saeubern=s=>s.replace(/\s+[|!]*(?:Il|lI|ll)[|!]*$/,'').replace(/[|_~»«"“”„©®*‚‘’¦]+/g,' ').replace(/\s+/g,' ').replace(/^[\s\-–.,:;·]+|[\s\-–.,:;·]+$/g,'').trim();
  const ADRESSE=/\b\d{5}\s+\p{Lu}|\p{L}(?:straße|strasse|str\.|allee|damm|weg|platz|ufer|chaussee|ring|markt|steig|wall|brücke|wisch|stieg|twiete|kamp|gasse|redder)\s+\d{1,4}\s?[a-z]?\b/iu;
  // Schräge Zeilen haben zu hohe Rahmen: die Buchstabenbreite begrenzt die geschätzte Schriftgröße
  const hoehe=a=>{const w=(a.w||[]).filter(v=>v.s.length>2&&v.r>v.x);return w.length?Math.min(a.h,2*w.reduce((n,v)=>n+v.r-v.x,0)/w.reduce((n,v)=>n+v.s.length,0)):a.h};
  function titel(z){
    const k=z.map(a=>({...a,h:hoehe(a),s:saeubern(a.s)})).filter(a=>/\p{L}{3}/u.test(a.s)&&a.s.length<=70&&!KEIN_TITEL.test(a.s)&&!ADRESSE.test(a.s)&&!z.some(b=>b.x>a.x&&Math.abs(b.y-a.y)<a.h&&/^\D{0,3}\d{5}(?!\d)/.test(b.s))&&!daten(a.s).length&&!zone(a.s)&&(a.s.match(/[\p{L}\s]/gu)||[]).length>a.s.length*.6);
    // Schriftgröße zählt; Spielstätten nur, wenn sonst nichts groß genug ist, und einzelne kurze Wörter sind oft Lesereste
    const note=a=>a.h*(ortIn(a.s)?.6:1)*(a.s.length<5?.6:1)*((a.c??90)<65?.7:1);
    if(!k.length) return '';
    const max=k.reduce((a,b)=>note(b)>note(a)*1.04?b:a), i=k.indexOf(max); let s=max.s;
    const neben=k.filter(b=>b!==max&&Math.abs(b.y-max.y)<max.h*.4&&b.h>max.h*.6).sort((a,b)=>a.x-b.x); // „Heim – Gast“ mit Lücke in einer Zeile
    if(neben.length) return schoen([...neben,max].sort((a,b)=>a.x-b.x).map(a=>a.s).join(' – '));
    const mitte=a=>(a.x+(a.w?.at(-1)?.r??a.x))/2, nah=(a,b)=>(Math.abs(a.x-b.x)<max.h*1.5||Math.abs(mitte(a)-mitte(b))<max.h*1.5)&&Math.abs(a.h-b.h)<max.h*.3&&Math.abs(a.y-b.y)<max.h*2.2&&!ortIn(b.s)&&!z.some(l=>l.x<b.x-1&&Math.abs(l.y-b.y)<b.h*.6);
    for(let n=i+1,v=max;n<k.length&&nah(v,k[n])&&s.length+k[n].s.length<80;v=k[n++]) s+=' '+k[n].s;
    for(let n=i-1,v=max;n>=0&&nah(v,k[n])&&s.length+k[n].s.length<80;v=k[n--]) s=k[n].s+' '+s;
    // Untertitel direkt darunter, etwas kleiner: „Hamburger Comedy Pokal – Das Finale“
    const u=z.filter(b=>b.y-max.y>max.h*.5&&b.y-max.y<max.h*2.2).sort((a,b)=>a.y-b.y)[0], us=u&&k.find(b=>b.x===u.x&&b.y===u.y);
    if(us&&s===max.s&&us.h>max.h*.55&&(us.c??90)>70&&Math.abs(us.x-max.x)<max.h&&us.s.length>4&&s.length+us.s.length<60&&!ortIn(us.s)&&!s.includes(us.s)) return schoen(s)+' – '+schoen(us.s);
    return schoen(s);
  }
  // Spielstätten: allgemeine Wörter und bekannte Häuser, vor allem in und um Hamburg
  const HAUS=/(?:halle|theater|arena|stadion|philharmonie|museum|oper|kinos?|lichtspiele|club|saal|kirche|dom|schauspielhaus|spielhaus|konzerthaus|bühne|planetarium|zentrum|center|forum|schloss|palast|palais|stadtpark|zoo|tierpark|varieté|freilichtbühne|kammerspiele|musikschule|(?:kultur|literatur|gast|jugend|stadt)haus|bürgerhaus|gemeindehaus)(?!\p{L})/iu;
  const NAMEN=/tivoli|schmidtchen|cinemaxx|cinestar|cineplex|cinedom|\bUCI\b|zeise|abaton|passage kino|savoy|laeisz|elbphilharmonie|kampnagel|ohnsorg|thalia|operettenhaus|neue flora|barclays|barclaycard|o2 world|volkspark|millerntor|alsterdorf|kiel arena|große freiheit|\bdocks\b|\bfabrik\b|markthalle|mojo|knust|uebel|gruenspan|grünspan|logo hamburg|stage club|alma hoppe|polittbüro|monsun|harburger|st\. michaelis|\bmichel\b|kulturkirche|altonaer|hansa.theater|imperial|delphi|haus 73|edelfettwerk|sporthalle|cotton club|birdland|hagenbeck|miniatur wunderland|planten un blomen|waldbühne|mercedes.benz|lanxess|olympiahalle|admiralspalast|friedrichstadt/iu;
  const ortIn=s=>!/orchester|ensemble|quartett|\bchor\b/i.test(s)&&(HAUS.test(s)||NAMEN.test(s));
  // „SCHMIDTS TIVOLI Spielbudenplatz 27-28, 20359 Hamburg“ → nur der Name
  const ohneAdresse=s=>s.replace(/[\s,·|-]*\b\d{5}\s+\p{Lu}.*$/u,'').replace(/[\s,·|-]*(?:(?:Am|An der|An den|Auf der|Bei der|Bei den|Im|Alte[rs]?|Neue[rs]?|Große[rs]?|Kleine[rs]?)\s)?[\p{L}.-]+(?:\s?(?:straße|strasse|str\.|allee|damm|weg|platz|ufer|chaussee|ring|markt|steig|wall|brücke))\s+\d{1,4}\b.*$/iu,'');
  const FIRMA=/\b(?:gmbh?|mbh|kg|ohg|ug|ag)\b|\be\. ?V\.|\p{L}*betr(?:\.|iebs\p{L}*)/iu;
  function ort(z,titel){
    const gut=a=>{const s=saeubern(ohneAdresse(a.s).replace(/\s+\p{L}*(?:betr\.|betriebs).*$/iu,'')).replace(/\s[I|l1]$/,'');return s.length>=3&&s.length<=60&&/\p{L}{3}/u.test(s)&&!/€|www|\.(?:de|com|net|org|eu|hamburg)\b|https?:|@|einlass|veranstalter|präsentiert|GmbH|ticket|anstoß|\buhr\b|^heute|\d{4}|\bmwst\b/i.test(s)&&!daten(a.s).length&&!(titel&&(titel.toLowerCase().includes(s.toLowerCase())||s.toLowerCase().includes(titel.toLowerCase())))?s:''};
    const f=feld(z,'(?:veranstaltungs|spiel)?ort|venue|location|spielst[äa]tte|veranstaltungsst[äa]tte',/\p{L}{3}/u), g=f&&gut({s:f}), raum=/^(?:(?:gro|klein)\p{L}*(?: (?:haus|saal|bühne))?|saal.*|studio.*|foyer)$/iu.test(g); if(g&&!raum) return schoen(g); // „Großes Haus“ allein sagt nicht, wo
    // Der Spielort ist meist größer gedruckt als die Anschrift des Veranstalters: Schriftgröße zählt, Firmenzeilen kaum
    const firma=a=>z.some(b=>Math.abs(b.y-a.y)<Math.max(a.h,b.h)*.9&&(FIRMA.test(b.s)||ADRESSE.test(b.s)||/\b\d{5}\b|\.de\b/.test(b.s)));
    const orte=z.filter(a=>ortIn(a.s)&&gut(a)).map(a=>({s:gut(a),n:hoehe(a)*(NAMEN.test(a.s)?1.3:1)*(firma(a)?.4:1)*((a.c??90)<65?.7:1)}));
    if(orte.length){
      let b=orte.reduce((m,a)=>a.n>m.n*1.1?a:m);
      if(!/\s/.test(b.s)) b=orte.find(a=>a.s.length<30&&a.s.toLowerCase().includes(' '+b.s.toLowerCase()))||b; // „Tivoli“ aus dem Logo, „Schmidts Tivoli“ steht woanders
      return schoen(b.s);
    }
    if(g) return schoen(g);
    // sonst das, was vor oder über der Anschrift steht
    const i=z.findIndex(a=>/\b\d{5}\s+\p{Lu}\p{Ll}/u.test(a.s)); if(i<0) return '';
    const vorn=gut(z[i])&&ohneAdresse(z[i].s)!==z[i].s&&!/\s\d{1,4}\s?[a-z]?$/i.test(saeubern(ohneAdresse(z[i].s)))?gut(z[i]):'', d=z.slice(0,i).reverse().find(b=>z[i].y-b.y<z[i].h*4&&Math.abs(b.x-z[i].x)<z[i].h*4&&!ADRESSE.test(b.s)&&gut(b)); return schoen(vorn||(d?gut(d):''));
  }

  // nur im Kopf der Karte gesucht: „Bitte Ausweis mitbringen“ steht auch auf vielen Tickets
  const AUSWEIS=/^[^\p{L}\n]*(?:\p{L}+[ -])?(personalausweis|reisepass|führerschein|gesundheitskarte|(?:mitglieds|bibliotheks|leser|schüler|studenten|studierenden|dienst|kunden|vereins|club|spieler|jugend|presse|schwerbehinderten|sport)(?:ausweis|karte))[^\p{L}\n]*$/imu;
  const REISE=d=>d.art==='flug'||d.art==='bahn', strecke=d=>[d.start&&d.ziel?d.start+' → '+d.ziel:'',d.start&&d.ziel?d.linie:''].filter(Boolean).join(' · ');
  // Titel älterer Einträge und aus Wallet-Dateien: „HAM → PMI · LH 1234“
  const teile=t=>{const m=/^(.{2,60}?)\s*→\s*(.{2,60}?)(?:\s+·\s+(.+))?$/.exec(t||'');return m&&{start:m[1],ziel:m[2],linie:m[3]||''}};
  const FLUGHAFEN='HAM BER MUC FRA DUS CGN STR HAJ BRE NUE LEJ DRS DTM FMO FKB FMM HHN NRN PAD ERF SCN RLG LBC PMI IBZ MAH BCN MAD AGP ALC VLC SVQ BIO SCQ TFS TFN LPA FUE ACE SPC LIS OPO FAO FNC PDL LHR LGW STN LTN LCY MAN EDI BHX BRS GLA DUB ORK CDG ORY NCE LYS MRS TLS BOD NTE BSL AMS EIN RTM BRU CRL LUX ZRH GVA VIE SZG INN GRZ FCO CIA MXP LIN BGY VCE TSF NAP CTA PMO BRI BLQ PSA FLR OLB CAG TRN VRN ATH SKG HER CHQ RHO KGS CFU ZTH JTR JMK LCA PFO IST SAW AYT ADB DLM BJV ESB CPH BLL AAR ARN GOT BMA OSL BGO TRD SVG TRF HEL KEF RVN WAW KRK GDN WRO PRG BUD OTP SOF VAR BOJ ZAG SPU DBV ZAD PUY LJU BEG TIA RIX VNO TLL HRG RMF CAI SSH AGA RAK CMN TUN DJE MLA DXB AUH DOH TLV JFK EWR LGA BOS IAD ORD MIA MCO ATL DFW LAX SFO SEA LAS YYZ YUL YVR CUN PUJ MEX GRU EZE BOG BKK HKT SIN KUL HKG PEK PVG NRT HND ICN DEL BOM MLE CMB MRU CPT JNB NBO WDH SYD MEL AKL'.split(' ');
  const FLUGNR=/(?<![A-Z0-9])(LH|EW|4Y|DE|X3|FR|U2|EC|EJU|W6|W4|VY|IB|I2|UX|KL|AF|BA|LX|WK|OS|SN|AZ|TP|SK|AY|TK|PC|XQ|VF|EK|QR|EY|UA|AA|DL|AC|SQ|TG|LO|OK|A3|OA|EI|FI|DY|D8|HV|TO|V7|SM|LG|BT|JU|OU|RO|XC|CX|NH|JL|KE|EN|CL|VL)\s?(\d{2,4})(?![\dA-Z])/;
  const NAME_ORT=/^\p{Lu}[\p{L}.()\/ -]{2,40}$/u, ohneZeit=s=>s.replace(/[\s,]*\b\d{1,2}[:.]\d\d.*$/,'').trim();
  function flug(z,txt,setze){
    const l=[...txt.matchAll(/(?<![\p{L}\d])[A-Z]{3}(?![\p{L}\d])/gu)].map(m=>m[0]).filter(c=>FLUGHAFEN.includes(c)), cs=[...new Set(l)];
    const p=txt.match(/\b([A-Z]{3})\s*(?:[-–—→>✈]+|nach|to)\s*([A-Z]{3})\b/), v=feld(z,'von|from|abflugort|start',NAME_ORT), n=feld(z,'nach?|to|ziel(?:ort)?|destination',NAME_ORT);
    if(cs.length>1){const q=p&&cs.includes(p[1])&&cs.includes(p[2])?[p[1],p[2]]:cs;setze('start',q[0]);setze('ziel',q[1])}
    else if(p){setze('start',p[1]);setze('ziel',p[2])} else{setze('start',v);setze('ziel',n)}
    const f=txt.match(FLUGNR), g=(feld(z,'flug(?:nummer|nr\\.?)?|flight(?: no\\.?| number)?',/^[A-Z0-9]{2}\s?\d{1,4}\b/).match(/^(?=\d?[A-Z])([A-Z0-9]{2})\s?(\d{1,4})/)); setze('linie',f?f[1]+' '+f[2]:g?g[1]+' '+g[2]:'');
    const C='(?:buchungs|reservierungs|booking|reservation)[ -]?(?:code|nummer|nr\\.?|reference|ref\\.?|number)?|pnr|(?:airline )?record locator|filekey|confirmation(?: code| number)?', W=/(?<![A-Z0-9])(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6}(?![A-Z0-9])/;
    const m=txt.match(new RegExp('(?:'+C+')(?:\\s*\\([^)\\n]*\\))?\\s*[:#.]?[ \\t]*((?-i:[A-Z0-9]{6}))(?![\\p{L}\\d])','iu')); setze('nr',m&&W.test(m[1])?m[1]:(feld(z,C,/^[A-Z0-9]{6}$/)||''));
    const t=txt.match(/(?<!\d)(\d{3})[- ]?(\d{10})(?!\d)/); setze('tnr',t?t[1]+'-'+t[2]:'');
  }
  function bahn(z,txt,setze){
    const S='(\\p{Lu}[\\p{L}.()\\/ -]{2,30}?)', wert=m=>(/→|➔|>/.test(m[2])?3:/nach/.test(m[2])?2:0)+(/Hbf|Bahnhof|\bBf\b/.test(m[0])?2:0)-(/bahn(?!hof)|preis|ticket|fahrkarte|klasse/i.test(m[1]+' '+m[3])?4:0);
    const p0=[...txt.matchAll(new RegExp('^(?:.*?:\\s*)?'+S+'\\s*(→|➔|>|–|—| - | nach )\\s*'+S+'\\s*(?:,|\\(|\\d|$)','gmu'))].sort((a,b)=>wert(b)-wert(a))[0], p=p0&&wert(p0)>=0?[0,p0[1],p0[3]]:null, O=/^\p{Lu}[\p{L}.()\/ -]{2,}/u, v=ohneZeit(feld(z,'von|start|ab',O)), n=ohneZeit(feld(z,'nach|ziel|an',O));
    if(v&&n){setze('start',v);setze('ziel',n)} else if(p){setze('start',p[1].trim());setze('ziel',p[2].trim())}
    const f=txt.match(/(?<![A-Z])(ICE|IC|EC|ECE|RJX?|NJ|RE|RB|IRE|FLX|ME|MEX|TGV|AKN|HBX|S)\s?(\d{1,5})(?!\d)/); setze('linie',f?f[1]+' '+f[2]:'');
  }
  /* Maschinenlesbare Zeilen von Reisepass und Personalausweis (ICAO 9303). Übernommen wird nur, was zur Prüfziffer passt. */
  const ZIF={O:'0',Q:'0',D:'0',I:'1',L:'1',Z:'2',S:'5',G:'6',B:'8'}, zif=s=>s.replace(/[OQDILZSGB]/g,c=>ZIF[c]);
  const pruef=s=>[...s].reduce((n,c,i)=>n+(c==='<'?0:/\d/.test(c)?+c:c.charCodeAt(0)-55)*[7,3,1][i%3],0)%10;
  function mrz(text){
    const Z=String(text||'').toUpperCase().split('\n').map(s=>s.replace(/[«≪]/g,'<<').replace(/\s/g,'')), o={}, D='[0-9OQDILZSGB]';
    const passt=(s,c)=>pruef(s)===+zif(c), nr=(s,c)=>[s,s.replace(/O/g,'0'),s.replace(/[OQDIS]/g,x=>ZIF[x])].find(x=>passt(x,c))?.replace(/</g,''), bis=(s,c)=>{s=zif(s);return passt(s,c)?iso(2000+ +s.slice(0,2),+s.slice(2,4),+s.slice(4)):''};
    for(const s of Z){
      let m=s.match(new RegExp('^.{0,3}?([A-Z0-9<]{9})('+D+')([A-Z<]{3}|D[<CKE]{2})('+D+'{6})('+D+')[MFX<]('+D+'{6})('+D+')')); // Reisepass, zweite Zeile
      if(m&&passt(zif(m[4]),m[5])){o.nr=nr(m[1],m[2])||o.nr;o.datum=bis(m[6],m[7])||o.datum;o.titel='Reisepass';continue}
      m=s.match(new RegExp('^[^IAC]{0,2}(?:I[D<P]|[AC][A-Z<])([A-Z<]{3})([A-Z0-9<]{9})('+D+')(?=[A-Z0-9<]*<<)')); // Ausweiskarte, erste Zeile
      if(m){const n=nr(m[2],m[3]);if(n){o.nr=n;o.titel??='Personalausweis'}continue}
      m=s.match(new RegExp('('+D+'{6})('+D+')[MFX<]('+D+'{6})('+D+')')); // Ausweiskarte, zweite Zeile
      if(m&&passt(zif(m[1]),m[2])) o.datum=bis(m[3],m[4])||o.datum;
    }
    return o;
  }
  // Nummer auf Mitgliedskarten: beschriftet, sonst der Inhalt des Strichcodes, sonst die einzige lange Zahl
  function kartennummer(z,txt,d){
    const L='(?:(?:ausweis|mitglieds?|karten|kunden|leser|versicherten|kenn|personal|matrikel|schüler|member(?:ship)?|card|dokumenten?|document|pass|führerschein)[ -]?)?(?:nummer|nr\\.?|no\\.?|number|id)|mitglied', W=/^(?=(?:.*\d){3})[A-Z0-9][A-Z0-9 .\/-]{2,24}$/;
    const m=txt.match(new RegExp('(?<!\\p{L})(?:'+L+')\\s*[:#.]?[ \\t]*((?-i:[A-Z0-9][A-Z0-9 ./-]{2,24}[A-Z0-9]))(?![\\p{L}\\d])','iu')); if(m&&W.test(m[1])&&!daten(m[1]).length) return m[1].trim();
    const f=feld(z,L,W); if(f&&!daten(f).length) return f;
    const c=d.codes?.find(c=>/^(?=.*\d{3})[A-Z0-9-]{4,20}$/i.test(c.t||'')); if(c) return c.t;
    const alle=[...new Set([...txt.matchAll(/(?<![\d.,:/+-])(?:\d{6,16}|(?=[A-Z0-9]*\d{2})(?=[A-Z0-9]*[A-Z])[CFGHJKLMNPRTVWXYZ0-9]{9})(?![\d.,:/-]|\p{L})/gu)].filter(x=>!/tel|fax|mobil|notruf/i.test(txt.slice(Math.max(0,x.index-14),x.index))).map(x=>x[0]))]; return alle.length===1?alle[0]:'';
  }
  function gueltig(txt){ // „gültig bis 12/27“: letzter Tag des Monats
    const m=txt.match(/(?:gültig(?: bis)?|valid(?: thru| until| to)?|expir\p{L}*|ablauf\p{L}*)\D{0,16}(?<![\d.])(0?[1-9]|1[0-2])\s?[/.]\s?(20\d\d|\d\d)(?![\d./])/iu); if(!m) return '';
    const j=+m[2]<100?2000+ +m[2]:+m[2]; return new Date(Date.UTC(j,+m[1],0)).toISOString().slice(0,10);
  }
  function fuelle(seiten,d){
    seiten=seiten.map(x=>Object.assign(vor(x),{mrz0:x.mrz})); const z=seiten.flat(), txt=z.map(a=>a.s).join('\n'), l=txt.toLowerCase();
    const setze=(k,v)=>{if(v&&!d[k])d[k]=v};
    if(!d.art) d.art=/boarding ?pass|bordkarte|flugnummer|flight|abflug|\bgate\b/.test(l)?'flug':/fahrkarte|deutsche bahn|\bice ?\d|\bhbf\b|zugbindung|flixtrain|sparpreis/.test(l)?'bahn':AUSWEIS.test(z.slice(0,6).map(a=>a.s).join('\n'))?'ausweis':'event';
    const ds=daten(txt), g=d.art==='ausweis';
    if(g){
      const M=mrz(seiten.map(x=>x.mrz0||'').join('\n')+'\n'+txt); setze('nr',M.nr); setze('datum',M.datum); setze('titel',M.titel);
      setze('titel',(txt.match(AUSWEIS)||[])[0]?.replace(/[^\p{L} -]+/gu,'').trim().toLowerCase().replace(/(^|[ -])\p{L}/gu,x=>x.toUpperCase()));
      setze('datum',ds.filter(x=>x.d>=heute()).find(x=>/gültig|bis|valid|expir|ablauf/i.test(x.vor))?.d||daten(feld(z,'gültig(?: bis)?|valid(?: until)?|ablaufdatum|date of expiry',/\d{4}/))[0]?.d||gueltig(txt));
      if(!M.titel) setze('nr',kartennummer(z,txt,d)); // passt die Prüfziffer nicht, bleibt die Nummer lieber leer
    }else{
      const k=ds.filter(x=>x.d>=heute()&&!NEBEN.test(x.zeile)), TAG=/\b(?:Mo|Di|Mi|Do|Fr|Sa|So)(?:\.|,|\s|\p{Ll}*tag|ttwoch|nnabend)/u, t=k.find(x=>x.z&&TAG.test(x.vor))||k.find(x=>x.z)||k.find(x=>x.j&&TAG.test(x.vor))||k.find(x=>x.j)||k[0]||ds.find(x=>x.z&&!NEBEN.test(x.zeile));
      setze('datum',t?.d);
      const label=feld(z,'beginn|start|uhrzeit|abflug|abfahrt|departure|showtime|zeit',/\d[:.]\d\d/), nach=txt.match(/(?:beginn|anstoß|anpfiff|abflug|abfahrt|start|departure|(?<!einlass )\bab)\b[^\d\n]{0,12}(\d{1,2}[:.]\d\d)(?![.:]?\d)/i), vor=txt.match(/(?<![\d.:])(\d{1,2}[:.]\d\d)(?:\s?Uhr)?\s*(?:beginn|abflug|abfahrt)/i);
      setze('zeit',zeitIn(nach?.[1]||label||vor?.[1]||'')||t?.z||(d.datum&&(txt.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s?Uhr/)?zeitIn(txt):'')));
      if(!d.codes?.some(c=>c.sitz)){
        const o=sitz(z);
        if(d.art==='event'){for(const k of ['bereich','reihe','platz'])setze(k,o[k])}
        else setze('platz',d.art==='flug'?o.platz:sitzText({wagen:o.wagen,reihe:o.reihe,platz:o.platz}));
      }
      const ein=txt.match(/(?<!(?:beim|zum|am|vor|dem|den)\s)(?:einlass|einlaß|doors)\D{0,14}(\d{1,2}[:.]\d\d)(?![.:]?\d)/i); // „beim Einlass vorlegen. 12.12.2026“ ist keine Einlasszeit
      if(ein&&!d.notiz&&zeitIn(ein[1])&&(!d.zeit||zeitIn(ein[1])<d.zeit)) d.notiz='Einlass '+ein[1].replace('.',':')+' Uhr';
    }
    if(d.art==='flug') flug(z,txt,setze); if(d.art==='bahn') bahn(z,txt,setze);
    if(REISE(d)) d.titel||=strecke(d); // aus einer Überschrift wie „Lufthansa“ wird keine Strecke
    else if(!d.titel) d.titel=titel(seiten.find(s=>s.length)||[]);
    if(!g){
      if(d.art==='flug') setze('ort',(feld(z,'gate',/^[A-Z]?\d{1,3}[A-Z]?$/)||'').replace(/^/,'Gate ').replace(/^Gate $/,''));
      else if(d.art!=='bahn') setze('ort',ort(z,d.titel));
    }
    const NR=(g?'(?:ausweis|mitglieds?|karten|kunden|leser|versicherten)[- ]?(?:nummer|nr\\.?)|':'')+'buchungs(?:nummer|code|nr\\.?)|auftrags(?:nummer|nr\\.?)|bestell(?:nummer|nr\\.?)|reservierungs(?:nummer|code)|ticket(?:nummer|[- ]?nr\\.?|[- ]?id)|booking (?:reference|code|number)|order (?:number|id)|pnr';
    const nm=txt.match(new RegExp('(?:'+NR+')\\s*[:#.]?[ \\t]*([A-Z0-9][A-Z0-9 -]{3,28}[A-Z0-9])(?![\\p{L}\\d])','iu')), ok=s=>/\d/.test(s)||/^[A-Z]{6}$/.test(s);
    if(nm&&ok(nm[1])&&!/[a-z]{3}/.test(nm[1])) setze('nr',nm[1].trim()); else setze('nr',feld(z,NR,/^(?=.*\d|[A-Z]{6}$)[A-Z0-9][A-Z0-9 -]{3,28}$/));
  }
  // Einträge aus der ersten Fassung hatten nur ein Feld „Platz“
  const alt=t=>{if(t.art!=='event'||t.reihe!=null||!/Reihe|Block|,/.test(t.platz||''))return t;const o=sitz(t.platz.split(/,\s*/).map((s,i)=>({s,x:0,y:i*99,h:9})));return o.platz||o.reihe||o.bereich?{...t,bereich:o.bereich||'',reihe:o.reihe||'',platz:o.platz||(t.platz.split(/,\s*/).find(x=>/^\d{1,4}$/.test(x))||'')}:t};
  return {fuelle,sitz,sitzText,alt,teile,strecke,mrz};
})();
