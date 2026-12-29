// Run from the repository root. LOW=1 exercises reduced detail at night.
const assert=require('node:assert/strict');
const {city,a,THREE:G}=require('./city-fixture.cjs');
const air=city.airport,[cityField,valley]=air.fields;
assert(city.spots.includes(cityField.spot)&&city.spots.includes(valley.spot));
assert(city.route(cityField.spot,valley.spot).length>300);
assert(city.route(valley.spot,cityField.spot).length>300);
const p={owned:[],cash:5000,bank:0};
const actions=new Map();
const ui={close(){},el(){},money:n=>String(n),action(label,fn){actions.set(label,fn)},
 buy(label,price,fn){actions.set(label,()=>{if(p.cash<price)return false;p.cash-=price;fn();return true})}};
a.law={stars:0,selected:0,armed:()=>false};
function advance(frames=1){
 for(let i=0;i<frames;i++){a.worldT+=1/30;air.tick(a,1/30,false)}
}
function options(){
 actions.clear();
 assert(air.menu(a,p,ui));
 return [...actions.keys()]
}
function select(prefix){
 const name=options().find(k=>k.startsWith(prefix));
 assert(name,prefix);
 return actions.get(name)()
}
for(const f of air.fields){
 const walk=d=>a.pos.set(f.x,0,f.z-f.s*d);
 if(f===valley){
  walk(0);
  for(let k=0;k<8;k++)city.village.tick(a)
 }
 for(let i=f===valley?-120:-48;i<=18;i++){
  const q=walk(i);
  assert(!city.resolve(q,.38),'Approach blocked at '+i);
 }
 assert(city.resolve(walk(0),1.1,0,true),'Vehicles must stop at the door');
 assert(city.resolve(walk(20),.38),'Unbooked passenger at the gate');
 walk(18);advance();
 assert.equal(select('Buy Meridian'),false);
 assert.deepEqual(p.owned,[]);
 select('Check in');
 assert.equal(p.cash,5000,'Reservation charged before boarding');
 a.law.stars=1;advance(44);
 assert.match(air.prompt(a).label,/wanted/);
 assert(f.barrier.h>0);
 assert.deepEqual(options(),[]);
 a.law.stars=0;a.law.selected=1;advance(44);
 assert.match(air.prompt(a).label,/Holster/);assert(f.barrier.h>0);
 a.law.selected=0;advance(15);
 assert(f.barrier.h>0,'Gate should stay closed during the scan');
 advance(26);
 assert(f.barrier.h<0);
 for(let i=18;i<=34;i++)assert(!city.resolve(walk(i),.38),'Blocked after screening at '+i);
 advance();assert(options().some(k=>k==='Board flight'));
 a.law.selected=1;advance();
 assert.equal(air.locate(a.pos).v,15,'Weapon in departure lounge');
 a.law.selected=0;walk(32);advance();
 assert.equal(air.locate(a.pos).v,15,'Bypassed security');
 walk(18);advance(40);a.id=1;advance();
 assert(f.barrier.h>0,'Other traveller inherited clearance');
 a.id=0;air.reset(a)
}
a.pos.set(0,0,-620);advance();p.cash=1400000;
for(const jet of ['Meridian','Velour']){
 assert(select('Buy '+jet));assert(!options().some(k=>k.startsWith('Buy '+jet)));
 select('Check in · '+jet);select('Cancel reservation')
}
assert.deepEqual(p.owned,['meridian','velour']);assert.equal(p.cash,0);
for(const from of [0,1]){
 const dest=air.fields[1-from];
 let last=air.track(from,0);
 for(let i=1;i<=11900;i++){
  const t=i/100,q=air.track(from,t);
  assert(q.y>=0&&q.distanceTo(last)<1.1,'Flight path jump at '+t);
  if(t>=26&&t<=38)assert.equal(q.z,air.fields[from].z-air.fields[from].s*223);
  if(t>=94&&t<=105)assert.equal(q.z,dest.z-dest.s*223);
  if(t>=56&&t<=75)assert(q.y>290);
  // Sample the same triangles as the trees. Check both wingtips over the
  // coastal ridge and the eastern pass before reaching the flat runway.
  if(q.x>=604&&q.x<4000){
   for(const offset of [-19,0,19]){
    const terrain=city.village.ground(q.x,q.z+offset);
    assert(q.y-terrain>25,'Terrain too close at '+q.x+' on flight from '+from)
   }
  }
  last=q
 }
 assert(last.distanceTo(new G.Vector3(dest.x,0,dest.z))<90&&last.y===0)
}
console.log('PASS · City Airport, taxi paths, routes, access control, jet sales and both approaches');
