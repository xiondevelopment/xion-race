// Run with node tests/city-graphics.cjs from the game root.
const assert=require('node:assert/strict'),fs=require('node:fs');
const game=fs.readFileSync('game.js','utf8'),worker=fs.readFileSync('sw.js','utf8');
const city=fs.readFileSync('port-azure.js','utf8');
const start=game.indexOf('function adjustResolution(');
const end=game.indexOf('function frame(){requestAnimationFrame(frame);',start);
assert(start>=0&&end>start);
function display(mobileMode,innerWidth,innerHeight,cap=1){
 let perfFrames=0,perfStart=0,renderScale=cap;
 const R={setPixelRatio(n){assert(n>0&&n<=cap)},setSize(w,h){assert.equal(w,innerWidth);assert.equal(h,innerHeight)}};
 const renderCap=()=>cap;
 const adjust=eval(game.slice(start,end)+';adjustResolution');
 return (fps,freeRoam=true)=>{
  for(let i=0;i<20;i++){
   perfFrames=fps*3-1;
   adjust(perfStart+3000,freeRoam)
  }
  return +renderScale.toFixed(2)
 }
}
const desktop=display(false,1920,1080);
assert.equal(desktop(32),1);
assert.equal(desktop(19),.84);
assert.equal(desktop(45),1);
assert.equal(display(false,3840,2160)(19),.68);
assert.equal(display(false,1440,900,2)(60),2);
assert.equal(display(true,1024,600)(19),.68);
assert.equal(display(true,1024,600)(19,false),1);
for(const asset of ['scenery/avenue.webp','scenery/interiors.webp']){
 assert(city.includes("'./"+asset+"'"),asset+' is unreferenced');
 assert(worker.includes("'"+asset+"'"),asset+' missing from offline cache');
 const bytes=fs.readFileSync(asset);
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
}
console.log('PASS · desktop clarity, phone scaling, race isolation and offline city textures');
