// Run from the repository root. LOW=1 runs the smaller night-time cast.
const assert=require('node:assert/strict');
const {city,a,all,THREE:G,XionCrew,XionMotion,createStreetPlay,setCars}=require('./city-fixture.cjs');
const {gangs,rides}=city,V=G.Vector3;

Object.assign(a,{park:[all[0],all[8]],traffic:[all[9],all[10],all[2]],pace:0,flying:[],
 avatar:XionCrew.create(0),law:createStreetPlay(city)});
a.law.start(a);
setCars([...a.park,...a.traffic]);
a.park.forEach((c,i)=>c.pos.set(0,0,90+i*7));
a.traffic.forEach((racer,i)=>{city.traffic[i].racer=racer;city.traffic[i].model=racer.i});
function solidAt(p){
 const q=p.clone();
 assert(city.resolve(q,.36),'missed contact at '+p.toArray());
 assert(q.distanceTo(p)>.001);
 assert(!city.resolve(q,.36),'unresolved penetration at '+p.toArray())
}
const pole=[...city.solids.values()].flat().find(b=>b.round&&b.h===7.6&&b.x>-40&&b.x<40);
assert(pole);solidAt(new V(pole.x,0,pole.z));
const post=new V(636,0,city.village.line(636)+9);
a.pos.copy(post);for(let i=0;i<5;i++)city.village.tick(a);
solidAt(post);
for(const c of a.park)solidAt(c.pos);
solidAt(city.parked[0].pos);
const v=city.traffic[2];
v.placed=true;v.h=Math.PI*.37;v.pos.set(0,0,51);
const side=new V(Math.cos(v.h),0,-Math.sin(v.h));
const p=v.pos.clone().addScaledVector(side,4);
for(let i=0;i<80;i++){
 p.addScaledVector(side,-.32);city.resolve(p,.36);
 assert(p.clone().sub(v.pos).dot(side)>1.36,'sprinted through an angled car')
}
const unit={pos:new V(0,0,65),drive:0,active:true,trim:new G.Group(),car:{g:new G.Group()},rig:{g:new G.Group()}};
unit.body={pos:unit.pos,h:0,model:2};a.law.units.push(unit);
solidAt(unit.pos);unit.active=false;
// Roll a moving NPC up to the player and hold it there, even at high speed.
v.seg=v.path.findIndex(e=>e.a.x===0&&e.a.z===0);
if(v.seg<0)v.seg=0;
v.s=44;v.v=19;city.locate(v);
const forward=new V(Math.sin(v.h),0,Math.cos(v.h));
a.pos.copy(v.pos).setY(0).addScaledVector(forward,6);
a.heading=v.h+Math.PI;
assert.equal(rides.candidate(a)?.v,v);
rides.use(a);assert(v.stopUntil>a.worldT);assert(!a.board);
for(let i=0;i<45;i++){
 a.worldT+=.05;city.roadLife(a,.05,false,false);
 assert(!city.footContact(v,a.pos,.36,0),'driver crossed player');
 assert(a.pos.clone().sub(v.pos).dot(forward)>2.5)
}
assert.equal(v.v,0);
const path=XionMotion.approach(a,v,false);
assert(path&&path.corner!==path.start,'use a corner to get around the hood');
function animate(){
 assert(a.board);
 for(let i=0;i<180&&a.board;i++){
  a.time+=.033;a.worldT+=.033;
  a.board.frame(.033);rides.driver(a,.033);
  assert(Number.isFinite(a.pos.x+a.pos.z));
 }
 assert(!a.board)
}
function leave(){
 XionMotion.board(a,a.car,true);animate();assert(!a.car);
 assert(!city.resolve(a.pos,.36),'blocked exit')
}
rides.use(a);animate();
assert.equal(a.car,all[2]);assert.equal(a.law.stars,1);assert(!v.placed);
assert(!a.traffic.includes(a.car));assert.equal(a.traffic[2],v.racer);
assert.equal(new Set([...a.park,...a.traffic]).size,5);
leave();
rides.use(a);animate();assert.equal(a.law.stars,1,'re-entering a taken car');leave();
a.worldT+=10;
for(let i=0;i<24&&!v.placed;i++){a.worldT+=2;rides.recycle(a)}
assert(v.placed&&v.pos.distanceTo(a.pos)>240,'restore traffic out of view');
// Take a parked pickup, a motorcycle and a patrol car.
for(const i of [17,8]){
 const q=city.parked.find(c=>c.pos.x>4700&&c.model===i);assert(q);
 a.pos.copy(q.pos).setY(0);a.pos.z+=1.7;
 for(let n=0;n<16;n++)city.village.tick(a);
 assert.equal(rides.candidate(a)?.v,q);
 rides.use(a);animate();assert.equal(a.car,all[i]);assert(!city.parked.includes(q));leave()
}
unit.active=true;a.pos.copy(unit.pos);a.pos.x+=1.7;rides.use(a);animate();
assert.equal(a.car,all[2]);assert.equal(a.law.stars,5);assert(!unit.active);
leave();rides.reset();
assert.equal(city.parked.filter(v=>v.returnable).length,0);
for(const b of gangs.bases){
 assert(city.spots.includes(b));a.pos.set(b.x,0,b.z-9);
 assert.equal(city.route(a.pos,b).at(-1),b);
 gangs.tick(a,.033,false);assert.equal(gangs.phase,'approach');
 assert(new Set(gangs.active.map(p=>p.team)).size===2);
 const start=gangs.score[0]+gangs.score[1];
 for(let i=0;i<1000&&gangs.phase!=='hold';i++){
  a.worldT+=.033;gangs.tick(a,.033,false)
 }
 assert(gangs.active.some(p=>!p.hp));assert.equal(gangs.phase,'hold');
 assert.equal(gangs.score[0]+gangs.score[1],start+1);
 const winner=gangs.active.find(p=>p.hp);
 assert(winner);
 a.pos.copy(winner.pos);a.pos.z-=1.04;a.heading=0;
 a.law.settleFine();
 a.law.key('KeyJ');
 for(let i=0;i<12;i++){a.time+=.033;a.law.prepare(.033)}
 assert(gangs.active.some(p=>p.agro>0),'street combat must target rivals');
 a.pos.set(0,0,0);gangs.tick(a,.03,false);assert.equal(gangs.active.length,0)
}
console.log('PASS · poles, parked and moving vehicles, braking, driver removal, boarding, roster swaps and both rival territories')
