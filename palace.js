// Azure Palace. Distances below are metres relative to the centre of the
// North Beach lot. Local +Z points toward the entrance and the channel.
function createAzurePalace({scene,night,dawn,wall,add,box,sheet,sign,lettering,fixture,shade,parks,
 brass,stone,bright,meadow,lightPool,paint,ring,canopy,colour,patina,grille,pit,foliage,needles}){
 const G=THREE,V=G.Vector3,X=388.5,Z=-371,P=Math.PI,{abs,min,max,sin,cos,hypot,atan2}=Math,r=mulb(186712);
 const ivory=0xeee1c5,cream=0xfaf1dc,sand=0xc0a987,gold=0xc49648,ink=0x162a32,bronze=0x704831,oak=0x75452e,lit=0xffd591;
 const material=(roughness,metalness,options={})=>new G.MeshStandardMaterial({roughness,metalness,...options});
 const tile=(map,repeat,props={})=>{
  const m=material(.58,.07,{map,...props});
  map.wrapS=map.wrapT=G.RepeatWrapping;map.anisotropy=min(6,R.capabilities.getMaxAnisotropy());
  m.customProgramCacheKey=()=> 'palace'+repeat;
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 lengths=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 ext=abs(normal.y)>.5?lengths.xz:vec2(abs(normal.x)>.5?lengths.z:lengths.x,lengths.y);
    vUv=uv*max(vec2(1.),floor(ext/${repeat.toFixed(3)}+.5));`)
  };
  return m
 };
 const limestone=tile(cv(512,512,(c,w,h)=>{
  c.fillStyle='#e6d6bd';c.fillRect(0,0,w,h);
  for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
   c.fillStyle='hsl(38,29%,'+(87+r()*9)+'%)';c.fillRect(128*i+j%2*64,64*j,127,63)
  }
  for(let i=0;i<37000;i++){
   c.fillStyle=r()>.56?'#fff9ec30':'#442e190f';c.fillRect(r()*512,r()*512,1+r()*6,1+r())
  }
 }),4.5);
 const marble=tile(cv(512,512,(c,w,h)=>{
  c.fillStyle='#f6eee3';c.fillRect(0,0,w,h);
  for(let j=0;j<95;j++){
   let x=r()*890-440;
   c.beginPath();c.moveTo(x,0);
   for(let y=1;y<=512;y+=3){x+=2+r()*9-4.5;c.lineTo(x,y)}
   c.lineWidth=1+r()**4*11;c.strokeStyle='#614c4111';c.stroke()
  }
  for(let i=0;i<=4;i++){
   c.fillStyle='#4e423660';c.fillRect(i*128,0,1.4,512);c.fillRect(0,i*128,512,1.4)
  }
 }),5.2,{roughness:.32,metalness:.17});
 const walnut=tile(cv(256,256,(c,w,h)=>{
  c.fillStyle='#ce9a6f';c.fillRect(0,0,w,h);
  for(let j=0;j<1400;j++){
   c.fillStyle=r()>.32?'#411d0c1a':'#ffe7c31f';c.fillRect(r()*256,r()*256,1.6,4+r()*88)
  }
  for(let j=0;j<8;j++){c.fillStyle='#2e1c1477';c.fillRect(j*32,0,1,256)}
 }),3.6);
 const velvet=material(.97,0,{bumpMap:patina,bumpScale:.008});
 const darkGlass=material(.16,.46,{envMapIntensity:1.46}),leaf=material(.97,0,{bumpMap:patina,bumpScale:.09});
 const metal=material(.26,.72),porcelain=material(.19,.04),lamp=new G.MeshBasicMaterial({color:new G.Color().setScalar(night?2.5:1.45)});
 const sphere=new G.SphereGeometry(.5,mobileMode?10:16,9),shaft=new G.CylinderGeometry(.454,.5,1,16);
 const round=new G.CylinderGeometry(.5,.5,1,16),hip=new G.CylinderGeometry(.33,.707,1,4,1,false,P/4);
 const mould=new G.TorusGeometry(.5,.045,6,24,P),picture=new G.PlaneGeometry();
 const blocks=[],moving=new G.Group();moving.position.set(X,0,Z);scene.add(moving);
 const block=(x,z,w,d,h=5)=>{
  const rect=wall(X+x,Z+z,w,d,h);blocks.push(rect);return rect
 };
 const carsOnly=(x,z,w,d)=>{const b=wall(X+x,Z+z,w,d,.095);b.vehicleOnly=true};
 const B=(x,y,z,w,h,d,c=ivory,m=stone,range=320,a=0,cast=true)=>box(X+x,y,Z+z,w,h,d,c,m,a,range>500?940:range>260?440:210,cast);
 const F=(x,z,w,d,c=ivory,m=marble,y=.049,range=340)=>sheet(m,X+x,y,Z+z,w,d,c,0,range);
 const A=(m,g,x,y,z,w,h,d,c,a=0,range=320,cast=true)=>add(m,g,X+x,y,Z+z,w,h,d,c,a,range>500?920:range>260?410:220,cast);
 const ball=(x,y,z,w,h,d,c,m=stone,range=260)=>A(m,sphere,x,y,z,w,h,d,c,0,range);
 const post=(x,z,y,h,d,c,m=stone,range=320)=>{
  A(m,round,x,y+h/2,z,d,h,d,c,0,range);
  if(y<=.1&&h>.5&&d<.5)block(x,z,d,d,y+h).round=true
 };
 const ao=new G.MeshBasicMaterial({map:dot,transparent:true,depthWrite:false,color:0x160e0a,opacity:.58});
 const sh=(x,z,w,d)=>sheet(ao,X+x,.087,Z+z,w,d,0xffffff,0,237);
 const glow=(x,y,z,intensity=36,dist=9)=>{
  fixture(X+x,y,Z+z,0xffd190,intensity,dist);
  if(night)sheet(lightPool,X+x,.106,Z+z,dist,dist,lit,0,245)
 };
 const label=(m,x,y,z,w,h,a=0,range=235)=>sign(m,X+x,y,Z+z,w,h,a,range);
 const img=(map,light=.14)=>material(.54,.08,{map,alphaTest:.42,emissive:0xffffff,emissiveMap:map,emissiveIntensity:light});
 const title=lettering('A Z U R E    P A L A C E','#182929','#f8d696');
 const windowMat=img(cv(256,512,(c,w,h)=>{
  const base=c.createLinearGradient(0,0,0,512);
  [[0,'#152839'],[.42,'#637c87'],[.61,'#273941'],[1,'#101d24']].forEach(([s,v])=>base.addColorStop(s,v));
  c.beginPath();c.arc(128,128,127,P,2*P);c.lineTo(255,h);c.lineTo(1,h);c.closePath();c.clip();
  c.fillStyle=night?'#ae7540':base;c.fillRect(0,0,w,h);
  for(let j=0;j<2;j++){
   const x=j?256:0;c.save();c.translate(x,0);if(j)c.scale(-1,1);
   for(let i=0;i<20;i++){
    c.fillStyle='hsla(35,45%,'+(40+42*r())+'%,.73)';c.beginPath();c.moveTo(i*5,0);
    c.quadraticCurveTo(i*.82,251,i*2.65,512);c.lineTo(0,512);c.lineTo(0,0);c.fill()
   }
   c.restore()
  }
  c.fillStyle='#101b22aa';c.fillRect(0,126,w,12);
  c.strokeStyle='#382d22';c.lineWidth=7;
  for(let i=0;i<5;i++){c.beginPath();c.moveTo(128,133);c.lineTo(128+136*cos(i*P/4),133-136*sin(i*P/4));c.stroke()}
  for(const x of [4,66,128,190,252])c.fillRect(x-3,130,7,h);
  for(const y of [228,360,497])c.fillRect(0,y,w,7);
  c.fillStyle='#f0dec3';c.fillRect(0,128,256,4)
 }),night?.93:.15);
 function bay(x,z,y,side=0){
  const dx=sin(side),dz=cos(side);
  label(windowMat,x+dx*.09,y+2.14,z+dz*.09,2.23,4.2,side,630);
  A(stone,mould,x+dx*.14,y+3.11,z+dz*.14,2.38,2.39,2.6,cream,side,510);
  for(const s of [-1,1])B(x+s*1.2*dz+dx*.12,y+1.56,z-s*1.2*dx+dz*.12,.19,3.11,.29,cream,stone,490,side);
  B(x,y,z,3.04,.2,.82,cream,stone,460,side);
  B(x+dx*.19,y+4.3,z+dz*.19,.28,.55,.34,sand,stone,320,side)
 }
 function column(x,z,h,d=1){
  block(x,z,d*1.24,d*1.24,h);
  B(x,.39,z,d*1.36,.78,d*1.36,sand,limestone);
  A(stone,shaft,x,h/2,z,d,h-1,d,cream,0,630);
  for(const [y,w,v] of [[.72,1.38,.28],[.92,1.14,.14],[h-.95,1.12,.2],[h-.72,1.29,.26],[h-.5,1.44,.23]])post(x,z,y,v,w*d,ivory,stone,490);
  for(const y of [1.06,h-1.06])post(x,z,y,.12,d*1.08,gold,metal);
  B(x,h-.11,z,d*1.6,.29,d*1.6,cream,stone,610)
 }
 function lantern(x,y,z,size=.52){
  B(x,y,z,size,.96*size*1.5,size,lit,lamp,280);
  for(const t of [-1,1])B(x,y+size*.75*t,z,size*1.21,size*.15,size*1.21,ink,brass,280);
  ball(x,y+size,z,size*.34,size*.44,size*.34,gold,metal)
 }
 // Exterior, roof lanterns and the ribbed copper cupola.
 const roof=0x243e45;
 function dome(x,z,y,d){
  const profile=[[0,.98],[.03,.99],[.08,.91],[.11,.85],[.17,.83],[.23,.76],[.28,.58],[.36,.32],[.44,.09],[.48,0]];
  const geom=new G.LatheGeometry(profile.map(([w,h])=>new G.Vector2(w,h)),mobileMode?24:48);
  A(metal,geom,x,y,z,d,d*.69,d,0x437379,0,1050);
  for(let j=0;j<16;j++){
   const a=P*j/8;
   const pts=profile.map(([w,h])=>new V(sin(a)*(w+.005)*d,h*d*.69,cos(a)*(w+.005)*d));
   const tube=new G.TubeGeometry(new G.CatmullRomCurve3(pts),12,.058,5);
   A(metal,tube,x,y,z,1,1,1,gold,0,530,false)
  }
  for(let i=0;i<3;i++)post(x,z,y-.62+i*.26,.27,d*(1.02-.033*i),i===1?gold:cream,i===1?metal:stone,800);
  const tip=y+d*.684;post(x,z,tip,2.55,.13,gold,metal,1000);
  ball(x,tip+.5,z,.91,1.19,.91,gold,metal,950);
  ball(x,tip+1.35,z,.46,.55,.46,gold,metal,950)
 }
 // Ground floor is hollow, including the lobby. Only the upper floor is solid.
 B(0,9.29,-25,70,6.53,36,ivory,limestone,950);
 B(0,6.03,-25,70.8,.34,36.8,cream,stone,950);
 B(0,12.8,-25,71,.54,37,cream,stone,985);
 A(stone,hip,0,14.88,-25,72,3.85,38,roof,0,1040);
 B(0,16.83,-25,34,.29,18,gold,metal,1020);
 for(const s of [-1,1]){
  const x=s*28;
  B(x,13.8,-14,14,3.15,14,ivory,limestone,940);
  A(stone,hip,x,17.2,-14,15.45,4.4,15.45,roof,0,940);
  for(const y of [12.46,15.39,19.39])B(x,y,-14,y===19.39?7.6:15,.33,y===19.39?7.6:15,cream,stone,880);
  for(let i=-2;i<=2;i++)B(x+i*2.5,14,-6.94,1.3,1.14,.12,ink,darkGlass,510);
  for(let i=0;i<6;i++)for(const y of [.81,7.07])bay(s*(9.9+i*4.36),-6.74,y);
  for(let i=0;i<6;i++)for(const y of [.81,7.07])bay(s*35.05,-10-i*5.9,y,s*P/2);
  for(let i=0;i<7;i++)for(const y of [.81,7.07])bay(s*(2.46+i*4.86),-43.08,y,P);
  for(const u of [8.2,20.84,34.63]){
   B(s*u,6.35,-6.68,.8,12.7,.7,cream,stone,620);
   for(const y of [.56,5.94,12.1])B(s*u,y,-6.6,1.14,.56,.92,sand,limestone,570)
  }
  if(s===1)for(const y of [5.68,6.5,12.28])B(0,y,-25,71,.17,36.55,y===6.5?gold:cream,stone,670);
  for(const x of [4.68,7.53])column(x*s,-2.07,13,1.16);
  for(const x of [4.65,7.5])column(x*s,-5.7,12.87,1);
  B(s*6.22,9.62,-6.67,2.98,6.52,.73,cream,limestone,660);
  B(s*3.47,2.81,-6.66,.49,5.61,.47,bronze,walnut);
  B(s*3.15,2.79,-6.59,.09,5.59,.16,gold,metal);
  lantern(s*3.52,3,-6.15,.62);
  for(const x of [13,22,31]){lantern(s*x,2.62,-6.25,.52);glow(s*x,2.52,-5.9,26,8)}
 }
 B(0,13.28,-5.48,18.46,.68,10.46,cream,limestone,880);
 B(0,13.7,-5.48,18.8,.16,10.75,gold,metal,880);
 B(0,14.38,-5.48,18.12,1.18,10.23,ivory,limestone,880);
 B(0,14.98,-5.48,18.94,.28,10.84,cream,stone,880);
 label(title,0,14.35,-.306,14.3,1.09,0,540);
 for(const x of [-2.65,0,2.65])bay(x,-6.69,7.54);
 B(0,5.53,-6.47,7.29,.36,.71,bronze,walnut);
 B(0,5.31,-6.12,6.54,.1,.1,lit,lamp);
 post(0,-14,13.35,6.1,16,ivory,limestone,1000);
 for(let i=0;i<20;i++){
  const a=P*i/10;
  B(sin(a)*7.99,17.42,-14+cos(a)*7.99,1.35,2.72,.2,ink,darkGlass,740,a);
  B(sin(a+.14)*8,17.34,-14+cos(a+.14)*8,.45,3.64,.48,cream,stone,710,a)
 }
 dome(0,-14,19.61,17.83);
 for(const s of [-1,1])sh(s*19,-6.9,41,4.5);
 // Entry court and perimeter. Only the opening between the piers moves.
 const gate=[],boxGeo=new G.BoxGeometry(),lightGold=material(.32,.55,{color:colour(gold)}),iron=material(.34,.54,{color:colour(ink)});
 const part=(group,geo,m,x,y,z,w,h,d)=>{
  const o=new G.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);
  o.castShadow=ultra;o.receiveShadow=true;group.add(o);return o
 };
 function perimeter(x,z,w,d){
  block(x,z,w,d,3.7);
  B(x,1.68,z,w,3.36,d,sand,limestone,625);
  for(const y of [.35,3.37])B(x,y,z,w+.32,.29,d+.32,cream,stone,610);
  B(x,3.12,z,w+.08,.12,d+.08,gold,metal)
 }
 perimeter(0,-51,124,.54);
 for(const s of [-1,1]){
  perimeter(62*s,0,.56,102);perimeter(35.01*s,51,54,.62);
  for(let k=0;k<6;k++){
   const u=s*(8.58+k*10.56),h=k===0?5.65:3.99;
   B(u,h/2,51,1.38,h,1.38,cream,limestone,585);
   block(u,51,1.38,1.38,h);
   for(const y of [.37,h-.52,h])B(u,y,51,1.68,.31,1.68,y===h-.52?gold:ivory,y===h-.52?metal:stone,570);
   lantern(u,h+.69,51,k===0?.79:.56)
  }
  label(title,s*14.96,1.98,51.35,9.55,1.04);
  for(let i=0;i<=8;i++){
   const z=-48+i*12;
   B(62*s,1.96,z,1.07,3.93,1.12,cream,limestone,520);
   lantern(62*s,4.43,z,.5)
  }
  const group=new G.Group();moving.add(group);
  const slab=wall(X+s*4,Z+50,8,.24,4.15);
  gate.push({s,group,slab});
  group.position.set(4*s,0,50);
  for(const y of [.24,.78,2.98,3.44])part(group,boxGeo,iron,0,y,0,8,.16,.2);
  for(const y of [.45,.68,3.21])part(group,boxGeo,lightGold,0,y,0,8,.055,.24);
  for(let k=-12;k<=12;k++){
   const x=k*.328,h=3.74+.83*(.5-s*x/8);
   part(group,boxGeo,iron,x,h*.5,0,k%6===0?.135:.064,h,.12);
   part(group,sphere,lightGold,x,h,0,.12,.32,.12);
   if(k%3===0)part(group,boxGeo,lightGold,x,1.84,0,.16,.16,.2).rotation.z=.785
  }
  for(let j=0;j<4;j++){
   const torus=new G.TorusGeometry(.79,.04,5,20);
   part(group,torus,lightGold,-3+2*j,1.87,0,1,1.18,1)
  }
  batchRigid(group);
  glow(s*7.22,4.45,49.42,55,14)
 }
 B(0,.045,50,16,.025,.43,ink,metal);
 // Watchman's cabin. Open on the drive side.
 B(14,1.88,44,5.96,3.76,5.2,0x34505a,darkGlass);
 B(14,.7,44,6.27,1.4,5.49,ivory,limestone);
 B(14,3.74,44,6.92,.43,6.12,cream);
 A(stone,hip,14,4.6,44,7.27,1.42,6.44,roof);
 block(14,44,6.23,5.5,5.4);
 B(10.97,1.6,43.83,.11,3.2,1.54,bronze,walnut);
 for(const s of [-1,1]){
  B(14,1.49,44+2.67*s,6.5,.16,.43,gold,brass);
  for(let i=-1;i<=1;i++)B(14+i*2.88*s,2.5,44+2.62*s,.16,2.36,.15,ink,brass)
 }
 label(lettering('SECURITY','#192e34'),14,1,46.79,4.53,.73);
 lantern(11.05,3.12,46.78,.37);glow(10,3.2,45);
 // Inlaid forecourt, sixteen parking spaces, shaded parking arcade.
 F(0,23.5,17.4,59,0xddceb9);
 F(-29,22,46,15.2,0xcabca7);
 for(const s of [-1,1]){
  for(const u of [7.14,7.54])F(s*u,23,.14,58,ink,marble,.059);
  F(s*7.36,23,.22,58,gold,marble,.06)
 }
 F(-37,22,39,34,0xac9f8f);
 for(let j=0;j<2;j++){
  const z=j?33.4:10.66;
  for(let i=0;i<=8;i++)F(-53+i*4,z,.1,7.44,cream,paint,.061);
  for(let i=0;i<8;i++){
   const x=-51+i*4;
   B(x,.13,z+(j?3:-3),2.13,.21,.31,ink,stone,240);
   if((j===0&&i%2===0)||(j===1&&i===1))parks.push([X+x,Z+z,j?P:0])
  }
 }
 for(let i=0;i<=4;i++){
  const x=-53+i*8;
  for(const z of [6.5,14.7]){
   B(x,2.32,z,.33,4.64,.33,bronze,brass);block(x,z,.37,.37);
   B(x,4.57,z,.48,.17,.47,gold,metal)
  }
  B(x,4.61,10.6,.31,.27,9.28,ink,brass)
 }
 B(-37,4.8,10.6,33.86,.35,9.88,ink,brass);
 B(-37,4.71,15.54,33.68,.08,.08,lit,lamp);
 for(let j=0;j<33;j++)B(-53+j,4.53,10.6,.17,.18,9.61,oak,walnut,240);
 label(lettering('M O T O R   C O U R T','#10222a'),-37,4.86,15.62,9.6,.95);
 // Beds are on the garden side of the footpaths.
 const lawn=(x,z,w,d)=>F(x,z,w,d,0xe7efcc,meadow,.057);
 function plant(x,z,h,id=3){
  canopy[id].items.push({x:X+x,z:Z+z,h,angle:r()*2*P,tint:colour(0xd9e6da)});
  sh(x,z,5,5);block(x,z,.48,.48,h)
 }
 function bush(x,z,h){
  post(x,z,0,h*.47,.12,oak);
  ball(x,h*.64,z,h*.58,h*.72,h*.58,0x396039,leaf);
  sh(x,z,h*1.24,h*1.24)
 }
 function hedge(x,z,n,dx,dz){
  block(x+dx*(n-1)/2,z+dz*(n-1)/2,abs(dx)*(n-1)+1,abs(dz)*(n-1)+1,1);
  for(let j=0;j<n;j++){
   const u=x+j*dx,v=z+j*dz;
   ball(u,.62,v,1.71,1.16+r()*.35,1.69,j%3?0x41633c:0x557446,leaf,247);
   if(j%2===0)for(let i=0;i<5;i++)ball(u+r()-.5,1.17+r()*.15,v+r()-.5,.21,.19,.2,i%2?0xf19889:0xfff0d9,stone,155)
  }
 }
 for(const s of [-1,1]){
  lawn(48*s,-23,25,51);
  for(let j=0;j<6;j++)plant(s*(54+r()*4),-44+8.3*j,9+r()*5,j%3);
  for(const z of [-40,-32,-24,-16,-8]){
   bush(39*s,z,3.21);lantern(41*s,1.23,z,.47);post(41*s,z,0,.89,.19,ink,metal)
  }
  hedge(s*37,-41,28,0,1.16);
  lawn(s*13,10,8.4,15.1);
  for(const z of [5,15]){
   plant(s*12.33,z,11.5+r()*3);bush(s*10,z,2.67)
  }
  lawn(s*13,34.1,8.28,11.18);
  plant(s*12.35,34,14.65);
  for(const z of [7,16,30,38]){
   post(s*8.37,z,0,1.32,.39,bronze,brass);
   lantern(s*8.37,1.69,z,.59);glow(s*8.37,1.88,z,24,8)
  }
  // A pair of tiered fountains flanks the main walk.
  const x=s*12.61;
  block(x,10,4.95,4.95,1.4);
  for(const [y,h,d,c] of [[.07,.52,5.8,sand],[.56,.2,6,cream],[.76,.04,5.45,0x2f91a2],[.84,1.25,.68,cream],[1.94,.18,2.53,gold],[2.1,.14,2.39,0x62a5ac],[2.24,.76,.33,cream]])post(x,10,y,h,d,c);
  ball(x,3.16,10,.63,.63,.63,gold,metal);glow(x,2.5,10)
 }
 lawn(38,42.5,41,12);lawn(-37,44,39,9.7);
 for(const s of [-1,1]){
  hedge(s*20,47.7,30,s*1.23,0);
  for(const x of [22,31,42,53])plant(x*s,45,8+r()*4,x===42?1:3)
 }
 lawn(58,22,5.5,37);hedge(58,6,26,0,1.15);
 // Pool deck and stair rails. Swimming uses a continuous depth ramp.
 const poolTex=cv(512,512,(c,w,h)=>{
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
   c.fillStyle='hsl('+(181+17*r())+',69%,'+(35+r()*26)+'%)';c.fillRect(i*16,j*16,16,16);
   c.fillStyle='#b8fbffab';c.fillRect(i*16,j*16,16,1);c.fillRect(i*16,j*16,1,16)
  }
 });
 const clock={value:0};
 const aqua=material(.19,.14,{map:poolTex,envMapIntensity:.66,emissive:night?0x057683:0x034451,emissiveIntensity:night?.76:.41});
 poolTex.wrapS=poolTex.wrapT=G.RepeatWrapping;
 aqua.onBeforeCompile=s=>{
  s.uniforms.poolTime=clock;
  s.fragmentShader='uniform float poolTime;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 q=vUv*vec2(24.,20.);
   vec2 curl=vec2(sin(q.y*2.2+poolTime)+cos(q.x*1.6-poolTime*.9),sin(q.x*3.1+q.y+poolTime*.91)+cos(q.y*2.7-poolTime*.63));
   vec2 uvWater=q*.16+curl*.018;
   float caustic=abs(sin(uvWater.x*33.+curl.y)+cos(uvWater.y*38.+curl.x));
   vec3 tiles=texture2D(map,uvWater).rgb;
   diffuseColor.rgb=mix(vec3(.002,.163,.21),tiles*tiles,.58)+vec3(.11,.3,.31)*exp(-caustic*6.);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*vec3(.056*curl.x,0.,.043*curl.y));`)
 };
 F(35,19,36,33,0xcca67d,walnut,.062);
 F(35,19,26,22,cream,marble,.067);
 F(35,19,24.36,20.36,ink,marble,.072);
 F(35,19,24,20,0xffffff,aqua,.078);
 carsOnly(35,19,25,21);
 for(const s of [-1,1]){
  for(const z of [11,19,27]){
   const x=35+s*15;
   B(x,.27,z,1.46,.25,3.77,oak,walnut);
   B(x,.46,z,1.36,.2,3.64,cream,velvet);
   B(x,.64,z-1.21,1.34,.23,.66,0x227985,velvet);
   block(x,z,1.48,3.85,.69);sh(x,z,2.51,4.82)
  }
  for(const z of [14.7,23.4]){
   const x=35+s*16.58;
   post(x,z,0,3.31,.1,bronze);
   A(velvet,hip,x,3.41,z,4.24,1.08,4.24,cream,P/4);
   post(x,z,3.95,.24,.11,gold,metal);sh(x,z,6.3,6.3)
  }
  const rail=new G.TorusGeometry(.52,.054,6,16,P);
  A(metal,rail,34+s*.62,.51,29,1,1,1,ivory,P/2);
  for(const z of [28.48,29.52])post(34+s*.62,z,.08,.44,.105,ivory,metal)
 }
 // Jasmine walk. Paving stones connect the terrace to a garden pavilion
 // with two open sides. Low planting leaves a clear central path.
 for(const s of [-1,1]){
  for(let j=0;j<22;j++)F(s*46,-45+j*2.24,3.7,2.15,0xeadac9,limestone,.069,244);
  for(let j=0;j<5;j++){
   const z=-42+j*8.5,x=s*50.7;
   B(x,.19,z,2.8,.3,5.27,sand,limestone,211);block(x,z,2.83,5.32,.62);
   F(x,z,2.55,5.02,0x40352a,stone,.354,213);
   for(let i=0;i<8;i++){
    const u=x+cos(i*P)*.57,v=z-2+i*.57;
    A(foliage,needles,u,.35,v,.91,.62+r()*.31,.91,0xb8debb,r()*P,166,false);
    ball(u,.94,v,.25,.22,.23,[0xe88876,0xb08beb,0xffd6a6][i%3],stone,154)
   }
  }
  for(const j of [-1,1])for(let i=0;i<8;i++){
   const z=5.3+i*1.27,x=s*(12.75+j*3.04);
   A(foliage,needles,x,.068,z,.83,.63,.79,0xd7edae,r()*P,178,false);
   ball(x,.72,z,.24,.23,.24,i%2?0xffb2a4:0xe49b84,stone,167)
  }
 }
 const gazeboX=45.63,gazeboZ=-19;
 F(gazeboX,gazeboZ,9.7,10.38,0xe3bc95,walnut,.079,355);
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   const x=gazeboX+4.29*s,z=gazeboZ+4.52*t;
   column(x,z,4.49,.66);lantern(x,2.67,z+.59*t,.36)
  }
  B(gazeboX+s*4.38,4.57,gazeboZ,.31,.34,10.69,bronze,walnut);
  B(gazeboX,4.57,gazeboZ+s*4.58,10.11,.34,.33,bronze,walnut);
  const u=gazeboX+s*3.32;
  B(u,.54,gazeboZ,1.06,.21,6.04,oak,walnut);
  B(u,.71,gazeboZ,.96,.17,6.02,cream,velvet);
  B(u+.45*s,1.05,gazeboZ,.13,1.1,6.09,0x285957,velvet);
  for(const k of [-1,1])B(u,.29,gazeboZ+2.46*k,.89,.49,.18,bronze,brass);
  block(u,gazeboZ,1.07,6.09,1.44)
 }
 A(stone,hip,gazeboX,5.89,gazeboZ,11.12,2.44,11.44,roof,0,530);
 B(gazeboX,7.18,gazeboZ,5.36,.23,5.52,gold,metal);
 post(gazeboX,gazeboZ,3.47,1.34,.14,gold,metal);
 lantern(gazeboX,3.41,gazeboZ,.73);glow(gazeboX,3.07,gazeboZ,64,12)
 // Single-level walkable plan. Door frames, walk paths and actor navigation
 // all use these same wall segments. The second storey is exterior only.
 const solid=(x,z,w,d,h=5.96,c=cream,m=limestone)=>{
  B(x,h*.5,z,w,h,d,c,m,530);block(x,z,w,d,h);
  for(const [y,t,k] of [[.24,.41,bronze],[.51,.06,gold],[5.4,.16,gold],[5.66,.27,sand]]){
   B(x,y,z,w+.095,t,d+.095,k,stone,230)
  }
 };
 solid(0,-42.8,70,.4);
 for(const s of [-1,1]){
  solid(34.8*s,-25,.4,35.5);
  solid(19.15*s,-7,31.7,.46);
  for(const [z,d] of [[-10.1,6.2],[-24.5,15.4],[-39.4,7.2]])solid(8*s,z,.31,d,5.87,ivory);
  for(const z of [-15,-34]){
   const x=8*s;
   B(x,4.86,z,.36,2.19,3.72,ivory,limestone);
   for(const t of [-1,1]){
    B(x,1.95,z+t*1.86,.56,3.88,.27,bronze,walnut);
    B(x,1.95,z+t*1.69,.54,3.88,.056,gold,metal)
   }
   B(x,3.87,z,.57,.31,4,bronze,walnut)
  }
  solid(s*21.41,-25,26.65,.33,5.89,0xe5d2ad);
  const u=s===1?23:-21;
  for(const v of [-29,-39])solid(u,v,.32,7.02,5.91,ivory);
  B(u,4.77,-34,.34,2.41,3.22,ivory,limestone);
  for(const t of [-1,1])B(u,1.92,-34+t*1.52,.52,3.84,.21,oak,walnut)
 }
 carsOnly(0,-25,71,36.8);
 for(const z of [-11,-21])solid(23,z,.31,z===-11?7.8:7.7);
 B(23,4.79,-16,.33,2.4,3.3,cream,limestone);
 F(0,-25,69.7,35.94,ivory,marble,.054);
 for(const s of [-1,1]){
  F(21.5*s,-34,26.54,17.48,0xe1b48d,walnut,.061);
  F(21.5*s,-16,26.54,17.48,0xeacdab,walnut,.061);
  for(const z of [-9,-20,-29,-40]){
   const x=s*7.12;
   post(x,z,0,5.72,.53,cream);block(x,z,.52,.52);
   for(const y of [.32,5.43])post(x,z,y,.33,.77,gold,metal)
  }
 }
 const carpet=img(cv(512,512,(c,w,h)=>{
  c.fillStyle='#16363d';c.fillRect(0,0,w,h);
  for(let i=0;i<6;i++){c.strokeStyle=i===3?'#c68f49':'#ddc6a4';c.lineWidth=i===3?9:1.6;c.strokeRect(i*5+7,i*5+7,498-i*10,498-i*10)}
  c.translate(256,256);
  for(let n=0;n<24;n++){
   c.rotate(P/12);c.strokeStyle='#ccad70';c.lineWidth=1.9;
   c.beginPath();c.ellipse(0,79,26,89,0,0,2*P);c.stroke()
  }
  c.fillStyle='#d7ad61';c.beginPath();c.arc(0,0,28,0,2*P);c.fill()
 }));
 function rug(x,z,w,d){F(x,z,w,d,0xffffff,carpet,.077,160)}
 rug(0,-15,10,10);rug(0,-34,10,10);
 for(const s of [-1,1])F(s*5.68,-24.92,.12,34,bronze,marble,.071);
 // Painted hillside at dusk, in a gilt frame.
 const painting=img(cv(1024,512,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [n,t] of [[0,'#162f44'],[.38,'#d38465'],[.68,'#ffd781'],[1,'#426773']])sky.addColorStop(n,t);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.fillStyle='#ffdf95';c.beginPath();c.arc(680,201,86,0,P*2);c.fill();
  for(let i=0;i<5;i++){
   c.fillStyle=['#865a59','#9a6353','#624751','#303644','#112c36'][i];c.beginPath();c.moveTo(0,h);
   for(let x=0;x<=w;x+=2)c.lineTo(x,190+57*i+sin(x*.012+i)*31+cos(x*.017+i)*19+sin(x*.033)*7+r()*6);
   c.lineTo(w,h);c.fill()
  }
 }),.44);
 function art(x,z,y,w,h){
  B(x,y,z,w+.28,h+.28,.16,gold,metal);label(painting,x,y,z+.094,w,h)
 }
 art(0,-42.44,2.87,9,4.31);
 function ceiling(x,z,d){
  B(x,5.7,z,d,.23,d,ivory,stone,185);
  for(const s of [-1,1]){
   B(x+s*d*.46,5.53,z,.13,.11,d*.93,lit,lamp,185);
   B(x,5.53,z+s*d*.46,d*.93,.11,.13,lit,lamp,185)
  }
  post(x,z,4.42,1.21,.066,gold,metal);
  for(let j=0;j<2;j++){
   const radius=j?.56:1.04,y=j?3.96:4.42;
   post(x,z,y,.081,2*radius,gold,metal);
   for(let k=0;k<12;k++){
    const a=k*P/6;ball(x+radius*sin(a),y-.17,z+radius*cos(a),.167,.51,.167,lit,lamp,196)
   }
  }
  glow(x,3.57,z,74,14)
 }
 for(const [x,z,d] of [[0,-15,12],[0,-34,12],[-21,-16,13],[15,-16,10],[-14,-34,9],[-28,-34,9],[15,-34,10],[29,-34,8],[29,-16,8]])ceiling(x,z,d);
 function vase(x,z){
  post(x,z,.07,.74,.72,ink,porcelain);post(x,z,.79,.057,.78,gold,metal);
  A(foliage,needles,x,.79,z,.96,1.41,.96,0xbadccc,0,175,false);
  block(x,z,.73,.73,1.38);sh(x,z,2.07,2.07)
 }
 for(const x of [-5.7,5.7])for(const z of [-8.5,-24,-41])vase(x,z);
 const plaque=(text,x,z,s)=>label(lettering(text,'#1b3334','#ffde9c'),x,4.51,z,3.33,.69,-s*P/2,150);
 plaque('CINEMA',-7.78,-15,-1);plaque('DINING',7.78,-15,1);
 plaque('FAMILY   /   STUDY',-7.78,-34,-1);plaque('SUITE',7.78,-34,1);
 // Sofa sections, brass feet, headboards and cushions.
 const teal=0x255458,rust=0xb16944;
 function sofa(x,z,w,c,angle=0){
  const make=(u,y,v,dx,h,d,t)=>B(x+u*cos(angle)+v*sin(angle),y,z-u*sin(angle)+v*cos(angle),dx,h,d,t,velvet,188,angle);
  make(0,.32,0,w,.46,1.31,c);make(0,.84,.56,w,1,.27,c);
  for(const s of [-1,1])make(s*(w*.5-.19),.71,0,.38,.82,1.37,c);
  const n=Math.round(w/1.3);
  for(let i=0;i<n;i++){
   const dx=(w-.78)/n,u=dx*(i-(n-1)/2);
   make(u,.59,-.12,dx-.03,.23,1.04,cream);
   make(u,1.04,.33,dx-.04,.76,.26,ivory)
  }
  for(const s of [-1,1])make(s*(w*.5-.87),.97,.081,.59,.63,.23,s<0?rust:teal);
  block(x,z,angle?1.37:w,angle?w:1.37,1.29);sh(x,z,angle?3:w*1.5,angle?w*1.5:3)
 }
 function table(x,z,w,d,h){
  B(x,h,z,w,.14,d,0xb48453,walnut);
  for(const s of [-1,1])for(const t of [-1,1])B(x+s*(w/2-.18),h*.5,z+t*(d/2-.18),.13,h,.13,bronze,brass);
  block(x,z,w,d,h);sh(x,z,w*1.48,d*1.83)
 }
 function bed(x,z,w,c){
  const d=3.84;
  B(x,.32,z,w,.57,d,bronze,walnut);B(x,.77,z,w-.07,.41,d-.07,cream,velvet);
  B(x,1.12,z-1.97,w+.16,2.28,.3,c,velvet);
  for(let i=0;i<7;i++)B(x+(i-3)*w/7,1.56,z-1.8,w/7-.025,1.28,.16,c,velvet);
  B(x,.98,z+.53,w+.04,.21,2.66,ivory,velvet);
  B(x,1.093,z+1.25,w+.14,.089,.78,c,velvet);
  for(const s of [-1,1]){
   ball(x+s*w*.242,1.097,z-1.29,w*.44,.36,.85,cream,velvet);
   const u=x+s*(w/2+.85);
   B(u,.42,z-1.23,1.22,.78,1.19,bronze,walnut);block(u,z-1.23,1.21,1.19,.93);
   post(u,z-1.21,.83,.61,.11,gold,metal);post(u,z-1.21,1.26,.49,.65,lit,lamp);glow(u,1.61,z-1.21,12,5)
  }
  sh(x,z,w*1.78,d*1.76);block(x,z,w+.09,d+.43,1.18)
 }
 // TV shows a moving, original coast scene. Refresh only while someone is close.
 const display=cv(512,256,()=>{}),tvCanvas=display.image,tvCtx=tvCanvas.getContext('2d');
 display.generateMipmaps=false;display.minFilter=G.LinearFilter;
 const monitor=new G.MeshBasicMaterial({map:display}),screen=part(moving,picture,monitor,-21,2.99,-23.96,8.42,3.98,1);
 let tv=true,lastFilm=-10;
 function film(t){
  const c=tvCtx;c.fillStyle='#07111c';c.fillRect(0,0,512,256);
  if(tv){
   c.drawImage(painting.map.image,0,0,512,232);
   c.fillStyle='#134254';c.fillRect(0,173,512,83);
   for(let i=0;i<82;i++){
    const y=i*19%82;
    c.fillStyle=i%3?'#efa87b66':'#f5db9655';c.fillRect(307+sin(i*18+t*1.49)*y*.7,y+174,18+20*sin(i+t),1)
   }
   for(let k=0;k<3;k++){
    const x=((t*21+k*91)%688)-78,y=177+k*21;
    c.fillStyle='#fff2cc';c.beginPath();c.moveTo(x,y);c.lineTo(x+30,y);c.lineTo(x+20,y-44);c.fill();
    c.fillStyle='#17191b';c.fillRect(x-5,y,44,4)
   }
   c.fillStyle='#f1ecdc';c.font='bold 13px sans-serif';c.fillText('AZURE   /   LIVE',18,28)
  }
  display.needsUpdate=true;lastFilm=t
 }
 film(0);
 B(-21,2.92,-24.41,16.7,5.8,.75,0x714e35,walnut);
 B(-21,3,-24.04,8.74,4.29,.12,0x11181e,brass);
 B(-21,.59,-23.51,12.91,.9,1,oak,walnut);block(-21,-23.6,13,1.35,1);
 for(const x of [-26.79,-15.21]){
  B(x,1.91,-23.29,.86,1.83,.79,ink,brass);
  for(const y of [1.56,2.24])ball(x,y,-22.88,.47,.47,.07,0x090d11,metal);
  vase(x+(x<-21?-3:3),-23)
 }
 sofa(-21,-13.12,8,teal);sofa(-27,-17.23,5.66,teal,-P/2);sofa(-15,-17.23,5.66,teal,P/2);
 rug(-21,-17.11,13.8,10.46);table(-21,-17.31,4.16,1.82,.54);
 ball(-21,.78,-17.4,.88,.32,.69,gold,metal);
 bed(15.41,-39.25,4.83,teal);art(15.41,-42.41,3.64,6.03,2.18);
 rug(15.4,-34,10,11);sofa(15.5,-27.04,5.8,bronze);
 bed(29,-21.31,3.82,rust);art(29,-24.66,3.53,5.35,2.21);rug(29,-16,8,10);
 bed(-14.5,-39.24,3.16,0x305786);rug(-14.4,-33,8,10);
 for(let i=0;i<10;i++)ball(-18.5+r()*7.1,2.51+r()*2.34,-42.54,.43,.43,.13,[lit,0x69bfce,0xcc7441][i%3],i%3?stone:lamp);
 table(-14.6,-27.09,4,1.49,.79);
 for(let i=0;i<6;i++)B(-16+i*.54,.99,-27,.34,.34,.34,[rust,teal,ink][i%3],stone,160,i*.39);
 // Office desk and fitted bookcase.
 table(-28,-35.92,5.75,1.92,.91);rug(-28,-34,11,12);
 B(-28,1.67,-36.32,2.32,1.28,.14,ink,brass);
 B(-28,1.67,-36.24,2.21,1.17,.03,0x7eabc5,lamp);
 B(-28,1.19,-36.5,.22,.64,.22,ink,brass);B(-28,1,-35.56,1.29,.06,.42,ink,metal);
 sofa(-28,-34,2.02,ink);
 B(-28,2.46,-42.01,11.04,4.9,.69,oak,walnut);block(-28,-42,11,.86,5);
 for(let j=0;j<5;j++){
  B(-28,.45+j*.82,-41.7,11.12,.13,.73,bronze,walnut);
  for(let i=0;i<30;i++){
   const h=.39+r()*.35;
   B(-32.94+i*.34,.53+h*.5+j*.82,-41.5,.3,h,.31,[teal,bronze,rust,ink,gold,ivory][r()*6|0],stone,155,0,false)
  }
 }
 // Dining table and six chairs with a fitted kitchen at the back.
 table(15.46,-16,3.45,6.42,.95);rug(15.46,-16,9.9,11.4);
 for(const s of [-1,1])for(let i=-1;i<=1;i++){
  const x=15.46+s*2.2,z=-16+i*1.9;
  B(x,.54,z,1,.98,1,teal,velvet);B(x+.49*s,1.18,z,.15,.84,1,teal,velvet);block(x,z,1,1,1.5);
  post(x-s*1.1,z,1.03,.051,.71,cream,porcelain)
 }
 B(15.48,.64,-23.95,12.16,1.23,1.58,bronze,walnut);block(15.5,-24,12.2,1.64,1.38);
 B(15.48,1.27,-23.95,12.37,.18,1.71,cream,marble);
 for(let i=0;i<8;i++){B(10.28+i*1.48,3.34,-24.21,1.43,1.67,1.04,ivory);B(10.79+i*1.48,3.17,-23.67,.059,.56,.06,gold,metal)}
 // Ensuite with a freestanding bath, vanity, shower and toilet.
 F(28.77,-34,11.32,17.37,0xbedad2,marble,.07);
 ball(28.8,.54,-39.7,6.42,1.38,3.61,cream,porcelain);
 ball(28.8,.99,-39.7,5.49,.62,2.94,0x6eafb2,darkGlass);block(28.8,-39.7,6.33,3.22,1);
 post(31.81,-39.7,.06,1.61,.12,gold,metal);
 B(31.41,1.62,-39.7,.87,.13,.14,gold,metal);
 B(33.74,.61,-33.66,1.28,1.14,5.46,oak,walnut);block(33.71,-33.66,1.55,5.61,1.21);
 B(33.71,1.23,-33.66,1.53,.14,5.54,cream,marble);
 for(const z of [-32.39,-34.93]){
  ball(33.69,1.34,z,1.19,.43,1.58,cream,porcelain);
  B(34.45,2.82,z,.24,2.52,2.2,lit,lamp);B(34.31,2.82,z,.07,2.31,2,0x91b4c8,darkGlass)
 }
 ball(25,.51,-27,1.14,.94,1.65,cream,porcelain);B(25,.87,-25.93,1.27,1.52,.43,cream,porcelain);
 block(25,-26.7,1.4,2.24,1.45);
 B(31.15,1.84,-26.71,.12,3.67,3.24,0x76a5ae,darkGlass);block(31.15,-26.71,.14,3.24,3.67);
 post(33,-25.6,.2,3.03,.11,ivory,metal);post(33,-26.12,3.24,.1,.84,ivory,metal);
 // Both gate leaves share one motor. Collision follows the part that still
 // protrudes into the opening. Parked vehicles keep the safety beam broken.
 let opening=0,hold=0,detected=false;
 function slide(){
  const t=opening*opening*(3-2*opening);
  for(const {s,group,slab} of gate){
   group.position.x=s*(4+8.1*t);
   slab.w=max(0,4-4.05*t);slab.x=X+s*(8-slab.w);slab.h=slab.w>0?4.42:-1
  }
 }
 function motor(a,x,z,dt){
  const speed=a.car?abs(a.car.v):0;
  const approach=abs(x)<14+min(9,speed*.55)&&abs(z-50)<19+min(36,speed*1.47);
  const busy=a.park.some(v=>v!==a.car&&v!==a.held&&abs(v.pos.x-X)<16.8&&abs(v.pos.z-Z-50)<4.35);
  detected=approach||busy;
  hold=detected?1.75:max(0,hold-dt);
  const last=opening;opening=clamp(opening+dt*(hold>0?.91:-.56),0,1);
  if(opening!==last)slide()
 }
 // The family walks on a one metre grid rasterised from the actual walls
 // and furnishings. Search only on a change of destination, never per frame.
 const W=123,H=99,N=W*H,clear=new Uint8Array(N).fill(1),trail=new Int32Array(N),queue=new Int32Array(N);
 const ix=(x,z)=>Math.round(x)+61+W*(Math.round(z)+49);
 const getX=k=>k%W-61,getZ=k=>Math.floor(k/W)-49;
 function reserve(x,z,w,d){
  for(let i=max(-61,Math.ceil(x-w));i<=min(61,x+w);i++)
   for(let j=max(-49,Math.ceil(z-d));j<=min(49,z+d);j++)clear[ix(i,j)]=0
 }
 for(const b of blocks)reserve(b.x-X,b.z-Z,b.w+.44,b.d+.44);
 reserve(35,19,12.6,10.72);
 for(const [x,z] of parks)if(abs(x-X)<62&&abs(z-Z)<51)reserve(x-X,z-Z,1.75,3.14);
 function nearest(x,z){
  x=clamp(Math.round(x),-61,61);z=clamp(Math.round(z),-49,49);
  if(clear[ix(x,z)])return ix(x,z);
  let best=-1,d=Infinity;
  for(let k=0;k<N;k++)if(clear[k]){
   const q=(getX(k)-x)**2+(getZ(k)-z)**2;
   if(q<d){d=q;best=k}
  }
  return best
 }
 function path(x,z,u,v){
  const start=nearest(x,z),goal=nearest(u,v);
  if(start===goal)return [goal];
  let front=0,back=0;trail.fill(-1);queue[back++]=start;trail[start]=start;
  while(front<back&&trail[goal]===-1){
   const k=queue[front++];
   for(const step of [1,-1,W,-W,1+W,1-W,-1+W,-1-W]){
    const q=k+step;
    if(!clear[q]||trail[q]!==-1||abs(getX(q)-getX(k))>1)continue;
    if(abs(step)!==W&&abs(step)!==1&&(!clear[k+(q>k?W:-W)]||!clear[q-(q>k?W:-W)]))continue;
    trail[q]=k;queue[back++]=q
   }
  }
  if(trail[goal]===-1)return [];
  const out=[];
  for(let k=goal;k!==start;k=trail[k])out.push(k);
  return out.reverse()
 }
 const people=[],familyKey='xion.azure.home.1';
 let memory={visits:0,chats:[0,0,0],start:false};
 try{const m=JSON.parse(localStorage.getItem(familyKey));if(m&&Array.isArray(m.chats)&&m.chats.length===3)memory=m}catch{}
 function save(){try{localStorage.setItem(familyKey,JSON.stringify(memory))}catch{}}
 function resident(id,name,role,model,outfit,spots){
  const rig=id===1?XionCrew.create(model,false,false,outfit):XionCrew.resident(model,id,outfit),g=rig.g;
  if(id===1){
   g.scale.multiplyScalar(.721);
   rig.mounts.head.scale.setScalar(1.19);
   // A soft cap with a curved peak for the younger character.
   const cap=material(.89,.05,{color:colour(0x17425b)});
   part(rig.mounts.head,sphere,cap,0,.222,-.006,.233,.157,.263);
   part(rig.mounts.head,sphere,cap,0,.192,.121,.201,.023,.145);
   part(rig.mounts.head,sphere,lightGold,0,.247,.116,.038,.038,.01)
  }
  if(id===2){
   const hat=part(rig.mounts.head,round,iron,0,.236,.002,.219,.085,.229);
   hat.scale.z=.251;
   part(rig.mounts.head,boxGeo,iron,0,.209,.115,.209,.017,.116);
   part(rig.mounts.head,sphere,lightGold,0,.243,.124,.046,.047,.016);
   part(rig.mounts.chest,boxGeo,lightGold,.091,.038,.149,.067,.034,.034)
  }
  g.name='Palace / '+name;g.visible=false;scene.add(g);
  people.push({id,name,role,rig,g,spots,pace:0,dir:0,idx:0,x:spots[0][0],z:spots[0][1],route:[],task:'',speed:0,
   follow:false,rest:0,speech:'',until:0,wave:0,repath:0})
 }
 // Each stop stores a walkable position, an activity, dwell time and facing.
 function household(){
  if(people.length)return;
  resident(0,'Mira','Wife',1,[0x8c3640,0xd7aa66,0x282437],[
   [3,-11,'In the hall',7,0],[13,-22,'Making dinner',13,P],[19,-16,'Setting the table',11,-P/2],
   [4,3,'Out for a walk',7,P/3],[20,34,'By the pool',9,P],[46,-19,'In the pavilion',16,P],[-10,-33,'Checking on Ayan',9,-P/2],
   [-24,-15,'Watching TV',14,P],[10,-35,'Reading',11,P/2]
  ]);
  resident(1,'Ayan','Son',3,[0x298989,0xe6ab53,0x263655],[
   [-4,4,'Playing outside',8,0],[-4,26,'Playing ball',14,0],[3,23,'Running',3,P],[45,-15,'Exploring the garden',10,P],
   [-18,-15,'Watching TV',12,P],[-17,-30,'Building a model',12,0],[-11,-35,'In his room',9,-P/2],[12,-14,'Snack time',10,P/2]
  ]);
  resident(2,'Rafiq','Watchman',0,[0x334753,0xd2ae78,0x16242b],[
   [10,45,'Gate duty',17,-.87],[10,42,'Checking the cabin',6,1.56],[20,40,'Garden patrol',6,1.59],
   [8,42,'Watching the drive',8,-.25]
  ])
 }
 const toy=part(moving,sphere,material(.49,.1,{color:colour(0xdf6238)}),0,0,0,.47,.47,.47);
 toy.visible=false;
 let inside=false,away=0,welcome=0,player=null,candidate=null,swim=0,topic='',notice='',expires=0;
 const distance=(p,x,z)=>hypot(p.x-x,p.z-z);
 function routeTo(p,u,v,task,look,wait){
  p.route=path(p.x,p.z,u,v);p.task=task;p.look=look;p.rest=wait
 }
 function nextStop(p){
  p.idx=(p.idx+1)%p.spots.length;
  const [u,v,task,wait,look]=p.spots[p.idx];routeTo(p,u,v,task,look,wait)
 }
 function speak(p,text,now){
  p.speech=text;p.until=now+4.9;p.wave=now+1.52
 }
 function updateResident(p,a,x,z,dt,danger){
  const t=a.worldT,guard=p.id===2,child=p.id===1,near=distance(p,x,z);
  const talking=p.until>t;
  const target=guard?detected?'Welcome':'':danger?'Shelter':welcome>t?'Greeting':p.follow&&inside&&!a.car?'Following':'';
  if(target!==p.mode){
   p.mode=target;
   if(target==='Welcome')routeTo(p,9,45,'Gate duty',0,5);
   else if(target==='Greeting')routeTo(p,child?-2:2,-2,'Welcome home',0,6);
   else if(target==='Shelter')routeTo(p,child?-15:13,-32,'Taking shelter',P,9);
   else if(!target)nextStop(p);
   p.repath=0
  }
  if(p.mode==='Following'&&p.repath<=t){
   p.route=near>2.65?path(p.x,p.z,x,z):[];
   p.task='Walking with you';p.repath=t+.69
  }
  if(!p.mode&&!talking&&!p.route.length){
   p.rest-=dt;if(p.rest<=0)nextStop(p)
  }
  // A stationary player can block the aisle in front of the sofa. Re-route
  // before reaching them, keeping the person's original activity and goal.
  if(!a.car&&!talking&&p.mode!=='Following'&&p.route.length&&near<3.1&&p.repath<=t){
   const k=p.route[0],goal=p.route[p.route.length-1];
   if(hypot(x-getX(k),z-getZ(k))<1.56){
    const old=clear.slice();reserve(x,z,1.04,1.04);
    const detour=path(p.x,p.z,getX(goal),getZ(goal));
    clear.set(old);if(detour.length)p.route=detour;
    p.repath=t+.8
   }
  }
  const stop=talking||p.mode==='Following'&&near<2.1;
  let walking=false,heading=p.look;
  if(p.route.length&&!stop){
   const k=p.route[0],dx=getX(k)-p.x,dz=getZ(k)-p.z,d=hypot(dx,dz);
   const speed=danger?3.64:child?2.54:guard?1.56:1.79,step=min(d,speed*dt);
   if(d<.001)p.route.shift();
   else{
    const u=p.x+dx/d*step,v=p.z+dz/d*step;
    const hazard=a.park.some(c=>c!==a.held&&hypot(c.pos.x-X-u,c.pos.z-Z-v)<(c.d.type==='bike'?1.52:2.88));
    if(!hazard){
     p.x=u;p.z=v;heading=atan2(dx,dz);walking=true;p.pace+=step*2*P/(child?1.16:1.55);
     if(step===d)p.route.shift()
    }else if(p.repath<=t){
     // Route round a vehicle that parked across a planned footpath.
     const old=clear.slice(),goal=p.route[p.route.length-1];
     for(const c of a.park)if(c!==a.held)reserve(c.pos.x-X,c.pos.z-Z,3.1,3.1);
     p.route=path(p.x,p.z,getX(goal),getZ(goal));clear.set(old);p.repath=t+1.2
    }
   }
  }
  if(!walking&&(near<5.2||p.mode==='Welcome'||p.mode==='Greeting'||talking))heading=atan2(x-p.x,z-p.z);
  p.dir+=atan2(sin(heading-p.dir),cos(heading-p.dir))*min(1,dt*8.3);
  p.speed+=((walking?(child?2.54:1.7):0)-p.speed)*min(1,dt*12);
  p.g.visible=near<(low?43:mobileMode?61:100);
  if(!p.g.visible)return;
  p.g.position.set(X+p.x,.075,Z+p.z);p.g.rotation.y=p.dir;
  p.rig.pose(p.pace,p.speed,0,false,false,false,{time:t+p.id,stride:child?1.16:1.55,talk:talking,gaze:near<6?.11*sin(t):0});
  if(danger&&!guard&&!walking)p.rig.react('cover',t);
  else if(!walking&&(p.wave>t||p.mode==='Greeting'&&near<12&&near>4||guard&&p.mode==='Welcome'&&near<12)){
   const arm=p.rig.mounts.sides[0];
   const wave=sin(t*5.2+p.id);
   arm.upper.rotation.set(-1.24,0,arm.s*.63,'ZXY');arm.fore.rotation.set(-1.69,0,arm.s*.31*wave);arm.hand.rotation.y=.33*wave
  }else if(!walking&&['Making dinner','Building a model','Setting the table','Reading'].includes(p.task)){
   for(const arm of p.rig.mounts.sides){
    arm.upper.rotation.x=-.52+.11*sin(t*3+arm.s);arm.fore.rotation.x=-.89+.16*cos(t*3+arm.s)
   }
  }
  if(child&&p.task==='Playing ball'&&!walking&&!danger){
   toy.visible=true;toy.position.set(p.x+.82*sin(t*2.7),.31+.7*abs(sin(t*4.1)),p.z+1.1);
   p.rig.mounts.sides[0].thigh.rotation.x=-.44*max(0,cos(t*4.1))
  }
 }
 // A compact contextual control works with keys, pointer lock and touch.
 const card=$('homeCard'),primary=$('homeAct'),secondary=$('homeExtra');
 const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
 function hide(){card.classList.add('hide');candidate=null;topic=''}
 function show(subject,line,action,other=''){
  write($('homeWho'),subject);write($('homeWords'),line);
  write(primary,(mobileMode?'':'N · ')+action);
  write(secondary,(mobileMode?'':'O · ')+other);secondary.classList.toggle('hide',!other);
  card.classList.remove('hide')
 }
 function sight(x,z,p){
  const n=Math.ceil(distance(p,x,z)*4);
  for(let j=1;j<n;j++){
   const u=X+x+(p.x-x)*j/n,v=Z+z+(p.z-z)*j/n;
   if(blocks.some(b=>b.h>1.19&&abs(b.x-u)<b.w&&abs(b.z-v)<b.d))return false
  }
  return true
 }
 function chat(p,t){
  const visits=memory.visits,chats=memory.chats[p.id]++;
  save();
  if(p.id===2){
   if(player.law?.stars)return 'There’s a patrol outside. The family is staying inside.';
   return [visits?'Good to see you again. The motor court is on the left.':'Welcome to Azure Palace. The gate opens as you approach.',
    'The pool is on the right. Walk down the deck to get in.',
    'You can set your starting point at the desk in the office.'][chats%3]
  }
  if(p.follow)return p.id?'Can we go to the pool next?':'I’m right here. Let’s take the garden path.';
  if(!chats)return p.id?'You’re home! Come see what I built in my room.':'Welcome home. Have you seen the view from our garden?';
  if(p.task==='Watching TV')return tv?'The boats are coming in. Want to watch with me?':'Could you turn the TV on?';
  if(p.task==='Playing ball')return 'Watch this! I can keep it up with one foot.';
  if(p.task==='Making dinner')return 'Dinner is almost ready. Could you bring Ayan over?';
  if(chats%3===1){
   const q=people[1-p.id];
   return (p.id?'Mira':'Ayan')+' is in the '+(zone({x:X+q.x,z:Z+q.z})||'garden').toLowerCase()+'.'
  }
  if(p.id)return chats%2?'Let’s race down the garden path!':'Which car did you bring home today?';
  return night?'I left the lights on for you.':visits>1?'I’m glad you came back. Walk with me?':'How was the drive across the bridge?'
 }
 // Use the two actual residents throughout the trip. Their palace routines
 // pause until they get home, so a second family never appears at the gate.
 let trip=false,ride=null;
 const family=()=>people.slice(0,2);
 const atHome=a=>abs(a.pos.x-X)<68&&a.pos.z-Z>=-46&&a.pos.z-Z<=80;
 const canInvite=a=>!!(a?.car&&a.car.d.type!=='bike'&&!a.board&&!a.law?.detained&&abs(a.car.v)<.8&&atHome(a));
 function sit(p,c){
  const {g,rig}=p,{head,spine,root,sides,shadow}=rig.mounts,child=p.id===1;
  if(!p.normal)p.normal=g.scale.clone();
  if(!p.belt){
   const mat=material(.9,0,{color:colour(0x232930)});
   p.belt=part(g,boxGeo,mat,0,1.245,.147,.055,.62,.025);
   p.belt.rotation.z=child?.47:-.47;
   if(child){
    p.booster=new G.Group();
    part(p.booster,boxGeo,mat,0,-.07,0,.38,.14,.4);
    part(p.booster,boxGeo,mat,0,.18,-.174,.39,.46,.066);
    for(const s of [-1,1])part(p.booster,boxGeo,mat,s*.177,.074,.015,.046,.16,.32)
   }
  }
  if(g.parent)g.parent.remove(g);g.rotation.set(0,0,0);rig.pose(0,0,0,false,false,false,{time:0});
  g.scale.copy(p.normal).multiplyScalar(.71);
  const large=c.d.body==='SUV'||c.d.body==='Sedan',coupe=!!c.m.coupe;
  const x=child?(large?.26:0):coupe?-.38:-.3;
  const y=(c.d.seatY||0)+(child?.5:.414)-(coupe?.05:0);
  const z=(c.d.seatZ||0)+(coupe?.66:0)-(child?(large?1.15:.74):.462);
  g.position.set(x,y-.946*g.scale.y,z);c.m.g.add(g);g.visible=p.belt.visible=true;
  if(child){p.booster.position.set(x,y,z);c.m.g.add(p.booster)}
  root.position.set(0,.946,0);root.rotation.set(0,0,0);
  spine.rotation.set(.09,0,0);head.rotation.set(-.07,0,0);
  shadow.visible=false;
  for(const l of sides){
   l.contact.visible=false;l.thigh.rotation.set(-1.42,0,l.s*.08);
   l.shin.rotation.set(1.24,0,0);l.foot.rotation.set(.18,0,0);
   l.upper.rotation.set(-.32,0,l.s*.2);l.fore.rotation.set(-1.06,l.s*.26,0)
  }
 }
 function onFoot(p,a){
  const g=p.g;
  if(p.booster?.parent)p.booster.parent.remove(p.booster);
  if(p.belt)p.belt.visible=false;
  if(p.normal)g.scale.copy(p.normal);
  scene.add(g);g.rotation.set(0,a?.heading||0,0);p.speed=0;
  if(!a)return;
  const side=p.id?1:-1;
  const u=ride.pos.x+side*1.8*cos(ride.h),v=ride.pos.z-side*1.8*sin(ride.h);
  g.position.set(u,.055,v);a.city.resolve(g.position,.34);
  p.dir=a.heading;p.trail=[];p.lastStep=a.pos.clone()
 }
 function endTrip(){
  if(!trip)return;
  for(const p of family()){
   onFoot(p);p.g.visible=false;p.mode=null;p.route=[];p.follow=false;p.until=0;
   p.x=p.id?-2:2;p.z=-2;p.rest=3;p.task='At home';p.trail=null
  }
  trip=false;ride=null;hide()
 }
 function invite(a){
  if(!canInvite(a))return false;
  household();hide();
  if(trip){endTrip();toast('Mira and Ayan are home.');return true}
  trip=true;ride=a.car;toy.visible=false;
  for(const p of family())sit(p,ride);
  if(!a.dest||a.dest===a.city.spots[9]){a.tour=null;a.city.navigate(a,a.city.village.spot)}
  toast('Mira and Ayan are riding with you.');return true
 }
 function travel(a,dt){
  if(!trip||a.board)return;
  if(a.law?.detained||a.car?.d.type==='bike'){
   endTrip();toast('Mira and Ayan have returned to Azure Palace.');return
  }
  if(a.car){
   if(ride!==a.car){ride=a.car;for(const p of family())sit(p,ride)}
   for(const p of family()){
    p.rig.mood(a.worldT+p.id);
    p.rig.mounts.head.rotation.y=.24*sin(a.worldT*.77+p.id*3)
   }
   return
  }
  if(ride){for(const p of family())onFoot(p,a);ride=null}
  // Follow the player's actual footsteps around corners. Separate the
  // two stopping distances to keep the family clear of each other.
  for(const p of family()){
   const g=p.g,pos=g.position;
   if(p.lastStep.distanceToSquared(a.pos)>.36){
    p.trail.push(p.lastStep);p.lastStep=a.pos.clone()
   }
   if(p.trail.length>64||pos.distanceToSquared(a.pos)>45*45){
    pos.copy(p.trail.at(-4)||a.pos);p.trail.length=0
   }
   const d=hypot(a.pos.x-pos.x,a.pos.z-pos.z);
   while(p.trail.length&&pos.distanceToSquared(p.trail[0])<.63)p.trail.shift();
   const q=p.trail[0]||a.pos,dx=q.x-pos.x,dz=q.z-pos.z,r=hypot(dx,dz);
   const speed=d>1.9+p.id*.96?min(6.7,1.85+max(0,d-3)*.84):0;
   const step=min(r,speed*dt);
   if(step>0){
    pos.x+=dx*step/r;pos.z+=dz*step/r;
    if(a.city.resolve(pos,.32)&&p.trail.length)p.trail.shift()
   }
   const angle=step?atan2(dx,dz):atan2(a.pos.x-pos.x,a.pos.z-pos.z);
   p.dir+=atan2(sin(angle-p.dir),cos(angle-p.dir))*min(1,dt*9);
   g.rotation.y=p.dir;pos.y=.05;p.pace+=step*2*P/(p.id?1.16:1.55);
   p.rig.pose(p.pace,speed,0,false,false,false,{time:a.worldT+p.id});g.visible=true
  }
 }
 function key(k){
  if(topic==='ride'&&k==='KeyN'&&player===roam&&!player.map)return invite(player);
  if(!topic||!player||player!==roam||player.map||player.car||player.board||player.law?.detained||!['KeyN','KeyO'].includes(k))return false;
  const t=player.worldT,other=k==='KeyO';
  if(candidate){
   const p=candidate;
   if(!other)speak(p,chat(p,t),t);
   else if(p.id===2){
    if(player.law?.stars)return true;
    welcome=t+38;for(const q of people)q.follow=false;
    speak(p,'I’ll call them to the main entrance.',t)
   }else{
    welcome=0;p.follow=!p.follow;
    speak(p,p.follow?'I’ll come with you.':'See you in a bit.',t);
    p.until=t+1.45
   }
  }else if(topic==='tv'){
   if(other&&player.law?.stars)return false;
   if(other){welcome=0;for(const p of people.slice(0,2)){
    p.follow=false;p.mode='';p.until=0;
    routeTo(p,p.id?-18:-24,-15,'Watching TV',P,39)
   }notice='Mira and Ayan are coming to watch.';expires=t+5}
   else{tv=!tv;film(t)}
  }else if(topic==='office'&&!other){
   memory.start=!memory.start;save();
   if(params.has('home')){
    params.delete('home');
    const here=new URL(location.href);here.searchParams.delete('home');
    try{history.replaceState(history.state,'',here)}catch{}
   }
   notice=memory.start?'You’ll start at the palace next time.':'You’ll start at Volt station next time.';expires=t+5
  }else return false;
  return true
 }
 primary.onclick=()=>key('KeyN');secondary.onclick=()=>key('KeyO');
 function prompt(a,x,z){
  if(!a.map&&canInvite(a)){
   candidate=null;topic='ride';
   show('Azure Palace  /  Family',trip?'Mira and Ayan are with you.':'Take Mira and Ayan to Old village?',trip?'Drop off family':'Take family');return
  }
  if(a.car||a.drone||a.board||a.held||a.law?.armed()||a.law?.detained||a.map||a.action||swim>.08){hide();return}
  let closest=3.85;candidate=null;
  for(const p of people){
   if(trip&&p.id<2)continue;
   const d=distance(p,x,z);
   if(d<closest&&(p.id===2||!a.law?.stars)&&sight(x,z,p)){closest=d;candidate=p}
  }
  const t=a.worldT;
  if(candidate){
   const p=candidate;topic='person';
   show(p.name+'  /  '+p.role,t<p.until?p.speech:p.task,'Talk',p.id===2?(a.law?.stars?'':'Call family'):p.follow?'Go back':'Follow me')
  }else if(x< -9&&x> -34&&z> -24.7&&z< -8){
   topic='tv';show('TV hall',expires>t?notice:'Azure Coast',tv?'TV off':'TV on',a.law?.stars?'':'Family time')
  }else if(x< -22&&x> -34&&z< -26&&z> -42){
   topic='office';show('Office',expires>t?notice:'Free Roam start location',memory.start?'Use Volt station':'Set home here')
  }else hide()
 }
 function zone(p){
  const x=p.x-X,z=p.z-Z;
  if(abs(x)<14&&z>=49&&z<57)return 'Palace gate';
  if(abs(x)>62||abs(z)>51)return '';
  if(abs(x)<35&&z< -7&&z> -43){
   if(abs(x)<8)return 'Grand hall';
   if(z> -25)return x<0?'TV hall':x<23?'Dining room':'Guest room';
   if(x<0)return x< -21?'Office':'Ayan’s room';
   return x<23?'Bedroom':'Washroom'
  }
  if(x>17&&x<54&&z>2&&z<36)return 'Pool terrace';
  if(x< -17&&x> -58&&z>4&&z<40)return 'Motor court';
  if(abs(x-45.63)<5&&abs(z+19)<5.6)return 'Garden pavilion';
  if(abs(x)>18)return 'Garden';
  return 'Azure Palace'
 }
 function guide(p){
  const loc=zone(p);
  if(!loc)return '';
  if(loc==='Azure Palace'||loc==='Palace gate')return opening<1&&detected?'Gate opening…':'Your home';
  if(loc==='Grand hall')return 'TV left · Dining right';
  if(loc==='Pool terrace')return swim>.26?'Swimming':'Walk into pool';
  if(loc==='Ayan’s room')return 'Office through here';
  if(loc==='Bedroom')return 'Ensuite next door';
  if(loc==='Dining room')return 'Guest room next door';
  return 'Azure Palace'
 }
 function drawMap(c){
  c.save();c.translate(X,Z);c.fillStyle='#36584b';c.fillRect(-62,-51,124,102);
  c.fillStyle='#dccaa4';c.fillRect(-35,-43,70,36);c.fillRect(-7,-7,14,59);
  c.fillStyle='#348eb2';c.fillRect(23,9,24,20);c.fillStyle='#756c62';c.fillRect(-55,7,36,32);
  c.fillStyle='#142733';c.font='bold 9px sans-serif';c.textAlign='center';c.fillText('HOME',0,-21);c.restore()
 }
 function enter(a,home,place){
  player=a;lastFilm=-10;shoulder=0;opening=hold=swim=welcome=away=expires=0;inside=detected=false;
  slide();hide();moving.visible=false;
  for(const p of people){
   p.g.visible=false;p.mode=null;p.follow=false;p.until=p.wave=0;p.route=[];
   p.x=p.spots[0][0];p.z=p.spots[0][1];p.idx=0;p.task=p.spots[0][2];p.rest=6;p.look=p.spots[0][4]
  }
  if(home||memory.start){
   a.pos.set(X,0,Z+55);a.heading=P;
   a.park.forEach((c,i)=>place(c,X+(i?3.21:-3.21),Z+55.3,P))
  }
 }
 function exit(){
  endTrip();hide();moving.visible=false;player=null;
  for(const p of people)p.g.visible=false
 }
 let shoulder=0;
 function camera(a,q){
  const angle=a.heading+a.orbit;
  const dx=candidate?candidate.x+X-a.pos.x:0,dz=candidate?candidate.z+Z-a.pos.z:0;
  const facing=dx*sin(angle)+dz*cos(angle);
  const shift=candidate&&facing>.42&&abs(dx*cos(angle)-dz*sin(angle))<1.48?1.23:0;
  shoulder+=(shift-shoulder)*.16;
  if(!candidate&&shoulder<.01||a.car||a.drone||a.board||a.law?.armed())shoulder=0;
  q.x+=shoulder*cos(angle);q.z-=shoulder*sin(angle);q.y+=shoulder*.19;
  const x=a.pos.x-X,z=a.pos.z-Z;
  if(abs(x)<35&&z< -6.8&&z> -43)q.y=min(q.y,5.04);
  if(swim>.02)q.y=max(.61,q.y-swim*.33)
 }
 function frame(a,c){
  if(!shoulder||a.car||a.drone)return;
  const angle=a.heading+a.orbit,pan=shoulder*.63;
  c.lookAt(a.pos.x+sin(angle)+cos(angle)*pan,1.03+a.y*.38+sin(a.lookPitch||0)*1.35,a.pos.z+cos(angle)-sin(angle)*pan)
 }
 function swimming(a,x,z,t){
  swim=a.car||a.board?0:clamp(min(12-abs(x-35),10-abs(z-19))*.58,0,1);
  if(!swim)return;
  const g=a.avatar.g;
  g.position.y-=swim*(1.21+.046*sin(t*3.2));
  if(a.y>.25||a.held||a.action||a.law?.armed())return;
  const {sides,chest,head}=a.avatar.mounts,w=clamp(abs(a.travel)*.67,0,1);
  chest.rotation.x+=swim*.39*w;head.rotation.x-=swim*.32*w;
  for(const l of sides){
   const phase=t*(2.6+1.7*w)+l.s*P/2;
   l.upper.rotation.x+=(-1.28+.64*sin(phase)*w-l.upper.rotation.x)*swim;
   l.upper.rotation.z+=(l.s*(.89+.37*cos(phase))-l.upper.rotation.z)*swim;
   l.fore.rotation.x-=.38*swim
  }
 }
 function tick(a,dt,frozen){
  travel(a,frozen?0:dt);
  const x=a.pos.x-X,z=a.pos.z-Z,t=a.worldT;
  const near=abs(x)<139&&abs(z)<137;
  moving.visible=near;
  if(!near){
   if(inside||detected||opening){inside=detected=false;hold=opening=welcome=0;slide()}
   for(const p of people)if(!trip||p.id===2){p.g.visible=false;p.follow=false}
   swim=0;if(topic)hide();return
  }
  household();clock.value=t;
  motor(a,x,z,dt);
  const here=abs(x)<61.7&&abs(z)<49.6;
  if(here&&!inside){
   inside=true;welcome=t+25;memory.visits++;save();away=0;
   if(!a.law?.stars)toast(memory.visits===1?'Azure Palace · Welcome home':'Welcome back to Azure Palace')
  }
  if(!here&&inside){
   away+=dt;if(away>3){inside=false;welcome=0;for(const p of people)p.follow=false}
  }else away=0;
  const alarm=!!a.law?.stars;
  if(alarm){welcome=0;for(const p of people)if(p.id!==2){p.follow=false;p.until=0}}
  toy.visible=false;
  for(const p of people)if(!trip||p.id===2)updateResident(p,a,x,z,frozen?0:dt,alarm);
  screen.visible=hypot(x+21,z+20)<43;
  if(screen.visible&&tv&&t-lastFilm>.085)film(t);
  swimming(a,x,z,t);prompt(a,x,z)
 }
 return {x:X,enter,exit,tick,guide,zone,camera,drawMap,hide,key,frame,invite,canInvite,get together(){return trip}}
}
