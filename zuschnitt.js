'use strict';
/* Fotos beschneiden wie in der Nebenkosten-App (Repo nebenkosten): Blatt als größte helle Fläche finden, entzerren, Rand weg.
   Ergebnis null, wenn sich kein Blatt klar abhebt. */
const Zuschnitt=(()=>{
  function blattEcken(c){
    const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,n=W*H,sc=new Float32Array(n);
    for(let i=0;i<n;i++){const r=d[4*i],g=d[4*i+1],b=d[4*i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);sc[i]=(r+g+b)/3-1.2*(mx-mn)}
    const hist=new Array(512).fill(0);for(let i=0;i<n;i++)hist[Math.max(0,Math.min(511,Math.round(sc[i]+256)))]++;
    let sum=0;for(let t=0;t<512;t++)sum+=t*hist[t];let sB=0,wB=0,best=0,th=0;
    for(let t=0;t<512;t++){wB+=hist[t];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=t*hist[t];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;th=t}}
    const fg=new Uint8Array(n);for(let i=0;i<n;i++)fg[i]=sc[i]+256>th?1:0;
    // größte zusammenhängende helle Fläche
    const lab=new Int32Array(n),st=new Int32Array(n);let bestL=0,bestN=0,L=0;
    for(let i=0;i<n;i++){if(!fg[i]||lab[i])continue;L++;let sp=0,cnt=0;st[sp++]=i;lab[i]=L;
      while(sp){const p=st[--sp];cnt++;const x=p%W,y=(p-x)/W;
        if(x>0&&fg[p-1]&&!lab[p-1]){lab[p-1]=L;st[sp++]=p-1}if(x<W-1&&fg[p+1]&&!lab[p+1]){lab[p+1]=L;st[sp++]=p+1}
        if(y>0&&fg[p-W]&&!lab[p-W]){lab[p-W]=L;st[sp++]=p-W}if(y<H-1&&fg[p+W]&&!lab[p+W]){lab[p+W]=L;st[sp++]=p+W}}
      if(cnt>bestN){bestN=cnt;bestL=L}}
    if(bestN<0.15*n)return null;
    let tl,tr,br,bl,a=1e9,b2=-1e9,c2=-1e9,d2=1e9;
    for(let i=0;i<n;i++){if(lab[i]!==bestL)continue;const x=i%W,y=(i-x)/W;
      if(x+y<a){a=x+y;tl=[x,y]}if(x+y>b2){b2=x+y;br=[x,y]}if(x-y>c2){c2=x-y;tr=[x,y]}if(x-y<d2){d2=x-y;bl=[x,y]}}
    const q=[tl,tr,br,bl],fl=Math.abs(q.reduce((s,p,i)=>{const r=q[(i+1)%4];return s+p[0]*r[1]-r[0]*p[1]},0))/2;
    if(fl<0.15*n||fl>0.97*n)return null; // zu klein oder schon randlos
    if(bestN<0.8*fl)return null; // Fläche ist kein Viereck
    const mx=q.reduce((s,p)=>s+p[0],0)/4,my=q.reduce((s,p)=>s+p[1],0)/4,ein=.012; // knapp nach innen, damit kein Hintergrundrand bleibt
    return q.map(([x,y])=>[(x+.5+(mx-x)*ein)/W,(y+.5+(my-y)*ein)/H]);
  }
  function homographie(src,dst){ // bildet dst-Punkte auf src-Punkte ab
    const A=[],B=[];for(let i=0;i<4;i++){const[x,y]=dst[i],[u,v]=src[i];
      A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v)}
    for(let i=0;i<8;i++){let m=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];[B[i],B[m]]=[B[m],B[i]];
      for(let r=0;r<8;r++){if(r===i)continue;const f=A[r][i]/A[i][i];for(let k=i;k<8;k++)A[r][k]-=f*A[i][k];B[r]-=f*B[i]}}
    return B.map((b,i)=>b/A[i][i]);
  }
  /* Farbige Kopfleisten gehören zum Ticket, gelten aber nicht als helles Papier: jede Kante so weit nach außen schieben,
     wie sich die Farbe dort deutlich vom Untergrund (Mittel außerhalb des Blatts) unterscheidet. */
  function mitLeisten(c,e){
    const W=c.width, H=c.height, d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data; let P=e.map(([x,y])=>[x*W,y*H]);
    const ton=(x,y)=>{const i=4*((y|0)*W+(x|0)), s=d[i]+d[i+1]+d[i+2]+1; return [d[i]/s,d[i+1]/s,d[i+2]/s]};
    const innen=(x,y)=>{for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4]; if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<0) return false} return true};
    const R=[[],[],[]]; for(let y=0;y<H;y+=3) for(let x=0;x<W;x+=3) if(!innen(x,y)) ton(x,y).forEach((v,i)=>R[i].push(v));
    if(R[0].length<200) return e; const grund=R.map(v=>v.sort((a,b)=>a-b)[v.length>>1]);
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    for(let i=0;i<4;i++){ // Kante P[i]–P[i+1], nach außen entlang der Nachbarkanten
      const j=(i+1)%4, k=(i+2)%4, l=(i+3)%4; let weit=0;
      for(let t=.015;t<=.4;t+=.01){
        const a=mix(P[l],P[i],1+t), b=mix(P[k],P[j],1+t); let n=0, da=0;
        for(let u=.05;u<.96;u+=.02){const p=mix(a,b,u); n++; if(p[0]<0||p[1]<0||p[0]>=W||p[1]>=H) continue; const f=ton(...p); if(Math.hypot(f[0]-grund[0],f[1]-grund[1],f[2]-grund[2])>.1) da++}
        if(da/n>.65) weit=t; else if(t-weit>.045) break;
      }
      if(weit>.03){const a=mix(P[l],P[i],1+weit), b=mix(P[k],P[j],1+weit); P[i]=a; P[j]=b}
    }
    return P.map(([x,y])=>[Math.max(0,Math.min(1,x/W)),Math.max(0,Math.min(1,y/H))]);
  }
  const flaeche=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}), dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  // Bildschirmfotos (PNG oder sehr schmal) haben keinen Tisch im Hintergrund und bleiben, wie sie sind
  const istFoto=(typ,b,h)=>typ!=='image/png'&&Math.max(b,h)/Math.min(b,h)<1.9;
  async function blatt(bm,max=2400){ // ImageBitmap → JPEG als Bytes
    const k0=Math.min(1,400/Math.max(bm.width,bm.height)), kl=flaeche(Math.round(bm.width*k0),Math.round(bm.height*k0));
    kl.getContext('2d',{willReadFrequently:true}).drawImage(bm,0,0,kl.width,kl.height); let e=blattEcken(kl); if(!e) return null; e=mitLeisten(kl,e);
    const k1=Math.min(1,3000/Math.max(bm.width,bm.height)), sw=Math.round(bm.width*k1), sh=Math.round(bm.height*k1), q=flaeche(sw,sh), g=q.getContext('2d',{willReadFrequently:true}); g.drawImage(bm,0,0,sw,sh);
    const s=g.getImageData(0,0,sw,sh).data, P=e.map(([x,y])=>[x*sw,y*sh]); q.width=0;
    let ow=(dist(P[0],P[1])+dist(P[3],P[2]))/2, oh=(dist(P[0],P[3])+dist(P[1],P[2]))/2; const k=Math.min(1,max/Math.max(ow,oh)); ow=Math.round(ow*k); oh=Math.round(oh*k);
    const h=homographie(P,[[0,0],[ow,0],[ow,oh],[0,oh]]), z=flaeche(ow,oh), zg=z.getContext('2d'), im=zg.createImageData(ow,oh), o=im.data;
    for(let y=0;y<oh;y++) for(let x=0;x<ow;x++){
      const X=x+.5, Y=y+.5, w=h[6]*X+h[7]*Y+1, u=Math.max(0,Math.min(sw-1.001,(h[0]*X+h[1]*Y+h[2])/w-.5)), v=Math.max(0,Math.min(sh-1.001,(h[3]*X+h[4]*Y+h[5])/w-.5));
      const x0=u|0, y0=v|0, fx=u-x0, fy=v-y0, i0=4*(y0*sw+x0), i1=i0+4*sw, j=4*(y*ow+x);
      for(let c=0;c<3;c++) o[j+c]=(s[i0+c]*(1-fx)+s[i0+4+c]*fx)*(1-fy)+(s[i1+c]*(1-fx)+s[i1+4+c]*fx)*fy;
      o[j+3]=255;
    }
    zg.putImageData(im,0,0); const b=await new Promise(r=>z.toBlob(r,'image/jpeg',.88)); z.width=0; return b&&new Uint8Array(await b.arrayBuffer());
  }
  return {blatt,istFoto};
})();
