// Xion Cabs. Use the street fleet's near and distant models, with isolated paint.
function finishCityCab(g,source){
 const G=THREE;
 let kit=finishCityCab.kit;
 if(!kit){
  const paint=source.parts.paint.clone();
  paint.color.setHex(0xffb716).convertSRGBToLinear();
  const sign=cv(384,96,(x,w,h)=>{
   x.fillStyle='#ffda56';x.fillRect(0,0,w,h);x.fillStyle='#101923';
   x.textAlign='center';x.font='bold 80px Arial, sans-serif';x.fillText('TAXI',192,79);
   for(const o of [0,336])for(let i=0;i<2;i++)for(let j=0;j<4;j++)if((i+j)%2===0)x.fillRect(o+i*24,j*24,24,24)
  });
  const trim=new G.MeshStandardMaterial({color:0x142435,metalness:.43,roughness:.28});
  const face=new G.MeshBasicMaterial({map:sign,toneMapped:false});
  const lamp=new G.MeshBasicMaterial({color:0xffc740,toneMapped:false});
  const proto=new G.Group();
  function block(w,h,d,x,y,z,m){
   const o=new G.Mesh(new G.BoxGeometry(w,h,d),m);
   o.position.set(x,y,z);proto.add(o)
  }
  block(.93,.07,.32,0,1.514,-.16,trim);
  block(.83,.204,.25,0,1.648,-.16,lamp);
  for(const s of [-1,1]){
   const label=new G.Mesh(new G.PlaneGeometry(.828,.201),face);
   label.rotation.y=s<0?Math.PI:0;label.position.set(0,1.648,-.16+s*.126);proto.add(label);
   block(.022,.076,1.95,s*.958,.53,-.015,trim);
   for(let i=0;i<9;i++)block(.023,.057,.057,s*.959,.60+(i%2)*.057,-.47+i*.057,trim)
  }
  kit=finishCityCab.kit={proto,paint}
 }
 g.traverse(o=>{if(o.isMesh&&o.material===source.parts.paint)o.material=kit.paint});
 g.add(kit.proto.clone());g.name='Xion Cabs · Regent LX';g.userData.taxi=true
}

function createCityCabs({scene,traffic,parked,project,nodes,locate,obstruction,resolve,resolveStatic,spots,business,zone,venues}){
 const G=THREE,V=G.Vector3,{sin,cos,min,max,abs,hypot,round}=Math,rand=mulb(4817);
 const lane=6.08,model=15,fare=m=>30+5*Math.ceil(m/50),money=n=>'₹'+n.toLocaleString('en-IN');
 const metres=m=>m>=1000?(m/1000).toFixed(2)+' km':round(m)+' m';
 const list=$('cabList'),panel=$('cabPanel'),book=$('cabBook'),status=$('cabStatus'),main=$('cabButton');
 const streetCabs=[],departing=[],pool=[];
 let privateHire=false,trip=null,choice=null,sequence=0,nextHUD=0,settled=0;
 const directed=(r,a)=>r.a===a?r:{a,b:r.a,len:r.len,dx:-r.dx,dz:-r.dz,bridge:r.bridge};
 const point=(e,s,k=lane)=>new V(e.a.x+s*e.dx-e.dz*k,0,e.a.z+s*e.dz+e.dx*k);
 const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 const inCity=p=>p.x<=604&&p.z>=-622&&p.x>=-604&&p.z<=588;
 const hazards=new Set(['village','airfield','vipers','wolves']);
 const eligible=p=>p&&inCity(p)&&!hazards.has(p.id);
 // Shortest legal connection between two *oriented* curb segments.
 // A turn at a crossroads is allowed. A U-turn through the median is not.
 function link(start,end){
  const src=start.b,dst=end.a;
  if(src===dst)return [];
  const cost=new Array(nodes.length).fill(Infinity),prev=[],done=[];
  cost[src.k]=0;
  for(;;){
   let u=null;
   for(const n of nodes)if(!done[n.k]&&cost[n.k]<(u?cost[u.k]:Infinity))u=n;
   if(!u)return null;
   if(u===dst)break;
   done[u.k]=true;
   for(const r of u.edges){
    const e=directed(r,u);
    if(u===src&&e.b===start.a||e.b===dst&&u===end.b)continue;
    const d=cost[u.k]+r.len;
    if(d<cost[e.b.k]){cost[e.b.k]=d;prev[e.b.k]=e}
   }
  }
  const mid=[];
  for(let n=dst;n!==src;n=prev[n.k].a)mid.unshift(prev[n.k]);
  return mid
 }
 // Reserve space for the door and a pedestrian between the traffic lane
 // and the sidewalk. Avoid parking bays, lampposts and the signal stop line.
 function curb(e,t,a,pickup=false){
  const base=clamp(t,pickup?38:31,e.len-32);
  for(const d of [0,3,-3,6,-6,9,-9,13,-13,17,-17,22,-22,29,-29,37,-37]){
   const s=base+d;
   if(s<31||s>e.len-32)continue;
   // The bypass retaining walls leave a narrower shoulder under the park.
   const offset=e.a.x===-460&&e.b.x===-460&&abs(e.a.z+s*e.dz-226)<51?10.32:11.93;
   const pos=point(e,s),foot=point(e,s,offset);
   if(resolveStatic(foot,.43)||resolveStatic(point(e,s,min(offset,10.5)),.4))continue;
   if(pickup){
    const x=a.pos.x-pos.x,z=a.pos.z-pos.z;
    if(abs(z*e.dx-x*e.dz)<1.7&&x*e.dx+z*e.dz<3.4&&x*e.dx+z*e.dz> -29)continue
   }
   let blocked=false;
   for(const c of [...a.park,...parked]){
    const x=c.pos.x-pos.x,z=c.pos.z-pos.z;
    if(abs(z*e.dx-x*e.dz)<4.63&&abs(x*e.dx+z*e.dz)<4.75){blocked=true;break}
   }
   if(!blocked)return {e,s,pos,foot}
  }
  return null
 }
 function stops(a,p,pickup){
  const q=project(p);
  if(!q||q.r.country)return [];
  return [curb(q.r,q.t,a,pickup),curb(directed(q.r,q.r.b),q.r.len-q.t,a,pickup)].filter(Boolean)
 }
 function estimate(a,p,origins){
  if(!eligible(p)||distance(a.pos,p)<29)return null;
  let best=null;
  const targets=stops(a,p,false);
  if(p.familyStop)targets.sort((u,v)=>distance(u.foot,p)-distance(v.foot,p)).splice(1);
  for(const from of origins)for(const to of targets){
   const x=from.e,y=to.e;
   let path,length;
   if(x.a===y.a&&x.b===y.b&&to.s>from.s+16){
    path=[x];length=to.s-from.s
   }else{
    const mid=link(x,y);
    if(!mid||x.a===y.b&&x.b===y.a)continue;
    path=[x,...mid,y];length=x.len-from.s+mid.reduce((s,e)=>s+e.len,0)+to.s
   }
   const walk=distance(a.pos,from.foot),after=distance(to.foot,p);
   const score=length+walk*17+after*9;
   if(walk>59||best&&best.score<=score)continue;
   best={path,from,to,score,walk,after,length,price:fare(length),dest:p}
  }
  return best
 }
 function ready(a){
  return a?.city&&!a.car&&!a.held&&!a.flight&&!a.board&&!a.evade&&!a.stun&&!a.y&&!a.law?.detained&&!a.law?.stars&&!a.law?.selected&&!a.action&&!a.drone
 }
 function close(){
  if(panel.open)panel.close();
  if(roam)roam.map=false;
  choice=null;resetKeys()
 }
 function paintRoute(q){
  const c=$('cabPlan'),x=c.getContext('2d'),w=c.width,h=c.height;
  const points=[q.from.pos,...q.path.slice(1).map(e=>e.a),q.to.pos];
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
  const dx=max(...xs)-min(...xs),dz=max(...zs)-min(...zs);
  const scale=min((w-72)/max(dx,120),(h-54)/max(dz,60));
  const u=p=>w/2+(p.x-min(...xs)-dx*.5)*scale,v=p=>h/2+(p.z-min(...zs)-dz*.5)*scale;
  x.fillStyle='#14242e';x.fillRect(0,0,w,h);
  x.fillStyle='#174359';x.fillRect(0,v({z:-284}),w,102*scale);
  x.lineCap='round';x.lineJoin='round';
  for(const pass of [0,1]){
   x.beginPath();x.strokeStyle=pass?'#425766':'#101b26';x.lineWidth=pass?8:13;
   for(const n of nodes)for(const e of n.edges)if(e.a===n){
    x.moveTo(u(n),v(n));x.lineTo(u(e.b),v(e.b))
   }
   x.stroke()
  }
  x.beginPath();x.moveTo(u(points[0]),v(points[0]));
  for(const p of points.slice(1))x.lineTo(u(p),v(p));
  x.strokeStyle='#ffc741';x.lineWidth=7;x.stroke();
  for(const p of [points[0],points.at(-1)]){
   x.beginPath();x.arc(u(p),v(p),11,0,Math.PI*2);x.fillStyle=p===points[0]?'#86e8ff':'#ffcb48';x.fill();
   x.strokeStyle='#0b1420';x.lineWidth=4;x.stroke()
  }
 }
 function open(driver=false){
  const a=roam;
  if(!a?.city||a.map||trip)return;
  privateHire=driver===true;
  if(!ready(a))return toast(a.law?.stars?'Lose the police before booking a cab':'Stand on foot with your weapon put away');
  if(a.freeze||a.ult||a.law?.stopped)return toast('Resume city time to call a cab');
  if(venues.inside||!inCity(a.pos))return toast('Walk outside to a street in Xion City');
  const origins=stops(a,a.pos,true);
  const places=spots.slice();
  if(eligible(a.dest)&&!places.includes(a.dest))places.push(a.dest);
  const quotes=places.map(p=>estimate(a,p,origins)).filter(Boolean).sort((q,r)=>q.length-r.length);
  if(!quotes.length)return toast('Move closer to a clear city street for pickup');
  releaseLook();resetKeys();business.save();a.map=true;
  const balance=business.available(a.id);
  $('cabHeading').textContent=privateHire?'CHARLIE  /  PRIVATE DRIVER':'XION CABS';
  $('cabPayment').textContent=privateHire?'Your driver · No fare charged':'Pay on arrival with cash, then Xion Bank.';
  if(privateHire)for(const q of quotes)q.price=0;
  $('cabWallet').textContent=money(balance)+' available';
  $('cabLocation').textContent=privateHire?'Personal pickup · Regent LX':zone(a.pos)+'  ·  '+streetCabs.filter(v=>v.placed).length+' city cabs on duty';
  list.replaceChildren();
  let selected=null;
  for(const q of quotes){
   const b=document.createElement('button'),name=document.createElement('span'),cost=document.createElement('b');
   name.textContent=q.dest.title;cost.textContent=privateHire?metres(q.length):money(q.price);
   b.append(name,cost);list.append(b);
   b.onclick=()=>{
    selected?.setAttribute('aria-pressed','false');selected=b;b.setAttribute('aria-pressed','true');
    choice=q;paintRoute(q);
    $('cabTo').textContent=q.dest.title;
    $('cabDetail').textContent=metres(q.length)+' drive · '+metres(q.walk)+' to pickup · '+metres(q.after)+' from drop-off';
    book.disabled=q.price>balance;
    book.textContent=privateHire?'Ask Charlie to pick me up':book.disabled?'Need '+money(q.price-balance)+' more':'Book cab  ·  '+money(q.price)
   };
   if(!selected||q.dest===a.dest)b.onclick()
  }
  panel.showModal();list.scrollTop=0;
  selected?.scrollIntoView?.({block:'nearest'})
 }
 panel.oncancel=e=>{e.preventDefault();close()};
 panel.onkeydown=e=>e.stopPropagation();
 $('cabClose').onclick=close;main.onclick=open;
 function cabCar(path,s){
  return {model,kind:0,cab:true,path,seg:0,s,offset:lane,v:6,limit:17,urgency:1,alarm:0,stopUntil:0,damage:0,pitch:0,lean:0,pos:new V(),placed:true}
 }
 function dispatch(){
  const a=roam,q=choice;
  if(!q||!panel.open||trip||!ready(a)||business.available(a.id)<q.price)return;
  const v=cabCar(q.path,0);
  let clear=false;
  for(let behind=min(58,q.from.s-13);behind>=9;behind-=3){
   v.s=q.from.s-behind;locate(v);
   if(!obstruction(v,a)&&distance(v.pos,a.pos)>5){clear=true;break}
  }
  if(!clear){$('cabDetail').textContent='Pickup lane blocked · Try another stop or move along the street';return}
  close();v.chauffeur=privateHire;pin.material.map=privateHire?driverTag:tag;traffic.push(v);
  trip={...q,v,id:a.id,phase:'coming',delay:0,wait:0,code:++sequence+210,approach:q.from.s-v.s,angle:v.h};
  v.cabStop={seg:0,s:q.from.s};a.navTime=-1;nextHUD=0;
  updateHUD(a);toast(v.chauffeur?'Charlie is on his way · Meet him at the gold marker':'Cab '+trip.code+' dispatched · Meet it at the gold marker')
 }
 book.onclick=dispatch;

 const ring=new G.Mesh(new G.RingGeometry(1.04,1.23,48).rotateX(-Math.PI/2),
  new G.MeshBasicMaterial({color:0xffc442,transparent:true,opacity:.88,depthWrite:false}));
 const tag=cv(320,88,(x,w,h)=>{
  x.fillStyle='#ffca41';x.fillRect(0,0,w,h);x.fillStyle='#0e1922';x.font='900 47px sans-serif';x.textAlign='center';x.fillText('YOUR CAB',160,61)
 });
 const driverTag=cv(320,88,(x,w,h)=>{
  x.fillStyle='#80f1d0';x.fillRect(0,0,w,h);x.fillStyle='#0e1922';
  x.font='900 47px Arial,sans-serif';x.textAlign='center';x.fillText('CHARLIE',160,61)
 });
 const pin=new G.Sprite(new G.SpriteMaterial({map:tag,depthWrite:false}));
 ring.visible=pin.visible=false;scene.add(ring,pin);
 const atStop=v=>v.cabStop&&v.seg===v.cabStop.seg&&v.cabStop.s-v.s<.10&&v.v<.35;
 const riding=()=>trip?.phase==='ride';
 function seat(rig,child=false){
  const g=rig.g,size=g.scale.clone(),joints=rig.skeleton.bones.map(b=>[b,b.position.clone(),b.quaternion.clone()]);
  g.rotation.set(0,0,0);g.position.set(0,0,0);
  rig.pose(0,0,0,false,false,false,{time:0});
  for(const [b] of joints)b.quaternion.identity();
  rig.seated(false);
  if(child)g.scale.copy(size).multiplyScalar(.74);
  // Passengers rest their hands on their lap, clear of the front seat.
  for(const {s,upper,fore,hand} of rig.mounts.sides){
   upper.rotation.set(-.38,0,.08*s);
   fore.rotation.set(-1.09,-s*.25,0);fore.position.y=-.313;
   hand.rotation.set(-.11,0,0);hand.position.y=-.26
  }
  // Back seat, behind the driver's opposite shoulder.
  const y=child?.253:g.position.y+.277;
  return {
   sync(v){
    const c=cos(v.h),s=sin(v.h);
    g.rotation.set(0,v.h,0);g.position.set(v.pos.x-.37*c-.72*s,y+v.pos.y,v.pos.z+.37*s-.72*c)
   },
   restore(){
    g.scale.copy(size);
    for(const [b,p,q] of joints){b.position.copy(p);b.quaternion.copy(q)}
    rig.pose(0,0,0,false,false,false,{time:0})
   }
  }
 }
 function passengerCamera(){
  if(!riding())return;
  const v=trip.v,h=trip.angle,dx=sin(h),dz=cos(h),wide=trip.walk?0:clamp(trip.chase,0,1);
  const range=7.58+.97*wide;
  C.position.set(v.pos.x-dx*range,2.48+.95*wide,v.pos.z-dz*range);
  roam.city.camera(roam);
  C.lookAt(v.pos.x+dx*(5.04*wide-1.44),1.06,v.pos.z+dz*(5.04*wide-1.44));
  if(C.fov!==55){C.fov=55;C.updateProjectionMatrix()}
 }
 function enter(){
  const a=roam;
  if(!trip||trip.phase!=='waiting'||a.map)return false;
  if(distance(a.pos,trip.v.pos)>7.4)return false;
  if(!ready(a)||a.freeze||a.ult||a.law?.stopped){toast('Stand still with your weapon put away');return true}
  if(a.id!==trip.id||business.available(a.id)<trip.price){cancel('Cab cancelled · Check your balance');return true}
  resetKeys();releaseLook();
  a.orbit=a.lookPitch=a.travel=a.turn=a.sideSpeed=a.vy=a.y=0;a.pov=false;
  const t=trip,v=t.v;
  t.phase='ride';t.delay=0;t.chase=0;
  if(!doorWalk(a,t,false))takeSeat(a,t);
  a.board={cab:true,frame(){},camera:passengerCamera,cancel:()=>cancel('Ride interrupted · No charge')};
  document.body.classList.add('boarding','inCab');
  if(!t.walk)sync(a,0);updateHUD(a);a.navTime=-1;
  return true
 }
 // Animate the short walk between the rear passenger door and the curb.
 // If the player approaches from the other side, never animate through a car.
 function doorWalk(a,t,out){
  const v=t.v,door=point(v.path[v.seg],v.s-.68,7.65);
  const p=out?door:a.pos.clone(),q=out?t.to.foot:door;
  const length=distance(p,q);
  if(length<.22)return false;
  const probe=new V();
  for(let i=0;i<=Math.ceil(length/.3);i++){
   probe.lerpVectors(p,q,Math.min(1,i*.3/length));
   if(resolve(probe,.31))return false
  }
  if(t.seat){t.seat.restore();t.seat=null}
  t.walk={p,q,out,length,time:0,span:length/2.64+.26,heading:Math.atan2(q.x-p.x,q.z-p.z)};
  t.angle=v.h+1.15;v.v=0;
  return true
 }
 function takeSeat(a,t){
  t.seat=seat(a.avatar);t.v.cabStop={seg:t.v.path.length-1,s:t.to.s}
 }
 function walkFrame(a,t,dt){
  const w=t.walk;
  w.time+=dt;
  const f=clamp((w.time-(w.out?.26:0))/(w.span-.26),0,1);
  const lean=w.out?max(0,1-w.time/.26):max(0,1-(w.span-w.time)/.26);
  a.pos.lerpVectors(w.p,w.q,f);a.heading=w.heading;
  const rig=a.avatar;
  rig.g.position.copy(a.pos).setY(.049);rig.g.rotation.y=a.heading;
  rig.pose(f*w.length*3.85,f>0&&f<1?2.64:0,0,false,false,false,{time:a.time,crouch:lean*.6});
  if(w.time>=w.span){
   t.walk=null;
   if(w.out)return finish();
   takeSeat(a,t);sync(a,0)
  }
 }
 function sync(a,dt){
  const t=trip,v=t.v;
  t.chase+=dt*1.7;
  a.pos.copy(v.pos).setY(0);a.heading=v.h;
  t.angle+=wrap(v.h-t.angle)*(1-Math.exp(-7.5*dt));
  t.seat.sync(v)
 }
 function remaining(t){
  const v=t.v;
  let d=t.to.s-v.s;
  for(let j=v.seg;j<v.path.length-1;j++)d+=v.path[j].len;
  return max(0,d)
 }
 function setFoot(a,t,stop){
  t.seat?.restore();a.board=null;document.body.classList.remove('boarding','inCab');
  const v=t.v,at=stop?.foot||point(v.path[v.seg],v.s,11.9);
  a.pos.copy(at);a.heading=v.h-Math.PI*.5;
  if(stop)a.heading=Math.atan2(t.dest.x-at.x,t.dest.z-at.z);
  resolve(a.pos,.38);a.pos.y=0;
  a.avatar.g.position.copy(a.pos).setY(.049);a.avatar.g.rotation.set(0,a.heading,0);a.avatar.g.visible=true;
  a.footView=null;resetKeys()
 }
 function remove(v){
  const i=traffic.indexOf(v);if(i>=0)traffic.splice(i,1);v.placed=false
 }
 function release(a,v){
  // Give the driver a valid exit circuit. In particular, never wrap
  // from the destination directly to the original pickup street.
  const e=v.path[v.seg],loop=link(e,e);
  if(!loop){remove(v);return}
  v.path=[e,...loop];v.seg=0;v.cabStop=null;v.entry=null;v.since=null;
  v.stopUntil=a.worldT+1.75;departing.push(v)
 }
 function clearTrip(){
  trip=null;ring.visible=pin.visible=false;
  status.classList.add('hide');document.body.classList.remove('cabActive');
  nextHUD=0
 }
 function cancel(reason='Cab cancelled · No charge'){
  if(!trip)return;
  const a=roam,t=trip;
  if(riding())setFoot(a,t);
  clearTrip();release(a,t.v);
  if(reason)toast(reason)
 }
 function finish(skip=false){
  if(!riding())return;
  const a=roam,t=trip,v=t.v;
  if(skip){
   // A requested time skip still checks the drop lane. No vehicle may
   // be inserted on top of existing traffic or a parked vehicle.
   const probe=cabCar([t.to.e],t.to.s);
   let free=false;
   for(const offset of [0,7,-7,14,-14,21,-21,28,-28]){
    probe.s=t.to.s+offset;
    if(probe.s<25||probe.s>t.to.e.len-28)continue;
    locate(probe);
    if(obstruction(probe,a,traffic.filter(u=>u!==v)))continue;
    v.seg=v.path.length-1;v.s=probe.s;v.v=0;locate(v);free=true;break
   }
   if(!free)remove(v)
  }
  setFoot(a,t,t.to);clearTrip();
  if(v.placed)release(a,v);
  if(v.chauffeur){a.navTime=-1;toast('Charlie · We’re here. No fare.');return}
  const paid=business.payCab(t.id,t.price,t.dest.title);
  a.navTime=-1;
  toast(paid?t.dest.title+' · Paid '+money(t.price)+' · '+money(business.available(t.id))+' left':'Cab payment failed · Check your balance')
 }
 function updateHUD(a){
  const t=trip;
  main.classList.toggle('hide',!!t||!!a.car||!!a.flight||!!a.board||!!a.law?.selected);
  if(!t)return;
  document.body.classList.add('cabActive');status.classList.remove('hide');
  const on=riding(),here=t.phase==='waiting',near=here&&distance(a.pos,t.v.pos)<=7.4;
  $('cabName').textContent=on?t.dest.title+' · '+(t.v.chauffeur?'Charlie':money(t.price)):(t.v.chauffeur?'Charlie':'Cab '+t.code)+'  ·  '+(here?'At pickup':metres(max(0,t.from.s-t.v.s))+' away');
  $('cabNote').textContent=t.walk?(t.walk.out?'Arriving at the curb':t.v.chauffeur?'Joining Charlie':'Boarding cab '+t.code):on?metres(remaining(t))+' left · '+round(t.v.v*3.6)+' km/h':
   near?'Ready to board':metres(distance(a.pos,t.from.foot))+' to the gold pickup ring';
  $('cabAction').textContent=on?t.v.chauffeur?'Skip drive':'Skip drive · Pay '+money(t.price):'E · Board';
  $('cabAction').classList.toggle('hide',!near&&!on);
  $('cabCancel').classList.toggle('hide',on);
  $('cabMeter').style.width=100*(on?clamp(1-remaining(t)/t.length,0,1):here?1:clamp(1-(t.from.s-t.v.s)/t.approach,0,1))+'%';
  nextHUD=a.time+.13
 }
 $('cabCancel').onclick=()=>{if(!riding())cancel()};
 $('cabAction').onclick=()=>riding()?finish(true):enter();
 function draw(a,x,u,v,size){
  if(!trip)return;
  const t=trip,on=riding(),car=t.v;
  x.save();
  const dot=(p,r,c)=>{
   x.fillStyle=c;x.beginPath();x.arc(u(p),v(p),r,0,2*Math.PI);x.fill()
  };
  const p=on?t.to.foot:t.from.foot;
  x.lineCap='round';x.lineJoin='round';x.strokeStyle='#ffc13d';x.lineWidth=6;
  x.beginPath();x.moveTo(u(a.pos),v(a.pos));
  if(on)for(let i=car.seg+1;i<car.path.length;i++){
   const n=car.path[i].a;x.lineTo(u(n),v(n))
  }
  x.lineTo(u(p),v(p));x.stroke();
  dot(p,size*.98,'#101920');dot(p,size*.76,'#ffc13d');dot(p,size*.36,'#111d25');
  if(!on){dot(car.pos,size*.72,'#fff');dot(car.pos,size*.55,'#ffb71a')}
  x.restore()
 }

 // Convert a portion of the original traffic pool, retaining its vehicle
 // budget, intersection reservations and collision footprints.
 for(let i=5;i<traffic.length;i+=low?4:5){
  const v=traffic[i];
  Object.assign(v,{cab:true,kind:0,offset:lane,model});streetCabs.push(v)
 }
 function nextStop(a,v,startSeg,minS){
  for(let j=0;j<v.path.length;j++){
   const seg=(startSeg+j)%v.path.length,e=v.path[seg];
   if(e.bridge)continue;
   const p=curb(e,e.len*(.32+.36*rand()),a);
   if(p&&(j!==0||p.s>minS))return {...p,seg}
  }
 }
 function request(a,v,first=false){
  const from=first?curb(v.path[v.seg],79,a):null;
  if(from)from.seg=v.seg;
  const pickup=from||nextStop(a,v,v.seg,v.s+27);
  if(!pickup){v.job=null;v.cabStop=null;return}
  const dest=nextStop(a,v,(pickup.seg+1+(rand()*min(3,v.path.length-2)|0))%v.path.length,0);
  if(!dest||dest.seg===pickup.seg){v.job=null;v.cabStop=null;return}
  let length=dest.s-pickup.s;
  for(let j=pickup.seg;j!==dest.seg;j=(j+1)%v.path.length)length+=v.path[j].len;
  v.job={pickup,dest,id:++sequence,phase:'hail',clock:0,price:fare(length)};
  v.cabStop=pickup
 }
 function prepare(){
  const v=streetCabs[0];
  if(!v)return;
  const i=v.path.findIndex(e=>e.a.x===0&&e.a.z===0&&e.b.x===0&&e.b.z===154);
  if(i>=0){v.seg=i;v.s=35}
 }
 function start(a){
  settled=0;nextHUD=0;
  for(const [i,v] of streetCabs.entries())request(a,v,i===0&&v.s<65);
  updateHUD(a)
 }
 function releaseRig(slot){
  if(slot.sitting){slot.sitting.restore();slot.sitting=null}
  slot.rig.g.visible=false;slot.job=null
 }
 function actor(job){
  let slot=pool.find(k=>k.job===job);
  if(!slot){
   slot=pool.find(k=>!k.job);
   if(!slot&&pool.length<(low?3:mobileMode?4:7)){
    const i=pool.length;
    const rig=XionCrew.resident([1,0,3,2][i%4],i+1,[[0x1f887d,0xab6645,0x376692,0xb63753,0x546045,0xd19c60,0x514067][i],0xe0bc81,0x242e41]);
    scene.add(rig.g);pool.push(slot={rig})
   }
   if(!slot)return;
   slot.job=job
  }
  slot.used=true;return slot
 }
 function renderCustomer(a,v,j){
  const {pickup,dest,phase,clock}=j;
  const onboard=phase==='aboard',out=phase==='leaving';
  const stop=out?dest:pickup,p=onboard?v.pos:stop.foot;
  if(distance(a.pos,p)>(onboard?mobileMode?18:32:mobileMode?44:70))return;
  const slot=actor(j);
  if(!slot)return;
  const {rig}=slot,g=rig.g;g.visible=true;
  if(onboard){
   slot.sitting??=seat(rig);slot.sitting.sync(v);return
  }
  if(slot.sitting){slot.sitting.restore();slot.sitting=null}
  const e=stop.e,across=Math.atan2(-e.dz,e.dx),along=Math.atan2(e.dx,e.dz);
  const walking=phase==='boarding'||out;
  const progress=clamp(clock/2.18,0,1),side=out?progress:phase==='boarding'?1-progress:1;
  const extra=out?max(0,clock-2.18)*1.47:0;
  const pos=point(e,stop.s-.66+extra,7.49+(lane+distance(stop.pos,stop.foot)-7.49)*side);
  resolveStatic(pos,.32);
  g.position.copy(pos).setY(.049);
  g.rotation.y=out?extra>0?along:across:across+Math.PI;
  rig.pose(clock*7,walking?1.9:0,0,false,false,false,{time:a.worldT+j.id,crouch:walking?max(0,1-side*5)*.48:0});
  if(!walking&&distance(v.pos,pos)<36){
   const arm=rig.mounts.sides[1];
   arm.upper.rotation.z=arm.s*(2.26+.19*sin(clock*5));
   arm.fore.rotation.x=-.52
  }
 }
 function residents(a,dt){
  for(const slot of pool)slot.used=false;
  for(const v of streetCabs){
   if(!v.placed)continue;
   const j=v.job;
   if(!j){if(dt)request(a,v);continue}
   if(dt){
    j.clock+=dt;
    if(j.phase==='hail'&&atStop(v)){
     j.phase='boarding';j.clock=0
    }else if(j.phase==='boarding'&&j.clock>=2.28){
     j.phase='aboard';j.clock=0;v.cabStop=j.dest
    }else if(j.phase==='aboard'&&atStop(v)){
     j.phase='leaving';j.clock=0;v.cabEarnings=(v.cabEarnings||0)+j.price;settled++
    }else if(j.phase==='leaving'){
     if(j.clock>2.32)v.cabStop=null;
     if(j.clock>8.2){request(a,v);continue}
    }
   }
   renderCustomer(a,v,j)
  }
  for(const slot of pool)if(!slot.used&&slot.job)releaseRig(slot);
  for(let i=departing.length-1;i>=0;i--)if(distance(a.pos,departing[i].pos)>102){
   remove(departing[i]);departing.splice(i,1)
  }
 }
  // A household member reserves a separate car. Personal and public
 // bookings share lanes and signals but never share a wallet or trip.
 const relatives=new Map();
 function familyRide(a,person,origin,target){
  if(relatives.has(person))return null;
  const proxy={pos:origin,park:a.park};
  const starts=stops(proxy,origin,false).sort((x,y)=>distance(origin,x.foot)-distance(origin,y.foot));
  const q=estimate(proxy,{...target,familyStop:true},starts.slice(0,1));
  if(!q)return null;
  const v=cabCar(q.path,0);
  for(let d=min(42,q.from.s-13);d>=9;d-=3){
   v.s=q.from.s-d;locate(v);
   if(obstruction(v,a)||distance(a.pos,v.pos)<4)continue;
   v.cabStop={seg:0,s:q.from.s};traffic.push(v);
   const ride={...q,v,stage:'pickup',position:origin.clone(),wait:0,progress:0,stuck:0};
   relatives.set(person,ride);return ride
  }
  return null
 }
 function familyTick(a,dt){
  for(const [p,r] of relatives){
   const {v,from,to}=r,g=p.g;
   const walking=(goal,speed)=>{
    const h=distance(r.position,goal);
    if(h<.035)return true;
    const d=min(h,dt*speed);
    g.rotation.set(0,Math.atan2(goal.x-r.position.x,goal.z-r.position.z),0);
    r.position.lerp(goal,d/h);
    g.position.copy(r.position).setY(.049);p.pace+=d*4;
    if(g.visible)p.rig.pose(p.pace,speed,0,false,false,false,{time:a.worldT});
    return false
   };
   g.visible=distance(a.pos,r.position)<(mobileMode?48:94);
   if(!dt)continue;
   r.stuck=v.v<.18&&!atStop(v)?r.stuck+dt:0;
   if(r.stuck>36&&distance(a.pos,r.position)>110){
    // Recover off camera only, never drive through an obstruction.
    r.seat?.restore();remove(v);relatives.delete(p);
    r.position.copy(to.foot);r.stage='done';g.visible=false;continue
   }
   if(r.stage==='pickup'){
    if(walking(from.foot,1.83)&&atStop(v))r.stage='boarding'
   }else if(r.stage==='boarding'){
    if(walking(point(from.e,v.s-.65,7.57),1.95)){
     r.seat=seat(p.rig,p.id===1);r.seat.sync(v);r.stage='riding';
     v.cabStop={seg:v.path.length-1,s:to.s}
    }
   }else if(r.stage==='riding'){
    r.position.copy(v.pos);r.seat.sync(v);
    if(atStop(v)){
     r.seat.restore();r.seat=null;r.stage='leaving';
     r.position.copy(point(to.e,to.s-.65,7.57))
    }
   }else if(walking(to.foot,1.93)){
    release(a,v);r.stage='done';relatives.delete(p)
   }
  }
 }
 function clearRelatives(){
  for(const r of relatives.values()){r.seat?.restore();remove(r.v)}
  relatives.clear()
 }

 function tick(a,dt){
  familyTick(a,dt);residents(a,dt);
  const t=trip;
  if(!t){if(a.time>=nextHUD){updateHUD(a);nextHUD=a.time+.2}return}
  const v=t.v;
  if(riding()){
   ring.visible=pin.visible=false;
   if(t.walk){walkFrame(a,t,dt);return}
   sync(a,dt);
   if(atStop(v)){
    if(!doorWalk(a,t,true))finish();
    else updateHUD(a);
    return
   }
   t.delay=v.v<.25?t.delay+dt:0;
   if(t.delay>20&&t.delay-dt<=20)toast('Heavy traffic · Press Space or tap Skip drive to finish')
  }else{
   if(a.id!==t.id||a.car||a.board||a.law?.detained||a.law?.stars||a.flight||distance(a.pos,t.from.foot)>98)return cancel();
   if(t.phase==='coming'){
    t.delay=v.v<.4?t.delay+dt:0;
    if(atStop(v)||t.delay>3.3){
     // If someone is standing in the way, let them board where we stopped.
     if(!atStop(v)){
      const e=v.path[v.seg];
      t.from={e,s:v.s,foot:point(e,v.s,11.93),pos:v.pos.clone()};
      v.cabStop={seg:v.seg,s:v.s};v.v=0
     }
     t.phase='waiting';nextHUD=0;
     toast(v.chauffeur?'Charlie is here · Press E to join him':'Your cab is here · Approach and press E')
    }
   }else if((t.wait+=dt)>80)return cancel('Cab left · No charge');
   ring.visible=pin.visible=true;
   ring.position.copy(t.from.foot).setY(.106);
   pin.position.copy(v.pos).setY(3.03+sin(a.time*3)*.1);
   const z=clamp(distance(a.pos,v.pos)*.116,2.18,7.6);pin.scale.set(z,z*.275,1)
  }
  if(a.time>=nextHUD)updateHUD(a)
 }
 function reset(){
  clearRelatives();if(trip){if(riding())trip.seat?.restore();remove(trip.v);clearTrip()}
  for(const v of departing)remove(v);departing.length=0;
  for(const slot of pool)releaseRig(slot);
  for(const v of streetCabs)v.job=v.cabStop=null;
  if(panel.open)close();main.classList.add('hide');
  document.body.classList.remove('boarding','inCab','cabActive')
 }
 function key(k){
  if(k==='KeyT'&&!roam.law?.selected){
   if(!trip)open();else if(!riding())cancel();
   return true
  }
  if(k==='Space'&&riding()){finish(true);return true}
  return false
 }
 return {start,prepare,reset,open,enter,key,draw,tick,familyRide,get privateCar(){return trip?.v.chauffeur?trip.v:departing.find(v=>v.chauffeur)},get active(){return !!trip},get riding(){return riding()},
  get nearby(){return trip?.phase==='waiting'&&distance(roam.pos,trip.v.pos)<=7.4}}
}
