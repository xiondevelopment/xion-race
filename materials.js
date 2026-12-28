/* Procedural PBR texture sets (albedo, normal, roughness/metalness, emissive) for three.js r128.
   Tiles are sized in metres so geometry can map them at real-world scale. */
window.XionMat=(function(){
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true});return c};
 const prng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const gray=v=>{v=Math.max(0,Math.min(255,v|0));return`rgb(${v},${v},${v})`};
 /* Height canvas to tangent-space normal map. Wraps at the edges so tiles stay seamless. */
 function normalFrom(hc,strength){
  const w=hc.width,h=hc.height,src=hc.getContext('2d').getImageData(0,0,w,h).data,out=mk(w,h),ox=out.getContext('2d'),img=ox.createImageData(w,h),d=img.data;
  const H=(x,y)=>src[(((y+h)%h)*w+((x+w)%w))*4]/255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const dx=H(x+1,y-1)+2*H(x+1,y)+H(x+1,y+1)-H(x-1,y-1)-2*H(x-1,y)-H(x-1,y+1);
   const dy=H(x-1,y+1)+2*H(x,y+1)+H(x+1,y+1)-H(x-1,y-1)-2*H(x,y-1)-H(x+1,y-1);
   let nx=-dx*strength,ny=dy*strength,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
   const i=(y*w+x)*4;d[i]=(nx*.5+.5)*255;d[i+1]=(ny*.5+.5)*255;d[i+2]=(nz*.5+.5)*255;d[i+3]=255
  }
  ox.putImageData(img,0,0);return out
 }
 const tex=(THREE,c,srgb,aniso)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=aniso;return t};
 const sets={};
 /* ---------- Curtain wall: 4 bays x 2 floors = 6.0 m x 7.2 m ---------- */
 const GLASS={w:6,h:7.2};
 function glassLayers(S,tint,seed,layer){
  const c=mk(S,S),x=c.getContext('2d'),r=prng(seed),bays=4,floors=2,bw=S/bays,fh=S/floors;
  const mull=Math.max(3,S*.0125),trans=Math.max(3,S*.009),spand=fh*.3;
  // layer: 'a' albedo, 'h' height, 'o' rough/metal packed, 'e' emissive
  const fill={a:'#7d858c',h:gray(255),o:'rgb(255,118,215)',e:'#000'}[layer];
  x.fillStyle=layer==='e'?'#000':fill;x.fillRect(0,0,S,S);
  for(let f=0;f<floors;f++)for(let b=0;b<bays;b++){
   const x0=b*bw+mull/2,x1=(b+1)*bw-mull/2,y0=f*fh+trans/2,y1=(f+1)*fh-trans/2;
   const sp0=y1-spand;               // spandrel panel sits at the bottom of each floor
   const pw=x1-x0,gh=sp0-y0-trans;
   const rc=prng(1000+f*17+b*5),kind=rc(),shade=rc()*.12-.06,drop=gh*(.25+rc()*.7);
   // vision glass
   if(layer==='a'){
    const g=x.createLinearGradient(0,y0,0,sp0);g.addColorStop(0,tint[0]);g.addColorStop(1,tint[1]);x.fillStyle=g;x.fillRect(x0,y0,pw,gh);
    const v=shade;x.fillStyle=v>0?`rgba(255,255,255,${v})`:`rgba(0,0,0,${-v})`;x.fillRect(x0,y0,pw,gh);
    if(kind<.14){ // roller blind, partly drawn
     x.fillStyle='#cfc8b8';x.fillRect(x0,y0,pw,drop);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(x0,y0+drop-2,pw,2)
    }
    x.fillStyle=tint[2];x.fillRect(x0,sp0,pw,spand-trans) // spandrel
    x.fillStyle='rgba(255,255,255,.05)';for(let k=0;k<5;k++)x.fillRect(x0,sp0+k*spand/5,pw,1)
   }else if(layer==='h'){
    x.fillStyle=gray(95);x.fillRect(x0,y0,pw,gh);x.fillStyle=gray(150);x.fillRect(x0,sp0,pw,spand-trans);
    x.fillStyle=gray(215);x.fillRect(x0-mull*.3,y0-trans*.3,mull*.3,gh+trans*.6);x.fillRect(x1,y0-trans*.3,mull*.3,gh+trans*.6)
   }else if(layer==='o'){ // G = roughness, B = metalness
    x.fillStyle=kind<.14?'rgb(255,185,0)':'rgb(255,22,215)';x.fillRect(x0,y0,pw,gh);
    x.fillStyle='rgb(255,92,70)';x.fillRect(x0,sp0,pw,spand-trans)
   }else if(layer==='e'&&kind>.94){
    const g=x.createLinearGradient(0,y0,0,sp0);g.addColorStop(0,'#ffd9a0');g.addColorStop(1,'#ffb866');x.fillStyle=g;x.fillRect(x0,y0,pw,gh)
   }
  }
  return c
 }
 function glassSet(THREE,variant,size,aniso){
  const tints=[
   ['#7ea6c4','#2a4a63','#1d2b38'],   // blue
   ['#8fb4ae','#2f5a55','#202f2e'],   // green
   ['#b49a7a','#5c4a38','#2d2822'],   // bronze
   ['#9fb2c0','#4c5f70','#252d36']    // steel
  ][variant%4];
  const small=Math.max(256,size>>1);
  const albedo=tex(THREE,glassLayers(size,tints,11+variant*7,'a'),true,aniso);
  const emissive=tex(THREE,glassLayers(small,tints,11+variant*7,'e'),true,aniso);
  if(!sets.glassShared){
   const hc=glassLayers(size,tints,5,'h'),orm=glassLayers(small,tints,5,'o');
   sets.glassShared={normal:tex(THREE,normalFrom(hc,3.2),false,aniso),orm:tex(THREE,orm,false,aniso)}
  }
  return{albedo,emissive,normal:sets.glassShared.normal,orm:sets.glassShared.orm}
 }
 /* ---------- Punched-window masonry: 3 bays x 2 floors = 6.0 m x 7.2 m ---------- */
 function stoneLayers(S,tone,seed,layer){
  const c=mk(S,S),x=c.getContext('2d'),r=prng(seed),bays=3,floors=2,bw=S/bays,fh=S/floors;
  if(layer==='a'){x.fillStyle=tone;x.fillRect(0,0,S,S);
   for(let i=0;i<S*S/40;i++){const v=r()>.5?255:0;x.fillStyle=`rgba(${v},${v},${v},${.02+r()*.05})`;const s=1+r()*2;x.fillRect(r()*S,r()*S,s,s)}
   for(let i=0;i<14;i++){const px=r()*S,py=r()*S,rad=S*(.08+r()*.18),g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,`rgba(${r()>.5?'0,0,0':'255,250,240'},${.035+r()*.04})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-rad,py-rad,rad*2,rad*2)}
  }else if(layer==='h'){x.fillStyle=gray(170);x.fillRect(0,0,S,S);for(let i=0;i<S*S/30;i++){x.fillStyle=gray(120+r()*110);x.fillRect(r()*S,r()*S,1.4,1.4)}}
  else if(layer==='o'){x.fillStyle='rgb(255,215,0)';x.fillRect(0,0,S,S)}
  else{x.fillStyle='#000';x.fillRect(0,0,S,S)}
  for(let f=0;f<floors;f++){
   // precast panel joint at each floor line
   const jy=f*fh+fh*.97;
   if(layer==='a'){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,jy,S,2)}
   else if(layer==='h'){x.fillStyle=gray(40);x.fillRect(0,jy,S,Math.max(2,S*.003))}
   for(let b=0;b<bays;b++){
    const cx=b*bw+bw/2,ww=bw*.56,wh=fh*.5,wx=cx-ww/2,wy=f*fh+fh*.16;
    const rc=prng(2000+f*13+b*3),lit=rc()>.95,blind=rc()<.12,bl=.3+rc()*.6;
    if(layer==='a'){
     for(let k=0;k<6;k++){x.fillStyle=`rgba(0,0,0,${.07+k*.03})`;const g=(6-k)*1.6;x.fillRect(wx-g,wy-g,ww+g*2,wh+g*2)} // reveal shadow
     const g=x.createLinearGradient(0,wy,0,wy+wh);g.addColorStop(0,'#7e9ab0');g.addColorStop(.35,'#2b3b4a');g.addColorStop(1,'#141c24');x.fillStyle=g;x.fillRect(wx,wy,ww,wh);
     if(blind){x.fillStyle='#bdb6a6';x.fillRect(wx,wy,ww,wh*bl)}
     x.fillStyle='#d9d3c4';x.fillRect(wx-ww*.08,wy+wh,ww*1.16,fh*.035);                        // projecting sill
     x.fillStyle='rgba(60,50,40,.16)';for(let s=0;s<3;s++){const sx=wx+r()*ww;x.fillRect(sx,wy+wh+fh*.035,1.5+r()*3,fh*(.15+r()*.28))}  // rain streaks below sill
     x.fillStyle='#e8e2d4';x.fillRect(wx+ww/2-1,wy,2,wh);x.fillRect(wx,wy+wh*.38,ww,2)          // frame
    }else if(layer==='h'){
     for(let k=0;k<6;k++){x.fillStyle=gray(170-(k+1)*22);const g=(6-k)*1.6;x.fillRect(wx-g,wy-g,ww+g*2,wh+g*2)}
     x.fillStyle=gray(30);x.fillRect(wx,wy,ww,wh);x.fillStyle=gray(215);x.fillRect(wx-ww*.08,wy+wh,ww*1.16,fh*.035);
     x.fillStyle=gray(120);x.fillRect(wx+ww/2-1,wy,2,wh);x.fillRect(wx,wy+wh*.38,ww,2)
    }else if(layer==='o'){x.fillStyle=blind?'rgb(255,190,0)':'rgb(255,20,200)';x.fillRect(wx,wy,ww,wh)}
    else if(layer==='e'&&lit){x.fillStyle='#ffc47a';x.fillRect(wx,wy,ww,wh*.9)}
   }
  }
  return c
 }
 function stoneSet(THREE,variant,size,aniso){
  const tone=['#cbbfa6','#a4a49e'][variant%2],small=Math.max(256,size>>1);
  const albedo=tex(THREE,stoneLayers(size,tone,31+variant*5,'a'),true,aniso);
  const emissive=tex(THREE,stoneLayers(small,tone,31+variant*5,'e'),true,aniso);
  const key='stone'+variant;
  if(!sets[key])sets[key]={normal:tex(THREE,normalFrom(stoneLayers(size,tone,31+variant*5,'h'),4.2),false,aniso),orm:tex(THREE,stoneLayers(small,tone,31+variant*5,'o'),false,aniso)};
  return{albedo,emissive,normal:sets[key].normal,orm:sets[key].orm}
 }
 /* ---------- Cast concrete with form-tie holes and tide marks: 4 m x 4 m ---------- */
 function concreteSet(THREE,size,aniso){
  if(sets.concrete)return sets.concrete;
  const r=prng(77),S=size,a=mk(S,S),h=mk(S,S),o=mk(S>>1,S>>1),xa=a.getContext('2d'),xh=h.getContext('2d'),xo=o.getContext('2d');
  xa.fillStyle='#b9b9b4';xa.fillRect(0,0,S,S);xh.fillStyle=gray(150);xh.fillRect(0,0,S,S);
  const wrapDot=(ctx,x,y,rad,fn)=>{for(const dx of[-S,0,S])for(const dy of[-S,0,S]){const px=x+dx,py=y+dy;if(px<-rad||py<-rad||px>S+rad||py>S+rad)continue;fn(ctx,px,py)}};
  for(let i=0;i<46;i++){const px=r()*S,py=r()*S,rad=S*(.06+r()*.2),dark=r()>.5;wrapDot(xa,px,py,rad,(ctx,x,y)=>{const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,dark?'rgba(40,42,40,.055)':'rgba(255,255,250,.05)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,rad*2,rad*2)})}
  for(let i=0;i<S*S/22;i++){const v=r()>.5?255:0,s=r()<.1?2:1;xa.fillStyle=`rgba(${v},${v},${v},${.03+r()*.07})`;const px=r()*S,py=r()*S;xa.fillRect(px,py,s,s);xh.fillStyle=gray(100+r()*110);xh.fillRect(px,py,s,s)}
  for(let i=0;i<S*S/1600;i++){const px=r()*S,py=r()*S,rad=.8+r()*2.2;xa.fillStyle='rgba(30,30,28,.55)';xa.beginPath();xa.arc(px,py,rad,0,7);xa.fill();xh.fillStyle=gray(25);xh.beginPath();xh.arc(px,py,rad,0,7);xh.fill()}  // air voids
  const panelW=S/3,panelH=S/4;                                                                   // 1.33 m x 1 m form panels
  for(let i=0;i<=3;i++){const px=i*panelW;xa.fillStyle='rgba(30,30,28,.32)';xa.fillRect(px-1,0,2,S);xh.fillStyle=gray(60);xh.fillRect(px-1.5,0,3,S)}
  for(let j=0;j<=4;j++){const py=j*panelH;xa.fillStyle='rgba(30,30,28,.32)';xa.fillRect(0,py-1,S,2);xh.fillStyle=gray(60);xh.fillRect(0,py-1.5,S,3)}
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)for(const[ox,oy]of[[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){ // form-tie holes
   const px=i*panelW+panelW*ox,py=j*panelH+panelH*oy;xa.fillStyle='rgba(25,25,24,.7)';xa.beginPath();xa.arc(px,py,S*.0055,0,7);xa.fill();xh.fillStyle=gray(10);xh.beginPath();xh.arc(px,py,S*.0055,0,7);xh.fill();
   const g=xa.createLinearGradient(0,py,0,py+S*.14);g.addColorStop(0,'rgba(45,40,34,.16)');g.addColorStop(1,'rgba(45,40,34,0)');xa.fillStyle=g;xa.fillRect(px-S*.003,py,S*.006,S*.14)  // rust bleed
  }
  for(let i=0;i<70;i++){const px=r()*S,py=r()*S,len=S*(.1+r()*.35),g=xa.createLinearGradient(0,py,0,py+len);g.addColorStop(0,'rgba(35,35,32,0)');g.addColorStop(.3,`rgba(35,35,32,${.05+r()*.07})`);g.addColorStop(1,'rgba(35,35,32,0)');xa.fillStyle=g;xa.fillRect(px,py,1+r()*3,len)} // tide marks
  xo.fillStyle='rgb(255,232,0)';xo.fillRect(0,0,S>>1,S>>1);for(let i=0;i<(S>>1)*(S>>1)/50;i++){xo.fillStyle=`rgba(255,${190+r()*65|0},0,1)`;xo.fillRect(r()*(S>>1),r()*(S>>1),2,2)}
  return sets.concrete={albedo:tex(THREE,a,true,aniso),normal:tex(THREE,normalFrom(h,3),false,aniso),orm:tex(THREE,o,false,aniso)}
 }
 /* ---------- Painted structural steel with seams and rivet lines: 3 m x 3 m ---------- */
 function steelSet(THREE,size,aniso){
  if(sets.steel)return sets.steel;
  const r=prng(91),S=size,a=mk(S,S),h=mk(S,S),o=mk(S>>1,S>>1),xa=a.getContext('2d'),xh=h.getContext('2d'),xo=o.getContext('2d');
  xa.fillStyle='#f2f2f2';xa.fillRect(0,0,S,S);xh.fillStyle=gray(150);xh.fillRect(0,0,S,S);
  for(let i=0;i<S*S/16;i++){const v=r()>.5?255:0;xa.fillStyle=`rgba(${v},${v},${v},${.03+r()*.05})`;const px=r()*S,py=r()*S;xa.fillRect(px,py,1.5,1.5);xh.fillStyle=gray(120+r()*70);xh.fillRect(px,py,1.5,1.5)}
  for(let i=0;i<30;i++){const px=r()*S,py=r()*S,rad=S*(.05+r()*.12),g=xa.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,'rgba(0,0,0,.07)');g.addColorStop(1,'rgba(0,0,0,0)');xa.fillStyle=g;xa.fillRect(px-rad,py-rad,rad*2,rad*2)}
  const cell=S/3;
  for(let i=0;i<=3;i++){const p=i*cell;xa.fillStyle='rgba(0,0,0,.28)';xa.fillRect(p-1,0,2,S);xa.fillRect(0,p-1,S,2);xh.fillStyle=gray(70);xh.fillRect(p-1.5,0,3,S);xh.fillRect(0,p-1.5,S,3)}
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=1;k<12;k++){for(const[px,py]of[[i*cell+k*cell/12,j*cell+cell*.06],[i*cell+k*cell/12,j*cell+cell*.94]]){xa.fillStyle='rgba(255,255,255,.18)';xa.beginPath();xa.arc(px-.6,py-.6,S*.004,0,7);xa.fill();xa.fillStyle='rgba(0,0,0,.35)';xa.beginPath();xa.arc(px+.5,py+.5,S*.004,0,7);xa.fill();xh.fillStyle=gray(235);xh.beginPath();xh.arc(px,py,S*.0045,0,7);xh.fill()}}
  xo.fillStyle='rgb(255,110,150)';xo.fillRect(0,0,S>>1,S>>1);
  return sets.steel={albedo:tex(THREE,a,true,aniso),normal:tex(THREE,normalFrom(h,2.6),false,aniso),orm:tex(THREE,o,false,aniso)}
 }
 /* ---------- Bitumen and gravel roof: 4 m x 4 m ---------- */
 function roofSet(THREE,size,aniso){
  if(sets.roof)return sets.roof;
  const r=prng(55),S=size,a=mk(S,S),h=mk(S,S),xa=a.getContext('2d'),xh=h.getContext('2d');
  xa.fillStyle='#5d5f61';xa.fillRect(0,0,S,S);xh.fillStyle=gray(120);xh.fillRect(0,0,S,S);
  for(let i=0;i<S*S/10;i++){const v=70+r()*120,s=1+r()*2,px=r()*S,py=r()*S;xa.fillStyle=`rgba(${v},${v},${v*.97|0},.55)`;xa.fillRect(px,py,s,s);xh.fillStyle=gray(90+r()*160);xh.fillRect(px,py,s,s)}
  for(let i=0;i<22;i++){const px=r()*S,py=r()*S,rad=S*(.05+r()*.12),g=xa.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,'rgba(20,20,22,.22)');g.addColorStop(1,'rgba(0,0,0,0)');xa.fillStyle=g;xa.fillRect(px-rad,py-rad,rad*2,rad*2)}
  return sets.roof={albedo:tex(THREE,a,true,aniso),normal:tex(THREE,normalFrom(h,2.2),false,aniso)}
 }
 return{GLASS,glassSet,stoneSet,concreteSet,steelSet,roofSet}
})();
