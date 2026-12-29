// City Airport and the Old village airfield. Aircraft face local +Z.
// Frame the two terminals in opposite directions so each route can use
// the same ground procedures, approach and camera rig.
function createCityAirport(env){
 const {scene,wall,box,sheet,sign,add,metal,brushed,bright,masonry,lightPool,
  fixture,patina,colour,night,meadow,plane,village,cull,woods,sunlight,skyDome}=env;
 const G=THREE,V=G.Vector3,P=Math.PI,{abs,min,max,sin,cos,hypot,atan2}=Math;
 const fields=[
  {x:0,z:-616,s:1,name:'City Airport',code:'XCN',spot:{id:'airport',title:'City Airport',x:0,z:-605}},
  {x:4820,z:276,s:-1,name:'Valley Airfield',code:'VLY',spot:{id:'airfield',title:'Valley Airfield',x:4820,z:258}}
 ];
 const navy=0x102739,ink=0x16232c,alloy=0x91a1ab,silver=0xc7cbc9,gold=0xefae42,teal=0x075965;
 const fleet=[
  {name:'Xion Air 218',code:'XA 218',key:'liner',stripe:'#125c6f',trim:'#c89753',price:650},
  {name:'Meridian S7',code:'XS 07',key:'meridian',stripe:'#183044',trim:'#c38b4d',price:450000},
  {name:'Velour LX',code:'XL 12',key:'velour',stripe:'#652c39',trim:'#c9ab72',price:950000}
 ];
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const lerp=(a,b,u)=>a+(b-a)*u;
 const cache=new Map();
 function label(name,bg='#0b2030',fg='#fff7e5',ratio=7){
  const k=[name,bg,fg,ratio].join('/');
  if(cache.has(k))return cache.get(k);
  const map=cv(ratio>=6?1024:512,Math.round((ratio>=6?1024:512)/ratio),(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';
   c.fillStyle=fg;c.font='bold '+Math.floor(h*.67)+'px sans-serif';c.fillText(name,w/2,h*.535,w*.91)
  });
  const m=metal(0xffffff,.63,.05,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:night?1.28:.43});
  cache.set(k,m);return m
 }
 // Surface of revolution through elliptical stations. Coordinates run
 // aft to forward, with independent chine height and vertical radii.
 function skin(rows,N,wrap=false){
  const pos=[],uv=[],index=[];
  for(let j=0;j<rows.length;j++){
   const [z,r,h,y]=rows[j];
   for(let i=0;i<=N;i++){
    const a=(i/N-.5)*2*P,k=pos.length/3;
    pos.push(r*sin(a),y+h*cos(a),z);
    uv.push(wrap?(z+19.5)/39:i/N,wrap?i/N:j/(rows.length-1));
    if(j*i)index.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
   }
  }
  return geometry(pos,uv,index)
 }
 function geometry(pos,uv,index){
  const g=new G.BufferGeometry();
  g.setAttribute('position',new G.Float32BufferAttribute(pos,3));g.setAttribute('uv',new G.Float32BufferAttribute(uv,2));
  g.setIndex(index);g.computeVertexNormals();return g
 }
 function livery(spec,jet){
  const map=cv(mobileMode?1024:2048,mobileMode?512:1024,(c,w,h)=>{
   c.scale(w/2048,h/1024);c.translate(0,512);
   const g=c.createLinearGradient(0,0,0,512);
   for(const [i,col] of [[0,'#fdfdfb'],[.38,'#f2f4f3'],[.61,'#e3e8e9'],[.78,'#aeb9c0'],[1,'#535d69']])g.addColorStop(i,col);
   c.fillStyle=g;c.fillRect(0,0,2048,512);
   function sweep(start,depth,col){
    c.fillStyle=col;c.beginPath();c.moveTo(0,start);
    c.bezierCurveTo(265,start,302,depth,689,depth);
    c.bezierCurveTo(1390,depth,1750,depth+15,2048,depth-71);
    c.lineTo(2048,512);c.lineTo(0,512);c.fill()
   }
   sweep(21,jet?290:353,spec.trim);sweep(47,jet?301:363,'#ebeee9');sweep(62,jet?309:371,spec.stripe);
   c.fillStyle='#102b3518';for(let x=32;x<2010;x+=48)c.fillRect(x,0,1.2,512);
   const gap=jet?116:34;
   for(let x=jet?636:355;x<1648;x+=gap){
    if(abs(x-992)<49&&!jet)continue;
    const r=jet?21:8.6,h=jet?27:13.5;
    for(const [k,col] of [[4,'#f9fbff'],[2,'#647079'],[0,night&&x%5?'#ffd39a':'#19354a']]){
     c.fillStyle=col;c.beginPath();c.ellipse(x,226,r+k,h+k,0,0,P*2);c.fill()
    }
    c.fillStyle='#bbdeea6b';c.fillRect(x-r*.7,226-h*.65,1.39*r,h*.32)
   }
   for(const x of jet?[1680]:[292,992,1698]){
    c.strokeStyle='#455562';c.lineWidth=2.2;
    c.beginPath();c.moveTo(x-23,190);c.quadraticCurveTo(x-23,180,x,180);c.quadraticCurveTo(x+23,180,x+23,190);
    c.lineTo(x+23,310);c.lineTo(x-23,310);c.closePath();c.stroke();
    c.fillStyle='#182e3e';c.fillRect(x-7,212,14,20);c.fillStyle='#a43222';c.fillRect(x+7,259,11,3)
   }
   // Raked windscreen segments wrap around the tapered nose.
   for(let j=0;j<4;j++){
    const x=1779+j*41,top=182+j*2;
    c.beginPath();c.moveTo(x,top);c.lineTo(x+36,top+2);c.lineTo(x+50,228);c.lineTo(x+14,225);
    c.closePath();c.fillStyle=j===3?'#274451':'#0c2130';c.fill();c.strokeStyle='#6a7a81';c.lineWidth=1.6;c.stroke()
   }
   // Share the roof seam. Paint the lettering in the reading direction
   // of each side after mirroring only the base coat and windows.
   c.save();c.scale(1,-1);c.drawImage(c.canvas,0,h/2,w,h/2,0,0,2048,512);c.restore();
   for(const side of [1,-1]){
    c.save();c.scale(side,side);c.textAlign='center';
    c.fillStyle=spec.stripe;c.font='bold italic 66px sans-serif';
    c.fillText(jet?spec.name.toUpperCase():'X I O N   A I R',1310*side,165,535);
    c.fillStyle='#233c49';c.font='bold 25px monospace';c.fillText(spec.code,493*side,178);
    c.restore()
   }
  });
  map.wrapS=map.wrapT=G.ClampToEdgeWrapping;map.anisotropy=mobileMode?2:8;return map
 }
 const models=new Map();
 function airframe(type){
  if(models.has(type))return models.get(type).clone();
  const spec=fleet[type],jet=type>0,long=type===2;
  const shell=new G.Group(),body=new G.Group(),gear=new G.Group();
  shell.name=spec.name;gear.name='Landing gear';body.name='Airframe';shell.add(body,gear);
  const skinMat=metal(0xf5f7f6,.29,.3,{side:G.DoubleSide}),dark=metal(0x14232b,.35,.32),
   trim=metal(parseInt(spec.trim.slice(1),16),.33,.45,{side:G.DoubleSide}),
   color=metal(parseInt(spec.stripe.slice(1),16),.3,.28,{side:G.DoubleSide}),
   chrome=metal(0xaeb9bd,.22,.8,{side:G.DoubleSide}),rubber=metal(0x13191d,.87,.01),
   fan=metal(0x56636a,.42,.61,{side:G.DoubleSide});
  const hull=metal(0xffffff,.34,.25,{map:livery(spec,jet),side:G.DoubleSide});
  const attach=(g,m,x=0,y=0,z=0,parent=body)=>{
   const o=new G.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o
  };
  const tube=(start,end,r,m,parent=body)=>{
   const v=new V(...start),d=new V(...end).sub(v);
   const o=attach(new G.CylinderGeometry(r,r,d.length(),9),m,...v.addScaledVector(d,.5).toArray(),parent);
   o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o
  };
  const lamp=(x,y,z,col)=>{
   const m=new G.MeshBasicMaterial({color:colour(col).multiplyScalar(2.65)});
   attach(new G.SphereGeometry(.105,8,6),m,x,y,z)
  };
  const rings=[[-19.5,.04,.06,5.42],[-18.8,.42,.37,5.25],[-17.2,.8,.75,5.11],[-15.4,1.18,1.13,4.84],[-13,1.65,1.69,4.42],[-11,1.92,1.99,4.12],
   [-9,2.01,2.09,4.03],[0,2.02,2.1,4.02],[11.8,2.02,2.1,4.02],[13.9,1.96,2.04,3.99],[15.2,1.86,1.85,3.88],
   [16.36,1.66,1.54,3.68],[17.38,1.43,1.25,3.58],[18.48,1.09,.91,3.56],[19.03,.74,.61,3.56],[19.39,.38,.31,3.54],[19.5,.01,.01,3.54]];
  attach(skin(rings,mobileMode?36:64,true),hull);
  // Closed cambered sections with a slender trailing edge and turned tips.
  function foil(stations,side,fin=false,m=skinMat){
   const pos=[],uv=[],idx=[],N=20;
   for(const [i,[span,rise,z,chord,depth]] of stations.entries()){
    for(let j=0;j<=N;j++){
     const a=2*P*j/N,f=(1-cos(a))*.5,k=pos.length/3;
     const bulge=sin(a)*depth*(.9+.52*cos(a));
     pos.push(fin?bulge:side*span,fin?span:rise+bulge,z-f*chord);
     uv.push(f,i/(stations.length-1));
     if(i*j)idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
    }
   }
   attach(geometry(pos,uv,idx),m)
  }
  const height=jet?12:10.12;
  foil([[4.9,0,-9.87,8.5,.31],[6.14,0,-11.74,6.8,.27],[height,0,-15.7,3.5,.12],[height+1.66,0,-17,2.35,.064],[height+1.76,0,-17.23,2.09,.002]],1,true,color);
  for(const s of [-1,1]){
   const tail=jet?12.86:5.21;
   foil([[0,tail,-14.75,4.36,.244],[2.6,tail+.28,-15.92,3.12,.164],[6.64,tail+.89,-18.18,1.39,.046],[6.8,tail+.92,-18.32,1.22,.004]],s);
   foil([[.92,3.37,4.15,9.05,.63],[3.41,3.14,3.52,7.91,.49],[6.3,3.31,2.03,6.94,.41],[10.1,3.79,-.12,4.86,.29],
    [14,4.19,-2.76,3.42,.188],[17.1,4.71,-4.88,1.94,.092],[17.54,4.98,-5.2,1.63,.041]],s);
   foil([[17.54,4.98,-5.2,1.63,.041],[17.94,5.66,-5.69,1.28,.04],[18.56,7.11,-6.84,.63,.01]],s,false,color);
   lamp(s*17.55,4.94,-5.38,s<0?0x48ff86:0xff3b28);
   for(const [x,y,z] of [[5,3.1,-4.4],[8.4,3.32,-4.84],[12,3.68,-5.64]]){
    const f=attach(new G.SphereGeometry(1,10,8),skinMat,x*s,y,z);
    f.scale.set(.149,.174,1.19)
   }
   for(const [a,b] of [[[-.24,6.45,-12.73],[-.115,height+.97,-17.65]],[[-.222,6.27,-13.64],[-.129,height+.62,-18.48]]])
    tube([a[0]*s,a[1],a[2]],[b[0]*s,b[1],b[2]],.098,trim);
   const x=(jet?3.15:6)*s,y=jet?4.6:1.93,z=jet?-9:3.53;
   tube([x,y+.69,z-.82],[jet?s*1.58:x,jet?4.51:3.41,z-1.32],.335,chrome);
   const profile=[[-2.46,.76],[-1.95,1.07],[-1.16,1.31],[.95,1.27],[1.41,1.22]].map(([d,r])=>[d,r,r,0]);
   attach(skin(profile,32),jet?color:skinMat,x,y,z);
   attach(skin([[1.4,1.22,1.22,0],[1.57,1.19,1.19,0],[1.64,1.13,1.13,0],[1.57,1.061,1.061,0],[1.28,1.04,1.04,0]],32),chrome,x,y,z);
   tube([x,y,z-2.47],[x,y,z+1.22],1.047,dark);
   tube([x,y,z-2.75],[x,y,z-2.33],.59,fan);
   for(let j=0;j<22;j++){
    const a=j*P/11;
    const blade=attach(new G.BoxGeometry(.05,.78,.053),fan,x+.624*sin(a),y+.624*cos(a),z+1.242);
    blade.rotation.z=-a+.25
   }
   attach(new G.SphereGeometry(.265,16,9),chrome,x,y,z+1.295);
   const main=3.24*s;
   tube([main,.61,-2.19],[main,3.1,-2.19],.139,chrome,gear);
   tube([s*1.2,2.47,-1],[main,.97,-2.19],.09,fan,gear);
   for(const t of [-1,1])wheel(main+t*.239,-2.19,.576)
  }
  function wheel(x,z,r){
   const t=attach(new G.CylinderGeometry(r,r,.365,18),rubber,x,r,z,gear);t.rotation.z=P/2;
   const hub=attach(new G.CylinderGeometry(r*.56,r*.56,.38,16),chrome,x,r,z,gear);hub.rotation.z=P/2
  }
  tube([0,.4,13.78],[0,2.66,13.78],.112,chrome,gear);
  tube([0,.66,13.78],[0,2.2,12.63],.074,fan,gear);
  for(const q of [-.194,.194])wheel(q,13.78,.414);
  lamp(0,6.16,1,0xff291e);lamp(0,3.02,17.5,0xfff4d4);
  batchRigid(body,2);batchRigid(gear,2);
  if(jet)shell.scale.set(long?.693:.495,long?.65:.495,long?.76:.495);
  models.set(type,shell);return shell.clone()
 }
 const glass=metal(0x72a4b7,.16,.32,{transparent:true,opacity:night?.23:.32,depthWrite:false,envMapIntensity:1.6});
 const glassBlue=metal(0x244356,.17,.51,{envMapIntensity:1.8,emissive:night?0x173441:0});
 const apron=env.tiled(metal(0x999b99,.83,.025,{map:cv(512,512,(c,w,h)=>{
  const r=mulb(735);c.fillStyle='#6d6d6a';c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128){
   const t=192+22*r()|0;c.fillStyle='rgb('+t+','+t+','+(t-2)+')';c.fillRect(x+1,y+1,126,126);
   c.fillStyle='#fffffc88';c.fillRect(x+2,y+2,124,1)
  }
  for(let j=0;j<19500;j++){c.fillStyle=j%2?'#0804011a':'#ffffff2a';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*2)}
 }),bumpMap:patina,bumpScale:.018}),15,15);
 const runway=env.tiled(metal(0x999c9f,.87,.04,{map:roadMat.map,normalMap:roadMat.normalMap,roughnessMap:roadMat.roughnessMap}),9,8);
 const rubber=cv(256,256,(c,w,h)=>{
  const random=mulb(734);
  for(let k=0;k<86;k++){
   const x=random()*w,y=h*(random()*.85+.075);
   const g=c.createLinearGradient(x-124,y,x+124,y);
   g.addColorStop(0,'#12131800');g.addColorStop(.58,'#1213183d');g.addColorStop(1,'#12131800');
   c.fillStyle=g;c.fillRect(x-124,y,248,2+random()*9)
  }
  c.globalCompositeOperation='destination-in';
  const g=c.createLinearGradient(0,0,w,0);
  g.addColorStop(0,'#0000');g.addColorStop(.33,'#000');g.addColorStop(.72,'#000');g.addColorStop(1,'#0000');
  c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 const skid=new G.MeshBasicMaterial({map:rubber,transparent:true,opacity:.5,depthWrite:false});
 const rug=metal(0x24333c,.87,.02),round=new G.CylinderGeometry(.5,.5,1,32);
 const edgeGlow=new G.MeshBasicMaterial({color:colour(0xfff9df).multiplyScalar(2.4)});
 const glowMap=cv(96,96,c=>{
  const g=c.createRadialGradient(48,48,1,48,48,47);
  g.addColorStop(0,'#ffffffec');g.addColorStop(.21,'#ffffff77');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,96,96)
 });
 const glow=new G.MeshBasicMaterial({map:glowMap,blending:G.AdditiveBlending,transparent:true,depthWrite:false,opacity:.51});
 // Local u runs to the right at the entrance, v goes towards the runway.
 function build(f){
  const S=f.s,city=S===1,X=u=>f.x+u*S,Z=v=>f.z-v*S,rot=city?0:P;
  const B=(u,y,v,w,h,d,c,m=masonry,r=360,cast=true)=>box(X(u),y,Z(v),w,h,d,c,m,0,r,cast);
  const F=(u,y,v,w,d,c,m=masonry,r=620,a=0)=>sheet(m,X(u),y,Z(v),w,d,c,a,r);
  const post=(u,v,y,h,w,c,m=brushed,r=360)=>add(m,round,X(u),y+h/2,Z(v),w,h,w,c,0,r);
  const W=(u,v,w,d,h=8)=>wall(X(u),Z(v),w,d,h);
  const board=(text,u,y,v,w,h,bg,fg,back=false)=>sign(label(text,bg,fg,w/h),X(u),y,Z(v),w,h,rot+(back?P:0),450);
  const light=(u,y,v,w,d,c=0xffefd4)=>B(u,y,v,w,.07,d,c,bright,260,false);
  const stripe=(u,v,w,d,c=0xeee8dc,r=1200)=>F(u,.084,v,w,d,c,masonry,r);
  const lamp=(u,v,c)=>{
   B(u,.19,v,.35,.28,.35,c,edgeGlow,1180,false);
   if(night)F(u,.13,v,6,6,c,glow,1080)
  };
  // Reclaimed north shore and graded rural strip. 45 m wide, opposing
  // thresholds, touchdown blocks, taxiway centre and runway edge lights.
  const west=city?-1090:-846,east=city?570:805,mid=(west+east)/2,len=east-west;
  B(mid,-1.59,164,len+40,3.16,308,0x636566,masonry,2100,false);
  F(mid,.002,106.5,len+38,188,0xecf3df,meadow,2100);
  F(mid,.002,281.5,len+38,72,0xecf3df,meadow,2100);
  for(const q of [-1,1])F(mid+q*(len/2+9.5),.002,223,19,45,0xecf3df,meadow,2100);
  F(mid,.037,223,len,45,0xffffff,runway,2100);
  F(0,.041,99,city?365:230,124,0xffffff,apron,1050);
  F(-286,.05,149,738,24,0xffffff,runway,1350);
  for(const x of [-633,-218,48]){
   F(x,.052,186,29,78,0xffffff,runway,1370);
   for(const v of [158,200])F(x+8,.054,v,43,34,0xffffff,runway,1370);
   if(x===48)stripe(x,186,.35,64,gold);
   for(const q of [-1,1])stripe(x+q*5.1,171,8.5,1.1,gold)
  }
  for(const q of [-1,1]){
   stripe(mid,223+q*21.6,len-3,.62);
   for(let x=west+10;x<east;x+=28)lamp(x,223+q*23.3,0xfff4cb);
   const x=q===1?west:east;
   for(const s of [-1,1])F(x+q*308,.082,223+s*3.41,222,4.43,0xffffff,skid,1100);
   for(let k=-5;k<=5;k++){
    stripe(x+q*16,223+k*3.65,26,1.84);lamp(x,223+k*3.8,0x61ffb3)
   }
   const number=label((city?q:-q)>0?'09':'27','#363939','#ffffff',1.8);
   F(x+q*50,.088,223,15,10,0xffffff,number,1320,rot-q*P/2);
   for(const s of [-1,1]){
    stripe(x+q*251,223+s*11.5,47,5.3);
    for(const u of [130,368,459])for(let j=0;j<2;j++)stripe(x+q*u,223+s*(9+j*3.4),24,1.75)
   }
  }
  for(let x=west+94;x<east-80;x+=49)stripe(x,223,26,.65);
  for(let x=-600;x<87;x+=19)if(x< -135||x>10)lamp(x,135,0x57b9ff);
  for(const u of [-78,-22,33,86]){
   stripe(u,87,.23,79,gold);stripe(u,59,10,.23,gold);
   for(const s of [-1,1])stripe(u+23*s,88,.14,68,0xc6684b);
   F(u,.072,86,46,42,0xffffff,env.occl,570)
  }
  // Terminal apron, public approach and open central doors.
  if(city){
   for(const s of [-1,1])W(s*307.5,-32,593,1,2);
   B(0,-1.17,-2,260,2.31,61,0x797b7a,masonry,1320,false);
   F(0,.019,-12,259,41,0xffffff,runway,740);
   F(0,.036,-4,182,10,0xffffff,apron);
   for(const s of [-1,1]){
    stripe(s*67,-28,109,.18,gold);
    for(let j=0;j<21;j++)stripe(s*(17+j*3.52),-22,.1,7.3);
    for(let j=0;j<8;j++){
     const x=s*(7+j*7);
     post(x,-7.2,.06,.85,.18,ink);post(x,-7.2,.67,.09,.19,0xffc469,bright)
    }
    B(s*89,.48,-5,.36,.95,53,ink);W(s*89,-5,.36,53);
    B(s*68,1.39,1,42,2.84,.12,alloy,brushed);W(s*68,1,42,.36)
   }
   for(let k=-4;k<=4;k++)stripe(k*.91,-14,.46,11.53);
   for(const s of [-1,1]){
    post(s*11,-34,0,7,.29,alloy);
    B(s*11,6.85,-34,1.24,.32,.41,ink)
   }
   B(0,7.24,-34,22.72,2.14,.39,navy,brushed);
   board('↑   CITY AIRPORT    /    DEPARTURES',0,7.24,-34.22,20.8,1.98)
  }
  F(0,.048,20,96,43,0xe8e0d2,apron);
  for(const q of [-1,1]){
   W(47*q,20,.35,41);W(25.5*q,0,43,.33);
   B(47*q,4.41,20,.22,8.8,40,0xffffff,glass);
   B(25.5*q,4.44,0,43,8.84,.18,0xffffff,glass);
   B(25.5*q,1.21,0,43,.11,.25,alloy,brushed);
   for(let v=0;v<=40;v+=4)B(q*47,4.41,v,.36,8.8,.17,ink,brushed);
   for(const x of [5,19,33,45]){
    post(x*q,-4,.042,7.73,.55,silver);
    B(x*q,3.55,-4,.75,6.88,.83,alloy,brushed);W(x*q,-4,.64,.64);
    for(const s of [-1,1])env.rod([X(x*q),5.15,Z(-4)],[X(x*q+s*3.25),8.22,Z(-4)],.207,alloy);
    if(night){F(x*q,.091,-4,14,16,0xffdbad,lightPool);fixture(X(x*q),6,Z(-4),0xffcf9e,86,14)}
   }
  }
  W(0,0,9,.57,4).vehicleOnly=true;
  W(0,40,94,.34,13);
  B(0,4.5,40,94,9,.12,0xffffff,glass);
  for(const v of [0,40]){
   for(let x=-46;x<=46;x+=4)if(v||abs(x)>3){
    B(x,4.55,v,.16,9,.35,ink,brushed);
    if(abs(x)%12===2)B(x,4.55,v,.39,9,.67,silver,brushed)
   }
   for(const y of [3.6,6.5,8.65])B(0,y,v,94,.15,.42,navy,brushed)
  }
  // A barrel roof assembled from tangent strips with a bright soffit
  // and steel ribs. Skylights run across the departures hall.
  const arc=v=>8.76+3.31*(1-((v-20)/26)**2);
  for(let v=-6;v<46;v+=2){
   const a=arc(v),b=arc(v+2),slope=atan2(b-a,2);
   add(v%8===0?glassBlue:masonry,env.cube,f.x,(a+b)*.5,Z(v+1),98,.35,hypot(2,b-a)+.04,silver,rot,1020,true,slope);
   if(v%4===0){
    B(0,a-.31,v,98,.43,.18,navy,brushed);
    light(0,a-.56,v,92,.108)
   }
  }
  B(0,8.37,-6.5,99,1.22,.92,ink,brushed,740);
  B(0,8.24,-7.02,98,.114,.095,gold,bright,560,false);
  B(0,9.79,-7.16,40.4,3.68,.52,navy,brushed,840);
  board(city?'C I T Y   A I R P O R T':'V A L L E Y   A I R F I E L D',0,9.78,-7.46,39.8,3.34);
  board('DEPARTURES    ↑',0,4.4,-.31,8.4,1.28);
  for(const q of [-1,1]){
   const x=q*12;
   B(x,.59,11,14,1.12,1.01,navy);W(x,11,14,1.06,1.25);
   B(x,1.15,11,14.18,.11,1.23,silver,brushed);B(x,.58,10.46,13.95,.065,.066,gold,bright);
   B(x,4.3,11,14,1.25,.37,teal);
   board(q<0?'01   /   XION AIR':'02   /   PRIVATE JETS',x,4.3,10.78,13.7,1.17);
   for(const i of [-5,-2,2,5]){
    B(x+i,1.49,11,.94,.59,.14,ink,brushed);B(x+i,1.51,10.92,.88,.51,.06,0x649ea9,bright)
   }
   for(const j of [0,1]){
    const u=x+q*(j*4-2);
    for(const d of [4,7,10])post(u,d,.05,.94,.086,alloy);
    B(u,.89,7,.054,.14,6,navy)
   }
   // Security lanes are separated from the public hall with a full-height partition.
   W(q*24.63,20,44.92,.43,14);
   B(q*28,3.65,20,38,7.3,.24,0xffffff,glass);
   B(q*4.32,3.65,20,4.28,7.3,.24,0xffffff,glass);
   // Side lanes carry passengers between arrivals and departures.
   for(const u of [6.55,8.96])B(q*u,1.56,20,.21,3.12,1.4,ink,brushed);
   B(q*7.755,3.12,20,2.62,.28,1.43,navy);
   B(q*7.755,2.95,19.32,2.3,.069,.1,q<0?0x32c597:0xff674f,bright);
   board(q<0?'TRANSIT':'ARRIVALS',q*7.755,3.1,19.24,2.56,.45);
   for(let k=0;k<10;k++)B(q*(10.18+4*k),3.68,20,.125,7.4,.23,navy,brushed);
   B(q*2.02,1.7,20,.34,3.4,1.42,navy);
   B(q*4.58,1.16,19.9,3.28,2.3,2.71,0x566777);
   B(q*4.58,1.15,18.51,2.44,1.27,.12,ink);B(q*4.58,.6,18,2.53,.21,3.52,alloy,brushed);
   W(q*4.58,19,3.26,3.8,2.4);
   for(let j=0;j<10;j++)B(q*4.58,.734,16.51+j*.181,2.5,.059,.107,navy,brushed,149,false);
   for(const v of [27,32])for(const j of [0,1,2,3]){
    const u=q*(11.7+j*7.85);
    for(let i=-3;i<=3;i++){
     B(u+i*.866,.567,v,.791,.146,.73,navy,brushed,190,false);
     B(u+i*.866,.992,v-.32,.791,.854,.134,navy,brushed,190,false)
    }
    for(const s of [-1,1])B(u+s*2,.277,v,.116,.54,.62,alloy,brushed,190,false);
    W(u,v,6.14,.82,1.39)
   }
   B(q*6,1.01,37,2.4,1.98,1.23,teal);W(q*6,37,2.4,1.23,2);
   B(q*4,1.56,39.63,3.85,3.12,.42,ink,brushed);
   B(q*4,1.51,39.33,3.14,2.97,.22,0xffffff,glassBlue);
   light(q*4,2.97,39.17,3.14,.15,0xffd995);
   board(q<0?'A1   /   BOARDING':'A2   /   PRIVATE',q*6,3.4,36.8,8,1.11)
  }
  B(0,3.39,20,4.4,.42,1.43,navy);
  board('SECURITY     ↑',0,4.03,19.22,7.33,1.09);
  board('EXIT    ↓',0,4.03,20.8,6,.98,undefined,undefined,true);
  F(0,.072,20,3.9,6,0xffffff,rug,220);
  f.barrier=W(0,20,4.41,.37,14);
  f.gate=new G.Group();f.gate.position.set(f.x,0,Z(20));scene.add(f.gate);
  f.signal=metal(0xffffff,.24,.29,{emissive:0xff3322});
  for(const q of [-1,1]){
   const g=new G.Mesh(new G.BoxGeometry(1.92,1.37,.103),glassBlue);
   g.position.set(q*.96,.805,0);f.gate.add(g);
   const bar=new G.Mesh(new G.BoxGeometry(1.94,.074,.148),f.signal);
   bar.position.set(q*.96,1.51,0);f.gate.add(bar)
  }
  // Control tower with a projecting, glazed watch room and rotating radar.
  const tx=city?126:108;
  post(tx,57,.05,32,6.5,silver,masonry,1050);
  for(const [y,w,h,c,m] of [[.1,11,5.5,ink,masonry],[29,9,3,navy,masonry],[32,15,.89,alloy,brushed],
   [33,13.5,4.34,0xffffff,glassBlue],[37.29,16,.82,silver,brushed],[38.13,9,1.4,ink,masonry],[39.5,.52,6,silver,brushed]])
   post(tx,57,y,h,w,c,m,1120);
  for(let i=0;i<16;i++)post(tx+6.77*sin(i*P/8),57+6.77*cos(i*P/8),32.56,5,.18,ink,brushed,702);
  post(tx,57,45.42,.71,.6,0xff3221,bright,1070);
  f.radar=new G.Mesh(new G.BoxGeometry(6.57,1.2,.68),metal(0xc5c8cb));
  f.radar.position.set(X(tx),42.49,Z(57));scene.add(f.radar);
  for(const q of [-1,1]){
   const x=q*(city?231:187);
   B(x,7.3,79,94,14.6,58,0x73808a,masonry,850);
   B(x,7.16,49.78,89,13.22,.72,ink,brushed,810);
   B(x,15,79,95,1,59,0xa7aaab,brushed,840);
   for(let k=-4;k<=4;k++)B(x+k*9,6.9,49.24,8.9,12.99,.55,0x8c9596,masonry,730);
   board('XION    /    HANGAR   '+(q>0?'01':'02'),x,12.43,48.87,28,2.1);
   for(let i=1;i<=3;i++){
    const u=q*(47+i*28);
    post(u,51,0,16,.32,alloy,brushed,570);B(u,16.15,51,4.54,.94,.61,ink,brushed);
    light(u,15.61,51,4.22,.44);if(night)F(u,.097,67,37,42,0xffe3cb,lightPool)
   }
  }
  // Covered passenger boarding bridge with alternating glass bays.
  B(-33,4.24,52,4.3,3.69,24,0xffffff,glassBlue);
  for(const y of [2.46,6.11])B(-33,y,52,4.6,.32,24,silver);
  for(let i=0;i<=12;i++)for(const q of [-1,1])B(-33+2.15*q,4.24,40+2*i,.19,3.72,.18,silver);
  B(-33,3.14,64,4.66,5.95,5.12,navy);
  // Telescope from the rotunda to the forward door when the stand is occupied.
  f.bridge=new G.Group();f.bridge.position.set(X(-32.88),4.23,Z(66));f.bridge.rotation.y=rot;
  for(const [y,h,w,m] of [[0,2.53,3.04,glassBlue],[-1.32,.22,3.27,brushed],[1.32,.22,3.27,brushed]]){
   const panel=new G.Mesh(new G.BoxGeometry(w,h,16),m);
   panel.position.set(0,y,-8);panel.castShadow=ultra;f.bridge.add(panel)
  }
  scene.add(f.bridge);
  // A flight information board just inside the portal.
  f.board=cv(1024,352,(c,w,h)=>{c.fillStyle='#0a1821';c.fillRect(0,0,w,h)});
  f.board.wrapS=f.board.wrapT=G.ClampToEdgeWrapping;
  const boardMat=new G.MeshBasicMaterial({map:f.board});
  sign(boardMat,X(-12),5.87,Z(19.52),12,4.12,rot,210);
  f.lastBoard=-1
 }
 fields.forEach(build);
 const coord=(f,u,y,v)=>new V(f.x+u*f.s,y,f.z-v*f.s);
 const curve=points=>new G.CatmullRomCurve3(points.map(([u,v])=>new V(u,0,v)));
 const taxiOut=curve([[-20,84],[-52,85],[-76,102],[-93,135],[-122,149],[-480,149],[-598,149],[-628,163],[-633,185],[-627,209],[-608,221],[-588,223]]);
 const taxiIn=curve([[-178,223],[-203,216],[-219,193],[-218,169],[-202,152],[-173,149],[-111,149],[-61,145],[-28,122],[-14,98],[-13,84]]);
 // Ground markings follow the exact curves flown by the simulation.
 for(const f of fields)for(const path of [taxiOut,taxiIn]){
  const n=Math.ceil(path.getLength()/8);
  let a=path.getPointAt(0);
  for(let i=1;i<=n;i++){
   const b=path.getPointAt(i/n),mid=coord(f,(a.x+b.x)/2,.087,(a.z+b.z)/2);
   sheet(masonry,mid.x,mid.y,mid.z,.28,a.distanceTo(b)+.06,gold,atan2(a.x-b.x,b.z-a.z),1320);
   a=b
  }
 }
 const arrival=119;
 // Metres, seconds. Braking begins at the same 84 m/s as the final
 // approach. The turn between the two valleys is eased into both straights.
 function track(from,t){
  const f=fields[from],dest=fields[1-from];
  if(t<26||t>=105){
   const out=t<26,q=clamp(out?t/26:(t-105)/14,0,1);
   const p=(out?taxiOut:taxiIn).getPointAt(.31*q+.69*smooth(q));
   return coord(out?f:dest,p.x,0,p.z)
  }
  const d=t-26,r=t-94;
  const u=t<40?-588+3*d*d:t<94?84*(t-40):4536+84*r-42*r*r/11;
  const y=min(304*smooth((u+124)/1346),304*smooth((4536-u)/1510));
  const z=lerp(f.z-f.s*223,dest.z-dest.s*223,smooth((u-830)/2660));
  return new V(f.x+f.s*u,y,z)
 }
 function phase(t){
  return t<26?'Taxiing out':t<38?'Takeoff roll':t<54?'Climbing':t<76?'Cruising':t<94?'Final approach':t<105?'Touchdown':'Taxiing to arrivals'
 }
 function craft(type){
  const g=airframe(type),gear=g.getObjectByName('Landing gear'),size=g.scale.x;
  const shadow=new G.Mesh(plane,new G.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,color:0x070d14}));
  scene.add(g,shadow);return {g,gear,size,shadow,type}
 }
 function park(o,f,u,v,h){
  o.g.position.copy(coord(f,u,.097,v));o.g.rotation.set(0,h+(f.s<0?P:0),0);
  o.shadow.position.copy(o.g.position).setY(.105);o.shadow.scale.setScalar(49*o.size);o.shadow.material.opacity=.89
 }
 function visible(o,b){o.g.visible=b;o.shadow.visible=b&&o.g.position.y<72}
 function animate(o,from,t){
  const p=track(from,t),front=track(from,t+.079),behind=track(from,t-.079);
  const delta=front.sub(behind),h=atan2(delta.x,delta.z);
  const bank=.21*(sin(P*clamp((t-49)/16,0,1))-sin(P*clamp((t-65)/16,0,1)));
  const pitch=.143*smooth((t-36.6)/3)*(1-smooth((t-49)/6))-.049*smooth((t-76)/7)+.103*smooth((t-91)/3)-.054*smooth((t-94)/2);
  o.g.rotation.set(-pitch,h,bank,'YXZ');o.g.position.copy(p).y+=.096+max(0,pitch)*2.2*o.size;
  const extension=1-smooth((t-40)/3.3)+smooth((t-84)/4);
  o.gear.visible=extension>.02;o.gear.scale.y=extension;o.gear.position.y=(1-extension)*2.65;
  o.shadow.position.set(p.x-p.y*.82,.105,p.z-p.y*.94);
  o.shadow.material.opacity=.91*(1-smooth(p.y/72));o.shadow.scale.setScalar(49*o.size+p.y*.56);
  visible(o,true);return {p,h,speed:delta.length()/.158}
 }
 const timed=[];
 function apronTraffic(a,inFlight=false){
  if(runway.map!==roadMat.map)Object.assign(runway,{map:roadMat.map,normalMap:roadMat.normalMap,roughnessMap:roadMat.roughnessMap,needsUpdate:true});
  if(!timed.length){
   // Stagger arrivals and departures at each field. A single timetable
   // reserves the runway through the whole landing and takeoff sequence.
   for(const t of [0,1])timed.push(craft(t));
   for(const f of fields){
    f.parked=[];
    for(const [type,u,v,h] of [[0,-20,84,-P/2],[1,32,79,P-.19],[2,75,83,P+.23],[0,-117,79,P-.14]]){
     const o=craft(type);park(o,f,u,v,h);f.parked.push(o)
    }
   }
  }
  for(let i=0;i<2;i++){
   const f=fields[i],near=hypot(a.pos.x-f.x,a.pos.z-f.z)<(mobileMode?540:870);
   for(const [j,o] of f.parked.entries())visible(o,near&&!(inFlight&&(j===a.flight.type||j===0)));
   f.bridge.visible=near;
   f.bridge.scale.z=inFlight ? .02 : 1;
   f.radar.visible=near;f.radar.rotation.y=a.worldT*1.52;
   visible(timed[i],false)
  }
  if(inFlight)return;
  const tick=(a.worldT+30)%132;
  for(let i=0;i<2;i++){
   const t=(tick+i*11)%132;
   if(t<5||t>=109)continue;
   const pos=track(i,t);
   if(pos.distanceToSquared(a.pos)<(low?1120:1850)**2)animate(timed[i],i,t)
  }
 }
 // A shared set of articulated actors follows the active concourse.
 const visitors=[],staff=[],palette=[[0x34485a,0xb8a183,0x242932],[0x85453b,0xe8c08d,0x36373a],
  [0x657561,0x322e24,0x262e37],[0xc0b096,0x513c28,0x1b2a37],[0x665378,0xf7cc79,0x333438],[0x315363,0xf4e0c4,0x343133]];
 function actor(i,role){
  const guard=role==='guard';
  const rig=XionCrew.create(guard?3:i%4,false,false,role?[0x233b50,0xd7ad66,0x1b2836]:palette[i%6],guard?1:0);
  const bag=new G.Group();
  if(!role){
   const shell=metal([0x273644,0x80513d,0x866543,0x324c53][i%4],.42,.38),trim=metal(0x191e21);
   const piece=(x,y,z,w,h,d,m)=>{
    const mesh=new G.Mesh(new G.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);bag.add(mesh)
   };
   piece(0,.34,0,.345,.52,.218,shell);
   for(const q of [-1,1]){
    piece(.11*q,.726,0,.019,.343,.019,trim);
    for(const j of [-1,1])piece(.124*q,.047,.073*j,.056,.086,.073,trim)
   }
   piece(0,.892,0,.26,.034,.033,trim);
   for(let j=-2;j<=2;j++)piece(j*.061,.345,-.109,.011,.44,.012,trim);
   batchRigid(bag,2);scene.add(bag)
  }
  scene.add(rig.g);return {rig,bag,role}
 }
 function crowd(index,t){
  for(const p of [...visitors,...staff]){p.rig.g.visible=false;p.bag.visible=false}
  if(index<0)return;
  const f=fields[index];
  if(!staff.length){
   for(const [i,[role,u,v]] of [['guard',-2.99,15.47],['guard',3.07,22.61],['staff',-9,12.1],['staff',9,12.1]].entries()){
    staff.push({...actor(i,role),u,v})
   }
  }
  const show=(p,x,z,h,speed,i)=>{
   const {rig,bag}=p;
   const dist=hypot(C.position.x-x,C.position.z-z);
   if(dist>(low?44:83))return;
   rig.g.visible=true;rig.g.position.set(x,.078,z);rig.g.rotation.y=h;
   if(!p.role){
    bag.visible=true;bag.position.set(x+.34*cos(h)-.34*sin(h),.073,z-.34*sin(h)-.34*cos(h));
    bag.rotation.set(-.29,h,0,'YXZ')
   }
   rig.pose(t*speed*4.33+i,speed,0,false,false,false,{time:t+i,glance:sin(t*.41+i)*.7,talk:!speed&&i%3===0})
  };
  for(const [i,p] of staff.entries()){
   const walk=i===1?sin(.46*t)*.32:0;
   show(p,f.x+f.s*(p.u+walk),f.z-f.s*p.v,(f.s===1?0:P)+.16*sin(t*.71+i),0,i)
  }
  const count=low?10:mobileMode?15:26;
  if(visitors.length<count)visitors.push(actor(visitors.length,null));
  visitors.forEach((p,i)=>{
   // Two-way circulation with a stop at the counters, then a walk to the gates.
   const progress=(t*1.12+i*116/count)%116;
   const route=[[0,-1.23,-6],[11,-1.53,4],[17,-6.8,8.4],[22,-6.8,8.4],
    [25,-4,9],[29,-4,13.2],[34,-7.74,15.5],[44,-7.74,24.7],[47,-6.3,25.3],
    [55,-4,35.4],[58,-4,35.4],[61,-4,39.3],[65,4,39.3],[69,4,35.4],[77,6.3,25.3],[79,7.74,24.7],
    [88,7.74,15.5],[93,4,13.2],[102,3.5,3.5],[112,1.24,-6],[116,-1.23,-6]];
   let j=1;while(route[j][0]<progress)j++;
   const [time,u,v]=route[j-1],[end,x,z]=route[j],k=(progress-time)/(end-time);
   let a=lerp(u,x,k),d=lerp(v,z,k),h=time===17||time===55?P:atan2(x-u,v-z),speed=hypot(x-u,z-v)/(end-time);
   if(i%5===2){a=(i%2?-1:1)*(11+(i%8)*3.05);d=29.8;h=P+.54*sin(t*.2+i);speed=0}
   if(d<39)show(p,f.x+f.s*a,f.z-f.s*d,h+(f.s===1?0:P),speed,i)
  })
 }
 function boardInfo(f,t){
  const minute=Math.floor(t/5);
  if(f.lastBoard===minute)return;
  f.lastBoard=minute;
  const c=f.board.image.getContext('2d');
  c.fillStyle='#0b1c27';c.fillRect(0,0,1024,352);
  c.fillStyle='#e8ae4d';c.font='bold 44px sans-serif';c.fillText('DEPARTURES',32,58);
  c.font='bold 30px monospace';c.fillText(f.code+'   /   T1',740,55);
  const next=fields[f===fields[0]?1:0];
  const eta=Math.ceil((132-(t+30+(f===fields[1]?11:0))%132)%132);
  for(const [i,row] of [['XA 218',next.name,'A1','CHECK IN'],['XS 07','Private jet','A2','ON DEMAND'],['XL 12','Private jet','A2','ON DEMAND'],['XA 220',next.name,'A1',eta+' SEC']].entries()){
   c.fillStyle=i%2?'#142d3d':'#1c394a';c.fillRect(11,83+i*64,1002,60);
   c.fillStyle='#f2f7ff';c.font='bold 35px monospace';
   row.forEach((s,j)=>c.fillText(s,[31,227,679,781][j],147+i*64,[166,440,84,218][j]))
  }
  f.board.needsUpdate=true
 }
 // Tickets are checked at the public counter and charged only at boarding.
 // An unused reservation belongs to one traveller and one terminal.
 const passes=new Map();
 let location=null,scan=0,agent=null,overlay,traveller;
 function locate(p){
  const i=p.x>4000?1:0,f=fields[i],u=(p.x-f.x)*f.s,v=(f.z-p.z)*f.s;
  if(abs(u)>88||v< -28||v>42)return null;
  return {f,i,u,v}
 }
 function stopReason(a){
  if(a.car||a.board)return 'Park and enter on foot';
  if(a.law?.stars||a.law?.detained)return 'Security hold · Clear your wanted level';
  if(a.law?.selected||a.law?.armed?.())return 'Security hold · Holster your weapon with B';
  if(a.held||a.drone||a.flying?.length||a.y>.21)return 'Stand on the ground with hands free';
  if(a.city.palace?.together)return 'Finish the family trip before check-in';
  return ''
 }
 function tick(a,dt,frozen){
  location=locate(a.pos);
  const q=location,pass=passes.get(a.id),block=stopReason(a);
  const active=q&&pass?.index===q.i;
  if(!q||agent!==a.id||block||!active){
   scan=0;if(pass)pass.clear=false
  }
  agent=a.id;
  if(q){
   if(q.v>20&&(!active||!pass.clear||block)&&abs(q.u)<47){
    a.pos.set(q.f.x,0,q.f.z-q.f.s*15);a.travel=0;a.avatar?.g.position.copy(a.pos);
    if(block)toast(block);
    location=locate(a.pos)
   }else if(active&&!block&&abs(q.u)<2.31&&q.v>15&&q.v<21&&!pass.clear){
    if(!frozen)scan+=dt;
    if(scan>=1){pass.clear=true;toast('Security cleared · Continue straight to Gate '+(pass.type?'A2':'A1'))}
   }else if(!active||!pass?.clear)scan=0;
   if(active&&q.v<12){pass.clear=false;scan=0}
   if(abs(q.u)<52)boardInfo(q.f,a.worldT)
  }
  for(const f of fields){
   const allowed=!!(active&&q.f===f&&!block&&pass.clear);
   const gap=f.open=lerp(f.open||0,allowed?1:0,1-Math.exp(-dt*10));
   f.barrier.h=allowed&&gap>.83?-1:14;
   f.signal.emissive.setHex(allowed?0x2ae3a1:block?0xff331b:0xff9a15);
   f.gate.children.forEach((o,i)=>o.position.x=(i<2?-1:1)*(.96+gap*2.09))
  }
  const near=q&&abs(q.u)<60&&q.v> -15?q.i:-1;
  crowd(near,a.worldT);apronTraffic(a)
 }
 function prompt(a){
  if(!location)return null;
  const {f,u,v,i}=location,pass=passes.get(a.id);
  if(a.car||v< -8||abs(u)>46)return {label:f.name+' · Walk inside for departures'};
  const blocked=stopReason(a);
  if(blocked)return {label:blocked};
  if(pass?.index!==i)return {label:'P · Check in / Buy private jet',open:true};
  if(!pass.clear&&scan>0)return {label:'Screening   '+Math.floor(scan*100)+'%'};
  if(!pass.clear)return {label:'↑  Security · Walk through centre lane   /   P · Ticket',open:true};
  if(v<29)return {label:'↑   Gate '+(pass.type?'A2':'A1')+' · Continue to the windows'};
  return {label:'P · Board '+fleet[pass.type].name,open:true}
 }
 function menu(a,p,{action,el,buy,close,money}){
  const q=locate(a.pos);
  if(!q||a.car||abs(q.u)>46||q.v< -8)return false;
  const {i,v}=q,pass=passes.get(a.id);
  const blocked=stopReason(a);
  el('div',q.f.name+'    →    '+fields[1-i].name);
  if(blocked){el('p',blocked);return true}
  function reserve(type){
   passes.set(a.id,{type,index:i,clear:false});scan=0;close();
   toast('Checked in · Walk through security in the centre lane')
  }
  if(pass?.index===i&&pass.clear&&v>=29){
   const spec=fleet[pass.type],fare=pass.type||p.airReturn===q.f.code?0:spec.price;
   el('section','Gate '+(pass.type?'A2':'A1')+'   /   '+spec.name);
   el('p',pass.type?'Private departure · Your aircraft is ready.':fare?'The price includes your return flight.':'Return ticket · No charge.');
   const board=()=>{
    if(!pass.type)p.airReturn=fare?fields[1-i].code:null;
    close();start(a,i,pass.type)
   };
   if(fare)buy('Board flight',fare,board);else action('Board flight',board);
   return true
  }
  if(v>20){el('p','Continue to the boarding gate by the windows.');return true}
  if(pass?.index===i){
   el('p','Checked in · '+fleet[pass.type].name+' · Walk through the centre security lane.');
   action('Cancel reservation',()=>{passes.delete(a.id);return 'Reservation cancelled · No charge'})
  }
  const fare=p.airReturn===q.f.code?0:fleet[0].price;
  action('Check in · '+(fare?money(fare)+' round trip':'Return ticket included'),()=>{
   if(p.cash+p.bank<fare)return 'Insufficient funds for a ticket';
   reserve(0)
  });
  el('section','Private jet sales');
  el('p','Owned jets fly on demand at both airports. No ticket charge.');
  for(const [k,description] of [[1,'7 seats · Midnight blue'],[2,'12 seats · Burgundy']]){
   const spec=fleet[k],owned=p.owned.includes(spec.key);
   el('div',description);
   if(owned)action('Check in · '+spec.name+' · Owned',()=>reserve(k));
   else buy('Buy '+spec.name,spec.price,()=>{if(!p.owned.includes(spec.key))p.owned.push(spec.key)})
  }
  return true
 }
 function setup(){
  if(overlay)return;
  const css=document.createElement('style');
  css.textContent=`body.airborne #roam,body.airborne #toast{display:none!important}
  #airHUD{position:fixed;z-index:180;inset:0;pointer-events:auto;font:600 13px system-ui;color:#fff}
  #airHUD[hidden]{display:none}#airHUD section{position:absolute;left:3%;top:5%;padding:13px 19px;background:#081823dc;border-top:2px solid #e5b55b;min-width:min(260px,65vw);border-radius:3px}
  #airHUD strong{display:block;font-size:clamp(17px,2.1vw,29px);letter-spacing:.06em;margin:3px 0}
  #airHUD small{color:#ffda89;letter-spacing:.13em}#airHUD output{font:600 12px monospace}
  #airHUD nav{position:absolute;right:3%;bottom:6%;display:flex;gap:10px}
  #airHUD button{border:1px solid #e3ecfa73;border-radius:7px;padding:11px 15px;font:600 13px system-ui;background:#071826db;color:white;touch-action:manipulation}
  #airHUD button:last-child{background:#f3ca80;color:#1d2530}
  #airHUD i{display:block;height:2px;margin:10px 0 0;background:#64cbd4}`;
  overlay=document.createElement('div');overlay.id='airHUD';
  overlay.innerHTML='<section><small></small><strong></strong><output></output><i></i></section><nav><button>Camera · C</button><button>Skip to landing</button></nav>';
  document.body.append(css,overlay);
  overlay.querySelector('button').onclick=()=>key('KeyC');
  overlay.querySelector('button:last-child').onclick=()=>key('Enter')
 }
 function start(a,from,type){
  setup();overlay.hidden=false;
  overlay.querySelector('small').textContent=fleet[type].code+'   /   '+fields[from].name+' → '+fields[1-from].name;
  document.body.classList.add('airborne');releaseLook();resetKeys();a.city.business.save();
  a.flight={from,type,t:0,view:0,near:C.near};passes.delete(a.id);a.avatar.g.visible=false;
  a.city.navigate(a,null);a.tour=null;crowd(-1,0);
  traveller=fields[from].parked[type];
  $('g').style.filter=''
 }
 function key(code){
  const fl=roam?.flight;
  if(!fl)return;
  if(code==='KeyC')fl.view=(fl.view+1)%3;
  if(code==='Enter'||code==='Escape'||code==='Space')fl.t=fl.t<85?85:arrival
 }
 function reset(a){
  for(const f of fields){f.open=0;f.barrier.h=14}
  if(a.flight){
   const f=fields[a.flight.from];
   const [u,v,h]=[[-20,84,-P/2],[32,79,P-.19],[75,83,P+.23]][a.flight.type];
   park(traveller,f,u,v,h);traveller.gear.visible=true;traveller.gear.scale.y=1;traveller.gear.position.y=0;
   C.near=a.flight.near;C.updateProjectionMatrix();
   a.flight=null;overlay.hidden=true;document.body.classList.remove('airborne');
   a.avatar.g.visible=true;resetKeys();C.up.set(0,1,0)
  }
  passes.clear();scan=0;location=null;crowd(-1,0)
 }
 function frame(a,dt){
  const fl=a.flight,t=fl.t=min(arrival,fl.t+1.75*dt);
  a.worldT+=dt;a.time+=dt;
  const f=fields[1-fl.from];
  if(t>=arrival){
   reset(a);a.pos.copy(coord(f,0,0,-3));a.avatar.g.position.copy(a.pos).y=.049;
   a.heading=f.s>0?0:P;a.footView=null;a.orbit=a.lookPitch=a.travel=a.sideSpeed=a.y=a.vy=0;
   a.stun=a.drone=a.ult=a.freeze=a.speed=0;a.action=null;a.evade=null;
   toast('Arrived · '+f.name+'   /   R to recall your vehicles');a.navTime=-1;return
  }
  const o=traveller,flight=animate(o,fl.from,t),{h,p}=flight;
  a.pos.copy(p);a.heading=h;
  // Update scenery streaming around the actual plane, independently of
  // ground collisions, driver controls and police vehicle simulation.
  village.tick(a);cull(p);apronTraffic(a,true);visible(o,true);
  sunlight.position.copy(p).addScaledVector(SD,226);sunlight.position.y+=64;sunlight.target.position.copy(p);
  const A=new V(sin(h),0,cos(h)),B=new V(cos(h),0,-sin(h));
  const view=fl.view,size=o.size;
  if(view===2){
   o.g.updateMatrixWorld(true);
   C.position.copy(o.g.localToWorld(new V(2.18,4.72,8.46)));
   C.lookAt(o.g.localToWorld(new V(9.6,3.83,-3.44)))
  }else{
   // Favour the city skyline during the outward climb.
   const angle=view===1?.16:(.96+.39*sin(t*.107))*(1-2*smooth((t-58)/13));
   const distance=(view===1?54:48+6*cos(t*.109))*size;
   C.position.copy(p).addScaledVector(A,-distance*cos(angle)).addScaledVector(B,distance*sin(angle));
   const terminalLift=(1-smooth(t/4))*max(0,18-size*10);
   C.position.y+=size*(view===1?13:11+6*sin(t*.136))+smooth(p.y/138)*8+terminalLift;
   C.lookAt(p.clone().addScaledVector(A,view===1?13:2).add(new V(0,3.1*size,0)))
  }
  const haze=skyDome.material.uniforms?.haze?.value;
  if(haze)scene.fog.color.copy(haze);
  C.near=view===2?.11:1.12;
  C.fov=view===2?77:51;C.updateProjectionMatrix();skyDome.position.copy(C.position);woods();
  overlay.querySelector('strong').textContent=phase(t);
  overlay.querySelector('output').textContent=Math.round(flight.speed*3.6)+' km/h   ·   '+Math.round(p.y)+' m   ·   '+['Cinema','Chase','Wing'][view];
  overlay.querySelector('i').style.width=(t/arrival*100)+'%';
  overlay.querySelector('button:last-child').textContent=t<85?'Skip to landing':'Arrive now';
  R.render(scene,C)
 }
 function map(c,u,v,scale){
  for(const f of fields){
   const rect=(x,d,w,h,col)=>{
    c.fillStyle=col;c.fillRect(u({x:f.x+x*f.s})-w*scale/2,v({z:f.z-d*f.s})-h*scale/2,w*scale,h*scale)
   };
   rect(0,15,174,93,'#304b54');rect(0,20,94,40,'#486978');
   rect(0,20,5,40,'#bbd6de');rect(0,38,15,5,'#ffc86e');
   rect(0,223,1600,45,'#27343c');rect(0,223,1580,1.6,'#dae8e9')
  }
 }
 return {fields,locate,tick,menu,prompt,key,frame,reset,map,track,phase}
}
