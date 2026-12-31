// Xion City shares the garage's geometry, paint and equipment. Near vehicles
// borrow the original meshes. Distant ones weld those same surfaces on a grid.
function createGarageFleet(scene){
 const G=THREE,V=G.Vector3,library=new Map(),queue=[],slots=[],cabDrivers=[],farMat=new G.MeshStandardMaterial({vertexColors:true,side:G.DoubleSide,metalness:.33,roughness:.43});
 function copy(i,display=false,taxi=false){
  const car=all[i],m=car.m,spokes=[];let driver;
  function clone(src){
   if(display&&(src===m.head||src===m.driver))return;
   if(src.userData.patrol||src===m.originalCrew?.g||src===m.crewMark||src===car.mount||src===m.glow||src.isSkinnedMesh)return;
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
  g.name=car.d.n;g.userData.garageIndex=i;if(taxi)finishCityCab(g,m);
  return {g,spokes,driver,shadow,source:m,coupe:m.coupe}
 }
 function simplify(i,park,taxi){
  const temp=copy(i,false,taxi),pos=[],col=[],idx=[],pt=new V();
  temp.driver.visible=false;if(!park)temp.g.add(XionStreetWear.distant(i,temp.driver));temp.shadow.visible=false;temp.g.updateMatrixWorld(true);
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
  for(const slot of slots)slot.g.visible=false;for(const g of cabDrivers)g.visible=false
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
    let slot=slots.find(q=>!q.g.visible&&q.g.userData.garageIndex===i&&!!q.g.userData.taxi===(!!v.cab&&!v.chauffeur)&&!stale(q,i));
    if(!slot){
     slot=copy(i,false,v.cab&&!v.chauffeur);slots.push(slot);scene.add(slot.g);
     if(slots.length>11){const k=slots.findIndex(q=>!q.g.visible);if(k>=0)scene.remove(slots.splice(k,1)[0].g)}
    }
    detailed++;slot.g.visible=true;slot.g.position.copy(v.pos);slot.g.rotation.set(0,v.h,v.lean,'YXZ');
    XionStreetWear.show(cabDrivers,slot,v);
    for(const w of slot.spokes)w.rotation.x=v.spin||0;
    continue
   }
   const key=i+(v.cab&&!v.chauffeur?200:v.park?100:0);let proto=library.get(key);
   if(!proto||stale(proto,i)){
    if(proto){scene.remove(proto.batch);proto.batch.geometry.dispose()}
    proto=simplify(i,v.park,v.cab&&!v.chauffeur);library.set(key,proto)
   }
   const batch=proto.batch;
   dummy.position.copy(v.pos);dummy.rotation.set(0,v.h,v.lean,'YXZ');dummy.scale.setScalar(1);dummy.updateMatrix();
   batch.setMatrixAt(batch.count++,dummy.matrix);
   dummy.position.y=.062+v.pos.y;dummy.rotation.z=0;dummy.scale.set(m.w*1.55,1,m.L*1.37);dummy.updateMatrix();
   shadows.setMatrixAt(shadows.count++,dummy.matrix)
  }
  shadows.instanceMatrix.needsUpdate=true;
  for(const q of library.values())if(q.batch.count)q.batch.instanceMatrix.needsUpdate=true
 }
 return {copy,begin,vehicle,finish}
}

// All in-game props use +Z for the sight line and share
// a grip pivot. The upper assembly, magazine and flash move independently.
function makeStreetWeapon({kind,long,end,label,k}){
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
 const walnut=finish(0x6f3723,.42,.17),sand=finish(0x937956,.43,.53),blued=finish(0x23303e,.29,.82);
 const pump=new G.Group();g.add(pump);
 function stock(mat,z,slim){
  if(slim){
   for(const y of [.019,.084])tube(g,gunmetal,0,y,-.194,.009,.216);
   box(g,mat,0,.038,-.298,.038,.128,.02)
  }else{
   cut(g,mat,[[z,-.031],[z+.031,-.024],[-.185,.026],[-.045,.013],[-.031,.068],[-.176,.09],[z,.079]],.056);
   box(g,rubber,0,.022,z-.007,.057,.122,.019);
   for(let i=0;i<9;i++)box(g,matte,0,-.024+.012*i,z-.016,.047,.004,.004);
   for(const s of [-1,1])box(g,rubber,.03*s,.054,-.213,.002,.018,.123).rotation.x=-.044
  }
 }
 function inlay(mat,y,z,x,n,step,width,height){
  for(const s of [-1,1])for(let i=0;i<n;i++)box(upper,mat,s*x,y,z+i*step,.0025,height,width)
 }
 if(kind==='compact'){
  stock(rubber,-.302,true);
  cut(upper,blued,[[-.122,.018],[.147,.016],[.18,.04],[.184,.096],[-.105,.096],[-.122,.077]],.055);
  cut(mag,matte,[[.07,.034],[.122,.029],[.147,-.178],[.097,-.174]],.037);
  for(const s of [-1,1]){
   box(mag,gunmetal,s*.019,-.083,.109,.004,.158,.018).rotation.x=-.12;
   box(mag,brass,s*.021,-.121,.115,.002,.032,.007)
  }
  box(mag,rubber,0,-.173,.122,.044,.016,.057);
  tube(upper,matte,0,.066,.198,.039,.146);
  tube(upper,blued,0,.066,.299,.027,.092);
  tube(upper,rubber,0,.066,.346,.018,.004);
  for(let j=0;j<9;j++)tube(upper,gunmetal,0,.066,.145+j*.014,.041,.006);
  inlay(rubber,.077,-.098,.03,9,.018,.009,.015);
  box(upper,gunmetal,0,.103,.026,.044,.014,.25);
  for(const s of [-1,1])box(upper,matte,s*.024,.135,-.031,.008,.05,.032);
  box(upper,matte,0,.159,-.031,.052,.009,.032);
  tube(upper,lume,0,.133,-.036,.002,.009);
  box(upper,brass,0,.066,.273,.055,.014,.009)
 }else if(kind==='scatter'){
  stock(walnut,-.335,false);
  cut(upper,gunmetal,[[-.095,.024],[.13,.019],[.174,.038],[.168,.094],[-.063,.094],[-.102,.056]],.056);
  tube(upper,blued,0,.073,.389,.022,.48);
  tube(upper,edge,0,.073,.63,.022,.006);
  tube(upper,rubber,0,.073,.634,.018,.003);
  tube(upper,matte,0,.028,.351,.019,.422);
  tube(upper,gunmetal,0,.027,.56,.021,.02);
  box(upper,gunmetal,0,.101,.345,.011,.006,.532);
  box(upper,lume,0,.107,.598,.006,.008,.012);
  for(let i=0;i<9;i++)box(upper,blued,0,.094,.134+i*.054,.011,.012,.024);
  cut(pump,walnut,[[.137,.015],[.145,-.004],[.295,-.004],[.321,.014],[.315,.057],[.138,.057]],.069);
  for(let j=0;j<11;j++)box(pump,matte,0,.024,.157+j*.013,.075,.047,.004);
  for(let j=0;j<4;j++){
   const z=-.02+j*.026;
   box(upper,matte,.034,.058,z,.012,.05,.026);
   add(upper,new G.CylinderGeometry(.011,.011,.056,12),finish(0xa13121,.67,.1),.047,.058,z);
   add(upper,new G.CylinderGeometry(.012,.012,.008,12),brass,.047,.086,z)
  }
  tube(mag,brass,0,.023,.112,.011,.039)
 }else if(kind==='scope'){
  stock(sand,-.355,false);
  cut(upper,sand,[[-.113,.028],[.15,.011],[.25,.03],[.396,.037],[.39,.094],[-.12,.096]],.063);
  box(upper,blued,0,.102,.092,.047,.017,.428);
  box(mag,gunmetal,0,-.008,.102,.05,.124,.077);
  box(mag,rubber,0,-.066,.102,.054,.012,.081);
  inlay(blued,.064,.161,.033,11,.021,.014,.021);
  tube(upper,gunmetal,0,.066,.51,.016,.27);
  tube(upper,matte,0,.066,.654,.025,.095);
  tube(upper,rubber,0,.066,.703,.016,.004);
  for(let j=0;j<4;j++)tube(upper,gunmetal,0,.066,.626+j*.016,.026,.006);
  for(const z of [-.035,.114])box(upper,matte,0,.131,z,.039,.046,.03);
  tube(upper,blued,0,.171,.055,.029,.331);
  tube(upper,matte,0,.171,.197,.051,.089);
  tube(upper,matte,0,.171,-.084,.041,.081);
  tube(upper,finish(0x175171,.12,.73),0,.171,-.125,.033,.003);
  for(const z of [-.12,-.109,-.098,.168,.219])tube(upper,gunmetal,0,.171,z,z>0?.052:.043,.006);
  tube(upper,brass,0,.171,.229,.052,.005);
  add(upper,new G.CylinderGeometry(.024,.024,.031,20),gunmetal,0,.202,.042);
  add(upper,new G.CylinderGeometry(.017,.017,.058,16).rotateZ(pi/2),matte,-.041,.058,.021)
 }else if(kind==='wheel'){
  cut(upper,edge,[[-.049,.035],[-.031,.017],[.127,.026],[.293,.049],[.293,.097],[-.047,.096]],.037);
  tube(upper,gunmetal,0,.073,.214,.02,.166);
  tube(upper,rubber,0,.073,.298,.013,.004);
  box(upper,gunmetal,0,.104,.279,.009,.018,.025);
  box(upper,lume,0,.109,.265,.007,.007,.004);
  box(upper,blued,0,.1,-.018,.036,.01,.041);
  cut(upper,matte,[[-.04,.063],[-.071,.091],[-.067,.107],[-.039,.087]],.013);
  mag.position.set(0,.057,.053);
  tube(mag,blued,0,0,0,.043,.086);
  for(let i=0;i<6;i++){
   const q=i*pi/3,x=Math.cos(q),y=Math.sin(q);
   tube(mag,gunmetal,x*.036,y*.036,.013,.01,.052);
   tube(mag,brass,x*.027,y*.027,-.043,.008,.004)
  }
  for(const s of [-1,1])box(g,walnut,s*.021,-.029,.002,.006,.091,.041).rotation.x=.21;
  inlay(gunmetal,.049,.146,.019,5,.022,.013,.011)
 }else if(long){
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
  if(kind==='carbine'){
   for(let j=0;j<4;j++)tube(upper,gunmetal,0,.169,-.094+j*.006,.039,.002);
   for(let j=0;j<3;j++)tube(upper,gunmetal,0,.068,.395+j*.014,.024,.005)
  }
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
  x.fillStyle='#acb6ba';x.font='bold 32px Arial';x.fillText(label,7,35)
 })});
 for(const s of [-1,1]){
  const mark=add(upper,new G.PlaneGeometry(long?.09:.076,long?.017:.014),lettering,s*(long?.034:.0235),long?.061:.073,kind==='wheel'?.173:long?.047:.097);
  mark.rotation.y=s*pi*.5
 }
 for(const q of [upper,mag,g,support,pump])batchRigid(q,2);
 const muzzle=new G.Group();muzzle.position.set(0,long&&kind!=='scatter'?.066:.073,end);upper.add(muzzle);
 const flash=new G.Sprite(new G.SpriteMaterial({map:dot,color:0xffb345,blending:G.AdditiveBlending,depthWrite:false,toneMapped:false}));
 flash.scale.set(.39*k,.39*k,1);muzzle.add(flash);flash.visible=false;
 return {g,upper,mag,muzzle,flash,support,pump}
}

// This simulation belongs to a Xion City session. The geometry and rig
// pools are reused across visits, while all incident state is reset.
function createStreetPlay(city){
 const {scene,roads,traffic,solids,cell,resolve,route,project,fleet}=city;
 const G=THREE,V=G.Vector3,{abs,sin,cos,atan2,hypot,min,max,PI}=Math;
 let a,stars,seen,nextLoss,grip,arrest,siren,selected,zoom,pitch,kick,delay,reload,pressed,hit,lastShot,rounds;
 const incident=new V(),people=[],units=[],pool=[],nearby=[],probe=new V(),aim=new V(),point=new V(),rotation=new G.Quaternion();
 // Model, animation and shot characteristics live on the same entry. Build
 // each prop just once, on the first draw, so city entry stays lightweight.
 const guns=[null,
  {kind:'pistol',name:'Kestrel 9',label:'KESTREL   9',size:12,interval:.23,time:1.26,power:55,range:98,end:.201,k:1,voice:5200},
  {kind:'carbine',name:'Vela C',label:'XION   /   VC',size:30,interval:.106,time:1.75,power:38,range:98,end:.448,k:.83,voice:3600,long:true,auto:true},
  {kind:'compact',name:'Flux SMG',label:'FLUX   /   X',size:36,interval:.074,time:1.48,power:26,range:59,end:.35,k:.58,voice:6240,long:true,auto:true},
  {kind:'scatter',name:'Breaker',label:'BREAKER',size:6,interval:.82,time:2.15,power:132,range:29,end:.638,k:1.8,voice:1820,long:true},
  {kind:'scope',name:'Lynx MR',label:'LYNX   MR',size:5,interval:1.02,time:2.33,power:165,range:205,end:.706,k:1.42,voice:2920,long:true},
  {kind:'wheel',name:'Warden',label:'WARDEN',size:6,interval:.49,time:1.72,power:93,range:83,end:.302,k:1.5,voice:2590}
 ];
 const trace=new G.LineSegments(new G.BufferGeometry().setAttribute('position',new G.BufferAttribute(new Float32Array(48),3)),new G.LineBasicMaterial({
  color:0xffd695,transparent:true,opacity:.66,depthWrite:false,blending:G.AdditiveBlending,toneMapped:false}));
 trace.visible=false;trace.frustumCulled=false;scene.add(trace);
 const outfits=[[0x456257,0xcdb07a,0x252c33],[0xac634d,0xffc391,0x283944],[0xd3cdb9,0x142b38,0x6b5848],
  [0x394557,0x78babe,0x222634],[0x986388,0xebd3b1,0x322a36],[0x806344,0xf6ba60,0x282c32]];
 for(let i=0;i<(low?5:mobileMode?7:12);i++){
  // Each slot keeps one identity and an outfit. Avoid building new meshes
  // whenever pedestrians enter the camera's active neighbourhood.
  const style=['field','moto','summer','hood','summer','varsity','moto','field','moto','summer','field','varsity'][i];
  const colors=[...outfits[i%outfits.length],i%2?0xe0ded1:0x1e252c,i%3?0x282522:0xd3ccc0];
  const rig=XionCrew.resident(i%4,Math.floor(i/4),colors,0,style);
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
  // Start pedestrians on either side of the palace drive so the player
  // and their two parked vehicles have a clear first approach.
  const drive=e.a.z===-304&&e.a.x===312&&e.dx>0&&side===-1;
  people.push({e,side,id,t0:drive?[22,44,123][j]:t0,pos:new V(),dir0:spawn&&j===2?1:id%3?1:-1,walk:1.12+.098*(id%6)})
 }
 function resetPerson(p){
  Object.assign(p,{fall:null,gaze:0,t:p.t0,dir:p.dir0,hp:100,pace:p.id,speed:0,panic:0,dead:0,pause:0,lane:0,watch:0,call:false,pose:'',stagger:0});
  sidewalk(p)
 }
 function animate(p,dt){
  const r=p.rig;r.g.visible=true;
  if(!p.hp&&p.fall){p.fall(r,dt);return}
  // The pavement starts 10.5 m from the street centre and is 32 mm high.
  const ground=p.officer?(city.project(p.foot).d>10.5?.036:.004):.049;
  r.g.position.copy(p.officer?p.foot:p.pos).setY(ground);
  r.g.rotation.y+=wrap(p.h-r.g.rotation.y)*min(1,dt*(p.officer?19:8.4));
  const stride=1.41+1.56*clamp((p.speed-1.84)/3.55,0,1);
  p.pace+=(p.back?-1:1)*p.speed*dt*2*PI/stride;
  const watching=!p.officer&&p.d2<45&&!p.panic;
  const angle=watching?wrap(atan2(a.pos.x-p.pos.x,a.pos.z-p.pos.z)-p.h):0;
  p.gaze+=clamp((abs(angle)<1.45?angle*.75:0)-p.gaze,-dt*2.6,dt*2.6);
  r.pose(p.pace,p.speed,0,false,false,false,{time:a.worldT+p.id*.71,stride,duel:p.move,lateral:p.lateral,
   gaze:p.gaze,sight:p.sight,talk:p===partner&&a.time<p.speaking||p.pose==='report'||p.pose==='stop',
   action:p.stagger>0?{kind:'hit',p:1-p.stagger/.32}:null});
  if(p.hp<=0)r.react('down',p.dead);else if(p.pose)r.react(p.pose,p.pose==='stop'?p.order:a.worldT)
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
  for(const v of traffic)if(v.placed&&v.pos.distanceToSquared(a.pos)<44**2)v.alarm=a.worldT+5
 }
 // A call is queued once per incident. Witnesses can update a location
 // without calling in an instant patrol or restarting the dispatch clock.
 let callAt,nextUnit,contact,health,grace,recoverAt,queued,chain,lastMove,nearFight,notice,urgency;
 const fists=()=>({ready:0,block:0,side:1,p:0,kind:''});
 let player=fists(),framing=0,focus=0;
 function resetFight(){
  callAt=nextUnit=Infinity;health=100;grace=recoverAt=queued=chain=nearFight=0;lastMove=-10;
  contact=false;notice='';urgency=framing=focus=0;player=fists()
 }
 function report(level){
  if(arrest||(flags&1)||!stars&&!level)return;
  const first=!stars;
  stars=min(5,stars+level);incident.copy(a.pos);seen=a.worldT;
  const due=seen+(stars===1?12:stars===2?9:7);
  if(first){nextUnit=callAt=due;contact=false}
  else if(seen<callAt){callAt=min(callAt,due);nextUnit=min(nextUnit,callAt)}
  nextLoss=contact?seen+12:max(callAt+22,seen+14)
 }
 function tell(priority,message){
  if(priority>urgency){notice=message;urgency=priority}
 }
 function beginMove(move,i,duration){
  move.kind=['jab','cross','kick'][i];move.side=i? -1:1;move.p=0;move.duration=duration
 }
 function advanceMove(move,dt){
  if(!move.kind||!dt)return false;
  const was=move.p;move.p=min(1,was+dt/move.duration);
  if(move.p===1)move.kind='';
  return was<.54&&move.p>=.54
 }
 function impactSound(block){
  if(AC&&!muted){burst(block?580:290,.085,.36);tone(block?150:81,.1,'triangle',.22)}
 }
 function facing(from,heading,to){
  const x=to.x-from.x,z=to.z-from.z;
  return (x*sin(heading)+z*cos(heading))/max(.001,hypot(x,z))
 }
 function handTarget(range){
  let best=Infinity,victim;
  const test=(p,at)=>{
   if(!p.hp||p.officer&&!p.officerOn)return;
   const d=at.distanceTo(a.pos),front=facing(a.pos,a.heading,at);
   if(d>range||front<.27||!canSee(at,a.pos))return;
   const score=d-.69*front-(p.officer?.69:0);
   if(score<best){best=score;victim=p}
  };
  for(const u of units)if(u.active)test(u,u.foot);
  for(const p of city.gangs.active)test(p,p.pos);
  for(const p of nearby)test(p,p.pos);
  return victim
 }
 function strike(){
  const heavy=player.kind==='kick',p=handTarget(heavy?1.72:1.43);
  if(!p)return;
  const block=!player.counter&&p.officer&&p.move.block>.56&&facing(p.foot,p.h,a.pos)>.28;
  impactSound(block);
  if(block){tell(6,'Blocked');p.wait=min(p.wait,.22);return}
  if(!p.officer){if(!p.stagger)report(1);alarm()}
  else{p.move.kind='';p.move.p=0;p.wait=.69;p.draw=0}
  if(player.counter)tell(8,'Counter');
  injure(p,heavy?66:player.counter?54:player.kind==='cross'?48:41);
  if(p.officer){
   const force=heavy?.41:.155;
   p.foot.x+=sin(a.heading)*force;p.foot.z+=cos(a.heading)*force;
   walkAround(p,0,0);resolve(p.foot,.34)
  }
 }
 function prepare(dt){
  urgency=0;notice='';
  grace=max(0,grace-dt);
  if((!stars||a.worldT-seen>4)&&a.time>recoverAt)health=min(100,health+dt*8);
  if(a.car||a.board||a.evade||a.held||a.action||a.drone||selected||arrest||a.y>.29||a.stun){
   player.kind='';player.block=player.ready=player.p=queued=0;return
  }
  if((queued>0||keys.KeyJ)&&!player.kind&&!keys.KeyK){
   chain=a.time-lastMove<1.12?(chain+1)%3:0;lastMove=a.time;queued=0;
   player.counter=a.counterUntil>a.time;
   a.counterUntil=0;
   beginMove(player,chain,player.counter?.39:[.46,.54,.73][chain]);
   const p=handTarget(1.84);
   if(p){
    const v=p.officer?p.foot:p.pos;
    a.heading+=clamp(wrap(atan2(v.x-a.pos.x,v.z-a.pos.z)-a.heading),-.52,.52)
   }
  }
  queued=max(0,queued-dt);
  const guard=keys.KeyK&&!player.kind,ready=guard||nearFight||a.time-lastMove<1.65;
  player.block+=clamp((guard?1:0)-player.block,-dt*8,dt*10);
  player.ready+=clamp((ready?1:0)-player.ready,-dt*5,dt*9);
  if(advanceMove(player,dt))strike()
 }
 function injurePlayer(u,power,guard,shot=false){
  if(grace||arrest||guard||a.car)return;
  if(!shot&&a.evade&&a.evade.p>.12&&a.evade.p<.76){
   tell(8,'Dodged · counter now');a.counterUntil=a.time+.84;return
  }
  const block=!shot&&player.block>.48&&facing(a.pos,a.heading,u.foot)>.05;
  impactSound(block);
  if(block){tell(8,'Blocked · counter now');u.wait=1.34;a.counterUntil=a.time+.82;return}
  a.board?.cancel();a.evade=null;
  health=max(0,health-power);grace=1.09;recoverAt=a.time+5;
  if(!a.held){a.stun=.26;gesture(a,'hit',.36)}
  if(!shot){
   const push=power>20?.31:.118;
   a.pos.x+=push*sin(u.h);a.pos.z+=push*cos(u.h);resolve(a.pos,.36,a.y)
  }
  if(!health)detain()
 }
 function injure(p,power){
  if(p.gang){city.gangs.hurt(p,power,a.pos,true);return}
  if(p.hp<=0)return;
  p.hp=max(0,p.hp-power);p.stagger=.32;
  if(p.officer){
   // Repeated hits in a single combination count as one assault.
   if(!p.hp||a.worldT-p.lastHit>2.5)report(1);
   p.lastHit=a.worldT
  }else if(!p.hp)report(1);
  if(!p.hp){
   const pos=p.officer?p.foot:p.pos;
   const dir=new V().subVectors(pos,a.pos).setY(0);
   if(a.car)dir.set(sin(a.car.h),0,cos(a.car.h)).multiplyScalar(Math.sign(a.car.v)||1);
   dir.normalize().multiplyScalar(a.car?min(6,2.1+.13*abs(a.car.v)):selected?1.18:player.kind==='kick'?2.8:1.72);
   if(p.rig)p.fall=XionMotion.knockdown(p.rig,pos,dir,city,a);
   p.speed=0;p.dead=0;p.pose='';if(p.officer)p.move=fists()
  }
 }
 // Keep conversation state on the pedestrian, not the reusable character mesh.
 const names=['Ari','Sam','Dev','Noor','Jay','Alex','Rae','Kai','Ash','Robin','Sky','Adi'];
 const tips=[
  'I work at Volt. Pull in near the pumps and slow down to refill your nitro.',
  'I take the waterfront route home. The wheel is easy to spot from the marina.',
  'I ride here every day. The outside lane has parked cars, so watch the doors.',
  'I walk the bay most mornings. Open the map and try the Bay tour.',
  'I deliver parcels around here. Try the Courier run on the map.',
  'I like the view from Copper Bridge. You can see both banks from there.'
 ];
 let partner=null,candidate=null,voice=null,until=0;
 function silence(){
  if(voice){window.speechSynthesis.cancel();voice=null}
 }
 function closeTalk(){
  silence();partner=candidate=null;hide('streetChat',true)
 }
 function say(line){
  silence();set('chatLine',line);until=a.time+18;
  partner.speaking=a.time+clamp(line.length/15,1.4,7);
  const synth=window.speechSynthesis;
  if(muted||!synth||!window.SpeechSynthesisUtterance)return;
  const local=synth.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
  if(!local)return;
  const utterance=new window.SpeechSynthesisUtterance(line);
  utterance.voice=local;utterance.pitch=.91+.06*(partner.id%4);
  utterance.onend=utterance.onerror=()=>{if(voice===utterance)voice=null};
  voice=utterance;synth.speak(utterance)
 }
 function approachable(p){
  return p&&p.rig&&p.hp>0&&!p.panic&&!p.stagger&&!p.call&&p.d2<12.25&&canSee(p.pos,a.pos)
 }
 function conversation(){
  if(!live()||a.car||a.held||a.board||a.drone||a.y>.3||a.stun||a.action||selected||arrest||player.kind||stars){
   if(candidate||partner)closeTalk();
   return
  }
  if(muted&&voice)silence();
  if(partner&&(!approachable(partner)||a.time>until))closeTalk();
  candidate=partner||nearby.find(approachable);
  hide('streetChat',!candidate);
  if(!candidate)return;
  hide('chatBody',!partner);
  set('chatStart',partner?'Y · Bye':'Y · Talk to '+names[candidate.id%names.length])
 }
 function respond(k){
  if(!candidate||!live())return false;
  if(k==='KeyY'){
   if(partner){closeTalk();return true}
   partner=candidate;
   const name=names[partner.id%names.length];
   set('chatName',name+' · '+city.zone(partner.pos));
   say(partner.met?'Hey, good to see you again! Where are you headed?':
    ['Hi, I’m '+name+'. First time in '+city.zone(partner.pos)+'?',
     'Hey! I’m '+name+'. Looking for somewhere to go?',
     'Need directions? I’m '+name+'. I know these streets pretty well.'][partner.id%3]);
   partner.met=true;conversation();return true
  }
  if(!partner)return false;
  if(k==='KeyU'){
   const spot=a.dest||city.spots.reduce((best,p)=>hypot(p.x-a.pos.x,p.z-a.pos.z)<hypot(best.x-a.pos.x,best.z-a.pos.z)?p:best);
   const dx=spot.x-a.pos.x,dz=spot.z-a.pos.z,d=Math.round(hypot(dx,dz));
   const bearing=['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(atan2(dx,-dz)*4/PI)+8)%8];
   say(d<18?'You’re right by '+spot.title+'.':spot.title+' is about '+d+' metres '+bearing+' of here. '+(a.dest?'Follow your blue route.':'You can mark it on your map.'))
  }else if(k==='KeyI'){
   const busy=traffic.some(v=>v.placed&&v.v>10&&v.pos.distanceToSquared(partner.pos)<14**2);
   const i=(partner.id+(partner.chats||0))%tips.length;
   say(busy&&!partner.warned?'Careful crossing here! Someone’s coming through fast.':tips[i]);
   if(busy&&!partner.warned)partner.warned=true;
   else partner.chats=(partner.chats||0)+1
  }else return false;
  return true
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
   if(!p.rig){
    const preferred=pool[p.id%pool.length];
    p.rig=preferred.g.visible?pool.find(r=>!r.g.visible):preferred;
    p.rig.g.visible=true;p.rig.g.rotation.y=p.h
   }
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
     const waiting=p===partner||p.pause>0||(!p.panic&&p.d2<2.25);
     const goal=waiting||p.stagger?0:p.panic?4.35+(p.id%3)*.27:p.walk;
     p.speed+=clamp(goal-p.speed,-dt*11,dt*(p.panic?7:3.9));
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
     if(p===partner)lane=p.lane;
     p.lane+=clamp(lane-p.lane,-dt*1.8,dt*1.8);
     if(waiting&&(p===partner||p.d2<2.25)&&!p.panic){sidewalk(p);resolve(p.pos,.29);p.h=atan2(a.pos.x-p.pos.x,a.pos.z-p.pos.z)}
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
 const clothLabel=new G.MeshBasicMaterial({map:cv(512,144,(x,w,h)=>{
  x.fillStyle='#121e2a';x.fillRect(0,0,w,h);
  x.strokeStyle='#687987';x.lineWidth=3;x.setLineDash([8,5]);x.strokeRect(7,7,w-14,h-14);
  x.fillStyle='#ecf2ef';x.textAlign='center';x.font='900 116px Arial';x.fillText('POLICE',w/2,113,457);
 })});
 const crown=new G.MeshStandardMaterial({color:linearColor(0x23364d),roughness:.85});
 const band=new G.MeshStandardMaterial({color:linearColor(0x111720),roughness:.6});
 const brass=new G.MeshStandardMaterial({color:linearColor(0xe4c687),metalness:.36,roughness:.45});
 function fitUniform(head,chest){
  part(chest,new G.PlaneGeometry(.197,.057),clothLabel,0,.106,.172);
  part(chest,new G.PlaneGeometry(.258,.072),clothLabel,0,.097,-.172,PI);
  // Tailored crown, band, curved peak and a raised shield on the front.
  const profile=[[.094,.17],[.1,.19],[.104,.222],[.096,.247],[.07,.263],[.02,.27],[0,.27]];
  part(head,new G.LatheGeometry(profile.map(p=>new G.Vector2(...p)),32),crown,0,0,-.005).scale.z=1.14;
  part(head,new G.CylinderGeometry(.101,.1,.022,36),band,0,.182,-.005).scale.z=1.154;
  const peak=part(head,new G.CylinderGeometry(.095,.095,.009,32),band,0,.171,.095);
  peak.rotation.x=.16;peak.scale.z=.94;
  const line=(pts,r,m)=>part(head,new G.TubeGeometry(new G.CatmullRomCurve3(pts.map(p=>new V(...p))),15,r,5),m,0,0,0);
  line([[-.101,.19,0],[-.085,.185,.059],[0,.181,.112],[.085,.185,.059],[.101,.19,0]],.0023,brass);
  for(const s of [-1,1]){
   part(head,new G.SphereGeometry(.008,9,6),brass,.101*s,.186,.009);
   line([[s*.063,.195,.084],[s*.064,.225,.09],[s*.044,.255,.071],[0,.27,0]],.0016,band)
  }
  const shield=new G.Shape([[-.019,.016],[0,.023],[.019,.016],[.016,-.005],[0,-.022],[-.016,-.005]].map(p=>new G.Vector2(...p)));
  part(head,new G.ExtrudeGeometry(shield,{depth:.004,bevelThickness:.001,bevelSize:.001,bevelSegments:1}),brass,0,.217,.112);
  part(head,new G.CircleGeometry(.011,6),navy,0,.218,.118);
  part(head,new G.CircleGeometry(.005,5),brass,0,.218,.119);
  batchRigid(head,2);batchRigid(chest,2)
 }
 function newPatrol(id){
  const car=fleet.copy(2),g=car.g,lamps=[];
  car.driver.visible=false;
  const face=[3,2,0].filter(k=>k!==a.id);
  const patrol=XionStreetWear.seated(XionCrew.resident(face[id%face.length],id,[0x405974,0x273851,0x293c51],id+1),false);
  fitUniform(patrol.mounts.head,patrol.mounts.chest);
  patrol.g.position.add(car.driver.position);car.driver=patrol.g;g.add(car.driver);
  const rig=XionCrew.resident(face[id%face.length],id,[0x405974,0x273851,0x293c51],id+1);
  const {head,chest}=rig.mounts;
  fitUniform(head,chest);
  const trim=new G.Group();g.add(trim);
  for(const side of [-1,1]){
   part(trim,new G.PlaneGeometry(1.57,.39),livery,side*1.016,.56,-.05,side*PI/2);
   const color=side<0?0xff172d:0x197aff;
   const panel=part(trim,new G.BoxGeometry(.43,.102,.19),new G.MeshBasicMaterial({color,toneMapped:false}),side*.235,1.221,-.215);
   const halo=new G.Sprite(new G.SpriteMaterial({map:dot,color,transparent:true,depthWrite:false,blending:G.AdditiveBlending,toneMapped:false}));
   halo.scale.set(2.44,1.46,1);panel.add(halo);lamps.push({panel,halo,color})
  }
  part(trim,new G.BoxGeometry(.96,.082,.212),navy,0,1.139,-.215);
  part(trim,new G.PlaneGeometry(1.05,.26),livery,0,.625,-2.212,PI);
  g.visible=rig.g.visible=false;scene.add(g,rig.g);
  const u={id,trim,officer:true,body:{pos:g.position,model:2,get h(){return g.rotation.y}},car,rig,lamps,pos:g.position,foot:new V(),active:false};
  units.push(u);return u
 }
 function retire(u){
  u.active=u.officerOn=u.car.g.visible=u.rig.g.visible=false;
  if(u.weapon)u.weapon.g.visible=u.beam.visible=false
 }
 function dispatch(u){
  const distance=(n,p)=>hypot(n.x-p.x,n.z-p.z);
  // Choose a connected junction beyond the block. Approach by road even
  // if the reported location is in a plaza or beyond a bridge.
  let best=Infinity,spawn;
  for(const n of city.nodes){
   const d=distance(n,incident);
   if(d<142||distance(n,a.pos)<115||units.some(v=>v.active&&distance(n,v.pos)<62))continue;
   const score=abs(d-(178+u.id*21))+.14*distance(n,a.pos);
   if(score<best){spawn=n;best=score}
  }
  if(!spawn)return;
  Object.assign(u,{hp:135,hits:0,lastHit:-10,fall:null,gaze:0,dead:0,active:true,officerOn:false,returning:false,speed:0,pace:0,pose:'',stagger:0,
   path:[],nav:0,stopUntil:0,drive:13,obstacle:null,brake:0,wait:.47,order:0,combo:u.id,move:fists(),sight:0,draw:0,recoil:0,flash:0,lateral:0,back:false});
  u.pos.set(spawn.x,0,spawn.z);
  const first=route(u.pos,incident).find(v=>distance(v,u.pos)>.45)||incident;
  u.car.g.rotation.set(0,atan2(first.x-u.pos.x,first.z-u.pos.z),0);u.car.g.visible=u.car.driver.visible=true;
  if(city.obstruction(u.body,a)){retire(u);nextUnit=a.worldT+.5;return}
  u.rig.g.visible=false;nextUnit=a.worldT+5.5
 }
 function driveUnit(u,saw,d,dt){
  if(u.stopUntil>a.worldT){u.drive=0;return}
  const g=u.car.g;
  u.nav-=dt;
  if(u.nav<=0){u.path=route(u.pos,incident).slice(1);u.nav=.55}
  while(u.path.length&&hypot(u.path[0].x-u.pos.x,u.path[0].z-u.pos.z)<.55)u.path.shift();
  const goal=u.path[0],gap=u.pos.distanceTo(incident);
  const stop=(!goal||gap<13+u.id*3)&&(!a.car||abs(a.car.v)<4||!saw);
  const desired=stop?0:min(16+stars*1.5,max(5,(gap-6)*1.28));
  u.drive+=clamp(desired-u.drive,-17*dt,8*dt);
  if(goal){
   const x=goal.x-u.pos.x,z=goal.z-u.pos.z,dist=hypot(x,z);
   const lastHeading=g.rotation.y,oldX=u.pos.x,oldZ=u.pos.z;
   g.rotation.y+=wrap(atan2(x,z)-g.rotation.y)*min(dt*8,1);
   const step=min(dist,u.drive*dt,max(0,d-4));
   u.pos.x+=x*step/dist;u.pos.z+=z*step/dist;
   if(city.obstruction(u.body,a)||(!a.car&&city.footContact(u.body,a.pos,.365,a.y))){
    u.pos.x=oldX;u.pos.z=oldZ;g.rotation.y=lastHeading;u.drive=0;u.nav=0
   }else for(const w of u.car.spokes)w.rotation.x+=step/.34
  }
  u.brake=stop&&u.drive<.45?u.brake+dt:0;
  if(u.brake<.68)return;
  u.officerOn=true;u.car.driver.visible=false;u.order=0;u.brake=0;
  const side=(incident.x-u.pos.x)*cos(g.rotation.y)-(incident.z-u.pos.z)*sin(g.rotation.y)>0?1:-1;
  u.foot.copy(u.pos);u.foot.x+=side*1.55*cos(g.rotation.y);u.foot.z-=side*1.55*sin(g.rotation.y);
  resolve(u.foot,.35);u.h=atan2(incident.x-u.foot.x,incident.z-u.foot.z);
  // Pose before showing the reused character, even on the first frame.
  u.speed=u.lateral=u.pace=u.sight=0;u.back=false;u.pose='';
  u.rig.g.rotation.set(0,u.h,0);animate(u,0)
 }
 // Only respond at range to a drawn weapon. Commit to a visible aim
 // point before firing. Holstering, cover and lateral movement all work.
 function coverUnit(u,dt,guard){
  if(!u.weapon){
   u.weapon=makeStreetWeapon(guns[1]);u.mark=new V();
   u.beam=new G.Line(new G.BufferGeometry().setFromPoints([new V(),new V()]),trace.material);
   u.beam.visible=u.beam.frustumCulled=false;scene.add(u.weapon.g,u.beam)
  }
  const w=u.weapon,m=u.rig.g,old=u.draw;
  u.draw+=dt;u.recoil*=Math.exp(-dt*15);
  if(old<.76&&u.draw>=.76)u.mark.copy(a.pos).setY(1.27+a.y);
  const target=u.draw<.76?probe.copy(a.pos).setY(1.27+a.y):u.mark;
  const x=target.x-u.foot.x,z=target.z-u.foot.z;
  const up=atan2(target.y-1.48,hypot(x,z));
  // The initial draw is separate from the fire timer. Between shots the
  // elbows absorb recoil without dropping both arms back to the belt.
  const raise=u.sight*u.sight*(3-2*u.sight),low=1-raise;
  rotation.setFromEuler(new G.Euler(-up+.62*low-u.recoil*.134,wrap(atan2(x,z)-m.rotation.y),0,'YXZ'));
  point.set(-.041-.082*low,1.49-.278*low+u.recoil*.032,.553-.206*low-u.recoil*.043);
  u.rig.hold(point,rotation,false,0,u.recoil);
  w.g.visible=true;w.g.scale.copy(m.scale);w.g.position.copy(point);m.localToWorld(w.g.position);
  w.g.quaternion.copy(m.quaternion).multiply(rotation);
  if(u.draw>.62)tell(4,'Move to cover');
  if(u.draw>=1.46&&dt){
   w.muzzle.getWorldPosition(point);u.draw=0;u.recoil=1;
   if(clearFraction(point,u.mark)===1){
    u.flash=.086;
    const attr=u.beam.geometry.attributes.position;
    attr.setXYZ(0,point.x,point.y,point.z);attr.setXYZ(1,u.mark.x,u.mark.y,u.mark.z);attr.needsUpdate=true;
    if(AC&&!muted)burst(3400,.12,.48);
    if(hypot(a.pos.x-target.x,a.pos.z-target.z)<.64&&abs(a.y+1.27-target.y)<.72)injurePlayer(u,17,guard,true)
   }
  }
  w.flash.visible=u.beam.visible=u.flash>0
 }
 // Steer around the player's parked vehicles, including the one just
 // exited. Slide around the nearer bumper instead of crossing the cabin.
 function walkAround(u,dt,speed){
  const f=u.foot;
  for(const c of a.park){
   if(c===a.car||c===a.held||c.pos.y>.6||f.distanceToSquared(c.pos)>16)continue;
   const sx=sin(c.h),sz=cos(c.h),x=f.x-c.pos.x,z=f.z-c.pos.z;
   const radius=.48,half=c.d.L*.5-.13,width=c.d.type==='bike'?.31:c.d.w*.5-.13;
   const along=x*sx+z*sz,across=x*sz-z*sx;
   const h=clamp(along,-half,half),w=clamp(across,-width,width);
   const dx=x-h*sx-w*sz,dz=z-h*sz+w*sx,d=hypot(dx,dz);
   if(d>=radius||d<.0001)continue;
   const nx=dx/d,nz=dz/d;
   f.x+=nx*(radius-d);f.z+=nz*(radius-d);
   if(dt&&speed>.2){
    // Follow the tangent round the bumper instead of getting stuck
    // against its front when approaching lengthwise.
    // Commit to one side until the turn clears. Steering straight
    // towards the player here would keep reversing at the door.
    if(u.obstacle!==c||a.worldT-u.touch>.48){
     u.obstacle=c;
     const side=along*across>0?-1:1;
     u.detour=abs(along)<half?side:-side
    }
    u.touch=a.worldT;
    const progress=(f.x-probe.x)*nz-(f.z-probe.z)*nx;
    const slide=u.detour*min(3.65,speed)*dt-progress;
    f.x+=nz*slide;f.z-=nx*slide
   }
   if(!u.hp)u.h=c.h+(along<0?0:PI)
  }
 }
 function pursue(u,dt,guard){
  const f=u.foot,p=u.officerOn?f:u.pos,d=p.distanceTo(a.pos);
  const saw=u.hp>0&&d<76&&canSee(p,a.pos);
  if(saw&&dt){contact=true;seen=a.worldT;nextLoss=seen+12;incident.copy(a.pos)}
  for(const [i,l] of u.lamps.entries()){
   const active=(Math.floor(a.worldT*7+u.id)%2)===i;
   l.panel.material.color.setHex(active?l.color:0x152840);l.halo.visible=active
  }
  if(u.weapon)u.weapon.g.visible=u.beam.visible=false;
  if(!u.hp){
   u.dead+=dt;animate(u,dt);
   if(u.dead>6){retire(u);nextUnit=max(nextUnit,a.worldT+5)}
   return false
  }
  if(!u.officerOn){driveUnit(u,saw,d,dt);return false}
  const m=u.move;
  u.stagger=max(0,u.stagger-dt);u.flash=max(0,u.flash-dt);
  if(f.distanceTo(u.pos)>28&&d>29&&u.hp)u.returning=true;
  if(d<18&&saw)u.returning=false;
  const target=u.returning?u.pos:incident,gap=f.distanceTo(target),angle=atan2(target.x-f.x,target.z-f.z);
  if(u.returning&&gap<1.85){
   u.returning=u.officerOn=u.rig.g.visible=false;u.nav=0;
   u.car.driver.visible=true;u.drive=0;u.move=fists();return false
  }
  const warn=saw&&!u.returning&&u.order<2.4;
  if(warn){
   u.order+=dt;tell(2,selected?'Holster · B':a.car?'Pull over':'Police · Stop')
  }
  const engage=saw&&!warn&&!u.returning&&!u.stagger&&!a.car;
  const ranged=engage&&selected&&d<27;
  const melee=engage&&!ranged&&d<3.5;
  if(melee){nearFight=true;tell(1,'Guard · K')}
  if(saw&&!a.car&&!selected&&d<15){
   focus=max(focus,.29+.78*clamp((5.6-d)/3.5,0,1));
   if(!lockedLook()&&!a.travel&&!a.turn&&!a.held&&!a.drone&&!a.action&&!orbitDrag&&a.time-(a.manualLook??-9)>1.6){
    if(d<4&&u.id===0)a.heading+=wrap(atan2(f.x-a.pos.x,f.z-a.pos.z)-a.heading)*min(1,dt*6)
   }
  }
  if(!melee){m.kind='';m.p=0}
  if(!ranged)u.draw=u.flash=u.recoil=0;
  u.sight=clamp(u.sight+dt*(ranged?2.65:-5),0,1);
  u.h+=wrap(angle-u.h)*min(dt*(m.kind?1.6:9),1);
  u.wait=max(0,u.wait-dt);
  const guardUp=melee&&!m.kind&&u.wait>.42&&!u.stagger;
  m.block+=clamp((guardUp?1:0)-m.block,-dt*6,dt*8);
  m.ready+=clamp((melee?1:0)-m.ready,-dt*6,dt*7);
  if(melee&&!m.kind&&!u.wait&&d<1.18&&facing(f,u.h,a.pos)>.78&&dt){
   const i=u.combo++%3;beginMove(m,i,[.81,.94,1.1][i])
  }
  if(m.kind){
   if(m.p<.54)tell(5,m.kind==='kick'?'Kick · guard':'Punch · guard');
   const heavy=m.kind==='kick';
   if(advanceMove(m,dt)){
    u.wait=1.48+u.id*.17;
    if(saw&&facing(f,u.h,a.pos)>.61&&d<(heavy?1.74:1.48)&&a.y<.82)injurePlayer(u,heavy?25:18,guard)
   }
  }
  const stop=u.returning?1.62:warn?5:a.car?2.46:ranged?8:melee?.935:.65;
  const forward=u.stagger||m.kind?0:clamp((gap-stop)*3,melee?-.94:0,warn?1.6:3.92+stars*.24);
  const circle=(melee&&!m.kind&&d<1.83||ranged&&d<10)?sin(a.worldT*2.1+u.id*3)*.68:0;
  const dx=forward*sin(angle)+circle*cos(angle),dz=forward*cos(angle)-circle*sin(angle);
  u.pose=warn&&!u.stagger?'stop':'';
  probe.copy(f);
  if(dt&&!u.stagger&&!arrest){
   f.x+=dx*dt;f.z+=dz*dt;
   for(const v of units)if(v!==u&&v.active&&v.officerOn&&v.hp){
    const separation=f.distanceTo(v.foot);
    if(separation<.79)f.addScaledVector(point.subVectors(f,v.foot),min(1,dt*5)*(.79-separation)/max(separation,.01))
   }
   walkAround(u,dt,hypot(dx,dz));
   if(resolve(f,.34)&&probe.distanceToSquared(f)<(dx*dx+dz*dz)*dt*dt*.15){
    f.x+=cos(angle)*dt*2;f.z-=sin(angle)*dt*2;resolve(f,.34)
   }
   u.speed=probe.distanceTo(f)/dt;u.lateral=circle/max(.1,hypot(dx,dz));u.back=forward<0
  }else if(u.stagger)u.speed=0;
  if(a.car&&abs(a.car.v)>5&&f.distanceTo(a.pos)<1.88&&dt){injure(u,140);a.car.v*=.77}
  animate(u,dt);
  if(ranged&&u.hp&&!arrest)coverUnit(u,dt,guard);
  return u.hp>0&&saw&&!warn&&a.car&&d<3.08&&abs(a.car.v)<1
 }
 function detain(){
  closeTalk();
  a.board?.cancel();a.evade=null;arrest=3.5;grip=0;equip(0);resetKeys();if(a.car)a.car.v=0;
  a.action=null;a.travel=a.turn=a.sideSpeed=0;a.drone=0;
  for(const u of units)if(u.weapon)u.weapon.g.visible=u.beam.visible=false
 }
 function release(){
  if(a.car){a.car.m.originalCrew?.look(true,0);setDriver(a.car,false);resetDriver(a.car);a.car=null}
  a.held=a.action=null;a.flying=[];a.pov=false;
  a.travel=a.y=a.vy=a.stun=a.orbit=a.freeze=a.guard=a.speed=a.ult=a.drone=0;
  a.avatar.g.visible=true;a.pos.set(11.12,0,103);a.heading=PI;city.recall(a,true);
  start(a)
 }
 function police(dt,guard){
  nearFight=false;focus=0;let close=false,nearest=Infinity;
  const count=stars?1+Math.floor((stars-1)/2):0;
  for(let i=0;i<count;i++){
   let u=units[i];
   if(u?.active&&!u.officerOn&&u.pos.distanceTo(incident)>335&&u.pos.distanceTo(a.pos)>235)retire(u);
   if(!u?.active){
    if(!dt||a.worldT<nextUnit)continue;
    if(!u)u=newPatrol(i);
    dispatch(u);if(!u.active)continue
   }
   if(pursue(u,dt,guard))close=true;
   if(arrest)return;
   nearest=min(nearest,u.pos.distanceTo(a.pos))
  }
  for(const u of units)if(u.id>=count&&u.active)retire(u);
  framing+=(focus-framing)*(1-Math.exp(-dt*(focus>framing?5.2:2.6)));
  // Standing near an officer never fills this meter. A stationary vehicle
  // can be detained only after the officer walks up and issues the order.
  grip=clamp(grip+dt*(close&&!guard?1:-2.1),0,3.25);
  if(grip>=3.25){detain();return}
  if(stars&&a.worldT>nextLoss){
   stars--;nextLoss=a.worldT+4;
   if(!stars){for(const u of units)retire(u);toast('Pursuit ended')}
  }
  if(dt&&AC&&!muted&&nearest<82&&(siren-=dt)<=0){
   const amp=.067*(1-nearest/82);tone(695,.38,'sine',amp);tone(980,.38,'sine',amp,.34);siren=.73
  }
 }
 const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
 const hide=(id,value)=>$(id).classList.toggle('hide',!!value);
 // Local session controls are bound only for a verified launch. They are
 // suspended for the map, all menus, other modes and the arrest sequence.
 let flags=0,entry='',deadline=0;
 function clearPursuit(){
  stars=grip=seen=nextLoss=siren=0;resetFight();
  for(const u of units)retire(u);
  for(const p of people)p.call=false
 }
 const live=()=>a&&a===roam&&!a.map&&!arrest&&mode==='roam'&&!document.hidden;
 function apply(index){
  if(!live())return;
  switch(index){
   case 0:flags^=1;if(flags&1)clearPursuit();break;
   case 1:
    flags^=2;
    if(flags&2){reload=0;rounds=guns.map(g=>g?.size||0)}
    break;
   case 2:flags^=4;break;
   case 3:flags^=8;break;
   case 4:flags&=~1;report(5);break;
   case 5:flags^=16;break;
   case 6:if(!a.car&&!a.held)city.showMap(a,true);break;
   case 7:flags=0;clearPursuit();break
  }
 }
 azureLaunch.then(bindings=>{
  if(!bindings)return;
  const cancel=()=>{entry='';deadline=0};
  addEventListener('blur',cancel);
  addEventListener('keydown',e=>{
   if(!live()||e.altKey||e.metaKey||e.ctrlKey||e.isComposing){cancel();return}
   const now=performance.now();
   if(e.code!=='Slash'&&now>deadline){cancel();return}
   e.stopImmediatePropagation();e.preventDefault();
   if(e.repeat)return;
   if(e.code==='Slash'){entry='';deadline=now+4000;resetKeys();return}
   if(e.key==='Shift')return;
   if(!/^Key[A-Z]$/.test(e.code)){cancel();return}
   entry+=e.code.slice(-1);
   if(entry.length===4){const i=bindings.indexOf(entry);cancel();apply(i)}
  },true);
  [...$('crewKeys').children].forEach((button,i)=>{
   let start=0,y=0,id=null,skip=false;
   button.addEventListener('pointerdown',e=>{
    skip=false;if(!live()||e.button!==0)return;
    id=e.pointerId;y=e.clientY;start=performance.now();button.setPointerCapture(id)
   });
   button.addEventListener('pointercancel',()=>{id=null;skip=false});
   button.addEventListener('contextmenu',e=>{if(live())e.preventDefault()});
   button.addEventListener('pointerup',e=>{
    if(e.pointerId!==id)return;
    id=null;
    const down=e.clientY-y>35;
    if(!live()||(!down&&performance.now()-start<650))return;
    skip=true;e.preventDefault();cancel();apply(i+(down?4:0))
   });
   button.addEventListener('click',e=>{
    if(skip&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}
    skip=false
   },true)
  })
 });
 function equip(n){
  if(n&&!guns[n].g){
   const w=guns[n];Object.assign(w,makeStreetWeapon(w));scene.add(w.g);w.g.visible=false
  }
  if(selected)guns[selected].g.visible=false;
  selected=n;zoom=pressed=false;pitch=kick=delay=reload=hit=0;
  if(n){a.orbit=0;a.lookPitch=0}
  if(n&&!rounds[n])reload=guns[n].time;
  keys.KeyJ=0;trace.visible=false;hide('glassSight',true)
 }
 function armed(){return !!(selected&&!a.car&&!a.held&&!a.drone&&!a.action&&!arrest)}
 function key(k){
  if(arrest){resetKeys();return true}
  if(respond(k))return true;
  if(k==='KeyH'&&stars){detain();return true}
  if(a.board||a.evade)return true;
  if(k==='KeyV'&&!selected&&!a.car&&!a.held&&!a.drone){
   if(!a.action&&!a.y&&!a.stun&&a.time>=a.dodgeAt&&(!player.kind||player.p>.66)){
    const side=keys.KeyA||keys.ArrowLeft?1:keys.KeyD||keys.ArrowRight?-1:-(a.lastDodge||1);
    a.evade={side,p:0};a.lastDodge=side;a.dodgeAt=a.time+.92;
    a.travel=a.sideSpeed=a.turn=queued=0;player.kind=''
   }
   return true
  }
  if(a.car||a.held||a.drone)return false;
  if(k==='KeyG'){equip((selected+1)%guns.length);return true}
  if(!selected&&k==='KeyJ'){queued=.24;return true}
  if(!selected)return false;
  if(k==='KeyB')equip(0);
  else if(k==='KeyT'&&!reload&&rounds[selected]<guns[selected].size)reload=guns[selected].time;
  else if(k==='KeyZ')zoom=!zoom;
  else if(k==='KeyJ')pressed=true;
  else return false;
  return true
 }
 function aimDrag(dx,dy){
  const sensitivity=(zoom?(guns[selected]?.kind==='scope'?.42:.88):1.87)/innerHeight;
  a.heading-=dx*sensitivity;pitch=clamp(pitch-dy*sensitivity,-.53,.64);a.orbit=0
 }
 function start(player){
  closeTalk();
  flags=deadline=0;entry='';
  a=player;stars=arrest=grip=seen=nextLoss=siren=0;lastShot=-100;resetFight();a.lookPitch=a.sideSpeed=a.dodgeAt=a.counterUntil=0;a.evade=null;a.manualLook=-9;
  rounds=guns.map(g=>g?.size||0);equip(0);
  for(const u of units)retire(u);
  for(const r of pool)r.g.visible=false;
  for(const p of people){p.rig=null;resetPerson(p)}
  for(const v of traffic)v.alarm=v.stopUntil=v.damage=0;
  crowd(0);hide('street',false);hide('detained',true);hud()
 }
 function exit(){
  closeTalk();
  flags=deadline=0;entry='';
  equip(0);hide('street',true);$('roam').classList.remove('engaged');
  for(const u of units)retire(u);
  for(const r of pool)r.g.visible=false;
  a=null
 }
 function tick(dt,frozen,guard){
  if(arrest){
   for(const u of units)if(u.active&&u.officerOn){
    u.speed=0;u.pose='';u.move.kind='';u.move.p=0;
    u.move.ready=max(0,u.move.ready-3*dt);u.move.block=0;
    if(!u.hp)u.dead+=dt;
    animate(u,dt)
   }
   arrest-=dt;if(arrest<=0)release();
   else if(arrest<2.35)hide('detained',false);
   return
  }
  if(a.car||a.board||a.held||a.drone){if(selected)equip(0)}
  if(gn&&!a.car){
   to(gn.gain,muted?0:(selected||stars?.53:0));
   for(const ch of [SF.eg,SF.wg,SF.bg,SF.tg,SF.rg,SF.cg])to(ch.gain,0)
  }
  crowd(frozen?0:dt);police(frozen?0:dt,guard);conversation()
 }
 function hud(){
  const weapon=guns[selected],active=armed(),waiting=a.worldT<callAt;
  const search=!waiting&&a.worldT-seen>2&&(contact||nextLoss-a.worldT<11);
  $('dodgeHand').disabled=a.time<a.dodgeAt;
  hide('fists',!!selected);$('guardHand').classList.toggle('lit',player.block>.4);
  hide('vitality',arrest||!stars&&health>=100);
  set('healthValue',String(Math.ceil(health)));$('healthBar').style.width=health+'%';
  $('vitality').classList.toggle('hurt',grace>.8);
  hide('glassSight',!(active&&zoom&&weapon.kind==='scope'&&!reload));
  hide('wanted',!stars||arrest);hide('armRack',a.car||a.held||a.drone||arrest);
  hide('fireControls',!selected);hide('cross',!active);hide('giveUp',!stars||arrest);
  $('roam').classList.toggle('engaged',!!(selected||stars));
  if(stars){
   set('starCount','★'.repeat(stars)+'☆'.repeat(5-stars));
   const status=waiting?'Reported · '+Math.ceil(callAt-a.worldT)+'s':
    grip>0?'Arresting':notice|| (search?'Searching · '+Math.ceil(max(0,nextLoss-a.worldT))+'s':contact?'In pursuit':'En route');
   set('patrolState',status);
   $('wanted').classList.toggle('lost',search);$('arrestFill').style.width=grip/3.25*100+'%'
  }
  set('drawGun',selected?weapon.name+' · G':'G · Weapons');
  if(selected){
   set('magCount',reload?'Reloading':rounds[selected]+' / '+weapon.size);
   $('zoomAim').classList.toggle('lit',zoom)
  }
 }
 const origin=new V(),direction=new V(),scatter=[],fanTip=new V(),fanDir=new V();
 function acquire(weapon,scoped){
  const dir=probe.set(sin(a.heading)*cos(pitch),sin(pitch),cos(a.heading)*cos(pitch));
  eye.copy(a.pos);eye.y+=1.49+a.y;
  let target=null,best=Infinity;
  scatter.length=0;
  aim.copy(eye).addScaledVector(dir,weapon.range);
  function consider(who,p,height,radius,type){
   const x=p.x-eye.x,y=height-eye.y,z=p.z-eye.z,f=x*dir.x+y*dir.y+z*dir.z;
   if(f<.55||f>weapon.range)return;
   const r=hypot(x-dir.x*f,y-dir.y*f,z-dir.z*f);
   const spread=weapon.kind==='scatter'?.146:scoped?.022:zoom?.077:.097;
   const threshold=radius+min(weapon.kind==='scatter'?4:2.1,spread*f);
   if(r>threshold)return;
   const score=r/threshold+f*.019+(type==='vehicle'?.52:0);
   if(score>=best&&weapon.kind!=='scatter')return;
   subject.copy(p).setY(height);
   if(clearFraction(eye,subject)<1)return;
   if(weapon.kind==='scatter')scatter.push({who,type,f,r,threshold,at:subject.clone()});
   if(score>=best)return;
   best=score;target={who,type};aim.copy(subject)
  }
  for(const p of city.gangs.active)if(p.hp>0)consider(p,p.pos,1.29,.46,'person');
  for(const p of nearby)if(p.hp>0)consider(p,p.pos,p.pose==='cover'?.86:1.29,.46,'person');
  for(const u of units)if(u.active){
   if(u.officerOn&&u.hp>0)consider(u,u.foot,1.29,.46,'person');
   consider(u,u.pos,.94,.84,'patrol')
  }
  for(const v of traffic)if(v.placed&&!v.racer?.fall&&v.pos.distanceToSquared(a.pos)<(low?114:mobileMode?166:242)**2)
   consider(v,v.pos,v.kind===2?1.15:.88,v.kind===2?.4:.76,'vehicle');
  if(!target)aim.lerpVectors(eye,aim,clearFraction(eye,aim));
  return target
 }
 function impact({who,type},power,at){
  hit=.19;
  if(type==='person')injure(who,power);
  else{
   sparks(at.x,at.z,at.y-.6);
   if(type==='patrol'){
    if(who.hits++%5===0){report(1);who.drive*=.92}
   }else{
    who.damage+=power;who.stopUntil=a.worldT+(who.damage>=100?8:.68);
    if(who.damage>=100){who.damage=0;report(1)}
   }
  }
 }
 function fire(weapon,target){
  city.palace.life.reportDanger(a);
  const wide=weapon.kind==='scatter';
  weapon.muzzle.getWorldPosition(origin);
  const fraction=clearFraction(origin,aim),blocked=clearFraction(eye,origin)<1;
  if(blocked){target=null;aim.copy(origin)}
  else if(fraction<1){target=null;aim.lerpVectors(origin,aim,fraction)}
  delay=weapon.interval;kick=weapon.k;
  if(!(flags&2))rounds[selected]--;
  if(!rounds[selected])reload=weapon.time;
  const pos=trace.geometry.attributes.position,count=wide&&!blocked?8:1;
  for(let i=0;i<count;i++){
   const angle=i*PI*2/7;
   if(i){
    fanDir.set(sin(a.heading)*cos(pitch)-cos(a.heading)*cos(angle)*.128,sin(pitch)+sin(angle)*.112,
      cos(a.heading)*cos(pitch)+sin(a.heading)*cos(angle)*.128);
    fanTip.copy(eye).addScaledVector(fanDir,weapon.range);
    fanTip.lerpVectors(origin,fanTip,clearFraction(origin,fanTip))
   }else fanTip.copy(aim);
   pos.setXYZ(2*i,origin.x,origin.y,origin.z);pos.setXYZ(2*i+1,fanTip.x,fanTip.y,fanTip.z)
  }
  trace.geometry.setDrawRange(0,count*2);pos.needsUpdate=true;
  trace.visible=weapon.flash.visible=true;
  if(AC&&!muted){
   burst(weapon.voice,.09+.043*weapon.k,.83);burst(490,.25*weapon.k,1.32);tone(112/weapon.k,.17,'triangle',.45);
   if(wide||weapon.kind==='scope'){burst(2750,.11,.31,.24);burst(1800,.085,.35,.42)}
  }
  report(!stars||a.time-lastShot>3?1:0);lastShot=a.time;alarm();
  if(wide&&!blocked){
   for(const q of scatter)if(clearFraction(origin,q.at)===1){
    const power=weapon.power*(1-.56*q.f/weapon.range)*(1-.27*q.r/q.threshold);
    impact(q,Math.round(power),q.at)
   }
  }else if(target)impact(target,weapon.power,aim);
  if(!target&&aim.distanceTo(eye)<weapon.range-.1)sparks(aim.x,aim.z,aim.y-.6)
 }
 function view(dt){
  trace.visible=false;delay=max(0,delay-dt);kick*=Math.exp(-dt*17);hit=max(0,hit-dt);
  if(!armed()){
   if(selected)guns[selected].g.visible=false;
   pressed=false;hud();return
  }
  const weapon=guns[selected],{long,kind}=weapon;
  if(reload){
   reload=max(0,reload-dt);if(!reload){rounds[selected]=weapon.size;if(AC&&!muted)burst(2100,.08,.25)}
  }
  const scoped=kind==='scope'&&zoom&&!reload;
  const lift=sin(PI*reload/weapon.time),target=acquire(weapon,scoped),g=weapon.g;
  const stroke=kind==='scatter'?.073*sin(PI*clamp((weapon.interval-delay-.14)/.38,0,1)):0;
  if(target?.type==='person'&&!target.who.officer&&target.who.d2<21**2&&!a.freeze&&!a.ult){
   const p=target.who;
   if((a.pos.x-p.pos.x)*sin(p.h)+(a.pos.z-p.pos.z)*cos(p.h)>0)p.watch+=2*dt
  }
  direction.subVectors(aim,eye);
  const yaw=wrap(atan2(direction.x,direction.z)-a.heading),up=atan2(direction.y,hypot(direction.x,direction.z));
  rotation.setFromEuler(new G.Euler(-up+lift*.66-kick*.125,yaw+lift*.32,lift*.75,'YXZ'));
  point.set(-.189,1.469+a.y/a.avatar.g.scale.y-.21*lift+kick*.023+.006*sin(a.time*2.1),(long?.306:.438)-lift*.092-kick*.042);
  a.avatar.hold(point,rotation,long,lift,kick,stroke);
  g.visible=true;g.scale.copy(a.avatar.g.scale);g.position.copy(point);a.avatar.g.localToWorld(g.position);
  g.quaternion.copy(a.avatar.g.quaternion).multiply(rotation);
  weapon.upper.position.z=-kick*(kind==='pistol'?.024:.006);
  if(kind==='wheel'){
   weapon.mag.position.x=.081*lift;
   weapon.mag.rotation.z=(weapon.size-rounds[selected]-kick/weapon.k)*PI/3
  }else weapon.mag.position.y=(kind==='scatter'?.023:0)-lift*lift*.128;
  weapon.pump.position.z=-stroke;weapon.flash.visible=false;
  weapon.support.position.set(0,-.128*lift,-(long?.065:.025)*lift-stroke);
  const fw=direction.set(sin(a.heading),0,cos(a.heading));
  const offset=zoom?(long?.388:.495):.77,behind=zoom?.47:1.52;
  const height=(zoom?(long?1.792:1.735):1.88)*a.avatar.g.scale.y;
  C.position.copy(a.pos).addScaledVector(fw,-behind);
  C.position.x-=fw.z*offset;C.position.z+=fw.x*offset;
  C.position.y+=height+a.y-sin(pitch)*behind;
  city.camera(a);
  C.lookAt(a.pos.x+fw.x*15,1.43+a.y+Math.tan(pitch+kick*.019)*15,a.pos.z+fw.z*15);
  if(scoped){
   C.position.copy(eye);
   C.lookAt(a.pos.x+fw.x*15,eye.y+Math.tan(pitch+kick*.018)*15,a.pos.z+fw.z*15);
   a.avatar.g.visible=g.visible=false
  }
  C.fov=scoped?15:zoom?39:53;C.updateProjectionMatrix();C.updateMatrixWorld(true);
  if((pressed||weapon.auto&&keys.KeyJ)&&!delay&&!reload&&rounds[selected])fire(weapon,target);
  pressed=false;
  const cross=$('cross'),pos=probe.copy(aim).project(C);
  cross.style.left=clamp(50+pos.x*50,5,95)+'%';cross.style.top=clamp(50-pos.y*50,5,95)+'%';
  cross.classList.toggle('wideAim',kind==='scatter');
  cross.classList.toggle('precision',scoped);
  cross.classList.toggle('hot',!!target);cross.classList.toggle('hit',hit>0);
  hud()
 }
 return {canSee,clash:impactSound,rivalStrike(p,power,guard){
   injurePlayer({foot:p.pos,h:p.h},power,guard)
  },takePatrol(u){retire(u);return u.trim.clone()},theft(level){alarm();report(level)},
  restore(amount){health=min(100,health+amount)},settleFine:clearPursuit,units,people,start,exit,tick,view,prepare,armed,aimDrag,key,
  get framing(){return framing},get duel(){return player},get health(){return health},get surrender(){return arrest?clamp((3.5-arrest)/.69,0,1):0},
  get rush(){return !!(flags&4)},get stopped(){return !!(flags&8)},get leap(){return !!(flags&16)},get stars(){return stars},get selected(){return selected},
  get detained(){return arrest>0},get ammo(){return rounds[selected]},bikeShot(){alarm();report(2)}}
}
