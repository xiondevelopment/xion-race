// Run with node tests/household.cjs from the project root.
const assert=require('node:assert/strict');
const {city,a,document,storage}=require('./city-fixture.cjs');
const {palace,business}=city,{life}=palace;
const phone=document.getElementById('lifePanel');
Object.assign(a,{park:[],traffic:[],law:{stars:0,armed:()=>false},map:false,y:0,travel:0,pace:0,flying:[]});
a.pos.set(388,0,-326);
palace.enter(a,false);
const [mira,ayan,rafiq,charlie]=life.residents;
assert.deepEqual(life.residents.map(p=>p.name),['Mira','Ayan','Rafiq','Charlie']);
function tick(){
 a.time+=.1;a.worldT+=.1;palace.tick(a,.1,false);city.roadLife(a,.1,false,false);
 const v=life.visitor;
 if(v?.kind==='intruder')assert(v.z>=50.74,'Stranger crossed the gate');
 for(const p of life.residents)assert(Number.isFinite(p.g.position.length()))
}
function until(fn,seconds){
 for(let i=0;i<seconds*10&&!fn();i++)tick();
 assert(fn(),fn.toString()+' at '+life.time)
}
function click(text){
 const find=n=>n.textContent===text?n:n.children.map(find).find(Boolean);
 const b=find(phone);assert(b,text);b.onclick()
}
const [wife,son,guard,driver]=life.contacts;
const initial=life.time;
palace.tick(a,.1,true);assert.equal(life.time,initial);
life.open(3);assert(a.map&&phone.open);
click('Fetch meal · ₹120');click('Close');assert(!a.map);
until(()=>driver.messages.some(m=>m.line.includes('delivered')),22);
assert.equal(business.available(0),4880);
life.open(1);click('Pocket money · ₹100');click('Close');
assert.equal(son.money,740);assert.equal(business.available(0),4780);
until(()=>life.visitor?.phase==='wait',52);
assert.equal(life.visitor.kind,'courier');
life.open(2);click('Allow courier');click('Close');
until(()=>life.visitor.phase==='delivery',12);
assert(life.visitor.z<49);
// The night map starts at 18:40. Check the evening schedule in that scene
// and keep the morning school and shopping sequence on the daylight map.
if(process.env.LOW){
 assert.equal(initial,18*60+40);
 assert.equal(ayan.task,'Family dinner');
 until(()=>life.visitor?.kind==='intruder',210);
 assert(life.danger());assert.equal(rafiq.task,'Blocking intruder');
 until(()=>life.visitor?.phase==='out',35);
 assert.match(guard.memory,/turned away/);
 until(()=>ayan.task==='Sleeping'&&mira.task==='Sleeping',160);
 assert(life.allowed());assert.equal(son.money,740);
 assert.equal(business.available(0),4780);
 palace.exit();assert(!charlie.g.visible);
 console.log('PASS · Nighttime household, delivery, dinner, security and bedtime');
 return
}
until(()=>ayan.ride?.stage==='riding',65);
assert(!palace.canInvite({...a,car:{d:{type:'car'},v:0}}));
until(()=>ayan.away,70);assert.equal(ayan.away.place.title,'Xion Academy');
assert(son.money<740);
until(()=>mira.ride,135);
until(()=>life.visitor?.kind==='intruder',170);
assert(life.danger());assert.equal(rafiq.task,'Blocking intruder');
until(()=>life.visitor?.phase==='out',35);
assert.match(guard.memory,/turned away/);
until(()=>mira.away,120);
assert.equal(mira.away.place.title,'Xion Threads');assert(wife.money<3800);
until(()=>life.allowed(),235);
assert.equal(business.available(0),4780);
life.reportDanger(a);tick();
assert.equal(mira.task,'Taking shelter');assert.equal(ayan.task,'Taking shelter');
assert.equal(rafiq.task,'Securing the gate');
until(()=>!life.danger(),38);
life.open(0);click('Plan a park trip');click('Close');
assert.equal(wife.plans.title,'Halo Park');
until(()=>mira.away?.place.title==='Halo Park',270);
a.pos.copy(mira.away.pos);tick();assert.equal(wife.plans,null);
assert.match(wife.memory,/kept/);
palace.exit();assert(!charlie.g.visible);
const saved=JSON.parse(storage.get('xion.household.v1'));
assert.equal(saved.contacts[0].memory,wife.memory);
console.log('PASS · Home phone, errands, child wallet, visitors, intruder, shelter, school, shopping, return rides, meet-up and saved memory');
