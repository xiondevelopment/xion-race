// A small articulated solver for Xion City knockdowns. Sample the live
// joints at impact, so a runner and someone blocking fall differently.
const XionMotion=(()=>{
 const G=THREE,V=G.Vector3,{sin,cos,abs,max,min,PI}=Math;
 const mix=(a,b,p)=>a+(b-a)*p;
 const ease=(x,l=0,h=1)=>{const t=clamp((x-l)/(h-l),0,1);return t*t*(3-2*t)};
 const down=new V(0,-1,0);
 function knockdown(r,origin,impulse,city,player){
  const g=r.g,{root,head,neck,sides}=r.mounts;
  const nodes=[],bars=[],h=1/90,delta=new V(),v=new V(),x=new V(),y=new V(),z=new V(),matrix=new G.Matrix4();
  let time=0,remain=0;
  if(g.position.distanceToSquared(origin)>1)g.position.copy(origin).setY(.039);
  g.updateMatrixWorld(true);
  function joint(b,radius,weight=1,offset=0){
   const p=b.localToWorld(new V(0,offset,0)),prev=p.clone();
   const high=clamp((p.y-.15)/1.4,0,1);
   prev.addScaledVector(impulse,-h*(.21+high));
   prev.y-=h*(.22+.4*high);
   const n={p,prev,radius,weight};nodes.push(n);return n
  }
  function link(a,b,soft=1,lo=1,hi=1){
   const len=a.p.distanceTo(b.p);bars.push({a,b,soft,lo:lo*len,hi:hi*len})
  }
  const hip=joint(root,.153,.45),collar=joint(neck,.143,.62),skull=joint(head,.122,1,.12);
  link(hip,collar);link(collar,skull);link(hip,skull,.68,.959,1.01);
  const members=sides.map(l=>{
   const shoulder=joint(l.upper,.109,.82),elbow=joint(l.fore,.078),hand=joint(l.hand,.068,1.3);
   const socket=joint(l.thigh,.11,.59),knee=joint(l.shin,.089),foot=joint(l.foot,.085);
   link(shoulder,elbow);link(elbow,hand);link(socket,knee);link(knee,foot);
   link(shoulder,hand,.19,.61,1.32);link(socket,foot,.57,.67,1.22);
   link(hip,shoulder);link(collar,shoulder);link(skull,shoulder,.66,.83,1.09);link(hip,socket);link(collar,socket);link(socket,shoulder);
   link(hip,elbow,.06,.57,1.64);link(collar,knee,.18,.75,1.17);
   return {shoulder,elbow,hand,socket,knee,foot}
  });
  const [left,right]=members;
  link(left.shoulder,right.shoulder);link(left.socket,right.socket);
  link(left.shoulder,right.socket);link(right.shoulder,left.socket);
  link(left.knee,right.knee,.34,.66,2.1);link(left.foot,right.foot,.18,.5,2.6);
  function floor(n){
   const {p,prev,radius}=n;
   if(p.y<radius+.036){
    p.y=radius+.036;
    prev.x=mix(prev.x,p.x,.37);prev.z=mix(prev.z,p.z,.37);
    prev.y=p.y+min(.004,max(0,prev.y-p.y)*.09)
   }
   city.resolve(p,radius,p.y);
   for(const c of player.park){
    if(c===player.car||c.pos.y>.5||p.distanceToSquared(c.pos)>13||p.y>1.13)continue;
    const sx=sin(c.h),sz=cos(c.h),dx=p.x-c.pos.x,dz=p.z-c.pos.z;
    const along=dx*sx+dz*sz,across=dx*sz-dz*sx;
    const wa=(c.d.type==='bike'?.38:c.d.w*.47)+radius-abs(across),la=c.d.L*.47+radius-abs(along);
    if(wa<=0||la<=0)continue;
    if(wa<la){p.x+=sz*wa*Math.sign(across||1);p.z-=sx*wa*Math.sign(across||1)}
    else{p.x+=sx*la*Math.sign(along||1);p.z+=sz*la*Math.sign(along||1)}
   }
  }
  function step(){
   for(const n of nodes){
    v.subVectors(n.p,n.prev).multiplyScalar(.991).clampLength(0,.094);
    n.prev.copy(n.p);n.p.add(v);n.p.y-=9.81*h*h
   }
   for(let it=0;it<6;it++){
    for(const b of bars){
     delta.subVectors(b.b.p,b.a.p);const len=max(.0001,delta.length());
     delta.multiplyScalar(b.soft*(1-clamp(len,b.lo,b.hi)/len)/(b.a.weight+b.b.weight));
     b.a.p.addScaledVector(delta,b.a.weight);b.b.p.addScaledVector(delta,-b.b.weight)
    }
    for(const n of nodes)if(it===5||n.p.y<n.radius+.037)floor(n)
   }
  }
  function align(bone,target){
   bone.parent.updateWorldMatrix(true,false);
   bone.parent.worldToLocal(v.copy(target.p)).sub(bone.position).normalize();
   bone.quaternion.setFromUnitVectors(down,v)
  }
  return function update(rig,dt){
   // The street pool may reassign the character after it leaves view.
   const {root,spine,chest,neck,head,sides,shadow,field,pulse}=rig.mounts;
   if(time<2.8){
    remain+=min(.075,dt);
    while(remain>=h){step();remain-=h;time+=h}
   }
   const body=rig.g;
   body.position.set(hip.p.x,.039,hip.p.z);body.rotation.set(0,0,0);
   body.updateMatrixWorld(true);
   root.position.copy(body.worldToLocal(v.copy(hip.p)));
   y.subVectors(collar.p,hip.p).normalize();
   x.subVectors(right.shoulder.p,left.shoulder.p).normalize();
   z.crossVectors(x,y).normalize();x.crossVectors(y,z).normalize();
   root.quaternion.setFromRotationMatrix(matrix.makeBasis(x,y,z));
   spine.quaternion.identity();chest.quaternion.identity();neck.quaternion.identity();
   head.rotation.set(-.07,.49*ease(time,.08,.76)*Math.sign(impulse.z||1),.065);
   for(let i=0;i<2;i++){
    const l=sides[i],m=members[i];
    align(l.upper,m.elbow);align(l.fore,m.hand);align(l.thigh,m.knee);align(l.shin,m.foot);
    l.hand.rotation.set(.19,0,0);l.foot.rotation.set(.35,0,l.s*.11);l.contact.visible=false
   }
   shadow.visible=true;shadow.scale.set(1.05,1+.89*ease(time,.1,.76),1);
   shadow.rotation.y=Math.atan2(y.x,y.z);shadow.material.opacity=.57;
   field.visible=pulse.visible=false;rig.mood(time,0,1)
  }
 }
 // Split the actual body, trim and glass at the jamb. The source is also
 // used by traffic, so originals are restored untouched after the door shuts.
 function hinge(c,side){
  const parent=c.m.coupe?c.m.g.getObjectByName('Coupe'):c.m.g;
  const width=c.d.w*.5/parent.scale.x,L=c.d.L/parent.scale.z;
  const hinge=new G.Group(),saved=[];
  const front=c.d.body?c.d.seatZ+.55:L*.176;
  const back=c.d.body?c.d.seatZ-.82:-L*.165;
  const top=c.d.body?c.d.seatY+1.16:1.105;
  hinge.position.set(side*width*.88,0,front).multiply(parent.scale);
  c.m.g.add(hinge);
  const skin=new G.Group();hinge.add(skin);skin.position.copy(hinge.position).negate();
  skin.scale.copy(parent.scale);
  const planes=[p=>p[0]*side-(width*.65-.22*p[1]),p=>p[1]-.27,p=>top-p[1],p=>p[2]-back,p=>front-p[2]];
  function append(out,poly){
   for(let j=1;j<poly.length-1;j++)for(const v of [poly[0],poly[j],poly[j+1]]){
    out.pos.push(v[0],v[1],v[2]);out.n.push(v[3],v[4],v[5])
   }
  }
  function cut(poly,plane,outer){
   let count=0;
   for(const v of poly)if(plane(v)>=0)count++;
   if(count===poly.length)return poly;
   if(!count){append(outer,poly);return []}
   const keep=[],reject=[];
   let a=poly[poly.length-1],d=plane(a);
   for(const b of poly){
    const e=plane(b);
    if((d<0)!==(e<0)){
     const t=d/(d-e),v=a.map((x,i)=>mix(x,b[i],t));keep.push(v);reject.push(v)
    }
    (e>=0?keep:reject).push(b);a=b;d=e
   }
   append(outer,reject);
   return keep
  }
  const build=({pos,n})=>{
   const g=new G.BufferGeometry();
   g.setAttribute('position',new G.Float32BufferAttribute(pos,3));
   g.setAttribute('normal',new G.Float32BufferAttribute(n,3));return g
  };
  for(const o of parent.children.slice()){
   if(!o.isMesh||!o.visible||o===c.m.glow||o.material.map||!o.geometry.attributes.normal)continue;
   const geo=o.geometry,p=geo.attributes.position,n=geo.attributes.normal,idx=geo.index;
   if(!geo.boundingBox)geo.computeBoundingBox();
   o.updateMatrix();
   const box=geo.boundingBox.clone().applyMatrix4(o.matrix);
   if((side>0?box.max.x:-box.min.x)<.45||box.max.y<.27||box.min.z>front||box.max.z<back)continue;
   const moving={pos:[],n:[]},fixed={pos:[],n:[]};
   const vectors=[],pos=new V(),normal=new V(),norm=new G.Matrix3().getNormalMatrix(o.matrix);
   for(let i=0;i<p.count;i++){
    pos.fromBufferAttribute(p,i).applyMatrix4(o.matrix);
    normal.fromBufferAttribute(n,i).applyMatrix3(norm).normalize();
    vectors.push([pos.x,pos.y,pos.z,normal.x,normal.y,normal.z])
   }
   for(let i=0;i<(idx?idx.count:p.count);i+=3){
    let poly=idx?[vectors[idx.getX(i)],vectors[idx.getX(i+1)],vectors[idx.getX(i+2)]]:vectors.slice(i,i+3);
    for(const plane of planes){poly=cut(poly,plane,fixed);if(poly.length<3)break}
    append(moving,poly)
   }
   if(!moving.pos.length)continue;
   const piece=new G.Mesh(build(moving),o.material),stay=new G.Mesh(build(fixed),o.material);
   for(const m of [piece,stay]){m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow}
   skin.add(piece);parent.add(stay);o.visible=false;saved.push({o,piece,stay})
  }
  const shift=c.d.body?c.d.seatZ:0,lift=c.d.body?c.d.seatY:0;
  const dark=new G.MeshStandardMaterial({color:0x13181e,roughness:.68});
  const liner=(w,h,d,x,y,z)=>{
   const panel=new G.Mesh(new G.BoxGeometry(w,h,d),dark);
   panel.position.set(side*x*width,y,z);skin.add(panel);return panel
  };
  // Fold the trim around the cut edge and form a recessed armrest.
  // Extrude along the sill in the unscaled body mesh coordinates.
  const trim=new G.Shape();
  const outline=[[.678,.28],[.79,.276],[.926,.362],[.979,.513],[.959,.685],
    [.889,.755],[.788,.75],[.742,.698],[.73,.602],[.704,.566],[.7,.378]];
  for(const [i,[x,y]] of outline.entries())trim[i?'lineTo':'moveTo'](side*x*width,y);
  trim.closePath();
  const panel=new G.Mesh(new G.ExtrudeGeometry(trim,{depth:c.d.body?front-back-.02:.334*L,bevelThickness:.009,bevelSize:.005,bevelSegments:2}),dark);
  panel.position.z=c.d.body?back+.01:-.163*L;panel.position.y=lift;skin.add(panel);
  liner(.068,.057,.148*L,.696,.563+lift,.075+shift);
  liner(.061,.033,.057*L,.707,.642+lift,.19+shift);
  const latch=liner(.021,.065,.013,.816,.55+lift,c.d.body?back:-.164*L);
  latch.material=c.m.parts.trim;
  const angle=-side*1.06;
  return {
   move(p){hinge.rotation.y=angle*p},
   grip(inside){skin.updateWorldMatrix(true,false);return skin.localToWorld(new V(side*width*(inside?.708:.974),lift+(inside?.65:.704),shift-L*(inside?.047:.115)))},
   close(){
    for(const {o,piece,stay} of saved){o.visible=!c.m.coupe||parent!==c.m.g;parent.remove(stay);stay.geometry.dispose()}
    c.m.g.remove(hinge);for(const m of skin.children)m.geometry.dispose();dark.dispose()
   }
  }
 }
 // Store the seated joint targets in vehicle space once. During the mount,
 // blend the hips and spine separately, keeping the outside foot planted.
 function capture(r){
  return r.skeleton.bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}))
 }
 function blendJoint(b,target,t){
  b.position.lerp(target.p,t);b.quaternion.slerp(target.q,t)
 }
 // Solve a two-bone reach in the space of the shoulder or hip. Keep the
 // segment lengths fixed and project distant grips onto the reach limit.
 function guide(a,b,c,point,pole,amount){
  if(amount<=.001)return;
  const d=a.parent.worldToLocal(point).sub(a.position);
  const l=b.position.length(),r=c.position.length(),dist=clamp(d.length(),abs(l-r)+.002,l+r-.002);
  d.normalize();
  pole.addScaledVector(d,-pole.dot(d)).normalize();
  const u=(l*l+dist*dist-r*r)/(2*dist);
  const elbow=d.clone().multiplyScalar(u).addScaledVector(pole,Math.sqrt(max(0,l*l-u*u)));
  const upper=new G.Quaternion().setFromUnitVectors(down,elbow.clone().normalize());
  const lower=new G.Quaternion().setFromUnitVectors(down,d.multiplyScalar(dist).sub(elbow).normalize());
  a.quaternion.slerp(upper,amount);
  b.quaternion.slerp(lower.premultiply(upper.invert()),amount)
 }
 // Test both doors before releasing a driver or changing a parking slot.
 // A bumper approach needs a dogleg around the nearest end of the body.
 function approach(a,v,out){
  const d=v.d||CARS[v.model],s=sin(v.h),c=cos(v.h);
  const dx=a.pos.x-v.pos.x,dz=a.pos.z-v.pos.z,lateral=c*dx-s*dz,along=s*dx+c*dz;
  const prefer=out?a.exitSide||1:lateral<0?-1:1;
  const point=(x,z)=>new V(v.pos.x+c*x+s*z,0,v.pos.z-s*x+c*z);
  const probe=new V(),edge=d.w/2+.53;
  function clear(from,to){
   const n=max(1,Math.ceil(from.distanceTo(to)/.16));
   for(let i=1;i<=n;i++)if(a.city.resolve(probe.lerpVectors(from,to,i/n),.35))return false;
   return true
  }
  for(const side of [prefer,-prefer]){
   const stand=point(side*edge,d.type==='bike'?-.32:(d.seatZ||0)-1.045);
   if(a.city.resolve(probe.copy(stand),.38))continue;
   const start=a.pos.clone().setY(0);
   if(out||clear(start,stand))return {side,stand,start,corner:start};
   for(const end of [along<0?-1:1,along<0?1:-1]){
    const corner=point(side*edge,end*max(d.L/2+.44,along*end));
    if(clear(start,corner)&&clear(corner,stand))return {side,stand,start,corner}
   }
  }
  return null
 }
 function board(a,c,out,path=approach(a,c,out)){
  if(!path){toast('Door blocked · Move to a clear side');return}
  const bike=c.d.type==='bike',r=a.avatar,g=r.g,body=c.m.g;
  a.pov=false;a.action=null;a.travel=a.turn=a.sideSpeed=a.lookPitch=a.orbit=0;
  c.v=c.st=c.roll=c.pit=0;sync(c);resetKeys();
  if(a.law.selected)a.law.key('KeyB');
  if(out){setDriver(c,false);resetDriver(c);a.car=null}
  body.updateMatrixWorld(true);
  const localPoint=(x,y,z)=>body.localToWorld(new V(x,y,z));
  const {side,stand,start,corner}=path,first=start.distanceTo(corner);
  const dist=out?0:first+corner.distanceTo(stand);
  const walk=dist/2.92,duration=bike?1.14:1.5;
  const nearYaw=c.h-side*(bike?.42:1.03),initialYaw=a.heading;
  const heading=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
  const into=heading(start,corner),last=heading(corner,stand);
  const original=g.scale.clone(),before=capture(r);
  // The seating solver expects neutral, vehicle-local axes.
  g.rotation.set(0,0,0);
  r.pose(a.pace,0,0,false,false,false,{time:a.time});
  for(const bone of r.skeleton.bones)bone.quaternion.identity();
  r.seated(bike);
  const seated=capture(r),seatScale=g.scale.clone(),anchor=g.position.clone();
  if(c.m.coupe||c.d.body)anchor.add(c.m.driver.position);
  const seat=body.localToWorld(anchor.clone().addScaledVector(new V(0,.946,0),seatScale.y));
  r.skeleton.bones.forEach((b,i)=>blendJoint(b,before[i],1));
  const {root,spine,chest,head,sides,shadow,field,pulse}=r.mounts;
  const initialCam=C.position.clone(),initialAim=C.getWorldDirection(new V()).multiplyScalar(4).add(C.position);
  const startingFov=C.fov;
  const door=bike?null:hinge(c,side);
  let elapsed=0,t=out?1:0,opening=0,camIn=0,done=false;
  function restore(){
   if(done)return;
   done=true;door?.close();g.scale.copy(original);
   r.skeleton.bones.forEach((b,i)=>blendJoint(b,before[i],1));
   r.pose(a.pace,0,0,false,false,false,{time:a.time});
   g.visible=true;a.board=null;
   document.body.classList.remove('boarding')
  }
  function finish(cancel){
   restore();
   if(cancel||out){
    if(!cancel||out||elapsed>=walk){a.pos.copy(stand);a.heading=nearYaw}
    g.position.copy(a.pos);g.position.y+=.049;g.rotation.set(0,a.heading,0);
    setDriver(c,false)
   }else{
    a.pos.copy(c.pos);a.heading=c.h;a.car=c;a.exitSide=side;c.n=1;
    driverColors(c,a.id);setDriver(c,true);g.visible=false
   }
  }
  function frame(dt){
   elapsed+=dt;
   const w=walk?min(1,elapsed/walk):1;
   t=out?1-min(1,elapsed/duration):clamp((elapsed-walk)/duration,0,1);
   camIn=ease(elapsed,0,.32);
   const speed=w<1?dist/walk:0;
   if(w<1)a.pace+=dt*speed*2*PI/1.85;
   const turn=first?ease(w*dist,first-.3,first+.3):1;
   const walkYaw=into+wrap(last-into)*turn;
   const stepYaw=walkYaw+wrap(nearYaw-walkYaw)*ease(w,.55,1);
   const yaw=initialYaw+wrap(stepYaw-initialYaw)*ease(w,0,.29);
   const fold=bike?ease(t,.23,.9):ease(t,.35,.85);
   const duck=bike?sin(PI*ease(t,.08,.89)):sin(PI*ease(t,.21,.84));
   const travel=w*dist;
   const upright=w===1?stand.clone():travel<first?start.clone().lerp(corner,travel/first):
    corner.clone().lerp(stand,(travel-first)/(dist-first));
   // A moving vehicle may have entered the path after the key press.
   if(!out&&elapsed<=walk&&a.city.resolve(upright,.35)){finish(true);return}
   upright.y=.049;
   const lift=bike?sin(PI*ease(t,.18,.9))*.128:0;
   const hip=upright.clone().addScaledVector(new V(0,.946,0),original.y);
   hip.lerp(seat,fold);hip.y+=lift-(bike?0:.119*duck);
   if(!bike){
    const drift=sin(PI*ease(t,.19,.83));
    hip.x+=sin(c.h)*.361*drift;hip.z+=cos(c.h)*.361*drift
   }
   a.heading=(out?nearYaw:yaw)+wrap(c.h-nearYaw)*ease(t,.22,.84);
   a.pos.copy(hip).setY(0);
   g.visible=true;g.scale.copy(original).lerp(seatScale,fold);
   g.position.copy(hip);g.position.y-=.946*g.scale.y;g.rotation.set(0,a.heading,0);
   r.pose(a.pace,speed,0,false,false,false,{time:a.time});
   // Rebuild the standing lengths before each blend. The seat solver
   // extends the shin on a few short riders.
   for(const l of sides)for(const b of [l.shin,l.foot])b.position.copy(before[b.userData.n].p);
   const hips=ease(t,.16,.87),torso=ease(t,.22,.87);
   for(const b of [root,spine,chest,head,r.mounts.neck])blendJoint(b,seated[b.userData.n],b===root?hips:torso);
   const pullDoor=bike?0:ease(t,.01,.13)*(1-ease(t,.27,.48));
   spine.rotation.x+=.345*pullDoor+duck*(bike?.27:.79);chest.rotation.x+=duck*(bike?.09:.24);
   head.rotation.x+=.16*duck;chest.rotation.y+=side*duck*(bike?.18:.37);
   spine.rotation.z-=side*duck*(bike?.27:.36);
   if(w===1){
    for(const l of sides){
     const inner=l.s===-side;
     const leg=bike?(inner?ease(t,.14,.81):ease(t,.61,1)):(inner?ease(t,.26,.69):ease(t,.52,.87));
     for(const b of [l.thigh,l.shin,l.foot])blendJoint(b,seated[b.userData.n],leg);
     if(bike&&inner){
      const arc=sin(PI*leg);
      // Rotate the far thigh out and back over the pillion seat.
      l.thigh.rotation.x+=arc*1.23;l.thigh.rotation.z+=l.s*arc*1.28;
      l.shin.rotation.x+=.44*arc
     }else if(!bike){
      const cross=sin(PI*leg);
      l.thigh.rotation.x-=.51*cross;l.shin.rotation.x+=.46*cross;
      l.thigh.rotation.z+=l.s*.29*cross
     }
     const reach=bike?ease(t,.01,inner?.39:.29):ease(t,.53,.91);
     const pull=bike?0:ease(t,0,.19)*(1-ease(t,.48,.8));
     if(!bike){
      l.upper.rotation.x-=pull*(inner?.52:1.24);
      l.upper.rotation.z+=l.s*pull*(inner?.13:.48);
      l.fore.rotation.x-=pull*(inner?.61:.15)
     }
     for(const b of [l.upper,l.fore,l.hand])blendJoint(b,seated[b.userData.n],reach);
     l.knuckles.rotation.z=-l.s*reach*.96;l.tips.rotation.z=-l.s*reach*1.1;
     l.contact.visible=false
    }
   }
   shadow.visible=t<.12;field.visible=pulse.visible=false;
   const amount=ease(t,.11,.36)*(1-ease(t,.78,1));
   if(door){
    if(AC&&!muted&&opening>.03&&amount<=.03){burst(340,.12,.31);tone(89,.095,'triangle',.2)}
    door.move(amount);opening=amount
   }
   if(w===1&&t>0&&t<1){
    g.updateMatrixWorld(true);
    for(const l of sides){
     const outer=l.s===side;
     const pole=new V(l.s*.88,-1,.14);
     if(bike){
      const grip=body.localToWorld(bikeGrip(l.s).add(new V(0,.036,-.051)));
      guide(l.upper,l.fore,l.hand,grip,pole,ease(t,.09,.34)*(1-ease(t,.82,1)));
      if(outer){
       const at=stand.clone().add(new V(.103*side,.132,.044).applyQuaternion(body.quaternion));
       guide(l.thigh,l.shin,l.foot,at,new V(.32*side,.036,1),ease(t,.03,.21)*(1-ease(t,.56,.81)))
      }
     }else if(outer){
      const shut=ease(t,.64,.8)*(1-ease(t,.91,1));
      guide(l.upper,l.fore,l.hand,door.grip(t>.54),pole,max(pullDoor,shut));
      l.hand.rotation.x-=.52*pullDoor
     }
    }
   }
   if(elapsed>=duration+walk)finish(false)
  }
  function camera(){
   // Ease out from the user's current viewpoint and frame the sill.
   const cam=localPoint(side*(bike?3.05:4.27),bike?1.68:1.8,bike?-2.54:-2.22);
   const aim=localPoint(side*(bike?.14:.47),bike?1.02:.784,-.14);
   if(elapsed<walk){const offset=a.pos.clone().sub(stand);cam.addScaledVector(offset,.73);aim.addScaledVector(offset,.84)}
   if(!out){
    const depart=ease(t,.68,1);
    cam.lerp(localPoint(0,3.4,bike?-6.7:-10),depart);
    aim.lerp(localPoint(0,1,3),depart)
   }else{
    const leave=1-ease(t,0,.28),d=new V(sin(nearYaw),0,cos(nearYaw));
    cam.lerp(stand.clone().addScaledVector(d,-3.36).setY(1.58),leave);
    aim.lerp(stand.clone().add(d).setY(.99),leave)
   }
   C.position.copy(initialCam).lerp(cam,camIn);a.city.camera(a);
   C.lookAt(initialAim.clone().lerp(aim,camIn));
   C.fov=mix(startingFov,mix(49,58,ease(t,.68,1)),camIn);C.updateProjectionMatrix()
  }
  document.body.classList.add('boarding');
  a.board={frame,camera,walk,side,cancel:()=>finish(true),vehicle:c,out};frame(0)
 }
 return {board,approach,knockdown}
})();
