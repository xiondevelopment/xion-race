// Run with node tests/old-village.cjs. LOW=1 selects night and reduced detail.
const assert=require('node:assert/strict');
const {THREE:G,city,a,ctx,C}=require('./city-fixture.cjs');
const {village:v,palace}=city;
const car={pos:a.pos.clone(),h:0,v:0,m:{g:new G.Group()},d:{type:'car',body:'SUV',seatY:.54,seatZ:.44,L:4.94,w:2.04}};
a.park=[car];a.law={stars:0,armed:()=>false};a.pos.set(palace.x,0,-311);
car.pos.copy(a.pos);a.car=car;
const tick=()=>{a.worldT+=.033;palace.tick(a,.033,false)};
palace.enter(a,false);city.navigate(a,city.spots[9]);tick();
assert(palace.key('KeyN'));assert(palace.together);assert(a.dest===v.spot);
const passengers=()=>car.m.g.children.filter(q=>q.name.startsWith('Palace / '));
assert.deepEqual(passengers().map(p=>p.name),['Palace / Mira','Palace / Ayan']);
const outbound=city.route(a.pos,v.spot),inbound=city.route(v.spot,a.pos);
const length=points=>points.slice(1).reduce((d,p,i)=>d+Math.hypot(p.x-points[i].x,p.z-points[i].z),0);
assert(length(outbound)>4900&&length(inbound)>4900);
console.log('Road distances from palace and back',Math.round(length(outbound)),Math.round(length(inbound)));
assert(outbound.some(p=>p.x===590&&p.z===154));
const phases=new Set();
for(const dir of [1,-1]){
 car.v=2;
 for(let x=590; x<=4820;x+=1){
  const east=dir===1?x:5410-x,z=v.line(east);
  a.pos.set(east,0,z);
  if(x===590)car.pos.copy(a.pos);
  car.m.g.position.copy(car.pos);car.pos.copy(a.pos);
  car.h=Math.atan2(dir,v.line(east+dir)-z);
  city.constrain(car);
  assert(car.pos.distanceTo(a.pos)<.0001&&car.v===2,'SUV contact at '+east);
  if(x%14===0||x===590){v.tick(a);tick();C.position.copy(a.pos);city.woods()}
  phases.add(v.zone(east));
  for(const lane of [0,-3.1,3.1]){
   const p=new G.Vector3(east,0,z+lane);
   assert(!city.resolve(p,1.1,0,true),'blocked road at '+east+' in lane '+lane);
  }
  if(x%70===0)assert.equal(passengers().filter(q=>q.visible).length,2)
 }
 car.v=0;
 if(dir===1){
  assert.equal(v.buildings.length,26);
  assert.equal(v.horses.length,6);
  assert.equal(v.people.filter(p=>p.service).length,4);
  assert.equal(v.people.filter(p=>p.walk).length,12);
  assert.equal(city.zone(a.pos),'Old village');
  for(const side of [-1,1]){
   for(let x=-73;x<=73;x++)assert(!city.resolve(new G.Vector3(v.spot.x+x,0,v.spot.z+62*side),1.1,0,true),'side lane '+x);
   for(let z=-62;z<=62;z++)assert(!city.resolve(new G.Vector3(v.spot.x+73*side,0,v.spot.z+z),1.1,0,true),'cross street '+z)
  }
  a.car=null;a.pos.x+=2;tick();assert.equal(passengers().length,0);
  const party=city.scene.children.filter(q=>['Palace / Mira','Palace / Ayan'].includes(q.name));
  assert.equal(party.length,2);assert(party.every(q=>q.visible));
  for(let i=0;i<130;i++){a.pos.x+=.05;tick()}
  assert(party.every(q=>q.position.distanceTo(a.pos)<4.5),'family follow');
  for(const vendor of v.people.filter(p=>p.service)){
   a.pos.set(vendor.x,0,vendor.z+2.7);v.tick(a);
   assert.equal(v.contact?.name,vendor.name);
   assert(!city.resolve(a.pos,.36),'blocked vendor')
  }
  const house=v.buildings.find(b=>b.open);
  for(let i=0;i<=10;i+=.24)assert(!city.resolve(new G.Vector3(house.x,0,house.z+i*house.face),.36),'guest house');
  v.map(ctx,q=>q.x,q=>q.z,1,true);
  a.pos.copy(car.pos);a.car=car;tick();assert.equal(passengers().length,2)
 }
}
assert.deepEqual([...phases],['Kesar Pass','Kesar Lookout','Amber Dunes','Cedar Forest','Valley Farms','Old village']);
// The north shoulder opens onto the trail, with a barrier at the cliff.
for(const x of [1532,1550,1560,1586]){
 const z=v.line(x);
 const p=new G.Vector3(x,0,z-21);
 assert(!city.resolve(p,.36),'viewpoint path');
 p.z=z-60;assert(city.resolve(p,.36)&&p.z>z-27,'cliff guard');
}
const ridge=city.scene.getObjectByName('Kesar Pass to Old village');
let lowest=0,highest=0;
ridge.traverse(o=>{
 if(!o.geometry)return;
 if(o.isInstancedMesh){
  assert(o.count<=o.instanceMatrix.count);
  if(o.material.alphaTest>0)assert(o.instanceColor,'foliage needs instance colours on Three.js r128');
  assert(o.instanceMatrix.array.every(Number.isFinite),'invalid scenery instance')
 }else if(o.material?.customProgramCacheKey().endsWith('-village-mountain')){
  o.geometry.computeBoundingBox();
  const {min,max}=o.geometry.boundingBox;
  lowest=Math.min(lowest,min.y);highest=Math.max(highest,max.y)
 }
});
assert(lowest< -85&&highest>95,'mountain and valley relief');
a.pos.set(palace.x,0,-311);tick();assert(palace.key('KeyN'));
assert(!palace.together);assert.equal(passengers().length,0);
car.d.type='bike';assert(!palace.invite(a));
car.d.type='car';assert(palace.invite(a));palace.exit();
assert(!palace.together);assert.equal(passengers().length,0);
console.log('PASS · round trip, family, village, markets and guest house');
