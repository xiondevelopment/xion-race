// Run with node tests/city-graphics.cjs from the game root.
const assert=require('node:assert/strict'),fs=require('node:fs');
const game=fs.readFileSync('game.js','utf8'),worker=fs.readFileSync('sw.js','utf8');
const city=fs.readFileSync('port-azure.js','utf8');
const html=fs.readFileSync('index.html','utf8'),fx=fs.readFileSync('postfx.js','utf8');
const start=game.indexOf('function renderCap('),end=game.indexOf('let renderScale=',start);
assert(start>=0&&end>start);
const scale=new Function('R','innerWidth','innerHeight','devicePixelRatio','roamFramebufferLimit','mobileMode','low','ultra','navigator','clamp',
 game.slice(start,end)+';return renderCap()');
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function density(w,h,dpr,world=true,mobile=false,maxSize=8192){
 return scale({freeRoamUltra:world},w,h,dpr,maxSize,mobile,false,true,{},clamp)
}
assert.equal(density(1920,1080,1),1);
assert.equal(density(3840,2160,1),1);
assert.equal(density(1440,900,2.5),2.5);
assert.equal(density(640,480,2),2);
assert.equal(density(3840,2160,3),8192/3840,'respect the actual GPU limit');
assert.equal(density(1440,900,2.5,false),2,'original race cap');
assert(density(1920,1080,2,false,true)<2,'mobile race budget stays active');
assert(!html.includes('walkPad')&&!city.includes('padLabels'));
assert(!game.slice(game.indexOf('function roamTick('),game.indexOf('const touchKeys=')).includes('tiltValue'));
assert(game.includes("if(mobileMode&&mode==='race'")&&game.includes('adjustRaceResolution(now)'));
assert(!city.includes('mobileMode')&&!city.includes('resized.get(original)'));
assert(city.includes('min(R.capabilities.maxTextureSize,4096)'));
assert(game.includes('if(!storyActive&&mobileMode)return;'));
assert(game.includes('worldGraphics(false)'));
// Switching modes at identical viewport size must also reconfigure the depth pass.
const s0=fx.indexOf('let W=0,H=0,last=0,worldPass;'),s1=fx.indexOf('R.render=(S,C)=>',s0);
assert(s0>0&&s1>s0);
const sizes=[],ao={uniforms:{pixel:{value:{set(){}}}}};
const sizeTargets=new Function('ao','occlusion','useAO','full','mips',fx.slice(s0,s1)+';return sizeTargets;')(
 ao,{setSize(w,h){sizes.push([w,h])}},true,{setSize(){}},[]);
for(const world of [false,true,false]){
 sizeTargets(1921,1081,world);
 assert.equal(ao.defines.AO_TAPS,world?18:12);
 assert.equal(ao.defines.TRACE_STEPS,world?28:19)
}
assert.deepEqual(sizes,[[961,541],[1921,1081],[961,541]]);
for(const asset of ['scenery/avenue.webp','scenery/interiors.webp']){
 assert(city.includes("'./"+asset+"'"),asset+' is unreferenced');
 assert(worker.includes("'"+asset+"'"),asset+' missing from offline cache');
 const bytes=fs.readFileSync(asset);
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
}
console.log('PASS · Free Roam native density, PC inputs, full-resolution lighting, race isolation and offline textures');
