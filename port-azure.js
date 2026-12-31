// Xion City. East is +X and north is -Z. Lengths are in metres.
// Phase 1. A common street graph for driving, walking, navigation and traffic.
function createPortAzure(){
 const G=THREE,V=G.Vector3,pi=Math.PI,{sin,cos,abs,min,max,sqrt,hypot}=Math;
 const X=[-590,-460,-318,-166,0,160,312,465,590],Z=[-570,-438,-304,-162,0,154,298,444,574];
 const bridges=[0,2,4,6,8],north=-284,south=-182,rand=mulb(4459);
 const nodes=[],roads=[],blocks=[],solids=new Map(),spots=[],parks=[];
 const node=(i,j)=>nodes[i+j*9],colour=hex=>new G.Color(hex).convertSRGBToLinear();
 for(let j=0;j<9;j++)for(let i=0;i<9;i++){
  const n={x:X[i],z:Z[j],i,j,k:nodes.length,edges:[]};
  nodes.push(n);
  function link(m){
   const dx=n.x-m.x,dz=n.z-m.z,len=hypot(dx,dz);
   const edge={a:m,b:n,dx:dx/len,dz:dz/len,len,bridge:j===3&&!!dz};
   roads.push(edge);n.edges.push(edge);m.edges.push(edge)
  }
  if(i)link(node(i-1,j));
  if(j&&(j!==3||bridges.includes(i)))link(node(i,j-1))
 }
 let village,airport;
 function project(p){
  if(p.x>604&&village)return village.project(p);
  let best=Infinity,out;
  for(const r of roads){
   const t=clamp((p.x-r.a.x)*r.dx+(p.z-r.a.z)*r.dz,0,r.len);
   const x=r.a.x+r.dx*t,z=r.a.z+r.dz*t,d=(p.x-x)**2+(p.z-z)**2;
   if(d<best){best=d;out={x,z,t,r,d:sqrt(d)}}
  }
  return out
 }
 function route(from,dest){
  // Join the rural spline to a single city junction. Keep the city traffic
  // graph, pedestrian spawn points and signal cycles unchanged.
  // Keep runway access outside the public traffic graph.
  if(from.z< -584&&from.x<604)return [from,...route({x:0,z:-570},dest)];
  if(dest.z< -584&&dest.x<604)return [...route(from,{x:0,z:-570}),dest];
  if(dest.id==='vipers'||dest.id==='wolves'){
   if(hypot(dest.x-from.x,dest.z-from.z)<45)return [from,dest];
   const gate=dest.id==='wolves'?village.spot:{x:527,z:444};
   const line=route(from,gate);
   if(dest.id==='wolves')line.push({x:4820,z:177});
   line.push(dest);return line
  }
  if(dest.id==='airfield')return [...route(from,village.spot),dest];
  if(from.x>4760&&from.z>250&&from.x<4880)return [from,...route(village.spot,dest)];
  const out=from.x>604,away=dest.x>604;
  if(out||away){
   const gate=village.entrance;
   if(out&&away)return village.path(from,dest);
   return out?village.path(from,gate).concat(route(gate,dest).slice(1)):
    route(from,gate).concat(village.path(gate,dest).slice(1))
  }
  const a=project(from),b=project(dest);
  if(a.r===b.r)return [a,b];
  const length=nodes.map(()=>Infinity),prev=[],seen=[];
  length[a.r.a.k]=a.t;length[a.r.b.k]=a.r.len-a.t;
  for(let k=0;k<nodes.length;k++){
   let u=-1;
   for(let i=0;i<nodes.length;i++)if(!seen[i]&&(u<0||length[i]<length[u]))u=i;
   seen[u]=true;
   for(const r of nodes[u].edges){
    const v=r.a.k===u?r.b.k:r.a.k;
    if(length[v]>length[u]+r.len){length[v]=length[u]+r.len;prev[v]=u}
   }
  }
  const points=[b];
  for(let k=length[b.r.a.k]+b.t<length[b.r.b.k]+b.r.len-b.t?b.r.a.k:b.r.b.k;k!==undefined;k=prev[k])points.unshift(nodes[k]);
  return [a,...points]
 }
 // Broad-phase cells cover a full car beyond each footprint.
 const cell=(x,z)=>Math.floor(x/42)+Math.floor(z/42)*256;
 function wall(x,z,w,d,h=50){
  const rect={x,z,w:w/2,d:d/2,h};
  for(let i=Math.floor((x-w/2-5)/42);i<=Math.floor((x+w/2+5)/42);i++)
   for(let j=Math.floor((z-d/2-5)/42);j<=Math.floor((z+d/2+5)/42);j++){
    const id=i+j*256;if(!solids.has(id))solids.set(id,[]);solids.get(id).push(rect)
   }
  return rect
 }
 function resolveStatic(p,r,alt=0,vehicle=false){
  let hit=false;
  for(let iteration=0;iteration<3;iteration++){
   let touched=false;
   for(const b of solids.get(cell(p.x,p.z))||[]){
    if(alt>b.h||b.vehicleOnly&&!vehicle)continue;
    const x=p.x-b.x,z=p.z-b.z,dx=b.w+r-abs(x),dz=b.d+r-abs(z);
    if(dx<=0||dz<=0)continue;
    if(b.round){
     const d=hypot(x,z);
     if(d>=b.w+r)continue;
     const shift=b.w+r+.002-d;
     p.x+=d?x*shift/d:shift;p.z+=d?z*shift/d:0
    }else if(dx<dz)p.x+=Math.sign(x||1)*(dx+.002);else p.z+=Math.sign(z||1)*(dz+.002);
    hit=touched=true
   }
   if(!touched)break
  }
  // Extend the north quay only at the airport drive. The outer
  // envelope prevents jumping the terminal glass onto an active apron.
  if(airport&&p.z< -584+r&&abs(p.x)<89){
   const x=p.x,z=p.z;
   p.x=clamp(p.x,-88.74+r,88.74-r);
   p.z=max(p.z,abs(p.x)>47-r||vehicle?-616+r:-655.79+r);
   return hit||x!==p.x||z!==p.z
  }
  if(p.x>604-r&&village){
   const u=p.x,v=p.z;
   if(village.limit(p,r))return hit||p.x!==u||p.z!==v
  }
  const x=clamp(p.x,-604+r,604-r),z=clamp(p.z,-584+r,588-r);
  if(x!==p.x||z!==p.z)hit=true;
  p.x=x;p.z=z;return hit
 }
 const tmp=new V();
 // Project the two oriented footprints onto both vehicles' local axes.
 // A positive result gives the shortest displacement out of the other body.
 const contact={x:0,z:0,depth:0};
 const dimensions=v=>v.d||CARS[v.model];
 // Project a walking capsule onto a vehicle's local axes. Use the same
 // envelope when testing each traffic step, even at a rotated corner.
 function footContact(v,p,r,alt,push=false){
  const dx=p.x-v.pos.x,dz=p.z-v.pos.z;
  if(dx*dx+dz*dz>25||v.pos.y>.62)return false;
  const d=dimensions(v);
  if(alt>max(d.hh||1.5,1.2))return false;
  const s=sin(v.h),c=cos(v.h),x=dx*c-dz*s,z=dx*s+dz*c;
  const w=d.w*.5,l=d.L*.5;
  let u=x-clamp(x,-w,w),t=z-clamp(z,-l,l);
  const q=u*u+t*t;
  if(q>=r*r)return false;
  if(!push)return true;
  if(q>1e-12){
   const ratio=(r+.002)/sqrt(q)-1;u*=ratio;t*=ratio
  }else if(w-abs(x)<l-abs(z)){
   u=Math.sign(x||1)*(w+r+.002)-x;t=0
  }else{
   t=Math.sign(z||1)*(l+r+.002)-z;u=0
  }
  p.x+=u*c+t*s;p.z+=t*c-u*s;return true
 }
 function resolve(p,r,alt=0,vehicle=false){
  let hit=resolveStatic(p,r,alt,vehicle);
  if(vehicle||alt>3||!roam?.park)return hit;
  for(let pass=0;pass<4;pass++){
   let moved=false;
   for(const v of roam.park)if(v!==roam.held&&footContact(v,p,r,alt,true))moved=true;
   for(const u of roam.law?.units||[])if(u.active&&footContact(u.body,p,r,alt,true))moved=true;
   // The traffic grid is built once per frame. Until the first frame,
   // placement and arrival checks use the original lists.
   function test(cars,stalls){
    for(const v of cars)if(v.placed&&!v.racer?.fall&&footContact(v,p,r,alt,true))moved=true;
    for(const v of stalls)if(footContact(v,p,r,alt,true))moved=true
   }
   if(!districts.size)test(traffic,parked);
   else{
    const home=cell(p.x,p.z);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const bin=districts.get(home+i+j*256);
     if(bin)test(bin.moving,bin.parked)
    }
   }
   if(!moved)break;
   hit=true;resolveStatic(p,r,alt)
  }
  return hit
 }
 function overlap(v,u){
  const x=v.pos.x-u.pos.x,z=v.pos.z-u.pos.z;
  if(x*x+z*z>49)return false;
  const a=dimensions(v),b=dimensions(u),s=sin(v.h),c=cos(v.h),t=sin(u.h),d=cos(u.h);
  const parallel=abs(s*t+c*d),cross=abs(s*d-c*t);
  const aw=a.w*.5,al=a.L*.5,bw=b.w*.5,bl=b.L*.5;
  contact.depth=Infinity;
  function axis(nx,nz,r){
   const delta=x*nx+z*nz,depth=r-abs(delta);
   if(depth<=0)return false;
   if(depth<contact.depth){
    const sign=delta<0?-1:1;
    contact.depth=depth;contact.x=nx*sign;contact.z=nz*sign
   }
   return true
  }
  return axis(c,-s,aw+parallel*bw+cross*bl)&&axis(s,c,al+parallel*bl+cross*bw)&&
   axis(d,-t,bw+parallel*aw+cross*al)&&axis(t,d,bl+parallel*al+cross*aw)
 }
 function obstruction(v,a,moving=traffic,stationary=parked){
  for(const u of a.park)if(u!==v&&u!==a.held&&u.pos.y<.6&&overlap(v,u))return u;
  for(const u of stationary)if(overlap(v,u))return u;
  for(const u of a.law?.units||[])if(u.active&&u.body!==v&&overlap(v,u.body))return u.body;
  for(const u of moving)if(u!==v&&u.placed&&!u.racer?.fall&&overlap(v,u))return u;
  return null
 }
 function constrain(c){
  const p=c.pos,r=c.d.type==='bike'?.44:c.d.w*.48,h=max(0,c.d.L*.48-r);
  const driving=roam.car===c,prev=c.m.g.position;
  const dx=driving?p.x-prev.x:0,dz=driving?p.z-prev.z:0;
  // Sample every 35 cm so even a boosted bike cannot skip a narrow contact.
  const steps=max(1,Math.ceil(hypot(dx,dz)/.35));
  p.x-=dx;p.z-=dz;
  let impact=0;
  for(let i=0;i<steps;i++){
   const safeX=p.x,safeZ=p.z;
   p.x+=dx/steps;p.z+=dz/steps;
   for(let pass=0;pass<4;pass++){
    for(const offset of [0,h,-h]){
     const x=offset*sin(c.h),z=offset*cos(c.h);
     tmp.set(p.x+x,0,p.z+z);
     if(resolve(tmp,r,0,true)){p.x=tmp.x-x;p.z=tmp.z-z;impact=1}
    }
    const other=obstruction(c,roam);
    if(!other)break;
    const {x,z,depth}=contact;
    p.x+=x*(depth+.002);p.z+=z*(depth+.002);
    const closing=-(sin(c.h-c.slip)*x+cos(c.h-c.slip)*z)*Math.sign(c.v);
    impact=max(impact,closing);
    if(other.path)other.v=0;
    // Opposing contacts can alternate forever in a gap narrower than
    // the bike. Return to the last clear pose instead of forcing it in.
    if(pass===3&&driving&&obstruction(c,roam)){
     p.x=safeX;p.z=safeZ;
     if(obstruction(c,roam)){
      p.x=prev.x;p.z=prev.z;c.h=c.m.g.rotation.y
     }
     impact=1
    }
   }
   if(impact>.75)break
  }
  if(impact>0){
   if(abs(c.v)*impact>6)sparks(p.x,p.z);
   // Lose only the normal component on a scrape. Hard impacts rebound.
   c.v*=impact>.75?(abs(c.v)>3?-.13:0):1-impact*impact
  }
  c.pos.y=0;c.lat=0
 }
 const sight=new V();
 function camera(a,dt){
  if(a.drone)return;
  const p=a.pos,q=C.position,walking=!!a.footView&&dt!==undefined;
  palace.camera(a,q);
  if(walking&&p.x>670&&!a.closeView){
   // Keep the path in frame along the ridge, with the hiker off centre.
   const w=clamp((p.x-670)/85,0,1),angle=a.footView.angle??a.heading;
   q.x+=w*(.91*sin(angle)-.48*cos(angle));q.z+=w*(.91*cos(angle)+.48*sin(angle));q.y-=.22*w
  }
  if(venues.inside)q.y=min(q.y,3.97);
  // The lintel is solid even when the glass doors slide apart.
  for(const b of venues.buildings){
   if(abs(p.x-b.x)<8&&abs(p.z-b.edge)<7&&(q.z-b.edge)*(p.z-b.edge)<=3.5)q.y=min(q.y,2.81)
  }
  sight.copy(p);sight.y+=walking?1.47+a.y*.64:1;
  const dist=sight.distanceTo(q);
  if(dist<.001)return;
  let length=dist;
  // Stop on the player's side of a wall, with clearance for the near plane.
  ray:for(let t=.14;t<dist+.13;t+=.13){
   tmp.copy(sight).lerp(q,min(1,t/dist));
   for(const b of solids.get(cell(tmp.x,tmp.z))||[]){
    if(b.vehicleOnly||b.h<=tmp.y||abs(tmp.x-b.x)>=b.w+.15||abs(tmp.z-b.z)>=b.d+.15)continue;
    length=max(.02,t-.23);break ray
   }
  }
  if(walking){
   // Retract immediately and ease back out as the wall moves out of view.
   const prev=a.boomLength??length;
   length=a.boomLength=min(length,prev+(length-prev)*(1-Math.exp(-dt*8)));
   if(length<.83)a.avatar.g.visible=false
  }else a.boomLength=null;
  if(length<dist)q.lerp(sight,1-length/dist)
 }
 const scene=new G.Scene(),night=future||MAP_ID==='metro',skyDome=sky.clone(),dawn=MAP_ID==='sunset'||MAP_ID==='fortress';
 scene.add(skyDome);
 // The mountain panorama sits behind the 3D foothills. Keep the city's sky
 // uniforms live (time of day, clouds and the asynchronously loaded sky).
 if(sky.material?.isShaderMaterial){
  const m=skyDome.material=sky.material.clone(),distant=photoLoader.load('./scenery/ridge.webp');
  distant.wrapS=G.RepeatWrapping;distant.minFilter=G.LinearFilter;
  m.uniforms={...sky.material.uniforms,countryRange:{value:distant}};
  m.fragmentShader='uniform sampler2D countryRange;\n'+m.fragmentShader.replace('gl_FragColor=vec4(mix(haze,rgb',`
   float farEast=smoothstep(570.,975.,cameraPosition.x);
   float altitude=asin(clamp(d.y,-1.,1.));
   // The north-facing wall of the range is visible from the eastbound road.
   vec2 angle=vec2(uv.x+.081,.283+altitude*2.04);
   vec3 crags=texture2D(countryRange,vec2(angle.x,clamp(angle.y,.005,.995))).rgb;
   crags=crags*${night?'vec3(.105,.16,.24)':dawn?'vec3(1.,.82,.7)':'vec3(.91,.96,1.)'};
   vec3 skyMist=${night?'vec3(.16,.22,.30)':dawn?'vec3(.76,.68,.61)':'vec3(.74,.79,.82)'};
   crags=mix(crags,skyMist,.49+.24*cloud);
   rgb=mix(rgb,crags,farEast*(1.-smoothstep(.20,.348,altitude)));
   gl_FragColor=vec4(mix(haze,rgb`)
 }

 scene.userData.xionCity=true;
 scene.userData.citySun=!night?SD:null;
 scene.fog=new G.FogExp2(night?0x11203a:dawn?0xcfa78e:0x92aabc,night?.00161:.00152);
 const cityHaze=scene.fog.color.clone(),cityDensity=scene.fog.density;
 const ruralHaze=new G.Color(night?0x29394d:dawn?0x988782:0x8c9ea8);
 const skylight=new G.HemisphereLight(night?0x92a9ca:0xcad7e7,night?0x494d63:0xccbca1,0);
 scene.add(skylight);
 const sunlight=new G.DirectionalLight(night?0x95b7ff:lighting[5],night?.94:dawn?4.64:4.51);
 sunlight.castShadow=true;sunlight.shadow.mapSize.setScalar(min(R.capabilities.maxTextureSize,4096));
 Object.assign(sunlight.shadow.camera,{left:-83,right:83,top:83,bottom:-83,near:1,far:550});
 sunlight.shadow.bias=-.00012;sunlight.shadow.normalBias=.025;
 const cityFill=new G.HemisphereLight(night?0x9ebffc:0xd1e6ff,night?0x6e4761:0xbaad9f,night?.7:dawn?1.21:1.1);
 scene.add(sunlight,sunlight.target,cityFill);
 const lamp=new G.SpotLight(0xffecd0,0,62,.54,.65,1.5);
 scene.add(lamp,lamp.target);
 const metal=(hex,rough=.72,m=.08,props={})=>new G.MeshStandardMaterial({color:colour(hex),roughness:rough,metalness:m,...props});
 const basic=(hex,intensity=1)=>new G.MeshBasicMaterial({color:colour(hex).multiplyScalar(intensity)});
 const cube=new G.BoxGeometry(),plane=new G.PlaneGeometry(1,1).rotateX(-pi/2),cyl=new G.CylinderGeometry(.5,.5,1,10),dummy=new G.Object3D();
 const batches=new Map(),tiles=[];
 let proxy=null;
 const cyan=0x82eeff,orange=0xff872e,white=0xe1e5e4,ink=0x242e35;
 const masonry=metal(0xffffff),brushed=metal(0xffffff,.38,.59),bright=basic(0xffffff,night?2.6:1.13);
 // Reuse a fixed number of lights so moving between blocks never changes
 // shader variants. Distant lamps keep their inexpensive ground decals.
 const fixtures=[],localLights=[];
 {
  for(let i=0;i<3;i++){
   const light=new G.PointLight(0xffffff,0,18,2);
   scene.add(light);localLights.push({light,source:null,fade:0})
  }
 }
 function fixture(x,y,z,color,power,range){
  fixtures.push({x,y,z,color:colour(color),hex:color,power,range,score:0})
 }
 const closest=[];
 function lightStreet(p,dt){
  if(!localLights.length)return;
  closest.length=0;
  for(const f of fixtures){
   const d2=(f.x-p.x)**2+(f.z-p.z)**2;
   if(d2>f.range*f.range)continue;
   f.score=1-d2/(f.range*f.range);
   let i=0;
   while(i<closest.length&&closest[i].score>=f.score)i++;
   if(i<localLights.length){
    closest.splice(i,0,f);
    if(closest.length>localLights.length)closest.pop()
   }
  }
  for(const slot of localLights){
   const light=slot.light;
   if(!closest.includes(slot.source)){
    slot.fade=max(0,slot.fade-dt*9);
    if(!slot.fade){
     slot.source=closest.find(f=>!localLights.some(q=>q.source===f));
     if(slot.source){
      const f=slot.source;
      light.position.set(f.x,f.y,f.z);light.color.copy(f.color);light.distance=f.range
     }
    }
   }
   const f=slot.source;
   if(f&&closest.includes(f))slot.fade=min(1,slot.fade+dt*6);
   light.intensity=f?f.power*slot.fade*min(1,f.score*2.5):0
  }
 }
 // Compact near scenery in instanced buffers. No per-building draw loop.
 function add(m,g,x,y,z,w,h,d,tint=0xffffff,angle=0,range=360,cast=true,tilt=0,roll=0){
  const key=[m.id,g.id,range,+cast].join('/');
  let batch=batches.get(key);
  if(!batch){batch={m,g,range,cast,items:[]};batches.set(key,batch)}
  dummy.position.set(x,y,z);dummy.rotation.set(tilt,angle,roll,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
  batch.items.push({x,z,proxy,matrix:dummy.matrix.clone(),colour:colour(tint)})
 }
 const box=(x,y,z,w,h,d,tint=0xffffff,m=masonry,angle=0,range=360,cast=true)=>add(m,cube,x,y,z,w,h,d,tint,angle,range,cast);
 const sheet=(m,x,y,z,w,d,tint=0xffffff,angle=0,range=360)=>add(m,plane,x,y,z,w,1,d,tint,angle,range,false);
 const pole=(x,z,h,r=.13,y=0,c=0x46525a)=>{
  add(brushed,cyl,x,y+h/2,z,r,h,r,c,0,210);
  if(y<=.25)wall(x,z,r,r,h+y).round=true
 };
 const rod=(a,b,r,c,range=360)=>{
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  add(brushed,cyl,a[0]+x/2,a[1]+y/2,a[2]+z/2,r,hypot(x,y,z),r,c,Math.atan2(x,z),range,true,Math.atan2(hypot(x,z),y))
 };
 function bake(){
  for(const b of batches.values()){
   const o=new G.InstancedMesh(b.g,b.m,b.items.length);
   o.receiveShadow=true;o.castShadow=b.cast;o.frustumCulled=false;
   o.setColorAt(0,colour(0xffffff));o.count=0;scene.add(o);b.obj=o;tiles.push(b);
   o.instanceMatrix.setUsage(G.DynamicDrawUsage);o.instanceColor.setUsage(G.DynamicDrawUsage);
   // Cull large batches by neighbourhood first, retaining the per-object
   // radius and the landmark proxy checks on their original coordinates.
   if(b.items.length>128){
    const cells=new Map();
    for(const item of b.items){
     const x=Math.floor(item.x/96),z=Math.floor(item.z/96),key=x+32*z;
     if(!cells.has(key))cells.set(key,{x:96*x+48,z:96*z+48,items:[]});
     cells.get(key).items.push(item)
    }
    b.cells=Array.from(cells.values())
   }
  }
  batches.clear()
 }
 const last=new V(9999,0,9999);
 function cull(p){
  if(p.distanceToSquared(last)<49)return;last.copy(p);
  updateLandmarks(p);
  for(const b of tiles){
   const o=b.obj,limit=b.range**2;o.count=0;
   if(b.cells){
    for(const group of b.cells){
     const dx=max(0,abs(p.x-group.x)-48),dz=max(0,abs(p.z-group.z)-48);
     if(dx*dx+dz*dz<=limit)populate(o,group.items,p,limit)
    }
   }else populate(o,b.items,p,limit);
   o.visible=o.count>0;
   if(!o.visible)continue;
   o.instanceMatrix.updateRange.count=o.count*16;o.instanceColor.updateRange.count=o.count*3;
   o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true
  }
 }
 function populate(o,items,p,limit){
  for(const q of items){
   if(q.proxy?.active||(p.x-q.x)**2+(p.z-q.z)**2>limit)continue;
   o.setMatrixAt(o.count,q.matrix);o.setColorAt(o.count++,q.colour)
  }
 }
 function tiled(m,u,v){
  m.customProgramCacheKey=()=>['port',u,v].join('_');
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec2 extent=abs(normal.y)>.5 ? sz.xz : vec2(abs(normal.x)>.5 ? sz.z:sz.x,sz.y);
   vUv=uv*max(vec2(1.),extent/vec2(${u.toFixed(2)},${v.toFixed(2)}));`);
  };return m
 }
 // Keep one continuous road surface across bridge seams and junctions.
 // World-space distances to the two street axes drive wheel and gutter wear.
 const patina=photoLoader.load('./scenery/patina.webp');patina.wrapS=patina.wrapT=G.RepeatWrapping;
 patina.anisotropy=R.capabilities.getMaxAnisotropy();
 // A continuous mineral surface across plinths, cast walls and benches.
 masonry.onBeforeCompile=s=>{
  s.uniforms.chalk={value:patina};
  s.vertexShader='varying vec3 bedrock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    bedrock=(instanceMatrix*vec4(position,1.)).xyz;
   #else
    bedrock=position;
   #endif`);
  s.fragmentShader='uniform sampler2D chalk; varying vec3 bedrock;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 planeN=abs((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
   vec2 stoneUV=planeN.y>.66?bedrock.xz:vec2(planeN.x>.66?bedrock.z:bedrock.x,bedrock.y);
   vec3 pitting=texture2D(chalk,stoneUV*.535).rgb;
   float wash=texture2D(chalk,stoneUV*vec2(.249,.054)).b;
   float soot=1.-smoothstep(.02,.78,bedrock.y);
   float runoff=texture2D(chalk,planeN.y>.66?bedrock.xz*.19:vec2(planeN.x>.66?bedrock.z:bedrock.x,bedrock.y*.063)*.67).b;
   diffuseColor.rgb*=mix(vec3(.77,.736,.68),vec3(1.1,1.08,1.05),smoothstep(.25,.73,runoff));
   float dust=(pitting.g-.505)*2.21+(pitting.r-.385)*.41+(wash-.53)*.46;
   diffuseColor.rgb*=clamp(.994+dust,.51,1.44)*(1.-.43*soot);
   diffuseColor.rgb*=1.-vec3(.09,.17,.22)*soot;`)
 };
 function distanceGLSL(axis,values){
  return values.map(n=>'abs(survey.'+axis+'-('+n.toFixed(1)+'))').reduce((a,b)=>'min('+a+','+b+')')
 }
 // Ground irradiance in world metres. Draw once, retaining contact shade
 // under trees and towers even on phones with realtime shadows disabled.
 const cityShade={value:null},rooflines=[];
 function bakeSun(){
  const size=min(R.capabilities.maxTextureSize,4096);
  const data=cv(size,size,(ctx,w,h)=>{
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);
   ctx.translate(w*.5,h*.5);ctx.scale(w/1280,h/1280);
   const slope=SD.y+(dawn?38:68)/226,sx=-SD.x/slope,sz=-SD.z/slope;
   const random=mulb(362);
   function footprint(x,z,a,b,H){
    const l=x-a,r=x+a,n=z-b,s=z+b,u=sx*H,v=sz*H;
    ctx.beginPath();ctx.moveTo(l+u,n+v);ctx.lineTo(r+u,n+v);
    ctx.lineTo(r,n);ctx.lineTo(r,s);ctx.lineTo(l,s);
    ctx.lineTo(l+u,s+v);ctx.closePath();ctx.fill()
   }
   // Coverage is a union: a point shaded by two towers is still one shadow.
   ctx.fillStyle=night?'#c0c0c0':'#414141';
   for(const q of rooflines)footprint(...q);
   for(const b of new Set(Array.from(solids.values()).flat())){
    if(abs(b.x)>615||b.h<.35||b.h>32||b.w<.19||b.d<.19||b.carsOnly)continue;
    footprint(b.x,b.z,b.w,b.d,b.h)
   }
   footprint(43,51,20,11,6.5);
   for(const b of canopy)for(const t of b.items){
    const {x,z,h}=t;
    if(abs(x)>612||abs(z)>610)continue;
    const r=h*(b.id===5?.29:.355),height=h*(b.id===5?.89:.72);
    const cx=x+height*sx,cz=z+height*sz;
    ctx.strokeStyle=night?'#b3b3b3':'#595959';ctx.lineWidth=.38;
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(cx,cz);ctx.stroke();
    ctx.fillStyle=night?'#aaaaaaa0':'#20202091';
    for(let j=0;j<23;j++){
     const theta=j*2.39996,dr=r*sqrt(random()),a=r*(.13+random()*.31);
     ctx.beginPath();ctx.ellipse(cx+dr*cos(theta),cz+dr*sin(theta),a*1.48,a,.91,0,pi*2);ctx.fill()
    }
   }
   // Occlusion along the foot of each facade, including the shaded side.
   for(const [x,z,a,b] of rooflines){
    for(let i=1;i<=5;i++){
     ctx.fillStyle='rgba(0,0,0,'+(.17/i)+')';ctx.lineWidth=i*2.5;
     ctx.strokeRect(x-a,z-b,2*a,2*b)
    }
   }
  });
  data.wrapS=data.wrapT=G.ClampToEdgeWrapping;data.anisotropy=1;
  data.encoding=G.LinearEncoding;cityShade.value=data
 }
 function groundLight(s){
  s.uniforms.cityShade=cityShade;
  s.vertexShader='varying vec2 survey;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   survey=(instanceMatrix*vec4(position,1.)).xz;`);
  s.fragmentShader='varying vec2 survey; uniform sampler2D cityShade;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   vec2 coordLight=vec2(survey.x,-survey.y)/1280.+.5;
   float occ=(1.-texture2D(cityShade,coordLight).r)*(1.-smoothstep(606.,636.,max(abs(survey.x),abs(survey.y))));
   float farSun=mix(.36,1.,smoothstep(46.,82.,length(cameraPosition.xz-survey)));
   reflectedLight.directDiffuse*=1.-.88*occ*farSun;
   reflectedLight.directSpecular*=1.-.93*occ*farSun;
   reflectedLight.indirectDiffuse*=1.-vec3(.42,.357,.27)*occ;
   reflectedLight.indirectSpecular*=1.-.52*occ;`)
 }
 function groundUV(s){
  groundLight(s);s.uniforms.grainMap={value:patina};
  s.fragmentShader='uniform sampler2D grainMap;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   vec2 roadOffset=vec2(${distanceGLSL('x',X)},${distanceGLSL('y',Z)});`)
 }

 const conditions=new G.Vector4(.08,1,0,.04);
 const asphalt=metal(night?0x8a929e:0xc6c4be,night?.91:.99,.025,{map:roadMat.map,normalMap:roadMat.normalMap,roughnessMap:roadMat.roughnessMap,envMapIntensity:night?.49:.64});
 asphalt.normalScale.setScalar(.92);
 asphalt.customProgramCacheKey=()=>['quayRoad',night,dawn,!!R.roadReflections].join('/');
 asphalt.onBeforeCompile=s=>{
  groundUV(s);
  s.uniforms.cityWeather={value:conditions};
  s.uniforms.surroundings={value:skyline};
  s.uniforms.openSky=skyUniforms.panorama;
  s.uniforms.skyLoaded=skyUniforms.photo;
  s.fragmentShader='uniform vec4 cityWeather; uniform sampler2D surroundings,openSky;uniform float skyLoaded;\n'+s.fragmentShader;
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vUv=(instanceMatrix*vec4(position,1.)).xz*vec2(.254,.217);`);
  s.fragmentShader=s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     float transverse=step(roadOffset.y,roadOffset.x);
     float side=min(roadOffset.x,roadOffset.y);
     float clearM=max(roadOffset.x,roadOffset.y);
     float straight=smoothstep(8.,15.,clearM);
     float along=mix(survey.y,survey.x,transverse);
     vec3 stone=texture2D(grainMap,survey*.134).rgb;
     vec3 chips=texture2D(grainMap,vec2(survey.y,-survey.x)*.43).rgb;
     vec3 marbling=texture2D(grainMap,survey*.037+vec2(.24,.38)).rgb;
     float streak=texture2D(grainMap,vec2(side*.55,along*.021)).b;
     float axis=abs(mod(side+.055*sin(along*.17)+.052*(streak-.5),4.94)-2.47);
     float wheel=(1.-smoothstep(.09,.71,abs(axis-.86)))*straight;
     float line=(1.-smoothstep(.16,1.83,axis))*straight;
     float gutter=smoothstep(9.5,10.53,side)*straight;
     float cracks=(stone.r-.36)*(1.3+1.15*marbling.b);
     float grit=(chips.g-.51)*3.35+(stone.g-.51)*2.02;
     // Resurfaced lane patches have cut edges and a thin line of sealant.
     vec2 local=vec2(side,along);
     vec2 lane=vec2(4.94,17.25);
     vec2 cell=floor(local/lane);
     float phase=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
     vec2 offset=abs(mod(local,lane)-lane*vec2(.49,.32+.38*phase))-vec2(.75+phase,1.5+phase*2.);
     float cut=max(offset.x,offset.y)+.065*(chips.r-.33);
     float patchMask=straight*step(.66,phase);
     float coat=(1.-smoothstep(-.02,.024,cut))*patchMask;
     float tar=(1.-smoothstep(.008,.048,abs(cut)))*patchMask;
     float tone=1.09+cracks*1.39+grit*.99+(streak-.55)*.58+(marbling.b-.57)*.41;
     tone*=1.-.21*coat-.34*tar;
     // Polished lanes dry first. The rough shoulder and shallow
     // depressions retain water in broken strips along the gutter.
     vec3 pools=texture2D(grainMap,vec2(along*.092,side*.25+streak*.038)).rgb;
     float depression=(.55-pools.b)*.63+(.57-marbling.b)*.57+(.58-stone.b)*.28;
     float rain=${night?'.415':dawn?'.341':'.29'};
     float wet=smoothstep(.33,.735,rain+depression+.21*smoothstep(8.42,10.,side)*straight+.15*coat);
     wet=clamp(wet*.18+cityWeather.x*(.48+.61*wet+.16*depression),0.,1.);
     float damp=clamp(.08+depression+.55*cityWeather.x+.21*wet,0.,1.);
     diffuseColor.rgb*=1.-.21*cityWeather.x;
     tone*=1.27+.5*cracks+.57*(pools.g-.5);
     tone*=1.-.24*wheel-.15*coat;
     diffuseColor.rgb*=clamp(tone,.25,2.16)*(1.-.23*wheel-.096*line-.22*wet);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.107,.091,.074),gutter*.56);
     diffuseColor.rgb*=1.-.47*smoothstep(10.08,10.47,side)*straight;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor-.04-.082*wheel-.055*line-.365*wet-.163*tar+.21*(stone.b-.5),.168,.88);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec3 eyeRay=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);
     vec3 puddleNormal=normalize(vec3((chips.g-.5)*.32,1.,(stone.g-.51)*.34));
     vec3 mirrorRay=reflect(eyeRay,puddleNormal);
     float glancing=pow(1.-clamp(-eyeRay.y,0.,1.),3.);
     vec2 skyUV=vec2(atan(mirrorRay.z,mirrorRay.x)*.159155+.5,asin(clamp(mirrorRay.y,0.,1.))*.63662);
     vec4 lowCity=texture2D(surroundings,vec2(skyUV.x,clamp(.118+skyUV.y,.001,.998)));
     vec3 clouds=texture2D(openSky,vec2(skyUV.x,mix(.5+.5*skyUV.y,skyUV.y,skyLoaded))).rgb;
     vec3 pavSky=clouds*clouds*${night?'vec3(.07,.105,.21)':dawn?'vec3(.94,.8,.74)':'vec3(.69,.84,1.)'};
     pavSky=mix(pavSky,lowCity.rgb*lowCity.rgb,lowCity.a*.91);
     pavSky*=mix(vec3(.083,.139,.24),vec3(1.),cityWeather.y)*(1.-.32*cityWeather.w);
     float sheen=(.023+wet*.62+damp*.049)*(.16+.84*glancing);
     float reflectedLamp=pow(max(0.,1.-abs(side-8.8)*.57),3.)*straight;
     totalEmissiveRadiance+=vec3(.21,.116,.046)*reflectedLamp*wet*(1.-cityWeather.y)
        *(.46+.49*sin(along*.149))*(.34+.66*chips.g);
     // Expanding rings break the reflection on nearby standing water.
     if(cityWeather.x>.16 && cityWeather.w>.5 && length(vViewPosition)<32.){
      vec2 tile=survey*2.8;
      float pulse=fract(cityWeather.z*2.4+fract(sin(dot(floor(tile),vec2(13.45,49.18)))*571.));
      float ring=abs(length(fract(tile)-.5)-pulse*.42);
      sheen+=.13*(1.-smoothstep(.012,.055,ring))*(1.-pulse)*wet;
     }
     totalEmissiveRadiance+=pavSky*sheen*${R.roadReflections?'.48':'.94'};`);
  if(R.roadReflections)s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a=.957-wet*.418-.058*wheel-.072*damp;')
 };
 const stoneTex=cv(512,512,(ctx,w,h)=>{
  ctx.fillStyle='#696864';ctx.fillRect(0,0,w,h);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const v=159+rand()*16;ctx.fillStyle='rgb('+v+','+v+','+(v-2)+')';ctx.fillRect(i*128+1,j*128+1,126,126)
  }
  // Bevels and mineral flecks are baked once into the pavement map.
  {
   const grain=mulb(819);
   for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128){
    ctx.fillStyle='#fff4';ctx.fillRect(x+2,y+2,124,2);ctx.fillRect(x+2,y+2,2,124);
    ctx.fillStyle='#37251944';ctx.fillRect(x+2,y+124,124,2);ctx.fillRect(x+124,y+2,2,124);
    for(let i=0;i<155;i++){
     ctx.fillStyle=grain()>.5?'#fff3':'#42393140';
     ctx.fillRect(x+grain()*125,y+grain()*125,1+grain()*3,1+grain()*2)
    }
   }
  }
  for(let i=0;i<27000;i++){ctx.fillStyle=rand()<.5?'#fff2':'#110d0822';ctx.fillRect(rand()*w,rand()*h,rand()*3,2)}
 });
 // Two sizes of sandstone pavers and a flamed granite curb. Use the
 // horizontal instance axes so the cuts line up at every street corner.
 const curb=metal(0xb8b0a1,.89,.03);
 curb.onBeforeCompile=s=>{
  groundLight(s);s.uniforms.grainMap={value:patina};
  s.fragmentShader='uniform sampler2D grainMap;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float section=fract((survey.x+survey.y)*.92);
   vec3 chips=texture2D(grainMap,survey*.46).rgb;
   float joint=smoothstep(.004,.021,min(section,1.-section));
   float scatter=fract(sin(floor((survey.x+survey.y)*.92)*72.33)*137.7);
   diffuseColor.rgb*=clamp(.84+(chips.g-.5)*3.5+scatter*.32,.24,1.37)*(.56+.44*joint);`)
 };
 const paving=tiled(metal(0xb8b5ad,.86,.016,{map:stoneTex,bumpMap:stoneTex,bumpScale:.012}),4.18,2.5);
 const applySlab=paving.onBeforeCompile;
 paving.onBeforeCompile=s=>{
  applySlab(s);groundUV(s);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 salt=texture2D(grainMap,survey*.167).rgb;
   vec3 lime=texture2D(grainMap,survey*.657).rgb;
   float grit=(salt.g-.505)*2.9+(salt.r-.35)*.87+(salt.b-.56)*.61+(lime.g-.5)*2.6;
   float kerb=min(roadOffset.x,roadOffset.y);
   float edge=1.-smoothstep(10.65,11.35,kerb);
   float along=mix(survey.y,survey.x,step(roadOffset.y,roadOffset.x));
   float course=floor(kerb*5.);
   vec2 brick=vec2(along*2.5+.5*mod(course,2.),kerb*5.);
   float tone=fract(52.982*fract(dot(floor(brick),vec2(.06711,.00584))));
   vec2 bevel=abs(fract(brick)-.5);
   float mortar=smoothstep(.445,.498,max(bevel.x,bevel.y));
   float strip=1.-smoothstep(.277,.302,abs(kerb-10.9));
   strip+=1.-smoothstep(.67,.706,abs(kerb-14.1));
   vec3 setts=mix(vec3(.112,.093,.077),vec3(.26,.231,.191),tone);
   setts*=1.-.52*mortar;
   diffuseColor.rgb=mix(diffuseColor.rgb,setts,strip*(1.-smoothstep(14.,39.,length(vViewPosition))*.73));
   float rainspot=smoothstep(.52,.75,salt.b*.72+lime.b*.28);
   float seam=smoothstep(.49,.499,max(abs(fract(vUv.x*4.)-.5),abs(fract(vUv.y*4.)-.5)));
   diffuseColor.rgb*=clamp(1.01+grit,.34,1.71)*(1.-.47*edge)*(1.-.21*rainspot-.17*seam);
   diffuseColor.rgb*=mix(vec3(1.08,1.01,.9),vec3(.84,.89,.93),smoothstep(.23,.76,lime.r));
   diffuseColor.rgb*=1.-.66*(1.-smoothstep(.008,.026,abs(kerb-13.31)));`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(.81-.42*rainspot+.1*seam+.34*(lime.r-.4),.24,.98);`);
  if(R.roadReflections)s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a=.97-.23*rainspot;')
 };

 const paint=metal(0xffffff,.73,.09),ivory=0xe5e4d9,amber=0xfbb53d;
 // Paint ages with the aggregate. Use the same cracks on both layers.
 paint.onBeforeCompile=s=>{
  groundUV(s);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 fleck=texture2D(grainMap,survey*.43).rgb;
   float coverage=clamp(.68+2.7*(fleck.g-.51)+1.35*(fleck.r-.36),.09,.96);
   diffuseColor.rgb=mix(vec3(.052,.055,.052),diffuseColor.rgb,coverage);`)
 };
 const arrowGeo=new G.Shape();
 [[-.5,-.088],[.012,-.088],[.012,-.45],[.5,0],[.012,.45],[.012,.088],[-.5,.088]].forEach(([x,y],i)=>arrowGeo[i?'lineTo':'moveTo'](x,y));
 arrowGeo.closePath();
 const arrow=new G.ShapeGeometry(arrowGeo).rotateX(-pi/2);
 const sewer=cv(256,256,(ctx,w,h)=>{
  ctx.translate(128,128);
  ctx.fillStyle='#202329';ctx.beginPath();ctx.arc(0,0,125,0,pi*2);ctx.fill();
  for(const i of [116,109,104,90,87,32,26]){
   ctx.strokeStyle=i===116||i===90?'#989694':'#111419';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,i,0,pi*2);ctx.stroke()
  }
  for(let i=0;i<38;i++){ctx.rotate(pi/19);ctx.fillStyle='#5e6062';ctx.fillRect(-3,39,6,39)}
  ctx.fillStyle='#aaa59c';ctx.font='bold 19px Arial';ctx.textAlign='center';ctx.fillText('PA',0,6)
 });
 const iron=metal(0xc1b9ac,.59,.27,{map:sewer,bumpMap:sewer,bumpScale:.007,alphaTest:.5});
 function finishLane(e){
  for(const s of [-1,1]){
   const [x,z]=across(e,s===1?23:e.len-23,s*2.46);
   add(paint,arrow,x,.014,z,4,1,1.36,0xe4e1d8,Math.atan2(s*e.dz,-s*e.dx),205,false);
   const [mx,mz]=across(e,s===1?e.len*.68:e.len*.29,s*5.62);
   sheet(iron,mx,.012,mz,.89,.89,0xffffff,0,107);
   for(const k of [14.1,e.len-14.1]){
    const [px,pz]=across(e,k,10.96*s);
    for(let j=-1;j<=1;j++)box(px+e.dx*j*.58,.048,pz+e.dz*j*.58,.54,.023,.56,0xc39c5a,masonry,0,115,false)
   }
  }
 }
 const occl=new G.MeshBasicMaterial({map:dot,transparent:true,color:0x090c11,opacity:.68,depthWrite:false});
 const lightPool=new G.MeshBasicMaterial({map:dot,transparent:true,blending:G.AdditiveBlending,opacity:.19,depthWrite:false});
 const shade=(x,z,w,d)=>sheet(occl,x,.049,z,w,d,0xffffff,0,310);
 for(const [a,b] of [[-585,north],[south,589]])sheet(asphalt,0,0,(a+b)/2,1210,b-a,0xffffff,0,2400);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  if(j===2)continue;
  const x=(X[i]+X[i+1])/2,z=(Z[j]+Z[j+1])/2,w=X[i+1]-X[i]-21,d=Z[j+1]-Z[j]-21;
  blocks.push({i,j,x,z,w,d});
  box(x,-.046,z,w,.156,d,0xffffff,paving,0,540,false);
  for(const s of [-1,1]){
   box(x,.036,z+s*d/2,w,.06,.24,0xffffff,curb,0,250,false);
   box(x+s*w/2,.036,z,.24,.06,d,0xffffff,curb,0,250,false)
  }
 }
 function across(e,u,v){return [e.a.x+u*e.dx-v*e.dz,e.a.z+u*e.dz+v*e.dx]}
 function stripe(e,u,v,l,w,c){
  const [x,z]=across(e,u,v);sheet(paint,x,.018,z,l,w,c,e.dz?pi/2:0,350)
 }
 for(const e of roads){
  const l=e.len;
  finishLane(e);
  for(const s of [-1,1]){
   stripe(e,l/2,s*.15,l-28,.115,amber);
   stripe(e,l/2,s*9.77,l-27,.135,ivory);
   for(let k=19;k<l-14;k+=10)stripe(e,k,s*4.93,4.2,.16,ivory);
   stripe(e,s>0?14:l-14,s*4.9,.43,9.3,ivory);
   for(let j=-8;j<=8;j++)stripe(e,s>0?11.9:l-11.9,j*1.08,2.47,.48,ivory);
   // Recessed roadside drainage grates and amber centre reflectors.
   {
    for(let k=23;k<l-17;k+=32){
     const [u,v]=across(e,k,s*10.12);
     box(u,.006,v,.84,.017,.44,0x333939,brushed,e.dz?pi/2:0,190,false);
     for(let j=-3;j<=3;j++){
      const [gx,gz]=across(e,k+j*.102,s*10.12);
      box(gx,.017,gz,.036,.009,.41,0x858787,brushed,e.dz?pi/2:0,190,false)
     }
    }
    if(s===1)for(let k=18;k<l-15;k+=9){
     const [u,v]=across(e,k,0);
     box(u,.023,v,.13,.045,.115,0xffbd59,bright,0,180,false)
    }
   }
   for(let k=26;k<l-20;k+=42){
    const [x,z]=across(e,k,s*11.08),dx=e.dz*s,dz=-e.dx*s;
    pole(x,z,7.6,.16);pole(x,z,1.12,.29);
    rod([x,7.1,z],[x+dx*2,7.88,z+dz*2],.09,0x485158,210);
    box(x+dx*2,7.85,z+dz*2,.97,.164,.37,0x26313d,brushed,e.dx?pi/2:0,215);
    box(x+dx*2,7.752,z+dz*2,.85,.04,.31,0xffe1ac,bright,e.dx?pi/2:0,215,false);
    fixture(x+dx*2,7.52,z+dz*2,0xffdda9,104,21);
    sheet(lightPool,x+dx*3.4,.028,z+dz*3.4,16,16,0xffdead,0,265)
   }
  }
 }
 // The estuary separates two halves of the street network. Only actual
 // bridge decks are traversable. Keep a continuous pavement on each quay.
 for(let k=0;k<4;k++){
  const l=X[bridges[k]]+13,r=X[bridges[k+1]]-13;
  wall((l+r)/2,-233,r-l,102,6);
  for(const z of [north,south]){
   box((l+r)/2,-1.46,z,r-l,3.07,.6,0x8f8984,masonry,0,780);
   for(const h of [.32,.87])box((l+r)/2,h,z,r-l,.084,.095,0x445965,brushed,0,430);
   for(let x=l;x<=r;x+=4)pole(x,z,.9,.094)
  }
 }
 for(const i of bridges){
  const x=X[i];
  sheet(asphalt,x,0,-233,26,102,0xffffff,0,780);
  box(x,-.63,-233,26,1.22,102,0xa9a59f,masonry,0,800);
  for(const s of [-1,1]){
   box(x+s*11.7,-.08,-233,2.4,.244,102,0xffffff,paving,0,580);
   box(x+s*12.8,.38,-233,.4,.8,102,0x8c969a,masonry,0,630);
   box(x+s*12.8,.875,-233,.28,.073,102,0xcedbe2,brushed,0,640);
   // Recessed rail lights, expansion fixings and alternating reflectors.
   const trimX=x+s*12.57;
   box(trimX,.54,-233,.089,.09,101.8,night?0xffc570:0x76818c,night?bright:brushed,0,450,false);
   for(let j=-48;j<=48;j+=4){
    box(trimX,.53,-233+j,.18,.95,.16,0x515d60,brushed,0,286,false);
    box(trimX,.72,-233+j,.19,.14,.17,j%8?0xffe4a7:0xff8241,bright,0,286,false)
   }
   for(let j=-36;j<=36;j+=18){
    const u=x+12.51*s,v=-233+j;
    pole(u,v,6.14,.16,0,ink);
    rod([u,6,v],[u-2.08*s,6.91,v],.128,ink);
    box(u-2.45*s,6.91,v,1.05,.125,.38,ink,brushed);
    box(u-2.45*s,6.84,v,.95,.052,.34,0xffe2a9,bright,0,340,false);
    {sheet(lightPool,u-3.15*s,.024,v,17,12,0xffb058);fixture(u-2.45*s,6.46,v,0xffd596,86,16)}
   }
   if(i===4||i===0){
    const c=i===4?0xbe492e:0xb8c6cd;
    for(const z of [-267,-199]){
     box(x+11.9*s,14,z,1.68,38,2.24,c,masonry,0,1150);
     wall(x+11.9*s,z,1.68,2.24);
     const post=x+11.9*s;
     for(const t of [-1,1]){
      box(post,16.55,z+t*1.133,.95,32.7,.052,i===4?0x8a3727:0x798899,brushed,0,770);
      for(const v of [-1,1])box(post+.72*v,16.44,z+t*1.16,.093,32.89,.13,night?0xffcb94:c,night?bright:brushed,0,740,false);
      for(let j=2;j<33;j+=3)box(post,j,z+t*1.19,1.49,.114,.095,c,brushed,0,295,false);
      if(s===1){
       box(x,11.55,z+t*.81,21.9,.095,.12,0xffdfaa,bright,0,600,false);
       for(const k of [-1,1]){
        rod([x+11*k,7,z+t*.84],[x+6*k,11.75,z+t*.84],.54,c,685);
        rod([x+11*k,27.41,z+t*.46],[x,31.83,z+t*.46],.48,c,800)
       }
      }
     }
     box(post,1.22,z,1.89,2.44,2.73,0x697781,masonry,0,530);
     box(post,33.18,z,.49,.32,.49,0xff452d,bright,0,760,false);
     for(let n=-6;n<=6;n++)if(n)rod([x+11.9*s,30-abs(n)*.64,z],[x+11.9*s,.58,z+n*4.6],.088,0xd5dce1,540);
     if(s===1)for(const y of [12,27,32])box(x,y,z,24,1.17,1.55,c,masonry,0,960)
    }
   }
  }
 }
 for(const s of [-1,1]){
  if(s<0)box(-604,-1.13,2,1,3.58,1175,0x9d9992,masonry,0,1520);
  else for(const [a,b] of [[-585.5,143],[165,589.5]])box(604,-1.13,(a+b)/2,1,3.58,b-a,0x9d9992,masonry,0,1520);
  if(s>0)box(0,-1.13,588,1208,3.58,1,0x9d9992,masonry,0,1520);
  else for(const q of [-1,1])box(q*307.5,-1.13,-584,593,3.58,1,0x9d9992,masonry,0,1520)
 }
 function place(c,x,z,h){
  c.inCity=true;c.shortcut=false;c.h=h;c.v=c.st=c.lat=c.roll=c.pit=c.slip=0;
  c.n=1;c.air=null;c.nit=c.dr=false;c.m.tail.emissiveIntensity=1;
  for(const w of c.m.wh)w.pv.rotation.y=w.sp.rotation.x=0;
  c.pos.set(x,0,z);constrain(c);sync(c)
 }
 function recall(a,initial=false){
  const p=initial?{x:0,z:103,t:103,r:node(4,4).edges.find(e=>e.b===node(4,5))}:project(a.pos);
  const e=p.r,t=clamp(p.t,20,e.len-20),side=initial?1:((a.pos.x-p.x)*e.dz-(a.pos.z-p.z)*e.dx>=0?1:-1);
  const same=[];
  a.park.forEach((c,i)=>{
   if(!initial&&!venues.inside&&!(airport?.locate(a.pos)?.v>0)){
    for(const da of [pi*.5,-pi*.5,0,pi,.8,-.8,2.38,-2.38]){
     const heading=a.heading+da,offset=abs(da)===pi*.5?2.72:3.65;
     const x=a.pos.x+offset*sin(heading),z=a.pos.z+offset*cos(heading);
     if(same.some(p=>hypot(x-p.x,z-p.z)<4.9))continue;
     tmp.set(x,0,z);
     if(resolve(tmp,c.d.type==='bike'?1.5:2.54,0,true))continue;
     place(c,x,z,a.heading);same.push(c.pos);return
    }
   }
   if(e.country){
    const x=clamp(p.x+(i?7:-2),610,4980);
    place(c,x,village.line(x)-side*5.3,Math.atan2(-e.dx*side,-e.dz*side));return
   }
   const [x,z]=across(e,t+(i?(initial||t<e.len/2?8:-8):0),-side*8.45);
   place(c,x,z,Math.atan2(-e.dx*side,-e.dz*side))
  })
 }
 function drop(c){
  const {r,t}=project(c.pos);
  const [x,z]=r.country?across(r,t,-5.3):across(r,clamp(t,16,r.len-16),-8.4);
  place(c,x,z,Math.atan2(-r.dx,-r.dz))
 }
 function enter(a){
  for(const c of cars){c.inCity=true;scene.add(c.m.g,c.m.contact)}
  scene.add(a.avatar.g,marks,...fx.map(q=>q.s));if(battle)scene.add(battle.group);
  a.pos.set(11.12,0,103);a.heading=pi;recall(a,true);
  palace.enter(a,params.get('home')==='1',place);
  if(airport&&params.get('airport')==='1'){
   a.pos.set(0,0,-592);a.heading=pi;
   a.park.forEach((c,i)=>place(c,i?18.76:-18.76,-594,0))
  }
  last.x=9999;
  beginLife(a);systems.start(a)
 }
 function exit(a){
  for(const c of cars){c.inCity=false;S.add(c.m.g,c.m.contact)}
  S.add(marks,...fx.map(q=>q.s));marks.count=0;
  systems.exit();airport?.reset(a);business.save();palace.exit();endLife(a)
 }
 function tick(a,dt,frozen,guard){
  scene.environment=S.environment;seaBreeze.value=a.worldT;
  if(asphalt.map!==roadMat.map){
   Object.assign(asphalt,{map:roadMat.map,normalMap:roadMat.normalMap,roughnessMap:roadMat.roughnessMap,needsUpdate:true})
  }
  village.tick(a);venues.tick(a,dt,frozen,business.room(a.id));airport?.tick(a,dt,frozen);business.tick(a);palace.tick(a,dt,frozen);cull(a.pos);
  const rural=clamp((a.pos.x-610)/190,0,1);
  skylight.intensity=rural*(night?.29:1.12);
  scene.fog.density=cityDensity+(max(cityDensity,.00236)-cityDensity)*rural;
  scene.fog.color.copy(cityHaze).lerp(ruralHaze,rural);
  const size=rural>.5?43:83,shadow=sunlight.shadow.camera;
  if(shadow.right!==size){
   Object.assign(shadow,{left:-size,right:size,top:size,bottom:-size});shadow.updateProjectionMatrix()
  }
  const glow=climate.update(a,frozen?0:dt);
  {
   if(glow>.001)lightStreet(a.pos,dt);
   for(const slot of localLights)slot.light.intensity*=glow;

   const d=new V(sin(a.heading),0,cos(a.heading));
   lamp.intensity=a.car?198*glow:0;lamp.position.copy(a.pos).addScaledVector(d,1.95);lamp.position.y+=.95;
   lamp.target.position.copy(a.pos).addScaledVector(d,19)
  }
  updateDistricts(a);life(a,dt,frozen,guard);systems.tick(a,frozen?0:dt)
 }
 // Phase 2. Each district combines a street-level retail frontage with
 // structural setbacks, window bays and roof plant in separate materials.
 const water=metal(night?0x163045:0x164755,.313,.29,{envMapIntensity:night?.85:.77,side:G.DoubleSide});
 const tide={value:0};
 water.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{tide,flow:{value:patina},quaySky:{value:skyline}});
  s.fragmentShader='uniform float tide; uniform sampler2D flow,quaySky;\n'+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 rayW=(vec4(-vViewPosition,0.)*viewMatrix).xyz;
    vec2 q=(rayW+cameraPosition).xz;
    vec3 swell=texture2D(flow,q*vec2(.021,.046)+vec2(tide*.007,tide*.014)).bgr;
    vec3 ripple=texture2D(flow,vec2(q.x+.3*q.y,q.y)*vec2(.124,.392)-vec2(tide*.012,tide*.047)).brg;
    vec2 drift=(ripple.xy-vec2(.56,.36))*.25+(swell.xy-vec2(.56,.36))*.19;
    float w=sin(dot(q,vec2(.4,1.03))+tide+swell.x*7.)+.38*cos(q.y*2.33-.93*tide+ripple.x*5.);
    vec3 n=normalize(vec3(.031*w+drift.x,1.,.023*cos(q.x+q.y*.48-tide)+drift.y));
    normal=normalize(mat3(viewMatrix)*n);
    vec3 bounce=reflect(normalize(rayW),n);
    float edge=pow(1.-clamp(bounce.y,0.,1.),3.);
    vec4 lights=texture2D(quaySky,vec2(atan(bounce.z,bounce.x)*.159155+.5,clamp(.12+.73*bounce.y,.01,.98)));
    float foam=1.-smoothstep(.1,1.1,abs(abs(q.y+233.)-51.));
    diffuseColor.rgb*=.68+.42*swell.x+.36*drift.x;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.66,.72),foam*(.25+.58*ripple.z));`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=lights.rgb*lights.rgb*lights.a*(.09+.36*edge);`);
  if(R.roadReflections)s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a=clamp(.78-.33*edge+.64*drift.x,.34,.89);')
 };
 sheet(water,-745,-2.2,0,2710,4200,0xffffff,0,9999);
 // Offshore water continues beneath the pass. Keep the lower shelf below
 // the canyon floor so the valley remains open from street level.
 sheet(water,2460,-189,0,12400,8800,0xffffff,0,17000);
 const meadow=tiled(metal(0xb0b297,.91,0,{map:photoLoader.load('./scenery/meadow.webp',t=>{t.encoding=G.sRGBEncoding;t.wrapS=t.wrapT=G.RepeatWrapping;t.needsUpdate=true})}),9,9);
 const grassUV=meadow.onBeforeCompile;
 meadow.onBeforeCompile=s=>{grassUV(s);groundLight(s)};
 // Keep each bay close to its real dimensions, even on short buildings.
 // The atlas repeats every six floors. Offset it per instance without
 // consuming the shared random sequence used by streets and collisions.
 // One skyline atlas for the lower part of glazed reflections. Use the
 // circuit's actual panorama above it without a second scene render.
 const skyline=cv(2048,512,(ctx,w,h)=>{
  const r=mulb(7033);ctx.scale(w/2048,h/512);
  for(let row=0;row<3;row++){
   let x=-5;
   while(x<2048){
    const dx=22+r()*79,y=456-(.28+.72*r())*(300-row*88);
    const face=dx*(.34+r()*.53);
    ctx.fillStyle=night?['#334069','#162541','#0d1329'][row]:['#8a9ea7','#556776','#273845'][row];
    ctx.fillRect(x,y,dx,512-y);
    ctx.fillRect(x+dx*.16,y-11,dx*.7,15);
    ctx.fillStyle='#050c2466';ctx.fillRect(x+face,y,dx-face,512-y);
    for(let b=y+4;b<477;b+=7){
     ctx.fillStyle='#bdcedf35';ctx.fillRect(x,b,dx,1);
     for(let a=x+2;a<x+dx-5;a+=5){
      if(r()<(night?.27:.052))ctx.fillStyle=night?'#ffd38d':'#ffebcb85';
      else ctx.fillStyle=r()<.58?'#12213173':'#ccdff04d';
      ctx.fillRect(a,b+1,3.5,4.5)
     }
    }
    x+=dx+r()*56
   }
  }
 });
 skyline.wrapT=G.ClampToEdgeWrapping;
 // Nine original interior plates. Branch to the existing painted glass
 // until the local atlas is ready. The sampler uses linear UV coordinates
 // with an inset to isolate the mip levels of neighbouring rooms.
 const roomsReady={value:0};
 const rooms=photoLoader.load('./scenery/interiors.webp',t=>{
  t.anisotropy=R.capabilities.getMaxAnisotropy();
  roomsReady.value=1
 });
 function glazing(mat,kind,cols,rows,round=false){
  const shop=kind===4,glass=kind<2;
  const inset=glass?'0.023,0.073':shop?'0.028,0.1':'0.16,0.163';
  const detail=true;
  mat.customProgramCacheKey=()=>['azureGlass',kind,+night,+dawn,+detail,+round].join('_');
  mat.onBeforeCompile=s=>{
   s.uniforms.glassTime={value:conditions};
   s.fragmentShader='uniform vec4 glassTime;\n'+s.fragmentShader;
   s.uniforms.plate={value:rooms};s.uniforms.plateReady=roomsReady;
   s.uniforms.harbourSky={value:skyline};s.uniforms.azureDome=skyUniforms.panorama;s.uniforms.photoSky=skyUniforms.photo;
   s.vertexShader='varying vec3 facadeView;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 faceM=vec2(${round?'1.5708*(sizeM.x+sizeM.z)':'abs(normal.x)>.5?sizeM.z:sizeM.x'},sizeM.y);
    vec2 bays=max(vec2(1.),floor(faceM/vec2(${glass?'2.9':'3.72'},${shop?'4.65':'3.42'})+.5));
    vec3 originM=instanceMatrix[3].xyz;
    vec2 offset=floor(abs(originM.xz*vec2(.81,.73)));
    vUv=(uv*bays+mod(offset,vec2(${cols}.,${rows}.)))/vec2(${cols}.,${rows}.);
    vec3 eye=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;
    facadeView=vec3(dot(eye,vec3(normal.z,0.,-normal.x)),eye.y,dot(eye,normal));`);
   s.fragmentShader='uniform sampler2D harbourSky,azureDome,plate; uniform float plateReady,photoSky; varying vec3 facadeView;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
     vec2 grid=vUv*vec2(${cols}.,${rows}.);
     vec2 inset=vec2(${inset});
     vec2 pane=(fract(grid)-inset)/(1.-2.*inset);
     vec2 edge=min(pane,1.-pane);
     float distM=length(facadeView);
     float nearM=1.-smoothstep(42.,185.,distM);
     vec3 seed=fract(vec3(floor(grid).xyx)*vec3(.1031,.1030,.0973));
     seed+=dot(seed,seed.yzx+33.33);
     float paneID=fract((seed.x+seed.y)*seed.z);
     float windowMask=smoothstep(0.,.022,min(edge.x,edge.y));
     ${glass?'':'windowMask*=smoothstep(.018,.026,abs(pane.x-.5));'}
     float litRoom=smoothstep(.14,.39,diffuseColor.r)*windowMask;
     // Fade subpixel mullions into the mipmapped atlas at long range.
     windowMask=mix(${glass?'.79':shop?'.69':'.4'},windowMask,1.-smoothstep(120.,340.,distM));
     vec3 viewDir=facadeView/max(distM,.01);
     float grazing=pow(1.-clamp(viewDir.z,0.,1.),3.);
     vec3 skyTint=${night?'vec3(.024,.048,.096)':dawn?'vec3(.64,.39,.26)':'vec3(.32,.51,.69)'};
     // Slightly different glazing angles break up a continuous reflection.
     vec3 rayW=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);
     vec3 faceW=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
     vec3 reflected=reflect(rayW,faceW);
     // A varying bow across a pane breaks up perfectly planar reflections.
     reflected=normalize(reflected+.019*(paneID-.5)*sin(6.283*vec3(pane,pane.x+pane.y)));
     vec2 uvSky=vec2(atan(reflected.z,reflected.x)*.159155+.5,asin(clamp(reflected.y,-1.,1.))*.63662);
     uvSky+=.004*(fract(floor(grid)*vec2(.651,.472))-.5);
     vec4 buildings=texture2D(harbourSky,vec2(uvSky.x,clamp(.126+uvSky.y,.002,.997)));
     vec3 clouds=texture2D(azureDome,vec2(uvSky.x,mix(.5+.5*uvSky.y,clamp(uvSky.y,.003,.993),photoSky))).rgb;
     vec3 skyGlass=mix(skyTint,clouds*clouds*${night?'vec3(.16,.23,.39)':dawn?'vec3(1.14,.97,.83)':'vec3(.83,.99,1.13)'},.82);
     skyGlass=mix(skyGlass,buildings.rgb*buildings.rgb,buildings.a*.91);
     float skyMix=smoothstep(-.06,.47,-viewDir.y);
     float level=cameraPosition.y-facadeView.y;
     float baySeed=fract(52.982*fract(dot(floor(grid),vec2(.06711,.00584))));
     float recess=.5+.5*smoothstep(.0,.065,min(edge.x,edge.y));
     float shadowSill=1.-.53*exp(-max(0.,edge.y)*16.);
     diffuseColor.rgb*=.49+.51*smoothstep(0.,8.,level);
     diffuseColor.rgb*=mix(1.,recess*shadowSill*(.81+.31*baySeed),windowMask*nearM);
     skyGlass*=(.61+.36*baySeed+.23*skyMix)*mix(vec3(.15,.22,.32),vec3(1.),glassTime.y);
     skyGlass*=1.-.32*glassTime.w;
     float roomLight=0.;
     vec3 roomColor=vec3(0.);
     float through=plateReady*(1.-smoothstep(${shop?'47.,132.':'27.,104.'},distM))*windowMask;
     if(through>.002){
      // Trace through the pane to a recessed box. Project that hit back
      // into the plate's original camera to keep its corners stationary.
      vec2 slope=-viewDir.xy/max(.045,viewDir.z);
      vec2 extent=mix(pane,1.-pane,step(vec2(0.),slope))/max(abs(slope),vec2(.001));
      float zHit=clamp(min(extent.x,extent.y),0.,.72);
      vec2 at=pane+slope*zHit;
      vec2 proj=.5+(at-.5)/(1.+1.08*zHit);
      float variant=${shop?'floor(paneID*6.)':'6.+floor(paneID*3.)'};
      if(baySeed<.44)proj.x=1.-proj.x;
      vec2 cellUV=vec2(mod(variant,3.),2.-floor(variant/3.));
      vec3 tex=texture2D(plate,(cellUV+clamp(proj,.023,.977))/3.).rgb;
      roomColor=tex*tex*mix(vec3(.73,.91,1.12),vec3(1.08,1.,.95),smoothstep(.23,.38,baySeed));
      float occupied=${shop?'.78+.22*baySeed':night?'smoothstep(.64,.74,baySeed)':'.078+.40*litRoom'};
      roomLight=occupied*(.37+.63*smoothstep(.0,.083,min(edge.x,edge.y)));
      roomLight*=1.-smoothstep(.27,.96,grazing);
     }
     ${detail?`
     // Intersect a view ray with a recessed room behind the front pane.
     vec2 ray=-viewDir.xy/max(.08,viewDir.z);
     vec2 hit=mix(pane,1.-pane,step(vec2(0.),ray))/max(abs(ray),vec2(.0001));
     float depth=clamp(min(hit.x,hit.y),0.,.78);
     vec2 back=pane+ray*depth;
     float ceiling=step(.996,back.y),floorM=step(back.y,.004);
     float wallM=1.-smoothstep(.755,.78,depth);
     float frame=smoothstep(.0,.062,min(edge.x,edge.y));
     float ceilingLamp=ceiling*smoothstep(.08,.12,depth)*(1.-smoothstep(.16,.19,depth))*
       (1.-smoothstep(.26,.3,abs(back.x-.5)));
     float interior=.64+.26*wallM-.43*floorM-.25*ceiling+.16*frame;
     diffuseColor.rgb*=mix(1.,interior,windowMask*nearM);
     diffuseColor.rgb+=vec3(.83,.69,.46)*ceilingLamp*litRoom*nearM;`:''}
     diffuseColor.rgb=mix(diffuseColor.rgb,skyGlass,(.40+.38*grazing+.108*skyMix)*windowMask*(1.-.82*litRoom));
     vec3 glassLayer=skyGlass*(.11+.52*grazing)+vec3(.004,.008,.012);
     diffuseColor.rgb=mix(diffuseColor.rgb,glassLayer+roomColor*roomLight*.27,through);
     float lineWear=1.-smoothstep(.0,.032,max(0.,edge.x));
     diffuseColor.rgb*=1.-lineWear*.26*nearM;
     // Occlusion from the lintel and the overhang of the next floor.
     float lintel=fract(grid.y);
     diffuseColor.rgb*=1.-.36*smoothstep(.83,1.,lintel)*nearM;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=mix(.84,.12+.095*baySeed,windowMask);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
     metalnessFactor=mix(.065,.39,windowMask);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance*=litRoom*1.14*(1.-through);
     float eveningWindow=smoothstep(.71,.79,baySeed)*(1.-glassTime.y)*windowMask;
     totalEmissiveRadiance+=eveningWindow*vec3(.255,.167,.087)*(.52+.48*roomColor.r);
     totalEmissiveRadiance+=roomColor*roomLight*through*${night?'1.98':'.89'};
     totalEmissiveRadiance+=skyGlass*windowMask*(1.-litRoom)*${night?'.46':'.095'};`);
  };
  return mat
 }
 function facade(kind){
  const glass=kind<2,shop=kind===4,tw=glass?8:shop?5:6,th=shop?1:6;
  const tex=cv(1536,shop?384:1536,(ctx,w,h)=>{
   const W=w/tw,H=h/th;
   const fill=(c,x,y,dx,dy)=>{ctx.fillStyle=c;ctx.fillRect(x,y,dx,dy)};
   const stone=['#334959','#7a8d97','#cabeb0','#955f47','#263340'][kind];
   fill(stone,0,0,w,h);
   if(kind===3){
    const clay=mulb(2054),bh=H/32,bw=bh*2.7;
    fill('#907462',0,0,w,h);
    for(let row=0;row<th*32;row++)for(let k=-1;k<w/bw;k++){
     const red=127+Math.floor(44*clay());
     fill('rgb('+red+','+Math.floor(red*.59)+','+Math.floor(red*.44)+')',
      (k+.5*(row%2))*bw,row*bh,bw-.65,bh-.58)
    }
   }
   for(let j=0;j<th;j++){
    const y=j*H;
    if(kind===2)for(let k=0;k<18;k++)fill(k%2?'#00000012':'#ffffff10',0,y+H*k/18,w,H*.026);
    for(let i=0;i<tw;i++){
     const x=i*W,lit=rand()<(night?.38:.075)||shop&&rand()>.34;
     const pad=glass?W*.023:shop?W*.028:W*.16,top=glass?H*.073:shop?H*.1:H*.163;
     const a=x+pad,b=y+top,d=W-2*pad,l=H-2*top;
     const grad=ctx.createLinearGradient(a,b,a+d*.25,b+l);
     const lights=rand()>.47;
     grad.addColorStop(0,lit?lights?'#f9dea2':'#cfe5ef':glass?kind?'#9aacae':'#7593a6':'#5b7485');
     grad.addColorStop(.62,lit?lights?'#c29160':'#90b5ce':glass?kind?'#4c6a7d':'#2c495e':'#20384b');
     grad.addColorStop(1,lit?'#564538':'#142436');
     fill('#121a22',a-2,b-2,d+4,l+5);fill(grad,a,b,d,l);
     fill('rgba(0,7,17,'+rand()*.38+')',a,b,d,l);
     if(rand()<.44){
      const blind=l*rand()*.8;
      fill(lit?'#e4d2b878':'#a5a39b55',a,b,d,blind);
      for(let k=1;k<blind;k+=5)fill('#151b2127',a,b+k,d,1.2)
     }
     for(let q=0;q<(shop?9:4);q++){
      const k=rand()*.35*l;
      fill('#10151db5',a+rand()*.84*d,b+l-k,d*.14,k)
     }
     if(shop){
      fill('#10191ec7',a,b+l*.83,d,l*.17);
      fill('#acb6b883',a,b+l*.81,d,l*.012);
      fill('#182429',a,b+l*.27,d,l*.024);
      for(let k=0;k<3;k++){
       fill('#14181c',a+d*(.17+k*.31),b+l*.28,d*.008,l*.11);
       fill(lit?'#fff4cd':'#888779',a+d*(.13+k*.31),b+l*.39,d*.09,l*.025)
      }
     }
     if(lit)fill('#ffffec',a+d*.13,b+l*.114,d*.73,l*.026);
     if(!glass||shop)fill('#1d2c38',a+d*.48,b,d*.036,l);
     fill('#0c152587',a,b,d,l*.072);fill('#ffffff66',a,b,1.6,l);
     fill('#ffffff7a',a-1,b+l+2,d,2)
    }
    // Thin recessed transom and a cast shadow below each lintel.
    fill('#05152359',0,y+H*.04,w,H*.042);
    fill('#12192770',0,y,w,H*.036);fill('#f8ebce61',0,y+H*.975,w,H*.02)
   }
   for(let n=0;n<13000;n++)fill(rand()>.5?'#ffffff11':'#00000014',rand()*w,rand()*h,1+rand()*3,1)
  });
  const opt={map:tex,envMapIntensity:glass?1.32:.55};
  Object.assign(opt,{emissiveMap:tex,emissive:0xfff4df,emissiveIntensity:night?(glass?.94:shop?1.24:.46):shop?.21:0});
  return glazing(metal(0xffffff,.48,.18,opt),kind,tw,th)
 }
 const fronts=[0,1,2,3,4].map(facade);
 const wallSign=new G.PlaneGeometry();
 function lettering(name,base,letter='#f7f2da'){
  const tex=cv(512,96,(x,w,h)=>{
   x.fillStyle=base;x.fillRect(0,0,w,h);
   x.fillStyle=letter;x.textAlign='center';x.textBaseline='middle';
   x.font='bold 51px sans-serif';x.fillText(name,256,50,457);
   x.fillRect(20,11,472,2);x.fillRect(20,84,472,1)
  });
  return new G.MeshBasicMaterial({map:tex,color:new G.Color().setScalar(night?1.5:.98)})
 }
 const signs=[['A Z U R E','#073343'],['MOTORS','#9c3419'],['KAITO  07','#231f2c'],['MONSOON','#315452'],['NOVA BANK','#202e44'],['XION  SPORT','#251e1a','#ffba60'],['RIVIERA','#0e505d'],['QUAY   09','#1d2b35'],['PULSE','#231a34','#a5ebfe'],['S A F F R O N','#8c421e'],['S U M M I T','#263036'],['NORTHLINE','#02434a']].map(q=>lettering(...q));
 function sign(m,x,y,z,w,h,angle,range=190){add(m,wallSign,x,y,z,w,h,1,0xffffff,angle,range,false)}
 const trim=[0x374752,0x8d9193,0xc8bfb7,0x705849];
 // All accents share existing instance batches. No additional lights.
 function frontage(x,z,w,d,y,top,kind,S,tone,desk){
  const edge=z+S*d*.5,span=top-y,mid=y+span*.5;
  const floors=max(1,Math.round(span/3.42)),stepY=span/floors;
  const frame=kind===3?0x51372f:0x293941;
  const cap=kind===3?0xe0c5a2:0xc1c6c4;
  const bay=kind<2?2.9:3.72;
  const count=max(1,Math.round(w/bay)),sideCount=max(1,Math.round(d/bay));
  // Deep piers on both street axes give the glazing a shadow line.
  for(const s of [-1,1]){
   for(let i=0;i<=sideCount;i+=(kind<2?3:4))
    box(x+s*(w/2+.1),mid,z+d*(i/sideCount-.5),.32,span,.39,tone,masonry,0,360);
   if(kind!==2)for(let i=0;i<=count;i+=(kind===3?3:2))
    box(x+w*(i/count-.5),mid,z+s*(d/2+.1),kind===3?.48:.17,span,.36,kind===3?tone:frame,masonry,0,360);
  }
  if(kind===3)for(let i=2;i<floors;i+=3)
   box(x,y+i*stepY,z,w+.62,.25,d+.62,cap,masonry,0,360);
  if(kind===2)for(let i=1;i<floors;i++){
   const level=y+i*stepY;
   box(x,level,edge+S*.64,w*.78,.24,1.48,0xd4cdc0,masonry,0,240);
   box(x,level+.61,edge+S*1.29,w*.78,.88,.075,0x536f79,brushed,0,220);
   {
    box(x,level+1.09,edge+S*1.29,w*.78,.069,.113,frame,masonry,0,195);
    for(let k=-2;k<=2;k++)
     box(x+k*w*.193,level+.62,edge+S*.67,.095,1.04,1.31,cap,masonry,0,195);
   }
  }
  if(desk)return;
  const storey=proxy;proxy=null;
  // Glazed double doors under the shop canopy, with a stone threshold.
  const door=x+w/12;
  box(door,.11,edge+S*.44,3.85,.16,.94,0x867f75,masonry,0,195);
  box(door,1.42,edge+S*.12,3.38,2.66,.26,frame,masonry,0,195);
  for(const s of [-1,1]){
   box(door+s*.8,1.45,edge+S*.27,1.49,2.33,.065,0x456072,brushed,0,190);
   box(door+s*.19,1.39,edge+S*.35,.047,.82,.09,cap,brushed,0,190);
  }
  fixture(door,2.48,edge+S*1.14,0xffc489,13,8);
  {
   // Illuminated soffit and a pair of deep-set metal window displays.
   box(door,2.685,edge+S*1.08,2.68,.039,.21,0xffe4bd,bright,0,180,false);
   for(const side of [-1,1]){
    const center=door+side*w/6;
    box(center,.41,edge+S*.12,w/6-.48,.74,.32,frame,masonry,0,195);
    box(center,.8,edge+S*.17,w/6-.42,.07,.43,cap,masonry,0,195);
    box(center,1.74,edge+S*.16,.089,1.87,.21,frame,masonry,0,195)
   }
  }
  proxy=storey;
  sheet(lightPool,door,.056,edge+S*1.4,8,5,0xffc798,0,265);
 }
 // Detailed meshes use the same parcel, lobby and collision footprint as
 // their distance models. Keep the latter visible until decoding succeeds.
 const landmarks=[],assets=new Map();
 function landmark(x,z,w,d,h,y,face){
  let asset,height,reach;
  if(x===80&&z===-371){
   asset='art-deco-skyscraper';height=256;reach=1360
  }else if(x< -90&&x> -150&&z>240&&z<290){
   asset='abandoned-hospital-building';height=31;reach=520
  }else if(x===119&&z===49||h<48&&kindOfBlock(x,z)){
   asset='modern-apartment-building';height=min(44,w*1.25,d*1.46);reach=425
  }else return null;
  const lot={asset,x,z,w,d,height,y,face,reach,active:false};
  landmarks.push(lot);return lot
 }
 function kindOfBlock(x,z){
  return x<0&&x>-63&&z< -302&&z> -375||x>323&&x<370&&z>60&&z<150||
   x< -238&&x> -304&&z<0&&z> -74||x>0&&x<73&&z>310&&z<380||
   x< -465&&z>186&&z<268||x>474&&z< -321&&z> -394
 }
 function loadAsset(name){
  if(!G.GLTFLoader||assets.has(name))return;
  assets.set(name,true);
  new G.GLTFLoader().load('./'+name+'.glb',model=>{
   const src=model.scene.children.find(m=>m.isMesh);
   if(!src)return;
   const geo=src.geometry,mat=src.material;geo.computeBoundingBox();
   const centre=geo.boundingBox.getCenter(new V()),size=geo.boundingBox.getSize(new V());
   geo.translate(-centre.x,-geo.boundingBox.min.y,-centre.z);
   geo.scale(1/size.x,1/size.y,1/size.z);
   geo.computeBoundingSphere();
   // Keep the original normal and packed material maps, including their mip chains.
   for(const slot of ['map','normalMap','roughnessMap','metalnessMap']){
    const t=mat[slot];if(!t)continue;
    t.anisotropy=R.capabilities.getMaxAnisotropy();t.needsUpdate=true
   }
   mat.roughness=.86;mat.metalness=.21;mat.envMapIntensity=.95;
   if(night){mat.emissiveMap=mat.map;mat.emissive.setHex(0xd8e6ff);mat.emissiveIntensity=.103}
   for(const lot of landmarks)if(lot.asset===name){
    const mesh=lot.mesh=new G.Mesh(geo,mat);
    mesh.name='Xion City / '+name;mesh.rotation.y=lot.face>0?0:pi;
    mesh.position.set(lot.x,lot.y-.16,lot.z);
    mesh.scale.set(lot.w*.977,lot.height,lot.d*.974);
    mesh.visible=false;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)
   }
   last.x=9999
  },undefined,()=>console.warn('Using local distance model for '+name))
 }
 function updateLandmarks(p){
  for(const q of landmarks){
   const dist=(q.x-p.x)**2+(q.z-p.z)**2;
   if(dist<(q.reach+85)**2)loadAsset(q.asset);
   if(q.mesh)q.mesh.visible=q.active=dist<(q.reach+(q.active?42:0))**2
  }
 }
 const drum=new G.CylinderGeometry(.5,.5,1,48,1,true);
 const ring=new G.CylinderGeometry(.5,.5,1,48);
 const curved=glazing(metal(0xffffff,.39,.23,{map:fronts[1].map,emissiveMap:fronts[1].emissiveMap,emissive:fronts[1].emissive,emissiveIntensity:fronts[1].emissiveIntensity}),1,8,6,true);
 function terraces(x,z,w,d,y,top,h,kind){
  const seed=Math.floor(abs(x*31+z*17)),r=mulb(seed);
  const stone=seed%2?0xe3d8c5:0xb3c1c4,rail=seed%3?0x394e5e:0x9a7648;
  const floors=max(1,Math.round((top-y)/3.42)),pitch=(top-y)/floors;
  if(h>46&&(seed%3===1||h>120)||x===85&&z===116){
   // Curving bays intersect the main slab. Thin projecting floor edges
   // define the silhouette instead of painting horizontal lines on glass.
   const tall=x===85&&z===116?38:top+2+7*r(),side=x>0?-1:1;
   const cx=x+side*w*.315,cz=z+d*(r()-.5)*.24;
   const a=w*.417,b=d*.78;
   add(curved,drum,cx,(y+tall)/2,cz,a,tall-y,b,0xffffff,0,970);
   const count=Math.round((tall-y)/3.46);
   for(let j=0;j<=count;j++){
    const height=y+(tall-y)*j/count;
    add(masonry,ring,cx,height,cz,a+.58,.165,b+.56,j%4===0?stone:rail,0,470,false);
    if(night&&j%4===0)add(bright,drum,cx,height-.14,cz,a+.12,.08,b+.13,0xffc38a,0,500,false)
   }
   add(brushed,ring,cx,tall+.36,cz,a+.38,.81,b+.4,rail,0,960);
   add(masonry,ring,cx,tall+1.48,cz,a*.77,1.56,b*.77,stone,0,900);
   add(bright,drum,cx,tall+.72,cz,a+.44,.114,b+.48,night?0xffdfaa:stone,0,730,false)
  }
  if(h>46){
   for(let i=2;i<floors;i+=3){
    box(x,y+i*pitch,z,w+.54,.135,d+.54,rail,brushed,0,420,false)
   }
   for(const s of [-1,1]){
    const dx=s*(w*.5+.18);
    for(let k=-2;k<=2;k++){
     const offset=k*d*.148;
     box(x+dx,(y+top)/2,z+offset,.53,top-y,.18,rail,brushed,0,390,false)
    }
   }
  }else {
   // Stone returns and recessed shadow lines on the old town cornices.
   for(const s of [-1,1]){
    for(let k=1;k<floors;k+=2){
     box(x+s*(w/2+.18),y+k*pitch,z,.48,.2,d+.23,stone,masonry,0,227,false)
    }
   }
  }
 }
 const counters=[],properties=[],venues=createCityVenues({scene,wall,box,front:fronts[4],night,colour,lettering,fixture,occl,lightPool});
 function building(x,z,w,d,h,kind,face,retail=true,desk){
  if(desk?.[0]==='cove')h=10;
  const tone=trim[kind],S=face?1:-1,y=retail?4.65:.07,high=h>53;
  const lot=landmark(x,z,w,d,h,y,S);
  rooflines.push([x,z,w*.5,d*.5,lot?max(h,lot.height):h]);
  if(!desk)wall(x,z,w,d,lot?max(h,lot.height):h);
  if(retail){
   if(!desk)box(x,2.36,z,w,4.65,d,0xffffff,fronts[4],0,high?1230:670);
   box(x,4.67,z,w+.88,.45,d+.88,tone,masonry,0,high?1230:670);
   const edge=z+S*(d/2+.076);
   if(!desk)for(let k=0;k<=6;k++)box(x+w*(k/6-.5),2.29,edge,.36,4.52,.48,tone,masonry,0,195);
   const shop=signs[Math.floor(rand()*signs.length)];
   if(!desk)sign(shop,x,3.63,edge+S*.29,9.2,1.36,face?0:pi);
   else{
    const [id,title,bg,accent]=desk,angle=face?0:pi;
    const spot={id,title,x,z:edge+S*5};
    if(id==='cove'||id==='customs'){
     spot.owner=2;properties.push(spot)
    }else counters.push(spot);
    venues.register(spot,x,z,w,d,S,h,accent);
    const plaque=lettering(title.toUpperCase(),bg);
    sign(plaque,x,3.83,edge+S*.54,14,1.35,angle,350);

    for(const k of [-1,1]){
     box(x+k*3.8,1.48,edge+S*.38,.16,2.96,.18,accent,bright);
    }
    sheet(paint,x,.055,edge+S*3,6,5,accent);
    if(XionRetail.store(id)){
     const motors=id==='motors';
     box(x,3.84,edge+S*.33,w,.98,.28,0x101e29,brushed);
     for(const k of [-1,1]){
      const text=motors?(k<0?'CARS   /   SUV   /   TRUCKS':'MOTORCYCLES'):(k<0?'STREETWEAR':'COLLECTIONS');
      sign(lettering(text,bg),x+k*S*w*.32,3.84,edge+S*.53,motors?13:9,1.04,angle,280);
      box(x+k*(w*.5-.23),2.3,edge+S*.4,.24,4.6,.24,accent,bright);
      if(motors)for(const gap of [6,19,32]){
       const bay=x+k*gap;
       for(const r of [-1,1])sheet(paint,bay+1.92*r,.067,edge+4*S,.105,6.6,accent);
       sheet(paint,bay,.067,edge+S*.77,3.93,.1,accent)
      }
     }
    }
    if(id==='customs'){
     for(const k of [-1,1]){
      sign(lettering(k<0?'PERFORMANCE':'OFF ROAD',bg,'#9bffe5'),x+k*12,3.84,edge+S*.49,7.3,1,angle,235);
      for(const m of [-1,1])sheet(paint,x+k*12+m*2,.071,edge+S*3.93,.114,6.41,accent)
     }
    }
    if(id==='house'||id==='bank'){
     for(const k of [-10,-7,7,10])box(x+k,3.2,edge+S*1.1,.83,6.4,.85,0xe5dcc8);
     box(x,6.5,edge+S*1.1,23,.65,3,0xe5dcc8);
     if(id==='house'){pole(x,edge+S*1.1,8,.09,6.8);box(x+1.65,13.7,edge+S*1.1,3.3,1.9,.08,accent)}
    }
    if(id==='hotel'){
     sign(plaque,x,h*.67,edge+S*.5,26,4,angle,650);
     sign(lettering('★ ★ ★ ★ ★',bg,'#ffd277'),x,6.2,edge+S*.6,12,2,angle,320);
     for(const k of [-1,1])box(x+k*8,4,edge+S*.5,.22,8,.25,accent,bright)
    }
    if(id==='police')for(const k of [-1,1])box(x+k*6,5.2,edge+S*.5,2,.32,.5,k<0?0x208cff:0xff4639,bright)
   }
   if(rand()<.83){
    const side=rand()>.5?1:-1,sideLogo=signs[Math.floor(rand()*signs.length)];
    sign(desk&&(XionRetail.store(desk[0])||['cove','customs'].includes(desk[0]))?lettering(desk[1].toUpperCase(),desk[2]):sideLogo,x+side*(w/2+.035),3.62,z,10.2,1.58,side*pi/2);
    box(x+side*(w/2+.71),2.73,z,1.45,.17,d*.84,kind===3?0x8f4328:ink,masonry,0,190)
   }
   const canopyY=desk?3.09:2.79;
   box(x,canopyY,edge+S*.8,w*.9,.15,1.75,kind===2?0x813325:ink,masonry,0,190);
   box(x,canopyY-.1,edge+S*1.58,w*.88,.105,.08,night?0xffc88d:tone,night?bright:masonry,0,180,false)
  }
  shade(x,z,w*1.84,d*1.84);
  if(desk?.[0]==='cove'){
   // Recessed upper floor, timber fins and a full-width seafront balcony.
   const ledge=z+S*d*.5,plaster=0xe4d5bb,teak=0x814a32;
   box(x,7.03,z,w-4,4.52,d-5,plaster,masonry,0,580);
   box(x,6.99,ledge-S*2.42,w-5,3.86,.18,0x35576a,brushed,0,450);
   box(x,9.48,z,w-1,.49,d-1,plaster,masonry,0,580);
   box(x,9.83,z,w-2,.26,d-2,teak,masonry,0,520);
   box(x,9.13,ledge-S*.86,w-3,.068,.13,0xffcd83,bright,0,250,false);
   for(let j=-14;j<=14;j+=2)box(x+j,7,ledge-S*2.2,.13,4,.32,teak,masonry,0,275);
   for(const k of [-1,1]){
    box(x+k*9,5.42,ledge-S*.32,11,.83,.11,0x6e8b8a,brushed,0,280);
    box(x+k*9,5.89,ledge-S*.32,11,.085,.14,teak,masonry,0,260);
    for(let m=0;m<8;m++)box(x+k*(w*.5-.52-m*.27),2.24,ledge+S*.27,.14,4.44,.4,teak,masonry,0,230);
    box(x+k*10.1,.44,ledge+S*1.2,5.8,.81,1.25,plaster,masonry);
    wall(x+k*10.1,ledge+S*1.2,5.8,1.25,1);
    for(let m=-4;m<=4;m++)box(x+k*10.1+m*.61,1,ledge+S*1.2,.66,.62+.17*cos(m*2),1.06,0x395b38,masonry,0,165)
   }
   return null
  }
  proxy=lot;
  const top=high?h*.72:h;
  box(x,(top+y)/2,z,w,top-y,d,0xffffff,fronts[kind],0,high?1230:670);
  box(x,top,z,w+.5,.73,d+.5,tone,masonry,0,high?1100:650);
  if(high){
   const tw=w*(.58+rand()*.32),td=d*.8;
   box(x,(top+h)/2,z,tw,h-top,td,0xffffff,fronts[1-kind],0,1200);
   box(x,h,z,tw+.6,1.12,td+.6,ink,masonry,0,1180);
   box(x,h+.46,z,tw+.69,.52,td+.68,kind?cyan:0xffc698,bright,0,1000,false);
   if(rand()<.4){pole(x,z,14,.39,h);box(x,h+14,z,.61,.69,.61,0xff2420,bright,0,780,false)}
   for(const s of [-1,1]){
    for(const t of [-1,1])box(x+s*(w*.5-.57),top*.5,z+t*(d/2-.41),1.45,top,1.52,tone,masonry,0,850);
    for(const t of [-1,1])box(x+s*tw/2,(top+h)/2,z+t*td/2,.48,h-top,.48,tone,masonry,0,865);
    if(night)box(x+s*(w/2+.17),top*.5,z+S*d*.41,.13,top,.42,kind?cyan:0xffad67,bright,0,690,false)
   }
   for(let j=15;j<top;j+=17.2)box(x,j,z,w+.26,.52,d+.26,tone,masonry,0,530)
  }else{
   box(x,h-.87,z,w+.31,.26,d+.31,0x403e39,masonry,0,360)
  }
  if(retail)frontage(x,z,w,d,y,top,kind,S,tone,desk);
  if(!lot)terraces(x,z,w,d,y,top,h,kind);
  box(x,h+1.42,z,w*.38,3,d*.43,0x73777c,masonry,0,700);
  box(x,h+3,z,w*.39,.21,d*.44,ink,masonry,0,360);
  for(const s of [-1,1]){
   box(x+s*w*.094,h+3.37,z,w*.137,.63,d*.29,0x9da5a4,masonry,0,360);
   add(brushed,cyl,x+s*w*.094,h+3.72,z,w*.1,.12,w*.1,0x313d43,0,210)
  }
  proxy=null;return lot
 }
 // The tree atlas and close models match the circuit's woodland species.
 const seaBreeze={value:0};
 const canopy=[],atlas=photoLoader.load('./scenery/treeline.webp');atlas.encoding=G.sRGBEncoding;
 const leaf=new G.MeshLambertMaterial({map:atlas,alphaTest:.39,side:G.DoubleSide,color:0x74846a});
 // Keep the close woodland meshes. Use a cutout of each species on a
 // rounded crown at street distance, and on the outer sprays of the mesh.
 const avenueReady={value:0};
 const avenue=photoLoader.load('./scenery/avenue.webp',map=>{
  map.anisotropy=R.capabilities.getMaxAnisotropy();
  avenueReady.value=1;
  for(const b of canopy)if(b.crown&&b.far){
   b.far.geometry=b.crown;b.far.material=branches
  }
  lastTrees.x=9999
 });
 const branches=new G.MeshLambertMaterial({map:avenue,alphaTest:.42,side:G.DoubleSide,color:0xffffff});
 branches.onBeforeCompile=s=>{
  s.uniforms.leafWind=seaBreeze;
  s.vertexShader='uniform float leafWind; varying float skyLeaf;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float swing=sin(leafWind*1.07+instanceMatrix[3].x*.2+position.y*4.);
   skyLeaf=smoothstep(.18,1.,position.y);
   transformed.x+=.005*skyLeaf*swing;`);
  s.fragmentShader='varying float skyLeaf;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 crown=diffuseColor.rgb;
   float grey=dot(crown,vec3(.29,.61,.10));
   crown=mix(vec3(grey),crown,.77);
   diffuseColor.rgb=pow(crown,vec3(2.05))*mix(vec3(.104,.12,.135),vec3(.218,.265,.201),skyLeaf);`)
 };
 const species={0:[.003,.503,.493,.994,.47,.91],1:[.509,.504,.997,.994,.51,.989],
   2:[.028,.009,.446,.495,.49,.85],6:[.447,.008,.996,.496,.526,1.117]};
 for(const id of [0,1,2,5,3,4,7,6]){
  const g=new G.PlaneGeometry(1.56,1.04).translate(0,.5,0),{uv,normal}=g.attributes;
  for(let i=0;i<4;i++){uv.setXY(i,(id%4+.008+uv.getX(i)*.984)/4,(1-Math.floor(id/4)+.008+uv.getY(i)*.984)/2);normal.setXYZ(i,0,1,0)}
  let crown;
  if(species[id]){
   const [l,b,r,t,centre,width]=species[id];
   crown=new G.PlaneGeometry(1,1,6,6);
   const {position,normal,uv}=crown.attributes;
   for(let j=0;j<position.count;j++){
    const u=uv.getX(j),v=uv.getY(j),x=u-centre;
    const z=(.13-.56*x*x)*sin(pi*v);
    position.setXYZ(j,x*width,v,z);
    normal.setXYZ(j,x*.87,.73+v*.24,.23);
    uv.setXY(j,l+u*(r-l),b+v*(t-b))
   }
  }
  canopy.push({id,g,crown,items:[],rural:[]})
 }
 function tree(x,z,id=rand()>.5?0:1,h=8+rand()*5){
  if(abs(x+460)<21&&abs(z-226)<59)return;
  const b=canopy[id];
  const angle=rand()*6.28;
  const tone=colour(b.id===5?0xc4c7ad:[0xc0b9a1,0xb4c3ab,0xaca482][Math.floor(angle)%3]);
  b.items.push({x,z,h,angle,tone,tint:colour([0xdce6d2,0xeff0dc,0xc3dccb,0xd8ebde][Math.floor(angle*1.7)%4])});
  shade(x,z,6.5,6.5);
  wall(x,z,.32,.32,h)
 }
 function instances(g,m,n){
  const o=new G.InstancedMesh(g,m,n);o.count=0;o.frustumCulled=false;o.receiveShadow=true;scene.add(o);return o
 }
 function plant(){
  for(const b of canopy){
   // Reserve room for the road's closest trees in the existing LOD batches.
   b.capacity=b.items.length+768;
   b.far=instances(b.g,leaf,b.capacity);
   // r128 allocates instance colours using the current draw count.
   b.far.count=b.capacity;b.far.setColorAt(0,colour(0xffffff));b.far.count=0
  }
  if(!G.GLTFLoader)return;
  Promise.all([new G.GLTFLoader().loadAsync('./scenery/woodland.glb'),photoLoader.loadAsync('./scenery/boughs.webp')]).then(([model,map])=>{
   map.encoding=G.sRGBEncoding;map.flipY=false;map.anisotropy=R.capabilities.getMaxAnisotropy();
   const m=new G.MeshStandardMaterial({map,alphaTest:.478,side:G.DoubleSide,roughness:.86,vertexColors:true});
   // Cut the shadow out of the same foliage atlas as the visible branches.
   const foliageDepth=new G.MeshDepthMaterial({map,alphaTest:.465,side:G.DoubleSide,depthPacking:G.RGBADepthPacking});
   // Both sides of a leaf share its crown normal. The sun is visible through
   // a thin blade, and wind moves its tip in both colour and shadow passes.
   const sway=s=>{
    s.uniforms.seaBreeze=seaBreeze;
    s.vertexShader='uniform float seaBreeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float tip=step(.5,max(uv.x,uv.y))*(1.-fract(uv.y*2.))*position.y;
     float phase=dot(instanceMatrix[3].xz,vec2(.233,.173))+position.y*2.3;
     transformed.xz+=vec2(.0041,.0019)*tip*(sin(phase+seaBreeze*1.47)+.5*sin(phase*3.13+seaBreeze*2.12));`)
   };
   foliageDepth.onBeforeCompile=sway;
   m.onBeforeCompile=s=>{
    sway(s);
    s.uniforms.sunOverTrees={value:SD};
    s.uniforms.extraLeaf={value:avenue};s.uniforms.avenueReady=avenueReady;
    s.fragmentShader='uniform sampler2D extraLeaf;uniform float avenueReady;uniform vec3 sunOverTrees;\n'+s.fragmentShader
     .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      if(max(vUv.x,vUv.y)>.5)normal=normalize(vNormal);`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(max(vUv.x,vUv.y)>.5){
       vec2 spray=fract(vUv*2.);
       vec4 blade=texture2D(extraLeaf,vec2(.018,.686)+spray*vec2(.461,.286));
       float speckle=dot(blade.rgb,vec3(.25,.67,.08));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.68+1.32*speckle)*vec3(1.09,1.04,.94),avenueReady);
       vec3 sunEye=mat3(viewMatrix)*sunOverTrees;
       float transmission=max(0.,-dot(sunEye,normal));
       float gleam=pow(max(0.,dot(-normalize(vViewPosition),sunEye)),3.);
       float leafLight=(.48+transmission+gleam*1.4)*(.48+speckle*1.41);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.27,.56,.17))),.19);
       totalEmissiveRadiance+=sqrt(diffuseColor.rgb)*vec3(1.19,1.03,.62)*leafLight*${night?'.016':dawn?'.132':'.089'};
      }`)
   };
   for(const b of canopy){
    const src=model.scene.getObjectByName('tree'+b.id);
    if(!src)continue;
    lastTrees.x=9999;b.near=instances(src.geometry,m,b.capacity);
    b.near.castShadow=true;b.near.customDepthMaterial=foliageDepth;
    b.near.count=b.capacity;b.near.setColorAt(0,colour(0xffffff));b.near.count=0
   }
  }).catch(()=>console.warn('City using tree atlas'))
 }
 const lastTrees=new V(9999,0,9999),treeWhite=colour(0xffffff);
 function woods(){
  if(C.position.distanceToSquared(lastTrees)<.16)return;
  lastTrees.copy(C.position);
  for(const b of canopy){
   b.far.count=0;if(b.near)b.near.count=0;
   if(C.position.x<120&&!b.items.length)continue;
   const stands=C.position.x<120?[b.items]:C.position.x>1100?[b.rural]:[b.items,b.rural];
   for(const stand of stands)for(const t of stand){
    const dx=C.position.x-t.x,dz=C.position.z-t.z,d2=dx*dx+dz*dz;
    if(d2>550**2)continue;
    const range=b.crown&&avenueReady.value?68:(t.nearTint?72:106);
    const near=b.near&&d2<range*range,o=near?b.near:b.far;
    if(o.count>=b.capacity)continue;
    dummy.position.set(t.x,t.y??.034,t.z);dummy.rotation.set(0,near?t.angle:Math.atan2(dx,dz),0);
    o.setColorAt(o.count,near?t.nearTint||t.tone||treeWhite:t.tint);
    dummy.scale.setScalar(t.h);
    if(!near&&b.crown&&avenueReady.value)dummy.scale.x*=.82+.18*(1.+sin(t.x*3.+t.z));
    dummy.updateMatrix();o.setMatrixAt(o.count++,dummy.matrix)
   }
   for(const mesh of [b.far,b.near])if(mesh?.count){
    mesh.instanceMatrix.updateRange.count=mesh.count*16;
    mesh.instanceColor.updateRange.count=mesh.count*3;
    mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
   }
  }
 }
 const wheelGroup=new G.Group();scene.add(wheelGroup);
 function wheel(x,z){
  wheelGroup.position.set(x,33,z);wall(x,z,21,14,12);
  for(const s of [-1,1])for(const h of [-12,12])rod([x+h,0,z+s*6],[x,33,z+s*1.42],1,0xd7d3c8,770);
  const rim=new G.Mesh(new G.TorusGeometry(27,.55,8,80),basic(0xffa96c,1.66));wheelGroup.add(rim);
  const spokes=[],cabins=instances(cube,metal(0x963221,.37,.32),28);
  wheelGroup.add(cabins);
  for(let i=0;i<28;i++){
   const a=i*pi/14;
   spokes.push(0,0,0,cos(a)*27,sin(a)*27,0)
  }
  const rays=new G.BufferGeometry();rays.setAttribute('position',new G.Float32BufferAttribute(spokes,3));
  wheelGroup.add(new G.LineSegments(rays,new G.LineBasicMaterial({color:0xdeebee})));
  wheelGroup.userData.cabs=cabins
 }
 // The crescent hotel occupies just the north-east lawn at Sculpture Park.
 // Use the podium for collision, leaving both park paths and the quay open.
 function hotel(x,z){
  const pearl=0xe7dcc6,bronze=0x89634d;
  const banner=lettering('M I R A   /   AZURE','#132636','#ffe3b4');
  shade(x,z,74,72);wall(x,z,42,37,88);
  box(x,2.56,z,42,5.1,37,0xffffff,fronts[4],0,700);
  box(x,5.1,z,44,.44,39,pearl,masonry,0,700);
  for(const s of [-1,1]){
   box(x,4.71,z+s*18.92,43,.18,.46,0xffdb99,bright,0,480,false);
   for(let j=-5;j<=5;j++)box(x+j*4,2.43,z+s*18.69,.44,4.86,.47,bronze,brushed,0,295);
   for(let j=-4;j<=4;j++)box(x+s*21.13,2.43,z+j*4,.52,4.86,.47,bronze,brushed,0,295)
  }
  box(x,4.05,z+20.1,17,.61,6.5,bronze);
  box(x,3.69,z+23.3,16.7,.12,.12,0xffdb99,bright);
  sign(banner,x,4.26,z+23.4,10,1.56,0,375);
  for(const s of [-1,1])pole(x+s*7.5,z+22,4,.4,0,bronze);
  for(const s of [-1,1]){
   const u=x+s*8,v=z+s*3,n=s<0?23:14,h=n*3.44,roof=h+5;
   add(curved,drum,u,5+h*.5,v,22,h,27,0xffffff,0,1230);
   for(let i=0;i<=n;i++){
    const balcony=i%4===0||i===n,y=5+i*3.44;
    const a=balcony?25.6:23.9,b=balcony?30.8:29;
    add(masonry,ring,u,y,v,a,balcony?.48:.23,b,pearl,0,balcony?920:540,false);
    add(brushed,drum,u,y+.63,v,a-.34,.72,b-.34,0x567480,0,510,false);
    if(balcony)add(bright,drum,u,y-.23,v,a+.04,.09,b+.04,0xffcd89,0,740,false)
   }
   for(let j=0;j<24;j++){
    const a=j*pi/12;
    if(s*sin(a)<-.59)continue;
    box(u+sin(a)*11.2,5+h*.5,v+cos(a)*13.72,.32,h,.69,j%4?bronze:pearl,brushed,a,680,false)
   }
   add(curved,drum,u,roof+1.94,v,17,3.8,21,0xffffff,0,1040);
   add(masonry,ring,u,roof+3.95,v,20,.54,24,pearl,0,1040);
   add(bright,drum,u,roof+3.64,v,19.83,.15,23.78,0xffdb9a,0,980,false);
   sign(banner,u,roof+1.92,v+10.59,11.1,1.96,0,565)
  }
 }
 function square(x,z,w,d,fun){
  for(const s of [-1,1])for(const t of [-1,1]){
   const u=x+s*w*.284,v=z+t*d*.279;
   if(x===-83&&z===-81&&s===1&&t===-1){
    // Keep the seeded layout of all subsequent lots unchanged.
    for(let i=0;i<40;i++)rand();
    hotel(u,v);continue
   }
   sheet(meadow,u,.047,v,w*.39,d*.39);
   for(let i=0;i<10;i++)tree(u+(rand()-.5)*w*.31,v+(rand()-.5)*d*.33,i%3,9+rand()*5)
  }
  if(fun)wheel(x,z);
  else{
   wall(x,z,18,18,3);
   add(brushed,cyl,x,.55,z,18,1,18,0x495561);
   add(brushed,new G.TorusGeometry(1,.097,9,56),x,9,z,8.9,8.9,8.9,0xc29752,.64,650,true,.15,.17);
   add(bright,new G.TorusGeometry(1,.047,8,56),x,9,z,7.38,7.38,7.38,0xffbd65,-.53,590,false,-.13,.36)
  }
 }
 function station(x,z){
  const m=lettering('V O L T   /   98','#08252c','#84fded');
  box(x,6.4,z,40,1.06,22,ink);box(x,6.59,z,40.1,.28,22.1,cyan,bright);
  for(const s of [-1,1]){
   sign(m,x+20.08*s,6.18,z,6.8,.87,s*pi/2);sign(m,x,6.18,z+11.1*s,6.8,.87,s>0?0:pi);
   for(const k of [-1,0,1]){
    const u=x+k*12,v=z+6*s;
    box(u,.16,v,3.2,.27,1.54,0xbfbeb6);wall(u,v,3.2,1.54,6);
    box(u,3.1,v,.61,6,.59,0x444d57);
    box(u+1,1.19,v,.89,2.11,.76,0x23676e);
    box(u+1,1.55,v,.94,.65,.79,ink);box(u+1,1.55,v+.41*s,.58,.4,.05,cyan,bright);
    box(u,5.82,v,4,.06,.74,white,bright);
    fixture(u,5.36,v,0xc4f5ff,68,15)
   }
  }
  pole(x-18,z-16,9,.34);
  sign(m,x-18,8.72,z-16,6.7,1.36,-pi/2);sign(m,x-18,8.72,z-16,6.7,1.36,pi/2);
  if(night)sheet(lightPool,x,.057,z,60,35,cyan);
  // Folded eaves, canopy ribs and a line of recessed forecourt lights.
  box(x,6.97,z,40.5,.18,22.45,0xcbd4cb,brushed);
  box(x,6.29,z,40.14,.46,22.12,0x15515a);
  box(x,5.9,z,40.46,.095,22.39,0xb2f3ee,bright);
  box(x,5.82,z,38.4,.14,20.5,0xbeb9ad);
  for(let i=-9;i<=9;i++)box(x+i*2,5.73,z,.089,.13,20,0x615a55,brushed,0,195,false);
  for(const s of [-1,1]){
   for(let i=-4;i<=4;i++)box(x+4*i,5.66,z+s*8,1.31,.078,.61,0xffe9ce,bright,0,195,false);
   for(const k of [-1,0,1]){
    const u=x+12*k,v=z+s*6;
    box(u,.29,v,3.29,.09,1.62,0xe8ab4a);
    box(u,.99,v,.78,1.43,.8,0x163339);
    box(u,5.4,v,1.03,.76,1.05,0x347579);
    for(const t of [-1,1]){
     pole(u-1.16,v+t*.57,1.28,.125,.2,0xe89715);
     pole(u-1.16,v+t*.57,.15,.133,1.22,ink);
     box(u+1,1.58,v+t*.415,.54,.29,.048,0x92cfd3,bright);
     for(let j=0;j<3;j++)box(u+.78+j*.22,1.17,v+t*.4,.145,.084,.04,[0xe3b12c,0xce4141,0x358a6f][j],masonry,0,110,false)
    }
    const hose=[[.48,2.08],[.29,2.16],[.18,1.94],[.29,.54],[.48,.41],[.58,.56],[.6,1.25]];
    for(let j=1;j<hose.length;j++){
     const [a,b]=hose[j-1],[c,d]=hose[j];
     rod([u+a,b,v+.47*s],[u+c,d,v+.47*s],.049,ink,130)
    }
    shade(u,v,6.7,4.2);
    for(const j of [-1,1])sheet(paint,u+j*3.3,.046,v,.095,8,ivory)
   }
  }
  shade(x,z,48,30)
 }
 // South Docks. Each livery shares one weathered atlas for corrugations,
 // recessed double doors, locking bars, castings and roof ribs.
 const salt=mulb(71487),hoists=[],freight=[],steel=0x30434a,oxide=0xc65023;
 const containerGeo=cube.clone(),uvBox=containerGeo.attributes.uv;
 for(let i=0;i<24;i++){
  const end=i<8,roof=i>=8&&i<16;
  uvBox.setXY(i,(end?0:roof?.5:0)+uvBox.getX(i)*(end||roof?.499:1),(end||roof?0:.5)+uvBox.getY(i)*.499)
 }
 for(const [name,base] of [['AZURE','#126471'],['KORAL','#a43f25'],['NORTHLINE','#253e60'],['PACIFIC','#9a8349'],['SEAWAY','#708180']]){
  const map=cv(1024,512,(c,w,h)=>{
   c.scale(w/1024,h/512);
   const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
   rect(base,0,0,1024,512);
   for(let i=0;i<38;i++){
    const x=i*27;
    rect('#050e1645',x,0,13,256);rect('#000b1749',x,0,3,256);rect('#fff7d44b',x+12,0,3,256);
    if(i>=19){rect('#11192755',x,256,11,256);rect('#fff4cf55',x+12,256,4,256)}
   }
   const grad=c.createLinearGradient(0,0,0,256);
   grad.addColorStop(0,'#050914aa');grad.addColorStop(.12,'#fff9eb10');grad.addColorStop(.8,'#00000004');grad.addColorStop(1,'#241806a6');
   rect(grad,0,0,1024,256);
   c.font='italic 900 95px sans-serif';c.fillStyle='#ede9d6';c.fillText(name,147,152,631);
   for(let i=0;i<3;i++){c.beginPath();c.moveTo(48+i*18,150);c.lineTo(77+i*18,83);c.lineTo(90+i*18,83);c.lineTo(61+i*18,150);c.fill()}
   c.font='bold 17px monospace';c.fillText('XRU  '+(salt()*900000+100000|0)+'  3',821,42);c.fillText('45G1',821,64);
   for(let j=0;j<2;j++){
    const x=j*256;
    for(let k=0;k<4;k++){
     rect('#0a11154a',x+17,282+52*k,224,35);rect('#ffffff44',x+17,314+52*k,224,3)
    }
    rect('#08161b',x+251,256,9,256);
    for(const u of [x+46,x+206]){
     rect('#0b19229a',u,266,13,242);rect('#a9b2b2',u,265,8,237);rect('#faf3db',u,265,3,237);
     for(const y of [280,360,450,482])rect('#5d686a',u-7,y,21,6);
     rect('#d6ceb9',u-16,428,52,7)
    }
    c.fillStyle='#f9efce';c.font='bold 19px monospace';c.fillText(j?'MAX GROSS':'XRU  4501',x+66,311);c.fillText(j?'30 480 KG':'IC  22G1',x+66,339)
   }
   for(const [y,len] of [[0,1024],[256,512]]){
    for(const v of [y,y+242]){
     rect('#132027b5',0,v,len,14);rect('#fbf5e358',0,v,len,3);
     for(const x of [0,len-22]){rect('#797a6e',x,v,22,14);rect('#131e1e',x+4,v+3,14,7)}
    }
   }
   for(let i=0;i<12000;i++)rect(salt()>.5?'#19130824':'#fefdec1c',salt()*1024,salt()*512,1+salt()*3,1+salt()*2);
   for(let i=0;i<225;i++)rect('#5827074d',salt()*1024,salt()*24,1+salt()*3,salt()**3*98);
   for(const u of [758,304]){
    c.save();c.translate(u,u===758?199:408);c.rotate(pi/4);rect('#eee9c7',-14,-14,28,28);rect('#f39c27',-11,-11,22,22);c.restore()
   }
  });
  map.anisotropy=R.capabilities.getMaxAnisotropy();
  freight.push(metal(0xffffff,.68,.23,{map,bumpMap:map,bumpScale:.025}))
 }
 const yardMat=tiled(metal(0x95938c,.87,.04,{map:stoneTex,bumpMap:patina,bumpScale:.035}),17,19);
 const terminalSigns=['FAIZ    /    WEST  01','FAIZ    /    EAST  02'].map(t=>lettering(t,'#102c38','#ffe4a5'));
 const cargoName=lettering('FAIZ   /   SOUTH DOCKS','#173345','#f7f5de');
 const cabinGlass=metal(0x183b4e,.18,.43,{emissive:night?0x335366:0x000000});
 function container(x,y,z,m,ship=false){
  add(freight[m],containerGeo,x,y+1.435,z,12.18,2.86,2.49,0xffffff,0,ship?850:570,!ship);
  if(ship)return;
  for(const s of [-1,1]){
   box(x+s*6.05,y+1.44,z,.17,2.86,2.54,0x555855,brushed,0,190,false);
   box(x,y+2.8,z+s*1.25,12.17,.115,.087,0x494846,brushed,0,190,false)
  }
 }
 function gantry(x,z,side){
  const paint=side>0?oxide:0xe78127;
  // Tapered portal legs and triangulated cantilever over the berth.
  const beam=(a,b,w,h,c=paint,range=740)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
   add(masonry,cube,x+(a[0]+b[0])/2,(a[1]+b[1])/2,z+(a[2]+b[2])/2,w,hypot(dx,dy,dz),h,c,Math.atan2(dx,dz),range,true,Math.atan2(hypot(dx,dz),dy))
  };
  for(const s of [-1,1]){
   const u=s*3.5;
   for(const t of [-1,1]){
    const v=10*t;
    box(x+u,1.12,z+v,2.08,1.16,5.36,steel);wall(x+u,z+v,2.1,5.4,3);
    for(let i=-2;i<=2;i++)add(brushed,cyl,x+u,.61,z+v+i*1.02,1.03,2.12,1.03,0x182229,0,230,false,0,pi/2);
    beam([u,1.56,v],[u,27,t*4.5],1.27,1.43);
    beam([u,2,v],[u,11,0],.43,.47);
    beam([u,27,t*6],[u,46,1],.84,.91);
    box(x,2,z+v,8.36,.81,1.82,paint,masonry,0,670);
    wall(x,z+v,8.32,1.9,2.48);
    box(x+u,2.65,z+v,1.44,.39,1.64,amber)
   }
   for(const y of [10,18,26])beam([u,y,-9+y*.16],[u,y,9-y*.16],.63,.77);
   for(const y of [29,32.25])beam([u,y,-25],[u,y,81],.63,.71,paint,940);
   for(let k=0;k<22;k++){
    const v=-25+k*4.81;
    beam([u,k%2?32:29,v],[u,k%2?29:32,v+4.81],.26,.29,paint,780);
    if(k%2===0)beam([-3.5,32,v],[3.5,32,v],.39,.41)
   }
   for(const v of [-24,-13,28,52,80])rod([x+u,46,z+1],[x+u,32.45,z+v],.125,steel,965);
   box(x+u,46.56,z+1,.47,.46,.47,0xff3322,bright,0,960,false);
   for(const v of [-21,4,32,61]){
    box(x+u,28.52,z+v,1.21,.24,1.36,0xffefc2,bright,0,730,false);
    if(night)sheet(lightPool,x+u,.064,z+v,26,29,0xffc581)
   }
  }
  box(x,46,z+1,8.4,.85,1.31,paint,masonry,0,890);
  box(x,27.63,z,9.61,1.54,24.61,paint,masonry,0,810);
  box(x,30.77,z-18,7.93,5.51,12.19,0xd3cfc0,masonry,0,800);
  sign(cargoName,x,30.92,z-24.12,7.41,1.65,pi,580);
  for(let i=0;i<10;i++)box(x+4.01,30.6,z-22+i*.86,.12,2.3,.42,steel,brushed,0,350);
  box(x+4.5,25.39,z+5,3.26,3.12,4.6,0xe8d9b8,masonry,0,630);
  box(x+4.5,25.56,z+5,3.35,1.79,4.69,0xffffff,cabinGlass,0,630);
  for(let i=0;i<4;i++){
   const h=5+i*5;
   box(x-4.65,h,z-6,2.76,.23,6.27,steel,brushed,0,460);
   beam([-5,h,-8],[-5,h+5,-4],1.32,.2,steel,410);
   for(const q of [-1,1])box(x-5.94,h+.62,z-6+q*2.84,.09,1.33,.09,amber);
   box(x-5.94,h+1.23,z-6,.08,.078,5.77,amber)
  }
  // The suspended load stays above all playable traffic.
  const travel=new G.Group(),lift=new G.Group();
  scene.add(travel);travel.add(lift);
  const cargo=new G.Mesh(containerGeo,freight[side>0?0:1].clone());cargo.scale.set(12.18,2.86,2.49);lift.add(cargo);
  const pick=new G.Mesh(cube,brushed.clone());pick.scale.set(12.21,.61,2.59);pick.position.y=1.76;lift.add(pick);
  const cables=new G.InstancedMesh(cyl,brushed.clone(),4);for(let j=0;j<4;j++)cables.setColorAt(j,colour(steel));cables.frustumCulled=false;travel.add(cables);
  hoists.push({x,z,travel,lift,cables,phase:salt()*6.28})
 }
 function workPort(a){
  for(const {x,z,travel,lift,cables,phase} of hoists){
   travel.visible=(a.pos.x-x)**2+(a.pos.z-z)**2<425**2;
   if(!travel.visible)continue;
   const t=a.worldT*.196+phase;
   travel.position.set(x,28.7,z+29+39*sin(t));
   const length=7+4*sin(t)**6;lift.position.y=-length-2;
   let i=0;
   for(const u of [-1,1])for(const v of [-1,1]){
    dummy.position.set(2.98*u,-length*.5,v);dummy.scale.set(.083,length,.083);dummy.rotation.set(0,0,0);dummy.updateMatrix();cables.setMatrixAt(i++,dummy.matrix)
   }
   cables.instanceMatrix.needsUpdate=true
  }
 }
 function freighter(x){
  // A tapered bow and a dark boot stripe sit just above the waterline.
  const hull=new G.Shape();
  [[-78,-9],[48,-11],[66,-8],[81,0],[66,8],[48,11],[-78,9]].forEach(([u,v],i)=>hull[i?'lineTo':'moveTo'](u,v));
  hull.closePath();
  const body=new G.ExtrudeGeometry(hull,{depth:1,bevelEnabled:false}).rotateX(-pi/2);
  for(const [y,h,c] of [[-3.3,2.82,0x95452e],[-.48,5.25,0x172e3a],[4.77,.33,0xc6b999]])add(masonry,body,x,y,609,1,h,1,c,0,1020,false);
  for(let i=-3;i<=3;i++)for(let k=-2;k<=2;k++){
   const levels=k===0?1:1+Math.floor(salt()*3);
   for(let j=0;j<levels;j++)container(x+i*12.44,5.12+j*2.87,609+k*2.64,salt()*5|0,true)
  }
  for(let i=0;i<4;i++){
   const w=i===3?21:16-i*.84;
   box(x-59,6.62+i*3.1,609,w,3.15,14,0xe3ded0,masonry,0,925,false);
   box(x-59,8.18+i*3.1,609,w+.9,.26,14.73,steel,masonry,0,840,false);
   for(let j=-4;j<=4;j++)box(x-59+j*w/10,6.89+i*3.1,601.92,w*.077,1.17,.24,night?0xffcd84:0x173345,night?bright:brushed,0,620,false)
  }
  box(x-59,22,609,.34,11,.34,white,masonry,0,780);
  for(let j=0;j<3;j++)box(x-59,21+j*2,609,8-j*2,.26,.29,white,masonry,0,770);
  box(x-71,11,609,5,12,6,oxide,masonry,0,855);
  box(x-71,17.4,609,5.14,2,6.13,steel,masonry,0,855);
  sign(cargoName,x+29,2.61,598.52,18,2.45,pi,570)
 }
 function terminal(x,z,w,d,east){
  // Preserve the random stream used by the rest of Port Azure.
  for(let n=0;n<15;n++)rand();
  sheet(yardMat,x,.04,z,w-7,d-7,0xffffff,0,650);
  const stripe=(u,v,l,b,c=amber,a=0)=>sheet(paint,x+u,.054,z+v,l,b,c,a,350);
  for(const s of [-1,1]){
   stripe(s*6,0,.17,99);stripe(s*6.42,0,.084,99,ivory);
   for(let j=-4;j<=4;j++)stripe(s*.17,j*10,.123,5,ivory);
   for(const v of [-41,-26,-12,4,19,44])stripe(s*26,v,36,.13,ivory);
   for(let j=0;j<13;j++)stripe(s*(10+j*2.66),-43,.4,3.4,amber,-s*.53);
   for(const u of [16,34]){
    for(const [j,v] of [-35,-20,-5,11].entries()){
     const px=x+s*u,pz=z+v,n=1+Math.floor(salt()*3);
     for(let k=0;k<2;k++){
      const levels=k?n:1+Math.floor(salt()*n);
      for(let i=0;i<levels;i++)container(px,.066+i*2.91,pz+k*2.7,salt()*5|0);
      wall(px,pz+k*2.7,12.18,2.51,levels*2.91)
     }
     shade(px,pz+1.35,21,10.4);
     for(const t of [-1,1])stripe(s*u+t*6.62,v+1.35,.11,6.34)
    }
   }
   gantry(x+s*24,z+35,s);
   for(const v of [25,45]){stripe(s*26,v,38,.37,steel);stripe(s*26,v+.27,38,.09)}
   const u=x+s*42;
   for(const v of [-38,16]){
    pole(u,z+v,19,.32,0,steel);wall(u,z+v,.43,.43,19);
    box(u,19,z+v,5,.97,.58,steel);
    for(let k=-2;k<=2;k++)box(u+k*.91,19,z+v-.34,.78,.66,.12,0xffeee0,bright,0,425,false);
    if(night){sheet(lightPool,u,.064,z+v,34,41,0xffdaac);fixture(u,12,z+v,0xffe4ce,170,27)}
   }
   for(let j=0;j<7;j++){
    const px=x+s*(11+j*5.48),pz=z-47.8;
    wall(px,pz,4.91,.68,1.07);box(px,.58,pz,4.91,1.07,.68,0x989b96);
    box(px,.71,pz-.36,4.75,.47,.052,steel);
    for(let k=-2;k<=2;k++)add(paint,cube,px+k*.9,.71,pz-.4,.44,.47,.049,amber,0,225,false,0,-.29)
   }
   box(x+s*7.8,3.54,z-46.5,.57,7.08,.65,steel);wall(x+s*7.8,z-46.5,.67,.68,7);
   for(const j of [-1,1]){pole(x+s*7.8,z-46.5+j*1.19,1.28,.28,0,amber);pole(x+s*7.8,z-46.5+j*1.19,.32,.29,.72,ink)}
  }
  box(x,7.29,z-46.5,16.64,1.73,1.45,steel);
  sign(terminalSigns[east?1:0],x,7.29,z-47.26,11.91,1.62,pi,375);
  for(const u of [-4,4])box(x+u,6.39,z-46.5,1.71,.072,.65,0xffedae,bright,0,340,false);
  freighter(x)
 }

 for(const b of blocks){
  const {i,j,x,z,w,d}=b,key=i*10+j,core=i>=2&&i<=5&&j>=3&&j<=5;
  // Reserve the North Beach square. Keep the same seed for the next block.
  if(key===61){for(let j=0;j<160;j++)rand();continue}
  if([33,43,15,76].includes(key)){square(x,z,w,d,key===43);continue}
  if(key===44){
   station(43,51);building(119,49,41,46,38,2,true,true,['bank','Xion Bank','#10504b',0x63e4bc]);
   building(85,116,96,32,17,1,false,true,['police','Police Station','#132f61',0x74cfff]);
   for(let i=0;i<12;i++)sheet(paint,25+i*3.42,.04,90,.13,6.1,ivory);
   for(let j=0;j<4;j++)tree(16,35+j*28,3,12.3+rand()*3);
   continue
  }
  if(key===17||key===77){terminal(x,z,w,d,key===77);continue}
  if(key===34||key===41||key===55){
   const h=key===34?172:139;
   proxy=building(x,z,w*.48,d*.55,h,1,true,true,key===34?['hotel','Crown Grand','#472c1b',0xffc76c]:key===41?['house','President’s House','#18392e',0x48c295]:null);
   box(x,h+7,z,w*.27,15,d*.32,0x303840,brushed,0,1350);
   box(x,h+24,z,.92,35,.92,0xe0d6c7,brushed,0,1350);
   proxy=null;
   for(const s of [-1,1])for(let n=-2;n<=2;n++)tree(x+s*(w*.5-8),z+n*19,3,13);
   for(const s of [-1,1])for(let n=-3;n<=3;n++){
    sheet(paint,x+n*4,.042,z+s*(d*.5-10),.12,7,white);
    if(n%2===0)parks.push([x+n*4+1.9,z+s*(d*.5-10),s===1?pi:0])
   }
   continue
  }
  const blockHeight=(core?52:(i===0||i===7||j===7)?10:j===1||j===6?19:30)+rand()*(core?62:23);
  for(const s of [-1,1])for(const t of [-1,1]){
   const bw=w*(.262+rand()*.135),bd=d*(.26+rand()*.139),q=x+s*(w/2-8-bw/2),r=z+t*(d/2-8-bd/2);
   const mart=s===-1&&t===1&&(key===53||key===45);
   const sujal=s>0&&t<0&&(key===73||key===67);
   if(rand()<.13&&!mart&&!sujal){
    // The showroom occupies part of the old grove. Keep the trees east of it.
    const grove=key===45&&t<0?129:q;
    for(let k=0;k<3;k++)tree(grove-8+k*8,r,2,11);continue
   }
   if(j===6&&((i===1&&s<0)||(i===6&&s>0))&&t<0)continue;
   const ht=clamp(blockHeight*(.48+rand()*.71),10,146);
   const kind=ht>47?rand()<.5?1:0:rand()>.51?2:3;
   // Both stores face the avenue just south of the starting point.
   if(t<0&&key===45&&s<0)building(68,192,82,39,ht,kind,false,true,['motors','Xion Motors','#10232e',0x67e1ef]);
   else if(t<0&&key===35&&s>0)building(-50,189.5,46,34,ht,kind,false,true,['threads','Xion Threads','#532739',0xffbb94]);
   else if(sujal)building(q,r,bw,bd,ht,kind,false,true,key===73?
    ['cove','Sujal’s Cove Villa','#17453e',0xf2c27e]:['customs','Sujal Customs','#182b38',0x53dbcb]);
   else building(q,r,bw,bd,ht,kind,t>0,true,mart?(key===53?['food','Meera Mart','#9d4029',0xff8159]:['gear','Kabir Market','#43236a',0xc699ff]):null)
  }
  for(const s of [-1,1]){
   for(let k=-1;k<2;k++){
    tree(x+k*w*.29,z+s*(d/2-3.01),i===0||j>5?3:rand()*3|0);
    if(k!==0)tree(x+s*(w/2-3.95),z+k*d*.27,j===4||i===7?3:1,9+rand()*4)
   }
   if(i%2===0)parks.push([x+s*13,z+s*(d/2+2.03),s>0?-pi/2:pi/2])
  }
 }
 // Double rows of broadleaf trees on the wide avenues. Keep the stream
 // used by property placement and the pedestrian corridor independent.
 const boulevard=mulb(96551);
 function streetTree(x,z,h,id=0){
  const a=boulevard()*pi*2;
  const b=canopy[id<2&&a<1.56?7:id];
  const tint=colour([0xbac7b1,0x98b299,0xd3c8a6,0xaabd9f][Math.floor(a)%4]);
  b.items.push({x,z,h,angle:a,tone:tint,tint});
  shade(x,z,h*.91,h*.84);wall(x,z,.43,.43,h)
 }
 for(const [x,z,h,i] of [
  [16.8,104,13.2,1],[16.8,81,11.9,0],[17,24,10.7,1],[17,133,12.5,0],
  [-16.7,48,13.8,0],[-16.4,68,12.1,1],[-15.3,92,13,0],[-16.7,106,12.4,1],
  [19.5,56,10.6,2],[19.5,43,11.9,2],[72,34,14,1],[76,63,12,1],[92,49,13,0]
 ])streetTree(x,z,h,i);
 for(const x of [-16.9,16.9])for(const z of [-32,-52,-72,-108,-128])streetTree(x,z,11+4* boulevard(),boulevard()>.5?0:1);
 for(const b of blocks){
  const {i,j,x,z,d,w}=b;
  if(j===7||j===4&&(i===3||i===4)||i===6&&j===1||i===4&&j===5)continue;
  for(const u of [-1,1])for(const v of [-1,1]){
   const px=x+u*(w/2-5.51),pz=z+v*d*.397;
   if(abs(px+460)<22&&abs(pz-226)<63)continue;
   const nearby=solids.get(cell(px,pz))||[];
   if(nearby.some(q=>abs(q.x-px)<q.w+3.1&&abs(q.z-pz)<q.d+3.1))continue;
   streetTree(px,pz,9.7+boulevard()*5,boulevard()>.4?1:0)
  }
 }

 // Planted medians and ground contact even when real time shadows are off.
 const garden=mulb(86312);
 const needles=new G.BufferGeometry(),shoots=[],hues=[];
 const foliage=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
 for(let i=0;i<42;i++){
  const a=i*2.39996,reach=.24+garden()*.74,height=.5+.48*(1-reach)+garden()*.35;
  const light=.68+.5*garden(),blade=.034+garden()*.055;
  const pt=(t,k)=>{
   const width=k*blade*(1-t*t),r=reach*(.18+.85*t*t);
   shoots.push(r*cos(a)+width*sin(a),height*t*(1.44-.53*t*reach),r*sin(a)-width*cos(a));
   hues.push(light*(.029+.18*t*t),light*(.033+.177*t),light*(.012+.063*t))
  };
  for(let j=0;j<3;j++){
   const a=j/3,b=(j+1)/3;pt(a,-1);pt(a,1);pt(b,1);
   if(j!==2){pt(a,-1);pt(b,1);pt(b,-1)}
  }
 }
 needles.setAttribute('position',new G.Float32BufferAttribute(shoots,3));needles.setAttribute('color',new G.Float32BufferAttribute(hues,3));needles.computeVertexNormals();
 const tuft=(x,y,z,r,h)=>add(foliage,needles,x,y,z,r,h,r,garden()>.5?0xc3b981:0x809881,garden()*pi,149,false);
 function planter(u,v,d,y){
  box(u,y,v,2.21,.041,d,0x3c3c2a,masonry,0,221,false);
  for(let j=-d*.5+.51;j<d*.5;j+=.87)
   for(const t of [-1,1])tuft(u+t*.48,y,v+j,.79,.58+.28*garden())
 }
 const pool=new G.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.29,color:0x0e1724,map:cv(128,256,c=>{
  const fog=c.createRadialGradient(64,69,5,64,69,63);
  fog.addColorStop(0,'#ffffffc9');fog.addColorStop(.65,'#ffffff8c');fog.addColorStop(1,'#ffffff00');
  c.fillStyle=fog;c.fillRect(0,0,128,135);
  const core=c.createLinearGradient(55,0,73,0);
  core.addColorStop(0,'#ffffff00');core.addColorStop(.5,'#ffffffcd');core.addColorStop(1,'#ffffff00');
  c.fillStyle=core;c.fillRect(55,90,18,163)
 })});
 const grate=cv(256,256,(c,w,h)=>{
  c.fillStyle='#333333';c.fillRect(0,0,w,h);
  c.translate(128,128);
  for(let j=0;j<56;j++){
   c.rotate(pi/28);c.strokeStyle='#0c1419';c.lineWidth=6;c.beginPath();c.moveTo(0,58);c.lineTo(0,118);c.stroke();
   c.strokeStyle='#727571';c.lineWidth=2;c.stroke()
  }
  for(const r of [56,79,100,121]){c.strokeStyle='#797774';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,2*pi);c.stroke()}
 });
 const grille=metal(0xd8cbb9,.72,.43,{map:grate}),pit=new G.CircleGeometry(1,24).rotateX(-pi/2);
 for(const b of canopy)for(const t of b.items){
  const {x,z,h}=t,len=h*1.15;
  sheet(pool,x-len*.3,.052,z-len*.4,b.id===5?h*.53:h*.79,len,0xffffff,.6435,385);
  if(b.id===5||abs(x)<18&&z>0){
   add(grille,pit,x,.056,z,1.22,1,1.22,0xffffff,0,190,false);
   if(abs(x)<21||garden()<.32){
    for(let j=0;j<6;j++)tuft(x+.76*sin(j*pi/3),.062,z+.76*cos(j*pi/3),.68,.48+garden()*.46)
   }
  }
 }
 // Leave the wide paths on the kerb side open for pedestrians.
 for(const z of [24,81,104,133]){
  box(17.11,.28,z,3.1,.52,6.86,0xc3b6a1);wall(17.11,z,3.1,6.86,1);
  box(17.11,.11,z,3.18,.1,6.94,0x41403a,brushed);
  shade(17.11,z,6.4,11);planter(17.11,z,6.46,.55)
 }
 const palace=createAzurePalace({scene,night,dawn,wall,add,box,sheet,sign,lettering,fixture,shade,parks,
  brass:brushed,stone:masonry,bright,meadow,lightPool,paint,ring,canopy,colour,patina,grille,pit,foliage,needles});
 // The western bypass dips under a planted deck. Daylight strips run
 // down the soffit to identify the entrance from both directions.
 for(const s of [-1,1]){
  box(-460+s*11.62,3.85,226,1.2,7.7,99,0x656b72);wall(-460+s*11.62,226,1.2,99,8);
  box(-460+s*10.98,1.09,226,.11,.36,99,orange,bright);
  box(-460+s*5.81,7.44,226,.26,.095,99,0xd4f6ff,bright);
  for(let k=0;k<9;k++)box(-460+s*10.95,3.87,180+k*11,.51,7.7,1,0x384554)
 }
 box(-460,8.24,226,27,1.51,99,0x6d726c);sheet(meadow,-460,9.02,226,27,99);
 const tunnel=lettering('WEST   BYPASS','#08463e');
 sign(tunnel,-460,8.18,275.7,8.66,1.32,0);sign(tunnel,-460,8.18,176.3,8.66,1.32,pi);
 // Raised cross-city rail. Its piers sit on the southern pavement.
 for(let i=1;i<7;i++)for(let j=0;j<3;j++){
  const x=X[i]+25+j*40;
  box(x,4,310,1.6,8,1.8,0x697179);box(x,7.46,310,2.4,1.25,6,0x8d9699);wall(x,310,1.6,1.8,8)
 }
 box(0,8.45,310,946,.9,6,0x93999b,masonry,0,1500);
 for(const z of [307.1,312.9])box(0,9.22,z,946,.71,.19,0x45575d,brushed,0,1500);
 for(const x of [-426,426]){
  building(x,329,29,22,14,0,false);
  box(x,10.45,310,31,4.5,8,0x293c4c,masonry,0,940);
  sign(signs[11],x,10.67,305.91,14,2.4,pi,450)
 }
 const metro=new G.Group();scene.add(metro);
 for(let j=0;j<5;j++){
  for(const [y,w,h,d,c] of [[10.48,17.75,3,3.8,0xdfdfd9],[10.78,17.81,1.45,3.84,0x15374b],[9.55,17.8,.24,3.85,0xec6938]]){
   const car=new G.Mesh(cube,metal(c,.3,.48));car.scale.set(w,h,d);car.position.set((j-2)*18.42,y,310);metro.add(car)
  }
 }
 batchRigid(metro);
 // Sailing berths on the east quay.
 for(let k=0;k<10;k++){
  const z=-70+k*32,x=626+rand()*16;
  box(622,-1,z,42,.48,3,0x78583f,masonry,0,830);
  box(x,-1.7,z+6,5.2,1.9,15,white);box(x,-.48,z+6,3.6,1.45,7,ink);
  box(x,.285,z+6,3.7,.16,7,white);pole(x,z+6,18,.14);
  rod([x,17,z+6],[x,-1,z+13],.045,0xb1b6b8)
 }
 const express=lettering('XION  CITY    ↑','#07554f'),docks=lettering('MARINA    ↗','#144650');
 for(const [x,z,angle] of [[0,25,0],[0,-137,0],[0,-330,pi],[312,269,pi],[-318,-128,0]]){
  for(const s of [-1,1])pole(x+10.9*s,z,7.1,.31);
  box(x,7,z,22,.45,.4,0x78848b,brushed);
  for(const s of [-1,1]){
   box(x+5*s,6.52,z,8.53,2,.29,0x576369,brushed);
   sign(s===1?express:docks,x+s*5,6.52,z+.17*cos(angle),8.4,1.85,angle,320)
  }
 }
 // Street furniture gives avenues scale. Narrow poles and trees keep a
 // pedestrian corridor between the kerb and the frontage.
 const cafe=lettering('H A R B O U R  /  COFFEE','#4c241e');
 const cinema=lettering('A T L A S    CINEMA','#2d1429','#ffb474');
 const blue=lettering('P O R T   A Z U R E','#074b61');
 const price=new G.MeshBasicMaterial({map:cv(256,320,(c,w,h)=>{
  c.fillStyle='#071522';c.fillRect(0,0,w,h);
  ['REG','PLUS','98','EV'].forEach((label,i)=>{
   c.fillStyle='#123742';c.fillRect(6,i*76+16,244,70);
   c.fillStyle='#cbeae7';c.font='bold 28px sans-serif';c.fillText(label,14,i*76+61);
   c.fillStyle=i===3?'#71ffdd':'#ffdb82';c.font='bold 41px monospace';c.fillText(['103.6','109.4','113.9',' 14.0'][i],106,i*76+64)
  })
 })});
 const spine=new G.MeshBasicMaterial({map:cv(96,512,(c,w,h)=>{
  c.fillStyle='#176469';c.fillRect(0,0,w,h);c.fillStyle='#bffff1';
  c.textAlign='center';c.font='bold 70px sans-serif';
  [...'VOLT'].forEach((v,i)=>c.fillText(v,48,90+i*98));c.fillRect(15,425,66,6)
 })});

 const shelterGlass=metal(0x50738b,.16,.39,{transparent:true,opacity:.47,depthWrite:false});
 const bench=(x,z)=>{
  box(x,.5,z,2.94,.14,.61,0x925c37,masonry,0,149,false);
  for(let i=0;i<2;i++)box(x,.73+.17*i,z-.31,2.94,.13,.1,0x925c37,masonry,0,149,false);
  for(const k of [-1,1])box(x+k*1.14,.29,z,.094,.55,.61,0x30383a,brushed,0,145,false);
  wall(x,z,2.9,.6,.94);shade(x,z,4.4,2.16)
 };
 for(const b of blocks){
  const {i,j,x,z,d,w}=b;
  if(i===4&&j===4||j===7)continue;
  const y=z-d/2+4.2;
  if((i+j)%3===0){
   const stop=i===4&&j===5?20:x-16;
   box(stop,3.2,y,8.3,.24,2.85,0x333c4a,brushed,0,195);
   box(stop,1.58,y+1.12,7.9,3,.088,0xffffff,shelterGlass,0,190,false);
   for(const k of [-1,1])box(stop+k*3.94,1.58,y+.21,.11,3.15,1.8,ink,brushed,0,190);
   box(stop,2.99,y-1.21,7.85,.099,.098,cyan,bright,0,193,false);
   sign(blue,stop,2.65,y+1,5,.68,pi);
   bench(stop,y+.4)
  }else bench(x+8,y);
  for(const s of [-1,1]){
   const u=x+s*(w*.5-4.82),v=z+s*15;
   box(u,.326,v,2.78,.66,8.16,0xa99e8d,masonry,0,221);
   planter(u,v,7.28,.66);
   wall(u,v,2.8,8.2,1.04);shade(u,v,5,12)
  }
 }
 // West arcade and east coffee house. Bronze fins, recessed shop glazing,
 // limestone and projecting timber ceilings around the station approach.
 const limestone=0xa8a49b,bronze=0x795e46,graphite=0x282f31;
 const arcadeLogos=[
  lettering('G A L L E R I A','#182323','#ffe8bf'),
  lettering('H O U S E   /   0 7','#302621','#ead8b7'),
  lettering('CAFFÈ   LIDO','#204237','#fff2cd')
 ];
 function arcade(x,z,d,n,h){
  const side=x<0?1:-1,face=x+side*6,u=face+side*2,i=n===2;
  const accent=i?0x204237:n?0x584836:graphite;
  const module=d/6;
  box(x,2.35,z,12,4.65,d,0xffffff,fronts[4],0,540);
  wall(x,z,12,d,h);rooflines.push([x,z,6,d/2,h]);
  shade(x,z,22,d+11);
  for(const k of [-1,1]){
   const v=z+k*(d*.5-.24);
   box(x,2.4,v,12.7,4.8,.49,limestone);
   box(x,4.26,v+k*.33,12.9,1.12,.26,accent,brushed);
   sign(arcadeLogos[n],x,4.23,v+k*.475,8,.98,k>0?0:pi,190);
   box(x,.48,v+k*.28,12.6,.87,.22,graphite);
   for(let j=-5;j<=5;j++){
    box(x+j,2.25,v+k*.3,.105,2.76,.24,bronze,brushed,0,190,false)
   }
  }
  for(let k=0;k<=6;k++){
   const v=z+(k-3)*module;
   box(face,2.25,v,.71,4.48,.32,accent,brushed);
   box(face+side*.391,2.17,v,.09,4.32,.14,bronze,brushed,0,190);
   if(k===6)break;
   const mid=v+module*.5;
   box(face+side*.174,.289,mid,.41,.51,module,graphite);
   box(u,3.91,mid,4.47,.21,module,0x7b5133);
   box(u,3.77,mid,2.51,.038,.09,0xffd49a,bright,0,190,false);
   if(k%2===0){
    box(u+side*1.73,1.94,v,.39,3.88,.41,bronze,brushed);
    box(u+side*1.73,.35,v,.51,.63,.53,graphite);
    wall(u+side*1.73,v,.45,.45,4);
    if(night){
     sheet(lightPool,u,.061,mid,12,11,0xffb66a);
     fixture(u,3.66,mid,0xffd6a5,41,9)
    }
   }
   for(let j=0;j<6;j++)box(face+side*(.47+j*.62),3.774,mid,.096,.13,module,0x4d3225,masonry,0,149,false)
  }
  box(x+side*1.89,4.5,z,16.68,1.07,d+.86,accent);
  box(x+side*1.89,5.06,z,16.95,.13,d+1.12,bronze,brushed);
  box(x+side*1.89,3.995,z,16.84,.064,d+1,0xffce94,bright,0,360,false);
  sign(arcadeLogos[n],u+side*2.253,4.52,z,8.67,1.01,side*pi/2,270);
  if(!i){
   box(x,5+(h-5)*.5,z,11.97,h-5,d,0xffffff,fronts[n],0,740);
   for(let k=0;k<=12;k++){
    const v=z+d*(k/12-.5);
    box(face+side*.36,h*.5+2.47,v,1.04,h-4.8,.21,k%3?bronze:limestone,k%3?brushed:masonry,0,540);
    if(k%3===0)box(face+side*.91,h*.5+2.42,v,.14,h-4.6,.43,limestone)
   }
   for(let k=0;k<=3;k++)box(x,h-k*3.47,z,13.26,.25,d+.6,limestone);
   box(x,h+.59,z,12.3,1.16,d+.6,graphite);
   box(x-2,h+2,z,6,2.1,d*.52,0xffffff,fronts[3]);
   for(const s of [-1,1])for(let j=0;j<4;j++)box(x+5-j*1.17,h*.5+2.5,z+s*(d/2+.32),.28,h-5,.68,bronze,brushed);
   for(let j=-3;j<=3;j++)canopy[6].items.push({x:x+4.8,y:h+1.08,z:z+j*d*.132,h:2.3+1.15*boulevard(),angle:j,tint:colour(0xb2af8b)})
  }
 }
 arcade(-32,45,32,0,18.88);arcade(-32,94,36,1,15.41);
 arcade(28.5,113,23,2,5.25);
 // Planted stone beds and timber seats around the station forecourt.
 const avenueBench=(x,z,side)=>{
  for(let i=0;i<5;i++)box(x+(i-2)*.12,.468,z,.104,.095,2.71,0x704833,masonry,0,149,false);
  for(let i=0;i<3;i++)box(x+side*.299,.61+.126*i,z,.077,.104,2.71,0x865637,masonry,0,149,false);
  for(const k of [-1,1]){
   box(x,.246,z+k*.97,.48,.45,.087,graphite,brushed,0,149);
   box(x+side*.285,.614,z+k*.97,.05,.64,.066,graphite,brushed,0,149)
  }
  wall(x,z,.66,2.7,1);shade(x,z,1.81,4)
 };
 for(const z of [24,81,104,133]){
  avenueBench(15.24,z-1,1);
  for(const v of [-2.61,2.6]){
   const x=15.31;
   pole(x,z+v,.87,.18,0,graphite);pole(x,z+v,.094,.186,.66,0xffd59e);
   add(bright,cyl,x,.722,z+v,.195,.096,.195,0xffda99,0,149,false)
  }
  box(15.52,.395,z,.11,.068,6.93,bronze,brushed,0,190,false);
  box(15.51,.143,z,.12,.044,6.95,night?0xffcc89:graphite,night?bright:brushed,0,190,false);
  for(const k of [-1,1]){
   const v=z+k*2.32;
   for(let j=-1;j<=1;j++){
    const plant=canopy[6];
    plant.items.push({x:17.07+j*.45,y:.51,z:v+j*.46,h:1.1+.57*boulevard(),angle:2*j,
     tone:colour(0xb5a475),tint:colour(0xc1ae88)})
   }
  }
 }
 for(const x of [-16,16])for(const z of [-32,-52,-72,-108,-128]){
  if(x<0&&z===-108)continue;
  avenueBench(x+(x<0?1:-1),z+3,x>0?1:-1)
 }
 // Vertical flags hang from the existing street lamps. The lower, dark
 // brass strips read as hardware from a moving car.
 const boulevardFlag=[['#183437','X I O N'],['#6d3324','M A R I N A']].map(([bg,title])=>{
  const map=cv(128,512,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);
   c.fillStyle='#dbb878';c.fillRect(13,30,3,h-60);
   c.fillStyle='#ffebc6';c.font='bold 48px sans-serif';c.textAlign='center';
   const letters=title.split(' ');
   letters.forEach((q,j)=>c.fillText(q,71,129+j*281/(letters.length-1)));
   c.fillRect(43,45,56,5);c.fillRect(43,462,56,5)
  });
  return metal(0xffffff,.9,.02,{map,side:G.DoubleSide,emissiveMap:map,emissive:0xffecd0,emissiveIntensity:night?.55:.12})
 });
 for(const e of roads){
  if(e.a.x!==e.b.x||abs(e.a.x)>167||e.a.j===2||e.a.j>5)continue;
  for(const s of [-1,1])for(let k=26;k<e.len-20;k+=42){
   const [px,pz]=across(e,k,s*11.08),x=px-e.dz*s*.58;
   for(const y of [3.82,6.7])box(x,y,pz,1.21,.055,.058,bronze,brushed,0,190,false);
   add(boulevardFlag[(e.a.j+1)%2],wallSign,x,5.26,pz,.982,2.86,1,0xffffff,s>0?0:pi,190,false)
  }
 }

 plant();
 // Marina boardwalk, frame lights and food stalls.
 for(const x of [36,66,96,126]){
  const z=-18;
  wall(x,z,12,7,5.5);box(x,2,z,12,4,7,0xffffff,fronts[4]);
  box(x,4.29,z,12.95,.63,7.84,0x374553,brushed);
  const idx=Math.round(x/30),awning=[0,0x8e4127,0x20818b,0x9b532a,0xb4956e][idx];
  box(x,3.19,z+4.85,12.3,.18,3,awning);
  box(x,3.04,z+6.32,12.3,.23,.08,night?0xffc175:awning,bright);
  sign(idx===1?cafe:idx===4?cinema:signs[idx+1],x,4.27,z+3.97,7.1,1.04,0);
  shade(x,z,19,14)
 }
 // Radial observation wheel. Window inserts follow the cabins without
 // rotating passengers upside down. The rim and spokes turn as a unit.
 const windowInserts=instances(cube,metal(0x39485c,.14,.39,{emissive:night?0xd17531:0x000000,emissiveIntensity:1.45}),28);
 wheelGroup.add(windowInserts);
 const ferrisBand=new G.Mesh(new G.TorusGeometry(24.43,.15,6,80),basic(0x91e8ff,1.9));wheelGroup.add(ferrisBand);
 const haloSkyline=[[-238,-358,116],[-100,-385,207],[130,-374,137],[253,-330,126]];
 for(const [x,z,h] of haloSkyline){
  // Leave the Art Deco tower clear of the surrounding roof extensions.
  // Narrow bronze ribs and a stepped illuminated crown on the west spire.
  if(x===-100||x===253){
   const gold=x<0?0xb79d79:0x718895;
   for(const s of [-1,1]){
    for(let k=-2;k<=2;k++){
     const high=h-1.5-abs(k)*3.5;
     box(x+k*5,high*.5,z+s*12.58,.39,high,.48,gold,brushed,0,1050,false);
     box(x+s*11.64,high*.5,z+k*5.56,.46,high,.49,gold,brushed,0,1050,false)
    }
   }
   for(let k=0;k<3;k++){
    const size=15-k*4.5;
    box(x,h+10.5+5*k,z,size,5,size,0xffffff,fronts[1],0,1250);
    box(x,h+13+5*k,z,size+.62,.68,size+.62,gold,masonry,0,1250)
   }
   box(x,h+28,z,.44,12,.44,gold,brushed,0,1180);
   box(x,h+34,z,.64,.67,.64,0xff5533,bright,0,1160,false)
  }
  box(x,h*.5,z,23,h,25,0xffffff,fronts[h%2],0,1290);wall(x,z,23,25,h);
  box(x,h+4,z,18,8,18,ink,brushed,0,1230);
  box(x,h+8,z,18.31,.73,18.31,cyan,bright,0,1220);
  for(let k=0;k<3;k++)box(x,h-k*5,z,23.75,.44,25.8,0xabbfcf,brushed,0,1000);
  if(night)for(const s of [-1,1])box(x+s*11.52,h*.5,z+12.41,.35,h,.35,h%2?cyan:0xff9958,bright,0,1200,false)
 }
 // Service pylon, station driveway and visible parking bays.
 const fuelBoard=lettering('V O L T','#146467','#a8ffdb');
 box(19,3.56,71,1,7.1,3.61,ink,brushed);wall(19,71,1.05,3.61,7);
 for(const s of [-1,1]){
  sign(fuelBoard,19+s*.53,6.44,71,3.49,1.19,pi/2*s);
  sign(price,19+s*.54,3.45,71,3.53,4.52,pi/2*s);
  sign(spine,19,3.86,71+s*1.83,.98,6.5,s>0?0:pi);
  box(19+s*.49,3.57,71, .067,7.14,3.68,0x215966,brushed);
  box(19,5.73,71,1.13,.14,3.73,cyan,bright)
 }
 for(let n=1;n<=9;n+=2)parks.push([25+(n+.5)*3.42,90,n%3?0:pi]);
 for(const n of [22,60,80,122]){
  const x=-14.6;
  box(x,.275,n,2.57,.53,4.67,0x827b74);planter(x,n,4.26,.54);wall(x,n,2.6,4.7,1);
  pole(x,n,8.8,.135);
  box(x,6.24,n,.118,4.37,1.55,n===80?0xde7438:0x178990,masonry,0,220);
  box(x,4.62,n,.126,.17,1.56,white,bright,0,175,false)
 }
 if(night){
  for(let i=0;i<5;i++){
   const x=23+10*i;
   sheet(lightPool,x,.069,51,27,24,0x7ff3ff)
  }
  for(const s of [-1,1])for(let k=0;k<8;k++){
   const x=(s===1?83:-83)+50*sin(k*pi/4),z=-81+50*cos(k*pi/4);
   add(bright,cyl,x,1.46,z,.154,2.92,.154,s===1?0xffac6e:cyan,0,355,false);
   sheet(lightPool,x,.069,z,14,15,s===1?0xff9562:cyan);
  }
 }
 function updateDistricts(a){
  tide.value=a.worldT;
  workPort(a);
  metro.position.x=Math.sin(a.worldT*.054)*394;
  wheelGroup.rotation.z=a.worldT*.06;
  const c=wheelGroup.userData.cabs;c.count=0;
  for(let i=0;i<28;i++){
   const q=i*pi/14;
   dummy.position.set(cos(q)*27,sin(q)*27,0);dummy.rotation.set(0,0,-wheelGroup.rotation.z);dummy.scale.set(3.2,2.9,3.9);dummy.updateMatrix();
   c.setMatrixAt(c.count++,dummy.matrix);
   dummy.scale.set(3.3,1.37,4.01);dummy.updateMatrix();windowInserts.setMatrixAt(i,dummy.matrix)
  }
  c.instanceMatrix.needsUpdate=true;windowInserts.count=28;windowInserts.instanceMatrix.needsUpdate=true
 }
 // Phase 3. Road users share the city graph. Each car follows a continuous
 // loop in the right lane, braking for signals, slower vehicles and the player.
 const fleet=createGarageFleet(scene),traffic=[],lights=[],parked=[];
 const catalogue=[1,8,2,15,6,11,13,3,17,4,9,16,5,0,14,12,7,18,10];
 const signal=instances(new G.SphereGeometry(.18,8,6),basic(0xffffff,3.4),nodes.length*4);
 const phase=(n,t)=>((t+n.i*1.7+n.j*2.2)%19);
 function light(n,vertical,t){
  const q=(phase(n,t)+(vertical?0:9.5))%19;
  return q<7.3?0:q<8.65?1:2
 }
 for(const n of nodes)for(const r of n.edges){
  const s=r.a===n?1:-1,dx=r.dx*s,dz=r.dz*s;
  const x=n.x+10.62*(dx-dz),z=n.z+10.62*(dz+dx);
  pole(x,z,5.23,.14);
  box(x+dz*.27,4.49,z-dx*.27,.59,1.65,.54,0x172229,brushed,0,235);
  for(let k=0;k<3;k++)box(x+dz*.27+dx*.31,4.02+k*.475,z-dx*.27+dz*.31,.56,.083,.56,0x102021,brushed,0,179);
  lights.push({n,vertical:!!dz,x:x+dz*.27+dx*.322,z:z-dx*.27+dz*.322})
 }
 const lightTints=[0x12fc9c,0xffa20e,0xff1322].map(colour);
 signal.count=nodes.length*4;signal.setColorAt(0,lightTints[0]);signal.count=0;
 function lightsTick(a){
  signal.count=0;
  for(const l of lights){
   if((l.x-a.pos.x)**2+(l.z-a.pos.z)**2>218**2)continue;
   const v=light(l.n,l.vertical,a.worldT);
   dummy.position.set(l.x,3.93+v*.475,l.z);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();
   signal.setColorAt(signal.count,lightTints[v]);signal.setMatrixAt(signal.count++,dummy.matrix)
  }
  signal.instanceMatrix.needsUpdate=true;if(signal.instanceColor)signal.instanceColor.needsUpdate=true
 }
 function loop(i,j,k,l,flip){
  const ns=[];
  for(let t=i;t<k;t++)ns.push(node(t,j));
  for(let t=j;t<l;t++)ns.push(node(k,t));
  for(let t=k;t>i;t--)ns.push(node(t,l));
  for(let t=l;t>j;t--)ns.push(node(i,t));
  if(flip)ns.reverse();
  return ns.map((a,t)=>{
   const b=ns[(t+1)%ns.length],len=hypot(a.x-b.x,a.z-b.z);
   return {a,b,len,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len}
  })
 }
 const central=[loop(2,3,4,6),loop(4,1,6,5,true),loop(3,4,5,6),loop(4,3,7,7),loop(2,1,4,7,true)];
 for(let j=0;j<143;j++){
  let i=rand()*7|0,k=min(8,i+1+(rand()*4|0)),a=rand()*7|0,b=min(8,a+1+(rand()*4|0));
  if(a<=2&&b>=3){i-=i%2;k+=k%2}
  const path=j<15?central[j%5]:loop(i,a,k,b,j%2);
  const seg=rand()*path.length|0,p=path[seg];
  traffic.push({path,seg,s:12+rand()*(p.len-28),v:8,limit:9+rand()*9,urgency:1.18+rand()*.41,model:catalogue[j%catalogue.length],kind:CARS[catalogue[j%catalogue.length]].type==='bike'?2:0,
   // Stay clear of parallel parking at 8.47 m, even for two trucks.
   pos:new V(),offset:j%3?2.55:6.08,pitch:0,lean:0})
 }
 for(const [i,[x,z,h]] of parks.entries()){
  const model=catalogue[(i+5)%catalogue.length];
  parked.push({pos:new V(x,.035,z),kind:CARS[model].type==='bike'?2:0,model,park:true,h,lean:CARS[model].type==='bike'?.12:0})
 }
 // Only the two active Free Roam vehicles need full driving physics. Promote
 // a street instance through the same model swap used by the showroom.
 for(const [x,z,model] of [[4832,164,14],[4861,144,8],[4784,142,17]]){
  parked.push({pos:new V(x,.035,z),kind:model===8?2:0,model,park:true,h:pi/2,lean:0})
 }
 const initialParking=parked.slice();
 const rides=streetRides();
 function streetRides(){
  let ejected=null,trim=null;
  const drivers=[];
  function candidate(a){
   if(a.car||a.board||a.held||a.map||a.stun||a.law?.detained)return null;
   let best=null,score=Infinity;
   const check=(v,own=false,unit=null)=>{
    const dx=a.pos.x-v.pos.x,dz=a.pos.z-v.pos.z,dd=dx*dx+dz*dz;
    if(dd>16*16||v.pos.y>.6||v.racer?.fall)return;
    const d=dimensions(v),s=sin(v.h),c=cos(v.h),x=abs(dx*c-dz*s),z=dx*s+dz*c;
    const gap=hypot(max(0,x-d.w/2),max(0,abs(z)-d.L/2));
    const moving=(unit?unit.drive:v.v)>.28;
    const inReach=gap<=1.94||(own&&dd<4.3**2);
    if(!inReach&&(!moving||z<0||x>5.6||gap>12))return;
    const front=(-dx*sin(a.heading)-dz*cos(a.heading))/max(1,sqrt(dd));
    const cost=gap-.61*front+(moving?1:0);
    if(cost>=score||a.law?.canSee&&!a.law.canSee(v.pos,a.pos))return;
    score=cost;
    const occupied=unit?!unit.officerOn:!!v.path;
    const label=moving?'Stop':own||v.returnable?'Enter':occupied?'Pull driver out':'Take';
    best={v,unit,own,moving,occupied,label:label+(occupied&&!moving?' · ':' ')+(unit?'patrol':d.n)}
   };
   for(const v of a.park)if(!a.flying.some(f=>f.c===v))check(v,true);
   for(const v of traffic)if(v.placed&&!v.cab)check(v);
   for(const v of parked)if(!v.evidence)check(v);
   for(const u of a.law?.units||[])if(u.active)check(u.body,false,u);
   return best
  }
  function clearTrim(){
   if(trim){trim.parent?.remove(trim);trim=null}
  }
  function use(a){
   const choice=candidate(a);
   if(!choice){toast('Move closer to a vehicle or press Recall.');return}
   const {v,unit,own,moving,occupied}=choice;
   if(moving){
    // A driver yields briefly, then rejoins the signal and lane logic.
    (unit||v).stopUntil=a.worldT+9;
    toast('Stopping · Approach a door and press E again');return
   }
   const path=XionMotion.approach(a,v,false);
   if(!path){toast('Door blocked · Try the other side');return}
   a.drone=0;
   if(own){XionMotion.board(a,v,false,path);return}
   const ride=all[v.model],bike=ride.d.type==='bike';
   const old=a.park.find(c=>(c.d.type==='bike')===bike);
   if(a.flying.length||ride.fall){toast('Wait for the vehicle to land');return}
   const {x,z}=v.pos,h=v.h;
   let livery;
   if(unit){
    livery=a.law.takePatrol(unit);
   }else if(v.path){
    v.placed=false;v.entry=v.exit=v.since=null;v.v=0;v.respawn=a.worldT+8;
    if(v.racer)v.racer.m.g.visible=v.racer.m.contact.visible=false
   }else parked.splice(parked.indexOf(v),1);
   if(old.pos.distanceToSquared(a.pos)<80**2)
    parked.push({pos:old.pos.clone(),model:old.i,kind:bike?2:0,park:true,returnable:true,h:old.h,lean:0});
   districts.clear();
   changeCityRide(a,{ride,old,x,z,h});
   if(unit){trim=livery;trim.userData.patrol=true;ride.m.g.add(trim)}
   if(!v.returnable)a.law.theft(unit?2:1);
   XionMotion.board(a,ride,false,path);
   if(occupied&&a.board)eject(ride,a.board,!!unit);
   toast((v.returnable?'Back in ':occupied?'Driver removed · ':'Vehicle taken · ')+ride.d.n)
  }
  function eject(ride,board,police){
   if(ejected)ejected.rig.g.visible=false;
   const id=police?2:ride.i%2;
   let rig=drivers[id];
   if(!rig){
    rig=drivers[id]=XionCrew.resident(id===1?3:0,id,[police?0x32456a:id?0x80735e:0x525c5c,0xb6c1c8,0x222832],police?1:0);
    scene.add(rig.g)
   }
   const angle=ride.h+board.side*pi/2;
   ejected={rig,ride,board,angle,t:-board.walk-.12,pos:ride.pos.clone().setY(0),origin:ride.pos.clone(),h:ride.h};
   rig.g.visible=true
  }
  function driver(a,dt){
   if(!ejected)return;
   const p=ejected,{rig,ride,pos,h,board}=p,g=rig.g,t=p.t+=dt;
   if(t>6||pos.distanceToSquared(a.pos)>66**2){g.visible=false;ejected=null;return}
   if(a.board!==board&&t<0)p.t=0;
   const ratio=clamp(t/.62,0,1),arc=sin(pi*ratio);
   const speed=t>1.28?4.6:0;
   if(t<=.62){
    const d=ride.d,across=board.side*((d.type==='bike'?0:.33)+(d.w/2+1.48)*ratio);
    const along=(d.seatZ||0)+.55*ratio;
    pos.set(p.origin.x+across*cos(h)+along*sin(h),0,p.origin.z-across*sin(h)+along*cos(h));
    if(abs(across)>=d.w*.5+.3)resolve(pos,.3)
   }else if(speed){
    pos.x+=speed*dt*sin(p.angle);pos.z+=speed*dt*cos(p.angle);
    if(resolve(pos,.31))p.angle+=board.side*.65
   }
   g.position.copy(pos);g.position.y=.05+.26*arc;
   g.rotation.set(0,h+wrap(p.angle-h)*ratio,0);
   rig.pose(t*11,speed,0,false,false,false,{time:a.worldT,action:t>0&&t<.68?{kind:'hit',p:t/.68}:null});
   const {root,spine,sides}=rig.mounts;
   const sit=1-ratio;
   root.position.y-=sit*(ride.d.type==='bike'?.14:.44-(ride.d.seatY||0));
   for(const side of sides){side.thigh.rotation.x-=1.36*sit;side.shin.rotation.x+=1.17*sit}
   spine.rotation.x+=.46*arc;
   if(t>.62&&t<1.28)rig.react('cover',t)
  }
  function recycle(a){
   for(let i=parked.length-1;i>=0;i--)if(parked[i].returnable&&parked[i].pos.distanceToSquared(a.pos)>105**2)parked.splice(i,1);
   for(const v of traffic)if(v.respawn&&v.respawn<=a.worldT){
    v.respawn=a.worldT+2;
    v.seg=(v.seg+1)%v.path.length;v.s=31;locate(v);
    if(v.pos.distanceToSquared(a.pos)<245**2||obstruction(v,a))continue;
    v.placed=true;v.respawn=v.stopUntil=v.alarm=v.damage=0;v.v=7
   }
  }
  function reset(){
   if(ejected)ejected.rig.g.visible=false;
   ejected=null;clearTrim();districts.clear();
   parked.splice(0,parked.length,...initialParking);
   for(const v of traffic){v.placed=false;v.respawn=0}
  }
  return {candidate,use,driver,recycle,reset,clearTrim}
 }
 function locate(v){
  const {path,seg,s,offset}=v,e=path[seg];
  const px=e.a.x+e.dx*s-e.dz*offset,pz=e.a.z+e.dz*s+e.dx*offset;
  let dx=e.dx,dz=e.dz;
  v.pos.set(px,.018,pz);v.lean=0;
  const r=10;
  if(s<r||s>e.len-r){
   const i=s<r?(seg+path.length-1)%path.length:seg,a=path[i],b=path[(i+1)%path.length];
   if(a.dx!==b.dx||a.dz!==b.dz){
    const t=(s<r?s+r:s-e.len+r)/(r*2),u=1-t;
    const turn=a.dz*b.dx-a.dx*b.dz,rad=r+turn*offset;
    const cx=a.b.x-(a.dz+b.dz)*offset,cz=a.b.z+(a.dx+b.dx)*offset;
    v.pos.x=cx+rad*(t*t*b.dx-u*u*a.dx);
    v.pos.z=cz+rad*(t*t*b.dz-u*u*a.dz);
    dx=a.dx*u+b.dx*t;dz=a.dz*u+b.dz*t;
    if(v.kind===2)v.lean=-turn*sin(t*pi)*min(.31,v.v*.026)
   }
  }
  v.h=Math.atan2(dx,dz)
 }
 // A car's centre stops 3 m before the painted line. Keep enough room
 // for the longest truck, including on the far side of the junction.
 const stopLine=17,clearance=14;
 for(const n of nodes){n.crossings=[];n.exits=[];n.arrivals=[]}
 function compatible(a,b){
  const p=a.entry,q=b.entry;
  // Parallel lanes can use the same green. Give the leader a head start
  // before following it through a turn, where the inner arc is tighter.
  if(p.a===q.a){
   if(a.exit.b!==b.exit.b)return false;
   return a.offset!==b.offset||b.path[b.seg]===b.exit||q.len-b.s<3
  }
  // Opposite streams can pass straight through or turn away from each
  // other. A left turn cuts across oncoming traffic.
  return p.dx===-q.dx&&p.dz===-q.dz&&a.turn<=0&&b.turn<=0
 }
 // Test the actual curved lane before claiming a junction. A player or
 // patrol blocking one path must not hold up all the other approaches.
 const probe={pos:new V()};
 function pathBlocked(v,p,car){
  const e=v.path[v.seg],n=e.b;
  if((n.x-p.x)**2+(n.z-p.z)**2>36**2)return false;
  probe.path=v.path;probe.offset=v.offset;
  const body=dimensions(v),other=car&&dimensions(car);
  // Include the same following distance the driver will actually use.
  const margin=other?(body.L+other.L)*.5+1.12:4.3;
  for(let d=v.s-e.len;d<=21;d+=.8){
   probe.seg=d<0?v.seg:(v.seg+1)%v.path.length;
   probe.s=d<0?e.len+d:d;
   locate(probe);
   const x=p.x-probe.pos.x,z=p.z-probe.pos.z;
   if(x*x+z*z>64)continue;
   const dx=sin(probe.h),dz=cos(probe.h),angle=car?car.h-probe.h:0;
   const width=other?abs(cos(angle))*other.w+abs(sin(angle))*other.L:1;
   const along=dx*x+dz*z;
   if(along> -1&&along<margin+.8&&abs(dx*z-dz*x)<(body.w+width)*.5+.35)return true
  }
  return false
 }
 function routeBlocked(v,a){
  if(!a.car&&!a.board?.cab&&pathBlocked(v,a.pos))return true;
  for(const c of a.park)if(c!==a.held&&c.pos.y<.6&&pathBlocked(v,c.pos,c))return true;
  for(const u of a.law?.units||[])if(u.active&&(pathBlocked(v,u.body.pos,u.body)||u.officerOn&&pathBlocked(v,u.foot)))return true;
  return false
 }
 function assignCrossings(a){
  const time=a.worldT;
  for(const n of nodes)n.crossings.length=n.exits.length=n.arrivals.length=0;
  for(const v of traffic){
   if(!v.placed||v.racer?.fall)continue;
   const e=v.path[v.seg],gap=e.len-v.s;
   if(v.s<23&&v.v<4)e.a.exits.push(v);
   // Hold the reservation across the segment change, even when the
   // signal changes. A new green must yield to a vehicle still turning.
   if(v.entry){
    const cleared=e===v.exit&&v.s>=clearance;
    const waiting=e===v.entry&&gap>=stopLine;
    if(cleared||waiting&&(light(e.b,!!e.dz,time)===2||v.stopUntil>time||routeBlocked(v,a)))v.entry=null;
    else{v.entry.b.crossings.push(v);continue}
   }
   if(gap>29||v.stopUntil>time)continue;
   v.since??=time;
   if(light(e.b,!!e.dz,time)!==0)continue;
   const arrivals=e.b.arrivals;
   // Only the first driver in each lane can request a crossing.
   const i=arrivals.findIndex(u=>u.path[u.seg].a===e.a&&u.offset===v.offset);
   if(i===-1)arrivals.push(v);
   else if(arrivals[i].s<v.s)arrivals[i]=v
  }
  for(const n of nodes){
   if(n.arrivals.length>1)n.arrivals.sort((v,u)=>v.since-u.since||u.s-v.s);
   for(const v of n.arrivals){
    const e=v.path[v.seg],next=v.path[(v.seg+1)%v.path.length];
    // Never queue across the junction behind a blocked exit.
    if(n.exits.some(u=>u.offset===v.offset&&u.path[u.seg].b===next.b))continue;
    v.entry=e;v.exit=next;v.turn=e.dz*next.dx-e.dx*next.dz;
    if(n.crossings.some(u=>!compatible(v,u))||routeBlocked(v,a)){v.entry=null;continue}
    n.crossings.push(v);v.since=null
   }
  }
 }
 // A 42 m cell and its neighbours cover the 26 m following distance
 // including one frame of motion. Reuse the lists across frames.
 const districts=new Map(),moving=[],stationary=[];
 function indexVehicles(list,key){
  for(const v of list){
   if(!v.placed&&!v.park)continue;
   const id=cell(v.pos.x,v.pos.z);
   if(!districts.has(id))districts.set(id,{moving:[],parked:[]});
   districts.get(id)[key].push(v)
  }
 }
 function roadLife(a,dt,frozen,guard){
  if(!frozen)rides.recycle(a);
  fleet.begin();lightsTick(a);
  if(!frozen)assignCrossings(a);
  for(const bin of districts.values())bin.moving.length=bin.parked.length=0;
  indexVehicles(traffic,'moving');indexVehicles(parked,'parked');
  for(const v of traffic){
   if(!v.placed)continue;
   moving.length=stationary.length=0;
   const home=cell(v.pos.x,v.pos.z);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const bin=districts.get(home+i+j*256);
    if(bin){moving.push(...bin.moving);stationary.push(...bin.parked)}
   }
   const e=v.path[v.seg],gap=e.len-v.s;
   let want=dimensions(v).body==='Truck'?min(12,v.limit):v.limit;
   const stop=v.cabStop;
   const remaining=min(v.entry===e?Infinity:max(0,gap-stopLine),stop?.seg===v.seg?max(0,stop.s-v.s):Infinity);
   if(remaining<20)want=min(want,remaining*1.65,sqrt(24*remaining));
   const next=v.path[(v.seg+1)%v.path.length];
   if(gap<20&&(next.dx!==e.dx||next.dz!==e.dz))want=min(want,7.4);
   const dx=sin(v.h),dz=cos(v.h);
   const body=dimensions(v);
   const follow=(p,margin,speed,clearance=body.w*.5+.44)=>{
    const x=p.x-v.pos.x,z=p.z-v.pos.z,d=x*dx+z*dz;
    if(d>0&&d<26&&abs(x*dz-z*dx)<clearance)want=min(want,max(0,(d-margin)*1.48+speed*.41))
   };
   function yieldTo(u,speed){
    if(u.pos.distanceToSquared(v.pos)>676)return;
    const other=dimensions(u),angle=u.h-v.h;
    const width=abs(cos(angle))*other.w+abs(sin(angle))*other.L;
    follow(u.pos,(body.L+other.L)*.5+1.12,speed,(body.w+width)*.5+.12)
   }
   // Crossing traffic is arbitrated above. Only follow leaders travelling
   // on this same stretch of lane, never a vehicle turning across it.
   for(const u of moving){
    if(u===v||!u.placed||u.racer?.fall||u.offset!==v.offset||u.s<=v.s)continue;
    const edge=u.path[u.seg];
    if(edge.a===e.a&&edge.b===e.b)yieldTo(u,u.v)
   }
   if(!a.car&&!a.board?.cab)follow(a.pos,4.3,0);
   for(const u of a.law?.units||[])if(u.active){
    yieldTo(u.body,0);
    if(u.officerOn)follow(u.foot,3.7,0)
   }
   for(const c of a.park)if(c!==a.held&&c.pos.y<.6)yieldTo(c,0);
   for(const c of stationary)yieldTo(c,0);
   if(v.alarm>a.worldT&&want===v.limit)want*=v.urgency;
   if(v.stopUntil>a.worldT)want=0;
   if(!frozen&&!v.racer?.fall){
    v.v+=clamp(want-v.v,-dt*13,dt*4.1);
    // A late signal change must never carry the nose across the line.
    if(v.v*dt>remaining)v.v=remaining/dt;
    for(let left=v.v*dt;left>0;){
     const oldS=v.s,oldSeg=v.seg,step=min(.45,left);
     const length=v.path[v.seg].len;
     v.s+=step;
     if(v.s>=length){v.s-=length;v.seg=(v.seg+1)%v.path.length}
     locate(v);
     if(obstruction(v,a,moving,stationary)||(!a.car&&!a.board?.cab&&footContact(v,a.pos,.365,a.y))){
      v.s=oldS;v.seg=oldSeg;v.v=0;locate(v);break
     }
     left-=step;v.spin=((v.spin||0)+step/.36)%(2*pi)
    }
   }
   const d2=v.pos.distanceToSquared(a.pos),c=v.racer;
   if(c){
    if(c.fall)continue;
    c.h=v.h;c.v=frozen?0:v.v;c.pos.copy(v.pos).setY(0);c.roll=v.lean;
    c.m.tail.emissiveIntensity=want<v.v?4.1:1;
    for(const w of c.m.wh)w.sp.rotation.x+=dt*c.v/w.r;
    c.m.g.visible=c.m.contact.visible=d2<210**2;sync(c)
   }else fleet.vehicle(v,d2);
  }
  for(const v of parked)fleet.vehicle(v,v.pos.distanceToSquared(a.pos));
  cabs.tick(a,frozen?0:dt);
  for(const b of venues.buildings)if(b.displays&&b.root.parent){
   for(const {car} of b.displays)if(car)fleet.vehicle(car,car.pos.distanceToSquared(a.pos))
  }
 }
 // A north-up street atlas and a local GPS share the same road geometry.
 for(const [title,x,z] of [['Volt station',9,51],['Halo Park',-83,0],['Marina Wheel',80,0],['East Quay',590,28],['Copper Bridge',0,-233],['Summit Plaza',-82,154],['West Bypass',-460,227],['Northline',312,298],['South Docks',527,456],['Azure Palace',palace.x,-311]])
  spots.push({title,x,z});
 spots[8].id='dock';
 // Append the shops without changing any of the saved discovery indices.
 counters.sort((a,b)=>Number(XionRetail.store(a.id))-Number(XionRetail.store(b.id)));
 village=createOldVillage({scene,wall,night,colour,lettering,fixture,occl,lightPool,canopy,leaf,metal,tiled});
 spots.push(...counters,village.spot);
 if(typeof createCityAirport==='function'){
  airport=createCityAirport({scene,wall,box,sheet,sign,add,metal,brushed,bright,masonry,lightPool,fixture,patina,colour,night,
   meadow,plane,village,cull,woods,sunlight,skyDome,rod,tiled,cube,occl});
  spots.push(...airport.fields.map(f=>f.spot))
 }
 const gangs=createStreetRivals(scene,resolve);
 // School stop on the north side of the boulevard. Leave the footpath open.
 const school=lettering('XION  ACADEMY','#123b44','#ffdaa2');
 sign(school,234,3.13,-317.23,7.6,1.32,0,155);
 for(const x of [230.5,237.5]){
  box(x,1.87,-317.33,.16,3.74,.16,0x31454b,brushed);
  wall(x,-317.33,.15,.15,3.77)
 }
 // Preserve the discovery indices of the original addresses.
 spots.push(...gangs.bases,...properties);
 const business=createCityDesk([spots[8],...counters,village.spot,...properties],p=>destination(roam,p),venues,village);
 const cabs=createCityCabs({scene,traffic,parked,project,nodes,locate,obstruction,resolve,resolveStatic,spots,business,zone,venues});
 const tours=[{name:'Bay tour',stops:[2,3,4,1,5]},{name:'Courier',stops:[0,7,8,6]}];
 const display=$('portMap'),mini=$('portMini'),canvas=$('portAtlas'),span=1290;
 const mapBase=document.createElement('canvas');mapBase.width=mapBase.height=1290;
 const ctx=mapBase.getContext('2d');
 ctx.translate(645,645);ctx.fillStyle='#173847';ctx.fillRect(-645,-645,1290,1290);
 ctx.fillStyle='#243441';
 for(const [a,b] of [[-585,north],[south,589]])ctx.fillRect(-605,a,1210,b-a);
 ctx.fillStyle='#2c524d';
 for(const b of blocks)if([33,43,15,61,76].includes(b.i*10+b.j))ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
 for(const walls of solids.values())for(const q of walls)if(q.w>4&&q.d>4&&q.h>6){
  ctx.fillStyle='#344653';ctx.fillRect(q.x-q.w,q.z-q.d,q.w*2,q.d*2)
 }
 for(const b of venues.buildings)ctx.fillRect(b.x-b.w/2,b.edge-b.s*b.d/2-b.d/2,b.w,b.d);
 palace.drawMap(ctx);
 ctx.lineCap='round';
 for(const [width,color] of [[22,'#18222e'],[14,'#647685']]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  for(const r of roads){ctx.moveTo(r.a.x,r.a.z);ctx.lineTo(r.b.x,r.b.z)}
  ctx.stroke()
 }
 const waypoint=instances(plane,basic(0x4bdfff,1.5),200);
 const arch=new G.Group();scene.add(arch);
 const halo=new G.Mesh(new G.TorusGeometry(3.6,.087,7,52).rotateX(pi/2),basic(0xffb848,2));
 arch.add(halo);arch.visible=false;
 const pin=new G.Mesh(new G.OctahedronGeometry(.82),basic(0xffc267,2));arch.add(pin);
 function zone(p){
  const terminal=airport?.locate(p);if(terminal)return terminal.f.name;
  if(p.x>604)return village.zone(p.x);
  if(venues.inside)return venues.inside.spot.title;
  const home=palace.zone(p);if(home)return home;
  if(p.z<north)return p.x>290?'North Beach':'Summit District';
  if(p.z<south)return 'Azure Channel';
  if(p.z>390)return 'South Docks';
  if(p.x>450)return 'East Quay';
  if(p.x< -318)return 'West End';
  if(p.z>248)return 'Northline';
  if(p.z<0)return p.x<0?'Halo Park':'The Marina';
  return 'Downtown'
 }
 const overview=a=>!a.teleportMap&&(a.pos.x>604||a.dest?.x>604);
 function mapDraw(a,full){
  const el=full?canvas:mini,x=el.getContext('2d'),w=el.width,h=el.height;
  if(!full&&venues.inside)return venues.minimap(a,x,w,h);
  const wide=full&&overview(a);
  const extent=a.car?320+min(165,abs(a.car.v)*3.4):237;
  const scale=w/(full?(wide?6060:span):extent),size=w/(full?(wide?67:53):24);
  const u=p=>w/2+(p.x-(full?(wide?2230:0):a.pos.x))*scale,v=p=>h/2+(p.z-(full?0:a.pos.z))*scale;
  const pr=(p,r,c)=>{
   x.fillStyle=c;x.beginPath();x.arc(u(p),v(p),r,0,pi*2);x.fill()
  };
  x.fillStyle='#173847';x.fillRect(0,0,w,h);
  const base={x:-645,z:-645};
  x.drawImage(mapBase,u(base),v(base),span*scale,span*scale);
  if(wide||!full&&a.pos.x>390)village.map(x,u,v,scale,full);
  airport?.map(x,u,v,scale);
  if(wide){
   x.fillStyle='#f7e9bf';x.textAlign='center';x.font='bold 26px sans-serif';
   x.fillText('Xion City',u({x:0}),v({z:-725}))
  }
  if(!full){
   x.strokeStyle='#b2c9d52b';x.lineWidth=1.7;
   for(const metres of [50,100,150])if(metres*scale<w*.49){
    x.beginPath();x.arc(w/2,h/2,metres*scale,0,pi*2);x.stroke()
   }
   for(const v of traffic)if(v.placed&&hypot(v.pos.x-a.pos.x,v.pos.z-a.pos.z)<extent*.46)pr(v.pos,size*.24,v.cab?'#ffc75c':'#9bb5c9')
  }
  if(a.route&&!cabs.active){
   x.lineWidth=full?9:7;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#52e3fd';
   x.beginPath();x.moveTo(u(a.pos),v(a.pos));for(const q of a.route)x.lineTo(u(q),v(q));
   if(!full){
    x.lineWidth=12;x.strokeStyle='#0c243b';x.stroke();
    x.lineWidth=7;x.strokeStyle='#47edcf'
   }
   x.stroke()
  }
  x.font='bold '+size*1.19+'px sans-serif';x.textAlign='center';x.textBaseline='middle';
  spots.forEach((s,i)=>{
   if(!full){
    if(hypot(s.x-a.pos.x,s.z-a.pos.z)>extent*.45||s===a.dest)return;
    const category=s.id==='hotel'?'H':s.id==='bank'?'₹':s.id==='police'?'P':s.id==='airport'?'A':
     s.id==='motors'?'M':s.id==='customs'?'S':i===9||s.id==='cove'?'⌂':i===0?'⚡':s.id==='dock'?'D':s.color?'!':'';
    const r=category?size*1.02:size*.44;
    pr(s,r+2,'#0a1926');pr(s,r,s.color||(i===9?'#f7bf6a':s.id==='police'?'#80baff':a.visited.has(i)?'#6febbd':'#c8e1ec'));
    if(category){x.fillStyle='#091b29';x.fillText(category,u(s),v(s)+.7)}
    return
   }
   if(s.color&&gangs.bases.includes(s)){
    if(wide&&s!==a.dest&&s.id==='wolves')return;
    pr(s,size*1.22,'#121922');pr(s,size,s.color);
    x.fillStyle='#101821';x.fillText(s.id==='vipers'?'V':'W',u(s),v(s)+.5);return
   }
   if(wide&&s!==village.spot&&s!==a.dest&&s.id!=='airport')return;
   if(i===9)pr(s,size*1.55,'#f4c879');
   pr(s,size*1.2,'#0d1721');pr(s,size,a.dest===s?'#ffbd60':a.visited.has(i)?'#65dcad':'#e5edf4');
   x.fillStyle='#0e1722';x.fillText(i+1,u(s),v(s)+.5)
  });
  for(const car of a.park)if(car!==a.car){
   pr(car.pos,size*.67,'#111a23');pr(car.pos,size*.49,car.d.type==='bike'?'#e9a8ff':'#ecf3ff')
  }
  if(a.dest){
   const dx=u(a.dest)-w/2,dz=v(a.dest)-h/2;
   if(!full&&hypot(dx,dz)>w*.43){
    x.save();x.translate(w/2,h/2);x.rotate(Math.atan2(dz,dx));x.translate(w*.435,0);
    x.fillStyle='#ffcb74';x.strokeStyle='#0c1e2f';x.lineWidth=3;
    x.beginPath();x.moveTo(11,0);x.lineTo(-11,14);x.lineTo(-11,-14);x.closePath();x.stroke();x.fill();x.restore()
   }else{pr(a.dest,size*1.31,'#ffba4e');pr(a.dest,size*.55,'#352218')}
  }
  if(!full)for(const p of gangs.active)if(p.hp)pr(p.pos,size*.32,gangs.bases[p.team].color);
  if(a.law)for(const unit of a.law.units)if(unit.active){
   const p=unit.officerOn?unit.foot:unit.pos;
   pr(p,size*.79,'#131a2b');pr(p,size*.54,a.time%1<.5?'#ff4262':'#449bff')
  }
  const friend=systems.partners?.position;
  if(friend){pr(friend,size*.71,'#12212b');pr(friend,size*.5,'#81f2be')}
  palace.life.draw(a,x,u,v,size);cabs.draw(a,x,u,v,size);
  x.save();x.translate(u(a.pos),v(a.pos));x.rotate(-a.heading+pi);
  if(!full){
   const beam=x.createRadialGradient(0,0,0,0,0,w*.34);
   beam.addColorStop(0,'#61fff3a1');beam.addColorStop(1,'#61fff300');
   x.fillStyle=beam;x.beginPath();x.moveTo(0,0);x.arc(0,0,w*.34,-2.15,-.99);x.closePath();x.fill()
  }
  x.beginPath();x.moveTo(0,-1.53*size);x.lineTo(-size,1.31*size);x.lineTo(0,.89*size);x.lineTo(size,1.31*size);x.closePath();
  x.strokeStyle='#0d1722';x.lineWidth=4.6;x.stroke();x.fillStyle='#58edff';x.fill();x.restore();
  if(!full){x.fillStyle='#ffffff';x.font='bold 24px sans-serif';x.fillText('N',w/2,23)}
 }
 function closeMap(a){a.map=false;a.teleportMap=false;display.classList.add('hide');resetKeys()}
 function showMap(a,teleport=false){
  if(a.map){closeMap(a);return}
  business.save();palace.hide();a.map=true;a.teleportMap=teleport;resetKeys();$('toast').style.opacity=0;if(gn)gn.gain.value=0;
  $('portTitle').textContent=teleport?'Teleport':overview(a)?'Xion City · Old village':'Xion City';
  $('portHint').textContent=teleport?'Choose a city street. Fly from City Airport or take the east road.':'Old village · Fly from City Airport or take the east road.';
  $('portTours').classList.toggle('hide',teleport);
  $('portClear').disabled=!a.dest&&!a.tour;
  $('portProgress').textContent=a.visited.size+' / '+spots.length+' explored';
  [...$('portPlaces').children].forEach((b,i)=>{b.classList.toggle('visited',a.visited.has(i));b.classList.toggle('chosen',a.dest===spots[i])});
  display.classList.remove('hide');mapDraw(a,true)
 }
 function destination(a,p){
  a.dest=p;a.route=p?route(a.pos,p):null;a.navTime=-1;arch.visible=!!p;waypoint.count=0;
  if(p)arch.position.set(p.x,.138,p.z)
 }
 function pick(a,p){
  if(gangs.bases.includes(p)){
   a.tour=null;destination(a,p);closeMap(a);toast(p.title+' · '+p.area);return
  }
  if(p.id==='airfield'){
   a.tour=null;destination(a,p);closeMap(a);toast('Valley Airfield · Fly from City Airport or follow the east road');return
  }
  if(p.id==='village'||p.x>604){
   a.tour=null;destination(a,village.spot);closeMap(a);toast('Old village · Follow the east road');return
  }
  if(a.teleportMap){
   const q=project(p);a.pos.set(q.x,0,q.z);a.y=a.vy=a.travel=a.orbit=0;
   a.heading=Math.atan2(q.r.dx,q.r.dz);
   if(p.id==='airport'){a.pos.set(0,0,-601);a.heading=pi}
   if(p===spots[9]){a.pos.set(palace.x,0,-316.9);a.heading=pi}
   if(p.owner===2||XionRetail.store(p.id)){a.pos.set(p.x,0,p.z);a.heading=0}
   gesture(a,'teleport',.67)
  }else{a.tour=null;destination(a,p)}
  closeMap(a)
 }
 function beginTour(i){
  const a=roam;a.tour={...tours[i],i:0,started:a.time};destination(a,spots[a.tour.stops[0]]);closeMap(a)
 }
 $('portMiniButton').onclick=()=>showMap(roam);
 $('portClose').onclick=()=>closeMap(roam);
 $('portClear').onclick=()=>{roam.tour=null;destination(roam,null);closeMap(roam)};
 $('portTour').onclick=()=>beginTour(0);
 $('portRun').onclick=()=>beginTour(1);
 canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect(),wide=overview(roam),size=wide?6060:span;
  const x=((e.clientX-r.left)/r.width-.5)*size+(wide?2230:0),z=((e.clientY-r.top)/r.height-.5)*size;
  const terminal=airport?.fields.find(f=>hypot(x-f.spot.x,z-f.spot.z)<(wide?65:28));
  if(terminal){pick(roam,terminal.spot);return}
  const turf=gangs.bases.find(b=>hypot(x-b.x,z-b.z)<(wide?53:17));
  if(turf&&(!wide||turf===roam.dest||turf.id==='vipers')){pick(roam,turf);return}
  if(wide&&x>604){pick(roam,village.spot);return}
  if(wide&&(x< -604||abs(z)>590))return;
  pick(roam,spots.find(q=>hypot(x-q.x,z-q.z)<31)||{...project({x,z}),title:'Waypoint'})
 };
 spots.forEach((p,i)=>{
  const b=document.createElement('button');b.innerHTML='<b>'+(i+1)+'</b> '+p.title;
  if(p.owner===2||XionRetail.store(p.id)||p.id==='village')b.classList.add('store-stop');
  if(p.id==='airport'){b.style.order='-2';b.classList.add('store-stop')}
  if(p.id==='village'){b.style.order='-1';b.innerHTML='<b>'+(i+1)+'</b> Old village · East road'}
  if(gangs.bases.includes(p)){
   b.textContent=p.title+' · '+p.area;b.style.color=p.color
  }
  b.onclick=()=>pick(roam,p);$('portPlaces').appendChild(b)
 });
 function navigation(a){
  if(a.time<a.navTime)return;
  a.navTime=a.time+.118;
  const dist=p=>hypot(p.x-a.pos.x,p.z-a.pos.z);
  for(let i=0;i<spots.length;i++)if(dist(spots[i])<19&&!a.visited.has(i)){
   a.visited.add(i);
   try{localStorage.setItem('xion.port.places',JSON.stringify([...a.visited]))}catch{}
   toast(spots[i].title+' discovered · '+a.visited.size+'/'+spots.length)
  }
  if(a.dest&&!cabs.active&&dist(a.dest)<14){
   const t=a.tour;
   if(t&&++t.i<t.stops.length){
    destination(a,spots[t.stops[t.i]]);toast(t.name+' · Next stop is '+a.dest.title)
   }else{
    if(t)toast(t.name+' complete · '+Math.ceil(a.time-t.started)+' seconds');
    else toast('Arrived · '+a.dest.title);
    a.tour=null;destination(a,null)
   }
  }
  let text=venues.inside?'Gold · Staff    Green · Exit':palace.guide(a.pos)||'Explore · '+a.visited.size+'/'+spots.length;
  if(a.car&&hypot(a.pos.x-43,a.pos.z-51)<20&&abs(a.car.v)<4){
   a.car.n=1;text='Nitro refilled'
  }
  waypoint.count=0;
  if(a.dest&&!cabs.active){
   const line=a.route=route(a.pos,a.dest);let length=dist(line[0]);
   for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],x=q.x-p.x,z=q.z-p.z,l=hypot(x,z);
    length+=l;
    for(let j=0;j<l&&waypoint.count<200;j+=7.5){
     const u=p.x+x*j/l,v=p.z+z*j/l,d=hypot(u-a.pos.x,v-a.pos.z);
     if(d<4||d>123)continue;
     dummy.position.set(u,.059,v);dummy.rotation.set(0,Math.atan2(x,z),0);dummy.scale.set(.39,1,3.73);dummy.updateMatrix();
     waypoint.setMatrixAt(waypoint.count++,dummy.matrix)
    }
   }
   waypoint.instanceMatrix.needsUpdate=true;
   text=(a.tour?a.tour.i+1+'/'+a.tour.stops.length+' · ':'')+a.dest.title+' · '+Math.round(length)+' m'
  }
  if(a.pos.x>1250&&a.pos.x<1460&&a.car&&sin(a.heading)>.3)text='Kesar Lookout · Left in '+Math.round(1510-a.pos.x)+' m';
  if(gangs.active.length&&!a.dest)text=gangs.status();
  if(palace.together)text='Mira + Ayan · '+text;
  $('portZone').textContent=zone(a.pos);$('portNav').textContent=cabs.active?(cabs.riding?cabs.privateCar?'Charlie · On trip':'Xion Cabs · On trip':'Gold ring · Pickup'):text;
  mapDraw(a,false)
 }
 function beginLife(a){
  document.body.classList.add('inPort');
  $('portHud').classList.remove('hide');
  a.visited=new Set();try{a.visited=new Set(JSON.parse(localStorage.getItem('xion.port.places')||'[]'))}catch{}
  destination(a,null);a.navTime=0;
  cabs.prepare();for(const v of traffic)v.placed=false;
  traffic.forEach((v,i)=>{
   v.entry=v.since=null;v.racer=a.traffic[i];v.v=8;v.stopUntil=v.alarm=v.damage=0;
   if(v.racer){
    const c=v.racer;
    v.model=c.i;v.kind=c.d.type==='bike'?2:0;c.idx=a.idx;
    const n=v.path.findIndex(e=>e.a.i===4&&e.a.j===4);
    if(n>=0){v.seg=n;v.s=26+i*25}
    c.m.g.visible=c.m.contact.visible=true
   }
   // Keep the junction clear at spawn and when returning to Free Roam.
   v.s=clamp(v.s,stopLine+2,v.path[v.seg].len-stopLine-2);
   // Skip occupied spawn slots, including overlaps on shared routes.
   for(let i=0;i<80;i++){
    locate(v);
    if(!obstruction(v,a)){v.placed=true;break}
    v.s+=6;
    if(v.s>v.path[v.seg].len-stopLine-2){v.seg=(v.seg+1)%v.path.length;v.s=stopLine+2}
   }
   if(!v.placed&&v.racer)v.racer.m.g.visible=v.racer.m.contact.visible=false
  });
  a.park.forEach(c=>{c.idx=a.idx});
  a.avatar.g.position.copy(a.pos);a.avatar.g.rotation.y=a.heading;
  cabs.start(a);roadLife(a,0,false,false);navigation(a)
 }
 function endLife(a){
  cabs.reset();rides.reset();gangs.reset();
  closeMap(a);document.body.classList.remove('inPort');$('portHud').classList.add('hide');
  for(const c of a.traffic)c.m.g.visible=c.m.contact.visible=true
 }
 function life(a,dt,frozen,guard){
  roadLife(a,dt,frozen,guard);rides.driver(a,dt);gangs.tick(a,frozen?0:dt,guard);navigation(a);
  pin.position.y=3.45+.44*sin(a.time*2.83);pin.rotation.y=a.time*1.97
 }
 // A harbour skyline built out of stepped volumes on separate strips
 // of land. Its lowest floor stays in view as long as its roofline.
 function waterfront(){
  const r=mulb(10437),dist=2620;
  const walls=fronts.slice(0,2).map(({map},i)=>{
   const face=tiled(new G.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,
    emissiveIntensity:night?.86:.11}),23.2,20.52);
   face.customProgramCacheKey=()=> 'shorefront'+i;
   const uv=face.onBeforeCompile;
   face.onBeforeCompile=s=>{
    uv(s);
    s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`
     float mist=1.-exp(-.0000015*fogDepth*fogDepth);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist);`)
   };
   return face
  });
  const concrete=metal(0x86929b,.71,.12),trim=metal(0x394955,.46,.26);
  const island=(x,z,across,depth,angle)=>{
   box(x,-1.95,z,across,5.92,depth,0x969590,concrete,angle,dist,false);
   box(x,.91,z,across+.3,.54,depth+.3,0xd2d4c6,trim,angle,dist,false)
  };
  // Keep the northern strip and both flight corridors clear.
  for(const [x,z,count,turn,peak] of [[-520,901,9,0,131],[144,844,11,0,176],
    [560,974,5,0,102],[-869,-235,12,pi/2,173],[-797,422,8,pi/2,131],
    [-475,-1192,9,0,149],[253,-1176,10,0,196],[687,394,5,pi/2,83],
    [702,-307,6,pi/2,110]]){
   const pitch=48;
   const east=x>604;
   island(x,z,count*pitch+33,143,turn);
   // Build the opposite bank up from the seawall to the terraces.
   // All of these parcels are on the far side of the playable quay.
   if(east){
    const west=x-71.5;
    box(west,.95,z,2,.47,count*pitch+33,0xb8bdba,masonry,0,910,false);
    box(west,1.71,z,.24,.91,count*pitch+33,0x414f56,brushed,0,770,false);
    for(let j=-count*2;j<=count*2;j++){
     const q=z+j*12;
     box(west+1.21,3.49,q,.13,4.89,.13,0x4c5459,brushed,0,430,false);
     box(west+1.21,5.95,q,.68,.21,.68,0xffd99a,bright,0,430,false);
     canopy[(j+count*2)%3].items.push({x:west+5.5,y:1.14,z:q+4.7,h:7.3+2.3*sin(q),angle:q,tint:colour(0xa2b399)})
    }
   }
   for(let k=0;k<count;k++){
    const u=(k+.5-count*.5)*pitch,v=(r()-.5)*81;
    const px=x+cos(turn)*u+sin(turn)*(east?18+.4*v:v),pz=z-sin(turn)*u+cos(turn)*v;
    const h=peak*(.29+r()*.65)*(.94+.19*cos(k*2.52)),w=20+r()*21,d=24+r()*22;
    const material=walls[k%2],color=[0x87a0b1,0xcedeeb,0xafbbb9,0xece3d8][k%4];
    function volume(y,a,b,t,m,tint){
     box(px,y+t/2,pz,a,t,b,tint,m,0,dist,false)
    }
    if(east){
     const baseX=x-50,cap=k%2?0x807768:0x9da4aa;
     box(baseX,3.51,pz,21,4.76,43,0xffffff,fronts[4],0,915,false);
     box(baseX,6.12,pz,22.7,.55,45,cap,masonry,0,915,false);
     box(baseX,10.54,pz,20.1,8.38,41,0xffffff,fronts[k%2?2:3],0,915,false);
     box(baseX,14.87,pz,20.88,.57,41.81,cap,masonry,0,915,false);
     box(baseX-11.21,4.68,pz,2.27,.24,42,0x373c42,brushed,0,540,false);
     for(let n=-3;n<=3;n++)box(baseX-10.55,8.07,pz+n*6.57,.72,13.8,.41,cap,masonry,0,540,false)
    }
    volume(-1,w+4,d+4,8,trim,0xdad8ca);
    volume(7,w,d,h-7,east?fronts[k%2]:material,color);
    volume(h-.42,w+.83,d+.64,1.24,trim,0xfefefe);
    if(k%3){
     volume(h,w*.71,d*.73,h*.18,material,color);
     volume(h*1.18,w*.75,d*.77,1.5,concrete,0xdbd6ca);
     volume(h*1.18+1,w*.37,d*.46,4,trim,0xadadaf)
    }else{
     volume(h,w*.8,d*.72,4.9,concrete,0xaaaaaa);
     volume(h+4.9,w*.53,d*.43,8,trim,0xffffff);
     volume(h+12,.86,.86,15,concrete,0xffffff);
     volume(h+27,.91,.95,.8,bright,0xff563b)
    }
    for(let f=19;f<h;f+=20.52)volume(f,w+.33,d+.4,.76,trim,0xaabbae)
   }
  }
 }
 waterfront();
 // A small group of windblown leaves in each tree well at walking
 // distance. Use one instanced cutout batch for the whole city.
 {
  const r=mulb(7434);
  const scatter=cv(512,512,c=>{
   for(let i=0;i<57;i++){
    const a=r()*pi*2,d=29+207*r()**1.31;
    c.save();c.translate(256+cos(a)*d,256+sin(a)*d);c.rotate(r()*pi*2);
    c.scale(.59+r()*.72,.5+r()*.67);
    for(const [col,dy] of [['#13121482',1.9],[['#846644','#937b42','#765541','#b29769','#777443'][i%5],0]]){
     c.fillStyle=col;c.beginPath();c.moveTo(-7,dy);
     c.quadraticCurveTo(-2,-7+dy,9,dy);c.quadraticCurveTo(0,7+dy,-7,dy);c.fill()
    }
    c.fillStyle='#ebc07d8e';c.fillRect(-8,-.33,14,.67);c.restore()
   }
  });
  const litter=metal(0xaf9e89,.91,.01,{map:scatter,alphaTest:.31});
  for(const b of canopy)for(const t of b.items)if(!t.y&&t.h>6){
   sheet(litter,t.x,.063,t.z,4.41,4.41,0xffffff,t.angle,72)
  }
 }
 // Bloom responds to hot light sources. This small forward glow gives
 // the lamps a luminous edge on phones without post-processing too.
 if(night){
  const star=cv(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64);
   for(const [q,a] of [[0,1],[.047,.79],[.105,.36],[.28,.112],[.55,.039],[1,0]])g.addColorStop(q,'rgba(255,248,227,'+a+')');
   c.fillStyle=g;c.fillRect(0,0,128,128)
  });
  const m=new G.MeshBasicMaterial({map:star,transparent:true,blending:G.AdditiveBlending,depthWrite:false,opacity:.71});
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
    vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
    mvPosition.xy+=position.xy*length(instanceMatrix[0].xyz);
    gl_Position=projectionMatrix*mvPosition;`)
  };
  const card=new G.PlaneGeometry();
  for(const f of fixtures)if(f.y>=4.35&&f.y<=17&&f.power>21){
   const size=min(5.5,1.96+f.power*.024);
   add(m,card,f.x,f.y+.134,f.z,size,size,1,f.hex,0,308,false)
  }
 }
 bakeSun();bake();
 const climate=createCityClimate({scene,sky:skyDome,sun:sunlight,fill:cityFill,skyLight:skylight,lightPool,bright,fronts:[...fronts,curved],conditions});
 const systems=createCitySystems(climate);
 return {airport,business,palace,venues,systems,climate,village,rides,cabs,gangs,footContact,navigate:destination,obstruction,zone,scene,woods,sky:skyDome,enter,exit,tick,fleet,traffic,parked,solids,cell,constrain,resolve,camera,recall,drop,place,showMap,nodes,roads,route,project,spots}
}

// Local, single-player accounts. Only the city clock earns revenue.
function createCityDesk(places,navigate,venues,village){
 const key='xion.city.accounts.1',panel=$('cityDesk'),button=$('cityCash');
 const money=n=>'₹'+n.toLocaleString('en-IN');
 const customsRate=50000;
 const fresh=()=>({bank:0,cash:5000,room:'',food:0,kits:0,log:[]});
 let state={accounts:crew.map(fresh),elapsed:0,minutes:0},temporary=false;
 try{
  const data=JSON.parse(localStorage.getItem(key));
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  if(data&&valid(data.minutes)&&data.elapsed>=0&&data.elapsed<60000&&Number.isFinite(data.elapsed)
    &&data.accounts.length===crew.length&&data.accounts.every(p=>[p.bank,p.cash,p.food,p.kits].every(valid)&&Array.isArray(p.log)&&['','Deluxe','Penthouse'].includes(p.room)))state=data
 }catch{}
 function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{temporary=true}
 }
 state.accounts.forEach(XionRetail.account);
 const store=XionRetail.counter(panel,save,close,()=>temporary);
 const outfit=id=>XionRetail.equipped(state.accounts[id]);
 function selected(id,bike){
  const account=state.accounts[id];
  return XionRetail.stock().find(r=>r.bike===bike&&account[bike?'bike':'car']===r.key&&XionRetail.owns(account,r))?.i
 }
 let last=null,lastLabel='',previous=0;
 function stop(){last=null;save()}
 document.addEventListener('visibilitychange',stop);
 window.addEventListener('pagehide',stop);
 // Keep the interaction prompt with the city HUD. The city scene and this
 // controller are built once and reused on subsequent Free Roam visits.
 const prompt=document.createElement('button'),styles=document.createElement('style');
 prompt.id='venueAction';prompt.className='hide';
 styles.textContent=`
#roam #venueAction{position:absolute;left:50%;bottom:20%;transform:translateX(-50%);z-index:9;max-width:48vw;border:1px solid #efcb80;background:#f4d492;color:#16212b;border-radius:9px;padding:9px 15px;font:700 13px system-ui;box-shadow:0 3px 13px #0006}
#roam #venueAction:disabled{background:#091c28e8;border-color:#f4d49266;color:#fff4dc;opacity:1;pointer-events:none;font-weight:500}
@media(max-height:560px){#roam #venueAction{top:16%;bottom:auto;font-size:11px;max-width:41vw;padding:5px 8px}}
#roam:has(#portMap:not(.hide)) #venueAction{display:none}
`;
 $('portHud').append(styles,prompt);
 const near=a=>a.city?.airport?.locate(a.pos)?.f.spot||venues?.inside?.spot||(a.pos.x>4660?village?.spot:null)||places.find(p=>p.id==='dock'&&Math.hypot(p.x-a.pos.x,p.z-a.pos.z)<=15);
 function showService(a){
  const air=a.city?.airport?.prompt(a);
  const staff=venues.contact||village?.contact;
  const shopping=XionRetail.store(venues.inside?.spot.id);
  const label=air?air.label:staff?'P · '+staff.name+'  /  '+staff.job:shopping?'P · '+venues.inside.spot.title+' · Browse':venues.hint;
  if(prompt.textContent!==label)prompt.textContent=label;
  prompt.classList.toggle('hide',!label);
  prompt.disabled=air?!air.open:!staff&&!shopping&&venues.inside?.spot.owner!==2
 }
 function record(p,label,n){
  p.log.unshift(label+'  '+(n<0?'−':'+')+money(Math.abs(n)));p.log.length=Math.min(10,p.log.length)
 }
 function tick(a){
  if(document.hidden||a.map){last=null;return}
  const now=performance.now();
  if(last!==null)state.elapsed+=now-last;
  last=now;
  while(state.elapsed>=60000){
   state.elapsed-=60000;state.minutes++;
   const owner=state.accounts[0];
   owner.bank+=130000;
   record(owner,'South Docks',100000);record(owner,'Crown Grand',30000);
   const sujal=state.accounts[2];
   sujal.bank+=customsRate;record(sujal,'Sujal Customs',customsRate);
   save();
   if(a.id===0||a.id===2)toast(crew[a.id][0]+' · '+money(a.id===2?customsRate:130000)+' credited to Xion Bank')
  }
  showService(a);
  if(now-previous<200)return;
  previous=now;
  const label='P · '+money(state.accounts[a.id].bank);
  if(label!==lastLabel)button.textContent=lastLabel=label
 }
 function close(){
  store.stop();panel.close();resetKeys();last=null;
  if(roam)roam.map=false
 }
 panel.oncancel=e=>{e.preventDefault();close()};
 panel.onkeydown=e=>e.stopPropagation();
 button.onclick=prompt.onclick=open;
 function open(){
  const a=roam;
  if(!a?.city||a.map||a.board||a.flight||a.law?.detained)return;
  releaseLook();resetKeys();stop();a.map=true;
  const id=venues.inside?.spot.id;
  if(XionRetail.store(id)&&!a.car)store.open(a,state.accounts[a.id],id,venues.contact?.start);
  else render();
  panel.showModal()
 }
 function render(message=''){
  const a=roam,p=state.accounts[a.id],here=near(a),staff=venues.contact||village?.contact,id=staff?.service||(here?.id==='dock'?'dock':null);
  panel.replaceChildren();
  function el(tag,text,parent=panel){
   const node=document.createElement(tag);node.textContent=text;parent.append(node);return node
  }
  function action(label,fn,parent){
   const b=el('button',label,parent);
   b.onclick=()=>{if(panel.open&&b.isConnected){const result=fn();save();if(panel.open&&!store.active)render(result)}};
   return b
  }
  function buy(label,cost,apply){
   const price=state.policy==='market'&&['gear','food'].includes(id)?Math.floor(cost*.9):cost;
   action(label+' · '+money(price),()=>{
    if(p.cash+p.bank<price)return 'Insufficient funds';
    const cash=Math.min(price,p.cash);p.cash-=cash;p.bank-=price-cash;
    record(p,label,-price);apply();return label+' · Paid '+money(price)
   })
  }
  action('Close',close);
  el('small','XION CITY   /   '+crew[a.id][0].toUpperCase());
  el('h2',here?.title||'City services');
  if(staff)el('div',staff.name+' · '+staff.job);
  const summary=el('section','Xion Bank');
  el('strong',money(p.bank),summary);
  el('div','Cash '+money(p.cash)+' · Cash first, then bank',summary);
  el('output',message+(temporary?' · Storage unavailable, session only':''));
  if(a.city.airport?.menu(a,p,{action,el,buy,close,money}))return;
  if(a.city.palace?.canInvite(a))action(a.city.palace.together?'Drop off family':'Take Mira and Ayan',()=>{close();a.city.palace.invite(a)});
  if(here?.owner===2){
   el('p',here.id==='cove'?'Sujal’s home · Sea view, study, suite and indoor pool.':'Owner · Sujal  /  '+money(customsRate)+' per active minute');
   if(a.id===0||a.id===2){
    action('Faiz & Sujal · Best friends',()=>{close();a.city.palace.life.open(-6)});
    if(here.id==='cove'){
     action('Rest in the villa',()=>{a.law.restore(100);return 'Rested · Full health'});
     if(id==='cove')action('Chai and breakfast',()=>{if(p.food>=3)return 'You already have provisions';p.food++;return 'Naina packed a meal for the road.'})
    }else if(id==='customs'){
     action('Refill nitro · On the house',()=>{
      const car=a.park.find(c=>c.d.type!=='bike'&&Math.hypot(c.pos.x-here.x,c.pos.z-here.z)<26&&c!==a.held);
      if(!car)return 'Park your car outside the workshop first.';
      car.n=1;return 'Kabir · The tank is full. Ready for the road.'
     })
    }
   }else el('p','Play as Faiz (1) or Sujal (3) to work together.')
  }else if(id==='market'){
   const [name,price,hp]=[['Mango basket',120,10],['Masala chai',35,15],['Village thali',160,35],['Fresh roti',60,15]][staff.index];
   buy(name,price,()=>{a.law.restore(hp);if(staff.index!==1)p.food++});
   el('p','The guest house is across from the market to the west. Follow the lane east to the horse paddocks.')
  }else if(id==='dispatch'){
   el('p','Dispatch · Select a destination below to receive a GPS route.');
   action('Request first aid',()=>{a.law.restore(50);return 'The duty medic has treated you.'})
  }else if(id==='protocol'){
   el('p','The President is in his office through the centre doors. Visit the library to the left or the residence to the right.');
   action('Ask about market prices',()=>state.policy==='market'?'Market Day · 10% off at both marts':'Standard prices today')
  }else if(id==='dine'){
   buy('Brasserie dinner',650,()=>{a.law.restore(40);p.food++})
  }else if(id==='bank'){
   for(const amount of [1000,5000,30000])for(const deposit of [true,false]){
    const label=deposit?'Deposit':'Withdraw';
    action(label+' '+money(amount),()=>{
     const n=deposit?amount:-amount;
     if(p.cash<n||p.bank< -n)return 'Insufficient funds';
     p.bank+=n;p.cash-=n;record(p,label,n);return 'Transfer complete'
    })
   }
  }else if(id==='hotel'||id==='suite'){
   el('div','★★★★★  ·  Owned by Faiz');
   if(p.room){
    el('h2',p.room+' suite');
    if(id==='hotel')el('p','Your door is open past the restaurant on the '+(p.room==='Deluxe'?'left.':'right.'));
    action('Rest · Full health',()=>{a.law.restore(100);return 'Fully rested'});
    buy('Room service meal',450,()=>p.food++);
    if(id==='hotel')action('Check out',()=>{p.room='';return 'Checked out'})
   }else{
    el('p','Check in for unlimited rest until checkout. The penthouse includes two first aid kits.');
    buy('Deluxe',3500,()=>p.room='Deluxe');
    buy('Penthouse',12000,()=>{p.room='Penthouse';p.kits+=2})
   }
  }else if(id==='police'){
   const stars=a.law.stars;
   el('p',stars?'Wanted level '+stars:'No outstanding fines');
   if(stars)buy('Settle fine',stars*1000,()=>a.law.settleFine())
  }else if(id==='house'){
   el('p','President Ayaan Khan · Office of Xion City');
   el('div',state.policy==='market'?'Market Day is in force. Both marts offer 10% off.':'Standard prices are in force.');
   action('Request presidential decree',()=>{
    state.policy=state.policy==='market'?'standard':'market';return 'President Khan has approved the new market policy.'
   })
  }else if(id==='food'||id==='gear'){
   el('p',id==='food'?'Groceries and meals':'Health supplies');
   if(id==='food'){buy('Meal',200,()=>p.food++);buy('Family pack · 5 meals',850,()=>p.food+=5)}
   else{buy('First aid kit',750,()=>p.kits++);buy('Travel pack · 3 kits',1950,()=>p.kits+=3)}
  }else if(here?.id==='village')el('p','Visit the four market stalls north of the well. Press P to speak with the sellers.');
  else if(id==='dock')el('p','Faiz Logistics · Freight terminals 01 and 02');
  else el('p',here?venues.hint+' · Approach a member of staff and press P.':'Choose a GPS destination and enter on foot. Press P or click the staff name at the counter.');
  for(const [item,label,hp] of [['food','Meal',25],['kits','First aid',65]])if(p[item]){
   action(label+' × '+p[item]+' · +'+hp+' HP',()=>{
    if(a.law.health>=100)return 'Already at full health';
    p[item]--;a.law.restore(hp);return 'Health restored'
   })
  }
  const collection=el('section','Personal collection');
  if(!a.car)action('My wardrobe',()=>store.open(a,p,'closet'),collection);
  if(a.city.airport){
   action('GPS · City Airport',()=>{close();a.tour=null;navigate(a.city.airport.fields[0].spot)},collection);
   for(const [key,name] of [['meridian','Meridian S7'],['velour','Velour LX']])if(p.owned.includes(key))el('div','Owned jet · '+name,collection)
  }
  const garage=XionRetail.stock().filter(row=>XionRetail.owns(p,row));
  if(garage.length)el('div','Owned vehicles · '+garage.map(r=>r.name).join(', '),collection);
  for(const shop of places.filter(q=>XionRetail.store(q.id)))action('GPS · '+shop.title,()=>{close();a.tour=null;navigate(shop)},collection);
  const income=el('section','Business income per active minute');
  el('div','Faiz · South Docks '+money(100000)+' + Crown Grand '+money(30000),income);
  el('div','Sujal · Sujal Customs '+money(customsRate),income);
  el('div','Next bank credit in '+Math.ceil((60000-state.elapsed)/1000)+'s of play',income);
  el('small','GPS  /  CITY DIRECTORY');
  if(village){
   el('p','Stop a car at Azure Palace and choose Take family for a trip with Mira and Ayan.');
   action('Old village · East road',()=>{close();a.tour=null;navigate(village.spot)});
   action('Azure Palace · Family',()=>{close();a.tour=null;navigate(a.city.spots[9])})
  }
  const list=el('div','');
  for(const place of places)if(place!==village?.spot)action(place.title,()=>{close();a.tour=null;navigate(place)},list);
  if(p.log.length){
   const log=el('section','Recent activity');
   for(const entry of p.log)el('div',entry,log)
  }
 }
 function payCab(id,cost,name){
  const p=state.accounts[id];
  if(!Number.isSafeInteger(cost)||cost<=0||p.cash+p.bank<cost)return false;
  const cash=Math.min(cost,p.cash);
  p.cash-=cash;p.bank-=cost-cash;record(p,'Xion Cabs · '+name,-cost);save();return true
 }
 function householdPurchase(id,cost,label,item){
  const p=state.accounts[id];
  if(!Number.isSafeInteger(cost)||cost<=0||p.cash+p.bank<cost)return false;
  const cash=Math.min(p.cash,cost);p.cash-=cash;p.bank-=cost-cash;
  if(item==='food'||item==='kits')p[item]++;
  record(p,label,-cost);save();return true
 }
 // Save each story award with its receipt in the same account write.
 function reward(chapter,n){
  const p=state.accounts[0],flag=1<<chapter;
  if(p.docksAwards&flag)return false;
  p.docksAwards=(p.docksAwards||0)|flag;
  p.bank+=n;record(p,'South Docks · Ch '+(chapter+1),n);save();return true
 }
 // Store both partners' receipts with the route checkpoint. An old
 // confirmation cannot repeat a payment, even after a save and reload.
 const work=state.joint;
 if(!work||!Number.isSafeInteger(work.runs)||work.runs<0||!Number.isInteger(work.step)||work.step<0||work.step>3)
  state.joint={runs:0,step:0,active:false};
 else work.active=work.active===true;
 function jointProgress(){return {...state.joint}}
 function setJointActive(active){state.joint.active=active;save()}
 function jointStep(run,step){
  const job=state.joint;
  if(!job.active||job.runs!==run||job.step!==step)return false;
  if(step<3)job.step++;
  else{
   const fee=run%2?45000:25000;
   for(const id of [0,2]){
    const p=state.accounts[id];p.bank+=fee;
    record(p,run%2?'Old village delivery':'Crown Grand delivery',fee)
   }
   job.runs++;job.step=0;job.active=false
  }
  save();return true
 }
 return {tick,open,save:stop,reward,jointProgress,setJointActive,jointStep,householdPurchase,available:id=>state.accounts[id].cash+state.accounts[id].bank,payCab,room:id=>state.accounts[id].room,preview:store.frame,
  outfit,avatar:id=>XionRetail.wear(id,outfit(id)),selected}
}

// Ground floors use the same metres, street coordinates and wall grid as the city.
// In each plan u runs to the visitor's right and v runs inward from the door.
function createCityVenues({scene,wall,box,front,night,colour,lettering,fixture,occl,lightPool}){
 const G=THREE,pi=Math.PI,{abs,min,max,hypot,sin,cos}=Math;
 const buildings=[],cube=new G.BoxGeometry(),round=new G.CylinderGeometry(.5,.5,1,20);
 const globe=new G.SphereGeometry(.5,12,8),board=new G.PlaneGeometry();
 const decal=new G.PlaneGeometry().rotateX(-pi/2);
 const ivory=0xffefcf,oak=0x81452e,walnut=0x492e25,gold=0xe2b468,iron=0x22303b,sea=0x20665f;
 const warm=0xffdda2,white=0xfaf8ed,blue=0x99dfff;
 // A small indirect fill on surfaces under the canopy avoids extra per-pixel lights.
 function finish(roughness,metalness,fill){
  return new G.MeshStandardMaterial({roughness,metalness,envMapIntensity:.42,
   emissive:colour(fill),emissiveIntensity:night?.68:.32})
 }
 const satin=finish(.65,.07,0x51463e),alloy=finish(.3,.56,0x3b3229);
 const glow=new G.MeshBasicMaterial({color:new G.Color().setScalar(1.65)});
 const glass=new G.MeshStandardMaterial({color:0x9cdce5,transparent:true,opacity:.29,depthWrite:false,roughness:.15,side:G.DoubleSide});
 const labels=new Map(),stamp=new G.Object3D();
 let floorMaterial,painting;
 function textures(){
  if(floorMaterial)return;
  const random=mulb(173);
  const marble=cv(512,512,(ctx,w,h)=>{
   ctx.fillStyle='#ad9c8b';ctx.fillRect(0,0,w,h);
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    ctx.fillStyle=['#f5eee1','#e7e0d1','#eee6d8'][random()*3|0];ctx.fillRect(i*128+1,j*128+1,127,127)
   }
   for(let k=0;k<44;k++){
    const offset=random()*720-230;ctx.strokeStyle=k%2?'#aa88553b':'#ffffff8a';ctx.lineWidth=random()*2;
    ctx.beginPath();for(let i=0;i<=w;i+=4)ctx.lineTo(i,offset+i*.44+sin(i/37+k)*11+random()*4);ctx.stroke()
   }
  });
  floorMaterial=finish(.31,.12,0x564f43);floorMaterial.map=marble;
  const mural=cv(768,320,(c,w,h)=>{
   const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#175262');sky.addColorStop(.68,'#ffd99a');sky.addColorStop(1,'#407779');
   c.fillStyle=sky;c.fillRect(0,0,w,h);c.fillStyle='#ffda90';c.beginPath();c.arc(490,129,70,0,2*pi);c.fill();
   for(let j=0;j<3;j++){
    c.fillStyle=['#bf7558','#2f6060','#123640'][j];c.beginPath();c.moveTo(0,h);
    for(let x=0;x<w+12;x+=9)c.lineTo(x,153+j*52+sin(x/66+j)*36+random()*13);
    c.lineTo(w,h);c.fill()
   }
   c.fillStyle='#dbbc79';for(let i=0;i<170;i++)c.fillRect(random()*w,260+random()*60,random()*22,1)
  });
  painting=new G.MeshBasicMaterial({map:mural})
 }
 function register(spot,x,z,w,d,s,h,accent){
  const edge=z+s*d/2,b={spot,x,edge,w,d,s,accent,staff:[],doors:[],suites:[],plan:[],atms:[]};
  buildings.push(b);
  const side=(w-5)/2;
  // Open portal with solid window bays. Do not leave the old full-width retail slab behind.
  for(const k of [-1,1]){
   const u=k*(side+5)/2;
   if(spot.owner===2||XionRetail.store(spot.id)){
    box(x+u,1.76,edge,side,3.25,.08,0xffffff,glass);
    box(x+u,.18,edge,side,.36,.38,iron);
    box(x+u,3.94,edge,side,1.38,.38,iron)
   }else box(x+u,2.32,edge,side,4.64,.38,0xffffff,front);
   wall(x+u,edge,side,.38,h);
   box(x+k*(w/2-.18),2.32,z,.36,4.64,d,0xffffff,front);
   wall(x+k*(w/2-.18),z,.36,d,h);
   for(let i=1;i<side/4;i++)box(x+k*(2.5+4*i),2.31,edge+s*.24,.19,4.62,.27,iron);
  }
  box(x,2.32,z-s*d/2,w,4.64,.36,0xffffff,front);wall(x,z-s*d/2,w,.36,h);
  box(x,3.86,edge,5,1.58,.38,iron);
  wall(x,edge,5,.36,.08).vehicleOnly=true;
  const portal=new G.Group();portal.position.set(x,0,edge);portal.rotation.y=s>0?0:pi;scene.add(portal);
  b.portal=portal;b.gap=0;
  for(const side of [-1,1]){
   const panel=new G.Group();portal.add(panel);
   const trim=new G.MeshStandardMaterial({color:colour(gold),metalness:.54,roughness:.34});
   for(const [u,y,width,height,m] of [[0,1.55,2.48,3,glass],[0,.21,2.49,.3,trim],[0,2.98,2.49,.12,trim],[side*1.21,1.55,.08,3,trim],[-side*1.21,1.55,.08,3,trim],[-side*1.02,1.33,.07,.73,trim]]){
    const part=new G.Mesh(cube,m);part.scale.set(width,height,.08);part.position.set(u,y,m===glass?0:.065);panel.add(part)
   }
   panel.position.x=side*1.25;b.doors.push(panel)
  }
 }
 function furnish(b){
  textures();
  const {spot,x,edge,s,w,d,accent}=b,id=spot.id,H=w/2;
  const root=b.root=new G.Group();root.name=spot.title+' · Interior';b.portal.add(root);
  const color={cove:0x1b504c,customs:0x223949,motors:0x203647,threads:0x834336,hotel:0x164c49,house:0x203f39,police:0x193451,bank:0x18524e,gear:0x493367,food:0x8e3727}[id];
  const metal=id==='police'||id==='gear'?0xa3bac7:gold;
  const light=id==='police'||id==='gear'?0xd1efff:warm;
  const groups=new Map(),random=mulb(79+Math.floor(w));
  function item(geo,mat,u,y,v,width,height,depth,tint,angle=0,lean=0){
   const key=geo.id+'/'+mat.id;
   if(!groups.has(key))groups.set(key,{geo,mat,items:[]});
   stamp.position.set(u,y,-v);stamp.rotation.set(0,angle,lean,'YXZ');stamp.scale.set(width,height,depth);stamp.updateMatrix();
   groups.get(key).items.push([stamp.matrix.clone(),colour(tint)])
  }
  const B=(u,y,v,a,h,c,t,m=satin,r=0)=>item(cube,m,u,y,v,a,h,c,t,r);
  const D=(u,y,v,a,h,t,m=alloy)=>item(round,m,u,y,v,a,h,a,t);
  function block(u,v,a,c,h){
   const rect=wall(x+s*u,edge-s*v,a,c,h);
   b.plan.push(rect);
   if(h<3.3)item(decal,occl,u,.105,v,a+1.38,1,c+1.38,white);
   return rect
  }
  function solid(u,v,a,c,h,t,m=satin){
   block(u,v,a,c,h);B(u,.06+h/2,v,a,h,c,t,m)
  }
  function label(text,u,y,v,size,angle=0){
   if(!labels.has(text))labels.set(text,lettering(text,'#102531','#ffe5ab'));
   item(board,labels.get(text),u,y,v,size,size*.19,1,0xffffff,angle)
  }
  function panel(u,v,a,c,t=color){
   solid(u,v,a,c,4.43,t);
   for(const [y,h] of [[.23,.32],[1.12,.055],[4.11,.09]])B(u,y,v,a+.035,h,c+.035,metal,alloy)
  }
  function partition(v,start,end,gaps){
   let from=start;
   for(const gap of gaps){
    const [u,width,title]=gap,l=u-width/2,r=u+width/2;
    panel((from+l)/2,v,l-from,.24);
    for(const side of [l,r])B(side,1.65,v,.1,3.3,.35,metal,alloy);
    B(u,3.9,v,width,1.24,.26,walnut);
    label(title,u,3.75,v-.145,width-.12);label('LOBBY',u,3.75,v+.145,2.4,pi);
    from=r
   }
   panel((from+end)/2,v,end-from,.24)
  }
  function carpet(u,v,a,c,t=color){
   B(u,.082,v,a,.014,c,t);
   for(const k of [-1,1]){
    B(u+k*(a/2-.18),.092,v,.038,.01,c-.32,metal);
    B(u,.092,v+k*(c/2-.18),a-.32,.01,.038,metal)
   }
  }
  function plant(u,v){
   block(u,v,.72,.72,.81);D(u,.42,v,.69,.73,walnut,satin);D(u,.8,v,.74,.08,metal);
   for(let i=0;i<12;i++){
    const r=i*2.4,h=.66+random()*.87;
    item(globe,satin,u+cos(r)*.24,.78+h*.36,v+sin(r)*.24,.27,h,.13,[0x2b7045,0x779552,0x214f41][i%3],r,-.24-random()*.7)
   }
  }
  function art(u,v,size){
   B(u,2.44,v,size+.18,size*.43+.18,.07,metal,alloy);
   item(board,painting,u,2.44,v-.045,size,size*.43,1,0xffffff)
  }
  function screen(u,v,y=.98){
   B(u,y+.11,v,.34,.23,.11,iron);B(u,y+.38,v,.71,.43,.082,iron);
   B(u,y+.38,v-.046,.64,.36,.02,0x156278,glow);
   for(let i=0;i<3;i++)B(u-.05,y+.44-i*.067,v-.06,.44-.07*i,.022,.014,blue,glow)
  }
  function desk(u,v,length,title){
   solid(u,v,length,.94,.95,walnut);
   fixture(x+s*u,3.74,edge-s*(v-.7),light,46,12);
   item(decal,lightPool,u,.116,v-1,6,1,5,light);
   B(u,1.03,v,length+.17,.11,1.1,ivory);
   B(u,.21,v-.49,length,.038,.03,light,glow);
   for(let j=-length/2+.2;j<length/2;j+=.32)B(u+j,.6,v-.48,.052,.69,.052,oak);
   label(title,u,.62,v-.53,min(3.4,length*.55));screen(u-length*.34,v,1.08);
   B(u+length*.31,1.12,v,.46,.075,.32,iron);
   B(u+length*.31,1.17,v,.36,.025,.24,white)
  }
  function seat(u,v,wide=2.9,t=color,dir=1){
   block(u,v,wide,1,.93);
   B(u,.28,v,wide,.42,1,t);B(u,.73,v+dir*.42,wide,.67,.2,t);
   for(const k of [-1,1]){
    B(u+k*(wide/2-.1),.58,v,.18,.4,1,t);
    B(u+k*wide*.21,.5,v-dir*.07,wide*.43,.17,.72,t);
    if(wide>2)item(cube,satin,u+k*.83,.79,v+dir*.19,.44,.44,.18,k<0?metal:ivory,0,.18*k)
   }
  }
  function table(u,v,a,c,y=.76){
   block(u,v,a,c,y);
   B(u,y,v,a,.13,c,oak);B(u,y-.09,v,a-.05,.05,c-.05,metal,alloy);
   for(const k of [-1,1])for(const j of [-1,1])B(u+k*(a/2-.14),y/2,v+j*(c/2-.14),.105,y,.105,walnut);
  }
  function salon(u,v){
   carpet(u,v,5.8,6.6,0x8a5c42);seat(u,v-2,3.6,color,-1);seat(u,v+2,3.6);
   table(u,v,2.4,1,.51);D(u,.78,v,.26,.43,metal);D(u,1.02,v,.43,.16,0x6c9a67,satin);
   plant(u-2.46,v+2);plant(u+2.46,v-2)
  }
  function employee(name,job,service,u,v,skin=3,coat=color,travel=1.3){
   b.staff.push({name,job,service,u,v,skin,coat,travel,offset:0,phase:b.staff.length*2.4,heading:0})
  }
  function medallion(u,v,r){
   D(u,.087,v,r,.025,metal);D(u,.106,v,r-.18,.024,color,satin);
   for(let i=0;i<8;i++)B(u,.125+i*.001,v,r*.68,.012,.09,metal,alloy,i*pi/8);
   D(u,.15,v,r*.3,.052,metal)
  }
  // The shell is open under the tower. Its underside is a coffered ceiling.
  const floor=new G.Mesh(new G.PlaneGeometry(w-.3,d-.3),floorMaterial.clone());
  floor.material.map=floorMaterial.map.clone();floor.material.map.repeat.set(w/6,d/6);floor.material.map.needsUpdate=true;
  floor.rotation.x=-pi/2;floor.position.set(0,.065,-d/2);floor.receiveShadow=true;root.add(floor);
  B(0,4.52,d/2,w,.15,d,ivory);
  B(0,2.27,d-.28,w-.4,4.44,.18,ivory);
  for(const k of [-1,1]){
   B(k*(H-.28),2.27,d/2,.18,4.44,d-.5,ivory);
   if(spot.owner!==2&&!XionRetail.store(id))B(k*(H+2.5)/2,2.27,.29,H-2.5,4.44,.18,color);
   for(const y of [.38,1.12,4.12])B(k*(H-.39),y,d/2,.06,.09,d-.6,metal,alloy);
   for(let v=2;v<d-1;v+=3.2){
    B(k*(H-.4),2.38,v,.12,4.15,.14,walnut);
    B(k*(H-.49),2.53,v,.14,1.2,.18,light,glow)
   }
  }
  label('EXIT   /   CITY',0,3.66,.24,3.62,pi);
  for(let u=-Math.floor((H-2)/6)*6;u<H-1;u+=6){
   B(u,4.32,d/2,.23,.23,d-.6,walnut);
   for(let v=3;v<d;v+=6){
    B(u,4.18,v,.12,.045,3.48,light,glow);
    if(u===0)B(0,4.38,v,w-.6,.12,.2,metal,alloy)
   }
  }
  function chandelier(u,v,r){
   fixture(x+s*u,3.44,edge-s*v,warm,38,11);
   item(decal,lightPool,u,.16,v,r*4,1,r*4,warm);
   D(u,4.16,v,r*2.15,.13,metal);
   for(let i=0;i<18;i++){
    const a=i*pi/9,q=u+cos(a)*r,t=v+sin(a)*r,h=.61+.44*sin(a*3);
    D(q,4.11-h/2,t,.036,h,metal);D(q,4.1-h,t,.14,.34,warm,glow)
   }
  }
  const market=spot.owner===2||id==='food'||id==='gear'||XionRetail.store(id);
  carpet(0,5.5,4.68,10.2);
  for(const k of [-1,1]){
   if(XionRetail.store(id))plant(k*(id==='motors'?6:8.5),1.04);
   else plant(k*3.25,2.34);
   plant(k*(H-2),d-2);
   if(!market)for(let v=6;v<d-5;v+=12){
    const u=k*10;
    block(u,v,1,1,4.5);D(u,2.23,v,.91,4.4,ivory,satin);
    for(const y of [.28,.57,3.99,4.22])D(u,y,v,1.14,.11,metal)
   }
  }
  function bookcase(u,v,width){
   solid(u,v,width,.47,2.67,walnut);
   for(let row=0;row<5;row++){
    B(u,.31+row*.47,v-.33,width,.06,.24,oak);
    for(let k=-width/2+.18;k<width/2-.1;k+=.27){
     const h=.26+random()*.15;
     B(u+k,.34+h/2+row*.47,v-.31,.25,h,.12,[color,ivory,0x974431,0x305168,0xac802c][random()*5|0])
    }
   }
  }
  function conference(u,v,length){
   carpet(u,v,length+4,7);table(u,v,length,2.1,.84);
   for(let k=-length/2+1;k<length/2;k+=2)for(const side of [-1,1]){
    seat(u+k,v+side*1.87,.95,walnut,side);B(u+k,.92,v+side*.66,.38,.03,.34,white);
    D(u+k+.35,1.04,v+side*.65,.11,.24,blue)
   }
  }
  if(id==='cove'){
   // A central hall connects the sitting room, kitchen and private wing.
   medallion(0,9,4.9);chandelier(0,9,1.83);
   salon(-9,7);art(-9,12.85,5.6);panel(-9,13,8,.18,walnut);
   carpet(9,7,9.2,7.6,sea);table(9,7,4.8,1.65);
   for(const k of [-1,1])for(const j of [-1,0,1]){
    seat(9+j*1.51,7+k*1.45,.84,walnut,k);D(9+j*1.51,.85,7+k*.51,.52,.044,ivory,satin)
   }
   desk(9,12,6.6,'COVE KITCHEN');employee('Naina','House manager','cove',9,13.2,1,sea);
   solid(9,15.4,8,1,.93,walnut);B(9,1.05,15.4,8.1,.12,1.08,ivory);
   for(const k of [6,8,10,12])B(k,2.36,15.65,1.96,1.35,.44,oak);
   partition(18,-H+.4,H-.4,[[-9,3.6,'STUDY'],[0,4,'COURTYARD'],[9,3.6,'SUITE']]);
   for(const k of [-1,1])panel(k*4.35,24.9,.28,13.7);
   bookcase(-10.5,30.8,10);table(-10,24,5,2);seat(-10,25.8,1.2);
   screen(-10,23.8,.83);label('FAIZ   +   SUJAL     /     FIRST BUILD',-10.5,3.46,30.6,6.4);
   for(const u of [-14.5,-6])plant(u,22);
   carpet(10.5,26.5,8,8.4);solid(10.5,27,4.4,5,.54,walnut);
   B(10.5,.8,27,4.3,.47,4.94,ivory);B(10.5,1.14,26.15,4.32,.19,3.12,sea);
   solid(10.5,29.6,6,.35,1.84,walnut);
   for(const k of [-1,1]){
    B(10.5+k,1.19,28.83,1.74,.3,.87,white);
    table(10.5+3*k,28.8,1,1);D(10.5+3*k,1.12,28.8,.11,.55,metal);
    D(10.5+3*k,1.5,28.8,.71,.47,warm,glow)
   }
   art(10.5,30.82,4.9);
   // Raised lap pool with lit tile strips and a row of deck loungers.
   const v=d-7.6;
   solid(0,v,19,8,.32,ivory);B(0,.4,v,18.4,.04,7.4,0x208b98,alloy);
   for(let j=0;j<50;j++)B(-8.5+random()*17,.427,v-3+random()*6,.2+random()*.83,.012,.042,0x76cbca);
   for(const k of [-1,1]){
    for(const i of [-2,0,2])seat(k*12.7,v+i,3.7,ivory);
    plant(k*15.6,v);chandelier(k*7,v,1.14)
   }
   art(0,d-.41,8);label('COVE   /   01',0,3.72,17.75,3.7)
  }else if(id==='customs'){
   // Two lifts use the garage's live vehicle meshes and solid work bays.
   desk(0,10,7.8,'SUJAL CUSTOMS');employee('Kabir','Workshop foreman','customs',0,11.24,3,0x24495a,1.55);
   b.displays=[];
   for(const k of [-1,1]){
    const u=k*12,v=9.5;
    solid(u,v,5.25,8,.24,iron);
    for(const j of [-1,1]){
     B(u+j*1.46,.35,v,.42,.1,7.6,accent,alloy);
     B(u+j*2.4,1.78,v,.38,3.5,.44,blue,alloy);
     B(u+j*2.4,3.55,v,.44,.16,.49,white,glow)
    }
    b.displays.push({car:{model:k<0?13:5,pos:new G.Vector3(x+s*u,.32,edge-s*v),h:s>0?0:pi,park:true,lean:0}});
    label(k<0?'01   /   OFF ROAD':'02   /   PERFORMANCE',u,3.3,v+4.7,5.6);
    solid(u,15,8,1,1.13,iron);B(u,1.2,15,8.1,.12,1.13,metal,alloy);
    for(let i=-3;i<=3;i++)for(let j=0;j<3;j++)B(u+i,.31+j*.3,14.47,.92,.24,.06,0x9b442b,alloy);
    for(let i=0;i<4;i++)D(u+6*k,.26+i*.38,15,1.15,.36,0x242629,satin);
    block(u+6*k,15,1.2,1.2,1.55)
   }
   partition(19,-H+.4,H-.4,[[-11,3.8,'DESIGN'],[0,4,'DISPATCH'],[11,3.8,'LOUNGE']]);
   conference(-11,25.5,7);salon(11,25.5);
   table(0,25.5,5.5,2);screen(-1,25.5,.82);screen(1,25.5,.82);
   bookcase(0,d-1.2,8);art(11,d-.42,6.7);art(-11,d-.42,6.7)
  }else if(XionRetail.store(id)){
   XionRetail.furnish(b,{B,D,item,round,block,label,desk,employee,seat,table,plant,carpet,glow,satin,alloy})
  }else if(id==='hotel'){
   desk(0,10,8,'CHECK IN');employee('Riya','Concierge','hotel',0,11.15,1,0x6a2931,2);
   chandelier(0,6,1.9);medallion(0,18,6);
   for(const k of [-1,1]){
    salon(k*17,9);salon(k*28,9);salon(k*28,28);
    for(const v of [17,34])plant(k*23,v)
   }
   // Brasserie with individual place settings, coffee bar and pantry.
   for(const k of [-1,1])for(const v of [22,30])for(const col of [7,16]){
    const u=k*col;table(u,v,3.1,1.4);
    for(const r of [-1,1])for(const l of [-1,1]){
     seat(u+r*.83,v+l*1.31,.9,0x93473c,l);
     D(u+r*.83,.86,v+l*.36,.38,.035,white,satin);
     D(u+r*.5,.94,v+l*.37,.11,.18,metal)
    }
   }
   desk(0,28,6,'THE BRASSERIE');employee('Neil','Restaurant host','dine',0,29.2,3,walnut);
   partition(38,-H,H,[[-16,4,'DELUXE'],[16,4,'PENTHOUSE']]);panel(0,55.5,.3,35);
   art(0,37.83,7);
   for(const k of [-1,1]){
    const u=k*16,room=k<0?'Deluxe':'Penthouse',bed=k<0?3.4:4.65;
    const door=new G.Mesh(cube,finish(.47,.13,0x271e18));door.material.color.copy(colour(walnut));
    door.scale.set(4,3.3,.18);door.position.set(u,1.7,-38);root.add(door);
    b.suites.push({room,u,door,barrier:block(u,38,4,.19,5)});
    chandelier(u,47,1.36);salon(u,47);salon(k*27,47);
    plant(u-4,42);plant(u+4,42);carpet(u,62,10.2,12.8,color);
    B(u,1.61,68,10,3.16,.38,walnut);block(u,68,10,.38,3.22);
    for(let n=-9;n<=9;n++)B(u+n*.5,1.7,67.78,.045,3,.08,gold,alloy);
    solid(u,65.4,bed,4.2,.52,oak);B(u,.78,65.4,bed+.13,.5,4.18,white);
    B(u,1.05,64.8,bed+.16,.12,2.74,ivory);B(u,1.125,63.84,bed+.18,.07,.89,k<0?color:0x8f3337);
    for(const j of [-1,1]){
     B(u+j*bed*.24,1.16,66.75,bed*.41,.33,.79,white);
     const t=u+j*(bed*.5+1);
     solid(t,66.5,1.21,1.15,.85,walnut);D(t,1.26,66.5,.09,.78,gold);D(t,1.6,66.5,.62,.54,warm,glow)
    }
    art(u,67.7,4.1);table(k*6,57,4.2,1.4);screen(k*6,57,.85);seat(k*6,55.6,1.1,walnut,-1);
    employee(k<0?'Ira':'Arun','Room service','suite',u,60.8,k<0?1:3,0x774047,1.6);
    // Dressing alcove, vanity and bath.
    panel(k*23,64,.25,14,ivory);
    solid(k*28,66,4,2.4,.84,white);B(k*28,.93,66,3.6,.06,1.96,0x64bbc2);
    solid(k*28,71,5.6,1.2,.94,walnut);B(k*28,1.05,71,5.75,.14,1.35,ivory);
    B(k*28,2.45,71.67,5.2,2,.11,0x95b3bf,alloy);D(k*28,1.17,71,.88,.19,white,satin);
    bookcase(k*7,71.8,6)
   }
  }else if(id==='bank'){
   desk(0,10,8,'TELLER   /   01');employee('Sana','Bank teller','bank',0,11.18,1);
   desk(-13,10,6,'ACCOUNTS');employee('Dev','Account manager','bank',-13,11.2,3);
   for(const k of [-1,1]){
    salon(k*14,19);
    for(let j=0;j<3;j++){
     const u=k*3.1,v=4.7+j*1.9;
     D(u,.6,v,.09,1.1,metal);D(u,.14,v,.48,.1,metal);
     if(j)B(u,1.04,v-.95,.06,.12,1.9,color)
    }
   }
   for(let i=0;i<3;i++){
    const u=11+i*3;
    b.atms.push({name:'Xion Bank',job:'ATM '+(i+1),service:'bank',u,v:9.1,offset:0});
    solid(u,10,2,1.38,2.62,color);
    B(u,1.7,9.3,1.47,.95,.14,iron);B(u,1.7,9.21,1.28,.71,.075,blue,glow);
    B(u,.98,9.12,1.51,.18,.48,metal,alloy);
    label('ATM  /  INR',u,2.45,9.25,1.6)
   }
   medallion(0,19,7);partition(26,-H,H,[[-13,4,'LOANS'],[0,5,'SAFE DEPOSIT'],[13,4,'ADVISORY']]);
   for(const k of [-1,1]){
    panel(k*7,36,.25,20);conference(k*13.5,36,6);art(k*13.5,d-.45,6)
   }
   // Open vault, steel door, concentric hubs and individual lockboxes.
   for(const [diameter,tint] of [[4.24,iron],[3.94,0x93a5ae],[3.54,iron],[2.9,0x677c88],[1.42,metal]]){
    item(globe,alloy,4.8,2.25,25.4+diameter*.08,diameter,diameter,.31,tint)
   }
   for(let r=0;r<8;r++)for(let j=0;j<12;j++){
    const u=(j-5.5)*1.03,y=.53+r*.47;
    B(u,y,d-.53,1,.44,.27,r%2?0x718696:0x94a9b2,alloy);
    B(u+.32,y,d-.68,.14,.088,.04,metal)
   }
   desk(0,39,6,'VAULT SERVICES');employee('Mira','Vault officer','bank',0,40.2,1,iron)
  }else if(id==='police'){
   desk(0,10,8,'PUBLIC DESK');employee('Insp. Singh','Duty officer','police',0,11.2,2);
   for(let k of [-1,1]){
    panel(k*21,8,.26,16);
    for(const v of [5,10,15])seat(k*15,v,5,color);
    for(const v of [6,13])for(const i of [27,35,43]){
     table(k*i,v,4,1.4);screen(k*i,v,.84);seat(k*i,v+1.43,1.08,iron)
    }
    art(k*15,18.8,5)
   }
   partition(19,-H,H,[[-36,4,'BRIEFING'],[-12,4,'INTERVIEWS'],[0,5,'DISPATCH'],[12,4,'RECORDS'],[36,4,'CUSTODY']]);
   conference(-35,25,13);conference(-13,25,6);bookcase(13,30.9,10);
   for(const u of [-24,-7,7,24])panel(u,25.5,.2,13);
   desk(0,25,7,'CONTROL');employee('Officer Rao','Dispatch','dispatch',0,26.2,3);
   for(let j=-2;j<=2;j++)for(let i=0;i<2;i++){
    B(j*2.34,1.68+i*1.39,31.42,2.28,1.32,.16,iron);
    B(j*2.34,1.68+i*1.39,31.32,2.1,1.17,.09,(j+i)%2?0x146285:0x207a85,glow);
    for(let k=0;k<6;k++)B(j*2.34-.74+k*.27,1.4+i*1.39,31.26,.078,.25+random()*.38,.05,blue,glow)
   }
   for(const u of [28,36,44]){
    for(let k=-12;k<=12;k++)if(k< -4||k>4)B(u+k*.28,2,25,.07,4,.07,0x718292,alloy);
    for(const k of [-1,1])block(u+k*2.34,25,2.37,.1,4);
    panel(u-3.75,28.5,.2,7,iron);seat(u,30,4.2,0x939b97)
   }
  }else if(id==='house'){
   carpet(0,23,6,33,0x943c37);
   for(const v of [6,20,34])chandelier(0,v,1.8);
   desk(0,10,8,'PROTOCOL');employee('Anika','Chief of staff','protocol',0,11.2,1,0x653344);
   for(const k of [-1,1]){
    salon(17*k,10);salon(27*k,10);conference(k*21,28,12);
    for(const u of [10,19,28])art(k*u,37.82,6);
    for(const u of [5,12,26])plant(u*k,35)
   }
   partition(38,-H,H,[[-23,4,'LIBRARY'],[0,6,'PRESIDENT'],[23,4,'RESIDENCE']]);
   for(const k of [-1,1]){
    panel(13*k,50,.31,24);salon(k*23,46);
    if(k<0)for(let i=0;i<3;i++)bookcase(-29+6*i,60.87,5.94);
    plant(k*7,56);table(-23,55+k*1.8,8,1.3);
    const u=k*5;
    D(u,.19,57,1,.24,gold);D(u,2,57,.1,4,gold);
    for(let j=0;j<3;j++)B(u+k*1.12,3.58-j*.48,57,2.2,.48,.14,[0xea8b32,white,0x20815b][j])
   }
   solid(23,57,4,4.6,.78,walnut);B(23,1,57,4.1,.48,4.5,ivory);
   B(23,1.29,55.55,4.13,.13,1.1,0x983a33);
   for(const k of [-1,1])B(23+k,1.43,58.37,1.65,.4,.87,white);
   art(23,61.57,6);medallion(0,45,7);desk(0,54,8,'OFFICE OF THE PRESIDENT');
   employee('Ayaan Khan','President of Xion City','house',0,55.35,0,0x18302b);
   art(0,61.57,7);chandelier(0,50,2)
  }else{
   const food=id==='food',palette=food?[0xe59024,0xa42c22,0x9cbc40,0xffce4e]:[0x4079bc,white,0xc74945,0x39a898];
   for(const k of [-1,1]){
    desk(k*7,7,5.7,k<0?'CHECKOUT  01':'CHECKOUT  02');
    employee(k<0?(food?'Meera Shah':'Kabir Rao'):(food?'Anil':'Nisha'),k<0?'Store owner':'Cashier',id,k*7,8.19,k<0?(food?1:2):(food?3:1));
    for(const col of [5,12,18]){
     const u=k*col,length=d-22,v=14+length/2;
     solid(u,v,1.47,length,1.97,color);
     for(let i=0;i<4;i++){
      const y=.28+i*.48;
      B(u,y,v,1.98,.07,length,ivory);
      // Stock both faces. Keep the nearest shelf edges and use fewer packs on phones.
      const pitch=.56;
      for(let t=14.3;t<d-8.2;t+=pitch){
       const tint=palette[(Math.floor(t*.41)+i+col)%4],h=.24+random()*.14;
       for(const side of [-1,1]){
        const a=u+side*.83;
        item(food&&i===3?globe:cube,satin,a,y+h/2+.04,t,.27,h,pitch*.86,tint);
        if(i!==3)B(a+side*.136,y+.2,t,.018,.088,pitch*.52,white)
       }
      }
     }
     label((food?['FRUIT','PANTRY','BAKERY']:['FIRST AID','TRAVEL','WELLNESS'])[[5,12,18].indexOf(col)],u,2.35,13.96,2.75);
     B(u,2.35,14.08,2.83,.62,.19,color)
    }
   }
   desk(0,d-5,7,food?'FRESH MEALS':'HEALTH DESK');
   employee(food?'Vikram':'Leena',food?'Chef':'Health adviser',id,0,d-3.8,food?3:1,0x245668,1.8);
   for(const u of [-15,-8,8,15])bookcase(u,d-1.2,6.8)
  }
  for(const {geo,mat,items} of groups.values()){
   const mesh=new G.InstancedMesh(geo,mat,items.length);
   items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)});
   mesh.frustumCulled=false;mesh.receiveShadow=false;mesh.matrixAutoUpdate=false;root.add(mesh)
  }
 }
 // Reuse each uniform across visits. A shift alternates between the register,
 // the end of the desk and greeting a visitor. Walking cycles follow distance.
 function shift(b,p,u,v,t,dt){
  const dx=u-p.u,dz=p.v-v,dist=hypot(dx-p.offset,dz);
  if(dist>33){
   if(p.actor?.g.parent)b.root.remove(p.actor.g);
   return
  }
  if(!p.actor){
   p.actor=XionCrew.resident(p.skin,b.spot.id==='motors'?0:p.name.charCodeAt(0)+p.name.length+b.staff.indexOf(p),[p.coat,gold,0x243043],b.spot.id==='police'?1:0);
   p.actor.g.name=p.name;p.step=0;p.gesture=0;
   const badge=new G.Mesh(cube,glow);
   badge.scale.set(.073,.027,.009);badge.position.set(.086,.109,b.spot.id==='police'?.172:.146);
   p.actor.mounts.chest.add(badge)
  }
  const actor=p.actor,phase=(t+p.phase)%14;
  if(!actor.g.parent)b.root.add(actor.g);
  const serving=dist<4.2,goal=serving?clamp(dx,-p.travel,p.travel):phase<5?-p.travel:phase<10?p.travel:0;
  const du=clamp(goal-p.offset,-1.16*dt,1.16*dt);
  p.offset+=du;p.step+=abs(du)*4.5;
  const yaw=abs(du)>.004?Math.sign(du)*pi/2:serving?Math.atan2(dx-p.offset,dz):0;
  p.heading+=Math.atan2(sin(yaw-p.heading),cos(yaw-p.heading))*(1-Math.exp(-dt*9));
  actor.g.visible=true;actor.g.position.set(p.u+p.offset,.073,-p.v);actor.g.rotation.y=p.heading;
  actor.pose(p.step,abs(du)/max(dt,.001),0,false,false,false,{time:t});
  p.gesture+=((abs(du)<.004?1:0)-p.gesture)*(1-Math.exp(-dt*8));
  if(serving)actor.mood(t,0,0,p.gesture*.48,.82);
  const arm=actor.mounts.sides[1];
  arm.upper.rotation.x-=p.gesture*(serving?.64:.38);
  arm.fore.rotation.x-=p.gesture*(serving?.98+.27*sin(t*5):.51+.14*sin(t*8));
  actor.mounts.head.rotation.x+=p.gesture*(serving?.06:.22+.08*sin(t*3))
 }
 let inside=null,contact=null,hint='';
 function tick(a,dt,frozen,room){
  inside=contact=null;hint='';
  for(const b of buildings){
   const u=(a.pos.x-b.x)*b.s,v=(b.edge-a.pos.z)*b.s,distance=hypot(u,v);
   const inBounds=abs(u)<b.w/2&&v>0&&v<b.d;
   b.portal.visible=inBounds||distance<98;
   const shop=XionRetail.store(b.spot.id);
   const draw=inBounds||v<1&&distance<(shop?58:44);
   if(draw&&!b.root)furnish(b);
   if(b.root){
    if(!draw&&b.root.parent)b.portal.remove(b.root);
    if(draw&&!b.root.parent)b.portal.add(b.root)
   }
   if(!draw)continue;
   const open=abs(u)<4.3&&abs(v)<5.6&&!a.car||b.buyers?.some(p=>abs(p.v)<3.4&&p.state!=='away');
   b.gap=clamp(b.gap+(open?1:-1)*dt*3.4,0,1);
   if(open&&abs(v)<1.8)b.gap=1;
   for(let i=0;i<2;i++)b.doors[i].position.x=(i?1:-1)*(1.25+2.54*b.gap);
   if(inBounds&&!a.car)inside=b;
   if(distance<9&&!inBounds)hint=a.car?'Park and enter on foot':'Walk through the glass doors';
   for(const suite of b.suites){
    // Keep an exit available even after switching characters in the room.
    if(!inBounds||v<37.4||Math.sign(u)!==Math.sign(suite.u))suite.leaving=false;
    else if(v>38.46)suite.leaving=true;
    const allowed=room===suite.room||suite.leaving;
    suite.barrier.h=allowed?-1:5;suite.door.visible=!allowed;
    if(!allowed&&abs(u-suite.u)<4&&abs(v-38)<4)hint='Check in for the '+suite.room+' at reception'
   }
   const available=inBounds&&!a.car&&!a.board&&!a.law?.detained;
   if(shop){
    const offer=XionRetail.update(b,u,v,a.worldT,frozen?0:dt,available);
    if(offer)contact=offer
   }
   if(available)for(const p of b.atms)if(hypot(u-p.u,v-p.v)<2.25&&v<p.v)contact=p;
   for(const p of b.staff){
    if(a.car&&distance>10||!inBounds&&distance>16){
     if(p.actor?.g.parent)b.root.remove(p.actor.g);
     continue
    }
    shift(b,p,u,v,a.worldT,frozen?0:dt);
    if(!available||hypot(u-p.u-p.offset,v-p.v)>3.75)continue;
    if(p.service==='suite'&&room!==(p.u<0?'Deluxe':'Penthouse'))continue;
    contact=p
   }
  }
  if(inside&&!contact&&!hint){
   const id=inside.spot.id;
   hint=({cove:'P · Rest or invite a friend · Study and suite beyond the hall',customs:'P · Workshop services and joint deliveries',motors:'Cars left · Bikes right · P to browse',threads:'Approach a rail or press P to try outfits',hotel:room?room+' · Back '+(room==='Deluxe'?'left':'right'):'Check in at reception · Restaurant straight ahead',
    bank:'Tellers ahead · ATMs on the right',police:'Public desk ahead · Dispatch in the back',
    house:'Protocol ahead · President through the central doors'})[id]||'Cashiers on either side · More supplies in the back'
  }
 }
 // Keep north up like the street map. Draw from the actual wall grid,
 // so furniture, closed doors and staff positions match the 3D scene.
 function minimap(a,ctx,w,h){
  const b=inside,scale=w/(max(b.w,b.d)*1.18),cx=w/2,cy=h/2;
  const X=u=>cx+scale*b.s*u,Z=v=>cy+scale*b.s*(b.d/2-v);
  ctx.save();ctx.fillStyle='#0a1926';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#244256';ctx.strokeStyle='#9cb5c4';ctx.lineWidth=3;
  const x=cx-b.w/2*scale,y=cy-b.d/2*scale;
  ctx.fillRect(x,y,b.w*scale,b.d*scale);ctx.strokeRect(x,y,b.w*scale,b.d*scale);
  for(const r of b.plan){
   if(r.h<0)continue;
   ctx.fillStyle=r.h>4.8?'#ff9271':r.h>3?'#bbd2df':'#48677a';
   const width=max(2,r.w*2*scale),depth=max(2,r.d*2*scale);
   ctx.fillRect(cx+(r.x-b.x)*scale-width/2,cy+(r.z-b.edge+b.s*b.d/2)*scale-depth/2,width,depth)
  }
  ctx.fillStyle='#74f3c4';ctx.fillRect(cx-12,Z(0)-4,24,8);
  ctx.textAlign='center';ctx.font='bold 17px sans-serif';ctx.fillText('EXIT',cx,Z(0)+b.s*16+6);
  for(const p of b.staff){
   if(p.service==='suite'&&b.suites.find(r=>r.u===p.u)?.door.visible)continue;
   ctx.beginPath();ctx.arc(X(p.u+p.offset),Z(p.v),7,0,2*pi);
   ctx.fillStyle=p===contact?'#ffffff':'#ffcb60';ctx.fill();ctx.strokeStyle='#132539';ctx.lineWidth=2;ctx.stroke()
  }
  for(const p of b.buyers||[])if(p.state!=='away'){
   ctx.fillStyle='#93dcff';ctx.beginPath();ctx.arc(X(p.u),Z(p.v),3,0,2*pi);ctx.fill()
  }
  ctx.translate(cx+(a.pos.x-b.x)*scale,cy+(a.pos.z-b.edge+b.s*b.d/2)*scale);
  ctx.rotate(pi-a.heading);ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,12);ctx.lineTo(0,8);ctx.lineTo(-10,12);ctx.closePath();
  ctx.lineWidth=4;ctx.strokeStyle='#082136';ctx.stroke();ctx.fillStyle='#66f3fe';ctx.fill();ctx.restore()
 }
 return {register,tick,minimap,buildings,get inside(){return inside},get contact(){return contact},get hint(){return hint}}
}

// The east road and Old village share Xion City's world coordinates. The
// centreline drives the road mesh, shoulders, GPS, roadside signs and map.
function createOldVillage({scene,wall,night,colour,lettering,fixture,occl,lightPool,canopy,leaf,metal,tiled}){
 const G=THREE,V=G.Vector3,{max,min,sin,cos,abs,hypot,atan2,floor}=Math,pi=Math.PI;
 const origin=590,gate=604,Z=154,X=4820,end=X+174,entrance={x:origin,z:Z};
 const spot={id:'village',title:'Old village',x:X,z:Z};
 const knots=[0,0,94,56,-73,-104,35,108,-6,-84,-12,67,35,-105,-144,-32,88,17,0,0,0,0,0];
 function line(x){
  const t=clamp((x-origin)/210,0,knots.length-1),i=floor(t),f=t-i;
  const a=knots[max(0,i-1)],b=knots[i],c=knots[min(i+1,knots.length-1)],d=knots[min(i+2,knots.length-1)];
  return Z+b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
 }
 const slope=x=>(line(x+1)-line(x-1))*.5;
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 const desert=x=>smooth(1840,2200,x)*(1-smooth(2750,3050,x));
 const forest=x=>smooth(2760,3080,x)*(1-smooth(4340,4570,x));
 const width=x=>11+5*smooth(604,690,x)+7*desert(x)+126*smooth(4330,4515,x);
 const zone=x=>lookout(x)>.5?'Kesar Lookout':x<1930?'Kesar Pass':x<2930?'Amber Dunes':x<4430?'Cedar Forest':x<4660?'Valley Farms':'Old village';
 const points=[];
 for(let x=origin;x<end;x+=14)points.push({x,z:line(x)});
 points.push({x:end,z:Z});
 const edges=points.slice(1).map((b,i)=>{
  const a=points[i],len=hypot(b.x-a.x,b.z-a.z);
  return {a,b,len,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len,country:true}
 });
 function project(p){
  let best=Infinity,out;
  for(const r of edges){
   if(p.x<r.a.x-best||p.x>r.b.x+best)continue;
   const t=clamp((p.x-r.a.x)*r.dx+(p.z-r.a.z)*r.dz,0,r.len);
   const x=r.a.x+r.dx*t,z=r.a.z+r.dz*t,d=hypot(p.x-x,p.z-z);
   if(d<best){best=d;out={x,z,t,r,d}}
  }
  return out
 }
 function path(from,to){
  const a=project(from),b=project(to),reverse=a.x>b.x;
  const line=points.filter(p=>p.x>min(a.x,b.x)&&p.x<max(a.x,b.x));
  return [a,...(reverse?line.reverse():line),b]
 }
 function limit(p,r){
  // The pass connects to the city at the east junction.
  if(p.x<=gate+r&&abs(p.z-line(gate))>11-r)return false;
  p.x=min(p.x,end-r);
  const guard=p.x>670&&p.x<4490&&desert(p.x)<.6;
  const half=guard?(8.45-r)*hypot(1,slope(p.x)):width(p.x)-r,mid=line(p.x);
  const apron=abs(p.x-X)<47-r?316-r:mid+half;
  p.z=clamp(p.z,mid-half-lookout(p.x)*17,apron);return true
 }
 const root=new G.Group();root.name='Kesar Pass to Old village';scene.add(root);
 const cube=new G.BoxGeometry(),cylinder=new G.CylinderGeometry(.5,.5,1,10);
 const rock=new G.DodecahedronGeometry(.5,0),crown=new G.IcosahedronGeometry(.5,1);
 const cone=new G.ConeGeometry(.5,1,9),flat=new G.PlaneGeometry().rotateX(-pi/2),board=new G.PlaneGeometry();
 const plaster=metal(0xffffff,.93,0),iron=metal(0xffffff,.43,.5),bright=new G.MeshBasicMaterial({color:new G.Color().setScalar(night?2.4:1.15)});
 const brown=0x613c2b,clay=0xa54a30,cream=0xffebbf,slate=0x354043,green=0x145b4d,brass=0xf6b13d;
 const sections=[],people=[],horses=[],moving=[],labels=new Map(),buildings=[];
 let built=false,roofMat,brickMat,turfMat,plankMat,roadSurface;
 const stamp=new G.Object3D(),up=new V(0,1,0),axis=new V();
 function texture(name){
  const map=photoLoader.load('./scenery/'+name+'.webp');
  map.wrapS=map.wrapT=G.RepeatWrapping;map.encoding=G.sRGBEncoding;
  map.anisotropy=R.capabilities.getMaxAnisotropy();return map
 }
 // Shared photographs are projected in metres. On cliff faces the stone
 // coordinates switch to the two vertical planes to avoid texture streaks.
 let granite,gravel,grass,wear,rockMat,soilMat,grassMat,glassMat,canvasMat,stoneMat,roadPaint,laneMat;
 function surface(mat,key,body,uniforms={},bump=''){
  const compile=mat.onBeforeCompile,base=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>base+'-village-'+key;
  mat.onBeforeCompile=s=>{
   compile.call(mat,s);
   for(const [name,value] of Object.entries(uniforms))s.uniforms[name]={value};
   const declarations=Object.keys(uniforms).map(k=>'uniform sampler2D '+k+';').join('\n');
   s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     site=(instanceMatrix*vec4(position,1.)).xyz;
    #else
     site=position;
    #endif`);
   s.fragmentShader='varying vec3 site;\n'+declarations+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    ${body}
   `);
   if(key==='mountain'||key==='outcrop')s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`
     #include <fog_fragment>
     #ifdef USE_FOG
      float mist=(.26*smoothstep(28.,290.,fogDepth)+.29*(1.-smoothstep(-139.,-18.,site.y)))*(1.-fogFactor);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist);
     #endif`);
   if(bump)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bump)
  };
  return mat
 }
 const outcrops=[],tuft=new G.PlaneGeometry(1.72,1).translate(0,.47,0);
 function botany(){
  const r=mulb(4571);
  for(let k=0;k<3;k++){
   const geo=new G.IcosahedronGeometry(.5,k?1:0),p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const t=1+.21*noise(x*4+17*k,z*3+y*2);
    p.setXYZ(i,x*t+y*.19,Math.max(-.41,min(.37,y*t))+.085*x+.026*sin(22*z),z*t+.16*x)
   }
   geo.computeVertexNormals();outcrops.push(geo)
  }
  // Backlit seed heads and folded blades, with the darkest colour at the
  // roots. Each pair of cards shares a single mipmapped alpha cutout.
  const map=cv(256,160,(c,w,h)=>{
   for(let i=0;i<124;i++){
    const x=128+(r()-.5)*69,lean=(r()-.5)*172,head=i%12===0;
    const y=h-(head?151:62+r()*78)*(1-abs(lean)*.004),b=x+lean,mid=x+lean*.31;
    const grd=c.createLinearGradient(0,h,0,y),v=.5+.5*r();
    const shade=(x,y,z)=>'rgb('+floor(v*x)+','+floor(v*y)+','+floor(v*z)+')';
    grd.addColorStop(0,shade(51,46,29));grd.addColorStop(.5,shade(157,158,98));grd.addColorStop(1,shade(244,228,158));
    c.fillStyle=grd;c.beginPath();c.moveTo(x-2,h);c.quadraticCurveTo(mid-3,y-17,b,y);
    c.quadraticCurveTo(mid+3,y-16,x+2,h);c.fill();
    if(head){c.fillStyle=shade(255,233,174);c.beginPath();c.ellipse(b,y,2.5,10,lean*.009,0,pi*2);c.fill()}
   }
  });
  grassMat=new G.MeshLambertMaterial({side:G.DoubleSide,map,alphaTest:.31});
  for(let i=0;i<4;i++)tuft.attributes.normal.setXYZ(i,0,1,0)
 }
 function countryMaterials(){
  granite=texture('stone');gravel=texture('grit');grass=texture('meadow');
  wear=texture('patina');wear.encoding=G.LinearEncoding;
  // Light and dark veins break up rock faces. Larger samples vary the
  // mineral colour at a different scale from the fine fractured surface.
  const rockShader=`
    vec3 slopeN=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
    vec3 wt=pow(slopeN,vec3(4.));wt/=dot(wt,vec3(1.));
    float farRock=smoothstep(28.,182.,length(vViewPosition));
    vec3 coords=site*.147+sin(site.zxy*.048)*.31;
    float stone=dot(wt,vec3(texture2D(crag,coords.zy).r,texture2D(crag,coords.xz).r,texture2D(crag,coords.xy).r));
    float fissure=texture2D(crag,site.xz*.023+site.y*.019).r;
    float formation=texture2D(crag,(site.xz*.0084+site.y*.0081)).r;
    stone=mix(stone,formation*.57+fissure*.43,farRock);
    float strata=smoothstep(.22,.92,stone*.69+fissure*.31);
    vec3 mineral=vec3(.78,.745,.68)*pow(max(.06,stone),3.7)*(.56+.51*strata)*(.4+.71*fissure);
  `;
  const detail=`
    vec3 dpX=dFdx(-vViewPosition),dpY=dFdy(-vViewPosition);
    vec3 vx=cross(dpY,normal),vy=cross(normal,dpX);
    float det=dot(dpX,vx);
    vec3 grad=dFdx(roughHeight)*vx+dFdy(roughHeight)*vy;
    normal=normalize(normal-sign(det)*grad/max(.00001,abs(det)));
  `;
  terrainMat=surface(metal(0xffffff,.97,0),'mountain',rockShader+`
    vec2 p=site.xz;
    float sand=smoothstep(1840.,2200.,site.x)*(1.-smoothstep(2750.,3050.,site.x));
    float nearTrail=smoothstep(1470.,1520.,site.x)*(1.-smoothstep(1600.,1650.,site.x));
    float path=nearTrail*(1.-smoothstep(6.,9.,abs(site.z-22.-.00175*(site.x-1586.)*(site.x-1586.))));
    float patchy=texture2D(erosion,p*.029).b;
    float grain=texture2D(erosion,p*.16).g;
    float varis=texture2D(erosion,p*.0052).r;
    vec3 soil=texture2D(earth,p*.282+patchy*.011).rgb;
    vec3 chips=texture2D(earth,p*.76).rgb;
    float rifts=texture2D(crag,p*.69).r;
    vec3 field=texture2D(sod,p*.143).rgb;
    float dirt=smoothstep(.46,.82,.48*patchy+.24*varis+.28*grain+path);
    float rockiness=smoothstep(.12,.56,1.-slopeN.y+.37*(patchy-.48)+.17*(grain-.5)+smoothstep(40.,200.,site.y)*.44);
    vec3 ground=mix(pow(field,vec3(2.2))*vec3(1.18,1.49,1.04),pow(soil,vec3(2.2))*vec3(1.32,1.38,1.37),dirt);
    vec3 dunes=pow(soil,vec3(1.56))*vec3(1.31,1.24,1.06);
    mineral*=mix(vec3(1.),vec3(1.42,.77,.52),sand);
    vec3 landscape=mix(mix(ground,dunes,sand),mineral,rockiness);
    vec3 dust=pow(soil,vec3(2.04))*vec3(1.09,1.25,1.41);
    vec3 trail=mix(dust,vec3(.5,.444,.389)*pow(rifts,3.4),smoothstep(.37,.68,grain*.57+patchy*.43));
    landscape=mix(landscape,trail*(.58+chips.r),path);
    landscape*=mix(1.,.59+fissure*.45,farRock);
    // Broken, shaded woodland below the tree line, with exposed rock on steeper faces.
    float highland=smoothstep(47.,164.,length(vViewPosition));
    highland*=max(smoothstep(-8.,44.,site.y),smoothstep(165.,251.,length(vViewPosition)));
    float timberline=1.-smoothstep(98.,192.,site.y+67.*(varis-.5));
    float stands=smoothstep(.21,.56,.47*varis+.39*patchy+.28*grain-.33*rockiness);
    vec3 alpine=mix(vec3(.108,.105,.102),vec3(.031,.046,.036),timberline*stands);
    alpine*=(.55+grain*.69)*(.44+formation*.62+varis*.33);
    landscape=mix(landscape,alpine,highland*(1.-sand*.75)*.97);
    float snow=smoothstep(277.,381.,site.y+52.*(grain-.5))*smoothstep(.41,.81,slopeN.y);
    diffuseColor.rgb=mix(landscape,vec3(.69,.73,.76),snow)*(.52+.46*patchy+.54*varis);
    float roughHeight=mix(mix(grain*.038,stone*.17,rockiness),.051*rifts+.034*chips.r,path)*(1.-farRock);
  `,{crag:granite,erosion:wear,earth:gravel,sod:grass},detail);
  rockMat=surface(metal(0xffffff,.94,0),'outcrop',rockShader+`
    float abrasion=texture2D(crag,site.xz*.79+site.y*.39).r;
    diffuseColor.rgb*=mineral*(.52+abrasion*.86);
    float roughHeight=stone*.092+abrasion*.032;
  `,{crag:granite},detail);
  soilMat=surface(metal(0xffeed2,.98,0,{map:gravel}),'verge',`
    float grain=texture2D(erosion,site.xz*.071).g;
    diffuseColor.rgb*=vec3(1.21,1.38,1.56)*(.52+grain);
    float roughHeight=texelColor.r*.025;
  `,{erosion:wear},detail);
  roadSurface=surface(metal(0xffffff,.89,0,{map:roadMat.map||texture('track'),normalMap:roadMat.normalMap,roughnessMap:roadMat.roughnessMap}),'asphalt',`
    float lane=abs(vUv.y*6.-6.9);
    float tread=abs(abs(lane-3.35)-.95);
    vec3 marks=texture2D(erosion,site.xz*.071).rgb;
    float grit=texture2D(erosion,site.xz*.8).r;
    float rubber=1.-smoothstep(.09,.71,tread+marks.r*.09);
    float dust=smoothstep(5.46,7.05,lane+.42*(marks.g-.45));
    diffuseColor.rgb*=1.32+marks.r*.94+grit*.76-rubber*.43;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.177,.126),dust*marks.g);
  `,{erosion:wear});
  roadSurface.normalScale.setScalar(.73);
  roadPaint=color=>surface(metal(color,.85,0),'worn-paint',`
    float hit=texture2D(erosion,site.xz*.56).b;
    diffuseColor.rgb*=.17+.65*smoothstep(.21,.89,hit);
  `,{erosion:wear});
 }
 function materials(){
  countryMaterials();botany();
  const detail=mulb(8903);
  const tile=cv(256,256,(c,w,h)=>{
   c.fillStyle='#662d1d';c.fillRect(0,0,w,h);
   for(let j=0;j<8;j++)for(let i=-1;i<9;i++){
    const x=i*32,y=j*32;
    const row=c.createLinearGradient(x,y,x+32,y);
    for(const [step,col] of [[0,'#6d4834'],[.13,'#b0775b'],[.32,'#e1a47b'],[.65,'#b37253'],[1,'#6e3926']])row.addColorStop(step,col);
    c.fillStyle=row;c.fillRect(x,y,32,30);
    c.fillStyle='rgba(62,37,20,'+detail()*.26+')';c.fillRect(x,y,32,30);
    c.fillStyle='#39190966';c.fillRect(x,y,32,3)
   }
  });
  const brick=cv(512,512,(c,w,h)=>{
   c.fillStyle='#7a6650';c.fillRect(0,0,w,h);
   for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
    const x=i*64+(j%2)*32,y=j*32;
    const value=149+floor(detail()*53);
    c.fillStyle='rgb('+value+','+(value-9)+','+(value-19)+')';c.fillRect(x+1,y+1,62,30);
    c.fillStyle='#ffedcf77';c.fillRect(x+2,y+1,60,2)
   }
   for(let i=0;i<18000;i++){c.fillStyle=i%2?'#1e1a1730':'#fffde638';c.fillRect(detail()*w,detail()*h,2,2)}
  });
  const timber=cv(256,256,(c,w,h)=>{
   c.fillStyle='#c99c70';c.fillRect(0,0,w,h);
   for(let i=0;i<240;i++){
    c.strokeStyle=i%3?'#3d201239':'#ffdaad51';c.beginPath();
    const y=detail()*h;
    for(let x=0;x<=w;x+=8)c.lineTo(x,y+2*sin(x*.04+y)+detail());c.stroke()
   }
   for(let y=0;y<h;y+=32){c.fillStyle='#351b13a1';c.fillRect(0,y,w,2)}
  });
  const repeat=(map,u,v,rough=.87,bump=.021)=>tiled(metal(0xffffff,rough,0,{map,bumpMap:map,bumpScale:bump}),u,v);
  function weather(base,key,amount){
   return surface(base,key,`
     vec3 n=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
     vec2 slab=vec2(site.x+site.z,site.y);
     if(n.y>.65)slab=site.xz;
     float veins=texture2D(crag,slab*.247).r;
     vec3 grime=texture2D(erosion,slab*.072).rgb;
     float weather=(.38+veins*.55+grime.g*.39+grime.r*.28);
     float dust=1.-smoothstep(.01,1.68,site.y);
     diffuseColor.rgb*=mix(vec3(1.),vec3(weather),${amount.toFixed(2)});
     diffuseColor.rgb*=1.-dust*(.24+.18*grime.b)*(1.-n.y);
   `,{crag:granite,erosion:wear})
  }
  // Warm lime render, handmade tile, green shutters and weathered masonry.
  // Material colour varies per cottage. The dark footings and grime run
  // in world coordinates, independent of wall segment and roof dimensions.
  stoneMat=weather(repeat(granite,4.1,4.1,.98,.065),'lime',.83);
  roofMat=weather(repeat(tile,2.6,2.89,.81,.055),'pantile',.74);
  brickMat=weather(repeat(brick,4.22,4.6,.96,.048),'stonework',1.);
  plankMat=weather(repeat(timber,1.94,2,.83,.019),'wood',.55);
  turfMat=surface(repeat(grass,6.4,6.4,.95,.026),'meadow',`
    float bare=texture2D(erosion,site.xz*.037).g;
    vec3 gravel=texture2D(earth,site.xz*.27).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,pow(gravel,vec3(2.2)),smoothstep(.53,.79,bare)*.75)*(.58+bare);
  `,{erosion:wear,earth:gravel});
  glassMat=metal(0xffffff,.22,.48,{envMapIntensity:.85,emissive:night?0xf99a50:0x000000,emissiveIntensity:night?.94:0});
  canvasMat=weather(repeat(granite,.73,.65,1,.008),'cloth',.53);
  laneMat=surface(repeat(brick,5.13,5.74,.92,.05),'lane',`
    vec2 p=site.xz;
    vec3 r=texture2D(erosion,p*.071).rgb;
    float fleck=texture2D(crag,p*.47).r;
    vec3 dirt=pow(texture2D(earth,p*.38).rgb,vec3(2.2));
    float run=abs(p.y-154.);
    float track=1.-smoothstep(.1,.59,abs(abs(run-3.)-.89)+.17*(r.g-.5));
    float shoulder=smoothstep(6.,9.8,run+.72*r.g)*(1.-smoothstep(10.,14.,run));
    float dust=smoothstep(.37,.78,r.r*.41+r.b*.46+.39*shoulder);
    vec3 paving=diffuseColor.rgb*(.29+fleck*.82+r.g*.44);
    diffuseColor.rgb=mix(paving,dirt*vec3(1.28,1.49,1.68),dust)*(.9+.31*r.b-.21*track);
  `,{crag:granite,erosion:wear,earth:gravel})
 }
 // Indexed ribbons give continuous bends with no triangular gaps between
 // straight segments. Each two-metre shoulder slopes into the terrain.
 function ribbon(l,r,y,material,period,start=gate,finish=end){
  const vertices=[],uv=[],faces=[];
  let prev,length=0;
  for(let x=start;;x=min(finish,x+5)){
   const z=line(x),factor=hypot(1,slope(x)),i=vertices.length/3;
   if(prev)length+=hypot(x-prev.x,z-prev.z);
   for(const u of [l,r]){vertices.push(x,y,z+u*factor);uv.push(length/period,(u-l)/period)}
   if(i)faces.push(i-2,i-1,i,i,i-1,i+1);
   if(x===finish)break;
   prev={x,z}
  }
  const geo=new G.BufferGeometry();geo.setAttribute('position',new G.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new G.Float32BufferAttribute(uv,2));geo.setIndex(faces);geo.computeVertexNormals();
  const mesh=new G.Mesh(geo,material);mesh.receiveShadow=true;root.add(mesh)
 }
 // Cut a shelf into the south side of the valley. The pull-off and footpath
 // share the highway's level collision surface. Beyond the rail the ground
 // falls away into a second, densely wooded ridge.
 const lookout=x=>smooth(1440,1524,x)*(1-smooth(1604,1690,x));
 const shelf=x=>8.48*hypot(1,slope(x))+lookout(x)*17;
 const step=6;
 const bands=[0,6,9,11,13,15,18,21,24,26,28,30,33,37,42,48,56,65,76,89,106,127,154,188,229,278,337,412,510,631,774,955,1182,1450];
 const cols=[...bands.slice(1).reverse().map(x=>-x),...bands],N=cols.length;
 const random=mulb(51827),noiseTable=Float32Array.from({length:65536},()=>random()*2-1);
 function noise(u,v){
  const i=floor(u),j=floor(v),x=smooth(0,1,u-i),y=smooth(0,1,v-j);
  const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
  return (noiseTable[c+a]*(1-x)+noiseTable[c+b]*x)*(1-y)+(noiseTable[d+a]*(1-x)+noiseTable[d+b]*x)*y
 }
 function relief(x,v){
  const d=abs(v),side=Math.sign(v),sand=desert(x);
  const foot=max(width(x)+1,side<0?shelf(x)+1:0);
  if(d<=foot)return -.048;
  // Grade the southern strip and keep its approaches clear of the ridge.
  const clear=smooth(3460,3740,x)*smooth(83,119,v)*(1-smooth(601,760,line(x)+v));
  if(clear===1)return -.048;
  const t=d-foot,z=line(x)+v;
  const open=side<0?smooth(810,1135,x)*(1-smooth(2110,2650,x)):0;
  const f=forest(x),w=smooth(4300,4620,x);
  const n=noise(x*.003,z*.003),detail=noise(x*.016,z*.016);
  const back=1-abs(noise(x*.0024+detail*.097,z*.0028+17));
  const ridge=78+119*back+73*n+36*detail+12*noise(x*.041,z*.041);
  const climb=smooth(0,336+f*102+w*256,t)*(1-open)+smooth(390,1150,t)*open;
  const cut=smooth(0,58,t)*(12+9*detail+4*noise(x*.074,z*.074))*(1-w);
  const drop=open*(1-smooth(265,800,t))*(smooth(0,112,t)*121+smooth(0,29,t)*31);
  const ledge=smooth(107,315,t)*(19+56*noise(x*.004+17,z*.006)+16*detail);
  const stone=climb*(ridge*(1-f*.28)+65*smooth(224,647,t))+cut-drop+ledge;
  const horizon=1.-smooth(205,645,t)*(.56+.31*open);
  const dune=smooth(0,118,t)*(15+11*noise(x*.008,z*.012)+4*sin(.023*x+.084*z))+smooth(100,500,t)*ridge*.42;
  // Open the coastal end of the ridge under the westbound final approach.
  const coast=(1-smooth(630,1280,x))*smooth(490,800,-z);
  // Preserve the pass beside the highway and lower its outer coastal
  // shoulder where it meets the buildings and quays of the east bank.
  const shoulder=smooth(53,115,d)*(1-smooth(820,1210,x));
  return -.048+(1-coast)*(1-clear)*smooth(gate+163*shoulder,822+253*shoulder,x)*(1-.68*shoulder)*(stone*horizon*(1-sand)+sand*dune*.71+
   smooth(0,10,t)*(1.2+noise(x*.11,z*.11)*1.31)+smooth(0,100,t)*(noise(x*.077,z*.071)*4.6))
 }
 // Sample the actual triangle at each root, including between rows on a
 // sharp turn. Evaluating the noise again here can leave trees in midair.
 const rows=new Map();
 function row(x){
  if(!rows.has(x))rows.set(x,Float32Array.from(cols,v=>relief(x,v)));
  return rows.get(x)
 }
 function ground(x,z){
  const a=gate+floor((x-gate)/step)*step,b=a+step,t=(x-a)/step;
  const v=z-line(a)*(1-t)-line(b)*t;
  let j=1;while(j<N-1&&cols[j]<v)j++;
  const i=j-1,w=clamp((v-cols[i])/(cols[j]-cols[i]),0,1),l=row(a),r=row(b);
  return t+w<=1?l[i]*(1-t-w)+l[j]*w+r[i]*t:r[j]*(t+w-1)+r[i]*(1-w)+l[j]*(1-t)
 }
 function terrainStrip(start,finish,group){
  const vertices=[],uv=[],faces=[],normals=[];
  for(let x=start;;x=min(finish,x+step)){
   const z=line(x),heights=row(x),l=row(x-step),r=row(x+step),gradient=(line(x+step)-line(x-step))/(2*step);
   for(let j=0;j<N;j++){
    const v=cols[j],y=heights[j],i=vertices.length/3;
    const dz=(heights[min(j+1,N-1)]-heights[max(0,j-1)])/(cols[min(j+1,N-1)]-cols[max(0,j-1)]);
    const dx=(r[j]-l[j])/(2*step)-dz*gradient;
    axis.set(-dx,1,-dz).normalize();normals.push(axis.x,axis.y,axis.z);
    vertices.push(x,y,z+v);uv.push(x/7,(z+v)/7);
    if(i>=N&&j)faces.push(i-N-1,i-N,i-1,i-1,i-N,i)
   }
   if(x===finish)break
  }
  const g=new G.BufferGeometry();
  for(const [key,data,n] of [['position',vertices,3],['uv',uv,2],['normal',normals,3]])g.setAttribute(key,new G.Float32BufferAttribute(data,n));
  g.setIndex(faces);
  const terrain=new G.Mesh(g,terrainMat);terrain.receiveShadow=true;group.add(terrain);
  // Very distant stands follow the terrain strips, so the valley stays
  // wooded beyond the range used for detailed roadside models.
  const overlook=start>1200&&start<2250;
  const random=mulb(4408+start),count=overlook?685:295;
  const far=new G.InstancedMesh(canopy[4].g,leaf,count*2),evergreen=colour(0x777e7e);
  let total=0;
  for(let j=0;j<count;j++){
   const x=start+random()*(finish-start),downhill=overlook&&j%3!==0;
   const v=downhill?-(65+random()*449):(j%2?1:-1)*(width(x)+38+random()**1.47*341),z=line(x)+v;
   if(x<790&&abs(v)>85||x>3730&&z>267&&z<625||desert(x)>.52||noise(x*.017,z*.027)<-.48)continue;
   const y=ground(x,z);
   if(y>168||abs(y-ground(x,z+2))>3.6)continue;
   const h=(downhill?11:8)+14*random(),angle=random()*pi;
   stamp.position.set(x,y-h*.09,z);stamp.scale.set(h*1.43,h,h);
   for(const a of [angle,angle+pi/2]){
    stamp.rotation.set(0,a,0);stamp.updateMatrix();far.setColorAt(total,evergreen);far.setMatrixAt(total++,stamp.matrix)
   }
  }
  if(!total)return;
  far.count=total;far.frustumCulled=false;far.matrixAutoUpdate=false;group.add(far)
 }
 let terrainMat;
 function valley(){
  // Each strip includes its end row so adjoining meshes share the same edge.
  for(let q=gate;q<end+750;q+=192)section(q,min(q+192,end+750),'terrain');
  ribbon(-8.6,8.6,.002,soilMat,3.5);
  ribbon(-6.9,6.9,.015,roadSurface,6,gate,X-137);
  for(const side of [-1,1]){
   ribbon(side*6.48-.075,side*6.48+.075,.027,roadPaint(0xe8e3d4),1,gate,X-150);
   ribbon(side*.16-.057,side*.16+.057,.026,roadPaint(0xffc575),1,gate,X-154)
  }
 }
 // Static scenery is grouped once per district and material. Only nearby
 // sections participate in rendering, with separate close-up detail.
 function build(section){
  const {lo,hi,group}=section,rng=mulb(lo*17+903),groups=new Map();
  const pick=list=>list[floor(rng()*list.length)];
  let fine=false;
  function emit(geo,mat,tint){
   const key=geo.id+'/'+mat.id+'/'+Number(fine);
   let batch=groups.get(key);
   if(!batch){batch={geo,mat,fine,items:[]};groups.set(key,batch)}
   stamp.updateMatrix();batch.items.push([stamp.matrix.clone(),colour(tint)])
  }
  function put(geo,mat,x,y,z,w,h,d,tint,yaw=0,pitch=0,roll=0){
   stamp.position.set(x,y,z);stamp.scale.set(w,h,d);stamp.rotation.set(pitch,yaw,roll,'YXZ');
   emit(geo,mat,tint)
  }
  const B=(x,y,z,w,h,d,tint,mat=plaster,yaw=0,pitch=0,roll=0)=>put(cube,mat,x,y,z,w,h,d,tint,yaw,pitch,roll);
  const post=(x,z,h,r,tint,y=0)=>{
   put(cylinder,plaster,x,y+h*.5,z,r,h,r,tint);
   if(y<=.25&&y>=-.2&&h>.5)wall(x,z,r,r,h+y).round=true
  };
  const shade=(x,z,w,d)=>put(flat,occl,x,.041,z,w,1,d,0xffffff);
  const beam=(x,y,z,u,v,w,r,tint,mat=plaster)=>{
   axis.set(u-x,v-y,w-z);stamp.scale.set(r,axis.length(),r);stamp.position.set((x+u)/2,(y+v)/2,(z+w)/2);
   stamp.quaternion.setFromUnitVectors(up,axis.normalize());emit(cylinder,mat,tint)
  };
  function label(text,x,y,z,w,yaw=0,bg='#18443d'){
   if(!labels.has(text))labels.set(text,lettering(text,bg,'#fff1ca'));
   put(board,labels.get(text),x,y,z,w,w*.19,1,0xffffff,yaw)
  }
  function tree(x,z,height,type=0,y=0,solid=false){
   const b=canopy[type];
   const tint=pick([0xacb590,0xb6bea5,0xd5c899,0xabb19c]),ang=rng()*pi;
   if(solid||abs(z-line(x))<=width(x)+10||type===6){
    b.rural.push({x,y:y-.05,z,h:height,angle:ang,tint:colour(0xa5ac96),nearTint:colour(type>=4?0xc6bfaa:0xc2bba9)})
   }else{
    for(let i=0;i<2;i++)put(b.g,leaf,x,y,z,height,height,height,tint,ang+pi*i/2)
   }
   if(abs(y)<.14){shade(x,z,height*.77,height*.66);if(solid)wall(x,z,.45,.45,height)}
  }
  function lamp(x,z){
   post(x,z,4.8,.14,slate);post(x,z,.52,.4,slate);post(x,z,.76,.48,brass,4.15);
   B(x,4.54,z,.45,.61,.45,0xffcb7d,bright);put(cone,iron,x,5.05,z,.93,.43,.93,slate);
   {put(flat,lightPool,x,.062,z,11,1,11,0xffbc71);fixture(x,4.5,z,0xffc27c,28,14)}
  }
  function boulder(x,y,z,size,sand=0){
   const shade=sand>.55?pick([0xd48a5d,0xe7ad82,0xb97951]):pick([0xbdb4a3,0xd8d4c6,0xb9b1a0,0xb0aea1,0xaaa493]);
   put(outcrops[size<.63?0:rng()<.5?1:2],rockMat,x,y-size*.072,z,size*(1+rng()*.85),size*(.55+rng()*.55),size*.91,shade,rng()*pi,rng()*.59,rng()*.34)
  }
  function bunch(x,y,z,h,dry=0){
   const angle=rng()*pi;
   const tint=dry>.58?pick([0xffddaa,0xf7e0a5,0xd6ab72]):pick([0x9ead98,0xaba794,0xd5c8ad,0x849379,0xb4b99c]);
   for(let k=0;k<2;k++)put(tuft,grassMat,x,y+h*.015,z,h,h,h,tint,angle+k*pi/2)
  }
  function roadside(){
   const sand=desert((lo+hi)/2),pine=forest((lo+hi)/2),density=1;
   // Sample across the slope instead of planting in straight lines. Tall
   // stands give way to open vistas on the downhill side of Kesar Pass.
   for(const side of [-1,1]){
    for(let i=0;i<floor((50+pine*108)*density);i++){
     const x=lo+rng()*(hi-lo),drop=side<0&&x>1000&&x<1890;
     if(x>4520||desert(x)>.55||drop&&rng()<.72)continue;
     const d=drop?14+rng()*77:3+rng()**1.5*41;
     const z=line(x)+side*((side<0?shelf(x):8.6*hypot(1,slope(x)))+d),y=ground(x,z);
     const h=(7+rng()*14)*(.83+pine*.35);
     if(y>32||lookout(x)>.1&&side<0&&d<19)continue;
     const conifer=rng()<(pine>.4?.91:.76);
     tree(x,z,h,conifer?(rng()<.46?4:5):rng()<.5?0:2,y-.14)
    }
    // Distant tree lines are grouped into a handful of static draw calls.
    for(let n=0;n<53;n++){
     const tx=lo+rng()*(hi-lo),dist=width(tx)+36+Math.pow(rng(),1.36)*296;
     if(desert(tx)>.54||tx>4620||noise(tx*.026,dist*.019)<-.41)continue;
     const count=2+floor(rng()*6)+(tx>1150&&tx<2100&&side<0?6:0);
     for(let j=0;j<count;j++){
      const x=max(gate,tx+rng()*24-12),z=line(x)+side*(dist+rng()*23),y=ground(x,z);
      if(x<790&&abs(z-line(x))>85||x>3730&&z>267&&z<625||y>125||abs(ground(x+2,z)-y)>4.3)continue;
      const h=8+rng()*17;
      const angle=rng()*pi,g=canopy[rng()<.54?4:5].g;
      for(const yaw of [angle,angle+pi/2])put(g,leaf,x,y-h*.075,z,h*1.42,h,h,0x8e937f,yaw)
     }
    }
    // Crumbling rock faces, scree fans and wind-blown grass along the verge.
    for(let i=0;i<24;i++){
     const x=lo+rng()*(hi-lo);
     if(x>4500)continue;
     const off=(side<0?shelf(x):8.6*hypot(1,slope(x)))+14+rng()**2*59;
     const z=line(x)+side*off,h=(1+rng()**2*8)*(sand>.5?1.6:1);
     boulder(x,ground(x,z)-h*.21,z,h,sand);
     for(let j=0;j<3;j++){
      const xx=max(gate,x+h*(rng()-.5)*1.6),zz=z+(rng()-.5)*h;
      boulder(xx,ground(xx,zz),zz,h*(.12+rng()*.42),sand)
     }
    }
    fine=true;
    for(let i=0;i<floor(density*(sand>.6?62:146));i++){
     const x=lo+rng()*(hi-lo);
     if(x>4510)continue;
     const k=hypot(1,slope(x)),d=8.87*k+(side<0?17*lookout(x):0)+rng()**2*14;
     const z=line(x)+side*d,base=.2+rng()*.64;
     for(let n=0;n<6;n++){
      const tx=max(gate,x+2.7*(rng()-.5)),tz=z+1.9*(rng()-.5),y=ground(tx,tz);
      if(abs(tz-line(tx))<8.57*hypot(1,slope(tx)))continue;
      if(n===0)boulder(tx,y,tz,rng()**2*1.02+.12,sand);
      else bunch(tx,y,tz,base*(.45+rng()*.84),sand)
     }
     if(rng()<.17&&!(side<0&&lookout(x)>.12)&&sand<.55&&x<4450)tree(x,z,1.25+1.51*rng(),6,ground(x,z))
    }
    fine=false;
    if(sand>.47)for(let i=0;i<9;i++){
     const x=lo+rng()*(hi-lo),z=line(x)+side*(15+rng()*22),y=ground(x,z),h=1.75+rng()*2.3;
     post(x,z,h,.24,0x646c49,y);
     for(const k of [-1,1]){
      const height=y+h*(.31+rng()*.28);
      beam(x,height,z,x+k*.44,height+.18,z,.155,0x606d4b);
      post(x+k*.44,z,h*.27,.17,0x606d4b,height+.14)
     }
    }
   }
   if(lo<=1560&&1560<hi)overlook()
  }
  function overlook(){
   const edge=x=>line(x)-shelf(x);
   for(let x=1440;x<1690;x+=2){
    const z=edge(x),next=edge(x+2);
    post(x,z,.83,.124,brown);
    for(const y of [.4,.76])beam(x,y,z,x+2,y,next,y,.058,0x63574a,iron);
    if(lookout(x)<.50)continue;
    for(let i=0;i<14;i++){
     const tx=x+rng()*2,dist=i<9?rng()**2*2.45:5+rng()**2*6.75;
     const tz=edge(tx)+dist,ty=ground(tx,tz);
     if(i===10&&x%12===0&&lookout(x)>.93)tree(tx,tz,6+rng()*10,rng()<.5?4:5,ty);
     else if(i%4===0)boulder(tx,ty,tz,.38+rng()*(dist<4?.83:1.74));
     else{
      bunch(tx,ty,tz,.23+.49*rng(),.25);
      for(let j=0;j<2;j++)bunch(tx+rng()*.67,ty,tz+rng()*.51,.13+.44*rng(),.21)
     }
    }
    if(x%6===0&&lookout(x)>.85){
     const tx=x+2*rng(),tz=edge(tx)+9.8+rng()*1.55;
     tree(tx,tz,6+rng()*7,rng()<.67?4:2,ground(tx,tz));
     for(let j=0;j<8;j++)boulder(tx+rng()*2,0,tz-rng()*2.5,1+rng()*1.7)
    }
    // Small loose stones in the open walking strip.
    for(let i=0;i<19;i++){
     const tx=x+2*rng(),tz=edge(tx)+rng()*6.5;
     boulder(tx,-.021,tz,.043+rng()**2*.124)
    }
   }
   for(let x=1500;x<=1620;x+=4){
    const z=edge(x)+4.95;
    if((x>=1512&&x<=1528)||(x>=1580&&x<=1592))continue;
    for(let j=0;j<4;j++){
     const tx=x+3.8*rng(),tz=z+1.1+rng()*2.3;
     if(abs(tz-line(tx))<12)continue;
     bunch(tx,-.035,tz,.33+rng()*.61);
     boulder(tx,-.11,tz,.71+rng()*1.55)
    }
   }
   for(const x of [1486,1622]){
    const z=line(x)-9.5;
    post(x,z,2.34,.19,brown);wall(x,z,.2,.2,2.34);
    B(x,2,z,.16,1.01,4.42,0x443428,plankMat);
    label('KESAR LOOKOUT',x-.09,2,z,4.26,-pi/2,'#453d2f');
    label('KESAR LOOKOUT',x+.09,2,z,4.26,pi/2,'#453d2f')
   }
  }
  function highway(){
   for(let x=lo+4;x<hi;x+=8){
    const z=line(x),f=hypot(1,slope(x));
    for(const k of [-1,1]){
     const edge=z+k*f*8.45,dx=x+8;
     if(k<0&&lookout(x+4)>.015)continue;
     if(x<4490&&desert(x)<.6&&x>670){
      beam(x,.69,edge,dx,.69,line(dx)+k*hypot(1,slope(dx))*8.45,.2,0x9eabb1,iron);
      post(x,edge,.82,.15,0x595957);
      B(x,.79,edge,.24,.135,.22,k>0?0xffae27:0xffffff,bright)
     }else if(x%3===0){
      post(x,edge,.99,.19,cream);post(x,edge,.22,.2,slate,.57)
     }
    }
   }
   roadside();
   for(let x=lo+24;x<hi;x+=60){
    const z=line(x),k=hypot(1,slope(x));
    if(x<4530){
     const side=z+10.2*k;
     post(x,side,7.1,.21,brown);B(x,6.61,side,.22,.18,2.9,slate);
     if(x+60<4540)for(const wire of [-1,1]){
      const nz=line(x+60)+10.2*hypot(1,slope(x+60));
      beam(x,6.77,side+wire,x+30,5.82,(side+nz)/2+wire,.047,slate);
      beam(x+30,5.82,(side+nz)/2+wire,x+60,6.77,nz+wire,.047,slate)
     }
    }
   }
   for(const [x,name] of [[636,'OLD VILLAGE   5 km   →'],[812,'KESAR PASS'],[1980,'AMBER DUNES'],[2990,'CEDAR FOREST'],[4460,'OLD VILLAGE   400 m']]){
    if(x<lo||x>=hi)continue;
    const z=line(x),yaw=atan2(-1,-slope(x));
    for(const k of [-1,1])post(x,z+9*k,6.8,.31,slate);
    B(x,6.56,z,.41,.45,18.4,slate);B(x,6.79,z,12.4,2.42,.22,green,plaster,yaw);
    label(name,x+sin(yaw)*.13,6.79,z+cos(yaw)*.13,12.25,yaw);
    label('XION CITY',x-sin(yaw)*.13,6.79,z-cos(yaw)*.13,12.25,yaw+pi)
   }
  }
  function fence(x,z,u,v,height=1.12){
   const n=Math.ceil(hypot(u-x,v-z)/3.25);
   for(let i=0;i<=n;i++)post(x+(u-x)*i/n,z+(v-z)*i/n,height,.15,brown);
   for(const y of [.38,.88])beam(x,height*y,z,u,height*y,v,.11,0x925731);
   wall((x+u)/2,(z+v)/2,max(.15,abs(u-x)),max(.15,abs(v-z)),height)
  }
  function house(u,v,face,open=false){
   const x=X+u,z=Z+v,w=12+rng()*4,d=10+rng()*2,upper=rng()>.61&&!open,h=upper?6.35:3.6;
   const wallTint=pick([0xf0e5cc,0xe1c3ab,0xd6bc9a,0xece0c6,0xc1cac0,0xe4d1bc]);
   const trim=pick([0x426258,0x364e50,0x784537,0x725a42]),e=z+face*d/2;
   const front=face>0?0:pi;
   buildings.push({x,z,w,d,open,face});
   shade(x,z,w*1.46,d*1.77);
   if(!open){
    B(x,h/2,z,w,h,d,wallTint,stoneMat);wall(x,z,w,d,h);
    B(x,.4,z,w+.1,.8,d+.1,0xafa094,brickMat)
   }else{
    B(x,.014,z,w,.037,d,0xffdeb3,plankMat);
    B(x,h/2,z-face*d/2,w,h,.25,wallTint,stoneMat);wall(x,z-face*d/2,w,.25,h);
    for(const k of [-1,1]){
     const sx=x+k*w/2,q=x+k*(w+2.5)/4;
     B(sx,h/2,z,.25,h,d,wallTint,stoneMat);wall(sx,z,.25,d,h);
     B(q,h/2,e,(w-2.5)/2,h,.25,wallTint,stoneMat);wall(q,e,(w-2.5)/2,.25,h);
     B(x+3*k,.36,z-face*2,2.9,.72,2.2,brown,plankMat);wall(x+3*k,z-face*2,2.9,2.2,.81);
     B(x+3*k,.82,z-face*2,2.83,.24,2.15,k>0?cream:0xc3875c);
     B(x+3*k,1.03,z-face*2.65,2.24,.21,.56,cream)
    }
    B(x,3.03,e,2.5,1.13,.25,wallTint,stoneMat);
    B(x,.069,z,3.65,.02,5.4,trim);B(x,.086,z,3.4,.02,5.14,0xa3412d);
    B(x,3.52,z,w,.12,d,brown,plankMat);
    label('GUEST HOUSE',x,2.98,e+face*.14,3.8,front);
    fixture(x,3.1,z,0xffcc8d,35,11)
   }
   // Two rows of overlapping clay tiles with timber fascia and a ridge cap.
   const run=d*.5+.85,rise=2.14+rng()*.89,roof=pick([0xd6b399,0xc6ac9e,0xb58a6c,0xb28973]);
   for(const k of [-1,1]){
    B(x,h+rise*.5,z+k*run*.5,w+1.6,.23,hypot(run,rise),roof,roofMat,0,k*atan2(rise,run));
    B(x,h-.04,z+k*run,w+1.6,.25,.2,brown);
    for(let j=0;j<12;j++)B(x+k*(w*.5-.1),h+(j+.5)*rise/12,z,.2,rise/12+.008,(1-j/12)*d,wallTint,stoneMat)
   }
   beam(x-w/2-1,h+rise+.07,z,x+w/2+1,h+rise+.07,z,.32,clay);
   B(x-w*.28,h+2,z-1,.95,3.2,1,cream,brickMat);B(x-w*.28,h+3.6,z-1,1.1,.26,1.1,clay);
   if(!open){
    B(x,1.32,e+face*.065,2.35,2.64,.16,brown);
    B(x,1.24,e+face*.16,1.99,2.48,.1,trim,plankMat);
    B(x+.62,1.18,e+face*.25,.13,.13,.12,brass,iron);
    B(x,.12,e+face*.52,2.79,.24,1.05,0xc39b76,brickMat)
   }
   // Low stone garden boundaries frame a worn path to each individual porch.
   const length=abs(v)-(abs(v)<60?9.5:66.5)-d/2;
   const court=e+face*length*.5;
   B(x,.028,court,2.64,.018,length,0xcabda7,laneMat);
   B(x,.083,e+face*1.2,w+.52,.14,2.74,0xbba88e,brickMat);
   for(const side of [-1,1]){
    const px=x+side*w*.317,edge=e+face*(length-2.12);
    if(length>6){
     const span=w*.5-1.86;
     B(px,.32,edge,span,.64,.51,0x908777,brickMat);
     B(px,.66,edge,span+.065,.092,.56,0xb3a895,stoneMat);
     wall(px,edge,span,.52,.74);
     for(const j of [-1,1]){
      const q=px+span*.5*j;
      B(q,.49,edge,.56,.96,.56,0xcac0a9,stoneMat);
      B(q,1.01,edge,.68,.12,.68,0x72665a,brickMat)
     }
     const tx=px+side*1.38,tz=edge-face*2.6;
     tree(tx,tz,1.4+rng()*.98,6,0);
     if(rng()>.6)tree(tx,tz,5.3+rng()*3.5,rng()<.5?0:1,0)
    }
    for(let i=0;i<24;i++){
     const q=px+(rng()-.5)*(w*.5-2),pz=e+face*(2.85+rng()*max(1,length-4.3));
     bunch(q,.015,pz,.17+.35*rng())
    }
    // Recessed timber sash and lintels on the end walls.
    for(const y of upper?[1.68,4.84]:[1.68])for(const k of [-1,1]){
     const wx=x+side*w*.5,wz=z+k*d*.247;
     B(wx,y,wz,.14,1.58,1.61,0x493d32,plankMat);
     B(wx+side*.092,y,wz,.064,1.36,1.36,0x435051,glassMat);
     B(wx+side*.14,y,wz,.088,1.48,.076,0x382f25);
     B(wx+side*.12,y,wz,.118,.072,1.49,0x382f25);
     B(wx+side*.1,y-.85,wz,.39,.13,1.92,0xb3a698,stoneMat)
    }
    B(x+side*w*.46,h-.26,e+face*.113,.16,.26,.64,brown,plankMat);
    B(x+side*1.22,1.28,e+face*.14,.16,2.62,.21,brown,plankMat)
   }
   const gutter=e+face*.29;
   B(x,2.72,gutter,w-.2,.13,.28,0x4f3b2b,plankMat);
   B(x,h-.12,z-face*d*.5,w+.55,.19,.25,brown,plankMat);
   // Rafters, corbels and contrasting bargeboards around the eaves.
   fine=true;
   for(let j=-w*.47;j<=w*.49;j+=.69){
    B(x+j,h+.015,gutter,.125,.18,1.03,brown,plankMat,0,face*atan2(rise,run));
    B(x+j,2.8,e+face*1.25,.11,.14,2.73,brown,plankMat,0,face*.22)
   }
   for(const side of [-1,1]){
    const rim=x+side*(w*.5+.7);
    for(const k of [-1,1])B(rim,h+rise*.5-.043,z+k*run*.5,.14,.31,hypot(run,rise)+.06,0x51382a,plankMat,0,k*atan2(rise,run))
   }
   fine=false;
   B(x,2.98,e+face*1.15,w+.65,.17,2.88,roof,roofMat,0,face*.22);
   for(const k of [-1,1]){
    for(const off of [1.95,w*.46]){
     const px=x+k*off,pz=e+face*2.24;
     post(px,pz,2.8,.22,trim);post(px,pz,.56,.42,cream);post(px,pz,.24,.37,cream,2.49);
     wall(px,pz,.23,.23,2.78)
    }
    const win=x+k*w*.28;
    for(const y of upper?[1.65,4.93]:[1.65]){
     B(win,y,e+face*.065,2.17,1.72,.18,brown);
     B(win,y,e+face*.172,1.9,1.47,.08,0x384947,glassMat);
     for(const j of [-1,1]){
      B(win+.49*j,y,e+face*.23,.043,1.48,.05,0x47392c);
      B(win,y+.41*j,e+face*.23,1.94,.044,.05,0x47392c)
     }
     B(win,y,e+face*.24,.105,1.57,.09,brown);B(win,y,e+face*.24,2,.075,.09,brown);
     for(const j of [-1,1])B(win+1.47*j,y,e+face*.15,.67,1.62,.12,trim,plankMat);
     B(win,y-.93,e+face*.16,2.51,.13,.5,cream)
    }
    if(upper){
     B(x,3.48,e+face*.77,w+.24,.17,1.64,brown,plankMat);
     B(x,4.4,e+face*1.53,w+.21,.12,.11,brown);
     for(let i=.19;i<w/2;i+=.41)post(x+k*i,e+face*1.54,.93,.067,trim,3.48)
    }
    fine=true;
    for(let j=0;j<4;j++){
     const q=win-.8+j*.54;
     post(q,e+face*.44, .29,.34,clay,.75);
     put(crown,plaster,q,1.12,e+face*.44,.45,.41,.38,0x5b8631);
     put(rock,plaster,q,1.33,e+face*.44,.24,.2,.21,j%2?0xffc230:0xcf3b41)
    }
    fine=false
   }
  }
  function stall(x,z,face,index){
   const cloth=[0x893c2a,0x38524a,0xb07343,0x534c55][index];
   for(const k of [-1,1])for(const s of [-1,1])post(x+k*3.45,z+s*1.9,3.22,.11,brown);
   for(let j=-5;j<=5;j++){
    const tint=j%2?cloth:0xe0d6c5;
    B(x+j*.68,3.26,z,.69,.14,4.6,tint,canvasMat,0,face*.15);
    B(x+j*.68,2.75+cos(j*1.1)*.029,z+face*2.23,.69,.4,.14,tint,canvasMat)
   }
   B(x,.54,z+face,6.8,1,1.18,0xad896c,plankMat);
   B(x,1.01,z+face*1.61,6.88,.12,.14,0x503322,plankMat);
   for(const side of [-1,1]){
    B(x+side*2.26,.54,z+face*1.63,.1,.97,.1,0x64492f,plankMat);
    B(x,3.15,z+side*2.11,7.46,.11,.11,0x594735);
    for(let j=0;j<2;j++){
     const u=x+side*(2.56+rng()*.45),v=z-1.68+j*.7;
     put(cylinder,plankMat,u,.54,v,.92,1.09,.92,0xac8b63);
     for(const h of [.14,.87])put(cylinder,iron,u,h,v,.96,.061,.96,slate)
    }
   }
   wall(x,z+face,6.8,1.18,1.28);
   label(['FRESH FRUIT','CHAI HOUSE','SPICE MARKET','THE BAKERY'][index],x,2.56,z+face*2.34,3.68,face>0?0:pi,'#443a2d');
   // Stitch the back awning to the frame, leaving space for the merchant.
   B(x,1.62,z-1.86,6.92,2.67,.09,0xb19972,canvasMat);wall(x,z-1.86,6.92,.12,2.95);
   B(x,2.93,z-1.76,6.88,.16,.18,brown,plankMat);
   for(let i=0;i<2;i++){
    const y=1.35+i*.74;
    B(x,y,z-1.56,6.83,.103,.43,0x75543c,plankMat);
    for(let j=-5;j<=5;j++){
     const p=x+j*.56,h=.21+rng()*.33;
     put(cylinder,plankMat,p,y+.049+h*.5,z-1.53,.29,h,.29,pick([0xb8a079,0x956341,0xbca08b,0x936849]));
     put(cylinder,iron,p,y+.074+h,z-1.53,.32,.045,.32,0x847255)
    }
   }
   shade(x,z+.4,9.4,6.5);
   const front=z+face;
   for(let i=-2;i<=2;i++){
    const q=x+i*1.31;
    if(index===0){
     B(q,1.04,front,1.19,.17,1.04,brown,plankMat);
     for(let j=0;j<16;j++){
      const col=[0xb54c19,0x979044,0xe6942e,0x942d1e,0x91a542][i+2];
      const radius=.18+.058*rng();
      put(crown,plaster,q+(j%4-1.5)*.25,1.18+.046*rng(),front+(floor(j/4)-1.5)*.211,radius,.214,radius,col)
     }
    }else if(index===1){
     // Tea urn with a dome, tap, spout and a tray of clay cups.
     if(abs(i)===2){
      put(cylinder,iron,q,1.46,front,.69,.8,.69,0xa47d4f);
      put(crown,iron,q,1.843,front,.69,.28,.69,0xc39862);
      put(cylinder,iron,q,2,front,.17,.12,.17,brown);
      beam(q,1.49,front,q,1.49,front+.49,.068,slate,iron);
      beam(q,1.49,front+.49,q,1.37,front+.49,.07,slate,iron)
     }else{
      B(q,1.071,front,1.16,.052,.91,0x989085,iron);
      for(let j=0;j<8;j++){
       const u=q+(j%4-1.5)*.23,v=front+(floor(j/4)-.5)*.32;
       put(cylinder,plaster,u,1.21,v,.16,.217,.16,0xbc7544);
       put(cylinder,plaster,u,1.322,v,.134,.011,.134,0x613217)
      }
     }
    }else if(index===2){
     put(cylinder,plankMat,q,1.22,front,.97,.39,.97,0xaf956f);
     put(cone,plaster,q,1.57,front,.94,.42,.94,[0xad4825,0xd19b36,0x6a4323,0x9a3925,0x737135][i+2])
    }else{
     B(q,1.073,front,1.16,.06,.97,0x5e4135,plankMat);
     for(let j=0;j<6;j++)put(crown,plaster,q+(j%2-.5)*.51,1.22,front+(floor(j/2)-1)*.303,.48,.21,.265,j%2?0xb7793a:0xd09954)
    }
   }
   lamp(x+3.9,z+2*face);
   people.push({x,z:z-.21*face,yaw:face===1?0:pi,skin:[1,3,0,1][index],coat:cloth,
    name:['Salma','Ravi','Arif','Leela'][index],job:['Fruit seller','Chai maker','Spice trader','Baker'][index],service:'market',index})
  }
  function farm(){
   for(const side of [-1,1]){
    for(let j=0;j<3;j++){
     const x=X-272+j*43,z=Z+side*55;
     B(x,.017,z,42,.03,68,j===1?0xddb660:0x8aa043,turfMat);
     for(let k=0;k<19;k++){
      const px=x-19.6+k*2.14;
      B(px,.056,z,1.29,.13,67,j===1?0xc2b098:0xb8bd9a,turfMat);
      for(let m=0;m<39;m++){
       const tz=z-32+m*1.67;
       for(const yaw of [.84,-.84])put(tuft,grassMat,px,.122,tz,1.38,.77+rng()*.53,1.46,j===1?0xe1b171:0xaabf68,yaw)
      }
     }
    }
    fence(X-295,Z+side*17,X-162,Z+side*17);
    for(let j=0;j<12;j++)tree(X-285+11*j,Z+side*15,7+rng()*6,j%2)
   }
   const x=X-206,z=Z+26;
   put(cylinder,brickMat,x,7,z,8,14,8,cream);put(cone,roofMat,x,16,z,10,5,10,0xffe0c1);
   const sails=new G.Group();sails.position.set(x,11,z-4.3);group.add(sails);
   const wood=metal(brown),fabric=metal(cream);
   for(let i=0;i<4;i++){
    const blade=new G.Group();blade.rotation.z=i*pi/2;sails.add(blade);
    for(const [a,b,w,h,m] of [[0,4,.23,8,wood],[.76,5,1.36,5.6,fabric]]){
     const obj=new G.Mesh(cube,m);obj.scale.set(w,h,.14);obj.position.set(a,b,0);blade.add(obj)
    }
   }
   moving.push(t=>sails.rotation.z=t*.48)
  }
  function town(){
   // A central shopping street, two parallel residential lanes and three
   // cross streets leave room to drive through or turn around with a car.
   B(X,.002,Z,348,.032,276,0xe2e3c9,turfMat);
   for(const v of [-62,0,62])B(X,.02,Z+v,348,.024,v?9:19,0xc6bdaf,laneMat);
   for(const u of [-73,0,73])B(X+u,.025,Z,10,.024,231,0xdbcebc,laneMat);
   B(X+20,.031,Z,69,.023,45,0xbab19f,laneMat);
   for(const k of [-1,1])for(const u of [-116,-35,91]){
    for(let i=0;i<32;i++){
     const q=X+u+i*.79;
     if(abs(q-X-73)<6||abs(q-X+73)<6)continue;
     B(q,.101,Z+k*9.4,.775,.17,.39,0x857f74,brickMat);
     if(rng()<.43)bunch(q,.018,Z+k*9.81,.18+rng()*.19)
    }
   }
   for(const k of [-1,1]){
    for(const u of [-127,-99,-51,-24,57,101,130])house(u,k*35,-k,k<0&&u===-24);
    for(const u of [-128,-98,-49,-22,22,49])house(u,k*89,-k);
    for(const u of [-126,-92,-45,-18,53,91,134])lamp(X+u,Z+13*k);
    for(let i=0;i<18;i++){
     const x=X-144+i*17;
     const tz=Z+k*(116+rng()*11),height=9+7*rng();
     if(k<0||abs(x-X)>56)tree(x,tz,height,i%3,0,true)
    }
    for(const u of [-144,-112,-84,-59,-33,-12,49,86,114,148]){
     tree(X+u,Z+19*k,9+rng()*6,k>0?0:1,0,true);
     tree(X+u,Z+51*k,8+rng()*7,1,0,true)
    }
    for(const x of [-139,-71,-6,68,143]){
     const q=X+x;
     post(q,Z+k*10,6,.21,brown);
     if(k<0)continue;
     for(let i=-10;i<10;i++){
      const y=4.8+.011*i*i;
      beam(q,y,Z+i,q,4.8+.011*(i+1)**2,Z+i+1,.035,brown);
      put(cone,plaster,q,y-.28,Z+i,.5,.54,.62,[0xb88657,0x94483e,0x475a51,0xd5be92][(i+10)%4],0,pi)
     }
    }
   }
   // Shade trees and hedges behind the row of traders.
   for(let j=0;j<16;j++){
    const x=X+3+j*3.13,z=Z-24;
    if(j%3===1)tree(x,z-1.24,9+rng()*6,j%2,0,true);
    tree(x,z,1.47+rng(),6);
    for(let i=0;i<5;i++)bunch(x+rng()*2,0,z+.36+rng(),.25+rng()*.49)
   }
   for(const [i,u] of [10,22,34,46].entries())stall(X+u,Z-18,1,i);
   // The stone village well sits just off the through lane.
   const x=X+26,z=Z+15;
   for(const u of [6,17,35,46]){
    const q=X+u,v=Z+14;
    B(q,.38,v,4.79,.76,2.48,0x978775,brickMat);wall(q,v,4.79,2.48,.8);
    B(q,.8,v,4.98,.1,2.59,0xb6a896,stoneMat);
    B(q,.86,v,4.61,.032,2.23,0x534535);
    tree(q,v,7+rng()*4,1,.87);
    for(let i=0;i<12;i++)bunch(q+rng()*4-2,.88,v+rng()*1.54-.77,.48+rng()*.47);
    for(let k=0;k<4;k++)B(q,.472,v-1.51+k*.13,4.2,.071,.12,0x806043,plankMat);
    for(const side of [-1,1])B(q+side*1.6,.25,v-1.45,.13,.46,.51,slate,iron)
   }
   for(let i=0;i<18;i++){
    const a=i*pi/9;
    for(let j=0;j<4;j++){
     const b=a+j*pi/18;
     B(x+sin(b)*2.38,.21+j*.3,z+cos(b)*2.38,.82,.29,.55,j%2?0xc8ac8a:0xb49672,plaster,b)
    }
   }
   wall(x,z,5.2,5.2,1.2);post(x,z,.79,4.32,0x448481);shade(x,z,9,9);
   for(const k of [-1,1]){
    post(x+2.43*k,z,4.6,.24,brown);
    B(x,4.64,z+1.18*k,6.4,.18,2.74,cream,roofMat,0,k*.39)
   }
   beam(x-2.77,3.67,z,x+2.77,3.67,z,.2,brown);post(x,z,2.2,.06,brown,1.45);post(x,z,.51,.62,slate,1.09);
   // Bell tower framed at the far end of the main street.
   const tower=X+139;
   B(tower,8,Z,9,16,9,0xab9e90,brickMat);wall(tower,Z,9,9,24);
   for(const h of [1.4,11,16])B(tower,h,Z,9.9,.48,9.9,0xa94f37);
   for(const a of [-1,1])for(const b of [-1,1])post(tower+3.9*a,Z+3.9*b,5,.66,cream,16);
   put(cone,roofMat,tower,23,Z,14,5.1,14,cream);
   put(cone,iron,tower,18.55,Z,2.05,2.8,2.05,brass);
   post(tower,Z,3,.15,brown,18);
   label('OLD VILLAGE',tower-4.53,9,Z,8,-pi/2);
   for(const side of [-1,1]){
    const gx=X-147;
    B(gx,3.51,Z+side*9,2.6,7,2,cream,brickMat);wall(gx,Z+side*9,2.6,2,7);
    B(gx,7.14,Z+side*9,3.16,.35,2.64,clay);post(gx,Z+side*9,.81,.53,brass,7.2)
   }
   B(X-147,6.44,Z,1.2,2.73,16.3,brown,plankMat);
   label('OLD VILLAGE',X-147.63,6.42,Z,13,-pi/2);
   label('XION CITY   ←',X-146.37,6.42,Z,13,pi/2);
   // Orchard and pine windbreak behind the paddocks and outer terraces.
   for(let i=0;i<160;i++){
    const u=(rng()-.5)*438,side=i%2?1:-1;
    const x=X+u,z=Z+side*(138+rng()*91),y=ground(x,z);
    const height=8+12*rng(),angle=rng()*pi;
    if(side>0)continue;
    const g=canopy[i%4===0?0:4].g;
    for(const yaw of [angle,angle+pi/2])put(g,leaf,x,y-height*.06,z,height*1.23,height,height,0x8c9383,yaw)
   }
   for(const side of [-1,1]){
    const x1=X+86,x2=X+148,z1=Z+side*74,z2=Z+side*110;
    fence(x1,z1,x2,z1);fence(x1,z2,x2,z2);fence(x1,z1,x1,z2);fence(x2,z1,x2,z2);
    for(let i=0;i<3;i++)horse(X+97+17*i,Z+side*(83+i*8),i+Number(side>0)*3,group)
   }
   for(const [i,[u,v,length]] of [[-47,13,35],[-100,-14,39],[30,-12,36],[24,21,31],[-30,-55,52],[29,55,50],[115,-14,38],[102,68,24],[-110,55,34],[-48,-18,29],[13,-52,32],[123,15,28]].entries()){
    people.push({x:X+u,z:Z+v,walk:length,skin:i%4,coat:[0xad5031,0x1a7679,0x675594,0xc59433][i%4]})
   }
  }
  if(section.type==='town')town();else if(section.type==='farm')farm();else highway();
  for(const {geo,mat,items,fine} of groups.values()){
   const batch=new G.InstancedMesh(geo,mat,items.length);
   items.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c)});
   batch.frustumCulled=false;batch.receiveShadow=true;
   batch.castShadow=mat!==occl&&mat!==lightPool&&geo!==board&&mat!==leaf&&mat!==grassMat;
   batch.matrixAutoUpdate=false;group.add(batch);
   if(fine)section.details.push(batch)
  }
  section.built=true
 }
 // Grazing horses share one low-poly skin per coat. Limbs have distinct
 // knee and hock joints, and the neck, head and tail move independently.
 function horse(x,z,index,parent){
  const g=new G.Group(),coat=metal([0x8d4929,0xd8c0a1,0x502e22,0x362b28,0xaa6338,0x985334][index]);
  const mane=metal(0x302221),sock=metal(cream);
  function part(p,geo,m,x,y,z,w,h,d,pitch=0){
   const o=new G.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.x=pitch;
   o.castShadow=true;p.add(o);return o
  }
  const ball=(p,m,...args)=>part(p,crown,m,...args);
  ball(g,coat,0,1.22,0,.72,.81,1.78);
  ball(g,coat,0,1.28,-.59,.8,.88,.86);
  ball(g,coat,0,1.3,.58,.68,.86,.78);
  const neck=new G.Group();g.add(neck);neck.position.set(0,1.37,.51);
  ball(neck,coat,0,.35,.27,.43,1.13,.59,.53);
  ball(neck,mane,0,.43,.051,.21,1.07,.25,.54);
  ball(neck,coat,0,.75,.67,.41,.5,.75,.42);
  ball(neck,mane,0,.54,1,.31,.28,.29);
  ball(neck,sock,0,.79,.88,.088,.095,.37,.61);
  const legs=[];
  for(const side of [-1,1]){
   part(neck,cone,coat,side*.12,1.04,.49,.12,.27,.1,-.16);
   ball(neck,mane,side*.181,.79,.716,.052,.061,.065);
   for(const k of [-1,1]){
    const leg=new G.Group(),joint=new G.Group();g.add(leg);leg.position.set(side*.218,1.27,k*.605);
    ball(leg,coat,0,-.23,k*.016,.28,.82,.37,k*.11);
    ball(leg,coat,0,-.51,-.047,.154,.48,.155,.12);
    leg.add(joint);joint.position.set(0,-.69,-.061);
    ball(joint,coat,0,0,0,.147,.184,.173);
    part(joint,cylinder,index%2?sock:coat,0,-.234,.043,.094,.5,.104,-.18);
    ball(joint,mane,0,-.5,.129,.164,.176,.238);
    legs.push({leg,joint,k,side})
   }
  }
  const tail=ball(g,mane,0,.96,-1.02,.15,1.31,.21,.29);
  part(g,flat,occl,0,.045,0,2,1,3.6);
  g.position.set(x,0,z);g.rotation.y=pi*.5*(index%2?1:-1);parent.add(g);
  horses.push({g,neck,tail,legs,x,z,index})
 }
 function animateHorses(a){
  for(const h of horses){
   const {g,neck,tail,legs,x,z,index}=h,t=a.worldT+index*4.1;
   g.visible=hypot(a.pos.x-x,a.pos.z-z)<74;
   if(!g.visible)continue;
   const phase=t*.18,walk=max(0,cos(phase)*2-1);
   neck.rotation.x=.14+1.29*smooth(-.55,.12,-cos(phase))+.032*sin(t*4.3);
   neck.rotation.y=.12*sin(t*.75);tail.rotation.z=.24*sin(t*3);
   g.position.x=x+2.7*sin(phase);g.rotation.y=pi/2+pi*smooth(-.17,.17,-cos(phase));
   for(const limb of legs){
    const beat=sin(t*4.2+limb.side*pi/2+limb.k*1.2);
    limb.leg.rotation.x=walk*beat*.29;limb.joint.rotation.x=walk*limb.k*max(0,-beat)*.43
   }
  }
 }
 let contact=null;
 function residents(a){
  contact=null;
  for(const [i,p] of people.entries()){
   const t=a.worldT+i*5.2,phase=p.walk?t*1.16%(p.walk*2):0;
   const x=p.x+(p.walk?p.walk*.5-abs(phase-p.walk):0),z=p.z,d=hypot(a.pos.x-x,a.pos.z-z);
   if(d>58){if(p.rig?.g.parent)root.remove(p.rig.g);continue}
   if(!p.rig)p.rig=XionCrew.resident(p.skin,i+Math.floor(i/3),[p.coat,0xffcf7d,0x302d33,0xeadfcf,0x413429],0,i%3===1?'summer':'field');
   const rig=p.rig;
   if(!rig.g.parent)root.add(rig.g);
   rig.g.position.set(x,.055,z);
   const near=d<4&&!a.car&&!a.board&&!a.law?.detained;
   rig.g.rotation.y=p.walk?(phase>p.walk?-pi/2:pi/2):near?atan2(a.pos.x-x,a.pos.z-z):p.yaw;
   rig.pose(t*4.78,p.walk?1.16:0,0,false,false,false,{time:t,talk:near&&!p.walk});
   if(!p.walk){
    const arm=rig.mounts.sides[1];arm.upper.rotation.x-=near?.68:.35;arm.fore.rotation.x-=near?1.1+sin(t*5)*.21:.66;
    if(near)contact=p
   }
  }
 }
 function section(lo,hi,type){
  const group=new G.Group();group.visible=false;root.add(group);
  sections.push({lo,hi,type,group,details:[],built:false})
 }
 function tick(a){
  const x=a.pos.x;
  root.visible=x>80;contact=null;
  if(!root.visible)return;
  if(!built){
   materials();valley();
   for(let q=gate;q<4652;q+=240)section(q,min(q+240,4652),'road');
   section(X-300,X-155,'farm');section(X-154,end,'town');built=true
  }
  let budget=1,terrainBudget=1;
  for(const s of sections){
   const distance=max(0,s.lo-x,x-s.hi);
   if(s.type==='terrain'){
    const range=1480;
    if(!s.built&&(distance<240||distance<range+192&&terrainBudget>0)){
     terrainStrip(s.lo,s.hi,s.group);s.built=true;terrainBudget--
    }
    s.group.visible=distance<range;continue
   }
   if(!s.built&&(distance<128||distance<620&&budget>0)){build(s);budget--}
   s.group.visible=distance<520;
   for(const batch of s.details)batch.visible=distance<96
  }
  if(x>X-520)for(const move of moving)move(a.worldT);
  animateHorses(a);residents(a)
 }
 function map(ctx,u,v,scale,full){
  const dot=(x,z,w,d,col)=>{
   ctx.fillStyle=col;ctx.fillRect(u({x:x-w/2}),v({z:z-d/2}),w*scale,d*scale)
  };
  for(const [lo,hi,col] of [[604,1930,'#655d53'],[1930,2930,'#aa7c47'],[2930,4430,'#264d3f'],[4430,end+210,'#47654b']])
   dot((lo+hi)/2,154,hi-lo,1360,col);
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  for(const [color,width] of [['#152638',19],['#b5b9ae',14]]){
   ctx.strokeStyle=color;ctx.lineWidth=max(2,width*scale);
   ctx.beginPath();
   for(const q of points)ctx.lineTo(u(q),v(q));
   ctx.stroke()
  }
  dot(1560,line(1560)-16,97,17,'#c3aa82');
  ctx.fillStyle='#ffd08b';ctx.beginPath();ctx.arc(u({x:1560}),v({z:line(1560)-18}),full?6:4,0,2*pi);ctx.fill();
  if(full){
   ctx.font='bold 20px sans-serif';ctx.textAlign='center';
   ctx.fillText('Kesar Lookout',u({x:1560}),v({z:294}))
  }
  for(const z of [-62,62])dot(X,Z+z,340,10,'#caae7e');
  for(const x of [-73,0,73])dot(X+x,Z,10,233,'#caae7e');
  for(const b of buildings)dot(b.x,b.z,b.w,b.d,b.open?'#ffcf6e':'#915b43');
  if(full){
   ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff3d6';
   for(const [x,text] of [[1240,'Kesar Pass'],[2440,'Amber Dunes'],[3680,'Cedar Forest'],[X,'Old village']])
    ctx.fillText(text,u({x}),v({z:-134}))
  }
  ctx.restore()
 }
 return {spot,entrance,path,project,zone,tick,map,limit,line,width,ground,buildings,people,horses,get contact(){return contact}}
}

// South Docks and the village well are the two home grounds. Only the
// district in view needs an animated cast. Reuse the same rigs between raids.
function createStreetRivals(scene,resolve){
 const G=THREE,V=G.Vector3,{sin,cos,min,max,hypot,atan2}=Math;
 const bases=[
  {id:'vipers',title:'Harbour Vipers',area:'South Docks',x:527,z:481,color:'#ff5161',coat:0x9c2438,trim:0xffb685},
  {id:'wolves',title:'Ridge Wolves',area:'Old village',x:4835,z:177,color:'#38e3cf',coat:0x155b5c,trim:0x5be4ce}
 ];
 const count=3,roster=[],active=[],score=[0,0];
 const rng=mulb(7196);
 let ground=null,phase='',elapsed=0,round=0,winner=-1;
 function member(team,i){
  const f=bases[team],rig=XionCrew.resident([0,3,2][i],team*2+i,[f.coat,f.trim,team?0x212d38:0x29242d],0,'field');
  const bar=new G.Sprite(new G.SpriteMaterial({color:f.color,depthWrite:false,toneMapped:false}));
  bar.position.y=2.12;bar.scale.set(.72,.06,1);
  rig.g.add(bar);scene.add(rig.g);rig.g.name=f.title+' / '+(i+1);
  return {team,i,rig,bar,gang:true,pos:new V()}
 }
 function start(base){
  ground=base;phase='approach';elapsed=0;winner=-1;round++;
  for(let i=0;i<count;i++)for(let team=0;team<2;team++){
   const k=2*i+team;
   const p=roster[k]??=member(team,i);
   const home=bases[team]===base;
   const dir=(home?1:-1)*(round%2?1:-1);
   const lane=(i-(count-1)*.5)*2.16;
   const x=base.x-dir*(home?2.2:7.7);
   p.pos.set(x,0,base.z+lane);resolve(p.pos,.34);
   Object.assign(p,{hp:100,pace:0,speed:0,stagger:0,dead:0,wait:rng()*.4,fall:null,agro:0,
    h:dir*Math.PI/2,combo:i+team,guard:0,move:{p:0,kind:'',side:dir,ready:0,block:0}});
   p.rig.g.visible=true;p.rig.g.rotation.set(0,p.h,0);
   active.push(p)
  }
  toast((base===bases[0]?'Ridge Wolves':'Harbour Vipers')+' moving into '+base.area)
 }
 function clear(){
  for(const p of active)p.rig.g.visible=false;
  active.length=0;ground=null;phase=''
 }
 function reset(){clear();round=score[0]=score[1]=0}
 function hurt(p,power,from,player=false){
  if(!p.hp)return;
  if(player)p.agro=8;
  p.hp=max(0,p.hp-power);p.stagger=.31;
  p.move.kind='';p.move.p=p.guard=0;
  const dx=p.pos.x-from.x,dz=p.pos.z-from.z,k=.24/max(.03,hypot(dx,dz));
  p.pos.x+=k*dx;p.pos.z+=k*dz;resolve(p.pos,.33);
  if(!p.hp)p.dead=p.speed=0
 }
 function target(p,a){
  if(p.agro>0&&!a.car&&!a.board&&!a.law?.detained&&a.y<1.25&&
     a.pos.distanceToSquared(p.pos)<10**2&&hypot(a.pos.x-ground.x,a.pos.z-ground.z)<13)return a;
  let best=null,cost=Infinity;
  for(const q of active)if(q.hp&&q.team!==p.team){
   const d=q.pos.distanceToSquared(p.pos)+(q.i===p.i?0:2);
   if(d<cost){cost=d;best=q}
  }
  return best
 }
 function separate(p,at,r){
  const x=p.pos.x-at.x,z=p.pos.z-at.z,d=hypot(x,z);
  if(d>=r)return;
  const k=(r-d)/max(d,.001);
  p.pos.x+=d?x*k:.2;p.pos.z+=z*k
 }
 function fight(p,a,dt,guard){
  const m=p.move,q=target(p,a);
  p.wait=max(0,p.wait-dt);p.agro=max(0,p.agro-dt);p.guard=max(0,p.guard-dt);
  p.stagger=max(0,p.stagger-dt);p.speed=0;
  if(!q||(phase==='hold'&&q!==a)){
   m.ready=m.block=0;m.kind='';m.p=0;
   // The winning crew spreads out to patrol the ground until the next raid.
   const goalX=ground.x+(p.i-1)*3+1.35*sin(elapsed+p.i);
   const goalZ=ground.z+1.6*cos(elapsed*.55+p.i);
   p.h=atan2(goalX-p.pos.x,goalZ-p.pos.z);
   if(hypot(goalX-p.pos.x,goalZ-p.pos.z)>.42)p.speed=1.1
  }else{
   const dx=q.pos.x-p.pos.x,dz=q.pos.z-p.pos.z,d=hypot(dx,dz);
   p.h=atan2(dx,dz);
   m.ready=clamp(5-d,0,1);
   m.block=clamp(m.block+dt*(p.guard?8:-6),0,1);
   if(m.kind){
    const prev=m.p;
    m.p=min(1,m.p+dt/(m.kind==='kick'?.72:.51));
    if(prev<.54&&m.p>=.54&&d<1.57&&(!a.law?.canSee||a.law.canSee(p.pos,q.pos))){
     if(q===a)a.law?.rivalStrike(p,m.kind==='kick'?16:10,guard);
     else{
      const block=q.move.block>.55;
      if(!block)hurt(q,(m.kind==='kick'?25:17)+Math.floor(rng()*6),p.pos);
      if(p.pos.distanceToSquared(a.pos)<15**2)a.law?.clash?.(block)
     }
    }
    if(m.p>=1){m.kind='';m.p=0;p.wait=.28+rng()*.59;if(rng()<.44)p.guard=.46}
   }else if(!p.stagger){
    if(d>1.16)p.speed=min(3.52,(d-.97)*5);
    else if((phase==='fight'||q===a)&&!p.wait&&!p.guard){
     m.kind=['jab','cross','kick'][p.combo++%3];m.p=0;m.side=p.combo%2?1:-1
    }
   }
  }
  const beforeX=p.pos.x,beforeZ=p.pos.z;
  p.pos.x+=sin(p.h)*p.speed*dt;p.pos.z+=cos(p.h)*p.speed*dt;
  for(const other of active)if(other!==p&&other.hp)separate(p,other.pos,.74);
  if(!a.car)separate(p,a.pos,.74);
  if(resolve(p.pos,.33)&&p.speed&&hypot(p.pos.x-beforeX,p.pos.z-beforeZ)<dt*p.speed*.35){
   // Move around a pole or a vehicle left in the square.
   p.pos.x+=cos(p.h)*dt*2;p.pos.z-=sin(p.h)*dt*2;resolve(p.pos,.33)
  }
 }
 function draw(p,a,dt){
  const {rig,bar}=p,g=rig.g;
  if(!p.hp&&p.dead>6){g.visible=false;return}
  g.position.copy(p.pos);g.position.y=.055;
  g.rotation.y+=wrap(p.h-g.rotation.y)*min(1,dt*15);
  bar.visible=p.hp>0&&p.pos.distanceToSquared(a.pos)<42**2;
  bar.scale.x=.72*p.hp/100;
  p.pace+=dt*p.speed*3.74;
  rig.pose(p.pace,p.speed,0,false,false,false,{time:a.worldT+p.i,duel:p.hp?p.move:null,
   action:p.stagger?{kind:'hit',p:1-p.stagger/.31}:null});
  if(!p.hp){p.dead+=dt;rig.react('down',p.dead)}
 }
 const alive=t=>active.reduce((n,p)=>n+(p.team===t&&p.hp>0?1:0),0);
 function tick(a,dt,guard){
  const dist=b=>hypot(a.pos.x-b.x,a.pos.z-b.z);
  if(ground&&dist(ground)>77)clear();
  if(!ground){
   const base=bases.find(b=>dist(b)<51);
   if(!base||!dt)return;
   start(base)
  }
  if(!dt)return;
  elapsed+=dt;
  if(phase==='approach'&&elapsed>3){phase='fight';elapsed=0}
  for(const p of active)if(p.hp)fight(p,a,dt,guard);
  for(const p of active)draw(p,a,dt);
  if(phase!=='hold'&&(!alive(0)||!alive(1)||elapsed>45)){
   const total=t=>active.reduce((sum,p)=>sum+(p.team===t?p.hp:0),0);
   const diff=total(0)-total(1);
   winner=diff===0?-1:diff>0?0:1;
   if(winner>=0)score[winner]++;
   phase='hold';elapsed=0;
   toast(winner<0?'Standoff · Both crews regroup':bases[winner].title+' control '+ground.area)
  }
  if(phase==='hold'&&elapsed>17){const base=ground;clear();start(base)}
 }
 function status(){
  if(!ground)return '';
  if(phase==='hold')return (winner<0?'Draw':bases[winner].title+' hold')+' · '+score.join(' – ')+' · '+Math.ceil(17-elapsed)+'s';
  return 'Vipers '+alive(0)+' vs '+alive(1)+' Wolves'
 }
 return {bases,active,tick,reset,hurt,status,score,get phase(){return phase}}
}
