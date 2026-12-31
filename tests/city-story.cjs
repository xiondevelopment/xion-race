// Run with node tests/city-story.cjs. Use the actual venues and rival actors.
const assert=require('node:assert/strict');
const {city,a,createDocksStory,cityForecast,citySunlight,storage}=require('./city-fixture.cjs');
const {business,palace,venues,gangs}=city;
assert.equal(citySunlight(720).day,1);
assert.equal(citySunlight(0).day,0);
assert(Math.abs(citySunlight(1439.99).day-citySunlight(0).day)<.001);
assert.equal(cityForecast(442,'Auto').kind,'Clear');
assert.equal(cityForecast(640,'Auto').kind,'Storm');
assert.equal(cityForecast(720,'Rain').rain,.64);
Object.assign(a,{park:[],traffic:[],law:{stars:0,armed:()=>false},map:false,y:0,travel:0,pace:0,flying:[]});
a.pos.set(388,0,-316);palace.enter(a,false);
function visit(id){
 const b=venues.buildings.find(b=>b.spot.id===id);
 a.pos.set(b.x,0,b.edge-b.s*8.4);venues.tick(a,.04,false,'');
 assert.equal(venues.contact.service,id)
}
function outside(p){
 a.pos.set(p.x,0,p.z);venues.tick(a,.04,false,'')
}
const initial=business.available(0);
let story=createDocksStory(a);
a.id=1;story.start();assert(!story.active);
a.id=0;story.start();assert.equal(a.dest.title,'Azure Palace');
assert.equal(city.parked.filter(v=>v.evidence).length,1);
a.law.stars=1;story.act();assert.equal(story.step,0);a.law.stars=0;
story.act();assert.equal(story.step,1);assert.match(palace.life.contacts[2].memory,/Riya/);
visit('hotel');story.act();assert.equal(story.step,2);
story.pause();assert(!a.dest);story=createDocksStory(a);assert(!story.active);
story.start();outside(story.target);gangs.tick(a,.03,false);
assert(gangs.active.length);story.tick(3);assert.equal(story.recording,.5);
a.law.selected=1;story.tick(2);assert.equal(story.recording,0);
a.law.selected=0;
for(let j=0;j<62;j++){a.worldT+=.1;gangs.tick(a,.1,false);story.tick(.1)}
assert.equal(story.step,3);assert.equal(a.dest.id,'police');
const key='xion.manifest.1',checkpoint=storage.get(key);
for(const choice of ['camera','late','patrol']){
 storage.set(key,checkpoint);story=createDocksStory(a);
 visit('police');story.act(choice==='patrol'?choice:'camera');
 if(choice!=='patrol'){
  assert.equal(story.step,4);story.tick(5);
  story=createDocksStory(a);assert.equal(story.timer,'95s');
  if(choice==='late'){story.tick(96);assert(!story.timer)}
  outside(story.target);story.act()
 }
 assert.equal(story.step,5);assert.equal(city.parked.filter(v=>v.evidence).length,2);
 outside(story.target);assert.match(story.act('472'),/try again/);
 assert.equal(story.step,5);story.act('427');assert.equal(story.step,6);
 assert(!createDocksStory(a).active);assert(!city.parked.some(v=>v.evidence));
 assert.equal(business.available(0)-initial,195000,'chapter payments must not duplicate');
 assert.match(palace.life.contacts[0].memory,/safe/)
}
console.log('PASS · daylight, weather, family, gang encounter, police choice, timeout, saves and one-time payments');
