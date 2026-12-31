// Walking clothes belong to the person. A helmet belongs to a bike trip.
const XionStreetWear=(()=>{
 const G=THREE;
 const looks=[
  ['summer',0x47776d,0xd9ceb6,0x293545,0xe9e2d2,0x37302c],
  ['varsity',0x743d45,0xc9af92,0x354659,0xf4efe8,0xf3e8de],
  ['field',0x61624d,0x776046,0x302d2d,0xd6d4c8,0x4a3526],
  ['hood',0x455978,0xa6b5c7,0x242d35,0xe9e5dd,0xe1dbd4]
 ];
 function outfit(i){const [cut,...palette]=looks[i%4];return {cut,palette}}
 function person(i,role='city'){
  const {palette,cut}=outfit(i%4);
  if(role==='charlie')return XionCrew.resident(3,2,[0x233349,0x79928e,0x202832,0xe5f0ec,0x201e1d],0,'tailored');
  if(role==='taxi')return XionCrew.resident(i%4,i+1,[0x49768a,0x9aaeb8,0x232d37,0xe6ebed,0x37302c],0,'summer');
  return XionCrew.resident(i%4,i+1,palette,0,cut)
 }
 function seated(r,bike){
  r.seated(bike);
  if(bike){
   const helmet=new G.Group(),paint=c=>new G.MeshStandardMaterial({color:c,metalness:.26,roughness:.28});
   fullFace(helmet,0,.069,.003,.95,paint(0x27303b),paint(0x0b1c26),paint(0x16181b),paint(0xb1b9bf));
   r.mounts.head.add(helmet);
   const look=r.look;
   r.look=(on,step)=>{look(false,step);helmet.visible=on};
   r.look(true,0)
  }
  return r
 }
 // Only the vehicles nearest the camera use animated, fully dressed drivers.
 function show(pool,slot,v){
  const bike=CARS[v.model].type==='bike',role=v.chauffeur?'charlie':v.cab?'taxi':bike?'rider':'city';
  slot.driver.visible=false;
  if(v.park)return;
  let body=pool.find(g=>!g.visible&&g.userData.role===role);
  if(!body){
   const actor=seated(person(pool.length+v.model,role),bike);
   body=actor.g;body.userData.role=role;body.userData.anchor=body.position.clone();
   pool.push(body)
  }
  if(body.parent!==slot.g)slot.g.add(body);
  body.position.copy(body.userData.anchor);
  if(!bike)body.position.add(slot.driver.position);
  body.visible=true
 }
 // The distant batch is baked from the same sitting pose. Avoid a second
 // helmeted occupant behind the windshield when detail levels switch.
 const models=new Map();
 function distant(model,driver){
  const bike=CARS[model].type==='bike',key=bike?'rider':'city';
  if(!models.has(key)){
   const r=seated(person(bike?3:0),bike);
   r.g.updateMatrixWorld(true);
   const root=new G.Group(),p=new G.Vector3();
   r.g.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry.attributes.position||!o.material.color||o.material.transparent)return;
    const geo=o.geometry.clone(),a=geo.attributes.position;
    if(o.isSkinnedMesh)o.skeleton.update();
    for(let i=0;i<a.count;i++){
     p.fromBufferAttribute(a,i);if(o.isSkinnedMesh)o.boneTransform(i,p);
     p.applyMatrix4(o.matrixWorld);a.setXYZ(i,p.x,p.y,p.z)
    }
    const tint=o.material.color.clone();
    if(o.isSkinnedMesh)tint.setHex(0x374953);
    else if(!bike&&o.material.map)tint.setHex(0x86543a);
    root.add(new G.Mesh(geo,new G.MeshBasicMaterial({color:tint})))
   });
   models.set(key,root)
  }
  const g=models.get(key).clone();if(!bike)g.position.copy(driver.position);
  return g
 }
 function restore(c){
  const m=c.m;
  if(!m.cityWardrobe)return;
  if(m.originalCrew)releaseModel(m.originalCrew);
  m.originalCrew=m.cityWardrobe.prior;c.crewId=m.cityWardrobe.id;
  if(m.originalCrew)m.g.add(m.originalCrew.g);
  if(c.runner&&c.runner!==m.cityWardrobe.runner)releaseModel(c.runner);
  c.runner=m.cityWardrobe.runner;delete m.cityWardrobe
 }
 function mount(c,id,row){
  const m=c.m;
  if(!m.parts.suit)return;
  restore(c);
  m.cityWardrobe={prior:m.originalCrew,id:c.crewId,runner:c.runner};
  if(m.originalCrew)m.g.remove(m.originalCrew.g);
  c.crewId=id%4;c.runner=null;
  const r=seated(row?XionRetail.wear(id,row):person(id),c.d.type==='bike');
  if(m.coupe||c.d.body)r.g.position.add(m.driver.position);
  m.g.add(r.g);m.originalCrew=r;m.driver.visible=m.head.visible=false
 }
 return {person,seated,show,distant,outfit,mount,restore}
})();

// One active second advances the household by one minute. Never count paused
// time or store live meshes, messages sent to external services, or credentials.
function createHomeLife({scene,X,Z,night,people,speak,household,together,gateOpen}){
 const G=THREE,V=G.Vector3,{sin,cos,hypot,abs,min,max}=Math;
 const key='xion.household.v1',phone=$('lifePanel'),button=$('lifePhone'),home=new V(X,0,Z+55.07);
 const academy={x:234,z:-316,title:'Xion Academy'};
 const names=['Mira','Ayan','Rafiq','Charlie'],roles=['Wife','Son','Security','Driver & helper'];
 let db={time:night?1120:442,language:'English',voice:true,events:0,log:[],contacts:names.map((name,i)=>({
  name,happy:74,trust:72,bond:i<2?82:57,anger:0,money:[3800,640,0,0][i],memory:'',plans:null,lastDay:-1,
  history:[],messages:[],unread:0,calls:0}))};
 let player=null,page=-1,lastSave=0,lastCall=0,alarmUntil=0,clock=0,guardUntil=0;
 let lastArrival=-200,nearDrive=false;
 let visit=null,visitor=null,gateTimer=0,following=false,errand=null,call=-1,remote='',pending=null;
 try{
  const m=JSON.parse(localStorage.getItem(key));
  if(m?.contacts?.length===4&&Number.isFinite(m.time)&&m.contacts.every(p=>Array.isArray(p.messages)&&Array.isArray(p.history)&&Number.isFinite(p.money))&&Array.isArray(m.log))db=m
 }catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(db))}catch{}};
 window.addEventListener('pagehide',save);
 const family=()=>people.slice(0,2),info=id=>db.contacts[id];
 const hour=()=>Math.floor(db.time/60)%24,day=()=>Math.floor(db.time/1440);
 const fmt=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(Math.floor(n)%60).padStart(2,'0');
 const say=(en,hi)=>db.language==='Hinglish'?hi:en,rupees=n=>'₹'+n.toLocaleString('en-IN');
 const range=(u,v)=>hypot(u.x-v.x,u.z-v.z),find=id=>player.city.spots.find(q=>q.id===id);
 const danger=()=>!!(player?.law?.stars||clock<alarmUntil||visit?.kind==='intruder'&&visit.phase!=='out');
 const herePos=p=>p.ride?.position||p.arriving||p.exitPos||p.away?.pos||new V(X+p.x,0,Z+p.z);
 function feel(i,h,t=0,b=0,r=0){
  for(const [k,v] of Object.entries({happy:h,trust:t,bond:b,anger:r}))info(i)[k]=clamp(info(i)[k]+v,0,100)
 }
 function mood(i){
  const c=info(i);
  return danger()?'On alert':c.anger>=32?'Upset':c.happy<55?'Worried':c.happy>82?'Happy':c.trust<50?'Distant':'Relaxed'
 }
 function voice(i,line){
  if(!db.voice||typeof muted!=='undefined'&&muted||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  const s=window.speechSynthesis,u=new window.SpeechSynthesisUtterance(line);
  u.lang=db.language==='Hinglish'?'hi-IN':'en-IN';
  u.pitch=[1.09,1.28,.83,.96][i];u.rate=[.98,1.06,.92,1][i];
  const voices=s.getVoices().filter(v=>v.lang===u.lang);
  if(voices.length)u.voice=voices[i%voices.length];
  s.cancel();s.speak(u)
 }
 function remember(i,line){
  const c=info(i);c.memory=line;c.history.unshift('Day '+(day()+1)+' · '+line);c.history.length=min(6,c.history.length)
 }
 function post(i,line,incoming=false,mine=false){
  const c=info(i);
  c.messages.push({mine,line,time:fmt(db.time)});if(c.messages.length>14)c.messages.shift();
  if(!mine&&!phone.open){
   c.unread++;
   if(incoming&&player){
    call=i;lastCall=clock;
    $('lifeCall').textContent=names[i]+' calling · 5 to answer';$('lifeCall').classList.remove('hide')
   }else if(player&&!player.map&&!player.board)toast(names[i]+' · '+line)
  }
  save()
 }
 function updateCall(){
  const count=db.contacts.reduce((n,c)=>n+c.unread,0),text='5 · Phone'+(count?' ('+count+')':'');
  if(button.textContent!==text)button.textContent=text;
  if(call>=0&&(clock-lastCall>17||player.board||player.flight)){call=-1;$('lifeCall').classList.add('hide')}
 }
 function spend(i,n,what){
  const c=info(i);if(c.money<n)return false;
  c.money-=n;db.log.unshift(fmt(db.time)+' · '+names[i]+' · '+what+'  −'+rupees(n));db.log.length=min(db.log.length,12);
  return true
 }
 function where(i){
  const p=people[i];if(!p)return 'Azure Palace';
  if(i===3&&player?.city.cabs.privateCar)return 'Driving the Regent LX';
  if(i===3&&following)return 'With you';
  if(i<2&&together())return 'On a family outing';
  if(p.arriving)return 'Coming through the gate';
  if(p.ride)return (p.ride.stage==='pickup'?'Waiting for a cab to ':'Going to ')+p.ride.dest.title;
  if(p.away)return p.away.place.title+' · '+p.away.task;
  if(p.going)return 'Heading out to '+p.going.place.title;
  return p.task||'At home'
 }
 function textFor(i,text=''){
  const c=info(i),p=people[i],s=text.toLowerCase();
  if(/where|kahan|kidhar|location|doing|kya kar/.test(s))return say('Right now · ','Abhi · ')+where(i);
  if(/money|paisa|balance|paise/.test(s)&&i<2)return say('I have ','Mere paas ')+rupees(c.money)+say(' left.',' bache hain.');
  if(/remember|yaad|last time|gift/.test(s)&&c.memory)return c.memory;
  if(/sorry|maaf/.test(s)&&c.anger>0){feel(i,3,0,0,-6);return say('Thanks. Keep your word next time.','Theek hai, agli baar promise yaad rakhna.')}
  if(/plans|plan kya|today|aaj/.test(s)&&i<2&&!c.plans){
   if(p.away||p.ride)return where(i);
   return i?say('School, then the garden and homework. I’m free after dinner.','School, phir garden aur homework. Dinner ke baad free hoon.'):
    say('Shopping before lunch, then time with Ayan. Join us for dinner?','Lunch se pehle shopping, phir Ayan ke saath. Dinner pe aaoge?')
  }
  if(i===2)return gateMessage();
  if(danger())return [say('I’m keeping Ayan safe. Please be careful.','Main Ayan ke saath hoon. Dhyaan rakhna.'),
   say('I’m scared. Please stay close.','Mujhe darr lag raha hai. Paas rehna.'),'',say('Let’s wait somewhere safe.','Pehle safe jagah chalte hain.')][i];
  if(i===3)return following?say('I’m with you. Tell me when to bring the car.','Main saath hoon. Gaadi chahiye toh boliye.'):
   errand?'I’m collecting your supplies.':say('I can drive, bring your vehicles or run an errand.','Gaadi laoon, ya kuch samaan chahiye?');
  if(c.plans)return say('Remember our plan for ','Hamara plan yaad hai? ')+c.plans.title+' · '+fmt(c.plans.due);
  if(c.anger>30)return say('I waited for you last time. Can we make time today?','Pichli baar wait kiya tha. Aaj time milega?');
  if(/love|miss|pyaar|hug/.test(s))return i?say('Love you too! Come play with me.','Love you! Mere saath kheloge?'):say('Miss you too. Come home for dinner.','Mujhe bhi tumhari yaad aayi. Dinner pe aa jaana.');
  if(p.away||p.ride)return where(i)+'. '+say('I’ll message when I’m home.','Ghar se message karte hain.');
  if(i&&player?.car)return 'Can we go for a drive in the '+player.car.d.n+'?';
  if(i&&c.money<150)return say('Could I have some pocket money for school?','School ke liye pocket money milegi?');
  if(hour()>=18&&hour()<21&&!i)return say('I’ve made dinner. Will you join us?','Dinner ready hai. Saath khaoge?');
  if(/how|kaise|kaisi|mood/.test(s))return mood(i)+' · '+where(i)+'.';
  const lines=i?[say('Can we play ball in the garden?','Garden mein ball kheloge?'),say('Will you take me to the wheel?','Mujhe Marina Wheel le chaloge?'),say('I want to show you what I built.','Mera model dekhoge?')]:
   [say('Come for a walk by the pool?','Pool ke paas walk karein?'),say('How was the drive today?','Aaj drive kaisi thi?'),say('Let’s have a day out together.','Aaj kahin saath chalein?')];
  return c.calls++%4===3&&c.memory?c.memory:lines[c.calls%lines.length]
 }
 function chat(i){const line=textFor(i);voice(i,line);post(i,line);return line}
 function mark(p){player.tour=null;player.city.navigate(player,{title:p.title,x:p.x,z:p.z})}
 function plan(i,place){
  const c=info(i);
  if(together())return 'Let’s finish this outing first.';
  if(pending)return 'One moment.';
  if(c.plans)return 'You already have plans at '+c.plans.title+'.';
  const p=people[i];
  const delay=p.going?.place===academy?max(0,day()*1440+875-db.time):0;
  c.plans={title:place.title,x:place.x,z:place.z,due:db.time+delay+350};
  p.follow=false;p.homeAfter=0;
  if(p.away&&p.away.place!==academy)p.away.until=min(p.away.until,db.time+5);
  remember(i,'We planned a trip to '+place.title+'.');feel(i,3,1,1);
  return say('Meet me at ','Milte hain ')+place.title+say(' before ',' par, ')+fmt(c.plans.due)+'.'
 }
 function outcome(a,p){
  const i=p.id,c=info(i),q=c.plans;if(!q)return;
  if(range(a.pos,q)<35&&(together()||p.away&&range(p.away.pos,q)<35)){
   c.plans=null;feel(i,18,10,9,-25);
   remember(i,'You kept our date at '+q.title+'.');post(i,say('I loved our time at ','Kitna maza aaya ')+q.title+'!');
   if(p.away){p.away.until=db.time+36;if(c.outing)c.outing.until=p.away.until}
  }else if(db.time>q.due){
   c.plans=null;feel(i,-16,-12,-4,36);remember(i,'You missed our plan at '+q.title+'.');
   post(i,say('I waited for you at ','Maine tumhara wait kiya ')+q.title+'.',true)
  }
 }
 function destination(p){
  const i=p.id,c=info(i),h=hour();
  if(p.homeAfter>db.time||p.follow||p.going||p.until>player.worldT||together()||danger())return;
  function go(place,task,minutes,price){
   if(!place)return;
   p.going={place,task,minutes,price};p.follow=false;p.until=0;p.mode=null
  }
  if(c.plans){go(c.plans,'Waiting for you',350,0);return}
  if(c.lastDay===day())return;
  if(i===1&&h>=8&&h<14){
   c.lastDay=day();go(academy,'In class',320,45);
   post(i,say('Heading to school. See you this afternoon.','School ja raha hoon. Shaam ko milte hain!'))
  }else if(!i&&h>=10&&h<16){
   c.lastDay=day();
   const fashion=day()%2===0&&c.money>=940,place=find(fashion?'threads':'food');
   if(!place)return;
   go(place,fashion?'Shopping for clothes':'Getting groceries',62,fashion?450:130);
   post(0,say('I’m taking a cab to ','Cab se ja rahi hoon · ')+place.title+'.')
  }
 }
 function awayTick(a,p,dt){
  const i=p.id,job=p.going,c=info(i);
  if(p.arriving){
   const point=p.arriving,goal=new V(X+(i?-1.15:1.15),0,Z+48);
   const d=range(point,goal);
   if(d>.12){
    const wait=!gateOpen()&&point.z<Z+52.5;
    if(!wait)point.lerp(goal,min(1,dt*1.91/d));
    p.g.position.copy(point).setY(.05);p.g.rotation.set(0,Math.atan2(goal.x-point.x,goal.z-point.z),0);
    p.g.visible=range(a.pos,point)<85;
    if(p.g.visible)p.rig.pose(p.pace+=wait?0:dt*7,wait?0:1.91,0,false,false,false,{time:clock});
    return
   }
   Object.assign(p,{x:i?-1:1,z:48,mode:null,route:[],homeAfter:db.time+18,task:'Coming home',arriving:null,going:null,recall:false});
   post(i,say('I’m back at the palace.','Ghar aa gaye!'));return
  }
  if(p.ride){
   const r=p.ride;
   if(r.stage!=='done')return;
   p.ride=null;
   if(p.returning){
    p.arriving=r.position.clone();p.away=null;c.outing=null;return
   }
   const until=job.place===academy?day()*1440+875:db.time+job.minutes;
   p.away={...job,pos:r.position.clone(),until};
   c.outing={title:job.place.title,task:job.task,x:r.position.x,z:r.position.z,until};
   if(job.price&&spend(i,job.price,job.task)){
    remember(i,i?'I bought lunch at school.':'I went shopping at '+job.place.title+'.');
    if(!i)post(i,job.task+' · '+rupees(job.price)+' from my wallet.')
   }
   save()
  }
  if(p.away){
   const w=p.away,studying=w.place===academy,pos=w.pos,g=p.g;
   const offset=studying?0:sin(clock*.6)*2.15;
   g.position.copy(pos);const e=a.city.project(pos).r;
   g.position.x+=offset*e.dx;g.position.z+=offset*e.dz;
   a.city.resolve(g.position,.31);g.position.y=.05;
   g.visible=!studying&&range(a.pos,pos)<(mobileMode?48:87);
   if(g.visible){
    g.rotation.set(0,Math.atan2(e.dx,e.dz)+(cos(clock*.6)<0?Math.PI:0),0);
    p.rig.pose(p.pace+=dt*5,abs(cos(clock*.6))*1.5,0,false,false,false,{time:clock})
   }
   if(!p.recall&&db.time<w.until&&(studying||!c.plans||c.plans.title===w.place.title))return
  }else{
   if(danger()&&p.exitPos){p.exitPos=null;p.mode=null;return}
   if(danger()||p.z<47||abs(p.x)>6||p.route.length||!gateOpen())return;
   p.exitPos??=new V(X+p.x,0,Z+p.z);
   const d=range(p.exitPos,home);
   if(d>.15){
    p.exitPos.lerp(home,min(1,dt*2.4/d));p.g.position.copy(p.exitPos).setY(.05);p.g.rotation.set(0,0,0);
    p.g.visible=range(a.pos,home)<85;
    if(p.g.visible)p.rig.pose(p.pace+=dt*8,2.4,0,false,false,false,{time:clock});
    return
   }
  }
  if(clock<p.nextCab)return;
  p.nextCab=clock+3;p.returning=!!p.away;
  const dest=p.returning?{x:home.x,z:home.z,title:'Azure Palace'}:job.place;
  const r=a.city.cabs.familyRide(a,p,p.returning?p.away.pos:home,dest);
  if(r){
   p.ride=r;p.exitPos=null;
   if(!spend(i,r.price,'Cab to '+dest.title)){
    db.log.unshift(fmt(db.time)+' · '+names[i]+' · Family travel pass');
    db.log.length=min(db.log.length,12)
   }
   if(p.returning)c.outing=null;save()
  }
 }

 function reportDanger(a){
  if(!player||range(a.pos,home)>115)return;
  if(!danger())post(2,say('Shots nearby. I’m securing the entrance.','Goli ki awaaz aayi. Main gate par hoon.'),true);
  alarmUntil=clock+33
 }
 function gateMessage(){
  if(visit?.kind==='intruder')return visit.phase==='out'?'The stranger is leaving.':'An intruder is at the gate. I’ve locked it and alerted the family.';
  if(danger())return say('I’m guarding the entrance. Stay safe.','Gate par hoon. Aap safe rahiye.');
  if(visit?.phase==='wait')return say('A courier is waiting. Should I let them in?','Courier gate pe hai. Aane doon?');
  if(visit)return visit.phase==='out'?'The visitor is leaving.':visit.phase==='arrive'?'Someone’s approaching the gate.':'I’m supervising the delivery.';
  return say('All clear. I’m watching the grounds.','Sab theek hai. Main patrolling kar raha hoon.')
 }
 function decide(yes){
  if(visit?.kind!=='courier'||visit.phase!=='wait')return gateMessage();
  yes=yes&&!danger();visit.phase=yes?'in':'out';visit.since=clock;
  const s=yes?'I’ll escort the courier inside.':'Entry refused. The courier is leaving.';
  remember(2,s);return s
 }
 function security(a,dt){
  if(!visit&&clock>=gateTimer&&!danger()){
   const kind=++db.events%2===0?'intruder':'courier';
   visit={kind,phase:'arrive',x:kind==='intruder'?-14:14,z:55.5,since:clock};
   if(!visitor){
    visitor=XionCrew.resident(0,2,[0x686652,0x807857,0x302d2d],0,'field');
    scene.add(visitor.g)
   }
   visitor.g.name='Palace visitor / '+kind
  }
  if(!visit)return;
  const v=visit,g=visitor.g,guard=people[2],elapsed=clock-v.since;
  let speed=0;
  function walk(x,z,rate=1.65){
   const d=hypot(x-v.x,z-v.z);
   if(d<.04)return true;
   const f=min(1,dt*rate/d);
   g.rotation.y=Math.atan2(x-v.x,z-v.z);v.x+=(x-v.x)*f;v.z+=(z-v.z)*f;speed=rate;
   return false
  }
  if(v.phase==='arrive'){
   if(walk(-1.9,52.1)){
    v.phase='wait';v.since=clock;post(2,gateMessage(),true);
    if(v.kind==='intruder')for(const p of family()){
     if(!independent(p)&&!together()){p.until=0;feel(p.id,-3);remember(p.id,'Rafiq warned us and secured the house.')}
    }
   }
  }else if(v.phase==='wait'){
   if(v.kind==='intruder'){
    v.z=max(50.75,guard.z+1.57,v.z-dt*.62);
    if(elapsed>3&&hypot(guard.x-v.x,guard.z-v.z)<2.8||elapsed>20){
     v.phase='out';v.since=clock;alarmUntil=clock+8;
     const line='Intruder turned away. The family is safe.';
     remember(2,line);post(2,line);feel(2,2,3,1)
    }
   }else if(elapsed>58||danger())post(2,decide(false))
  }else if(v.phase==='in'){
   if(danger()){v.phase='out';v.since=clock}
   else if(gateOpen()&&walk(-1.8,43)){v.phase='delivery';v.since=clock}
  }else if(v.phase==='delivery'){
   if(elapsed>7||danger()){v.phase='out';v.since=clock;post(2,'Delivery received. I’ll see the courier out.')}
  }else if(v.z<55.62)walk(-1.9,55.65,2.24);
  else if(walk(-36,55.65,2.34)){g.visible=false;visit=null;gateTimer=clock+172;return}
  g.position.set(X+v.x,.05,Z+v.z);g.visible=range(a.pos,g.position)<(mobileMode?52:94);
  if(g.visible){
   visitor.pose(clock*6,speed,0,false,false,false,{time:clock});
   if(v.phase==='wait'&&v.kind==='intruder')visitor.react('cover',clock)
  }
 }
 function regime(p){
  const h=hour(),i=p.id;
  if(i===2){
   if(visit&&visit.phase!=='out')return visit.phase==='delivery'?[-1,44,'Receiving delivery',Math.PI]:
    [visit.kind==='intruder'?-2:0,49,visit.kind==='intruder'?'Blocking intruder':'Checking visitor',0];
   if(danger()||guardUntil>clock)return [0,48,'Securing the gate',0];
   return null
  }
  if(i===3)return errand?[2,48,'Fetching supplies',0]:null;
  if(p.going)return [i?-2:2,48,'Leaving for '+p.going.place.title,0];
  if(h>=22||h<6)return [i?-14:15,-36,'Sleeping',Math.PI];
  if(h===19)return [i?12:19,-16,'Family dinner',i?1.57:-1.57];
  if(i){
   if(h===7)return [-16,-32,'Packing school bag',0];
   if(h===16)return [-4,26,'Playing ball',0];
   if(h===17||h===18)return [-17,-30,'Homework',0]
  }else{
   if(h===8)return [19,-16,'Having breakfast',-1.57];
   if(h===9)return [4,3,'Morning walk',.6];
   if(h===12||h===13)return [19,-16,'Lunch',-1.57];
   if(h===14||h===15)return [10,-35,'Reading',1.57];
   if(h===20)return [-24,-15,'Watching TV',Math.PI];
   if(h===21)return [10,-35,'Reading',1.57];
   if(h===7||h===18)return [13,-22,h===7?'Making breakfast':'Making dinner',Math.PI];
   if(h===16)return [-7,24,'Watching Ayan play',1];
   if(h===17)return [-15,-30,'Helping with homework',-1.57]
  }
  return null
 }
 function animate(p){
  if(!p.g.visible)return;
  const m=p.rig.mounts,sleep=p.task==='Sleeping'&&!p.route.length&&p.until<=player.worldT;
  m.shadow.visible=!sleep;
  if(p.route.length)return;
  if(sleep){
   p.g.position.set(X+(p.id?-14.5:15.4),1.29,Z-38.33);p.g.rotation.set(-Math.PI/2,0,0)
  }else if(p.task==='Blocking intruder'){
   const arm=m.sides[0];p.g.rotation.y=0;
   arm.upper.rotation.set(-1.31,0,.12*arm.s);arm.fore.rotation.set(-.5,0,0);arm.hand.rotation.x=-.92
  }else if(/homework|breakfast|Packing|dinner/i.test(p.task)){
   for(const arm of m.sides){arm.upper.rotation.x=-.55;arm.fore.rotation.x=-.83+.17*sin(clock*4+arm.s)}
  }
 }
 function helper(a,dt){
  const p=people[3],g=p.g;
  if(a.city.cabs.privateCar){following=false;g.visible=false;return}
  if(!following)return;
  const d=range(a.pos,g.position);
  if(d>42||a.car||a.board||a.flight||danger()){following=false;p.mode=null;return}
  const speed=d>2.4?min(d-1.9,5):0;
  const x=a.pos.x-g.position.x,z=a.pos.z-g.position.z;
  if(speed){
   const pos=g.position.clone();pos.x+=dt*speed*x/d;pos.z+=dt*speed*z/d;
   a.city.resolve(pos,.33);
   if(![...a.park,...a.city.traffic].some(c=>c.pos&&range(c.pos,pos)<1.93))g.position.copy(pos)
  }
  g.visible=true;g.position.y=.05;g.rotation.set(0,Math.atan2(x,z),0);
  p.rig.pose(p.pace+=dt*speed*4,speed,0,false,false,false,{time:clock})
 }
 const independent=p=>!!(p.ride||p.away||p.exitPos||p.arriving||p.id===3&&(following||player?.city.cabs.privateCar));
 const allowed=()=>family().every(p=>!p.going&&!independent(p));
 function gateAccess(){
  if(visit?.kind==='courier'&&(visit.phase==='in'||visit.phase==='delivery'||visit.phase==='out'&&visit.z<51.6))return true;
  return family().some(p=>p.exitPos||p.arriving&&!danger()||!danger()&&p.going&&!p.away&&!p.ride&&p.z>41)
 }
 function tick(a,dt,here){
  player=a;if(!dt)return;
  clock+=dt;const was=day();db.time+=dt;
  if(day()!==was){
   info(0).money+=1200;info(1).money+=240;
   for(const c of db.contacts)c.anger=max(0,c.anger-8)
  }
  security(a,dt);
  const approach=!!(a.car&&range(a.pos,home)<19);
  if(approach&&!nearDrive&&!danger()&&clock-lastArrival>110){
   lastArrival=clock;
   const model=a.car.d.n||'car';
   remember(2,'I saw you arrive in the '+model+'.');
   speak(people[2],say('Welcome home. I’ll open the gate.','Welcome sir, gate khol raha hoon.'),a.worldT);
   if(!independent(people[1])&&!together()&&hour()>=6&&hour()<22){
    remember(1,'You came home in the '+model+'. Can we go for a ride?');
    people[1].wave=a.worldT+5
   }
  }
  nearDrive=approach;
  if(errand&&clock>=errand.when&&!danger()){
   const e=errand;errand=null;
   const label=e.item==='kits'?'First aid':'Meal';
   const paid=a.city.business.householdPurchase(e.id,e.price,'Charlie · '+label,e.item);
   post(3,paid?label+' delivered · '+rupees(e.price):'Insufficient funds. Order cancelled.')
  }
  helper(a,dt);
  for(const p of family()){
   outcome(a,p);
   if(!together()){
    destination(p);
    if(p.going)awayTick(a,p,dt)
   }
  }
  if(!here&&!a.board&&!a.flight&&clock>74&&clock>lastCall+165&&hour()>=6&&hour()<22&&!danger()&&!together()){
   const i=Math.floor(clock/165)%2;post(i,textFor(i),true)
  }
  if(here&&hour()===19&&!danger()&&allowed()&&!together()&&db.dinner!==day()&&range(a.pos,{x:X+15,z:Z-16})<7){
   db.dinner=day();for(const p of family()){feel(p.id,5,1,3,-5);remember(p.id,'We had dinner together at home.')}
   speak(people[0],say('I’m glad we could all eat together.','Saath mein dinner karke achha laga.'),a.worldT)
  }
  if(clock-lastSave>7){save();lastSave=clock}
  updateCall()
 }
 function draw(a,x,u,v,size){
  for(const p of family())if(p.away||p.ride||p.arriving){
   const pt=herePos(p),r=max(5,size*.94);
   x.save();x.beginPath();x.arc(u(pt),v(pt),r,0,Math.PI*2);x.fillStyle=p.id?'#f8c273':'#65edd6';x.fill();
   x.fillStyle='#0b1920';x.font='bold '+Math.round(r*1.35)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';
   x.fillText(names[p.id][0],u(pt),v(pt));x.restore()
  }
 }


 // Phone conversations pause the world just like the city desk. Only
 // deliberate, typed messages can leave the device, after session opt-in.
 const make=(tag,parent,label,cls='')=>{
  const n=document.createElement(tag);n.className=cls;if(label!==undefined)n.textContent=label;parent.append(n);return n
 };
 function close(){
  if(!phone.open)return;
  pending?.abort();pending=null;phone.close();resetKeys();
  if(player)player.map=false;page=-1
 }
 function action(parent,label,fn,cls=''){
  const b=make('button',parent,label,cls);b.type='button';
  b.onclick=()=>{
   if(!phone.open||!b.isConnected)return;
   const result=fn();if(result&&typeof result==='string'&&page>=0)post(page,result);
   save();if(phone.open)render()
  };return b
 }
 function open(i=-3){
  const a=player;if(!a||a.map||a.city.cabs.riding||a.board||a.law?.detained||a.flight||a.stun||a.evade)return;
  if(a.car&&abs(a.car.v)>2.5){toast('Park before using your phone');return}
  releaseLook();resetKeys();a.city.business.save();a.map=true;
  page=i===-3&&call>=0?call:i;
  if(page===call&&call>=0)voice(page,info(page).messages.at(-1)?.line||'Hello');
  call=-1;$('lifeCall').classList.add('hide');
  render();phone.showModal()
 }
 function ask(i,message){
  const c=info(i),line=textFor(i,message);
  post(i,line);voice(i,line);render()
 }
 async function send(i,s){
  const line=s.trim().slice(0,180);
  if(!line||pending||!phone.open)return;
  post(i,line,false,true);
  if(!remote){ask(i,line);return}
  const request=pending=new AbortController(),timer=setTimeout(()=>request.abort(),9000);
  render();
  try{
   const response=await fetch(remote,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:request.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({character:names[i],role:roles[i],language:db.language,
     activity:where(i),mood:mood(i),memory:info(i).memory,message:line})});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(typeof data.reply!=='string'||!data.reply.trim())throw Error();
   if(pending!==request)return;
   pending=null;const answer=data.reply.trim().slice(0,350);
   post(i,answer);voice(i,answer);render()
  }catch{
   if(pending!==request)return;
   pending=null;remote='';post(i,'Online conversation unavailable. Switched to offline replies.');ask(i,line)
  }finally{clearTimeout(timer)}
 }
 function gift(i,price,item){
  const c=info(i);
  if(!player.city.business.householdPurchase(player.id,price,names[i]+' · '+item))return 'Insufficient funds · Nothing spent.';
  if(item==='Pocket money')c.money+=price;
  feel(i,8,2,5,-9);
  const message=item==='Pocket money'?say('Thanks for the pocket money!','Pocket money ke liye thank you!'):
   i?say('I love my new model car!','Meri nayi toy car mast hai!'):say('The flowers made my day.','Phool bahut sundar hain!');
  remember(i,message);return message
 }
 function errands(i){
  const a=player;
  if(a.city.cabs.privateCar||danger())return 'I’m unavailable at the moment.';
  if(errand)return 'I’m already on an errand.';
  following=false;
  const price=i?300:120;
  if(a.city.business.available(a.id)<price)return 'You don’t have enough for that order.';
  errand={id:a.id,price,item:i?'kits':'food',when:clock+18};
  return 'I’ll deliver it in about 18 seconds. You’ll pay on delivery.'
 }
 function contactTools(i,wrap){
  const p=people[i],a=player,c=info(i);
  function go(q){close();mark(q);toast('GPS · '+q.title)}
  if(i===3){
   action(wrap,'Request a drive',()=>{
    if(a.city.cabs.active||a.city.cabs.privateCar||errand)return 'I’m finishing a job. Try again in a moment.';
    if(a.car||a.held||a.law?.selected||a.law?.stars||together())return 'Meet me on foot, unarmed, after your trip or pursuit.';
    close();a.city.cabs.open(true)
   },'primary');
   action(wrap,'Bring car & bike',()=>{
    if(a.city.cabs.privateCar||a.car||a.held||a.flying.length||a.city.venues.inside||a.city.cabs.active||errand)return 'Meet me outside on foot when your vehicles are free.';
    close();a.city.recall(a);toast('Charlie · Your car and bike are ready.')
   });
   action(wrap,following?'Return to palace':'Walk with me',()=>{
    if(a.city.cabs.privateCar||a.car||a.held||errand)return 'Wait until we’re both on foot.';
    if(!following&&range(a.pos,new V(X+p.x,0,Z+p.z))>12){
     go({title:'Charlie',x:X+p.x,z:Z+p.z});return
    }
    following=!following;
    if(following)p.g.position.set(X+p.x,.049,Z+p.z);
    return following?'I’ll stay close.':'I’ll meet you at the palace.'
   });
   action(wrap,'Fetch meal · ₹120',()=>errands(0));action(wrap,'First aid · ₹300',()=>errands(1))
  }else if(i===2){
   if(visit?.kind==='courier'&&visit.phase==='wait'){
    action(wrap,'Allow courier',()=>decide(true),'primary');action(wrap,'Deny entry',()=>decide(false))
   }
   action(wrap,'Gate report',()=>gateMessage());
   action(wrap,'Guard entrance',()=>{guardUntil=clock+120;return 'I’ll hold the main gate for two hours.'});
   action(wrap,'Call family home',()=>{for(const r of family())recallPerson(r);return 'I’ve asked them to come home.'});
   action(wrap,'Palace GPS',()=>go(a.city.spots[9]))
  }else{
   if(!c.plans){
    const place=i?a.city.spots[2]:find('threads');
    if(place)action(wrap,'Meet at '+place.title,()=>plan(i,place),'primary');
    action(wrap,'Plan a park trip',()=>plan(i,a.city.spots[1]))
   }else action(wrap,'GPS · '+c.plans.title,()=>go(c.plans),'primary');
   if(p.away||p.ride||p.going){
    action(wrap,'Come home',()=>recallPerson(p));
    action(wrap,'Locate '+p.name,()=>go({title:p.name,...herePos(p)}))
   }else action(wrap,'Palace GPS',()=>go(a.city.spots[9]));
   if(i)action(wrap,'Pocket money · ₹100',()=>gift(1,100,'Pocket money'));
   action(wrap,i?'Toy car · ₹250':'Flowers · ₹180',()=>gift(i,i?250:180,i?'Toy car':'Flowers'))
  }
 }
 function recallPerson(p){
  if(p.arriving)return 'I’m at the gate.';
  if(info(p.id).plans){info(p.id).plans=null;remember(p.id,'You called me back home.')}
  if(p.ride||p.away){p.recall=true;return 'I’ll come back on the next cab.'}
  if(p.going){p.going=null;p.exitPos=null;p.mode=null;p.route=[]}
  p.homeAfter=db.time+90;return 'I’m home.'
 }
 function config(main){
  make('h2',main,'Phone settings');
  const opts=make('div',main,undefined,'lifeTools');
  action(opts,db.language,()=>{db.language=db.language==='English'?'Hinglish':'English'});
  action(opts,db.voice?'Voice on':'Voice off',()=>{db.voice=!db.voice;if(!db.voice)window.speechSynthesis?.cancel()});
  make('p',main,'Voice uses available device voices and follows the game mute setting.');
  make('h3',main,'Optional online replies');
  make('p',main,'Offline by default. Connect a trusted HTTPS dialogue service for this session. Only typed messages and the fictional character’s name, role, mood, activity, memory and language are sent. The server must accept JSON and return a reply field. Never enter a key here.');
  const form=make('form',main,undefined,'lifeWrite'),url=make('input',form);
  url.type='url';url.placeholder='https://…';url.value=remote;url.setAttribute('aria-label','Dialogue service URL');
  make('button',form,remote?'Disconnect':'Connect').type='submit';
  form.onsubmit=e=>{
   e.preventDefault();if(remote){remote='';render();return}
   try{
    const u=new URL(url.value);
    if(u.protocol!=='https:'||u.password||u.username||u.search||u.hash)throw Error();
    remote=u.href;render()
   }catch{url.value='';url.placeholder='Use HTTPS without credentials'}
  };
  make('h3',main,'Household spending');
  for(const line of db.log.slice(0,7))make('p',main,line)
 }
 function render(){
  const i=page,c=info(i);
  phone.replaceChildren();
  phone.className=i===-3?'phoneLauncher':i===-5?'storyScreen':'';phone.scrollTop=0;
  const top=make('header',phone);
  action(top,i===-3?'Settings':i>=0?'‹ Family':'‹ Home',()=>{pending?.abort();pending=null;page=i===-3?-2:i>=0?-1:-3});
  make('b',top,'Day '+(day()+1)+' · '+fmt(db.time));
  action(top,'Close',close);
  const main=make('section',phone);
  if(i<=-3){
   player.city.systems.screen({page,main,make,action,close,setPage:p=>{page=p},wait:h=>{
    const before=day();db.time+=((h*60-db.time%1440+1440)%1440);
    if(day()!==before){
     info(0).money+=1200;info(1).money+=240;
     for(const c of db.contacts)c.anger=max(0,c.anger-8)
    }
    save()
   }});
   return
  }
  if(i===-2){config(main);return}
  if(i<0){
   make('h2',main,'Family');
   make('p',main,'Azure Palace  /  '+(danger()?'Security alert':visit?'Visitor at gate':'Secure'));
   for(const [j,name] of names.entries()){
    const card=action(main,undefined,()=>{page=j},'lifeContact');
    make('i',card,name[0],'lifePic tribute'+j);
    const label=make('span',card);
    make('b',label,name+' · '+roles[j]);make('small',label,where(j));
    make('strong',card,info(j).unread||'›')
   }
   make('p',main,'Mira & Ayan · Personal wallets');
   make('b',main,rupees(info(0).money)+'  /  '+rupees(info(1).money));return
  }
  c.unread=0;updateCall();
  const heading=make('div',main,undefined,'lifeRow');
  make('i',heading,names[i][0],'lifePic tribute'+i);
  const labels=make('div',heading);
  make('h2',labels,names[i]);make('small',labels,mood(i)+' · '+where(i));
  const stats=make('div',main,undefined,'lifeStats');
  for(const [k,label] of [['happy','Joy'],['trust','Trust'],['bond','Bond'],['anger','Anger']]){
   const n=make('span',stats,label+' '+c[k]);const b=make('i',n);b.style.width=c[k]+'%'
  }
  const feed=make('div',main,undefined,'lifeFeed');
  if(!c.messages.length)make('p',feed,'Call '+names[i]+' or send a message.');
  for(const m of c.messages.slice(-5))make('div',feed,m.line+'  ·  '+m.time,m.mine?'mine':'');
  if(pending)make('p',feed,'Waiting for a reply…');
  const form=make('form',main,undefined,'lifeWrite'),input=make('input',form);
  input.placeholder=remote?'Online message':'Ask where, plans, mood or memories';
  input.maxLength=180;input.setAttribute('aria-label','Message '+names[i]);
  make('button',form,'Send').type='submit';form.onsubmit=e=>{e.preventDefault();send(i,input.value)};
  const wrap=make('div',main,undefined,'lifeTools');
  action(wrap,'Call '+names[i],()=>{const reply=textFor(i);voice(i,reply);return reply},'call');
  contactTools(i,wrap);
  if(c.plans)make('p',main,'Meet at '+c.plans.title+' by '+fmt(c.plans.due));
  if(c.history.length){
   const journal=make('details',main);make('summary',journal,'Memories');
   for(const s of c.history)make('p',journal,s)
  }
  feed.scrollTop=feed.scrollHeight
 }
 phone.oncancel=e=>{e.preventDefault();close()};
 phone.onkeydown=e=>{e.stopPropagation();if(e.code==='Digit5'&&e.target.tagName!=='INPUT')close()};
 button.onclick=()=>open();$('lifeCall').onclick=()=>open(call>=0?call:-3);
 function start(a){
  household();player=a;clock=0;lastSave=0;lastCall=-75;nearDrive=false;lastArrival=-200;alarmUntil=guardUntil=0;gateTimer=44;
  button.classList.remove('hide');
  for(const p of people){
   Object.assign(p,{ride:null,arriving:null,going:null,away:null,recall:false,exitPos:null,homeAfter:0,stayUntil:0,nextCab:0});
   p.g.rotation.set(0,0,0);
   const saved=info(p.id).outing;
   if(p.id<2&&saved&&saved.until>db.time){
    const place=saved.title===academy.title?academy:a.city.spots.find(q=>q.title===saved.title);
    if(place){p.going={place,minutes:0,price:0,task:saved.task};p.away={...p.going,pos:new V(saved.x,0,saved.z),until:saved.until}}
   }
  }
  updateCall()
 }
 function exit(){
  if(phone.open)close();
  save();player=null;following=false;visit=errand=null;call=-1;remote='';
  if(visitor)visitor.g.visible=false;
  $('lifeCall').classList.add('hide');button.classList.add('hide');
  window.speechSynthesis?.cancel()
 }
 function dispatchStory(i,line,protect=false){
  if(protect)guardUntil=clock+120;
  remember(i,line);feel(i,3,3,2);post(i,line)
 }
 return {start,exit,tick,open,dispatchStory,chat,where,get residents(){return people},reportDanger,regime,animate,independent,allowed,gateAccess,draw,danger,
  get visitor(){return visit},get contacts(){return db.contacts},get time(){return db.time}}
}
