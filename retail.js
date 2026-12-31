// Xion City shopping. Catalogue IDs are saved per hero in the city bank account.
const XionRetail=(()=>{
 const G=THREE,pi=Math.PI,{sin,cos,hypot,abs,min,max}=Math;
 const money=n=>'₹'+n.toLocaleString('en-IN'),hex=n=>'#'+n.toString(16).padStart(6,'0');
 const cuts={moto:'Moto jackets',varsity:'Varsity',field:'Utility',summer:'Short sleeves',hood:'Hoodies'};
 // Coat, trim, trousers, inner layer and shoes.
 const colours={
  moto:[['After Hours',0x171d24,0xb14540,0x25262b,0xd5d6d1,0x151617],['Gulf Blue',0x28567b,0xf5c082,0x252839,0x141717,0xe5e5e2],['Café Racer',0x80422c,0xe0ac76,0x343234,0xf7ebd1,0x592c18],['Glacier',0xe7e4d9,0x324555,0x152434,0x373b44,0xdbd5cd]],
  varsity:[['East Quay',0x15463b,0xf6e6cd,0x222b36,0xc6e1d9,0xe9e3d6],['Oxford',0x8e2631,0xe6c494,0x253f55,0xf3efe3,0x162636],['Night League',0x191c24,0x53617a,0x282b37,0xb5bdcd,0x25242c],['Indigo Club',0x222b6c,0xe8e1db,0x585d6a,0xf4b047,0xe2d8ce]],
  field:[['Trail Guide',0x575d3a,0x31392e,0xb29665,0x1c2019,0x674026],['Slate',0x4a5963,0x1a2530,0x242931,0xd1dbd5,0x191b20],['Dune',0xb99b72,0x695844,0x514639,0xf4edda,0x69422e],['Signal',0xcf6128,0x413935,0x383a3b,0x152535,0x17191d]],
  summer:[['Sea Glass',0x39978d,0xe4dfce,0xc5b493,0xf4eee2,0xedeadb],['Rosewood',0x983647,0xf7b472,0x454651,0xffecce,0xa68462],['Saffron',0xdf9b36,0x394c59,0x233351,0xeae3d4,0xe5dfcd],['Cloud',0xb7ccdf,0x285065,0x454f5e,0x213039,0xf3f0eb]],
  hood:[['Concrete',0x787e88,0xf0eaec,0x303037,0x32343c,0xf2f1e8],['Lilac',0x917ab9,0xeadbe8,0x252537,0xdad3d7,0xe0d9ed],['Ember',0xb73427,0x241f20,0x1d232c,0x231d1c,0x18171d],['Deep Sea',0x264a69,0x80bac2,0x222533,0x96bdc4,0xaba9a5]]
 };
 const apparel=Object.entries(colours).flatMap(([cut,rows],k)=>rows.map(([name,...palette],i)=>({
  key:cut+'-'+i,cut,name,palette,group:cuts[cut],price:[1650,1050,1450,450,850][k]+i*100
 })));
 const original={key:'original',name:'Original outfit',group:'Essentials',price:0};
 // The free cuts stay outside the revolving shop stock and its SKU indices.
 const suits=[
  ['Midnight navy',0x303c4c,0x852b36,0x2a3341,0xf4f3ee,0x2c211e],
  ['Charcoal',0x393a3e,0x161921,0x34363a,0xf1f3f6,0x201e1e],
  ['Ivory dinner jacket',0xddd2bd,0x241f1a,0x2e2d30,0xfffcfa,0x211f1e]
 ].map(([name,...palette],i)=>({key:'tailored-'+i,cut:'tailored',name,palette,group:'Suits',price:0}));
 const prices=[79000,86500,125000,49500,29600,61500,2900,185000,29000,39500,1450,51500,41750,33000,54000,21700,37500,27900,34900];
 function stock(){
  return factory.map((d,i)=>({key:'ride-'+i,i,name:d.n,bike:d.type==='bike',group:vehicleClass(d),
   price:prices[i]??50000,palette:[CARS[i].col]}))
 }
 const store=id=>id==='threads'||id==='motors';
 function account(p){
  if(!Array.isArray(p.owned))p.owned=[];
  return p
 }
 const owns=(p,row)=>row===original||suits.includes(row)||p.owned.includes(row.key);
 const equipped=p=>p.outfit===original.key?original:suits.find(r=>r.key===p.outfit)||
  apparel.find(row=>row.key===p.outfit&&owns(p,row))||original;
 const slot=row=>row.i==null?'outfit':row.bike?'bike':'car';
 function wear(id,row){
  if(!row.palette)row=XionStreetWear.outfit(id);
  return XionCrew.create(id,false,false,row.palette,0,row.cut)
 }
 function dress(a,row){
  const next=wear(a.id,row),old=a.avatar;
  next.g.position.copy(old.g.position);next.g.quaternion.copy(old.g.quaternion);
  next.g.visible=old.g.visible;next.pose(a.pace,0,0,false,false,false,{time:a.time});
  a.city.scene.add(next.g);a.avatar=next;releaseModel(old)
 }
 // Only use the marked apron, outside the pedestrian entrance and the traffic
 // lanes. Test every part of the footprint before charging for the purchase.
 function delivery(a,row){
  const shop=a.city.venues.buildings.find(b=>b.spot.id==='motors');
  const ride=all[row.i],old=a.park.find(c=>(c.d.type==='bike')===row.bike);
  const h=shop.s>0?0:pi,d=ride.d,r=d.w*.5+.14,probe={d,h,pos:new G.Vector3()};
  const others={park:a.park.filter(c=>c!==old),law:a.law};
  const p=new G.Vector3();
  for(const offset of [0,1,2]){
   const x=shop.x+shop.s*(row.bike?1:-1)*(6+offset*13),z=shop.edge+shop.s*4;
   probe.pos.set(x,0,z);
   if(a.city.obstruction(probe,others))continue;
   let free=true;
   for(const f of [-1,0,1]){
    p.set(x,0,z+f*max(0,d.L*.5-r));
    if(a.city.resolve(p,r,0,true)){free=false;break}
   }
   if(free)return {x,z,h,ride,old,metres:6+offset*13}
  }
 }
 function transact(a,p,row,shop){
  const owned=owns(p,row),price=owned?0:row.price;
  let receipt='Wearing '+row.name;
  if(!owned&&!shop)return 'Visit the store to purchase this item.';
  if(a.car||a.board||a.held||a.flying.length)return 'Park and put down any lifted vehicles first.';
  if(p.cash+p.bank<price)return 'You need another '+money(price-p.cash-p.bank)+'.';
  if(row.i!=null){
   if(!shop)return 'Collect vehicles at Xion Motors.';
   if(a.traffic.some(c=>c.fall))return 'Wait for the fallen rider to recover.';
   const bay=delivery(a,row);
   if(!bay)return 'The delivery bays are occupied. Clear a space and try again.';
   changeCityRide(a,bay);
   receipt=row.name+' · Exit and turn '+(row.bike?'left':'right')+' for '+bay.metres+' m. Press E to enter.'
  }else dress(a,row);
  if(!owned){
   const cash=min(price,p.cash);p.cash-=cash;p.bank-=price-cash;
   p.owned.push(row.key);
   p.log.unshift(row.name+'  −'+money(price));p.log.length=min(10,p.log.length)
  }
  p[slot(row)]=row.key;
  return (owned?'':money(price)+' paid · ')+receipt
 }
 // Use the same renderer, environment and camera framing as the tuning garage.
 // Borrowed vehicle meshes share resources with traffic and must not be disposed.
 function counter(panel,save,close,temporary){
  let view=null;
  function clear(){
   if(view){
    if(view.rig)releaseModel(view.rig);else studioScene.remove(view.g);
    view=null
   }
  }
  function stop(){
   clear();panel.classList.remove('retail');document.body.classList.remove('shopping')
  }
  function frame(dt){
   if(!view)return;
   const {rig,g,stage,cam,row}=view,rect=stage.getBoundingClientRect();
   if(!rect.width||!rect.height)return;
   view.time+=dt;
   if(rig)rig.pose(0,0,0,false,false,false,{time:view.time});
   else if(view.spin)view.angle+=dt*.27;
   const aspect=rect.width/rect.height,d=factory[row.i];
   const closeUp=rig&&view.closeUp;
   const target=closeUp?rig.mounts.head.getWorldPosition(view.center).y+.079*g.scale.y:rig?.95:row.bike?.76:d.hh*.47;
   const distance=closeUp?max(.786,.47/aspect):rig?max(3.38,1.8/aspect):max(1.13*d.L,1.95*d.L/aspect);
   cam.aspect=innerWidth/innerHeight;
   cam.setViewOffset(innerWidth,innerHeight,(innerWidth-rect.width)/2-rect.left,(innerHeight-rect.height)/2-rect.top,innerWidth,innerHeight);
   cam.fov=2*Math.atan(Math.tan(pi/10)*innerHeight/rect.height)*180/pi;
   cam.updateProjectionMatrix();
   const x=closeUp?view.center.x:0,z=closeUp?view.center.z:0;
   cam.position.set(x+distance*sin(view.angle),target+(closeUp?.053:rig?.16:distance*.26),z+distance*cos(view.angle));
   cam.lookAt(x,target,z);R.render(studioScene,cam)
  }
  function open(a,p,id,start){
   const library=id==='closet',clothes=id==='threads'||library;
   const rows=clothes?[original,...suits,...apparel].filter(r=>!library||owns(p,r)):stock();
   const title=library?'My wardrobe':clothes?'Xion Threads':'Xion Motors';
   const groupNames=clothes?['Suits',...Object.values(cuts)]:classes;
   if(!studioScene)setupScene();
   panel.replaceChildren();panel.classList.add('retail');document.body.classList.add('shopping');
   function node(tag,cls,label,parent){
    const el=document.createElement(tag);el.className=cls;el.textContent=label;parent.append(el);return el
   }
   function button(parent,cls,label,click){
    const el=node('button',cls,label,parent);el.onclick=click;return el
   }
   const stage=node('div','shop-stage','',panel);
   const spin=button(stage,'shop-turn','Turn model ↻',()=>{view.spin=false;view.angle+=pi/3});
   let closeUp=false;
   const zoom=clothes&&button(stage,'shop-portrait','Face close-up',()=>{
    closeUp=view.closeUp=!closeUp;
    zoom.textContent=closeUp?'Full outfit':'Face close-up';
    zoom.setAttribute('aria-pressed',closeUp);
    if(closeUp)view.angle=.08
   });
   let drag=null;
   stage.onpointerdown=e=>{if(e.target===spin||e.target===zoom)return;drag=e.clientX;stage.setPointerCapture(e.pointerId)};
   stage.onpointermove=e=>{if(drag!==null){view.spin=false;view.angle+=(drag-e.clientX)*.013;drag=e.clientX}};
   stage.onpointercancel=stage.onlostpointercapture=stage.onpointerup=()=>{drag=null};
   const side=node('div','shop-side','',panel);
   const heading=node('header','','',side);
   node('h2','',title,heading);button(heading,'shop-close','Exit ×',close);
   const balance=node('div','shop-funds','',side);
   const filters=node('nav','','',side),list=node('div','shop-stock','',side);
   const detail=node('footer','','',side);
   const spec=node('div','shop-spec','',detail);
   const note=node('output','','',detail);note.setAttribute('aria-live','polite');
   const buy=button(detail,'shop-buy','',()=>{
    if(!panel.open||!buy.isConnected||!view)return;
    const row=view.row;
    const result=transact(a,p,row,!library);
    save();refresh();note.textContent=result+(temporary()?' · Storage unavailable, session only':'')
   });
   let buttons=[],group='All';
   function refresh(){
    const row=view.row,owned=owns(p,row);
    balance.textContent=crew[a.id][0]+'   /   '+money(p.cash)+' cash  +  '+money(p.bank)+' bank';
    for(const [el,r,tag] of buttons){
     el.setAttribute('aria-pressed',r===row);
     tag.textContent=owns(p,r)?(r.key===(r.i==null?equipped(p).key:p[slot(r)])?'Active':'Owned'):money(r.price)
    }
    spec.textContent=row.name+' · '+(clothes?row.group:Math.round(factory[row.i].max*3.6)+' km/h · '+row.group);
    buy.textContent=!owned?'Buy & '+(clothes?'wear':'collect')+' · '+money(row.price):clothes?'Wear outfit':'Collect outside';
    buy.disabled=clothes&&row===equipped(p);
    if(buy.disabled)buy.textContent='Currently wearing'
   }
   function select(row){
    if(row===view?.row){refresh();return}
    clear();
    const rig=clothes?wear(a.id,row):null;
    const g=rig?rig.g:a.city.fleet.copy(row.i,true).g;
    view={g,rig,stage,row,closeUp,center:new G.Vector3(),angle:rig?.21:.86,spin:!rig,time:0,cam:new G.PerspectiveCamera(36,1,.04,85)};
    studioScene.add(g);refresh();
    note.textContent=owns(p,row)?'Already owned · no charge':clothes?'Try on as many outfits as you like.':'Delivery to the bays outside. Cash first, then bank.'
   }
   function filter(name,first){
    group=name;buttons=[];list.replaceChildren();list.scrollTop=0;
    for(const el of filters.children)el.setAttribute('aria-pressed',el.textContent===group);
    for(const r of rows){
     if(group!=='All'&&group!==r.group)continue;
     const el=button(list,'shop-item','',()=>select(r));
     const swatch=node('span','shop-swatch','',el);
     for(const c of (r.palette||crew[a.id].slice(3,6)).slice(0,3))node('i','','',swatch).style.background=hex(c);
     node('span','shop-name',r.name,el);
     buttons.push([el,r,node('span','shop-price','',el)])
    }
    select(first||buttons[0][1])
   }
   for(const name of ['All',...groupNames])if(name==='All'||rows.some(r=>r.group===name)){
    button(filters,'',name,()=>filter(name))
   }
   const first=rows.find(r=>r.key===start)||(library?equipped(p):null);
   filter(first&&first!==original?first.group:'All',first||rows[clothes&&!library?1:0]);
   stage.tabIndex=0;stage.setAttribute('aria-label','Drag to rotate preview')
  }
  return {open,stop,frame,get active(){return !!view}}
 }

 // Local coordinates match the venue portal. Keep a straight central aisle,
 // two sales desks and separate routes for returning customers.
 function furnish(b,tools){
  const {B,D,item,round,block,label,desk,employee,seat,table,plant,carpet,glow,satin,alloy}=tools;
  const {w,d,s,root,spot}=b,motors=spot.id==='motors',H=w/2;
  const ink=0x172633,ivory=0xf6eee2,brass=0xcf9960,black=0x121b22;
  const rows=motors?stock():apparel;
  b.displays=[];b.buyers=[];b.sales=0;
  const wing=k=>motors?k<0?0x62dcea:0xff8c49:k<0?0xffb698:0x91dec2;
  function plinth(u,v,width,depth,tint){
   block(u,v,width,depth,.34);
   B(u,.128,v,width,.12,depth,black,alloy);
   B(u,.19,v,width-.06,.028,depth-.06,tint,glow);
   B(u,.229,v,width-.1,.056,depth-.1,ink);
   for(const a of [-1,1])B(u+a*(width/2-.21),4.22,v,.084,.033,depth-.41,tint,glow)
  }
  function sign(row,u,v,w){
   B(u,.47,v,w,.47,.095,black,alloy);
   label(row.name.toUpperCase(),u,.486,v-.055,w*.97)
  }
  function vehicle(row,u,v,k){
   const bike=row.bike,width=bike?3.9:4.35,depth=bike?4.8:7.05;
   plinth(u,v,width,depth,wing(k));
   sign(row,u,v-depth*.5+.1,2.28);
   const pos=new G.Vector3(b.x+s*u,.26,b.edge-s*v);
   b.displays.push({u,v,row,reach:depth*.5+1.65,
    car:{model:row.i,pos,h:(s>0?0:pi)+(bike?.55:.13)*k,park:true,lean:0}})
  }
  // A single draped mesh is instanced across the rails. Elliptical cross
  // sections narrow at the waist and slope inwards to meet the collar.
  function hangingTop(){
   const geo=new G.BufferGeometry(),pos=[],idx=[],n=18;
   const rings=[[0,.23,.076],[.045,.233,.081],[.21,.214,.077],[.44,.224,.089],[.53,.252,.085],[.607,.245,.079],[.674,.094,.06],[.695,.091,.058]];
   rings.forEach(([height,w,d],i)=>{
    for(let j=0;j<n;j++){
     const t=2*pi*j/n,fold=1+(.135-.14*height)*cos(t*7);
     pos.push(w*sin(t),height+.008*sin(4*t)*(1-height),d*cos(t)*fold);
     if(i){
      const a=i*n+j,b=i*n+(j+1)%n;
      idx.push(a-n,b-n,a,b-n,b,a)
     }
    }
   });
   geo.setIndex(idx);geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
   return geo
  }
  const garment=motors?null:hangingTop();
  function rack(u,v,start){
   const span=4.3;
   block(u,v,span,1.08,1.86);
   B(u,.19,v,span,.19,1.06,0x704938);
   for(const side of [-1,1]){
    D(u+side*2,.99,v,.052,1.67,brass);
    B(u+side*2,.28,v,.22,.1,.95,brass,alloy)
   }
   B(u,1.81,v,span,.054,.056,brass,alloy);
   for(let i=-4;i<=4;i++){
    const row=apparel[start+(i+4)%4],x=u+(i?Math.sign(i)*.40+i*.34:0);
    const [cloth,trim]=row.palette,short=row.cut==='summer',angle=Math.sign(i)*1.23;
    const length=short?.225:.582,lean=short?.42:.16,top=1.586;
    D(x,1.746,v,.022,.141,brass);
    item(garment,satin,x,.982,v,1,1,1,cloth,angle);
    item(round,satin,x,1.677,v,.19,.041,.126,trim,angle);
    item(round,satin,x,.991,v,.465,.036,.156,row.cut==='varsity'?trim:cloth,angle);
    for(const r of [-1,1]){
     const sleeve=(l,h,tint,width)=>{
      const dx=r*(.224+sin(lean)*l);
      item(round,satin,x+dx*cos(angle),top-cos(lean)*l,v+dx*sin(angle),width,h,.144,tint,angle,r*lean)
     };
     sleeve(length/2,length,row.cut==='varsity'?trim:cloth,.138);
     sleeve(length,.046,trim,.126)
    }
    if(i===0){
     if(!short&&row.cut!=='hood')B(x,1.32,v-.093,.013,.655,.012,brass,alloy);
     if(row.cut==='hood')for(const r of [-1,1])D(x+r*.054,1.54,v-.099,.012,.213,trim);
     B(x+.114,1.483,v-.085,.099,.035,.016,trim)
    }
   }
   const row=apparel[start];
   label(row.group.toUpperCase(),u,2.22,v,3.12);
   b.displays.push({u,v,row,reach:3.3})
  }
  for(const k of [-1,1]){
   const tint=wing(k),x=k*4.4,caption=motors?(k<0?'CAR SALES':'BIKE SALES'):(k<0?'STYLING':'CHECKOUT');
   desk(x,13,5.4,caption);
   employee(motors?(k<0?'Devika':'Yusuf'):(k<0?'Isha':'Rohan'),caption.toLowerCase(),spot.id,x,14.1,k<0?1:0,ink,.98);
   if(motors)b.staff[b.staff.length-1].start=k<0?'ride-0':'ride-8';
   B(x,3.28,13,5.5,.94,.18,ink);
   B(x,2.83,13,5.46,.039,.2,tint,glow);
   label(caption,x,3.31,12.89,4.18);
   B(k*H*.5,2.2,d-.43,H-.57,4.31,.14,ink);
   const headline=motors?(k<0?'XION   /   AUTOMOBILES':'XION   /   MOTORCYCLES'):(k<0?'STREET   /   COLLECTION':'STUDIO   /   FITTING');
   label(headline,k*H*.5,2.43,d-.525,min(12,H*.72));
   for(const v of [.7,3.2,16.2,d-3])plant(k*(H-1.15),v);
   if(motors){
    const cars=rows.filter(row=>row.bike===(k>0));
    cars.forEach((row,i)=>vehicle(row,k*(9.3+(i%7)*(k<0?4.83:6.94)),i<7?6.4:23.8,k));
    // Bike lounge with recessed light tracks, a service wall and displays.
    if(k>0){
     for(const x of [11,23,34]){
      carpet(x,24,8,9,0x28404c);table(x,24,3,1.2,.54);
      for(const a of [-1,1])seat(x,24+a*2,3.7,0x885137,a);
      plant(x-3.32,24)
     }
     label('DELIVERY   /   LOUNGE',23,3.18,29.5,8.2)
    }
    for(const x of [10,20,30])for(const z of [10,20,30])B(k*x,4.23,z,8,.06,.09,tint,glow)
   }else{
    for(const [j,z] of [6.4,20,25.2].entries()){
     rack(10*k,z,((k<0?0:3)+j)%5*4);rack(16.6*k,z,(j+2)%5*4)
    }
    // Full-scale dressed mannequins in the windows.
    const look=apparel[k<0?5:17],u=k*6.1;
    plinth(u,2.28,2.15,2.01,tint);
    const model=wear(k<0?3:1,look);
    model.g.position.set(u,.267,-2.28);model.g.rotation.y=-k*.32;
    model.pose(0,0,0,false,false,false,{time:1.1});root.add(model.g);
    sign(look,u,1.42,1.92);b.displays.push({row:look,u,v:2.28,reach:2.63});
    for(let j=0;j<4;j++){
     const z=6+j*6.2,x=k*(H-1.17);
     block(x,z,1.23,4.9,2.9);
     B(x+k*.55,1.59,z,.17,3.1,4.87,ink);
     for(let l=0;l<4;l++){
      const y=.39+l*.66;
      B(x,y,z,1.21,.066,4.81,0x985d3b);
      B(x-k*.54,y-.04,z,.08,.038,4.8,0xffddab,glow);
      for(let n=0;n<5;n++)for(let m=0;m<3;m++)
       B(x,y+.088+m*.107,z+(n-2)*.88,.78,.101,.61,apparel[(j*3+l+n+m)%20].palette[0])
     }
    }
    carpet(k*5,23,5,6,0x99654f);seat(k*5,23,3,0x7b4a39)
   }
   const wares=motors?b.displays.filter(o=>o.car&&o.u*k>0):b.displays.filter(o=>o.u*k>0&&(o.v===6.4||o.v===20&&abs(o.u)===10));
   for(let j=0;j<(mobileMode||low?1:2);j++){
    const p={k,wares:mobileMode||low?wares:wares.filter((o,i)=>i%2===j),round:0,step:0,index:0,wait:0,heading:pi,skin:k<0?j?1:0:j?2:3};
    resetVisit(b,p,j?0:3);b.buyers.push(p)
   }
  }
  label(motors?'XION MOTORS':'XION THREADS',0,3.08,d-.61,7);
  for(const k of [-1,1])B(k*1.27,.09,7,.051,.024,13,wing(k),glow)
 }
 function resetVisit(b,p,phase){
  const k=p.k,o=p.wares[p.round%p.wares.length],v=o.car?(k<0?10.84:9.71):8.23;
  const x=o.u,back=o.v>16;
  // Each wing has a separate inbound and outbound lane, including the
  // space at the door. Keep the centre clear for the player's approach.
  p.route=[[k*1.88,-3.3],[k*1.88,1.9],[k*3.25,4],[k*3.25,v],[x,v],
   ...(back?[[x,o.car?19:18.8]]:[]),[x,back?(o.car?19:18.8):v,4.4,'browse'],[x,11.83],
   [k*4.76,11.83,3.15,'pay'],[k*.9,11.83],[k*.9,4.1],[k*.9,1.5],[k*.9,-3.75]];
  p.row=o.car?o.row:apparel[apparel.indexOf(o.row)+Math.floor(p.round/p.wares.length)%4];p.back=back;p.u=p.route[phase][0];p.v=p.route[phase][1];
  p.index=phase+1;p.state='walk';p.wait=0;p.checkout=false;
  if(p.prop)p.prop.visible=false
 }
 // Each shopper advances on walking distance, waits at the display and pays
 // once at the till. These are independent NPC sales, never player debits.
 function shopper(b,p,u,v,t,dt){
  const k=p.k,dist=hypot(p.u-u,p.v-v);
  if(!p.rig&&dist<(mobileMode?18:29)){
   const rig=p.rig=XionCrew.resident(p.skin,(b.spot.id==='motors'?1:2)+p.skin,[[0x8c3f35,0x97b6cc,0x203340,0x366854][p.skin],0xe8cd8e,0x292c35]);
   b.root.add(rig.g);
   const prop=p.prop=new G.Group(),motors=b.spot.id==='motors';
   rig.mounts.sides[1].hand.add(prop);
   const box=(x,y,w,h,d,col)=>{
    const part=new G.Mesh(new G.BoxGeometry(w,h,d),new G.MeshStandardMaterial({color:linearColor(col)}));
    part.position.set(x,y,0);prop.add(part)
   };
   if(motors){box(.03,-.137,.044,.09,.026,0xeab45e);box(.03,-.201,.014,.058,.014,0xdddddf)}
   else{
    box(.054,-.271,.148,.256,.323,0x914434);
    for(const z of [-.095,.095]){box(.047,-.117,.017,.096,.014,0xedc58c);prop.children.at(-1).position.z=z}
    box(.13,-.273,.01,.062,.21,0xffdeae)
   }
   const c=document.createElement('canvas');c.width=512;c.height=92;
   prop.visible=false;
   const tex=new G.CanvasTexture(c);tex.encoding=G.sRGBEncoding;
   p.bubble=new G.Sprite(new G.SpriteMaterial({map:tex,depthWrite:false}));
   p.bubble.scale.set(2.78,.5,1);p.bubble.position.y=2.16;rig.g.add(p.bubble)
  }
  const target=p.route[p.index];let speed=0;
  if(p.wait>0){
   p.wait=max(0,p.wait-dt);
   if(!p.wait){
    if(p.state==='pay'){
     b.sales++;p.state='collect';p.wait=1.75
    }else if(p.state==='away'){
     p.round++;resetVisit(b,p,0)
    }else{
     if(p.state==='collect')p.checkout=false;
     p.state='walk'
    }
   }
  }else if(target){
   const [x,z,delay,state]=target,dx=x-p.u,dv=z-p.v,l=hypot(dx,dv),step=min(l,1.47*dt);
   const nx=p.u+step*dx/max(.001,l),nz=p.v+step*dv/max(.001,l);
   const blocks=(x,z,r)=>hypot(nx-x,nz-z)<r&&hypot(nx-x,nz-z)<hypot(p.u-x,p.v-z);
   // Reserve each wing's return aisle before crossing it. With two
   // simultaneous arrivals this prevents a mutual wait at the corner.
   const crossing=p.index===5&&p.back||p.state==='walk'&&p.index===6&&!p.back;
   if(crossing&&!b.buyers.some(q=>q.k===k&&q.checkout))p.checkout=true;
   if((!crossing||p.checkout)&&!blocks(u,v,.83)&&!b.buyers.some(q=>q!==p&&q.state!=='away'&&blocks(q.u,q.v,.69))){
    p.u=nx;p.v=nz;p.step+=step*4.65;speed=step/max(.001,dt);
    if(l>.01)p.heading+=Math.atan2(sin(Math.atan2(dx,-dv)-p.heading),cos(Math.atan2(dx,-dv)-p.heading))*min(1,dt*9);
    if(l<.035){p.index++;p.wait=delay||0;if(state){p.state=state;p.heading=state==='browse'&&!p.back?0:pi}}
   }
  }else{p.state='away';p.wait=2.1}
  if(!p.rig)return;
  const {rig,prop,bubble}=p;
  rig.g.visible=p.state!=='away'&&dist<(mobileMode?18:29);
  if(!rig.g.visible)return;
  const pay=p.state==='pay'||p.state==='collect',looking=p.state==='browse';
  if(p.state==='collect')prop.visible=true;
  rig.g.position.set(p.u,.074,-p.v);rig.g.rotation.y=p.heading;
  rig.pose(p.step,speed,0,false,false,false,{time:t,talk:pay});
  if(pay||looking){
   const arm=rig.mounts.sides[0];
   arm.upper.rotation.x-=pay?.89:.42;arm.fore.rotation.x-=.68+.16*sin(t*5);
   rig.mounts.head.rotation.x+=.17
  }
  bubble.visible=(pay||looking)&&dist<12;
  if(bubble.visible&&p.last!==p.state+p.row.key){
   const tex=bubble.material.map,c=tex.image.getContext('2d');
   c.fillStyle='#12222c';c.fillRect(0,0,512,92);c.fillStyle='#ffd493';c.textAlign='center';
   c.font='bold 35px sans-serif';
   const title=looking?'Viewing '+p.row.name:p.state==='pay'?'Buying '+p.row.name:'Paid '+money(p.row.price)+' ✓';
   c.fillText(title,256,58,482);tex.needsUpdate=true;p.last=p.state+p.row.key
  }
 }
 function update(b,u,v,t,dt,available){
  for(const p of b.buyers)shopper(b,p,u,v,t,dt);
  if(!available)return;
  let nearest=null,best=Infinity;
  for(const o of b.displays){
   const distance=hypot(u-o.u,v-o.v);
   if(distance<o.reach&&distance<best){nearest=o;best=distance}
  }
  if(nearest)return nearest.contact??={name:nearest.row.name,job:'Browse',service:b.spot.id,start:nearest.row.key}
 }
 return {store,furnish,update,counter,wear,account,equipped,stock,owns}
})();
