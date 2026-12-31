// Use the real phone, city desk, venues, models and story state together.
const assert=require('node:assert/strict');
const {city,a,all,document,storage}=require('./city-fixture.cjs');
const {business,venues,palace,systems}=city;
const panel=document.getElementById('lifePanel'),desk=document.getElementById('cityDesk');
const vehicle=all.find(c=>c.d.type!=='bike'),bike=all.find(c=>c.d.type==='bike');
const location=id=>city.spots.find(p=>p.id===id);
const balance=()=>[0,2].map(id=>business.available(id));
const active=()=>systems.partners;
const friend=()=>city.scene.children.find(o=>o.userData.partner);
const passenger=c=>c.m.g.children.find(o=>o.userData.partner);
function frame(){
 a.time+=.04;a.worldT+=.04;
 venues.tick(a,.04,false,'');systems.tick(a,.04)
}
function visit(id,u=0,v=6){
 const b=venues.buildings.find(b=>b.spot.id===id);
 a.pos.set(b.x+b.s*u,0,b.edge-b.s*v);frame();
 assert.equal(venues.inside,b)
}
function stop(id){
 const p=location(id);a.pos.set(p.x,0,p.z);frame()
}
function press(label,root=panel){
 function find(n){
  if(n.tagName==='button'&&(n.textContent===label||n.children?.some(c=>c.textContent===label)))return n;
  for(const child of n.children||[]){const match=find(child);if(match)return match}
 }
 const b=find(root);assert(b,label);b.onclick()
}
function confirm(label){
 palace.life.open(-5);assert(panel.open);press(label);assert(!a.map)
}
Object.assign(a,{park:[],traffic:[],law:{stars:0,armed:()=>false,restore(n){this.health=n}},map:false,travel:0,pace:0,flying:[]});
a.pos.set(388,0,-316);palace.enter(a,false);systems.start(a);
const start=balance();
assert.equal(city.spots.filter(s=>s.owner===2).length,2);
assert(!friend());
palace.life.open();press('Faiz & Sujal');press('Invite Sujal to hang out');frame();
assert.equal(friend().name,'Best friend / Sujal');
const origin=friend().position.clone();
for(let i=0;i<55;i++){a.pos.x+=.12;frame()}
assert(friend().position.distanceTo(origin)>3);
assert(friend().position.distanceTo(a.pos)<3);
a.id=2;frame();assert.equal(friend().name,'Best friend / Faiz');
a.car=vehicle;frame();assert.equal(passenger(vehicle).name,'Best friend / Faiz');
assert(!friend());
a.car=bike;frame();assert(!passenger(vehicle));assert(!passenger(bike));
a.car=null;a.id=1;frame();assert(!friend());active().start();assert(!active().active);
a.id=0;active().invite(false);
visit('cove');assert.equal(friend().name,'Best friend / Sujal');
business.open();press('Rest in the villa',desk);assert.equal(a.law.health,100);
press('Faiz & Sujal · Best friends',desk);assert(panel.open);press('Close');
a.id=2;frame();assert(!friend());a.id=0;
stop('dock');assert(!friend());
visit('cove',9,10.9);business.open();press('Chai and breakfast',desk);press('Close',desk);
assert.equal(JSON.parse(storage.get('xion.city.accounts.1')).accounts[0].food,1);
visit('customs',0,8.9);vehicle.n=0;vehicle.pos.set(location('customs').x,0,location('customs').z);
a.park=[vehicle];business.open();press('Refill nitro · On the house',desk);press('Close',desk);
assert.equal(vehicle.n,1);a.park=[];
systems.story.start();
a.pos.set(388,0,-316);frame();systems.story.act();assert.equal(systems.story.step,1)
palace.life.open();press('Faiz & Sujal');press('Pause South Docks and start · Two Keys');
assert(!systems.story.active);assert.equal(a.dest.id,'cove');assert(!active().act());
for(let run=0;run<2;run++){
 const rural=!!run;
 if(rural){a.id=2;active().start();assert.equal(active().title,'The Valley Run')}
 visit('cove');assert(active().ready());confirm('Take the spare key');
 assert.equal(a.dest.id,'customs');assert(!active().act());
 if(!run){
  active().pause();assert(!a.dest);assert(!active().act());assert.equal(business.jointProgress().step,1);
  active().start();systems.exit();assert(!friend());systems.start(a);assert.equal(a.dest.id,'customs');
  assert.equal(systems.story.step,1);assert(!systems.story.active)
 }
 visit('customs');assert.equal(venues.inside.displays.length,2);
 assert(active().ready());confirm('Prepare the car');assert.equal(a.dest.id,'dock');
 stop('dock');assert(!active().act());a.car=bike;frame();assert(!active().act());
 vehicle.v=3;a.car=vehicle;frame();assert(!active().act());vehicle.v=0;
 a.law.stars=1;frame();assert(!active().act());a.law.stars=0;frame();
 assert(passenger(vehicle));confirm('Load the parts');
 assert.equal(a.dest.id,rural?'village':'hotel');assert(!active().act());
 if(rural)stop('village');
 else{stop('hotel');assert(!active().act());a.car=null;visit('hotel')}
 assert(active().ready());confirm('Hand over the delivery');
 assert(!active().active);assert(!business.jointStep(run,3));
 assert.deepEqual(balance(),start.map(n=>n+(run?70000:25000)));
 assert.equal(JSON.parse(storage.get('xion.city.accounts.1')).joint.runs,run+1);
 a.car=null;frame()
}
a.id=0;systems.story.start();assert.equal(a.dest.id,'hotel');assert.equal(systems.story.step,1);
a.pos.set(388,0,-316);a.car=vehicle;frame();assert(passenger(vehicle));
assert(palace.invite(a));frame();assert(!passenger(vehicle));
assert(palace.invite(a));frame();assert(passenger(vehicle));
systems.exit();assert(!friend());assert(!passenger(vehicle));
console.log('PASS · Faiz and Sujal, phone, walking, seating, properties, both deliveries, story and bank checkpoints');
