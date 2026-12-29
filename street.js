// Port Azure shares the garage's geometry, paint and equipment. Near vehicles
// borrow the original meshes. Distant ones weld those same surfaces on a grid.
function createGarageFleet(scene){
 const G=THREE,V=G.Vector3,library=new Map(),queue=[],slots=[],farMat=new G.MeshStandardMaterial({vertexColors:true,side:G.DoubleSide,metalness:.33,roughness:.43});
 function copy(i){
  const car=all[i],m=car.m,spokes=[];let driver;
  function clone(src){
   if(src===m.originalCrew?.g||src===m.crewMark||src===car.mount||src===m.glow||src.isSkinnedMesh)return;
   if(src!==m.g&&src!==m.head&&src!==m.driver&&!src.visible)return;
   const obj=src.isMesh?new G.Mesh(src.geometry,src.material):new G.Group();
   if(src.isMesh){obj.receiveShadow=true;obj.castShadow=ultra&&src.castShadow}
   if(src!==m.g){
    obj.position.copy(src.position);obj.quaternion.copy(src.quaternion);obj.scale.copy(src.scale)
   }
   if(m.wh.some(w=>w.sp===src)){obj.rotation.x=0;spokes.push(obj)}
   if(m.wh.some(w=>w.pv===src))obj.rotation.y=0;
   if(src===m.driver)driver=obj;
   for(const child of src.children){const o=clone(child);if(o)obj.add(o)}
   return obj
  }
  const g=clone(m.g),shadow=m.contact.clone();shadow.position.set(0,.056,0);shadow.rotation.set(0,0,0);g.add(shadow);
  g.name=car.d.n;g.userData.garageIndex=i;
  return {g,spokes,driver,shadow,source:m,coupe:m.coupe}
 }
 function simplify(i,park){
  const temp=copy(i),pos=[],col=[],idx=[],pt=new V();
  temp.driver.visible=!park;temp.shadow.visible=false;temp.g.updateMatrixWorld(true);
  const detail=all[i].d.type==='bike'?16:10;
  temp.g.traverseVisible(o=>{
   if(!o.isMesh||!o.material.color||o.material.alphaTest>.1)return;
   const colour=o.material.color.clone();
   if(o.material.transparent)colour.setRGB(.025,.063,.096);
   if(o.material.emissive)colour.add(o.material.emissive);
   const geo=o.geometry,attr=geo.attributes.position,lookup=new Map(),map=[];
   for(let j=0;j<attr.count;j++){
    pt.fromBufferAttribute(attr,j).applyMatrix4(o.matrixWorld);
    const key=Math.round(pt.x*detail)*65536+Math.round(pt.y*detail)*256+Math.round(pt.z*detail);
    let id=lookup.get(key);
    if(id===undefined){
     id=pos.length/3;lookup.set(key,id);pos.push(pt.x,pt.y,pt.z);col.push(colour.r,colour.g,colour.b)
    }
    map.push(id)
   }
   const index=geo.index?.array;
   for(let j=0;j<(index?.length||map.length);j+=3){
    const a=map[index?index[j]:j],b=map[index?index[j+1]:j+1],c=map[index?index[j+2]:j+2];
    if(a!==b&&b!==c&&c!==a)idx.push(a,b,c)
   }
  });
  const geo=new G.BufferGeometry();geo.setIndex(idx);
  geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));geo.setAttribute('color',new G.Float32BufferAttribute(col,3));geo.computeVertexNormals();
  const batch=new G.InstancedMesh(geo,farMat,48);batch.name=temp.g.name+' • distance';batch.frustumCulled=false;batch.receiveShadow=true;batch.count=0;scene.add(batch);
  return {batch,source:temp.source,coupe:temp.coupe}
 }
 const dummy=new G.Object3D(),plane=new G.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const shadows=new G.InstancedMesh(plane,shadeMat,180);shadows.frustumCulled=false;scene.add(shadows);
 function begin(){
  queue.length=0;shadows.count=0;for(const q of library.values())q.batch.count=0;
  for(const slot of slots)slot.g.visible=false
 }
 function vehicle(v,d2){
  if(d2<(low?114:mobileMode?166:242)**2){v.d2=d2;queue.push(v)}
 }
 const stale=(s,i)=>s.source!==all[i].m||s.coupe!==all[i].m.coupe;
 // Camera placement follows the player update, so delay batching until
 // the view is final. Cull individual vehicles before drawing an instance set.
 const frustum=new G.Frustum(),matrix=new G.Matrix4(),sphere=new G.Sphere(new V(),3.1);
 function finish(){
  C.updateMatrixWorld(true);
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse));
  let detailed=0;
  queue.sort((u,v)=>u.d2-v.d2);
  for(const v of queue){
   sphere.center.copy(v.pos);
   if(!frustum.intersectsSphere(sphere))continue;
   const i=v.model,m=all[i].d;
   if(v.d2<(mobileMode?18:32)**2&&detailed<(mobileMode?2:4)){
    let slot=slots.find(q=>!q.g.visible&&q.g.userData.garageIndex===i&&!stale(q,i));
    if(!slot){
     slot=copy(i);slots.push(slot);scene.add(slot.g);
     if(slots.length>11){const k=slots.findIndex(q=>!q.g.visible);if(k>=0)scene.remove(slots.splice(k,1)[0].g)}
    }
    detailed++;slot.g.visible=true;slot.g.position.copy(v.pos);slot.g.rotation.set(0,v.h,v.lean,'YXZ');
    slot.driver.visible=!v.park;
    for(const w of slot.spokes)w.rotation.x=v.spin||0;
    continue
   }
   const key=i+(v.park?100:0);let proto=library.get(key);
   if(!proto||stale(proto,i)){
    if(proto){scene.remove(proto.batch);proto.batch.geometry.dispose()}
    proto=simplify(i,v.park);library.set(key,proto)
   }
   const batch=proto.batch;
   dummy.position.copy(v.pos);dummy.rotation.set(0,v.h,v.lean,'YXZ');dummy.scale.setScalar(1);dummy.updateMatrix();
   batch.setMatrixAt(batch.count++,dummy.matrix);
   dummy.position.y=.062;dummy.rotation.z=0;dummy.scale.set(m.w*1.55,1,m.L*1.37);dummy.updateMatrix();
   shadows.setMatrixAt(shadows.count++,dummy.matrix)
  }
  shadows.instanceMatrix.needsUpdate=true;
  for(const q of library.values())if(q.batch.count)q.batch.instanceMatrix.needsUpdate=true
 }
 return {copy,begin,vehicle,finish}
}

// Two original in-game props. Both use +Z for the sight line and share
// a grip pivot. The upper assembly, magazine and flash move independently.
function makeStreetWeapon(long){
 const G=THREE,pi=Math.PI;
 const g=new G.Group(),upper=new G.Group(),mag=new G.Group();
 g.add(upper,mag);
 const finish=(hex,r,m)=>new G.MeshStandardMaterial({color:linearColor(hex),metalness:m,roughness:r,envMapIntensity:1.6});
 const gunmetal=finish(0x47515c,.29,.84),matte=finish(0x202329,.46,.36),rubber=finish(0x111417,.68,.14),edge=finish(0x939ca2,.24,.89),brass=finish(0xbf8952,.31,.68);
 const lume=new G.MeshBasicMaterial({color:0x6cf9e2});
 function add(group,geo,m,x,y,z){const o=new G.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o}
 const box=(group,m,x,y,z,w,h,d)=>add(group,new G.BoxGeometry(w,h,d),m,x,y,z);
 const tube=(group,m,x,y,z,r,d)=>add(group,new G.CylinderGeometry(r,r,d,14).rotateX(pi/2),m,x,y,z);
 function cut(group,m,pts,w){
  const form=new G.Shape(pts.map(([z,y])=>new G.Vector2(-z,y)));
  const geo=new G.ExtrudeGeometry(form,{depth:w,bevelSize:.0023,bevelThickness:.0023,bevelSegments:2});
  return add(group,geo.translate(0,0,-w*.5).rotateY(pi/2),m,0,0,0)
 }
 cut(g,rubber,[[-.036,-.088],[.011,-.088],[.034,.033],[.023,.064],[-.023,.059],[-.018,.018]],.035);
 cut(g,matte,[[-.027,.03],[.099,.026],[.105,.057],[-.033,.057]],.041);
 box(g,matte,0,-.002,.052,.018,.007,.061);
 box(g,gunmetal,0,.012,.077,.017,.031,.007).rotation.x=.14;
 box(g,edge,0,.016,.048,.01,.019,.006).rotation.x=.4;
 for(const s of [-1,1]){
  for(let j=0;j<8;j++)box(g,matte,s*.019,-.07+j*.01,-.012+j*.002,.002,.004,.035).rotation.x=.16;
  for(const z of [.008,.068])add(g,new G.CylinderGeometry(.004,.004,.048,8).rotateZ(pi/2),edge,0,.044,z)
 }
 if(long){
  cut(upper,gunmetal,[[-.127,.042],[-.097,.018],[.132,.018],[.193,.052],[.267,.057],[.267,.102],[-.104,.102]],.054);
  cut(g,matte,[[-.314,-.006],[-.273,-.004],[-.225,.044],[-.103,.056],[-.102,.09],[-.31,.089]],.044);
  box(g,rubber,0,.038,-.316,.045,.104,.018);
  cut(mag,matte,[[.085,.038],[.137,.031],[.147,-.063],[.171,-.142],[.123,-.154],[.099,-.078]],.036);
  box(upper,matte,0,.067,.224,.071,.067,.191);
  box(upper,gunmetal,0,.11,.081,.043,.01,.435);
  for(let j=0;j<26;j++)box(upper,matte,0,.119,-.122+j*.017,.048,.009,.009);
  tube(upper,gunmetal,0,.066,.354,.015,.121);
  tube(upper,matte,0,.066,.412,.023,.063);
  tube(upper,rubber,0,.066,.445,.013,.003);
  box(upper,matte,0,.131,-.044,.057,.028,.084);
  tube(upper,matte,0,.169,-.05,.038,.084);tube(upper,edge,0,.169,-.095,.033,.007);
  tube(upper,finish(0x0c363c,.09,.53),0,.169,-.1,.03,.004);
  tube(upper,lume,0,.169,-.103,.002,.002);
  for(const s of [-1,1]){
   for(let i=0;i<8;i++)box(upper,rubber,.036*s,.08,.151+i*.021,.003,.014,.013);
   for(let i=0;i<3;i++)box(mag,gunmetal,.019*s,-.056,.113+i*.011,.003,.113,.003).rotation.x=-.19;
   box(upper,rubber,s*.028,.067,.003,.006,.029,.112);
   box(upper,brass,s*.031,.061,-.016,.005,.013,.036)
  }
 }else{
  cut(upper,gunmetal,[[-.044,.052],[.191,.052],[.191,.088],[.163,.094],[-.04,.094]],.042);
  box(g,matte,0,.044,.133,.037,.025,.096);
  tube(upper,edge,0,.073,.19,.012,.012);tube(upper,rubber,0,.073,.197,.009,.003);
  box(upper,matte,0,.098,.168,.009,.01,.018);
  tube(upper,lume,0,.099,.157,.003,.003);
  box(mag,matte,0,-.09,-.011,.042,.014,.057);
  for(const s of [-1,1]){
   for(let j=0;j<7;j++)box(upper,rubber,s*.023,.073,-.03+j*.007,.003,.033,.003).rotation.x=.19;
   box(upper,matte,s*.014,.099,-.028,.012,.013,.021);
   tube(upper,lume,s*.015,.099,-.04,.0024,.003);
   box(upper,edge,s*.022,.068,.064,.002,.008,.042)
  }
 }
 // Closed hands follow the grip pivots. The wrist joints in the walk rig
 // land inside the cuffs, including during the moving magazine animation.
 const support=new G.Group();g.add(support);
 const textile=finish(0x292d34,.78,.07),pads=finish(0x14171b,.57,.25),seam=finish(0x686860,.61,.14);
 function oval(parent,mat,x,y,z,w,h,d,tilt=0,turn=0){
  const q=add(parent,new G.SphereGeometry(1,10,7).scale(w,h,d),mat,x,y,z);
  q.rotation.set(tilt,turn,0);return q
 }
 function finger(parent,mat,a,b,r){
  const p=new G.Vector3(...a),v=new G.Vector3(...b).sub(p),l=v.length();
  p.addScaledVector(v,.5);
  const o=oval(parent,mat,p.x,p.y,p.z,r,.5*l+r*.62,r);
  o.quaternion.setFromUnitVectors(new G.Vector3(0,1,0),v.normalize())
 }
 oval(g,textile,-.026,-.007,-.02,.031,.052,.047,.21);
 oval(g,pads,-.05,-.009,-.018,.014,.041,.043,.18);
 oval(g,textile,-.022,.002,-.056,.045,.042,.034,.3);
 for(let i=0;i<4;i++){
  const y=.024-.021*i,z=.025-.004*i;
  oval(g,pads,-.047,y,.01,.016,.011,.015);
  finger(g,textile,[-.044,y,.009],[-.019,y,z+.014],.011);
  finger(g,pads,[-.019,y,z+.014],[.017,y,z+.009],.0105);
  finger(g,textile,[.017,y,z+.009],[.021,y,z-.008],.01)
 }
 finger(g,textile,[.002,.016,-.047],[.029,.017,.012],.015);
 finger(g,seam,[-.059,-.034,-.045],[-.055,.022,-.038],.0022);
 if(long){
  oval(support,textile,.023,-.024,.199,.041,.035,.058,.24);
  oval(support,pads,.042,-.039,.179,.04,.033,.049);
  finger(support,textile,[.044,.004,.173],[.042,.04,.235],.016);
  for(let j=0;j<4;j++){
   const z=.17+j*.021;
   finger(support,textile,[.031,-.026,z],[-.026,-.005,z],.011);
   finger(support,pads,[-.026,-.005,z],[-.038,.027,z+.004],.011);
   finger(support,textile,[-.038,.027,z+.004],[-.033,.044,z+.005],.01)
  }
  for(let j=0;j<4;j++)tube(upper,gunmetal,0,.169,-.094+j*.006,.039,.002);
  for(let j=0;j<3;j++)tube(upper,gunmetal,0,.068,.395+j*.014,.024,.005)
 }else{
  oval(support,textile,.04,-.014,.013,.032,.049,.05);
  oval(support,pads,.052,-.009,-.004,.038,.043,.041);
  for(let i=0;i<4;i++){
   const y=.016-i*.019;
   finger(support,textile,[.037,y,.032],[-.02,y,.054-.003*i],.0105);
   finger(support,pads,[-.02,y,.054-.003*i],[-.044,y,.022],.0105)
  }
  finger(support,textile,[.044,.019,-.015],[.03,.034,.055],.013)
 }
 const lettering=new G.MeshBasicMaterial({transparent:true,depthWrite:false,map:cv(256,48,(x,w,h)=>{
  x.fillStyle='#acb6ba';x.font='bold 32px Arial';x.fillText(long?'XION   /   VC':'KESTREL   9',7,35)
 })});
 for(const s of [-1,1]){
  const mark=add(upper,new G.PlaneGeometry(long?.09:.076,long?.017:.014),lettering,s*(long?.031:.0235),long?.086:.074,long?.056:.097);
  mark.rotation.y=s*pi*.5
 }
 for(const q of [upper,mag,g,support])batchRigid(q,2);
 const muzzle=new G.Group();muzzle.position.set(0,long?.066:.073,long?.448:.201);upper.add(muzzle);
 const flash=new G.Sprite(new G.SpriteMaterial({map:dot,color:0xffb345,blending:G.AdditiveBlending,depthWrite:false,toneMapped:false}));
 flash.scale.set(.39,.39,1);muzzle.add(flash);flash.visible=false;
 return {g,upper,mag,muzzle,flash,support}
}

// This simulation belongs to a Port Azure session. The geometry and rig
// pools are reused across visits, while all incident state is reset.
function createStreetPlay(city){
 const {scene,roads,traffic,solids,cell,resolve,route,project,fleet}=city;
 const G=THREE,V=G.Vector3,{abs,sin,cos,atan2,hypot,min,max,PI}=Math;
 let a,stars,seen,nextLoss,grip,arrest,siren,selected,zoom,pitch,kick,delay,reload,pressed,hit,lastShot,rounds;
 const incident=new V(),people=[],units=[],pool=[],nearby=[],probe=new V(),aim=new V(),point=new V(),rotation=new G.Quaternion();
 const guns=[null,{...makeStreetWeapon(false),name:'Kestrel 9',size:12,interval:.23,time:1.26,power:55},
  {...makeStreetWeapon(true),name:'Vela C',size:30,interval:.106,time:1.75,power:38}];
 for(const g of guns.slice(1)){scene.add(g.g);g.g.visible=false}
 const trace=new G.Line(new G.BufferGeometry().setFromPoints([new V(),new V()]),new G.LineBasicMaterial({
  color:0xffd695,transparent:true,opacity:.66,depthWrite:false,blending:G.AdditiveBlending,toneMapped:false}));
 trace.visible=false;trace.frustumCulled=false;scene.add(trace);
 const outfits=[[0x456257,0xcdb07a,0x252c33],[0xac634d,0xffc391,0x283944],[0xd3cdb9,0x142b38,0x6b5848],
  [0x394557,0x78babe,0x222634],[0x986388,0xebd3b1,0x322a36],[0x806344,0xf6ba60,0x282c32]];
 for(let i=0;i<(low?5:mobileMode?7:12);i++){
  const rig=XionCrew.create(i%4,false,false,outfits[i%outfits.length]);
  rig.g.visible=false;pool.push(rig);scene.add(rig.g)
 }
 // Both sight and shots use the same solid footprints as player movement.
 // Only visit each overlapping grid cell once. Intersect finite segments.
 function clearFraction(p,q){
  const dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y,n=Math.ceil(hypot(dx,dz)/4);
  let prev=null,end=1;
  for(let i=0;i<=n;i++){
   const t=n?i/n:0,id=cell(p.x+dx*t,p.z+dz*t);
   if(prev===id)continue;
   prev=id;
   for(const b of solids.get(id)||[]){
    const x=b.x-p.x,z=b.z-p.z;
    if((!dx&&abs(x)>b.w)||(!dz&&abs(z)>b.d))continue;
    const left=dx?(x-b.w)/dx:0,right=dx?(x+b.w)/dx:1;
    const front=dz?(z-b.d)/dz:0,back=dz?(z+b.d)/dz:1;
    const enter=max(0,min(left,right),min(front,back)),leave=min(end,max(left,right),max(front,back));
    if(enter<=leave&&p.y+dy*(dy<0?leave:enter)<b.h)end=enter
   }
  }
  return end
 }
 const eye=new V(),subject=new V();
 function canSee(p,q){return clearFraction(eye.copy(p).setY(1.48),subject.copy(q).setY(1.24+a.y))===1}
 function sidewalk(p){
  const e=p.e;
  p.pos.set(e.a.x+e.dx*p.t-e.dz*(p.side*12.42+p.lane),0,e.a.z+e.dz*p.t+e.dx*(p.side*12.42+p.lane));
  p.h=atan2(e.dx*p.dir,e.dz*p.dir)
 }
 for(const e of roads)for(const side of [-1,1])for(let j=0;j<3;j++){
  const id=people.length,spawn=e.a.x===0&&e.a.z===0&&e.dz===1;
  const t0=spawn?[31,64,89][j]:18+(e.len-36)*(j+.21+(id%9)*.066)/3;
  people.push({e,side,id,t0,pos:new V(),dir0:spawn&&j===2?1:id%3?1:-1,walk:1.12+.098*(id%6)})
 }
 function resetPerson(p){
  Object.assign(p,{t:p.t0,dir:p.dir0,hp:100,pace:p.id,speed:0,panic:0,dead:0,pause:0,lane:0,watch:0,call:false,pose:'',stagger:0});
  sidewalk(p)
 }
 function animate(p,dt){
  const r=p.rig;r.g.visible=true;r.g.position.copy(p.officer?p.foot:p.pos).setY(.057);r.g.rotation.y=p.h;
  p.pace+=p.speed*dt*2*PI/(p.speed>2?2.88:1.52);
  r.pose(p.pace,p.speed,0,false,false,false,{time:a.worldT+p.id*.71,action:p.stagger>0?{kind:'hit',p:1-p.stagger/.32}:null});
  if(p.hp<=0)r.react('down',p.dead);else if(p.pose)r.react(p.pose,a.worldT)
 }
 function alarm(){
  for(const p of nearby){
   if(p.hp<=0||p.pos.distanceToSquared(a.pos)>52**2)continue;
   if(p.panic<=0){
    const away=(p.pos.x-a.pos.x)*p.e.dx+(p.pos.z-a.pos.z)*p.e.dz;
    p.dir=away>=0?1:-1;
    p.call=p.id%4===1&&p.d2>100&&canSee(p.pos,a.pos);
    p.pause=p.call?.92:p.id%4===2?.35:0
   }
   p.panic=6+(p.id%4)
  }
  for(const v of traffic)if(v.pos.distanceToSquared(a.pos)<44**2)v.alarm=a.worldT+5
 }
 function report(level){
  if(arrest)return;
  stars=min(5,stars+level);incident.copy(a.pos);seen=a.worldT;nextLoss=seen+12
 }
 function injure(p,power){
  if(p.hp<=0)return;
  p.hp=max(0,p.hp-power);p.stagger=.32;
  if(p.officer||!p.hp)report(p.officer&&!p.hp?2:1);
  if(!p.hp){p.speed=0;p.dead=0;p.pose=''}
 }
 function crowd(dt){
  nearby.length=0;
  for(const p of people){
   if(!p.hp){
    p.dead+=dt;
    if(p.dead>55&&p.pos.distanceToSquared(a.pos)>70**2)resetPerson(p)
   }
   p.d2=p.pos.distanceToSquared(a.pos);
   if(p.d2<(mobileMode?80:108)**2&&p.dead<12)nearby.push(p);
   else if(p.rig){p.rig.g.visible=false;p.rig=null}
  }
  nearby.sort((u,v)=>u.d2-v.d2);
  for(const p of nearby.slice(pool.length)){if(p.rig){p.rig.g.visible=false;p.rig=null}}
  nearby.length=min(nearby.length,pool.length);
  for(const p of nearby){
   if(!p.rig){p.rig=pool.find(r=>!r.g.visible);p.rig.g.visible=true}
   if(p.hp>0){
    if(a.car&&abs(a.car.v)>4&&p.d2<3.7&&dt){
     report(1);injure(p,105);alarm();a.car.v*=.83
    }else{
     p.stagger=max(0,p.stagger-dt);p.panic=max(0,p.panic-dt);p.pause=max(0,p.pause-dt);
     // A witness can provide a single update while the player is in sight.
     if(p.call&&!p.pause){
      if(stars&&p.d2<2500&&canSee(p.pos,a.pos))report(0);
      p.call=false
     }
     if(p.watch>0&&!p.panic){
      p.watch=max(0,p.watch-dt);
      if(p.watch>.64){
       p.panic=4;p.pause=.67;p.call=false;
       p.dir=(p.pos.x-a.pos.x)*p.e.dx+(p.pos.z-a.pos.z)*p.e.dz>=0?1:-1
      }
     }
     if(p.d2<49&&a.car&&abs(a.car.v)>3&&!p.panic){
      p.panic=3;p.dir=(p.pos.x-a.pos.x)*p.e.dx+(p.pos.z-a.pos.z)*p.e.dz>0?1:-1
     }
     const waiting=p.pause>0||(!p.panic&&p.d2<2.25);
     p.speed=waiting?0:p.panic?4.35+(p.id%3)*.27:p.walk;
     p.pose=waiting&&p.panic?(p.call?'report':'cover'):'';
     // Step around oncoming walkers, slow behind a crowd, and leave room
     // for the player to pass on a narrow pavement.
     let lane=0;
     for(const other of nearby){
      if(other===p||other.e!==p.e||other.side!==p.side)continue;
      const gap=(other.t-p.t)*p.dir;
      if(gap<-.7||gap>3.6)continue;
      if(other.dir!==p.dir||!other.hp)lane=p.dir*.52;
      else if(gap>0&&!p.panic)p.speed=min(p.speed,max(0,gap-.71)*1.65)
     }
     if(p.d2<5&&!p.panic)lane=p.side*.78;
     p.lane+=clamp(lane-p.lane,-dt*1.8,dt*1.8);
     if(waiting&&p.d2<2.25&&!p.panic){sidewalk(p);resolve(p.pos,.29);p.h=atan2(a.pos.x-p.pos.x,a.pos.z-p.pos.z)}
     else{
      p.t+=p.dir*p.speed*dt;
      if(p.t<15||p.t>p.e.len-15){
       p.dir*=-1;p.t=clamp(p.t,15,p.e.len-15);
       p.pause=p.panic?.3:1.2+(p.id%4)*.56
      }
      sidewalk(p);resolve(p.pos,.29)
     }
    }
   }
   animate(p,dt)
  }
 }
 const livery=new G.MeshBasicMaterial({map:cv(512,128,(x,w,h)=>{
  x.fillStyle='#101e36';x.fillRect(0,0,w,h);
  x.fillStyle='#5598f8';x.fillRect(0,h-10,w,10);
  x.fillStyle='#f9fdff';x.textAlign='center';x.font='italic 900 90px Arial';x.fillText('POLICE',w*.5,93)
 })});
 const navy=new G.MeshStandardMaterial({color:linearColor(0x12213a),roughness:.56});
 function part(parent,geo,mat,x,y,z,angle=0){
  const o=new G.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=angle;parent.add(o);return o
 }
 function newPatrol(id){
  const car=fleet.copy(2),g=car.g,lamps=[];
  const rig=XionCrew.create([0,3,2][id],false,false,[0x1c3252,0x86a2b7,0x14243c]);
  const {head,chest}=rig.mounts;
  part(head,new G.CylinderGeometry(.105,.126,.097,20),navy,0,.219,0);
  part(head,new G.CylinderGeometry(.099,.1,.014,18),navy,0,.18,.092).scale.x=.94;
  part(head,new G.PlaneGeometry(.042,.046),new G.MeshStandardMaterial({color:0xffc452}),0,.221,.121);
  part(chest,new G.BoxGeometry(.367,.347,.291),navy,0,.021,0);
  for(const side of [-1,1]){
   part(chest,new G.PlaneGeometry(.28,.07),livery,0,.09,side*.148,side<0?PI:0);
   part(g,new G.PlaneGeometry(1.57,.39),livery,side*1.016,.56,-.05,side*PI/2);
   const color=side<0?0xff172d:0x197aff;
   const panel=part(g,new G.BoxGeometry(.43,.102,.19),new G.MeshBasicMaterial({color,toneMapped:false}),side*.235,1.221,-.215);
   const halo=new G.Sprite(new G.SpriteMaterial({map:dot,color,transparent:true,depthWrite:false,blending:G.AdditiveBlending,toneMapped:false}));
   halo.scale.set(2.44,1.46,1);panel.add(halo);lamps.push({panel,halo,color})
  }
  part(g,new G.BoxGeometry(.96,.082,.212),navy,0,1.139,-.215);
  part(g,new G.PlaneGeometry(1.05,.26),livery,0,.625,-2.212,PI);
  g.visible=rig.g.visible=false;scene.add(g,rig.g);
  const u={id,officer:true,car,rig,lamps,pos:g.position,foot:new V(),active:false};
  units.push(u);return u
 }
 function retire(u){u.active=u.officerOn=u.car.g.visible=u.rig.g.visible=false}
 function dispatch(u){
  const r=project(incident),sign=(r.t<r.r.len*.5?1:-1)*(u.id===1?-1:1);
  let e=r.r,dir=sign,t=r.t+dir*(62+26*u.id);
  if(t<0||t>e.len){
   const n=dir>0?e.b:e.a,left=abs(t-(dir>0?e.len:0));
   const next=n.edges.filter(v=>v!==e);
   e=next[u.id%next.length];dir=e.a===n?1:-1;t=dir>0?left:e.len-left
  }
  Object.assign(u,{hp:135,hits:0,dead:0,active:true,officerOn:false,returning:false,speed:0,pace:0,pose:'',stagger:0,path:[],nav:0,drive:14});
  u.pos.set(e.a.x+e.dx*t,0,e.a.z+e.dz*t);
  u.car.g.rotation.set(0,atan2(-dir*e.dx,-dir*e.dz),0);u.car.g.visible=u.car.driver.visible=true;
  u.rig.g.visible=false
 }
 function pursue(u,dt){
  const g=u.car.g,p=u.officerOn?u.foot:u.pos,d=p.distanceTo(a.pos);
  const saw=u.hp>0&&d<88&&canSee(p,a.pos);
  if(saw){seen=a.worldT;nextLoss=seen+12;incident.copy(a.pos)}
  for(const [i,l] of u.lamps.entries()){
   const active=(Math.floor(a.worldT*7+u.id)%2)===i;
   l.panel.material.color.setHex(active?l.color:0x152840);l.halo.visible=active
  }
  if(!u.hp){
   u.dead+=dt;animate(u,dt);
   if(u.dead>6)retire(u);
   return false
  }
  if(!u.officerOn){
   u.nav-=dt;
   if(u.nav<=0){
    u.path=route(u.pos,incident).slice(1);u.nav=.52
   }
   while(u.path.length&&hypot(u.path[0].x-u.pos.x,u.path[0].z-u.pos.z)<.45)u.path.shift();
   const goal=u.path[0],gap=u.pos.distanceTo(incident);
   if((gap<15+u.id*4+(u.hits?4:0)||!goal)&&(!a.car||abs(a.car.v)<5||!saw)){
    u.officerOn=true;u.car.driver.visible=false;
    const side=(incident.x-u.pos.x)*cos(g.rotation.y)-(incident.z-u.pos.z)*sin(g.rotation.y)>0?1:-1;
    u.foot.copy(u.pos);u.foot.x+=side*1.55*cos(g.rotation.y);u.foot.z-=side*1.55*sin(g.rotation.y);
    resolve(u.foot,.35);u.h=g.rotation.y;u.rig.g.visible=true
   }else if(goal){
    const x=goal.x-u.pos.x,z=goal.z-u.pos.z,dist=hypot(x,z);
    g.rotation.y+=wrap(atan2(x,z)-g.rotation.y)*min(dt*10,1);
    const desired=min(18+3*stars,max(0,(gap-5)*1.8));
    u.drive+=clamp(desired-u.drive,-33*dt,9*dt);
    const step=min(dist,u.drive*dt,max(0,d-3.6));
    u.pos.x+=x*step/dist;u.pos.z+=z*step/dist;
    for(const w of u.car.spokes)w.rotation.x+=step/.34
   }
  }
  if(u.officerOn){
   const f=u.foot;
   if(f.distanceTo(u.pos)>28&&d>29)u.returning=true;
   if(d<18&&saw)u.returning=false;
   const target=u.returning?u.pos:incident;
   const angle=atan2(target.x-f.x,target.z-f.z);
   const stop=f.distanceTo(target)<(u.returning?1.85:a.car?2.65:1.43);
   if(stop&&u.returning){
    u.returning=u.officerOn=u.rig.g.visible=false;u.nav=0;
    u.car.driver.visible=true;u.drive=0;return false
   }
   u.h+=wrap(angle-u.h)*min(dt*12,1);
   u.speed=stop||u.stagger>0?0:4.6+stars*.55;u.stagger=max(0,u.stagger-dt);
   u.pose=stop?'stop':'';
   const move=u.speed*dt;
   if(move){
    probe.copy(f);f.x+=move*sin(angle);f.z+=move*cos(angle);
    if(resolve(f,.34)&&probe.distanceToSquared(f)<move*move*.15){
     f.x+=cos(angle)*move;f.z-=sin(angle)*move;resolve(f,.34)
    }
   }
   if(a.car&&abs(a.car.v)>5&&f.distanceTo(a.pos)<1.88&&dt){injure(u,140);a.car.v*=.77}
   animate(u,dt);
   return u.hp>0&&saw&&d<(a.car?3.1:2.12)&&abs(a.car?.v||0)<3
  }
  return false
 }
 function detain(){
  arrest=2.6;grip=0;equip(0);resetKeys();if(a.car)a.car.v=0;
  $('detained').classList.remove('hide')
 }
 function release(){
  if(a.car){a.car.m.originalCrew?.look(true,0);setDriver(a.car,false);resetDriver(a.car);a.car=null}
  a.held=a.action=null;a.flying=[];a.pov=false;
  a.travel=a.y=a.vy=a.stun=a.orbit=a.freeze=a.guard=a.speed=a.ult=a.drone=0;
  a.avatar.g.visible=true;a.pos.set(11.12,0,103);a.heading=PI;city.recall(a,true);
  start(a)
 }
 function police(dt,guard){
  let close=false,nearest=Infinity;
  const count=stars?1+Math.floor((stars-1)/2):0;
  for(let i=0;i<count;i++){
   const u=units[i]||newPatrol(i);
   if(!u.active||u.pos.distanceTo(incident)>335&&!u.officerOn&&u.pos.distanceTo(a.pos)>235)dispatch(u);
   if(pursue(u,dt))close=true;
   nearest=min(nearest,u.pos.distanceTo(a.pos))
  }
  for(const u of units)if(u.id>=count)retire(u);
  grip=clamp(grip+dt*(close&&!guard?1:-2.1),0,1.9);
  if(grip>=1.9){detain();return}
  if(stars&&a.worldT>nextLoss){
   stars--;nextLoss=a.worldT+4;
   if(!stars){for(const u of units)retire(u);toast('Pursuit ended')}
  }
  if(AC&&!muted&&nearest<82&&(siren-=dt)<=0){
   const amp=.067*(1-nearest/82);tone(695,.38,'sine',amp);tone(980,.38,'sine',amp,.34);siren=.73
  }
 }
 const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
 const hide=(id,value)=>$(id).classList.toggle('hide',!!value);
 function equip(n){
  if(selected)guns[selected].g.visible=false;
  selected=n;zoom=pressed=false;pitch=kick=delay=reload=hit=0;
  if(n)a.orbit=0;
  keys.KeyJ=0;trace.visible=false
 }
 function armed(){return !!(selected&&!a.car&&!a.held&&!a.drone&&!a.action&&!arrest)}
 function key(k){
  if(arrest){resetKeys();return true}
  if(k==='KeyH'&&stars){detain();return true}
  if(a.car||a.held||a.drone)return false;
  if(k==='KeyG'){equip((selected+1)%3);return true}
  if(!selected)return false;
  if(k==='KeyB')equip(0);
  else if(k==='KeyT'&&!reload&&rounds[selected]<guns[selected].size)reload=guns[selected].time;
  else if(k==='KeyZ')zoom=!zoom;
  else if(k==='KeyJ')pressed=true;
  else return false;
  return true
 }
 function aimDrag(dx,dy){
  const sensitivity=(zoom?.88:1.87)/innerHeight;
  a.heading-=dx*sensitivity;pitch=clamp(pitch-dy*sensitivity,-.53,.64);a.orbit=0
 }
 function start(player){
  a=player;stars=arrest=grip=seen=nextLoss=siren=0;lastShot=-100;
  rounds=guns.map(g=>g?.size||0);equip(0);
  for(const u of units)retire(u);
  for(const r of pool)r.g.visible=false;
  for(const p of people){p.rig=null;resetPerson(p)}
  for(const v of traffic)v.alarm=v.stopUntil=v.damage=0;
  crowd(0);hide('street',false);hide('detained',true);hud()
 }
 function exit(){
  equip(0);hide('street',true);$('roam').classList.remove('engaged');
  for(const u of units)retire(u);
  for(const r of pool)r.g.visible=false;
  a=null
 }
 function tick(dt,frozen,guard){
  if(arrest){if((arrest-=dt)<=0)release();return}
  if(a.car||a.held||a.drone){if(selected)equip(0)}
  if(gn&&!a.car){
   to(gn.gain,muted?0:(selected||stars?.53:0));
   for(const ch of [SF.eg,SF.wg,SF.bg,SF.tg,SF.rg,SF.cg])to(ch.gain,0)
  }
  crowd(frozen?0:dt);police(frozen?0:dt,guard)
 }
 function hud(){
  const weapon=guns[selected],active=armed(),search=a.worldT-seen>2;
  hide('wanted',!stars||arrest);hide('armRack',a.car||a.held||a.drone||arrest);
  hide('fireControls',!selected);hide('cross',!active);hide('giveUp',!stars||arrest);
  $('roam').classList.toggle('engaged',!!(selected||stars));
  if(stars){
   set('starCount','★'.repeat(stars)+'☆'.repeat(5-stars));
   set('patrolState',grip>0?'Arresting':search?'Searching · '+Math.max(0,Math.ceil(nextLoss-a.worldT))+'s':'In pursuit');
   $('wanted').classList.toggle('lost',search);$('arrestFill').style.width=(grip/1.9*100)+'%'
  }
  set('drawGun',selected?weapon.name+' · G':'G · Weapons');
  if(selected){
   set('magCount',reload?'Reloading':rounds[selected]+' / '+weapon.size);
   $('zoomAim').classList.toggle('lit',zoom)
  }
 }
 function acquire(){
  const dir=probe.set(sin(a.heading)*cos(pitch),sin(pitch),cos(a.heading)*cos(pitch));
  eye.copy(a.pos);eye.y+=1.49+a.y;
  let target=null,best=Infinity;
  aim.copy(eye).addScaledVector(dir,104);
  function consider(who,p,height,radius,type){
   const x=p.x-eye.x,y=height-eye.y,z=p.z-eye.z,f=x*dir.x+y*dir.y+z*dir.z;
   if(f<.55||f>98)return;
   const r=hypot(x-dir.x*f,y-dir.y*f,z-dir.z*f);
   const threshold=radius+min(2.1,(zoom?.077:.097)*f);
   if(r>threshold)return;
   const score=r/threshold+f*.019+(type==='vehicle'?.52:0);
   if(score>=best)return;
   subject.copy(p).setY(height);
   if(clearFraction(eye,subject)<1)return;
   best=score;target={who,type};aim.copy(subject)
  }
  for(const p of nearby)if(p.hp>0)consider(p,p.pos,p.pose==='cover'?.86:1.29,.46,'person');
  for(const u of units)if(u.active){
   if(u.officerOn&&u.hp>0)consider(u,u.foot,1.29,.46,'person');
   consider(u,u.pos,.94,.84,'patrol')
  }
  for(const v of traffic)if(!v.racer?.fall)consider(v,v.pos,v.kind===2?1.15:.88,v.kind===2?.4:.76,'vehicle');
  if(!target)aim.lerpVectors(eye,aim,clearFraction(eye,aim));
  return target
 }
 const origin=new V(),direction=new V();
 function fire(weapon,target){
  const long=selected===2;
  weapon.muzzle.getWorldPosition(origin);
  let fraction=clearFraction(origin,aim);
  if(clearFraction(eye,origin)<1){target=null;aim.copy(origin)}
  else if(fraction<1){target=null;aim.lerpVectors(origin,aim,fraction)}
  delay=weapon.interval;kick=1;rounds[selected]--;
  if(!rounds[selected])reload=weapon.time;
  const pos=trace.geometry.attributes.position;
  pos.setXYZ(0,origin.x,origin.y,origin.z);pos.setXYZ(1,aim.x,aim.y,aim.z);pos.needsUpdate=true;
  trace.visible=weapon.flash.visible=true;
  if(AC&&!muted){burst(long?3600:5200,.13,.86);burst(490,.32,1.4);tone(97,.17,'triangle',.48)}
  report(!stars||a.time-lastShot>3?1:0);lastShot=a.time;alarm();
  if(target){
   const {who,type}=target;hit=.19;
   if(type==='person')injure(who,weapon.power);
   else{
    sparks(aim.x,aim.z,aim.y-.6);
    if(type==='patrol'){
     if(who.hits++%5===0){report(1);who.drive*=.92}
    }
    else{
     who.damage+=weapon.power;who.stopUntil=a.worldT+(who.damage>=100?8:.68);
     if(who.damage>=100){who.damage=0;report(1)}
    }
   }
  }else if(aim.distanceTo(eye)<99)sparks(aim.x,aim.z,aim.y-.6)
 }
 function view(dt){
  trace.visible=false;delay=max(0,delay-dt);kick*=Math.exp(-dt*17);hit=max(0,hit-dt);
  if(!armed()){
   if(selected)guns[selected].g.visible=false;
   pressed=false;hud();return
  }
  const weapon=guns[selected],long=selected===2;
  if(reload){
   reload=max(0,reload-dt);if(!reload){rounds[selected]=weapon.size;if(AC&&!muted)burst(2100,.08,.25)}
  }
  const lift=sin(PI*reload/weapon.time),target=acquire(),g=weapon.g;
  if(target?.type==='person'&&!target.who.officer&&target.who.d2<21**2&&!a.freeze&&!a.ult){
   const p=target.who;
   if((a.pos.x-p.pos.x)*sin(p.h)+(a.pos.z-p.pos.z)*cos(p.h)>0)p.watch+=2*dt
  }
  direction.subVectors(aim,eye);
  const yaw=wrap(atan2(direction.x,direction.z)-a.heading),up=atan2(direction.y,hypot(direction.x,direction.z));
  rotation.setFromEuler(new G.Euler(-up+lift*.66-kick*.125,yaw+lift*.32,lift*.75,'YXZ'));
  point.set(-.189,1.469+a.y/a.avatar.g.scale.y-.21*lift+kick*.023+.006*sin(a.time*2.1),(long?.306:.438)-lift*.092-kick*.042);
  a.avatar.hold(point,rotation,long,lift,kick);
  g.visible=true;g.scale.copy(a.avatar.g.scale);g.position.copy(point);a.avatar.g.localToWorld(g.position);
  g.quaternion.copy(a.avatar.g.quaternion).multiply(rotation);
  weapon.upper.position.z=-kick*(long?.007:.024);weapon.mag.position.y=-lift*lift*.128;weapon.flash.visible=false;
  weapon.support.position.set(0,-.128*lift,-(long?.065:.025)*lift);
  const fw=direction.set(sin(a.heading),0,cos(a.heading));
  const offset=zoom?(long?.388:.495):.77,behind=zoom?.47:1.52;
  const height=(zoom?(long?1.792:1.735):1.88)*a.avatar.g.scale.y;
  C.position.copy(a.pos).addScaledVector(fw,-behind);
  C.position.x-=fw.z*offset;C.position.z+=fw.x*offset;
  C.position.y+=height+a.y-sin(pitch)*behind;
  city.camera(a);
  C.lookAt(a.pos.x+fw.x*15,1.43+a.y+Math.tan(pitch+kick*.019)*15,a.pos.z+fw.z*15);
  C.fov=zoom?39:53;C.updateProjectionMatrix();C.updateMatrixWorld(true);
  if((pressed||long&&keys.KeyJ)&&!delay&&!reload&&rounds[selected])fire(weapon,target);
  pressed=false;
  const cross=$('cross'),pos=probe.copy(aim).project(C);
  cross.style.left=clamp(50+pos.x*50,5,95)+'%';cross.style.top=clamp(50-pos.y*50,5,95)+'%';
  cross.classList.toggle('hot',!!target);cross.classList.toggle('hit',hit>0);
  hud()
 }
 return {units,people,start,exit,tick,view,armed,aimDrag,key,get stars(){return stars},get selected(){return selected},
  get detained(){return arrest>0},get ammo(){return rounds[selected]},bikeShot(){alarm();report(2)}}
}
