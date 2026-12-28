// Ambient road users are separate from competitors. They use the track spline
// and never enter lap scoring, contact physics, combat or network simulation.
function createChillDrive(target=S,visualsOnly=false){
 const V=THREE.Vector3,random=mulb(2904),roadUsers=[],lanes=[],layer=new THREE.Group();
 layer.name=visualsOnly?'Port Azure traffic':'Chill traffic';target.add(layer);
 const count=low?12:mobileMode?15:20;
 const paints=[0xd5e5f0,0xa6bbc0,0x182435,0xd63639,0x235cc0,0x808c98,0x178378,0x553690,0xf1a628,0xe5e3d5];
 const root=new THREE.Object3D(),part=new THREE.Object3D();
 const common=new THREE.MeshStandardMaterial({roughness:.31,metalness:.42,vertexColors:true,envMapIntensity:1.45});
 const body=new THREE.MeshStandardMaterial({roughness:.2,metalness:.54,envMapIntensity:1.66});
 const emit=new THREE.MeshBasicMaterial({toneMapped:false,vertexColors:true});
 const layers=[];
 // Bake the rigid parts and lamps into a few instanced draws for the whole city.
 function model(kind){
  const bike=kind===2,van=kind===1,paint=[],trim=[],lights=[];
  const dark=0x11151c,black=0x0e1117,steel=0x808a96,glass=0x162b3f;
  function add(list,geo,x=0,y=0,z=0,hex=0xffffff){
   list.push([geo.translate(x,y,z),new THREE.Color(hex).convertSRGBToLinear()])
  }
  function box(list,x,y,z,w,h,l,c){
   add(list,new THREE.BoxGeometry(w,h,l),x,y,z,c)
  }
  function oval(list,x,y,z,a,b,c,col){
   add(list,new THREE.SphereGeometry(1,12,8).scale(a,b,c),x,y,z,col)
  }
  function rod(list,pts,r,c){
   const [u,v]=pts.map(p=>new V(...p)),dir=v.clone().sub(u),mid=u.clone().lerp(v,.5);
   add(list,new THREE.CylinderGeometry(r,r,dir.length(),9).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))),mid.x,mid.y,mid.z,c)
  }
  // Cross sections follow the belt line, windshield and roof.
  function shell(list,rows,colour){
   const pos=[],faces=[];
   for(const [z,l,h,w,t] of rows){
    for(const [x,y] of [[-w*.91,l],[-w,l+(h-l)*.33],[-w*.985,l+(h-l)*.77],[-t,h-.045],[-t*.8,h],[t*.8,h],[t,h-.045],[w*.985,l+(h-l)*.77],[w,l+(h-l)*.33],[w*.91,l]])pos.push(x,y,z)
   }
   for(let k=1;k<rows.length;k++)for(let j=0;j<10;j++){
    let a=(k-1)*10+j,b=(k-1)*10+(j+1)%10;
    faces.push(a,a+10,b,b,a+10,b+10)
   }
   const n=pos.length/3-10;
   for(let j=1;j<9;j++)faces.push(0,j,j+1,n,n+j+1,n+j);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(faces);g.computeVertexNormals();add(list,g,0,0,0,colour)
  }
  if(!bike){
   const h=van?1.02:.84,w=van?.987:.951;
   shell(paint,[[-2.21,.35,h-.09,w*.87,w*.8],[-2.06,.215,h,w,w*.91],[-1.28,.2,h+.026,w,w*.89],[.58,.2,h,w*.98,w*.87],[1.44,.195,h-.05,w,w*.91],[2.01,.22,h-.173,w*.96,w*.88],[2.22,.264,h-.27,w*.8,w*.73]]);
   shell(trim,van?[[-2.03,.88,1.01,.88,.82],[-1.76,.91,1.64,.898,.725],[.42,.88,1.65,.895,.718],[1.27,.85,.99,.87,.75]]:[[-1.68,.76,.86,.82,.76],[-.72,.76,1.318,.839,.63],[.18,.76,1.33,.835,.64],[1.22,.735,.85,.838,.76]],glass);
   if(van){
    box(paint,0,1.651,-.68,1.403,.052,2.22);
    box(trim,0,.92,-2.16,1.74,.157,.115,dark)
   }else box(paint,0,1.321,-.269,1.21,.046,.938);
   box(trim,0,.345,-2.206,1.59,.19,.1,dark);
   box(trim,0,h-.164,-2.211,1.61,.12,.057,dark);
   box(trim,0,.455,-2.26,.395,.118,.024,0xdfddd2);
   box(lights,0,h-.158,-2.25,1.505,.024,.016,0xfc0926);
   box(trim,0,.327,2.204,1.32,.111,.04,dark);
   for(const side of [-1,1]){
    box(lights,side*.593,h-.158,-2.249,.409,.055,.023,0xff1436);
    box(lights,side*.593,h-.361,2.218,.357,.062,.08,0xb4f1ff);
    box(trim,side*w,.245,-.044,.058,.089,3.018,dark);
    oval(paint,side*1.01,h+.085,.598,.114,.066,.108);
    rod(trim,[[side*.851,h,.87],[side*.652,van?1.64:1.322,van?.42:.18]],.031,dark);
    rod(trim,[[side*.83,h,-.375],[side*.67,van?1.64:1.31,-.44]],.05,dark);
    for(const z of [-1.42,1.416]){
     const r=van?.384:.351;
     add(trim,new THREE.CylinderGeometry(r,r,.273,20).rotateZ(Math.PI/2),side*(w-.104),r,z,black);
     add(trim,new THREE.CylinderGeometry(r*.653,r*.653,.285,16).rotateZ(Math.PI/2),side*(w-.104),r,z,steel);
     add(trim,new THREE.CylinderGeometry(r*.379,r*.379,.292,12).rotateZ(Math.PI/2),side*(w-.104),r,z,dark)
    }
   }
  }else{
   // A compact silhouette for passing riders. Retain the same three
   // instanced draws per traffic class, including the lights.
   for(const z of [-.827,.835]){
    const rear=z<0;
    add(trim,new THREE.TorusGeometry(.275,.088,7,22).scale(1,1,rear?1.34:.93).rotateY(Math.PI/2),0,.37,z,black);
    add(trim,new THREE.CylinderGeometry(.133,.133,.105,16).rotateZ(Math.PI/2),0,.37,z,steel);
    for(let a=0;a<4;a++)add(trim,new THREE.BoxGeometry(.074,.468,.024).rotateX(a*Math.PI/4),0,.37,z,dark)
   }
   shell(trim,[[-.54,.42,.71,.15,.11],[-.182,.256,.91,.204,.17],[.191,.244,.941,.23,.204],[.397,.42,.89,.196,.177]],dark);
   shell(paint,[[-.278,.301,.428,.171,.159],[.177,.24,.68,.264,.245],[.401,.446,.954,.302,.272],[.511,.763,1.02,.23,.21]]);
   shell(paint,[[-.971,1.001,1.091,.086,.068],[-.744,.93,1.080,.164,.141],[-.382,.792,.938,.148,.128],[-.127,.729,.887,.175,.15]]);
   shell(trim,[[-.704,.968,1.034,.166,.14],[-.505,.905,.967,.177,.155],[-.173,.868,.958,.144,.131]],black);
   shell(paint,[[-.29,.802,.976,.106,.09],[-.061,.816,1.138,.183,.15],[.154,.861,1.171,.211,.141],[.394,.881,1.024,.154,.091]]);
   shell(paint,[[.17,.766,.922,.23,.206],[.41,.809,1.03,.307,.257],[.72,.866,1.103,.297,.236],[.961,.938,1.028,.194,.12],[1.056,.965,1.013,.083,.065]]);
   shell(trim,[[.5,1.022,1.296,.165,.079],[.753,1.029,1.223,.166,.115],[.954,1.005,1.074,.097,.068]],glass);
   shell(trim,[[-.562,.944,1.136,.156,.124],[-.346,.964,1.212,.174,.126],[-.107,1.097,1.373,.198,.128],[.082,1.191,1.389,.154,.118]],dark);
   oval(paint,0,1.476,.146,.148,.159,.173);
   oval(trim,0,1.492,.201,.153,.079,.142,glass);
   for(const side of [-1,1]){
    rod(trim,[[side*.102,.37,.835],[side*.115,1.132,.51]],.034,0xb59765);
    rod(trim,[[side*.115,.372,-.818],[side*.156,.509,-.17]],.05,steel);
    rod(trim,[[side*.155,1.294,-.028],[side*.31,1.063,.104]],.081,dark);
    oval(paint,side*.194,1.285,-.032,.084,.09,.098);
    rod(trim,[[side*.308,1.058,.106],[side*.293,1.173,.349]],.064,dark);
    rod(trim,[[side*.093,1.018,-.354],[side*.278,.753,.013]],.107,dark);
    rod(trim,[[side*.278,.753,.013],[side*.263,.496,-.299]],.079,dark);
    oval(trim,side*.262,.497,-.25,.066,.069,.124,black);
    rod(trim,[[side*.186,.313,-.327],[side*.235,.496,-.721]],.065,steel);
    rod(trim,[[side*.236,.493,-.715],[side*.24,.507,-.744]],.061,black);
    rod(lights,[[side*.03,.979,1.062],[side*.223,1.007,.95]],.018,0xc0faff);
    rod(lights,[[0,1.023,-.982],[side*.101,1.057,-.968]],.02,0xff1b39)
   }
  }
  const pieces=[];
  for(const [list,material] of [[paint,body],[trim,common],[lights,emit]]){
   const pos=[],nor=[],col=[],ix=[];
   for(const [g,colour] of list){
    const offset=pos.length/3,a=g.attributes;
    for(let k=0;k<a.position.count;k++){
     pos.push(a.position.getX(k),a.position.getY(k),a.position.getZ(k));
     nor.push(a.normal.getX(k),a.normal.getY(k),a.normal.getZ(k));
     if(material!==body)col.push(colour.r,colour.g,colour.b)
    }
    if(g.index)for(const id of g.index.array)ix.push(id+offset);
    else for(let j=0;j<a.position.count;j++)ix.push(j+offset);
    g.dispose()
   }
   const geo=new THREE.BufferGeometry();geo.setIndex(ix);
   for(const [key,data] of [['position',pos],['normal',nor],['color',col]])if(data.length)geo.setAttribute(key,new THREE.Float32BufferAttribute(data,3));
   const o=new THREE.InstancedMesh(geo,material,4*count);
   o.frustumCulled=false;o.receiveShadow=true;o.castShadow=material!==emit&&ultra&&!mobileMode;
   if(material===body)o.setColorAt(0,new THREE.Color());
   pieces.push(o);layers.push(o);layer.add(o)
  }
  return pieces
 }
 const models=[model(0),model(1),model(2)];
 const ovalMap=cv(128,128,(ctx,w,h)=>{
  const g=ctx.createRadialGradient(64,64,2,64,64,63);
  g.addColorStop(0,'rgba(255,255,255,.88)');g.addColorStop(.44,'rgba(255,255,255,.38)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 });
 function decal(color,opacity,additive){
  const o=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({
   color,map:ovalMap,opacity,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
   polygonOffset:true,polygonOffsetFactor:-1
  }),4*count);
  o.frustumCulled=false;layers.push(o);layer.add(o);return o
 }
 const shadow=decal(0x000000,.95,false),front=decal(0x92d7ff,future?.56:.21,true),rear=decal(0xff153e,future?.55:.16,true);
 // One batch for the light scattered around all visible traffic lamps. Feed
 // the facing direction to the shader so each lamp fades from the side.
 const glints=future?new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 offset;varying vec3 tint;
   void main(){
    vec4 center=viewMatrix*instanceMatrix[3];
    vec3 facing=normalize(mat3(viewMatrix)*instanceMatrix[2].xyz);
    float intensity=smoothstep(.28,.87,dot(facing,-normalize(center.xyz)));
    tint=instanceColor*intensity;
    offset=position.xy*2.;
    center.xy+=position.xy*vec2(2.6,1.76);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`varying vec2 offset;varying vec3 tint;
   void main(){
    float r=length(offset);
    float mist=.31*exp(-r*5.)+.63*exp(-r*25.);
    float line=.29*exp(-abs(offset.y)*42.-abs(offset.x)*3.);
    gl_FragColor=vec4(tint*(mist+line)*(1.-smoothstep(.66,1.,r)),1.);
   }`
 }),16*count):null;
 const tailGlow=new THREE.Color(1,.018,.038),headGlow=new THREE.Color(.6,.83,1);
 if(glints){glints.frustumCulled=false;glints.setColorAt(0,headGlow);layers.push(glints);layer.add(glints)}
 // Port Azure shares only the vehicle meshes. Its street graph owns motion.
 if(visualsOnly)return {
  begin(){for(const m of layers)m.count=0},
  vehicle(c,d2){if(shadow.count<4*count)draw(c,d2)},
  finish(){for(const m of layers){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
 };
 const button=$('cruise'),trip=$('tripKm'),district=$('district');
 let pilot=false,distance=0,elapsed=0,near,nearest=Infinity,hold=-5.9,zone='';
 const stations=['Ion Plaza','Tideway','Prism Underpass','Orbital Line','Skyline Drive','Canal Gardens'];
 const placeName=k=>!future?routeName:stations[k<52||k>567?0:k<188?1:k<254?2:k<358?3:k<463?4:5];
 for(let lane=0;lane<4;lane++){
  const dir=lane<2?1:-1,offset=(lane-1.5)*4.04,users=[];
  for(let j=0;j<count;j++){
   const kind=(j+lane)%3===1?2:(j+2*lane)%4===2?1:0;
   const initial=(LEN-5*SP+([25,13,38,64][lane]+(j?j*LEN/count+(random()-.5)*LEN*.41/count:0)))%LEN;
   const speed=(lane===1||lane===2?18:13)+random()*4;
   const car={dir,offset,kind,initial,speed,lane,tint:new THREE.Color(paints[random()*paints.length|0]).convertSRGBToLinear(),
     pos:new V(),v:speed,s:initial,phase:random()*6.28,lat:offset};
   users.push(car);roadUsers.push(car)
  }
  lanes.push(users)
 }
 const ahead=(s,t,dir)=>((t-s)*dir+LEN)%LEN;
 const ring=(s,t)=>((t-s+LEN*1.5)%LEN)-LEN*.5;
 const projected=p=>(p.idx*SP+(p.pos.x-P[p.idx].x)*T[p.idx].x+(p.pos.z-P[p.idx].z)*T[p.idx].z+LEN)%LEN;
 function locate(c){
  const q=c.s/SP,i=Math.floor(q)%N,j=(i+1)%N,f=q-Math.floor(q);
  c.pos.copy(P[i]).lerp(P[j],f);
  const yaw=HD[i]+wrap(HD[j]-HD[i])*f;
  c.pos.x-=Math.cos(yaw)*c.lat;c.pos.z+=Math.sin(yaw)*c.lat;
  c.h=yaw+(c.dir<0?Math.PI:0)-Math.atan2(c.sideSpeed*c.dir,Math.max(8,c.v));
  c.pitch=-Math.atan((P[j].y-P[i].y)/SP)*c.dir;
  if(MAP_ID==='desert'&&i>=jumpStart&&i<jumpStart+3)c.pos.y+=Math.sin((q-jumpStart)*Math.PI/3)*1.21;
  c.pos.y+=.035;
  const bend=wrap(HD[(i+2)%N]-HD[(i+N-2)%N])/(4*SP);
  c.lean=c.kind===2?-clamp(bend*c.v*c.v*.05,-.39,.39)*c.dir:0
 }
 function draw(c,d2){
  if(d2>(low?128:mobileMode?182:288)**2)return;
  root.position.copy(c.pos);root.rotation.set(c.pitch,c.h,c.lean,'YXZ');root.updateMatrix();
  const pieces=models[c.kind],n=pieces[0].count;
  for(const m of pieces)m.setMatrixAt(m.count++,root.matrix);
  pieces[0].setColorAt(n,c.tint);
  if(glints){
   const bike=c.kind===2,base=c.kind===1?1.02:.84;
   for(let i=0;i<(bike?2:4);i++){
    const head=i%2===0;
    part.position.set(bike?0:i<2?-.593:.593,bike?(head?.987:1.038):base-(head?.361:.158),bike?(head?1.065:-.985):head?2.29:-2.32);
    part.rotation.y=head?0:Math.PI;part.scale.setScalar(1);
    part.updateMatrix();part.matrix.premultiply(root.matrix);
    glints.setColorAt(glints.count,head?headGlow:tailGlow);
    glints.setMatrixAt(glints.count++,part.matrix)
   }
   part.rotation.y=0
  }
  root.rotation.z=0;root.updateMatrix();
  const spot=(o,w,l,z)=>{
   part.scale.set(w,1,l);part.position.set(0,.039,z);part.updateMatrix();part.matrix.premultiply(root.matrix);
   o.setMatrixAt(o.count++,part.matrix)
  };
  spot(shadow,c.kind===2?1.37:3.78,c.kind===2?3.52:6.73,0);
  spot(front,c.kind===2?2.4:4.36,10,5);spot(rear,c.kind===2?1.55:2.98,3.8,c.kind===2?-1.3:-2.42)
 }
 function setPilot(value){
  pilot=value;button.setAttribute('aria-pressed',String(value));
  button.textContent=(value?'Cruise on':'Cruise')+(mobileMode?'':'  ·  V')
 }
 function toggle(){
  if(!cruising||paused)return;
  hold=pl().lat< -4?-6.06:-2.02;
  setPilot(!pilot);button.blur()
 }
 button.onclick=toggle;
 function reset(p){
  placeAt(p,p.idx,-5.9);camH=p.h;cinemaCamReady=false;hold=-6.06
 }
 function start(){
  layer.visible=true;button.classList.remove('hide');distance=elapsed=0;zone='';
  setPilot(false);
  for(const c of roadUsers){c.s=c.initial;c.v=c.speed;c.lat=c.offset;c.sideSpeed=c.passing=0;locate(c)}
  tick(pl(),0)
 }
 function stop(){layer.visible=false;button.classList.add('hide');setPilot(false)}
 function inputs(p,u,dt){
  const manual=u.thr||u.brk||u.hb||u.nit||keys.KeyA||keys.KeyD||keys.ArrowLeft||keys.ArrowRight||Math.abs(tiltValue)>.16;
  if(pilot&&manual)setPilot(false);
  if(!pilot)return u;
  // Look ahead in metres and steer into the lane tangent, including the optional bypass.
  const i=p.idx,k=(i+Math.max(2,Math.round((11+Math.abs(p.v)*.34)/SP)))%N;
  const target=p.shortcut&&cut[k-fork]?cut[k-fork]:P[k].clone().addScaledVector(Nm[k],hold);
  const angle=wrap(Math.atan2(target.x-p.pos.x,target.z-p.pos.z)-p.h);
  const steer=clamp(angle*2.54/p.d.hand,-1,1);
  p.st+=(steer-p.st)*Math.min(1,dt*10);
  let speed=Math.min(22,pace[i]*.6,pace[k]*.57);
  if(p.shortcut)speed=Math.min(speed,11);
  const s=projected(p);
  for(const car of roadUsers){
   const gap=ring(s,car.s);
   if(car.dir>0&&gap>0&&gap<42&&Math.abs(car.lat-p.lat)<2.45&&!p.shortcut)
    speed=Math.min(speed,Math.max(0,car.v+(gap-17)*.59))
  }
  const delta=speed-p.v;
  return {thr:clamp(delta*.16+.064,0,.68),brk:clamp(-delta*.088,0,.72),steer:p.st,hb:false,nit:false}
 }
 function tick(p,dt){
  distance+=dt*Math.abs(p.v);elapsed+=dt;
  const station=projected(p),forward=p.v*Math.cos(p.h-HD[p.idx]);
  const name=placeName(p.idx);
  if(name!==zone){zone=name;district.textContent=name}
  const reading=(distance/1000).toFixed(2)+' km';
  if(trip.textContent!==reading)trip.textContent=reading;
  nearest=Infinity;
  for(const m of layers)m.count=0;
  for(const users of lanes)for(let index=0;index<count;index++){
   const c=users[index],leader=users[(index+c.dir+count)%count];
   const gap=ahead(c.s,leader.s,c.dir);
   const offset=ring(c.s,station)*c.dir;
   let speed=Math.min(c.speed,Math.max(0,leader.v+(gap-13)*.78));
   let wish=c.offset+.18*Math.sin(elapsed*.51+c.phase);
   // Keep a lane change until both vehicles have cleared one another. In
   // cruise, the outer lane forms a steady convoy and the inner lane passes.
   const playerV=forward*c.dir;
   if(c.passing&&(p.shortcut||Math.abs(offset)>Math.max(25,Math.abs(playerV-c.v)*1.85)))c.passing=0;
   if(!p.shortcut&&Math.abs(offset)<105&&Math.abs(c.offset-p.lat)<2.38){
    const closing=(c.v-playerV)*Math.sign(offset);
    const room=Math.max(22,Math.min(104,closing*1.48+9));
    if(!c.passing&&!pilot&&Math.abs(offset)<room&&(closing>1.5||Math.abs(offset)<7)){
     const next=lanes[[1,0,3,2][c.lane]];
     const clear=next.every(n=>{
      const dz=ring(c.s,n.s)*c.dir;
      return Math.abs(dz)>12&&Math.abs(dz+(n.v-c.v)*1.8)>9
     });
     if(clear&&Math.abs(next[0].offset-p.lat)>2.6)c.passing=next[0].offset-c.offset;
     else if(playerV<0||offset<0)c.passing=Math.sign(c.offset-p.lat||1)*2.75
    }
    if(!c.passing&&offset>0)speed=Math.min(speed,Math.max(0,playerV+(offset-15)*.64))
   }
   wish=clamp(wish+c.passing,-8.35,8.35);
   const shift=clamp((wish-c.lat)*3.2,-4.2,4.2);
   c.sideSpeed+=(shift-c.sideSpeed)*Math.min(1,dt*9);
   c.lat+=c.sideSpeed*dt;
   c.v+=clamp(speed-c.v,-9*dt,2.5*dt);
   c.s=(c.s+c.dir*c.v*dt+LEN)%LEN;locate(c);
   const d2=c.pos.distanceToSquared(p.pos);if(d2<nearest){near=c;nearest=d2}
   draw(c,d2)
  }
  for(const m of layers){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 function dots(ctx){
  ctx.fillStyle='#a5d7e5aa';
  for(const c of roadUsers){
   if(c.pos.distanceToSquared(pl().pos)>160**2)continue;
   const [x,y]=mp(c.pos);ctx.beginPath();ctx.arc(x,y,3.1,0,Math.PI*2);ctx.fill()
  }
 }
 return {start,stop,inputs,tick,dots,toggle,reset,get nearest(){return near},get pilot(){return pilot},get distance(){return distance},get traffic(){return roadUsers}}
}
