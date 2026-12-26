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
  const fussball=s=>!ANDERES.test(s)&&(HSV.test(s)||WETTBEWERB.test(s)||VEREIN.test(s)&&GEGEN.test(s));
  /* Kategorie eines Events: t.kat ist die eigene Wahl („allg“ = keine), sonst entscheiden Titel und Spielstätte.
     Ganze Wörter stehen zwischen ‹ ›, ¬ heißt Wortende, weil \b keine Umlaute kennt. */
  const re=q=>new RegExp(q.replace(/‹/g,'(?<!\\p{L})(?:').replace(/›/g,')(?!\\p{L})').replace(/¬/g,'(?!\\p{L})'),'iu');
  const EIS=re('(?:holiday|disney) on ice|eisrevue|eisgala|eiskunstlauf|eisshow'),
    COMEDY=re('comedy|comedian|kabarett|satire|stand.?up|‹impro›|improtheater|lachen|quatsch|sträter|dieter nuhr|mario barth|mittermeier|kebekus|lobrecht|kaya yanar|atze schröder|bülent ceylan|hazel brugger|olaf schubert|ralf schmitz|chris tall|sascha grammel|markus krebs|johann könig|martin rütter|cosar|teclebrhan|otto waalkes|hirschhausen'),
    THEATER=re('theater|musical|schauspiel|‹oper›|operette|ballett|varieté|zirkus|circus|revue|tragödie|komödie|krimidinner|puppenspiel|hamlet|‹faust›|macbeth|zauberflöte|la traviata|‹carmen›|nussknacker|schwanensee|könig der löwen|eiskönigin|tanz der vampire|starlight express|phantom der oper|harry potter|mamma mia|‹hamilton›|‹wicked›|zurück in die zukunft'),
    KLASSIK=re('klassik|philharmoni|s[iy](?:n|m)[fp]h?oni|orchester|kammermusik|kammerkonzert|quartett|klavierabend|liederabend|orgel|oratorium|requiem|passion¬|‹(?:chor|messe in|bach|händel|haydn|mozart|beethoven|schubert|schumann|brahms|bruckner|mahler|verdi|vivaldi|dvo[rř]ák|tschaikowsk[yi])›|h-moll-messe'),
    POP=re('‹(?:pop|rock|jazz|band|live|tour|tournee|konzert|concert|festival|rap|metal|indie|unplugged|world tour)›|hip.?hop|popkonzert|rockkonzert|open.?air|(?:tour|tournee) ?20\\d\\d|die ärzte|toten hosen|grönemeyer|coldplay|helene fischer|lindenberg|deichkind|ed sheeran|taylor swift|peter fox|‹(?:nena|sido|cro|kraftklub|provinz|apache 207|ayliva|metallica|rammstein)›'),
    NICHTS=re('‹(?:kino|film|lesung|vortrag|messe|kongress|flohmarkt|workshop|kurs)›|cinemaxx|cinestar|cineplex|planetarium|museum|tierpark|hagenbeck|wunderland'),
    ORT_COMEDY=re('alma hoppe|polittbüro|comedy'),
    ORT_POP=re('waldbühne|stadtpark|barclay|o2 world|uber arena|arena¬|stadion|sporthalle|trabrennbahn|große freiheit|‹(?:docks|fabrik|mojo|knust|logo)›|markthalle|uebel|gr(?:ue|ü)nspan|stage club|edelfettwerk|cotton club|birdland|musikclub'),
    ORT_KLASSIK=re('philharmonie|laeisz|musikhalle|konzerthaus|‹michel›|st\\. michaelis|gewandhaus|musikschule|kirche¬'),
    ORT_THEATER=re('theater|schauspielhaus|kammerspiele|‹(?:staats)?oper›|opernhaus|tivoli|schmidtchen|ohnsorg|thalia|operettenhaus|neue flora|kampnagel|varieté|bühne|festspielhaus|admiralspalast');
  function erkannt(t){
    const s=t.titel||'', o=t.ort||'';
    return fussball(s)?'fussball':EIS.test(s)?'eis':COMEDY.test(s)?'comedy':THEATER.test(s)?'theater':KLASSIK.test(s)?'klassik':ANDERES.test(s)||NICHTS.test(s+' '+o)?'':
      ORT_COMEDY.test(o)?'comedy':ORT_KLASSIK.test(o)?'klassik':POP.test(s)||ORT_POP.test(o)?'pop':ORT_THEATER.test(o)?'theater':'';
  }
  const KAT={fussball:'Fußball',theater:'Theater',comedy:'Comedy',klassik:'Klassik',pop:'Pop',eis:'Holiday on Ice',allg:'Andere'};
  const kat=t=>t.art!=='event'?'':t.kat in KAT?t.kat==='allg'?'':t.kat:erkannt(t), spiel=t=>kat(t)==='fussball';
  const hsv=t=>spiel(t)&&HSV.test(t.titel);
  const feld='<svg class="platz" viewBox="0 0 200 100" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="#fff" stroke-width="1.2" aria-hidden="true"><path d="M138-60v220M200 18h-22v64h22M200 34h-9v32h9M178 38a14 14 0 0 0 0 24"/><circle cx="138" cy="50" r="24"/><circle cx="138" cy="50" r="1.300" fill="#fff"/></svg>';
  return {KAT,kat,erkannt,spiel,hsv,feld,HSVBLAU:'#1e5cb3',rgb,dunkelheit,karte:(h,k)=>`hsl(${h} ${Math.round(75*k/100)}% ${dunkelheit(h,k)}%)`};
})();
