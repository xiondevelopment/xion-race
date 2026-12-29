// Run with node tests/city-venues.cjs. Use LOW=1 or MOB=1 to test smaller lots.
const assert=require('node:assert/strict');
const {THREE,ctx,city,a,C}=require('./city-fixture.cjs');
const venues=city.venues;
assert.equal(venues.buildings.length,8);
let count=0;
for(const b of venues.buildings){
 if(['motors','threads'].includes(b.spot.id))continue;
 function visit(u,v,room=''){
  a.pos.set(b.x+b.s*u,0,b.edge-b.s*v);
  venues.tick(a,.033,false,room)
 }
 for(let v=-6;v<=7;v+=.25){
  visit(0,v);
  assert(!city.resolve(a.pos,.36),b.spot.title+' doorway');
  if(v===0){
   assert.equal(b.gap,1);
   assert(city.resolve(a.pos.clone(),1,0,true),'vehicle barrier')
  }
 }
 count+=b.staff.length;
 // The camera must stop on the near side of the facade, then ease back out.
 visit(6,1);a.footView={};a.boomLength=null;
 C.position.copy(a.pos).add(new THREE.Vector3(0,2,4*b.s));city.camera(a,.033);
 assert((b.edge-C.position.z)*b.s>.15,'camera in wall');
 const short=a.boomLength;
 visit(0,5);C.position.copy(a.pos).add(new THREE.Vector3(0,2,4*b.s));city.camera(a,.033);
 assert(a.boomLength>short&&a.boomLength<4,'camera recovery');
 venues.minimap(a,ctx,312,312);
 for(const room of b.suites.length?['','Deluxe','Penthouse']:['']){
  visit(0,-6,room);
  // Flood fill from the pavement in half-metre steps with the player's
  // actual radius. Check the service side of every counter and both locks.
  const point=new THREE.Vector3(),width=Math.ceil(b.w)*2+5,mid=width>>1;
  const marked=new Uint8Array(width*Math.ceil((b.d+7)*2)),queue=[mid];
  for(let i=0;i<queue.length;i++){
   const index=queue[i],u=(index%width-mid)*.5,v=Math.floor(index/width)*.5-6;
   if(marked[index]||v< -6||v>b.d||Math.abs(u)>b.w/2)continue;
   point.set(b.x+b.s*u,0,b.edge-b.s*v);
   marked[index]=city.resolve(point,.36)?1:2;
   if(marked[index]===2)queue.push(index-1,index+1,index-width,index+width)
  }
  for(const p of [...b.staff,...b.atms]){
   const v=p.v-(b.atms.includes(p)?1.5:2.35);
   const reachable=marked[mid+Math.round(p.u*2)+Math.round((v+6)*2)*width]===2;
   const allowed=p.service!=='suite'||room===(p.u<0?'Deluxe':'Penthouse');
   assert.equal(reachable,allowed,p.name+' '+room);
   if(!allowed)continue;
   visit(p.u,v,room);
   assert(venues.contact===p,p.name+' interaction');
   assert(!city.resolve(a.pos,.36),p.name+' blocked');
   if(p.actor)assert(p.actor.g.visible&&p.actor.g.parent===b.root)
  }
 }
 visit(0,-120);assert(!b.root.parent,'distant interior still attached')
}
assert.equal(count,17);
console.log('PASS · 6 venues, 17 staff, ATMs, hotel locks, camera and vehicle barriers');
