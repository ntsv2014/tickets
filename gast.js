'use strict';
{
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag=d=>/^\d{4}-\d\d-\d\d$/.test(d)?new Date(d+'T12:00:00').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'long',year:'numeric'}):'';
// wie in der App: Weiß bleibt auf der Kopfzeile lesbar
const farbe=(w,t)=>{if(!w)return Farbe.hsv(t)?` style="--c:${Farbe.HSVBLAU}"`:'';const [h,s]=w.slice(3).split(',').map(Number);return ` style="--c:${Farbe.karte(h,s)}"`};
async function zeige(){
  let k; try{k=await Weitergabe.lies(location.hash.slice(1))}catch{$('#main').innerHTML='<div class="leer">Dieser Link ist unvollständig. Bitte den QR-Code noch einmal scannen.</div>';return}
  const art=['event','flug','bahn','sonst'].includes(k.a)?k.a:'sonst', wann=[tag(k.d),k.z&&k.z+' Uhr'].filter(Boolean).join(', '), sitz=[k.b,k.r&&'Reihe '+k.r,k.p&&(/^\d+\w?$/.test(k.p)?'Platz ':'')+k.p,k.l!==k.w?k.l:''].filter(Boolean).join(' · ');
  const sicht={art,titel:k.ti,kat:k.kat}, sp=Farbe.spiel(sicht), P=art==='event'?Plan.teile({ort:k.o},{bereich:k.b,reihe:k.r,platz:k.b?'':k.l!==k.w?k.l:''}):{vorn:'',bild:'',wege:''};
  document.title=k.ti||'Ticket';
  $('#main').innerHTML=`<div class="eng"><div class="pass ${art}${sp?' spiel':''}"${farbe(k.farbe,sicht)}><div class="kopf">${sp?Farbe.feld:''}<b>${esc(k.ti)}</b><span>${esc(wann)}</span></div><div class="seite">${k.w?`<div class="wer">${esc(k.w)}</div>`:''}${k.codes.map((c,i)=>`<div class="code ${/PDF417/i.test(c.f)?'pdf417':Import.linear(c.f)?'breit':''}"><img alt="${esc(c.f)}" data-c="${i}">${Import.linear(c.f)?`<small>${esc(c.t)}</small>`:''}</div>`).join('')}</div>
    <div class="felder">${k.o?`<div class="ganz"><span>Ort</span><b>${esc(k.o)}</b></div>`:''}${sitz?`<div class="ganz"><span>Platz</span><b>${esc(sitz)}</b></div>`:''}</div>${P.vorn}${P.bild||P.wege?`<details class="lage"><summary>${P.bild?'Lageplan und Weg':'Weg'}</summary>${P.bild}${P.wege}</details>`:''}</div>
    <button class="btn" id="bild" style="width:100%">Als Bild speichern</button><p class="foot">Als Bild in der Galerie ist das Ticket auch ohne Netz da.</p></div>`;
  try{for(const im of document.querySelectorAll('img[data-c]')){im.src=await Import.bild(k.codes[+im.dataset.c]);await im.decode();Import.groesse(im)}}
  catch{$('#main').insertAdjacentHTML('afterbegin','<div class="hinweis" role="alert">Der Code ließ sich nicht zeichnen. Bitte die Seite neu laden.</div>');$('#bild').disabled=true;return}
  $('#bild').onclick=()=>bild(k,wann,sitz);
  try{await navigator.wakeLock?.request('screen')}catch{}
}
async function bild(k,wann,sitz){
  const ims=[...document.querySelectorAll('img[data-c]')], c=document.createElement('canvas'), g=c.getContext('2d'), B=1080, zeilen=[[k.ti,'700 54px'],[wann,'36px'],[k.o,'36px'],[sitz,'600 40px'],[k.w,'700 46px']].filter(z=>z[0]);
  const F=' system-ui,"Segoe UI",Roboto,sans-serif', um=[];
  for(const [t,f] of zeilen){g.font=f+F;let l='';for(const w of t.split(' ')){if(l&&g.measureText(l+' '+w).width>B-120){um.push([l,f]);l=w}else l=l?l+' '+w:w}um.push([l,f])}
  const m=ims.map((im,i)=>{const li=Import.linear(k.codes[i].f),b=li||/PDF417/i.test(k.codes[i].f)?940:Math.round(2.6*(parseFloat(im.style.getPropertyValue('--q'))||240));return [im,b,li?300:Math.round(b*im.naturalHeight/im.naturalWidth)]});
  c.width=B; c.height=80+um.length*62+m.reduce((a,x)=>a+x[2]+60,0)+40;
  g.fillStyle='#fff';g.fillRect(0,0,B,c.height);g.fillStyle='#111';g.textAlign='center';let y=100;
  for(const [t,f] of um){g.font=f+F;g.fillText(t,B/2,y);y+=62}
  g.imageSmoothingEnabled=false; for(const [im,b,h] of m){g.drawImage(im,(B-b)/2,y,b,h);y+=h+60}
  const a=document.createElement('a');a.download=(dateiname(k.ti+' '+k.w)||'Ticket')+'.png';
  c.toBlob(b=>{const u=URL.createObjectURL(b);a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)},'image/png');
}
addEventListener('hashchange',zeige); zeige();
}
