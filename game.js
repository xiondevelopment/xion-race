const $=i=>document.getElementById(i),clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const CARS=[
{n:'Inferno 750',col:0xff7a00,L:4.5,w:2,hh:1.1,sp:2,max:80,acc:27,hand:1,desc:'Papaya-orange supercar. Balanced and forgiving.'},
{n:'Nocturne R',col:0x1b3cff,L:4.4,w:2.02,hh:1.08,sp:2,max:77,acc:31,hand:1.12,desc:'Track-bred coupe with a huge wing. Fastest out of corners.'},
{n:'Solaris X',col:0xf2f3f5,L:4.4,w:2.02,hh:1.05,sp:2,max:84,acc:23,hand:.92,desc:'Mid-engine missile. Highest top speed, twitchy at the limit.'},
{n:'Emeraude S',col:0x0fa86b,L:4.5,w:2,hh:1.1,sp:2,max:78,acc:28,hand:1.05,desc:'Lightweight and sharp. Easy to place in tight turns.'},
{n:'Titan XT',col:0xc1121f,L:4.6,w:2.14,hh:1.3,sp:2,max:70,acc:33,hand:.9,roof:1.28,wr:1.18,wing:0,desc:'Tall off-road brute on big wheels. Huge pull, low top speed.'},
{n:'Viper GT',col:0x6a1fb5,L:4.85,w:2.04,hh:1.05,sp:2,max:86,acc:25,hand:.95,stripe:1,desc:'Long-nose muscle car with racing stripes. Strong on straights.'},
{n:'Pulse E',col:0x00c2d1,L:3.9,w:1.9,hh:1.1,sp:2,max:72,acc:36,hand:1.2,roof:1.12,wing:0,desc:'Small electric hatch. Quickest launch and sharpest turning.'},
{n:'Phantom LM',col:0x14161c,L:4.95,w:2.1,hh:1,sp:2,max:92,acc:21,hand:.88,roof:.9,wing:2,stripe:1,desc:'Low endurance racer. Fastest of all, slow to get going.'},
{n:'Ducati Corse V4',col:0xd71924,L:2.82,w:.88,hh:1.68,sp:2,max:104,acc:39,hand:1.42,type:'bike',desc:'Red-and-white superbike inspired by the Ducati Panigale racing design.'},
{n:'XION Apex RR',col:0x1647a8,L:2.82,w:.88,hh:1.68,sp:2,max:109,acc:36,hand:1.32,type:'bike',style:'aero',desc:'Long-range aerodynamic superbike.'},
{n:'XION Street V',col:0x34383d,L:2.82,w:.88,hh:1.68,sp:2,max:89,acc:43,hand:1.58,type:'bike',style:'naked',desc:'Exposed-frame streetfighter with rapid acceleration.'},
{n:'XION Falcon GP',col:0xe4b52a,L:2.82,w:.88,hh:1.68,sp:2,max:113,acc:35,hand:1.28,type:'bike',style:'gp',desc:'Grand Prix prototype with aggressive aero.'},
{n:'XION Carbon ZX',col:0x15191f,L:2.82,w:.88,hh:1.68,sp:2,max:101,acc:41,hand:1.48,type:'bike',style:'carbon',desc:'Dark lightweight track machine.'},
{n:'Atlas Ridge',body:'SUV',col:0x477769,L:4.94,w:2.04,hh:1.87,wr:1.09,seatY:.54,seatZ:.44,wing:0,max:61,acc:22,hand:.84,desc:'Trail SUV with roof bars, protective cladding and a tall driving position.'},
{n:'Meridian S',body:'SUV',sport:true,col:0x263e63,L:4.76,w:1.99,hh:1.71,wr:1.04,seatY:.43,seatZ:.39,wing:1,max:72,acc:29,hand:1.02,desc:'Performance crossover with a tapered roof and panoramic glass.'},
{n:'Regent LX',body:'Sedan',col:0xbfc8cf,L:5.02,w:1.93,hh:1.49,wr:.91,seatY:.24,seatZ:.43,wing:0,max:67,acc:24,hand:.96,desc:'Long-wheelbase executive sedan with satin trim and a quiet touring setup.'},
{n:'Vela RS',body:'Sedan',sport:true,col:0x982239,L:4.69,w:1.91,hh:1.41,wr:.9,seatY:.19,seatZ:.39,wing:1,max:79,acc:32,hand:1.16,desc:'Low sports sedan with a deck lip, black trim and twin exhausts.'},
{n:'Bison 4X',body:'Truck',col:0xcd662d,L:5.58,w:2.12,hh:1.98,wr:1.16,seatY:.63,seatZ:.87,wing:0,max:58,acc:21,hand:.76,desc:'High-clearance pickup with a ribbed open bed and reinforced wheel arches.'},
{n:'Harbor 320',body:'Truck',cargo:true,col:0x248598,L:5.84,w:2.18,hh:2.78,wr:1.11,seatY:.76,seatZ:1.22,wing:0,max:47,acc:15,hand:.65,desc:'Port delivery truck with a tall cab, enclosed cargo box and roller shutter.'}
];
const vehicleClass=d=>d.body?d.body+'s':d.type==='bike'?'Bikes':'Cars';
const classes=['Cars','Bikes','SUVs','Sedans','Trucks'];
const params=new URLSearchParams(location.search);
const chillLink=params.get('mode')==='chill';
const MAP_ID=['sunset','alpine','coast','desert','metro','fortress','aurora'].includes(params.get('map'))?params.get('map'):chillLink?'aurora':'sunset';
const future=MAP_ID==='aurora';
let cruising=false,cityScene,drive;
let RACE_MODE=['sprint','grandprix','endurance','fight'].includes(params.get('mode'))?params.get('mode'):'grandprix';let LAPS=RACE_MODE==='sprint'?1:RACE_MODE==='endurance'?6:3;const W=18;
// Never select the lightweight renderer from window dimensions or pointer type.
const ua=navigator.userAgent||'';
const mobileMode=navigator.userAgentData?.mobile===true||
 /Android|iPhone|iPad|iPod|Mobile/i.test(ua)||
 (/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1);
if(mobileMode)$('phoneLayout').media='all';
const graphicsChoice=$('graphicsQuality');
let graphics=mobileMode?'normal':'ultra';
if(mobileMode){
 const stored=params.get('quality')||(()=>{try{return localStorage.getItem('xion.phoneQuality')}catch{return null}})();
 if(['low','normal','ultra'].includes(stored))graphics=stored;
 graphicsChoice.value=graphics;
 graphicsChoice.onchange=()=>{
  try{localStorage.setItem('xion.phoneQuality',graphicsChoice.value)}catch{}
  const url=new URL(location.href);url.searchParams.set('quality',graphicsChoice.value);
  location.replace(url.href)
 }
}
const ultra=graphics==='ultra',low=graphics==='low';
const R=new THREE.WebGLRenderer({canvas:$('g'),antialias:true,powerPreference:'high-performance'});
// Free Roam keeps the desktop framebuffer at native display density. Never
// infer a phone from a narrow window or from a touch-capable PC display.
const roamFramebufferLimit=(()=>{
 const gl=R.getContext(),viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
 return Math.min(R.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),viewport[0],viewport[1])
})();
function renderCap(){
 if(R.freeRoamUltra)return Math.min(Math.max(1,devicePixelRatio),roamFramebufferLimit/Math.max(1,innerWidth,innerHeight));
 if(!mobileMode)return clamp(devicePixelRatio,1,2);
 const budget=low?760000:ultra?2450000:navigator.deviceMemory<=3?1000000:1800000;
 return Math.min(devicePixelRatio,2,Math.sqrt(budget/(innerWidth*innerHeight)))
}
let renderScale=renderCap(),perfFrames=0,perfStart=performance.now();R.setPixelRatio(renderScale);R.setSize(innerWidth,innerHeight);
R.shadowMap.enabled=ultra;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=MAP_ID==='metro'?1.09:1.045;R.outputEncoding=THREE.sRGBEncoding;R.physicallyCorrectLights=true;if(window.XionFX&&(ultra||params.get('fx')==='1'))XionFX.install(THREE,R,mobileMode);
const S=new THREE.Scene();const MAP_THEME={aurora:{fog:0x101937,ground:0x182234},sunset:{fog:0xe6b396,ground:0xc5c5b0},alpine:{fog:0x9db9c7,ground:0x9ca99f},coast:{fog:0xb8dce5,ground:0xb2b39e},desert:{fog:0xd7a078,ground:0xb5a080},metro:{fog:0x43516d,ground:0x626879},fortress:{fog:0x997b75,ground:0x81736b}}[MAP_ID];S.fog=new THREE.FogExp2(MAP_THEME.fog,MAP_ID==='alpine'?.00105:MAP_ID==='sunset'?.00125:.00082);
const C=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.5,3000);
// Build one panoramic sky for the camera and the filtered reflections on paint and glass.
const headlamp=new THREE.SpotLight(0xfff1dd,0,52,.42,.69,1.6);
if(future||MAP_ID==='metro'||MAP_ID==='fortress')S.add(headlamp,headlamp.target);
const lighting={
 aurora:['#02051a','#112752','#182353','#b2cdff',.45,0x839fff,1.61],
 sunset:['#38516d','#8b9eaf','#d8b6a0','#ffe5c3',.24,0xffcf99,3.75],
 alpine:['#214e83','#73a5cb','#c4d6e4','#fff4d7',.48,0xffefd9,4.0],
 coast:['#17527c','#52a5cf','#b8dce5','#fff5d4',.355,0xffedcd,4.3],
 desert:['#334c71','#829db0','#f8c798','#ffdf9b',.235,0xffd49b,4.1],metro:['#111a35','#384a70','#7d7191','#b9c8ff',.18,0x91aeff,1.24],fortress:['#302a36','#76616a','#c58f78','#ffbb88',.22,0xffa47c,3.1]
}[MAP_ID];
const SD=new THREE.Vector3(.6,lighting[4],.8).normalize();
const previewSky=THREE.RGBELoader?512:mobileMode?1024:2048;
const et=cv(previewSky,previewSky/2,(x,w,h)=>{
 const grad=x.createLinearGradient(0,0,0,h);
 for(const [k,c] of [[0,lighting[0]],[.28,lighting[0]],[.425,lighting[1]],[.497,lighting[2]],[.508,'#494841'],[.61,'#272a2e'],[1,'#171a20']])grad.addColorStop(k,c);
 x.fillStyle=grad;x.fillRect(0,0,w,h);
 const sx=w*(.5+Math.atan2(SD.z,SD.x)/(2*Math.PI)),sy=h*(.5-Math.asin(SD.y)/Math.PI);
 const halo=x.createRadialGradient(sx,sy,0,sx,sy,w*.18);
 halo.addColorStop(0,'#fffdf0');halo.addColorStop(.07,lighting[3]);halo.addColorStop(.38,lighting[3]+'75');halo.addColorStop(1,lighting[3]+'00');
 x.fillStyle=halo;x.fillRect(0,0,w,h);
 // Periodic noise projected onto a high cloud layer, with a sunlit lower edge.
 let seed=571;const table=Float32Array.from({length:65536},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function field(a,b){const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,r=u*u*(3-2*u),s=v*v*(3-2*v);
 const y=(j&255)*256,z=((j+1)&255)*256,l=i&255,k=(i+1)&255;
 return (table[y+l]*(1-r)+table[y+k]*r)*(1-s)+(table[z+l]*(1-r)+table[z+k]*r)*s}
 const band=x.getImageData(0,0,w,h/2),pixels=band.data;
 for(let j=0;j<h/2;j++){
  const a=Math.PI*(.5-j/h),rad=1.7/Math.max(.07,Math.tan(a)),fade=Math.min(1,Math.max(0,(a-.068)*15));
  for(let i=0;i<w;i++){
   const phi=(i/w-.5)*Math.PI*2,u=rad*Math.cos(phi),v=rad*Math.sin(phi)*1.65;
   let f=0,amp=.52,q=1;
   for(let k=0;k<7;k++){f+=amp*field(u*q+19*k,v*q+7*k);amp*=.5;q*=2.04}
   const t=Math.min(1,Math.max(0,(f-(MAP_ID==='desert'?.6:.48))*4.6)),alpha=t*t*(3-2*t)*fade*.83;
   const sunSide=Math.max(0,.6*Math.cos(phi)+.8*Math.sin(phi)),warm=(MAP_ID==='sunset'||MAP_ID==='desert')?sunSide*.95:0;
   const lum=246-89*t+18*sunSide,idx=4*(i+j*w);
   for(let c=0;c<3;c++){const tint=c===0?warm*44-10:c===1?-warm*9:12-warm*46;pixels[idx+c]+=alpha*(lum+tint-pixels[idx+c])}
  }
 }
 x.putImageData(band,0,0);
 x.fillStyle='#fffbed';x.beginPath();x.arc(sx,sy,w*.0026,0,Math.PI*2);x.fill();
});
et.mapping=THREE.EquirectangularReflectionMapping;
const pmrem=new THREE.PMREMGenerator(R),environment=pmrem.fromEquirectangular(et);pmrem.dispose();S.environment=environment.texture;
// Align the photographed sky and filtered illumination with the directional shadow.
const panoramaName=['alpine','coast'].includes(MAP_ID)?'daylight':'evening';
const skyTint={aurora:[.12,.17,.31],sunset:[1.055,.927,.855],alpine:[.86,.94,1.03],coast:[.90,1,1.06],
 desert:[1.14,.92,.72],metro:[.37,.47,.68],fortress:[.91,.75,.71]}[MAP_ID];
const skyUniforms={horizon:{value:et},horizonKind:{value:0},panorama:{value:et},photo:{value:0},tint:{value:new THREE.Vector3(...skyTint)},
 haze:{value:S.fog.color},sunDir:{value:SD},cloud:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(2200,48,24),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D panorama,horizon;uniform float horizonKind;varying vec3 dir;
 uniform float photo,cloud;uniform vec3 tint,haze,sunDir;
 void main(){
  vec3 d=normalize(dir);
  vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
  if(photo>.5)uv.y=clamp(uv.y*2.-1.,.001,.999);
  vec3 rgb=texture2D(panorama,uv).rgb;
  float glare=clamp(dot(d,sunDir),0.,1.);
  rgb*=mix(vec3(1.),tint,photo);
  rgb+=vec3(.28,.18,.09)*pow(glare,46.)+vec3(.82,.75,.63)*pow(glare,2600.);
  if(horizonKind>.5){
   float coast=step(2.5,horizonKind);
   float night=step(1.5,horizonKind)-coast;
   float vy=asin(clamp(d.y,-1.,1.));
   float hu=uv.x-.04;
   if(night>.5)hu=.5+.177*sin(6.2831853*uv.x);
   vec3 land=texture2D(horizon,vec2(hu,clamp(.223+vy*mix(.97,1.62,coast),.01,.99))).rgb;
   land=mix(land*vec3(.96,1.,1.06),haze,mix(.21,.18,night)+cloud*.28);
      float shore=coast*smoothstep(.05,.43,d.x);
   rgb=mix(rgb,land,(1.-shore)*(1.-smoothstep(.32,.64,vy*(1.+coast*.66)))*smoothstep(-.052,.03,vy));
  }
  rgb=mix(rgb,haze,cloud*.58);
  gl_FragColor=vec4(mix(haze,rgb,smoothstep(-.035,.068,d.y)),1.);
 }`
}));sky.renderOrder=5;S.add(sky);
const photoLoader=new THREE.TextureLoader();
if(!future)photoLoader.load('./scenery/'+panoramaName+'.webp',tex=>{
 tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.wrapS=THREE.RepeatWrapping;skyUniforms.panorama.value=tex;skyUniforms.photo.value=1;
 if(skyUniforms.horizon.value===et)skyUniforms.horizon.value=tex;
 et.dispose()
},undefined,()=>console.warn('Using generated sky'));
if(['alpine','metro','coast'].includes(MAP_ID)){
 const night=MAP_ID==='metro';
 photoLoader.load('./scenery/'+(night?'bund':'ridge')+'.webp',tex=>{
  tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.wrapS=THREE.RepeatWrapping;skyUniforms.horizon.value=tex;skyUniforms.horizonKind.value=night?2:MAP_ID==='coast'?3:1
 })
}
if(!future&&THREE.RGBELoader){
 new THREE.RGBELoader().setDataType(THREE.HalfFloatType).load('./scenery/'+panoramaName+'.hdr',hdr=>{
  const gen=new THREE.PMREMGenerator(R);
  try{
   const filtered=gen.fromEquirectangular(hdr);
   S.environment=filtered.texture;environment.dispose()
  }finally{gen.dispose();hdr.dispose()}
 },undefined,()=>console.warn('Using generated environment lighting'))
}
S.add(new THREE.HemisphereLight(0xdbe8ff,0x9b8c76,future?.32:MAP_ID==='metro'?.49:.76));
const sun=new THREE.DirectionalLight(lighting[5],lighting[6]);sun.castShadow=true;const shadowSize=Math.min(R.capabilities.maxTextureSize,mobileMode?1024:3072);sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.radius=3;sun.shadow.bias=-.00018;sun.shadow.normalBias=.022;

const fill=new THREE.DirectionalLight(0xd1e1ff,.18);fill.position.set(-180,100,-120);S.add(fill);
Object.assign(sun.shadow.camera,{left:-47,right:47,top:47,bottom:-47,near:1,far:400});S.add(sun,sun.target);
// textures
function cv(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d',{willReadFrequently:true}),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(mobileMode?8:16,R.capabilities.getMaxAnisotropy());return t}
const noise=(x,w,h,a,n)=>{for(let i=0;i<n;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v},${a})`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}};
// Weathered asphalt: fine aggregate, tonal variation, old repairs and faint rubber.
const roadT=cv(1024,1024,(x,w,h)=>{
  x.fillStyle='#34363a';x.fillRect(0,0,w,h);
  const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#292b30');g.addColorStop(.12,'#3a3b3d');g.addColorStop(.5,'#353639');g.addColorStop(.88,'#3b3b3c');g.addColorStop(1,'#292b30');x.fillStyle=g;x.fillRect(0,0,w,h);
  // Dense fine aggregate speckle.
  for(let i=0;i<(window.createWoodland?12000:105000);i++){const v=75+Math.random()*115;x.fillStyle=`rgba(${v},${v},${v},${.035+Math.random()*.10})`;const r=Math.random()*1.4+.25;x.fillRect(Math.random()*w,Math.random()*h,r,r)}
  // Subtle longitudinal tyre-polished lanes.
  for(const xx of [w*.27,w*.73]){const tg=x.createLinearGradient(xx-34,0,xx+34,0);tg.addColorStop(0,'rgba(10,10,12,0)');tg.addColorStop(.5,'rgba(12,13,16,.19)');tg.addColorStop(1,'rgba(10,10,12,0)');x.fillStyle=tg;x.fillRect(xx-34,0,68,h)}
  // Irregular repair patches and faded tar seams.
  for(let i=0;i<24;i++){const xx=Math.random()*w,yy=Math.random()*h,ww=18+Math.random()*75,hh=14+Math.random()*100;x.fillStyle=`rgba(15,16,18,${.06+Math.random()*.10})`;x.beginPath();x.ellipse(xx,yy,ww,hh,Math.random()*.4,0,Math.PI*2);x.fill();x.strokeStyle='rgba(120,119,112,.10)';x.lineWidth=2;x.stroke()}
  // Fine, broken cracks; keep them subtle rather than graphic.
  for(let i=0;i<32;i++){let xx=Math.random()*w,yy=Math.random()*h;x.beginPath();x.moveTo(xx,yy);for(let j=0;j<3+Math.random()*5;j++){xx+=(Math.random()-.5)*18;yy+=8+Math.random()*22;x.lineTo(xx,yy)}x.strokeStyle=`rgba(12,12,13,${.12+Math.random()*.16})`;x.lineWidth=.6+Math.random()*1.1;x.stroke()}
  // Faded white edge paint, lightly worn at the margins.
  x.fillStyle='rgba(215,215,205,.72)';x.fillRect(17,0,5,h);x.fillRect(w-22,0,5,h);
  x.fillStyle='rgba(225,220,205,.16)';x.fillRect(14,0,2,h);x.fillRect(w-16,0,2,h);
});
const roadBump=cv(512,512,(x,w,h)=>{
  x.fillStyle='#777';x.fillRect(0,0,w,h);
  for(let i=0;i<(window.createWoodland?10000:55000);i++){const v=80+Math.random()*110;x.fillStyle=`rgba(${v},${v},${v},.22)`;x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}
  for(let i=0;i<18;i++){x.fillStyle='rgba(35,35,35,.18)';x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,10+Math.random()*40,12+Math.random()*70,0,0,Math.PI*2);x.fill()}
});
const curbT=cv(128,128,(x,w,h)=>{x.fillStyle='#777a7b';x.fillRect(0,0,w,h);for(let i=0;i<1800;i++){const v=95+Math.random()*100;x.fillStyle=`rgba(${v},${v},${v},.16)`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}x.fillStyle='rgba(220,216,202,.38)';x.fillRect(0,0,w,5);x.fillRect(0,h-5,w,5)});
const gravelT=cv(256,256,(x,w,h)=>{x.fillStyle='#777264';x.fillRect(0,0,w,h);noise(x,w,h,.34,18000);for(let i=0;i<900;i++){const r=Math.random()*2.2+.3;x.fillStyle=`rgba(${70+Math.random()*90|0},${65+Math.random()*80|0},${52+Math.random()*70|0},.32)`;x.beginPath();x.arc(Math.random()*w,Math.random()*h,r,0,Math.PI*2);x.fill()}});
gravelT.repeat.set(1,1);
const hash=(x,y)=>{const h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)};
const vnoise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return hash(xi,yi)*(1-u)*(1-v)+hash(xi+1,yi)*u*(1-v)+hash(xi,yi+1)*(1-u)*v+hash(xi+1,yi+1)*u*v};
const fbm=(x,y,o)=>{let s=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f+i*13.7,y*f+i*7.3);t+=a;f*=2.03;a*=.5}return s/t};
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mulb=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const grassT=cv(512,512,(x,w,h)=>{const R=mulb(9);x.fillStyle='#4d5a30';x.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){x.fillStyle=`rgba(${R()<.5?'96,92,48':'38,56,26'},${.08+R()*.12})`;x.beginPath();x.ellipse(R()*w,R()*h,20+R()*70,14+R()*50,R()*3,0,6.283);x.fill()}
 for(let i=0;i<26000;i++){const px=R()*w,py=R()*h,l=3+R()*8,a=-1.57+(R()-.5)*.9;x.strokeStyle=`hsla(${70+R()*40},${30+R()*25}%,${18+R()*30}%,${.35+R()*.4})`;x.lineWidth=.7+R();x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}});grassT.repeat.set(550,550);
const chkT=cv(128,32,(x)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#fff':'#111';x.fillRect(i*8,j*8,8,8)}});
// track
// Control points in metres. The first and last approaches leave a level starting grid.
const TRACKS={
 aurora:[[0,0],[127,0],[222,-73],[269,-140],[342,-96],[361,29],[327,128],[343,228],[263,337],[135,354],[78,289],[168,213],[250,197],[241,108],[120,84],[34,146],[-35,284],[-125,340],[-267,332],[-350,246],[-306,138],[-181,105],[-117,175],[-191,241],[-257,198],[-250,60],[-330,-54],[-265,-156],[-155,-171],[-117,-47],[-77,0]],
 sunset:[[0,0],[110,0],[195,-89],[302,-71],[339,23],[284,93],[150,92],[85,163],[154,234],[280,218],[313,310],[205,355],[35,323],[-70,222],[-82,58],[-150,-84],[-287,-85],[-332,4],[-262,98],[-172,144],[-182,251],[-286,282],[-330,188],[-244,10],[-142,0]],
 alpine:[[0,0],[117,0],[242,-72],[323,-32],[314,45],[150,102],[134,151],[191,167],[310,121],[350,166],[316,223],[81,243],[37,300],[-58,357],[-208,320],[-300,247],[-270,187],[-119,218],[-67,179],[-111,137],[-273,108],[-344,32],[-291,-86],[-178,-75],[-105,0]],
 coast:[[0,0],[96,0],[193,-92],[295,-70],[351,40],[375,175],[345,300],[229,344],[162,302],[136,221],[64,184],[-35,243],[-105,337],[-221,321],[-331,197],[-313,91],[-232,72],[-161,128],[-100,105],[-138,38],[-103,0]],
 desert:[[0,0],[124,0],[221,73],[289,37],[313,-61],[223,-116],[100,-103],[62,-64],[-98,-78],[-230,-126],[-340,-28],[-290,106],[-335,199],[-267,297],[-54,335],[66,272],[207,340],[324,286],[295,193],[143,178],[16,109],[-138,182],[-214,124],[-188,28],[-105,0]],
 metro:[[0,0],[133,0],[196,69],[310,64],[328,-49],[246,-104],[71,-104],[36,-33],[40,153],[144,198],[293,180],[326,279],[248,338],[-22,338],[-69,259],[-190,247],[-229,330],[-332,311],[-332,124],[-238,102],[-166,153],[-97,110],[-134,32],[-94,0]],
 fortress:[[0,0],[91,0],[161,-88],[272,-85],[349,33],[291,128],[198,89],[133,143],[162,219],[301,237],[314,322],[183,359],[61,278],[-22,334],[-150,289],[-300,329],[-358,218],[-295,130],[-205,198],[-106,176],[-135,104],[-268,37],[-277,-70],[-171,-99],[-100,0]]
};
const pts=TRACKS[MAP_ID].map(([x,z])=>new THREE.Vector3(x,0,z));
const curve=new THREE.CatmullRomCurve3(pts,true,'centripetal'),N=600;
curve.arcLengthDivisions=3600;
const LEN=curve.getLength(),SP=LEN/N;
const P=curve.getSpacedPoints(N).slice(0,N),T=P.map((p,i)=>P[(i+1)%N].clone().sub(P[(i+N-1)%N]).normalize()),Nm=T.map(t=>new THREE.Vector3(-t.z,0,t.x));
const HD=T.map(t=>Math.atan2(t.x,t.z)),CV=T.map((t,i)=>Math.acos(clamp(t.dot(T[(i+12)%N]),-1,1)));
// Height keys are tied to lap stations, so crossing decks retain separate progress.
const routeSpec={
 aurora:['Aurora Bay','Night',[513,568],[[21,0],[56,7],[91,24],[134,24],[182,0],[245,0],[296,15],[339,0],[365,0],[392,26],[410,26],[454,0],[574,0]],[208,239]],
 sunset:['Sunset City','Sport',[35,106],[[110,0],[160,17],[220,0],[270,0],[335,24],[353,24],[393,0],[405,0],[461,17],[490,0]], [236,263]],
 alpine:['Alpine Mountains','Expert',[345,397],[[35,0],[130,32],[217,54],[292,17],[340,0],[400,0],[476,39],[565,0]],[245,275]],
 coast:['Coastal Highway','Sport',[337,405],[[48,0],[112,22],[191,22],[246,7],[324,0],[411,0],[470,18],[550,0]],[448,472]],
 desert:['Desert Storm','Advanced',[251,314],[[36,0],[94,21],[129,0],[166,0],[211,18],[249,0],[316,0],[366,16],[424,5],[503,25],[558,0]],null],
 metro:['Neon Metro','Advanced',[409,477],[[30,0],[81,14],[121,5],[172,27],[221,27],[292,0],[405,0],[478,0],[520,13],[562,0]],[302,364]],
 fortress:['Black Fortress','Expert',[186,248],[[28,0],[90,30],[144,13],[184,0],[250,0],[338,46],[394,26],[443,35],[507,12],[556,0]],[365,393]]
}[MAP_ID];
const [routeName,routeLevel,[fork,merge],profile,tube]=routeSpec;
let prevKey=[0,0];
for(const key of [...profile,[N,0]]){
 for(let i=prevKey[0];i<key[0];i++){
  const u=(i-prevKey[0])/(key[0]-prevKey[0]);
  P[i].y=prevKey[1]+(key[1]-prevKey[1])*u*u*(3-2*u)
 }
 prevKey=key
}
const grade=P.map((p,i)=>(P[(i+1)%N].y-P[(i+N-1)%N].y)/(2*SP));
const span=P[fork].distanceTo(P[merge]),cutCurve=new THREE.CubicBezierCurve3(P[fork],P[fork].clone().addScaledVector(T[fork],span*.21),P[merge].clone().addScaledVector(T[merge],-span*.21),P[merge]);
const cut=cutCurve.getSpacedPoints(merge-fork),cutNormals=cut.map((p,j)=>{
 const t=cut[Math.min(j+1,cut.length-1)].clone().sub(cut[Math.max(j-1,0)]).normalize();return new THREE.Vector3(-t.z,0,t.x)
});
const cutDist=(x,z)=>{let d=Infinity;for(const p of cut)d=Math.min(d,(x-p.x)**2+(z-p.z)**2);return Math.sqrt(d)};
const cutSide=Math.sign(cut[8].clone().sub(P[fork+8]).dot(Nm[fork+8]));
const inTube=i=>tube&&i>=tube[0]&&i<=tube[1];
const jumpStart=MAP_ID==='desert'?143:-100;
function onDeck(p,i){
 const u=clamp(((p.x-P[i].x)*T[i].x+(p.z-P[i].z)*T[i].z)/SP,-.6,.6);
 return P[i].y+Math.abs(u)*(P[(i+Math.sign(u)+N)%N].y-P[i].y)
}
function routeProjection(c){
 let best=Infinity,index=c.idx,branch=false;
 // Match the nearest corridor, allowing a lane change where the two surfaces overlap.
 for(let o=-7;o<=12;o++){
  const i=(c.idx+o+N)%N,p=P[i],d=(p.x-c.pos.x)**2+(p.z-c.pos.z)**2;
  if(d<best){best=d;index=i;branch=false}
  const q=cut[i-fork];
  if(q){const r=Math.hypot(q.x-c.pos.x,q.z-c.pos.z)+4;
   if(r*r<best){best=r*r;index=i;branch=true}}
 }
 c.shortcut=branch;
 return index
}

// Two lips and a short ballistic jump over the missing desert deck.
if(MAP_ID==='desert'){
 for(let i=140;i<=149;i++)P[i].y=Math.min(3,i-140,149-i)*.7;
 for(let i=140;i<=149;i++)grade[i]=(P[i+1].y-P[i-1].y)/(2*SP)
}
function ribbon(o0,o1,y,mat,vr){const pos=[],uv=[],ix=[];for(let i=0;i<=N;i++){const k=i%N;for(const[o,u]of[[o0,0],[o1,1]]){pos.push(P[k].x+Nm[k].x*o,y+P[k].y,P[k].z+Nm[k].z*o);uv.push(u,i/N*vr)}}
for(let i=0;i<N;i++){if(i>=jumpStart&&i<jumpStart+3)continue;const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;S.add(m)}
// Tonal variation and polished wheel paths break up the reflected sky.
roadBump.encoding=THREE.LinearEncoding;
const pavement=cv(512,512,(x,w,h)=>{
 const rng=mulb(452),data=x.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h,track=Math.exp(-Math.pow((Math.abs(u-.5)-.18)/.095,2));
  const patch=fbm(u*7,Math.cos(v*6.283)*2+Math.sin(v*6.283)*1.2,4);
  const r=clamp(.80+(.5-patch)*.54-track*.16+(rng()-.5)*.19-(MAP_ID==='sunset'?.17:0),.27,.97);
  data.data.set([255*r,255*r,255*r,255],(j*w+i)*4)
 }x.putImageData(data,0,0)
});pavement.encoding=THREE.LinearEncoding;
// The UV across the road stays in [0,1]. The aggregate tiles at a finer scale
// than the painted lines, marbling and rubber so weather cannot erase them.
const roadMat=new THREE.MeshStandardMaterial({map:roadT,bumpMap:roadBump,bumpScale:.045,
 roughnessMap:pavement,roughness:.93,metalness:0,envMapIntensity:.55});
ribbon(-W/2,W/2,.03,roadMat,Math.round(LEN/22));
const surfaceMap=(name,color=true)=>photoLoader.loadAsync('./scenery/'+name+'.webp').then(tex=>{
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.encoding=color?THREE.sRGBEncoding:THREE.LinearEncoding;
 tex.anisotropy=Math.min(mobileMode?4:16,R.capabilities.getMaxAnisotropy());return tex
});
const rubber=cv(1024,1024,(ctx,w,h)=>{
 const rand=mulb(1729);
 ctx.fillStyle='#eee';ctx.fillRect(0,0,w,h);
 // Paired tyre tracks merge into a broad polished racing line.
 for(const lane of [.195,.32,.5,.68,.805]){
  for(const side of [-1,1])for(let j=0;j<65;j++){
   const x=(lane+side*.044+(rand()+rand()-1)*.052)*w,y=rand()*h;
   ctx.strokeStyle='rgba(21,18,18,'+(.029+rand()*.068)+')';ctx.lineWidth=1+rand()*7;
   const l=rand()*750,drift=rand()*4;
   for(const o of [-h,0]){ctx.beginPath();ctx.moveTo(x,y+o);ctx.lineTo(x+drift,y+l+o);ctx.stroke()}
  }
 }
 for(let j=0;j<27000;j++){
  const u=rand(),x=(rand()<.5?u*u:1-u*u)*w,y=rand()*h;
  ctx.fillStyle='rgba(15,14,13,'+rand()*.38+')';ctx.fillRect(x,y,.6+rand()*1.7,rand()*3.4)
 }
});rubber.encoding=THREE.LinearEncoding;
const dryMoisture=({aurora:.69,sunset:.53,metro:.77,alpine:.31,coast:.39,desert:.03,fortress:.54})[MAP_ID];
const surfaceMoisture={value:dryMoisture};
const lanePaint={value:future?1:0};
Promise.all([surfaceMap('track'),surfaceMap('aggregate',false),surfaceMap('wear',false),surfaceMap('patina',false)]).then(([color,normal,wear,patina])=>{
 Object.assign(roadMat,{map:color,normalMap:normal,bumpMap:null,roughnessMap:wear});
 roadMat.normalScale.set(.88,.88);
 roadMat.onBeforeCompile=shader=>{
  shader.uniforms.rubber={value:rubber};
  shader.uniforms.patina={value:patina};
  shader.uniforms.moisture=surfaceMoisture;
  shader.uniforms.boulevard=lanePaint;
  shader.vertexShader='varying vec2 roadUV;\n'+shader.vertexShader.replace('#include <uv_vertex>',
   `#include <uv_vertex>
    roadUV=uv;
    vUv=vec2(uv.x*4.,uv.y*5.);`);
  shader.fragmentShader='varying vec2 roadUV;uniform sampler2D rubber,patina;uniform float moisture,boulevard;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    float distanceFromEdge=min(roadUV.x,1.-roadUV.x);
    float path=texture2D(rubber,vec2(roadUV.x+.019*sin(roadUV.y*.79),roadUV.y*.5)).r;
    // Different scales for fissures, worn stone, rubber and drainage.
    vec2 p=roadUV*vec2(1.06,1.29);
    vec3 worn=texture2D(patina,p*.77+vec2(.16,.07)).rgb;
    vec3 chips=texture2D(patina,vec2(p.y,-p.x)*2.37).rgb;
    vec3 variation=texture2D(patina,p*vec2(1.87,.39)).rgb;
    float water=clamp(moisture+(.56-variation.b)*.97+(.52-worn.b)*.55+(.5-chips.g)*.72,0.,1.);
    water*=smoothstep(.01,.21,moisture);
    float pool=smoothstep(.52,.85,water);
    float grain=diffuseColor.g;
    float cracks=(worn.r-.35)*mix(.68,2.23,variation.b);
    float speckle=(chips.g-.5)*3.55+(worn.g-.5)*1.93;
    float streak=texture2D(patina,p*vec2(3.3,.21)).b;
    float tone=.88+.81*path+cracks+speckle+(streak-.5)*.63;
    diffuseColor.rgb*=clamp(tone,.23,2.6)*(1.-.28*pool);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.139,.128,.1),.37*(1.-smoothstep(0.,.053,distanceFromEdge)));
    float edgeAA=max(.0005,fwidth(roadUV.x));
    float stripe=1.-smoothstep(.005-edgeAA,.005+edgeAA,abs(distanceFromEdge-.018));
    stripe*=clamp(.009/edgeAA,0.,1.);
    float wear=clamp(7.5*grain+.27*path+cracks,.19,.91);
    float dashAA=min(.26,fwidth(roadUV.y)*1.35+.002);
    float dash=1.-smoothstep(.19-dashAA,.19+dashAA,abs(fract(roadUV.y*2.)-.5));
    float divider=abs(distanceFromEdge-.276);
    float white=(1.-smoothstep(.004-edgeAA,.004+edgeAA,divider))*clamp(.007/edgeAA,0.,1.);
    stripe=max(stripe,white*dash*boulevard);
    float yellow=(1.-smoothstep(.0033-edgeAA,.0033+edgeAA,abs(distanceFromEdge-.492)))*clamp(.006/edgeAA,0.,1.)*boulevard;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.75,.68),stripe*wear);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.58,.115),yellow*wear);
    stripe=max(stripe,yellow);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor*(.69+.37*path+.17*worn.b)-pool*.32+.13*stripe,.18,.94);`);
  // Coloured spill from the street rails and archways. Use the same station
  // numbers as the meshes, including on phones without screen reflections.
  if(future)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
   `#include <emissivemap_fragment>
    float k=roadUV.y*${(N/Math.round(LEN/22)).toFixed(7)};
    bool tunnel=k>208.&&k<240.;
    bool plaza=k>579.||k<25.;
    bool arch=k>312.&&k<339.;
    float period=tunnel?2.:arch?3.:4.;
    float axis=abs(fract(k/period+.5)-.5);
    float lightPool=(1.-smoothstep(.0,.31,axis))*(tunnel?.104:arch||plaza?.057:.008);
    vec3 cyan=vec3(.02,.62,1.);
    vec3 pink=vec3(1.,.017,.26);
    vec3 side=roadUV.x<.5?pink:cyan;
    if(k>65.&&k<160.)side=vec3(.02,.26,1.);
    if(plaza)side=mod(floor(k/4.+.5),3.)<.5?pink:cyan;
    if(arch)side=vec3(1.,.29,.036);
    if(tunnel)side=mod(floor(k*.5+.5),2.)<.5?pink:vec3(.31,.07,1.);
    float edge=1.-smoothstep(.0,.48,distanceFromEdge);
    totalEmissiveRadiance+=side*((.12+edge)*lightPool+.018*edge*edge)*(.49+.55*water+.16*speckle);`);
  // The post-process reads this mask from the otherwise opaque colour buffer.
  if(R.roadReflections)shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',
   `#include <dithering_fragment>
    gl_FragColor.a=.94-clamp(.15*water+.40*pool+water*speckle*.39,.0,.78)*(1.-.79*stripe);`);
 };
 roadMat.needsUpdate=true;roadT.dispose();pavement.dispose()
}).catch(()=>console.warn('Using generated track surface'));
// Each grid slot uses open corner marks. A single shared mesh follows the deck slope.
let gridPaint;
{
 const paint=new THREE.MeshStandardMaterial({color:0xaaa99e,roughness:.78,map:curbT,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const lines=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.004,1),paint,24);
 const obj=new THREE.Object3D();let n=0;
 for(let i=0;i<8;i++){
  const k=(N-Math.round((10+i*9)/SP))%N;
  obj.rotation.set(-Math.atan(grade[k]),HD[k],0,'YXZ');
  for(const side of [-1,0,1]){
   obj.position.copy(P[k]).addScaledVector(Nm[k],(i%2?-4.2:4.2)+side*1.51);
   obj.position.y+=.042;obj.translateZ(side?1.96:2.69);
   obj.scale.set(side?.115:3.13,1,side?1.55:.115);
   obj.updateMatrix();lines.setMatrixAt(n++,obj.matrix)
  }
 }
 gridPaint=lines;lines.receiveShadow=true;S.add(lines)
}
// Narrow worn concrete edge strips and loose gravel verges blend the asphalt into the landscape.
const kerb=cv(128,512,(x,w,h)=>{
 x.drawImage(curbT.image,0,0,w,h);
 for(let i=0;i<4;i++){
 x.fillStyle=i%2?'rgba(230,229,211,.86)':'rgba(162,32,26,.89)';x.fillRect(0,i*128,w,126);
 x.fillStyle='rgba(24,20,17,.48)';x.fillRect(0,i*128,w,3);
 }noise(x,w,h,.19,9500);
 const fade=x.createLinearGradient(0,0,w,0);
 fade.addColorStop(0,'#170e097a');fade.addColorStop(.14,'#170e0900');fade.addColorStop(.78,'#170e0900');fade.addColorStop(1,'#170e0999');
 x.fillStyle=fade;x.fillRect(0,0,w,h);
 for(let i=0;i<280;i++){x.fillStyle='rgba(43,32,22,.28)';x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,Math.random()*8)}
});
const cm=new THREE.MeshStandardMaterial({map:future?curbT:kerb,color:future?0x304460:0xffffff,bumpMap:curbT,bumpScale:.027,roughness:.76});
ribbon(-W/2-1.05,-W/2,.025,cm,Math.round(LEN/8));ribbon(W/2,W/2+1.05,.025,cm,Math.round(LEN/8));
const gravelMat=new THREE.MeshStandardMaterial({map:gravelT,bumpMap:gravelT,bumpScale:.09,roughness:1});
ribbon(-W/2-4.8,-W/2-1.05,.012,gravelMat,Math.round(LEN/5));ribbon(W/2+1.05,W/2+4.8,.012,gravelMat,Math.round(LEN/5));
const gr=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000,mobileMode?80:256,mobileMode?44:128).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:MAP_ID==="desert"?sandSurface():grassT,roughness:1,envMapIntensity:.28,color:MAP_THEME.ground}));gr.receiveShadow=true;gr.position.set(0,0,100);S.add(gr);
surfaceMap('grit').then(grit=>{
 gravelMat.map=grit;gravelMat.bumpMap=grit;gravelMat.bumpScale=.034;
 if(future)gravelMat.color.setRGB(.085,.124,.19);else gravelMat.color.setRGB(.71,.81,.97);
 if(MAP_ID==='desert'){
  const sand=grit.clone();sand.repeat.set(380,380);sand.needsUpdate=true;gr.material.map=sand
 }
}).catch(()=>console.warn('Using generated gravel'));
if(MAP_ID!=='desert'&&!future)surfaceMap('meadow').then(meadow=>{
 meadow.repeat.set(315,315);gr.material.map=meadow;
 gr.material.color.setRGB(.58,.94,.67);grassT.dispose()
}).catch(()=>console.warn('Using generated grass'));
function sandSurface(){const tex=gravelT.clone();tex.repeat.set(330,330);tex.needsUpdate=true;return tex}
// The land falls below sea level beyond the eastern guardrail.
if(MAP_ID==='coast'){
 const edge=gr.geometry.attributes.position;
 for(let i=0;i<edge.count;i++){const x=edge.getX(i),z=edge.getZ(i)+100;edge.setY(i,-7*sm(301+Math.min(9,Math.abs(z-85)*.05),336+10*Math.sin(z*.03),x))}
 gr.geometry.computeVertexNormals();
 const waves=roadBump.clone();waves.repeat.set(105,255);waves.needsUpdate=true;
 const ocean=new THREE.Mesh(new THREE.PlaneGeometry(1800,2600).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x023d56,roughness:.34,metalness:.42,bumpMap:waves,bumpScale:.23,envMapIntensity:.67}));
 ocean.position.set(1200,-.55,80);S.add(ocean);
}
const sl=new THREE.Mesh(new THREE.PlaneGeometry(W,3).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:chkT}));sl.position.copy(P[0]).setY(.06);sl.rotation.y=HD[0];S.add(sl);
const gan=new THREE.Group(),gm=new THREE.MeshStandardMaterial({color:0x22222a,metalness:.6,roughness:.4});
for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.7,8,.7),gm);p.position.set(s*(W/2+2.5),4,0);p.castShadow=true;gan.add(p)}
// Starting gantry and timing lights. All fixed metalwork is batched.
const timingSkin=cv(2048,160,(x,w,h)=>{
 x.fillStyle='#11161d';x.fillRect(0,0,w,h);
 for(let s of [-1,1]){
  x.save();x.translate(w/2,h/2);x.scale(s,1);
  for(let i=0;i<15;i++){
   x.fillStyle=i<4?'#f44820':'#353b42';x.beginPath();x.moveTo(603+38*i,-80);
   x.lineTo(627+38*i,-80);x.lineTo(533+38*i,80);x.lineTo(509+38*i,80);x.fill()
  }
  x.restore()
 }
 x.textAlign='center';x.font='italic 900 98px Arial,sans-serif';x.fillStyle='#f6f4ef';
 x.fillText('XION   MOTORSPORT',w/2,114);
 x.fillStyle='#e74820';x.fillRect(0,h-5,w,5)
});
const bm=new THREE.Mesh(new THREE.BoxGeometry(W+5.65,1.85,1),new THREE.MeshStandardMaterial({map:timingSkin,emissive:0xffffff,emissiveMap:timingSkin,emissiveIntensity:.46,metalness:.31,roughness:.45}));bm.position.y=8;bm.castShadow=true;gan.add(bm);
const gridLamps=[];
{
 const black=new THREE.MeshStandardMaterial({color:0x11151a,roughness:.53});
 const rail=(w,h,d,x,y,z,mat=gm)=>{
  const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  part.position.set(x,y,z);gan.add(part);return part
 };
 for(const side of [-1,1]){
  const x=side*(W/2+2.5);
  rail(.9,.78,.94,x,.39,0);
  rail(.28,3.45,.27,x-side*1.27,5.99,0).rotation.z=side*.79;
  for(let i=0;i<8;i++)rail(.78,.063,.8,x,1.1+.69*i,0);
 }
 rail(W+5.72,.08,1.08,0,7.06,0);rail(W+5.72,.1,1.06,0,8.96,0);
 rail(5.55,1.2,.54,0,6.4,0,black);
 for(let i=-2;i<=2;i++){
  const mat=new THREE.MeshStandardMaterial({color:0x240703,emissive:0xff1705,emissiveIntensity:0,roughness:.21});gridLamps.push(mat);
  for(let row=0;row<2;row++)for(const side of [-1,1]){
   const lens=new THREE.Mesh(new THREE.SphereGeometry(.204,18,12),mat);
   lens.scale.z=.52;lens.position.set(i*1.02,6.16+.5*row,.276*side);gan.add(lens);
   rail(.53,.042,.84,i*1.02,6.39+.5*row,0,black)
  }
 }
 batchRigid(gan)
}
gan.position.copy(P[0]);gan.rotation.y=HD[0];S.add(gan);
const wallTexture=cv(512,128,(ctx,w,h)=>{
 const rng=mulb(819);ctx.fillStyle='#d9d7ce';ctx.fillRect(0,0,w,h);noise(ctx,w,h,.2,12800);
 const wash=ctx.createLinearGradient(0,0,0,h);
 wash.addColorStop(0,'#19161532');wash.addColorStop(.15,'#0b080400');wash.addColorStop(.79,'#1916151c');wash.addColorStop(1,'#191615ae');
 ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
 for(let i=0;i<55;i++){ctx.fillStyle='rgba(39,30,19,.09)';ctx.fillRect(rng()*w,0,1+rng()*7,rng()*h*.64)}
 for(const x of [23,489])for(const y of [29,99]){ctx.fillStyle='#57534d';ctx.beginPath();ctx.arc(x,y,2.8,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle='#32281f';ctx.fillRect(0,0,3,h)
});
const BN=N,bar=new THREE.InstancedMesh(new THREE.BoxGeometry(.42,.88,SP*1.08),new THREE.MeshStandardMaterial({map:wallTexture,bumpMap:wallTexture,bumpScale:.017,roughness:.83}),BN*2),D=new THREE.Object3D(),col=new THREE.Color();
for(let i=0;i<BN;i++)for(const s of[-1,1]){const k=i,o=s*(W/2+3.4);D.position.set(P[k].x+Nm[k].x*o,P[k].y+.45,P[k].z+Nm[k].z*o);D.rotation.set(-Math.atan(grade[k]),HD[k],0,'YXZ');
 const open=cutDist(D.position.x,D.position.z)<9||i>=jumpStart&&i<jumpStart+3;
 D.scale.set(1,1,open?0:clamp(1+o*wrap(HD[(k+1)%N]-HD[k])/SP,.2,1.9));
 if(open)D.position.y=-20;D.updateMatrix();const j=i*2+(s>0?1:0);bar.setMatrixAt(j,D.matrix);bar.setColorAt(j,col.set(Math.floor(i/5)%2?0x999a99:0xc9c6bc).convertSRGBToLinear())}
bar.receiveShadow=bar.castShadow=true;S.add(bar);
// Inset reflector studs along both white edge lines.
const studs=new THREE.InstancedMesh(new THREE.BoxGeometry(.095,.025,.19),new THREE.MeshStandardMaterial({color:0xffecbd,emissive:0xffb557,emissiveIntensity:.34,roughness:.31}),N/2);
for(let i=0;i<N;i+=4)for(const side of [-1,1]){
 D.position.copy(P[i]).addScaledVector(Nm[i],side*(W/2-.16));D.position.y+=.046;D.scale.setScalar(1);D.rotation.x=0;D.rotation.y=HD[i];D.updateMatrix();studs.setMatrixAt(i/2+(side>0?1:0),D.matrix)
}S.add(studs);
// LED fixtures and local pools of light use two instanced meshes for the entire circuit.
const lampPosts=new THREE.Group();
{
 const night=future||MAP_ID==='metro',dusk=night||['fortress','sunset'].includes(MAP_ID);
 const housing=new THREE.MeshStandardMaterial({color:0x242830,metalness:.67,roughness:.39});
 const lens=new THREE.MeshStandardMaterial({color:0xffeee5,emissive:night?0xffddae:0xffcc94,emissiveIntensity:night?4.5:dusk?2:.2});
 const beams=cv(128,128,(ctx,w,h)=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,63);
  g.addColorStop(0,'rgba(255,246,229,.99)');g.addColorStop(.27,'rgba(255,201,133,.67)');
  g.addColorStop(.62,'rgba(255,189,117,.22)');g.addColorStop(1,'rgba(255,189,117,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 });
 const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(10,16).rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({map:beams,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
   polygonOffset:true,polygonOffsetFactor:-2,opacity:night?.22:.069}),N/6);
 const fixtures=new THREE.InstancedMesh(new THREE.BoxGeometry(.94,.055,.32),lens,N/6);
 const halo=new THREE.SpriteMaterial({map:beams,depthWrite:false,transparent:true,
  opacity:night?.47:.2,blending:THREE.AdditiveBlending});
 const lamp=(geo,pos,rot)=>{
  const o=new THREE.Mesh(geo,housing);o.position.copy(pos);o.rotation.y=rot;o.castShadow=true;lampPosts.add(o)
 };
 let n=0;
 for(let k=0;k<N;k+=12)for(const side of [-1,1]){
  const offset=side*(W/2+7.5),base=P[k].clone().addScaledVector(Nm[k],offset);
  if(cutDist(base.x,base.z)<9||inTube(k))continue;
  const anchor=(inset,y)=>base.clone().addScaledVector(Nm[k],-side*inset).add(new THREE.Vector3(0,y,0));
  lamp(new THREE.CylinderGeometry(.068,.145,6.9,10),anchor(0,3.45),HD[k]);
  lamp(new THREE.BoxGeometry(3.65,.1,.12),anchor(1.78,6.87),HD[k]);
  lamp(new THREE.BoxGeometry(1.14,.15,.45),anchor(3.31,6.8),HD[k]);
  D.position.copy(anchor(3.31,6.7));D.rotation.set(0,HD[k],0);D.scale.setScalar(1);
  D.updateMatrix();fixtures.setMatrixAt(n,D.matrix);
  if(dusk&&ultra){
   const glow=new THREE.Sprite(halo);glow.position.copy(anchor(3.31,6.62));glow.scale.set(1.85,1.26,1);
   lampPosts.add(glow)
  }
  D.position.copy(anchor(7.08,.054));D.rotation.set(-Math.atan(grade[k]),HD[k],0,'YXZ');
  D.updateMatrix();pool.setMatrixAt(n++,D.matrix)
 }
 pool.count=fixtures.count=n;
 batchRigid(lampPosts);S.add(lampPosts,fixtures);if(dusk)S.add(pool)
}
// Trackside 3D fan-made Doctor Doom / Avengers: Doomsday advertising boards.
function loadAdTexture(url,label){const tex=cv(512,256,(x,w,h)=>{
 x.fillStyle='#101927';x.fillRect(0,0,w,h);
 x.fillStyle='#eb4c27';for(let i=0;i<6;i++)x.fillRect(0,190+i*10,210-i*28,6);
 x.fillStyle='#fff6ed';x.font='italic 900 90px sans-serif';x.textAlign='center';x.fillText('XION',w/2,127);
 x.font='bold 24px sans-serif';x.fillText('M O T O R S P O R T',w/2,168)
});tex.anisotropy=R.capabilities.getMaxAnisotropy();const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{tex.image=img;tex.needsUpdate=true};img.onerror=()=>console.warn(label+' banner could not be loaded');if(!future&&!location.pathname.match(/^\/\d{6}\/$/))img.src=url;return tex}
const doomAd=loadAdTexture('https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSKmCW7jDsqzXgmEsLUQrvu7lziAE2enZNCs0i0APC3Og&s=10','Doomsday');
const extraAd=loadAdTexture('https://assets-in.bmscdn.com/discovery-catalog/events/et00455480-ymqyxzemwm-landscape.jpg','Featured movie');
const adMats=[new THREE.MeshStandardMaterial({map:doomAd,roughness:.72,metalness:.18,emissive:0x101b16,emissiveIntensity:.12,side:THREE.DoubleSide}),new THREE.MeshStandardMaterial({map:extraAd,roughness:.72,metalness:.12,side:THREE.DoubleSide})];
for(let j=0;!future&&j<8;j++){const k=Math.floor(j*N/8),side=j%2?1:-1,center=P[k].clone().addScaledVector(Nm[k],side*(W/2+10)),board=new THREE.Group();if(cutDist(center.x,center.z)<16||inTube(k))continue;board.position.copy(center);board.position.y+=4.6;board.rotation.y=Math.atan2(-Nm[k].x*side,-Nm[k].z*side);S.add(board);
 const fm=new THREE.MeshStandardMaterial({color:0x151b1c,metalness:.82,roughness:.32}),panel=new THREE.Mesh(new THREE.BoxGeometry(9.2,4.6,.28),fm);board.add(panel);const face=new THREE.Mesh(new THREE.PlaneGeometry(8.85,4.25),adMats[j%2]);face.position.z=.16;board.add(face);
 for(const x of[-3.7,3.7]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.18,3.5,.2),fm);leg.position.set(x,-3.9,0);board.add(leg)}const foot=new THREE.Mesh(new THREE.BoxGeometry(8,.18,.6),fm);foot.position.y=-5.65;board.add(foot)}
const stoneSurface=surfaceMap('stone').catch(()=>null);
const rockZones=[],buildingZones=[];
const minD=(x,z)=>{let m=cutDist(x,z);for(let i=0;i<N;i+=3)m=Math.min(m,Math.hypot(P[i].x-x,P[i].z-z));return m};
// A separate narrow racing line shares lap stations with the longer route.
{
 const mat=MAP_ID==='desert'?gravelMat:roadMat;
 function strip(lo,hi,y,m){
  const xyz=[],uv=[],ix=[];
  cut.forEach((p,j)=>{
   for(const side of [lo,hi]){
    const q=p.clone().addScaledVector(cutNormals[j],side);
    xyz.push(q.x,y,q.z);uv.push(side===lo?0:1,j*.23)
   }
   if(j){const a=2*j;ix.push(a-2,a-1,a,a-1,a+1,a)}
  });
  const g=new THREE.BufferGeometry();g.setIndex(ix);g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;S.add(mesh)
 }
 strip(-5.5,5.5,.052,mat);
 const gold=new THREE.MeshBasicMaterial({color:0xffbc38});
 for(const s of [-1,1])strip(5*s-.13,5*s+.13,.068,gold);
 // Taper the shoulders into the hills, keeping the viaducts open below.
 if(['alpine','desert','fortress','coast'].includes(MAP_ID)){
  for(const side of [-1,1]){
   const coords=[],indices=[],uv=[];
   P.forEach((p,i)=>{
    const lip=p.clone().addScaledVector(Nm[i],side*13.65),foot=lip.clone().addScaledVector(Nm[i],side*Math.min(19,6+p.y*.53));
    if(minD(foot.x,foot.z)<15)foot.copy(lip);
    coords.push(lip.x,p.y-.015,lip.z,foot.x,-2,foot.z);uv.push(i*.27,0,i*.27,1+p.y*.04);
    if(i&&!(MAP_ID==='coast'&&i>=106&&i<=196)&&!(MAP_ID==='fortress'&&i>292&&i<364)&&!(MAP_ID==='desert'&&i>=140&&i<=150)){
     const j=i*2;indices.push(j-2,j-1,j,j-1,j+1,j)
    }
   });
   const g=new THREE.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   const bank=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:MAP_ID==='desert'?0xe09765:MAP_ID==='alpine'?0xc3d3e1:0x918777,map:gravelT,side:THREE.DoubleSide,roughness:1}));bank.receiveShadow=true;S.add(bank);stoneSurface.then(t=>{if(t)bank.material.map=t})
  }
 }
 const pieces=[],lit=[],bxPaint=[],dummy=new THREE.Object3D();
 // kind: 0 cast concrete, 1 painted steel. shape: 0 box, 1 round column. Texture coordinates follow the track, so overlapping segments match exactly.
 function block(i,lat,h,w,height,length,color,glow=false,slope=0,kind=0,yaw=0,shape=0){
  dummy.position.copy(P[i]).addScaledVector(Nm[i],lat);dummy.position.y+=h;
  dummy.rotation.set(-Math.atan(slope),HD[i]+yaw,0,'YXZ');dummy.scale.set(w,height,length);dummy.updateMatrix();
  (glow?lit:kind===1?bxPaint:pieces).push([dummy.matrix.clone(),color,{i,lat,h,w,ht:height,len:length,shape}])
 }
 const bxAniso=Math.min(mobileMode?4:16,R.capabilities.getMaxAnisotropy()),bxSize=low?256:mobileMode?384:768;
 const bxCon=window.XionMat.concreteSet(THREE,bxSize,bxAniso),bxStl=window.XionMat.steelSet(THREE,bxSize,bxAniso);
 const bxConcrete=new THREE.MeshStandardMaterial({map:bxCon.albedo,normalMap:bxCon.normal,roughnessMap:bxCon.orm,roughness:1,metalness:0,vertexColors:true,envMapIntensity:.55});
 const bxSteel=new THREE.MeshStandardMaterial({map:bxStl.albedo,normalMap:bxStl.normal,roughnessMap:bxStl.orm,metalnessMap:bxStl.orm,roughness:1,metalness:1,vertexColors:true,envMapIntensity:1.1});
 function mergeBlocks(items,material,tile){
  if(!items.length)return;
  const shapes=[new THREE.BoxGeometry(1,1,1),new THREE.CylinderGeometry(.5,.5,1,18,1,false)],pos=[],nor=[],uv=[],col=[],idx=[],v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3(),c=new THREE.Color();
  for(const [m,color,d] of items){
   const g=shapes[d.shape],bp=g.attributes.position.array,bn=g.attributes.normal.array,bu=g.attributes.uv.array,bi=g.index.array,count=bp.length/3,base=pos.length/3,s0=d.i*SP,y0=P[d.i].y+d.h,rep=Math.max(1,Math.round(Math.PI*d.w/tile));
   c.set(color).convertSRGBToLinear();nm.getNormalMatrix(m);
   for(let k=0;k<count;k++){
    v.set(bp[k*3],bp[k*3+1],bp[k*3+2]);n.set(bn[k*3],bn[k*3+1],bn[k*3+2]);
    const lx=v.x*d.w,ly=v.y*d.ht,lz=v.z*d.len,ax=Math.abs(n.x),ay=Math.abs(n.y);
    v.applyMatrix4(m);n.applyMatrix3(nm).normalize();pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);
    let u,w2;
    if(d.shape===1){u=bu[k*2]*rep;w2=(y0+ly)/tile}
    else if(ay>.5){u=(s0+lz)/tile;w2=(d.lat+lx)/tile}
    else if(ax>.5){u=(s0+lz)/tile;w2=(y0+ly)/tile}
    else{u=(d.lat+lx)/tile;w2=(y0+ly)/tile}
    uv.push(u,w2);col.push(c.r,c.g,c.b)
   }
   for(let k=0;k<bi.length;k++)idx.push(base+bi[k])
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(pos.length/3>65535?new THREE.Uint32BufferAttribute(idx,1):new THREE.Uint16BufferAttribute(idx,1));
  const mesh=new THREE.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;S.add(mesh)
 }
 const bridge=MAP_ID==='coast',city=future||MAP_ID==='metro',castle=MAP_ID==='fortress',snow=MAP_ID==='alpine',sand=MAP_ID==='desert';
 const steel=castle?0x52443a:0x465360,accent=city?0x49eeff:castle?0xff8033:0xffce66;
 const deckTint=castle?0xa39688:0xb2b6ba,pierTint=castle?0xb0a393:0xbcc0c3,ceilTint=0x7c838b,paintTint=castle?0xa8431f:0xc2401f,cream=0xe4d9bf;
 const clearUnder=i=>P.every((p,j)=>p.y>=P[i].y-5||Math.hypot(p.x-P[i].x,p.z-P[i].z)>21);
 for(let i=0;i<N;i++){
  const h=P[i].y,gr=grade[i];
  if(h>.02||sand&&i>=140&&i<=149){
   if(i<jumpStart||i>jumpStart+3){
    block(i,0,-1.02,27.4,1.44,SP*1.45,deckTint,false,gr);                                          // deck slab
    if(h>5.2&&!mobileMode&&i%2===0)for(const lat of [-9,0,9])block(i,lat,-2.4,1.5,1.32,SP*2.1,pierTint,false,gr);   // box girders under the slab
    if(h>3&&!(bridge&&i>=112&&i<=191))for(const s of [-1,1]){                                      // F-profile crash barrier
     block(i,s*13.3,.2,.8,.5,SP*1.45,deckTint,false,gr);block(i,s*13.3,.72,.42,.56,SP*1.45,deckTint,false,gr)
    }
   }
   if(h>1&&i%5===0&&clearUnder(i)){
    const tall=h>5.2,capTop=tall?-3.04:-.95,capH=tall?1.5:1.2,capMid=capTop-capH/2;
    block(i,0,capMid,24,capH,3.9,pierTint);                                                        // hammerhead cap beam
    if(tall)block(i,0,capMid-capH/2-.35,15,.7,3.2,pierTint);
    const top=h+capTop-capH,ch=top+.5,cy=(top-.5)/2-h;
    if(h>3.2&&ch>1)for(const lat of city?[-5.6,5.6]:castle?[0]:[0]){
     if(castle){block(i,0,cy,17,ch,3.2,pierTint);continue}
     const dia=city?3.4:4;block(i,lat,cy,dia,ch,dia,pierTint,false,0,0,0,1);block(i,lat,-h+.2,dia*1.35,.9,dia*1.35,pierTint)  // round column on a footing
    }
   }
  }
  if(inTube(i)){
   block(i,0,9.2,31,1.5,SP*1.55,ceilTint,false,gr);
   if(i%3===0)block(i,0,8.2,29.4,1,.9,ceilTint,false,gr);                                          // ceiling ribs
   for(const s of [-1,1]){
    block(i,s*14,4.1,2,9.6,SP*1.65,deckTint,false,gr);
    if(i%4===0)block(i,s*12.7,3.9,.9,8.2,1.3,pierTint,false,gr);                                   // wall pilasters
    block(i,s*12.9,2,.16,.19,SP*1.35,accent,true,gr);
    if(i%3===0)block(i,s*6,8.37,.5,.13,3,0xfff6d8,true)
   }
  }
  if(bridge&&i>=112&&i<=191){
   const t=(i-112)/79,y=3+15*(2*t-1)**2,sl=60*(2*t-1)/(SP*79);
   for(const s of [-1,1]){
    block(i,s*12,y/2,.1,y,.1,cream,false,0,1);                                                     // hangers
    block(i,s*12,y,.5,.5,SP*1.35,paintTint,false,sl,1);                                            // main cable
    if(i%4===0)block(i,s*12,y,.85,.85,.7,paintTint,false,sl,1);                                    // cable bands
    block(i,s*13.4,-1.55,.5,2.3,SP*1.45,paintTint,false,gr,1);                                     // stiffening girder
    if(i%2===0){block(i,s*13.75,-1.55,.2,2.3,.45,paintTint,false,gr,1);block(i,s*13.3,0,.1,.95,.1,paintTint,false,gr,1)}
    block(i,s*13.3,.5,.12,.12,SP*1.45,paintTint,false,gr,1);                                       // hand rail
    if(i===112||i===191){
     block(i,s*12,5.5,2.6,11,3.6,paintTint,false,0,1);block(i,s*12,16,2,10,3,paintTint,false,0,1);  // stepped tower legs
     block(i,s*12,21.4,2.5,.6,3.5,paintTint,false,0,1);block(i,s*12,22.2,.5,.5,.5,0xff3b22,true)
    }
   }
   if(i===112||i===191){for(const[y2,hh,dd]of[[19.2,1.9,2.6],[12.5,1.3,2.2],[5.5,1.3,2.4]])block(i,0,y2,24,hh,dd,paintTint,false,0,1)}
  }
  if(city&&h>3||castle&&h>18){
   for(const s of [-1,1]){
    block(i,s*13.04,.72,.08,.14,SP*1.4,accent,true,gr);
    if(castle&&i%2===0)block(i,s*13,1,1.5,2,2,pierTint)
   }
  }
  if(sand&&i>=140&&i<=149)for(const s of [-1,1])block(i,s*10,.65,.4,.3,2.8,0xff8b31,true);
 }
 // Layered rock outcrops. Shared geometry colours upward faces according to altitude.
 if(snow||sand||castle){
  const geo=new THREE.DodecahedronGeometry(1,2),v=geo.attributes.position,colors=[];
  for(let j=0;j<v.count;j++){
   const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
   const noise=Math.sin(x*17+y*5)*Math.cos(z*19-y*11),band=Math.sin(25*y+3*x);
   const width=(1-.22*y)*(1+.07*noise+.05*band);
   v.setXYZ(j,x*width+.12*y,y+.06*noise,z*width);
   const tint=new THREE.Color(snow&&y+.12*noise>.52?0xf4fbff:sand?(band>.3?0xd48147:0xa05232):0x676970).convertSRGBToLinear().multiplyScalar(.88+.2*noise);
   colors.push(tint.r,tint.g,tint.b)
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const rock=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}),240);
  const random=mulb(714);let count=0;
  for(let i=0;i<N;i++){
   if(!(sand&&i>=183&&i<=241||snow&&i>=105&&i<=247||castle&&i>=280&&i<=345))continue;
   const side=snow?1:i%2===0?1:-1;
   dummy.position.copy(P[i]).addScaledVector(Nm[i],side*(25+random()*9));
   if(minD(dummy.position.x,dummy.position.z)<22)continue;
   const height=P[i].y+6+random()*13+Math.sin(i*.18)*5;
   rockZones.push({pos:dummy.position.clone(),radius:8});
   dummy.position.y=height*.35;dummy.scale.set(7+random()*3,height*.71,6+random()*5);
   dummy.rotation.set(0,random()*6,0);dummy.updateMatrix();rock.setMatrixAt(count++,dummy.matrix)
  }
  rock.count=count;rock.receiveShadow=true;rock.castShadow=true;S.add(rock);
  stoneSurface.then(t=>{if(t){rock.material.map=t;rock.material.bumpMap=t;rock.material.bumpScale=.13;rock.material.flatShading=false;rock.material.needsUpdate=true}})
 }
 function batch(items,m){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),m,items.length);
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(color).convertSRGBToLinear())});
  mesh.receiveShadow=true;S.add(mesh)
 }
 mergeBlocks(pieces,bxConcrete,4);mergeBlocks(bxPaint,bxSteel,3);batch(lit,new THREE.MeshBasicMaterial());
 function sign(i,title,sub){
  const canvas=cv(768,160,(x,w,h)=>{
   x.fillStyle='#101c2a';x.fillRect(0,0,w,h);x.fillStyle='#ffbd44';x.fillRect(0,0,14,h);x.textAlign='center';x.font='900 70px sans-serif';x.fillText(title,w/2,80);
   x.fillStyle='#ffffff';x.font='bold 35px sans-serif';x.fillText(sub,w/2,132)
  });
  const board=new THREE.Mesh(new THREE.PlaneGeometry(13,2.7),new THREE.MeshBasicMaterial({map:canvas}));
  board.position.copy(P[i]);board.position.y+=7;board.rotation.y=HD[i]+Math.PI;S.add(board);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(26,.35,.35),new THREE.MeshStandardMaterial({color:steel}));
  frame.position.copy(board.position);frame.position.y+=1.38;frame.rotation.y=HD[i];S.add(frame);
  for(const s of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.3,8.5,.3),frame.material);post.position.copy(P[i]).addScaledVector(Nm[i],s*12.8);post.position.y+=4.22;S.add(post)}
 }
 if(!future)sign(fork-8,cutSide>0?'SHORTCUT  ▶':'◀  SHORTCUT','GOLD LINE   /   SAVE '+Math.round((merge-fork)*SP-cutCurve.getLength())+' M');
 if(sand)sign(128,'JUMP AHEAD','STAY STRAIGHT');
 if(tube&&!future)sign(tube[0]-4,city?'UNDERGROUND':castle?'KING’S GATE':'TUNNEL','KEEP YOUR LINE');
}

const UP=new THREE.Vector3(0,1,0);
// Mountain range: ridged-noise heightfield with altitude/slope colouring (forest, scree, rock, snow) and a low saddle at the sun.
const rockT=cv(256,256,(x,w,h)=>{const R=mulb(5);x.fillStyle='#9a948e';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=110+R()*120|0;x.fillStyle=`rgba(${v},${v-4},${v-8},${.1+R()*.2})`;const s=2+R()*14;x.fillRect(R()*w,R()*h,s,s*(.3+R()*1.2))}
 for(let i=0;i<70;i++){x.strokeStyle=`rgba(30,26,24,${.15+R()*.25})`;x.lineWidth=1+R()*1.6;x.beginPath();let px=R()*w,py=R()*h;x.moveTo(px,py);for(let j=0;j<5;j++){px+=(R()-.5)*40;py+=R()*30;x.lineTo(px,py)}x.stroke()}});
{const NA=mobileMode?180:420,NR=mobileMode?30:64,R0=760,R1=1700,CX=0,CZ=110,sunA=Math.atan2(.8,.6),pos=new Float32Array((NA+1)*(NR+1)*3),uv=new Float32Array((NA+1)*(NR+1)*2),ix=[];
 for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++){const v=j*(NA+1)+i,a=i/NA*6.2832,t=j/NR,r=R0+(R1-R0)*t,ca=Math.cos(a),sa=Math.sin(a),nx=ca*3.2+t*2.3,ny=sa*3.2+t*1.8;
  const big=fbm(nx+10,ny+7,4);let rg=0,am=1,fr=1,sum=0;for(let o=0;o<5;o++){const n=1-Math.abs(vnoise((nx*2.2)*fr+o*17,(ny*2.2)*fr+o*5)*2-1);rg+=n*n*am;sum+=am;am*=.5;fr*=2.1}rg/=sum;
  const da=Math.abs(wrap(a-sunA)),valley=.26+.74*sm(0,.55,da),env=sm(0,.28,t)*(1-sm(.62,1,t)),base=40*sm(0,.5,t)*(1-sm(.7,1,t));
  let h=base+env*(70+330*big)*(.35+.9*rg)*valley+(fbm(nx*9,ny*9,3)-.5)*18*env;
  if(MAP_ID==='coast')h*=.14*(1-sm(.17,.5,ca));
 h*=MAP_ID==='alpine'?.19:MAP_ID==='metro'?.06:MAP_ID==='sunset'?.28:.65;
 if(MAP_ID==='desert')h=Math.min(h,112+big*70)*.78;
 pos.set([CX+ca*r,h-4,CZ+sa*r],v*3);uv[v*2]=i/NA*70;uv[v*2+1]=j/NR*10}
 for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*(NA+1)+i,b=a+1,c=a+NA+1,d=c+1;ix.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const nm=g.attributes.normal;for(let j=0;j<=NR;j++){const a=j*(NA+1),b=a+NA;const x=(nm.getX(a)+nm.getX(b))/2,y=(nm.getY(a)+nm.getY(b))/2,z=(nm.getZ(a)+nm.getZ(b))/2;nm.setXYZ(a,x,y,z);nm.setXYZ(b,x,y,z)}
 const colA=new Float32Array(pos.length),mix=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k];
 const FOR=[.065,.105,.065],MEAD=[.15,.18,.12],ROCK=[.22,.23,.23],ROCK2=[.14,.18,.21],SNOW=[.85,.82,.8];
 for(let v=0;v<pos.length/3;v++){const x=pos[v*3],y=pos[v*3+1]+4,z=pos[v*3+2],sl=1-nm.getY(v),n1=fbm(x*.012,z*.012,3),n2=fbm(x*.05,z*.05,2);
  const fm=1-sm(40,150+n1*50,y),rm=sm(.16,.4,sl+(n1-.5)*.2),snow=sm(190+n1*40,250+n1*40,y)*(1-sm(.28,.55,sl));
  let c=mix(mix(MEAD,mix(ROCK,ROCK2,n2),sm(80,200,y)),FOR,fm);c=mix(c,mix(ROCK,ROCK2,n2),rm*(1-fm*.6));c=MAP_ID==='desert'?mix([.48,.245,.11],[.19,.065,.027],clamp(sl*2+.14*Math.sin(y*.56)+n2*.34,0,1)):mix(c,SNOW,MAP_ID==='alpine'?sm(110+55*n1,195+55*n1,y)*(1-sm(.34,.66,sl)):snow*.4);const br=.88+.41*n2;colA.set([c[0]*br,c[1]*br,c[2]*br],v*3)}
 g.setAttribute('color',new THREE.BufferAttribute(colA,3));
 const mt=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,map:rockT,bumpMap:rockT,bumpScale:.18,roughness:1,metalness:0,envMapIntensity:.25}));mt.material.emissive.setRGB(.012,.015,.018);mt.frustumCulled=false;if(!future)S.add(mt);
 stoneSurface.then(t=>{if(t){mt.material.map=t;mt.material.bumpMap=t;rockT.dispose()}})
}
// stadium and crowd
const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.75},o));
const lathe=(a,n)=>new THREE.LatheGeometry(a.map(p=>new THREE.Vector2(...p)),n);
const V3=THREE.Vector3,crowdT={value:0};
const X=(g,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>g.scale(sx,sy,sz).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
const flat=(g,u=.25,v=.5)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,u,v);return g};
const limb=(a,b,r0,r1,sg=8)=>{const A=new V3(...a),d=new V3(...b).sub(A),L=d.length(),g=new THREE.CylinderGeometry(r1,r0,L,sg,1).translate(0,L/2,0);g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize())));return g.translate(A.x,A.y,A.z)};
const ball=(p,r,sx=1,sy=1,sz=1)=>X(new THREE.SphereGeometry(r,8,6),p[0],p[1],p[2],sx,sy,sz);
const mrg=L=>{const p=[],n=[],u=[],ix=[];let o=0;for(const g of L){p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);u.push(...g.attributes.uv.array);for(const k of g.index.array)ix.push(k+o);o+=g.attributes.position.count}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(ix);return G};
// pose 0: seated, hands in lap. 1: both arms raised cheering. 2: one arm up waving a flag.
const buildPerson=pose=>{const sh=[X(new THREE.CylinderGeometry(.185,.16,.5,14,1),0,.27,0,1,1,.62),X(new THREE.SphereGeometry(.185,14,6,0,6.2832,0,1.5708),0,.52,0,1,.45,.62),ball([-.2,.5,0],.07),ball([.2,.5,0],.07)],sk=[];
 const arm=(s,up)=>{const S_=[s*.2,.5,0],E=up?[s*.33,.73,-.03]:[s*.235,.25,-.03],H=up?[s*.39,.98,-.06]:[s*.14,.2,-.27];sh.push(limb(S_,E,.052,.045),ball(E,.046));sk.push(flat(limb(E,H,.04,.033)),flat(ball(H,.037)))};
 arm(-1,pose===1);arm(1,pose>0);
 sk.push(flat(limb([0,.5,0],[0,.69,0],.052,.048)),X(new THREE.SphereGeometry(.115,18,14),0,.79,0,.9,1.08,1),flat(X(new THREE.SphereGeometry(.088,10,8),0,.725,-.018,1,.95,1)),flat(ball([.104,.79,.012],.026,.45,1,.8)),flat(ball([-.104,.79,.012],.026,.45,1,.8)),flat(ball([0,.775,-.113],.02,1,1.3,1.4)));
 let flag=null;if(pose===2){const pole=flat(limb([.39,.9,-.06],[.39,1.58,-.06],.01,.008,5),.01,.5),cl=new THREE.PlaneGeometry(.46,.3,6,3),p=cl.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*14)*.02*(p.getX(i)+.23)/.46);cl.computeVertexNormals();flag=mrg([pole,X(cl,.62,1.43,-.06)])}
 return{shirt:mrg(sh),skin:mrg(sk),flag}};
const PERS=[0,1,2].map(buildPerson);
const PANTSG=(()=>{const pt=[X(new THREE.SphereGeometry(.17,12,8),0,.07,0,1,.62,.75)];for(const s of[-1,1]){const hp=[s*.09,.08,-.02],kn=[s*.095,.1,-.4],an=[s*.095,-.2,-.44];pt.push(limb(hp,kn,.082,.066),ball(kn,.066),limb(kn,an,.064,.05),X(new THREE.BoxGeometry(.09,.07,.2),s*.095,-.235,-.5))}return mrg(pt)})();
const hTop=()=>X(new THREE.SphereGeometry(.123,16,8,0,6.2832,0,1.05),0,.79,.002,.9,1.08,1.02),hBack=()=>X(new THREE.SphereGeometry(.123,16,8,-.5236,4.1888,1.05,.75),0,.79,.002,.9,1.08,1.02);
const HAIRG=[mrg([hTop(),hBack()]),mrg([hTop(),hBack(),X(new THREE.CylinderGeometry(.125,.1,.34,12,1,true,-2.0944,4.1888),0,.62,.018,.9,1,1)]),mrg([X(new THREE.SphereGeometry(.13,14,8,0,6.2832,0,1.35),0,.795,.002,.9,1.08,1.02),X(new THREE.CylinderGeometry(.13,.13,.01,14,1,false,Math.PI-.95,1.9),0,.83,-.07)])];
const faceT=cv(512,256,(x,w,h)=>{const fx=384;x.fillStyle='#f0f0f0';x.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){const v=225+Math.random()*30|0;x.fillStyle=`rgba(${v},${v},${v},.35)`;x.fillRect(Math.random()*w,Math.random()*h,3,3)}
 let g=x.createRadialGradient(fx-30,150,2,fx-30,150,22);g.addColorStop(0,'rgba(190,190,190,.45)');g.addColorStop(1,'rgba(190,190,190,0)');x.fillStyle=g;x.fillRect(fx-60,120,60,60);g=x.createRadialGradient(fx+30,150,2,fx+30,150,22);g.addColorStop(0,'rgba(190,190,190,.45)');g.addColorStop(1,'rgba(190,190,190,0)');x.fillStyle=g;x.fillRect(fx,120,60,60);
 x.lineCap='round';x.strokeStyle='rgba(45,45,45,.8)';x.lineWidth=3.4;for(const s of[-1,1]){x.beginPath();x.moveTo(fx+s*33,100);x.quadraticCurveTo(fx+s*22,94,fx+s*9,99);x.stroke()}
 for(const s of[-1,1]){x.fillStyle='#fff';x.beginPath();x.ellipse(fx+s*21,111,8.5,4.2,0,0,6.283);x.fill();x.fillStyle='#2a2a2a';x.beginPath();x.arc(fx+s*21,111,3.6,0,6.283);x.fill();x.strokeStyle='rgba(30,30,30,.85)';x.lineWidth=2;x.beginPath();x.ellipse(fx+s*21,111,8.8,4.4,0,3.3,6.1);x.stroke();x.strokeStyle='rgba(120,120,120,.35)';x.lineWidth=2;x.beginPath();x.ellipse(fx+s*21,114,8,3,0,.2,2.9);x.stroke()}
 x.strokeStyle='rgba(90,90,90,.28)';x.lineWidth=3;for(const s of[-1,1]){x.beginPath();x.moveTo(fx+s*5,116);x.quadraticCurveTo(fx+s*8,130,fx+s*7,138);x.stroke()}
 x.fillStyle='rgba(60,60,60,.45)';for(const s of[-1,1]){x.beginPath();x.ellipse(fx+s*4.5,140,2.4,1.5,0,0,6.283);x.fill()}
 x.fillStyle='rgba(150,150,150,.55)';x.beginPath();x.ellipse(fx,157,11,3.4,0,0,6.283);x.fill();x.strokeStyle='rgba(60,60,60,.85)';x.lineWidth=2.2;x.beginPath();x.moveTo(fx-12,155);x.quadraticCurveTo(fx,158,fx+12,155);x.stroke();
 g=x.createRadialGradient(fx,166,1,fx,166,10);g.addColorStop(0,'rgba(150,150,150,.4)');g.addColorStop(1,'rgba(150,150,150,0)');x.fillStyle=g;x.fillRect(fx-12,160,24,14)});
const flagT=cv(128,86,(x,w,h)=>{x.fillStyle='#d6cdbc';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(8,0,w,h/3);x.fillStyle='#e0e0e0';x.fillRect(8,h/3,w,h/3);x.fillStyle='#9a9a9a';x.fillRect(8,2*h/3,w,h/3);x.fillStyle='#fff';x.beginPath();x.arc(w*.55,h/2,14,0,6.283);x.fill()});
const cm_=m=>{m.onBeforeCompile=sh=>{sh.uniforms.uT=crowdT;sh.vertexShader='attribute float aA;uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float ph=instanceMatrix[3].x*2.9+instanceMatrix[3].z*1.9+instanceMatrix[3].y*.7;float lf=max(position.y-.4,0.);
 transformed.y+=lf*sin(uT*(3.+aA*3.5)+ph)*(.014+.085*aA)*(1.+aA*1.5);transformed.x+=lf*sin(uT*(2.+aA*2.)+ph*1.3)*(.03+.09*aA);`)};return m};
const mFace=cm_(new THREE.MeshStandardMaterial({map:faceT,roughness:.58,envMapIntensity:.5})),mShirt=cm_(new THREE.MeshStandardMaterial({roughness:.92,envMapIntensity:.3})),mPants=cm_(new THREE.MeshStandardMaterial({roughness:.95})),mHair=cm_(new THREE.MeshStandardMaterial({roughness:.55,side:THREE.DoubleSide})),mFlag=cm_(new THREE.MeshStandardMaterial({map:flagT,roughness:.8,side:THREE.DoubleSide}));
const SHIRT=[0xb83a3a,0x2f5fa8,0xe3b23c,0xe8e4dc,0x2d8c7f,0x6a4a9a,0x33383f,0x8a2a2a,0x587a4c,0xc9672c,0x1f2c4d,0xcfd3d9],SKIN=[0xf0c8a8,0xe0b08a,0xc98f68,0xa3694a,0x7a4b32,0x56341f],HAIR=[0x120d0a,0x2a1a10,0x4a3020,0x7a5530,0xb98d4f,0x8a8a8a,0xd9d4c8],CAPC=[0xd8261d,0x1a3a8a,0xf4f0ea,0xffb04a,0x1b1b1f],PANTC=[0x22314f,0x2b2b2b,0x6b5b45,0x3a4a6b,0x4a4a52],FLAGC=[0xd8261d,0x1a3a8a,0xffb04a,0x1b8a3a,0xf4f0ea];
const pick=a=>new THREE.Color(a[Math.random()*a.length|0]).convertSRGBToLinear();
const stands=[],fans=[],banner=cv(1024,96,(x,w,h)=>{x.fillStyle='#14182e';x.fillRect(0,0,w,h);x.fillStyle='#e83b18';x.fillRect(0,0,w,6);x.fillStyle='#e7eaed';x.font='italic 800 44px sans-serif';x.textAlign='center';x.fillText('XION    /    GRAND PRIX SERIES',w/2,63)});
// Batch opaque, rigid siblings. Steering, wheels and rider groups keep their own transforms.
function batchRigid(group,minimum=3){
 const sets=new Map();
 for(const o of group.children){
  if(!o.isMesh||o.geometry.userData.sharedCoupe||o.isInstancedMesh||o.children.length||!o.visible||Array.isArray(o.material)||o.material.transparent||o.geometry.attributes.color||o.geometry.attributes.tangent||o.geometry.attributes.aA)continue;
  if(!sets.has(o.material))sets.set(o.material,[]);
  sets.get(o.material).push(o)
 }
 for(const [material,list] of sets){
  if(list.length<minimum)continue;
  const vertices=[],normals=[],tex=[],indices=[];
  for(const o of list){
   o.updateMatrix();const temp=o.geometry.clone().applyMatrix4(o.matrix);
   const {position,normal,uv}=temp.attributes,start=vertices.length/3;
   for(let i=0;i<position.count;i++){
    vertices.push(position.getX(i),position.getY(i),position.getZ(i));
    normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    tex.push(uv?uv.getX(i):0,uv?uv.getY(i):0)
   }
   if(temp.index)for(const i of temp.index.array)indices.push(start+i);
   else for(let i=0;i<position.count;i++)indices.push(start+i);
   group.remove(o);temp.dispose()
  }
  const geom=new THREE.BufferGeometry();
  for(const [name,array,size] of [['position',vertices,3],['normal',normals,3],['uv',tex,2]])geom.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
  geom.setIndex(indices);
  const merged=new THREE.Mesh(geom,material);merged.castShadow=list.some(m=>m.castShadow);
  merged.receiveShadow=list.some(m=>m.receiveShadow);group.add(merged)
 }
}

const audience=window.createWoodland?photoLoader.load('./scenery/crowd.webp'):cv(1024,256,x=>{
 const rng=mulb(461);
 for(let row=6;row>=0;row--)for(let j=0;j<46;j++){
  const a=22*j+rng()*6,y=230-row*34+rng()*6;
  x.fillStyle=['#e85831','#1a3659','#dbcac0','#4794bb','#ddbc4f','#263551'][Math.floor(rng()*6)];
  x.fillRect(a,y,19,26);x.fillStyle=rng()<.5?'#d5a57c':'#885334';x.beginPath();x.arc(a+10,y-5,7,0,Math.PI*2);x.fill();
  x.fillStyle='#231f26';x.fillRect(a+3,y-12,14,5)
 }
});
audience.encoding=THREE.sRGBEncoding;
audience.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
const distantCrowd=new THREE.MeshBasicMaterial({map:audience,color:0xaeabad,alphaTest:.34,side:THREE.DoubleSide});
function stand(pos,ry){const g=new THREE.Group();g.position.copy(pos);g.rotation.y=ry;S.add(g);
 const put=(a,b,c,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o);return o};
 const con=M(0x525051,{map:curbT}),steel=M(0x17181f,{metalness:.7,roughness:.4}),seats=M(0x14283a);
 for(let r=0;r<7;r++){const h=1.2+r*.75;put(30,h,1.4,con,0,h/2,r*1.4+.7);put(29.4,.12,.5,seats,0,h+.2,r*1.4+1)}
 put(30,9,.3,steel,0,4.5,10.1);for(const x of[-14.8,-5,5,14.8])put(.25,11,.25,steel,x,5.5,10.2);
 for(const x of [-14.8,-5,5,14.8]){
  put(.28,10.8,.28,steel,x,5.4,.4);
  put(.28,.34,10.6,steel,x,10.52,5.2).rotation.x=.08;
  put(.18,3.4,.18,steel,x,9.42,1.54).rotation.x=.84;
 }
 const canopy=put(31,.25,11,M(0x38393e,{metalness:.36,roughness:.42}),0,10.8,5.2);canopy.rotation.x=.08;canopy.castShadow=true;
 // Ribbed cantilever roof, diagonal trusses, lighting and the front safety rail.
 const fascia=M(0x585d64,{roughness:.44,metalness:.51});
 const soffit=M(0x26292e,{roughness:.64});
 const lamp=M(0xe5ebef,{emissive:0xffefc6,emissiveIntensity:MAP_ID==='metro'?3.8:.87});
 put(31,.57,.23,fascia,0,11.07,-.42);put(31,.09,.28,steel,0,10.77,-.41);
 put(30.8,.11,.28,steel,0,9.62,-.29);
 for(let j=0;j<30;j++){
  const x=j-14.5;
  put(.075,1.43,.069,steel,x,10.17,-.29).rotation.z=(j%2===0?1:-1)*.81;
  if(j%3===1){
   put(1.83,.23,.41,soffit,x,9.52,-.32);
   put(1.65,.1,.35,lamp,x,9.43,-.4).rotation.x=.53;
   put(.13,.25,10.8,steel,x,10.42,5.23).rotation.x=.08
  }
  if(!mobileMode)put(.065,.071,10.7,fascia,x,10.59,5.22).rotation.x=.08
 }
 for(let j=0;j<16;j++)put(.05,1.15,.054,fascia,j*1.98-14.85,1.71,-.07);
 for(let y of [1.61,2.26])put(30,.052,.052,fascia,0,y,-.07);
 for(const x of [-14.9,14.9]){
  for(let r=0;r<7;r++)put(.06,1.18,.06,steel,x,1.78+.75*r,.45+1.4*r);
  put(.08,.075,10.8,steel,x,4.61,4.7).rotation.x=-.492
 }
 put(30,1.1,.15,new THREE.MeshBasicMaterial({map:banner}),0,.65,-.1);
 {
  const rows=new THREE.BufferGeometry(),pos3=[],uv3=[],idx3=[];
  for(let j=0;j<7;j++){
   const y=1.18+.75*j,z=.64+1.4*j,i=4*j;
   pos3.push(-14.8,y,z,14.8,y,z,-14.8,y+2.14,z,14.8,y+2.14,z);
   const lo=window.createWoodland?(j+.01)/7:34*j/256,hi=window.createWoodland?(j+.99)/7:(34*j+35)/256;
   uv3.push(0,lo,1,lo,0,hi,1,hi);idx3.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  rows.setAttribute('position',new THREE.Float32BufferAttribute(pos3,3));rows.setAttribute('uv',new THREE.Float32BufferAttribute(uv3,2));rows.setIndex(idx3);const crowd=new THREE.Mesh(rows,distantCrowd);g.add(crowd);g.userData.farCrowd=crowd;
  if(mobileMode){batchRigid(g);stands.push(g);return}
 }
 const list=[];for(let r=0;r<7;r++)for(let c=0;c<32;c++)if(Math.random()<.88){const q=Math.random(),h=Math.random();list.push({x:-14.4+c*.93+Math.random()*.22,y:1.47+r*.75,z:r*1.4+.95+(Math.random()-.5)*.12,pose:q<.2?1:q<.32?2:0,k:.94+Math.random()*.14,wd:.92+Math.random()*.2,hair:h<.12?3:h<.5?0:h<.8?1:2})}
 const O=new THREE.Object3D(),cnt=f=>list.filter(f).length,mk=(geo,mat,n)=>{if(!n)return null;const q=geo.clone();q.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,5,5),24);q.setAttribute('aA',new THREE.InstancedBufferAttribute(new Float32Array(n),1));const m=new THREE.InstancedMesh(q,mat,n);g.add(m);return m};
 const mS=[0,1,2].map(p=>mk(PERS[p].shirt,mShirt,cnt(l=>l.pose===p))),mK=[0,1,2].map(p=>mk(PERS[p].skin,mFace,cnt(l=>l.pose===p))),mF=mk(PERS[2].flag,mFlag,cnt(l=>l.pose===2)),mP=mk(PANTSG,mPants,list.length),mH=[0,1,2].map(h=>mk(HAIRG[h],mHair,cnt(l=>l.hair===h)));
 const ct={S:[0,0,0],H:[0,0,0],F:0,P:0},putInstance=(m,i,col,a)=>{m.setMatrixAt(i,O.matrix);m.setColorAt(i,col);m.geometry.attributes.aA.array[i]=a};
 for(const l of list){O.position.set(l.x,l.y,l.z);O.rotation.set((Math.random()-.5)*.06,(Math.random()-.5)*.5,(Math.random()-.5)*.05);O.scale.set(l.k*l.wd,l.k,l.k);O.updateMatrix();const a=l.pose?1:0,p=l.pose;
  putInstance(mS[p],ct.S[p],pick(SHIRT),a);putInstance(mK[p],ct.S[p]++,pick(SKIN),a);putInstance(mP,ct.P++,pick(PANTC),0);
  if(p===2)putInstance(mF,ct.F++,pick(FLAGC),1);
  if(l.hair<3)putInstance(mH[l.hair],ct.H[l.hair]++,l.hair===2?pick(CAPC):pick(HAIR),a)}
 for(const m of[...mS,...mK,mF,mP,...mH])if(m){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.geometry.attributes.aA.needsUpdate=true}
 batchRigid(g);stands.push(g)}
const far=(x,z,d)=>cutDist(x,z)>d&&P.every(p=>(p.x-x)**2+(p.z-z)**2>d*d);
for(let i=0;!future&&i<N&&stands.length<(mobileMode?6:14);i+=14)for(const side of[1,-1]){const o=Nm[i].clone().multiplyScalar(side),pos=P[i].clone().addScaledVector(o,W/2+11),a=new THREE.Vector3(o.z,0,-o.x);
 let ok=!inTube(i)&&P[i].y<2&&stands.length<(mobileMode?6:14)&&stands.every(q=>q.position.distanceTo(pos)>34);
 for(const x of[-15,-7,0,7,15])for(const z of[0,5,11]){const v=pos.clone().addScaledVector(a,x).addScaledVector(o,z);ok=ok&&far(v.x,v.z,W/2+8)}
 if(ok)stand(pos,Math.atan2(o.x,o.z))}
// Protective mesh, uprights and tension wires follow the outside of the barriers.
{
 const beams=[],panels=[],coords=[],edges=[],dummy=new THREE.Object3D();
 const meshTex=cv(128,128,(x,w,h)=>{
  x.clearRect(0,0,w,h);x.strokeStyle='#30363a';x.lineWidth=1.3;
  for(const dir of [-1,1])for(let j=-4;j<=8;j++){
   x.beginPath();x.moveTo(j*32,0);x.lineTo(j*32+dir*w,h);x.stroke()
  }
 });
 const beam=(a,b,w)=>{
  dummy.position.lerpVectors(a,b,.5);dummy.lookAt(b);
  dummy.scale.set(w,w,a.distanceTo(b)+.022);dummy.updateMatrix();beams.push(dummy.matrix.clone())
 };
 for(const side of [-1,1])for(let k=0;k<N;k++){
  const j=(k+1)%N;
  if(inTube(k)||inTube(j)||P[k].y>1||P[j].y>1||k>=jumpStart&&k<jumpStart+4)continue;
  const a=P[k].clone().addScaledVector(Nm[k],side*(W/2+3.45)),b=P[j].clone().addScaledVector(Nm[j],side*(W/2+3.45));
  if(cutDist(a.x,a.z)<12||cutDist(b.x,b.z)<12)continue;
  if(future||!(k<30||k>N-34||stands.some(t=>t.position.distanceToSquared(a)<26**2)||(['metro','sunset'].includes(MAP_ID)&&Math.floor(k/32)%4===1)))continue;
  const point=(v,y)=>new THREE.Vector3(v.x,v.y+y,v.z);
  const h=3.32;
  beam(point(a,.82),point(a,h+.04),.082);
  for(let level of [1.01,2.09,h])beam(point(a,level),point(b,level),level===h?.07:.032);
  if(!low){
   const n=panels.length/3;
   for(const p of [point(a,.9),point(b,.9),point(a,h),point(b,h)])panels.push(p.x,p.y,p.z);
   const end=a.distanceTo(b)*1.62;
   coords.push(0,0,end,0,0,3.9,end,3.9);edges.push(n,n+1,n+2,n+2,n+1,n+3)
  }
 }
 const rail=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:0x484e52,metalness:.68,roughness:.41}),beams.length);
 beams.forEach((mat,i)=>rail.setMatrixAt(i,mat));rail.receiveShadow=true;rail.castShadow=!mobileMode;S.add(rail);
 if(edges.length){
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(panels,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));geom.setIndex(edges);
  const mesh=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({map:meshTex,side:THREE.DoubleSide,transparent:true,depthWrite:false,opacity:.76}));S.add(mesh)
 }
}

// TV camera towers with operators
const towers=[];
for(let i=30;i<N;i+=75){let v;for(const s of[1,-1]){const c=P[i].clone().addScaledVector(Nm[i],s*(W/2+5));if(far(c.x,c.z,W/2+3)){v=c;break}}if(!v)continue;
 const g=new THREE.Group();g.position.copy(v);S.add(g);const dark=M(0x1d1f26,{metalness:.6,roughness:.4});
 const put=(geo,m,x,y,z,to=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;to.add(o);return o},B=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
 for(const x of[-.8,.8])for(const z of[-.8,.8])put(B(.12,4,.12),dark,x,2,z);put(B(2,.15,2),dark,0,4,0);
 const rig=new THREE.Group();rig.position.y=4.1;g.add(rig);const vest=M(0xff8a00),skin=M(0xb97a55),jeans=M(0x22314f);
 {const op=new THREE.Group();op.position.set(0,.75,-.55);op.rotation.y=Math.PI;rig.add(op);const sk2=new THREE.MeshStandardMaterial({map:faceT,color:0xb97a55,roughness:.6});put(PERS[0].shirt,vest,0,0,0,op);put(PERS[0].skin,sk2,0,0,0,op);put(HAIRG[0],M(0x17110d,{side:THREE.DoubleSide}),0,0,0,op)}
 for(const s of[-1,1]){put(B(.14,.75,.16),jeans,s*.11,.38,-.55,rig);0}
 put(B(.3,.3,.6),dark,0,1.38,.05,rig);put(new THREE.CylinderGeometry(.11,.14,.35,16).rotateX(Math.PI/2),M(0x0a0a0c,{metalness:.8,roughness:.2}),0,1.38,.5,rig);
 put(B(.06,1.2,.06),dark,0,.6,.05,rig);put(new THREE.SphereGeometry(.035),M(0xff2020,{emissive:0xff0000,emissiveIntensity:2}),0,1.58,.2,rig);
 towers.push({g,rig})}
// Cinematic helicopter escort with animated rotors, a visible door gunner and short tracer bursts.
const heli=new THREE.Group(),heliRotor=new THREE.Group(),heliTailRotor=new THREE.Group(),heliGunner=new THREE.Group();
const hmat=(c,r=.55,m=.35)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const hb=hmat(0x29343a,.48,.62),ht=hmat(0x11191e,.36,.72),hg=new THREE.MeshPhysicalMaterial({color:0x152c39,metalness:.42,roughness:.12,clearcoat:1,transparent:true,opacity:.82}),hm=hmat(0x89939a,.32,.82),hs=hmat(0x9b684c,.7,.05),hu=hmat(0x303c32,.8,.05);
function hmesh(g,m,x,y,z,p=heli){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
hmesh(new THREE.SphereGeometry(1,24,16),hb,0,0,0).scale.set(1.12,.62,2);
hmesh(new THREE.SphereGeometry(1,20,14),hg,0,.12,1.08).scale.set(.86,.43,.92);
hmesh(new THREE.BoxGeometry(.1,.08,2.5),ht,0,.53,-1.5);
hmesh(new THREE.CylinderGeometry(.12,.2,3.8,12),hb,0,.05,-3).rotation.x=Math.PI/2;
hmesh(new THREE.ConeGeometry(.28,.75,12),hb,0,.05,-4.85).rotation.x=-Math.PI/2;
for(const x of[-.8,.8]){hmesh(new THREE.BoxGeometry(.12,.13,2.3),ht,x,-.54,-.2);hmesh(new THREE.CylinderGeometry(.055,.055,1.5,10),hm,x,-.82,.55).rotation.z=Math.PI/2}
hmesh(new THREE.CylinderGeometry(.09,.12,.55,12),ht,0,.72,-.25);
heliRotor.position.set(0,1.05,-.25);heli.add(heliRotor);
for(let i=0;i<4;i++){const b=hmesh(new THREE.BoxGeometry(.19,.045,7.2),hm,0,0,0,heliRotor);b.rotation.y=i*Math.PI/2}
heliTailRotor.position.set(0,.12,-4.45);heli.add(heliTailRotor);
for(let i=0;i<4;i++){const b=hmesh(new THREE.BoxGeometry(.09,.12,1.1),hm,0,0,0,heliTailRotor);b.rotation.x=i*Math.PI/2}
heliGunner.position.set(1.02,-.02,-.15);heli.add(heliGunner);
hmesh(new THREE.BoxGeometry(.34,.55,.27),hu,0,-.05,0,heliGunner);hmesh(new THREE.SphereGeometry(.19,14,12),hs,0,.36,.1,heliGunner);
hmesh(new THREE.SphereGeometry(.205,14,10),ht,0,.43,.1,heliGunner).scale.set(1.05,.55,1);
hmesh(new THREE.CylinderGeometry(.045,.055,.95,10),ht,.25,-.12,.48,heliGunner).rotation.x=Math.PI/2.4;
hmesh(new THREE.CylinderGeometry(.045,.06,.95,10),ht,.35,-.18,.68,heliGunner).rotation.x=Math.PI/2.3;
const gun=hmesh(new THREE.CylinderGeometry(.055,.075,.9,10),hm,.43,-.12,1,heliGunner);gun.rotation.x=Math.PI/2;
S.add(heli);heli.visible=false;const tracers=[],tracerMat=new THREE.LineBasicMaterial({color:0xffd18a,transparent:true,opacity:.9});
for(let i=0;i<4;i++){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),tracerMat);line.visible=false;S.add(line);tracers.push(line)}
// camera views
const VIEWS=['Chase','Close','Cockpit','Bonnet','TV camera','Helicopter','Side'];let view=0;
const vb=document.createElement('button');vb.id='cameraToggle';vb.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:20;pointer-events:auto';
let cinemaCamReady=false;
const label=()=>vb.textContent=mobileMode?'View · '+VIEWS[view]:'Camera: '+VIEWS[view]+' (C)';const nextView=()=>{view=(view+1)%VIEWS.length;cinemaCamReady=false;cinemaLookReady=false;label()};label();document.body.appendChild(vb);vb.onclick=()=>{nextView();vb.blur()};
let cinemaLook=new THREE.Vector3(),cinemaLookReady=false;
function setCam(p,sp,dt,f){
 if(view===2&&(p.m.coupe||p.d.body||p.d.type==='bike'))instruments(Math.round(Math.abs(p.v)*3.6));
 const g=p.m.g;g.updateMatrixWorld(true);
 const loc=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));
 const speed=clamp(sp/125,0,1);
 let fov=58+speed*10+(p.nit?3:0),pos,look;
 if(view===0||view===1||inTube(p.idx)&&view>=4){
  const isBike=p.d.type==='bike',distance=isBike?(view===0?5.09:3.92):(view===0?7.72:5.94),height=isBike?(view===0?2.08:1.87):(view===0?2.37:1.72);
  // Use the same smoothed heading for both camera placement and look direction.
  const forward=f.clone().normalize();
  pos=p.pos.clone().addScaledVector(forward,-distance);pos.y+=height+(p.d.body?p.d.hh-1.17:0)-grade[p.idx]*distance*Math.cos(p.h-HD[p.idx]);
  look=p.pos.clone().addScaledVector(forward,isBike?(view===0?3.3:2.5):(view===0?7.85:4.5));look.y+=(isBike?1.05:1.35)+grade[p.idx]*(isBike?3:6)*Math.cos(p.h-HD[p.idx]);
  fov=view===0?55+speed*10+(p.nit?3:0):66+speed*5;
 }else{
  if(view==2){if(p.d.type==='bike'){pos=loc(0,1.54,.126);look=loc(0,1.16,4)}else{pos=p.m.coupe?loc(0,.944,.33):loc(.3,.98+(p.d.seatY||0),-.42+(p.d.seatZ||0));look=loc(p.m.coupe?0:.22,.81+(p.d.seatY||0),4.2+(p.d.seatZ||0))}fov=78}
  else if(view==3){pos=p.d.type==='bike'?loc(0,1.21,.98):loc(0,1.0+(p.d.seatY||0),.9+(p.d.seatZ||0));look=loc(0,.7+(p.d.seatY||0),8)}
  else if(view==4){const t=towers.reduce((a,b)=>a.g.position.distanceTo(p.pos)<b.g.position.distanceTo(p.pos)?a:b);pos=t.g.position.clone().setY(t.g.position.y+6.4);look=p.pos.clone().add(new THREE.Vector3(0,1,0));fov=clamp(600/pos.distanceTo(p.pos),20,55)}
  else if(view==5){pos=p.pos.clone().addScaledVector(f,-14);pos.y+=30;look=p.pos.clone().add(new THREE.Vector3(0,1,0));fov=55}
  else{pos=loc(p.d.type==='bike'?4.1:7.5,1.6,1);look=loc(0,.8,0);fov=48}
 }
 const bikeCockpit=view===2&&p.d.type==='bike';
 const snap=!cinemaCamReady||view===4||bikeCockpit;
 if(bikeCockpit)C.fov=fov;
 if(snap){C.position.copy(pos);cinemaLook.copy(look);cinemaCamReady=true;cinemaLookReady=true}
 else{C.position.lerp(pos,1-Math.exp(-dt*(view<2?10:13)));cinemaLook.lerp(look,1-Math.exp(-dt*(view<2?12:16)))}
 C.near=bikeCockpit?.125:view===2?.08:.5;
 C.fov+=(fov-C.fov)*(1-Math.exp(-dt*4.5));
 C.lookAt(cinemaLook);
 // Keep the chase horizon stable; no accumulated roll or artificial camera tilt.
 C.updateProjectionMatrix();
}
function world(p,t){
 cityScene?.update(t);
 updateVerge();
 woodland?.update(t);
 if(headlamp.parent){
  const dirX=Math.sin(p.h),dirZ=Math.cos(p.h),slope=grade[p.idx]||0;
  headlamp.position.copy(p.pos);headlamp.position.y+=.78;
  headlamp.position.x+=dirX*1.9;headlamp.position.z+=dirZ*1.9;
  headlamp.target.position.copy(p.pos);headlamp.target.position.y+=slope*16;
  headlamp.target.position.x+=dirX*16;headlamp.target.position.z+=dirZ*16;
  headlamp.intensity=p.m?.g?.visible?(future?186:MAP_ID==='metro'?130:75):0
 }
 all.forEach(c=>c.m.contact.visible=c.m.g.visible);
 for(const stand of stands){
  const d=stand.position.distanceToSquared(C.position);
  stand.visible=!cruising&&d<(mobileMode?180:395)**2;
  if(!mobileMode){
   const close=d<29**2;
   stand.userData.farCrowd.visible=!close;
   for(const part of stand.children)if(part.isInstancedMesh)part.visible=close
  }
 }
crowdT.value=t;vb.style.display=mode=='menu'?'none':'';fans.forEach((m,i)=>m.position.y=Math.max(0,Math.sin(t*5+i*1.7))*.12);
 towers.forEach(w=>w.rig.rotation.y=Math.atan2(p.pos.x-w.g.position.x,p.pos.z-w.g.position.z));
 const forward=new THREE.Vector3(Math.sin(p.h),0,Math.cos(p.h)),target=p.pos.clone().addScaledVector(forward,-18).add(new THREE.Vector3(Math.sin(t*.32)*9,24+Math.sin(t*1.4)*1.2,Math.cos(t*.32)*9));
 const airborne=!cruising&&(mode==='race'||mode==='count');
 if(airborne&&!heli.visible)heli.position.copy(target);
 heli.visible=airborne;heli.position.lerp(target,.055);heli.rotation.y=Math.atan2(p.pos.x-heli.position.x,p.pos.z-heli.position.z);heliRotor.rotation.y=t*23;heliTailRotor.rotation.x=t*34;
 heliGunner.rotation.y=Math.sin(t*1.8)*.18;heliGunner.rotation.x=.12+Math.sin(t*2.3)*.035;
 for(let i=0;i<tracers.length;i++){const active=mode==='race'&&heli.visible&&(t%(0.72+i*.09))<.085;tracers[i].visible=active;if(active){const a=heli.localToWorld(new THREE.Vector3(1.45,-.16,.95+i*.08)),b=p.pos.clone().addScaledVector(forward,13+i*3);b.y+=.35;tracers[i].geometry.setFromPoints([a,b]);tracers[i].geometry.attributes.position.needsUpdate=true}}
 cars.forEach(c=>{if(c.d.type!=='bike')c.m.sw.rotation.z=-c.st*1.6;const showFace=!(c===p&&view===2&&!roam&&mode!=='menu');c.m.head.visible=showFace&&!c.m.originalCrew;c.m.originalCrew?.look(showFace,c.st||0)})}
// cars
// Garage builds are plain data. Factory specifications stay immutable for multiplayer.
const neonTexture=cv(128,128,x=>{
 const r=x.createRadialGradient(64,64,1,64,64,63);
 r.addColorStop(0,'rgba(255,255,255,.98)');r.addColorStop(.52,'rgba(255,255,255,.74)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,128,128)
});
const factory=CARS.map(d=>({...d})),storageKey='xion.garage.1';
function defaults(i){
 const d=factory[i],bike=d.type==='bike';
 return {paint:'#'+d.col.toString(16).padStart(6,'0'),finish:0,accent:bike?'#eeeeee':'#f4f4f4',graphics:d.stripe?1:0,
 wing:bike?1:d.wing??1,kit:0,glass:bike?42:d.body?62:52,trim:'#17191e',rim:bike?'#b4bcc5':'#797e88',spokes:bike?1:d.cargo?1:d.body==='Truck'?0:d.body&&!d.sport?3:2,brake:'#ff5900',lip:0,
 headlight:'#dcebff',rear:'#ff1710',glow:0,neon:'#36cfff',seat:bike?'#c52026':'#683e2b',helmet:bike?'#ce1522':'#eeeeee',visor:'#18243e',suit:'#232630',fork:'#d2a34b',screen:1,
 speed:0,power:0,turn:0,stop:0,nitro:0,...(bike?XionBikes.config(i):{})}
}
const launchBike=/^[1-5]$/.test(params.get('bike')||'')?7+Number(params.get('bike')):null;
let saved={},equipped=0;
try{const data=JSON.parse(localStorage.getItem(storageKey)||'{}');if(factory[data.index]&&Number.isInteger(data.index))equipped=data.index;
 factory.forEach((d,i)=>{const v=data.builds?.[i];if(!v)return;const b=defaults(i);
 for(const k of Object.keys(b)){if(typeof b[k]==='string'?/^#[\da-f]{6}$/i.test(v[k]):Number.isInteger(v[k])&&v[k]>=0&&v[k]<=({glass:85,finish:3,wing:2,kit:2,graphics:3,spokes:3,lip:1,screen:2,glow:1}[k]??5))b[k]=v[k]}
 saved[i]=b})}catch{}
const linearColor=hex=>new THREE.Color(hex).convertSRGBToLinear();
function finishBuild(m,d,b){
 const bike=d.type==='bike',parts=m.parts;
 const [rough,metal,coat]=[[.22,.28,1],[.71,.05,.04],[.29,.84,.66],[.105,.97,1]][b.finish];
 Object.assign(parts.paint,{roughness:rough,metalness:metal,clearcoat:coat});
 for(const key of ['accent','trim','rim','brake','helmet','suit','seat','fork','visor'])if(parts[key])parts[key].color.copy(linearColor(b[key]));
 if(!bike){
  // Preserve the selected finish, soften clipped sky highlights on glossy paint.
  Object.assign(parts.paint,{envMapIntensity:mobileMode?1.19:1.04,clearcoatRoughness:.105});
  if(!b.finish)Object.assign(parts.paint,{metalness:.45,roughness:.225});
  Object.assign(parts.glass,{envMapIntensity:1.12,roughness:.085});
  parts.led.emissiveIntensity=1.35;
 }
 parts.glass.opacity=b.glass/100;
 if(!bike)parts.glass.color.setRGB(.011,.021,.033);
 parts.led.color.copy(linearColor(b.headlight));parts.led.emissive.copy(parts.led.color);
 m.tail.emissive.copy(linearColor(b.rear));m.tail.color.copy(m.tail.emissive).multiplyScalar(.3);
 if(bike){
  parts.screen.scale.y=[.66,1,1.21][b.screen];parts.screen.scale.z=[.79,1,1.04][b.screen];
  for(const wing of parts.wings){wing.visible=b.wing>0;wing.scale.x=b.wing===2?1.27:.84}
 }
 if(b.lip)for(const w of m.wh){
  const sides=bike?[-1,1]:[Math.sign(w.pv.position.x)];
  for(const sign of sides){const ring=new THREE.Mesh(new THREE.TorusGeometry(bike?w.r*.705:(w.f?.365:.39)*(d.wr||1)*.72,.011,8,48).rotateY(Math.PI/2),parts.accent);ring.position.x=sign*(bike?(w.f?.077:.102):.149);w.sp.add(ring)}
 }
 if(b.glow){
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(d.w*2.4,d.L*1.6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:linearColor(b.neon),map:neonTexture,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  glow.position.y=.074;glow.renderOrder=3;m.g.add(glow);m.glow=glow
 }
 {
  const groups=[];m.g.traverse(o=>{if(o.isGroup)groups.push(o)});
  groups.forEach(group=>batchRigid(group,bike?2:3))
 }
 return m
}
// A single shared, simplified body shell. Each car keeps its own rig, wheel set,
// trim, finish and controls. Keep the procedural shell until the file is ready.
// The instrument panel is visible in cockpit view. Update only when the reading changes.
const dashReadout=cv(512,128,x=>x.fillRect(0,0,512,128));
let lastSpeed=-1;
function instruments(kmh){
 if(kmh===lastSpeed)return;lastSpeed=kmh;
 const ctx=dashReadout.image.getContext('2d');
 ctx.fillStyle='#0c141b';ctx.fillRect(0,0,512,128);
 ctx.textAlign='center';ctx.fillStyle='#f4fafc';ctx.font='bold italic 81px sans-serif';
 ctx.fillText(String(kmh),249,110);
 ctx.font='bold 28px sans-serif';ctx.fillStyle='#c5d4df';ctx.fillText('KM/H',423,88);
 ctx.fillStyle='#ff6a38';ctx.font='bold italic 32px sans-serif';ctx.fillText('XION',78,91);
 for(let j=0;j<32;j++){
  ctx.fillStyle=kmh<j*10?'#253542':j>25?'#ff3c21':'#84d4ff';ctx.fillRect(18+j*15,10,12,13)
 }
 dashReadout.needsUpdate=true
}
instruments(0);
const coupeReady=THREE.GLTFLoader&&window.createWoodland?
 new THREE.GLTFLoader().loadAsync('./scenery/coupe.glb').then(asset=>{
  const body={};
  asset.scene.traverse(o=>{if(o.isMesh){o.geometry.userData.sharedCoupe=true;body[o.name]=o.geometry}});
  return body
 }).catch(()=>null):null;
const plates=CARS.map((d,i)=>d.type==='bike'?null:cv(256,64,(x,w,h)=>{
 x.fillStyle='#191a20';x.fillRect(0,0,w,h);
 x.strokeStyle='#868c92';x.lineWidth=3;x.strokeRect(2,2,w-4,h-4);
 x.fillStyle='#f6efe4';x.textAlign='center';x.font='bold 39px sans-serif';x.fillText('XION  '+String(i+1).padStart(2,'0'),w/2,47)
}));
function fitCoupe(m,d,b,index){
 if(d.body||!coupeReady||index===4||index===7||d.type==='bike')return;
 coupeReady.then(geometry=>{
  if(!geometry||m.retired||!geometry.paint)return;
  const {g,wh,driver,sw,parts}=m;
  for(const piece of g.children)if(piece.isMesh&&piece!==m.glow)piece.visible=false;
  const frame=new THREE.Group();
  frame.name='Coupe';frame.scale.set(d.w/2.23,1,d.L/4.36);g.add(frame);
  m.coupe=true;
  const make=(color,roughness,metalness=0)=>new THREE.MeshStandardMaterial({color:linearColor(color),roughness,metalness});
  const black=make(0x111315,.55,.2),carbon=make(0x23262b,.35,.55),metal=make(0xa1a5a8,.22,.92);
  const paint=parts.paint,glass=parts.glass;
  if(!b.finish){paint.roughness=.18;paint.metalness=.42}
  paint.clearcoatRoughness=.067;paint.envMapIntensity=1.27;
  Object.assign(glass,{transparent:true,depthWrite:false,side:THREE.FrontSide,roughness:.086,metalness:.19,envMapIntensity:1.48});
  const materials={base:black,seal:black,dash:carbon,steel:metal,glass,
   roof:[1,3,6].includes(index)?paint:parts.trim,paint,seat:parts.seat,
   trim:index===6||index===2?carbon:parts.trim,tail:m.tail,led:parts.led};
  function mesh(geo,material,x=0,y=0,z=0){
   const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);
   o.castShadow=material!==glass;o.receiveShadow=true;frame.add(o);return o
  }
  for(const [key,mat] of Object.entries(materials))mesh(geometry[key],mat);
  driver.position.set(-.30,-.06,.66);
  if(m.originalCrew)m.originalCrew.g.position.add(driver.position);
  sw.position.set(0,.646,.82);
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(.231,.058).rotateY(Math.PI),new THREE.MeshBasicMaterial({map:dashReadout,toneMapped:false}));
  panel.position.set(0,.805,.937);panel.rotation.x=.16;g.add(panel);
  for(const wheel of wh){
   const sign=Math.sign(wheel.pv.position.x),z=wheel.f?1.246:-1.554;
   wheel.pv.position.set(sign*.975*frame.scale.x,.375,z*frame.scale.z);
   wheel.pv.scale.set(.89,.375/(wheel.f?.365:.39),.375/(wheel.f?.365:.39));wheel.r=.375
  }
  paint.onBeforeCompile=sh=>{
   sh.uniforms.stripeColor={value:parts.accent.color};sh.uniforms.stripeStyle={value:b.graphics};
   sh.vertexShader='varying vec3 panel;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    panel=position;`);
   sh.fragmentShader='uniform vec3 stripeColor;uniform float stripeStyle;varying vec3 panel;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float u=abs(panel.x),aa=max(fwidth(u),.001);
    float twin=1.-smoothstep(.072-aa,.072+aa,abs(u-.153));
    float wide=1.-smoothstep(.165-aa,.165+aa,u);
    float flank=smoothstep(.9,1.02,u)*(1.-smoothstep(.024,.034,abs(panel.y-.55-.07*panel.z)));
    float stripe=stripeStyle>2.5?flank:step(.58,panel.y)*(stripeStyle>1.5?wide:twin);
    diffuseColor.rgb=mix(diffuseColor.rgb,stripeColor,stripe*step(.5,stripeStyle));
    float cut=u-.95+max(0.,.59-panel.y)*.86+max(0.,panel.y-.72)*.81;
    float sill=.444+.114*smoothstep(.53,1.,u);
    float rail=.802-.056*smoothstep(.4,1.,u);
    float sd=max(cut,max(sill-panel.y,panel.y-rail));
    float vent=(1.-smoothstep(-.006,.006,sd))*step(panel.z,-1.88);
    float slat=smoothstep(.74,1.,sin(139.*panel.y))*smoothstep(.42,.51,u);
    float shade=.012+.023*slat+.05*smoothstep(-.027,-.008,sd);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.98,1.09)*shade,vent);
    diffuseColor.rgb*=1.-.66*step(panel.z,-1.72)*(1.-smoothstep(.0015,.005,abs(panel.y-.845)));`);
  };
  paint.needsUpdate=true;
  const bar=(w,h,l,mat,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,l),mat,x,y,z);
  const curve=(points,r,mat)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),20,r,7),mat);
  const span=[.994,1.1,.902,.836,0,1.025,.81][index],level=b.wing===2?1.295:[1.14,1.24,1.081,1.05,0,1.16,1.12][index];
  for(const s of [-1,1]){
   if(b.wing){
    bar(.033,level-.758,.085,parts.trim,.53*s,(level+.758)*.5,-1.91).rotation.x=-.38;
    bar(.023,.105,b.wing===2?.34:.215,parts.trim,s*span,level,-1.98).rotation.x=-.14
   }
   if(b.kit){
    bar(.1,.067,2.07,parts.trim,s*1.07,.145,-.11);
    bar(.1,.015,2.08,parts.accent,s*1.083,.113,-.11);
    if(b.kit===2)for(let q=0;q<3;q++)bar(.13,.027,.155,parts.trim,s*1.036,.22+.066*q,1.74-.03*q).rotation.x=.36
   }
   const lens=[[s*([.235,.13,.39,.33,0,.22,.005][index]),.752,-2.164],[s*.57,.742,-2.158],[s*.8,.722,-2.116],[s*.911,.697,-2.086],[s*.996,.749,-2.014]];
   curve(lens,.047,black);
   curve(lens.map(([x,y,z])=>[x*1.01,y+.004,z-.043]),.018,m.tail);
   if(index===1||index===5)curve(lens.map(([x,y,z])=>[x*1.01,y-.032,z-.033]),.012,m.tail);
   if(index!==6){
    const px=s*([.66,.42,.095,.72,0,.52][index]);
    for(const [radius,material,z] of [[.087,metal,-2.149],[.072,black,-2.158]]){
     const pipe=mesh(new THREE.CylinderGeometry(radius,radius,.115,28).rotateX(Math.PI/2),material,px,.327,z);pipe.scale.y=.76
    }
   }
  }
  if(b.wing){
   bar(span*2,.035,b.wing===2?.29:.17,parts.trim,0,level,-1.98).rotation.x=-.12;
   bar(2*span,.023,.029,carbon,0,level+.006,-1.98-(b.wing===2?.143:.082))
  }
  for(let i=-2;i<=2;i++)bar(.017,.095,.36,carbon,i*.24,.205,-2.01).rotation.x=-.14;
  bar(.398,.119,.042,black,0,.548,-2.195);
  mesh(new THREE.PlaneGeometry(.36,.094).rotateY(Math.PI),new THREE.MeshStandardMaterial({map:plates[index],roughness:.57}),0,.548,-2.217);
  batchRigid(frame)
 })
}

function assemble(i,b){
 const base=factory[i],d={...base,plate:i,col:parseInt(b.paint.slice(1),16),wing:b.wing,custom:b};
 const m=finishBuild(makeCar2(d),d,b);fitCoupe(m,d,b,i);return m
}
function releaseModel(m){
 m.retired=true;m.skeleton?.dispose();
 m.g.removeFromParent?.();if(m.g.parent)m.g.parent.remove(m.g);
 const materials=new Set();m.g.traverse(o=>{if(o.isMesh){if(!o.geometry.userData.sharedCoupe)o.geometry.dispose();materials.add(o.material)}});materials.forEach(mat=>mat.dispose())
}

const bikeGrip=side=>new THREE.Vector3(side*.315,1.24,.34);
// A continuous moulded shell with a recessed opening, visor gasket and chin bar.
// Both rigs use the same local coordinates so hiding the head works in cockpit view.
function fullFace(parent,x,y,z,size,shell,visor,trim,accent){
 const group=new THREE.Group();group.position.set(x,y,z);group.scale.setScalar(size);parent.add(group);
 const attach=(geometry,material,x=0,y=0,z=0)=>{
  const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o
 };
 const band=(rings,mat,arc=Math.PI,steps=low?18:32)=>{
  const pos=[],uv=[],ix=[];
  for(let j=0;j<rings.length;j++){
   const [h,w,d,offset]=rings[j];
   for(let i=0;i<=steps;i++){
    const t=i/steps,a=(t*2-1)*arc,k=pos.length/3;
    pos.push(Math.sin(a)*w,h,offset+Math.cos(a)*d);uv.push(t,j/(rings.length-1));
    if(i&&j)ix.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1)
   }
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(ix);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  return attach(geo,mat)
 };
 shell.metalness=.26;shell.roughness=.18;shell.envMapIntensity=1.39;
 visor.roughness=.07;visor.metalness=.68;visor.envMapIntensity=2.4;
 band([[-.142,.106,.134,.035],[-.097,.135,.171,.024],[-.03,.15,.169,.001],[.046,.148,.163,-.008],[.088,.133,.144,-.009],[.123,.096,.106,-.01],[.147,.052,.057,-.01],[.155,0,0,-.01]],shell);
 band([[-.155,.104,.13,.034],[-.139,.116,.143,.034],[-.13,.12,.151,.034]],trim);
 band([[-.046,.151,.179,.006],[-.004,.157,.184,.006],[.067,.15,.17,-.001]],trim,1.55);
 band([[-.031,.155,.187,.005],[.009,.159,.19,.002],[.057,.155,.177,-.002]],visor,1.52);
 band([[-.082,.141,.184,.027],[-.047,.151,.184,.022],[-.038,.153,.177,.015]],shell,1.32);
 band([[.082,.139,.154,-.012],[.093,.132,.147,-.012]],accent);
 band([[-.093,.138,.173,.02],[-.081,.141,.176,.019]],accent);
 for(const s of [-1,1]){
  attach(new THREE.CylinderGeometry(.026,.026,.012,16).rotateZ(Math.PI/2),trim,s*.154,.015,.01);
  attach(new THREE.CylinderGeometry(.012,.012,.014,14).rotateZ(Math.PI/2),accent,s*.156,.015,.01);
  attach(new THREE.BoxGeometry(.03,.014,.075),trim,s*.059,.132,.005).rotation.z=-s*.32;
  attach(new THREE.BoxGeometry(.038,.017,.018),trim,s*.036,-.086,.203).rotation.y=s*.3
 }
 attach(new THREE.BoxGeometry(.19,.022,.048),trim,0,.052,-.15).rotation.x=-.16;
 batchRigid(group)
}
// Road vehicles share the garage's wheel, cabin, paint and driver rigs.
// Body stations are fractions of overall length, front towards +Z.
function roadBody(d,{g,add,box,loft,mirrorSec,paint,glass,black,aero,steel,alloy,accent,red,led,R}){
 const {w,L,custom:b,cargo,sport}=d,W=w/2,Z=L/2;
 const truck=d.body==='Truck',suv=d.body==='SUV',sedan=d.body==='Sedan',pickup=truck&&!cargo;
 const roof=cargo?2.13:d.hh,belt=d.seatY+.72,base=truck?.314:suv?.211:.143;
 const {sin,cos,abs,pow,PI,exp}=Math,mix=(a,b,u)=>a+(b-a)*u;
 const bright=sport?alloy:steel;
 const firstBodyMesh=g.children.length;
 const line=(points,r,mat)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(5,points.length*2),r,low?5:7),mat);
 const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const bulge=(x,c,width)=>exp(-(((x-c)/width)**2));
 // Continuous transverse sections. A narrower waist and raised wheel
 // shoulders separate the fender reflection from the door skin.
 const rear=cargo?-.025:truck?-.13:suv?-.471:sport?-.406:-.37;
 const front=cargo?.355:truck?.29:sedan?.246:.256;
 const start=rear+(sedan?(sport?.266:.208):truck?.022:sport?.17:.074),end=front-(sedan?.181:truck?.093:.159);
 const roofW=W*(sedan?.728:truck?.854:.765),sillW=W*(truck?.938:.903);
 const width=t=>W*(.965+.045*bulge(abs(t),.307,.119)-(truck?.055:.132)*pow(abs(t)*2,12));
 const waist=t=>belt+(truck?0:.065*bulge(t,-.32,.155)-.025*bulge(t,.17,.13));
 const deck=t=>waist(t)-(t>front?(sedan?.156:truck?.057:.138)*pow((t-front)/(.5-front),1.84):t<rear&&sedan?.06*((rear-t)/(.5+rear)):0);
 const archAt=t=>{
  let h=base;
  for(const dir of [-1,1]){
   const r=R(dir),z=(t-.31*dir)*L,q=r+.039;
   if(abs(z)<q)h=Math.max(h,r+Math.sqrt(q*q-z*z))
  }
  return h
 };
 const section=t=>{
  const x=width(t),y=deck(t),arch=archAt(t),flare=bulge(abs(t),.31,.098);
  const crown=y+.046*flare,crease=.03*(1-flare);
  const side=(height,factor)=>[x*factor,Math.max(arch,height)];
  return mirrorSec([[0,base],[x*.61,base],[x*.65,arch],[x*(.91+.082*flare),arch],
   side(base+.063,.954),side(base+.144,.974),side(base+.17,.972),side(base+.21,.958),
   side(mix(base,crown,.51),.976-crease),side(crown-.163,.997),side(crown-.122,1),
   side(crown-.105,.996),side(crown-.083,.997),side(crown-.042,.982),
   [x*.95,crown-.006],[x*.904,crown+.011],[x*.803,crown+.021],
   [x*.692,y+.023],[x*.64,y+.038],[x*.595,y+.041],[x*.53,y+.033],[x*.28,y+.046],[0,y+.05]])
 };
 loft(-.5,.5,low?84:144,t=>section(t),paint,true,(t,i)=>i>=15&&i<29&&((t>rear&&t<front)||(pickup&&t<rear)));
 // The upper edge of the glass curves continuously over the windshield,
 // roof and rear screen. Pillars and weather seals follow that same section.
 function profile(t){
  const u=clamp(Math.min((t-rear)/(start-rear),(front-t)/(front-end)),0,1);
  const crown=1-pow(1-u,1.45),arc=clamp((t-start)/(end-start),0,1);
  const bottom=waist(t)+.006;
  const y=mix(bottom+.04,roof-.083,crown)+.042*sin(PI*arc);
  const x=mix(width(t)*.914,roofW,crown)+.019*sin(PI*arc);
  return {y,x,bottom,sill:width(t)*.91}
 }
 function cab(t){
  const {x,y,bottom,sill}=profile(t);
  return mirrorSec([[sill,bottom-.017],[mix(sill,x,.54)+.016,mix(bottom,y,.54)],[x,y-.014],[x*.968,y+.011],[x*.88,y+.026],[x*.56,y+.044],[0,y+.054]])
 }
 loft(rear,front,low?42:76,cab,glass,false,(t,i)=>t>start&&t<end&&i>=2&&i<10);
 const roofPanel=t=>cab(t).slice(2,11).map(([x,y])=>[x,y+.008]);
 loft(start,end,18,roofPanel,paint);

 if(sport)loft(start+.024,end-.024,15,t=>roofPanel(t).slice(2,7).map(([x,y])=>[x,y+.006]),black);
 const pillar=(d.seatZ-.82)/L;
 for(const s of [-1,1]){
  const rail=(a,b,r,mat,offset)=>line(sample(12,u=>{
   const t=mix(a,b,u),p=profile(t);return [s*(p.x+offset),p.y-.015,t*L]
  }),r,mat);
  rail(rear,start,truck?.044:sedan?.067:.056,paint,0);
  rail(start,end,.032,paint,0);
  rail(end,front,.036,paint,0);
  rail(rear,front,.012,bright,.029);
  line(sample(22,u=>{
   const t=mix(rear,front,u),p=profile(t);return [s*(p.sill+.009),p.bottom+.009,t*L]
  }),.014,bright);
  for(const q of (suv?[pillar,-.291]:[pillar])){
   const p=profile(q);
   line([[s*p.sill,p.bottom,q*L],[s*(mix(p.sill,p.x,.54)+.016),mix(p.bottom,p.y,.54),q*L-.019],[s*p.x,p.y-.02,q*L-.034]],.049,black)
  }
  for(const q of (truck?[pillar]:[pillar,sedan?-.257:-.30])){
   const z=q*L+.16,x=width(z/L),y=waist(z/L)-.116;
   const handle=add(new THREE.SphereGeometry(1,12,8),bright,s*x,y,z);
   handle.scale.set(.028,.021,.102);
   const recess=add(new THREE.SphereGeometry(1,12,8),black,s*(x-.014),y-.01,z);
   recess.scale.set(.021,.036,.087)
  }
  for(const q of [pillar,(d.seatZ+.55)/L,...(truck?[]:[sedan?-.257:-.3])]){
   const skin=section(q).slice(3,16);
   line(skin.filter((p,i)=>i===0||p[1]>skin[i-1][1]+.001).map(([x,y])=>[s*(x+.002),y,q*L]),.005,black)
  }
  line(sample(12,u=>{
   const t=mix(-.207,.204,u);return [s*width(t)*.973,base+.131+.018*u,t*L]
  }),.016,bright);
  box(.076,.085,L*.397,aero,s*(W*.925),base+.036,0);
  if(truck)box(.206,.064,L*.391,alloy,s*(W-.012),base-.043,0);
  for(const dir of [-1,1]){
   const r=R(dir),edge=sample(24,u=>{
    const z=L*.31*dir+cos(PI*u)*(r+.042);
    return [s*width(z/L)*.991,r+sin(PI*u)*(r+.042),z]
   });
   line(edge,b.kit===2?.043:sedan?.014:.029,sedan?paint:aero);
   line(edge.map(([x,y,z])=>[x*.995,y+.021,z]),.009,paint)
  }
  const mirror=front*L-.22;
  line([[s*sillW,belt,mirror],[s*(W+.04),belt+.104,mirror]],.032,black);
  for(const k of [0,1]){
   const pod=add(new THREE.SphereGeometry(1,16,9),k?paint:black,s*(W+.083),belt+.117+k*.036,mirror);
   pod.scale.set(.136,k?.058:.069,.099)
  }
  line([[s*(W+.076),belt+.138,mirror+.099],[s*(W+.167),belt+.138,mirror+.079],[s*(W+.207),belt+.138,mirror+.035]],.009,led);
  if(suv&&!sport){
   line(sample(10,u=>[s*roofW*.84,roof+.019+.057*sin(PI*u),mix(start,end,u)*L]),.026,steel)
  }
  if(!truck){
   box(.55,.44,.128,black,s*.34,belt-.125,sedan?-.91:rear*L+.35);
   box(.26,.142,.145,aero,s*.34,belt+.087,sedan?-.91:rear*L+.35)
  }
 }
 // Rounded metal fascia. Each inlet uses the same curvature as the bumper,
 // from the grille surround to the outer ends of the running lights.
 const nose=deck(.5),tail=deck(-.5),lampY=nose-(truck?.15:.098);
 const sweep=x=>(truck?.11:sedan?.225:.19)*pow(abs(x)/W,2.55);
 function curve(mesh){
  const geo=mesh.geometry,attr=geo.attributes.position;
  for(let i=0;i<attr.count;i++){
   const z=attr.getZ(i),x=attr.getX(i),t=clamp((z-Z+.41)/.41,0,1);
   if(t)attr.setZ(i,z-sweep(x)*t*t*(3-2*t))
  }
  geo.computeVertexNormals()
 }
 // The last stations of the lower shell are still local to the car.
 for(let i=0;i<3;i++)curve(g.children[firstBodyMesh+i]);
 function bezel(points,material,offset,bevel=.012){
  const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
  const geom=new THREE.ExtrudeGeometry(shape,{depth:.023,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
  geom.translate(0,0,Z+offset-.023);
  const obj=add(geom,material);
  curve(obj)
 }
 const stroke=(pts,y,r,m)=>line(pts.map(([x,h])=>[x,h,Z+y-sweep(x)]),r,m);
 const outline=(lower,upper,y,h,k)=>[
  [-lower+k,y],[-lower,y+k],[-upper,y+h-k],[-upper+k,y+h],
  [upper-k,y+h],[upper,y+h-k],[lower,y+k],[lower-k,y]];
 const grille=cargo?[.493,.385]:pickup?[.54,.543]:sport?[.61,.377]:suv?[.399,.485]:[.344,.46];
 const bottom=base+(cargo?.295:sport?.062:truck?.225:.157),height=lampY-bottom+.044;
 const perimeter=outline(...grille,bottom,height,truck?.058:.043);
 bezel(perimeter,sport?alloy:steel,.026,.022);
 bezel(perimeter,black,.044,.008);
 const rows=truck?7:suv?6:5;
 for(let i=1;i<=rows;i++){
  const t=i/(rows+1),half=mix(...grille,t)-.021,y=bottom+height*t;
  stroke(sample(9,u=>[half*(2*u-1),y]),.057,cargo?.018:pickup?.013:.008,sport?alloy:steel)
 }
 if(sport||pickup)for(let i=-7;i<=7;i++){
  const t=i/8;
  stroke([[t*grille[0],bottom+.018],[t*grille[1],bottom+height-.018]],.055,.009,alloy)
 }
 const badge=lampY-.09;
 bezel([[0,badge-.047],[.075,badge],[0,badge+.047],[-.075,badge]],steel,.071,.007);
 stroke([[-.045,badge+.012],[0,badge-.012],[.045,badge+.012]],.084,.008,black);
 for(const s of [-1,1]){
  const outer=width(.5)*.974,inner=grille[1]+.03;
  const angle=sport?.093:sedan?.062:truck?.013:.034;
  const depth=truck?.204:sport?.095:.115;
  const lens=(u,v)=>[s*mix(inner,outer,u),lampY+angle*u+depth*v];
  bezel([lens(0,.34),lens(.8,.55),lens(1,.44),lens(.94,-.38),lens(.21,-.56),lens(.04,-.41)],black,.032);
  stroke([lens(.055,.19),lens(.57,.34),lens(.91,.33),lens(.89,truck?-.92:-.16)],.059,truck?.016:.011,led);
  for(let j=0;j<(sport?3:2);j++){
   const [x,y]=lens(.24+.215*j,-.12);
   for(const k of [0,1]){
    const projector=add(new THREE.SphereGeometry(1,12,8),k?led:steel,x,y,Z+.054+k*.011-sweep(x));
    const r=(truck?.044:.029)*(k?.66:1);projector.scale.set(r,r*.91,.015)
   }
  }
  const inlet=base+.09;
  bezel([[s*.535,inlet],[s*.616,inlet+.142],[s*.819,inlet+.188],[s*.805,inlet+.039]],black,.026,.014);
  stroke([[s*.622,inlet+.064],[s*.753,inlet+.082],[s*.776,inlet+.104]],.051,.013,truck?led:alloy);
  if(cargo){
   const x=s*.693,h=lampY-.317;
   bezel([[s*.55,h-.087],[s*.822,h-.087],[s*.864,h+.127],[s*.58,h+.134]],black,.022);
   for(const k of [-1,1])stroke([[x-.091,h+k*.04],[x+.091,h+k*.04]],.055,.021,led)
  }else if(truck){
   stroke([[s*.809,lampY-.046],[s*.809,lampY-.226],[s*.629,lampY-.226]],.044,.015,led)
  }
  line(sample(16,u=>{
   const t=mix(front,.499,u),x=width(t)*.647,z=t*L;
   const a=clamp((z-Z+.41)/.41,0,1);
   return [s*x,deck(t)+.04,z-sweep(x)*a*a*(3-2*a)]
  }),.006,alloy);
  if(sport){
   for(let j=0;j<3;j++){
    const t=.172+j*.009;
    line([[s*width(t),waist(t)-.126,t*L],[s*(width(t)-.014),waist(t)-.197,t*L-.029]],.012,black)
   }
  }
  if(b.graphics)box(.02,b.graphics===2?.098:.03,L*.38,accent,s*W*.964,base+.151,0)
 }
 bezel(outline(W*.826,W*.78,base+.008,.065,.026),aero,.018);
 stroke(sample(19,u=>[(u-.5)*w*.815,base+.038+.028*pow(abs(2*u-1),3)]),.056,.017,b.kit===1?accent:bright);
 if(cargo){
  stroke([[-.78,lampY+.136],[0,lampY+.143],[.78,lampY+.136]],.028,.018,steel);
  stroke([[-.354,lampY+.136],[0,lampY+.143],[.354,lampY+.136]],.046,.012,led)
 }
 if(pickup){
  for(const s of [-1,1]){
   line([[s*.76,.39,Z+.035],[s*.72,.54,Z+.09],[s*.51,.576,Z+.128],[0,.576,Z+.132]],.046,alloy);
   for(const k of [0,1])add(new THREE.CylinderGeometry(k?.067:.084,k?.067:.084,k?.018:.081,20).rotateX(PI/2),k?led:black,s*.39,.686,Z+.084+k*.047)
  }
 }
 if(cargo)for(let k=-2;k<=2;k++)box(.085,.045,.108,accent,k*.315,roof+.014,end*L-.102);
 // Sculpted lower valance, wraparound lenses and inset tailpipes.
 const reach=width(-.5);
 box(reach*1.84,.102,.121,aero,0,base+.047,-Z+.043);
 for(const s of [-1,1]){
  const y=tail-(truck?.219:.135),x=reach*(truck?.824:.665);
  const lamp=add(new THREE.SphereGeometry(1,24,12),black,s*x,y,-Z);
  lamp.scale.set(truck?.091:reach*.316,truck?.206:.082,.053);
  for(const k of [-1,1]){
   if(truck)line([[s*x+k*.031,y-.151,-Z-.046],[s*x+k*.033,y,-Z-.053],[s*x+k*.031,y+.15,-Z-.046]],.017,red);
   else line([[s*reach*.416,y-.018+k*.017,-Z-.037],[s*x,y+k*.021,-Z-.052],[s*reach*.938,y+.013+k*.017,-Z-.032],[s*reach*.978,y+.026+k*.017,-Z+.025]],.01,red)
  }
  if(!truck)for(const k of [0,1])add(new THREE.CylinderGeometry(k?.056:.069,k?.056:.069,.134,24).rotateX(PI/2),k?black:steel,s*w*.33,base+.061,-Z-.022-k*.007)
 }
 if(!truck){
  for(const s of [-1,1]){
   line([[s*reach*.93,base+.129,-Z-.006],[s*reach*.684,base+.134,-Z-.012],[s*reach*.534,base+.102,-Z-.021]],.014,red);
   line([[s*reach*.48,tail-.019,-Z-.007],[s*reach*.44,tail-.251,-Z-.009],[s*reach*.399,base+.139,-Z-.012]],.006,black)
  }
  box(.194,.029,.032,bright,0,tail-.228,-Z-.02);
  if(suv){
   line([[-.45,belt+.104,L*rear+.044],[0,belt+.126,L*rear+.039],[.104,belt+.133,L*rear+.048]],.018,black);
   box(.41,.023,.034,red,0,roof-.067,L*start-.045)
  }
 }
 if(sport)box(reach*.97,.017,.018,red,0,tail-.14,-Z-.016);
 box(.464,.132,.028,black,0,base+.219,-Z-.024);
 add(new THREE.PlaneGeometry(.425,.102).rotateY(PI),new THREE.MeshStandardMaterial({map:plates[d.plate]}),0,base+.219,-Z-.045);
 if(cargo){
  const floor=belt+.025,h=2.78-floor,depth=Z+rear*L-.07,mid=-Z+depth/2;
  const panel=new THREE.MeshStandardMaterial({color:0xd9dddf,roughness:.5,metalness:.24});
  box(w*.979,h,depth,panel,0,floor+h/2,mid);
  box(w*.99,.08,depth+.035,alloy,0,2.768,mid);
  for(const s of [-1,1]){
   for(let k=0;k<9;k++)box(.032,h-.08,.037,steel,s*W*.98,floor+h/2,-Z+.06+k*(depth-.12)/8);
   box(.04,.245,depth,paint,s*W*.987,1.92,mid);
   box(.04,.041,depth,accent,s*W*.987,1.747,mid);
   box(.061,.083,depth,alloy,s*W*.977,floor+.037,mid);
   for(let k=0;k<4;k++)box(.023,.053,.157,accent,s*W*1.01,floor+.04,-Z+.18+k*(depth-.36)/3);
   for(const k of [-1,1])box(.105,.061,.08,red,s*W*.874,2.7,mid+k*(depth/2-.01))
  }
  for(let i=0;i<8;i++)box(w*.768,.013,.024,alloy,0,1.63+i*.139,-Z-.008);
  for(const s of [-1,1])box(.041,1.16,.044,steel,s*w*.394,2.14,-Z-.013);
  box(.32,.064,.056,black,0,1.66,-Z-.02)
 }else if(truck){
  const depth=Z+rear*L,mid=-Z+depth*.5;
  box(w*.92,.109,depth-.19,black,0,.935,mid);
  for(let i=-7;i<=7;i++)box(.054,.038,depth-.19,alloy,i*.108,1,mid);
  for(const s of [-1,1]){
   box(.13,.391,depth,black,s*W*.885,1.17,mid);
   box(.19,.049,depth,aero,s*W*.887,belt+.036,mid)
  }
  box(w*.94,.428,.085,paint,0,belt-.18,-Z+.053);
  box(w*.94,.46,.076,paint,0,belt-.195,rear*L);
  box(.34,.078,.038,black,0,belt-.078,-Z-.021)
 }
 if(d.wing){
  const y=sedan?tail+.046:roof-.013,z=sedan?-Z+.079:start*L;
  const span=sedan?reach*.84:roofW*.97;
  const lip=add(new THREE.SphereGeometry(1,26,10),aero,0,y,z);
  lip.scale.set(span,.034,d.wing===2?.17:.116);lip.rotation.x=-.09
 }
}
function makeCar2(d){if(d.type==='bike')return XionBikes.make(d);
const g=new THREE.Group(),L=d.L,w=d.w,W2=w/2;
const b=d.custom;const col=new THREE.Color(d.col).convertSRGBToLinear();
const paint=new THREE.MeshPhysicalMaterial({color:col,metalness:.38,roughness:.17,clearcoat:1,clearcoatRoughness:.065,envMapIntensity:1.85,side:THREE.DoubleSide});
const std=(color,roughness,metalness,o)=>new THREE.MeshStandardMaterial(Object.assign({color,roughness,metalness},o));
const accent=std(0xffffff,.29,.3,{side:THREE.DoubleSide}),rim=std(0x777777,.22,.76),helmet=std(0xffffff,.25,.3),visor=std(0x101112,.14,.62),aero=std(0x16181b,.35,.45);
const glass=new THREE.MeshPhysicalMaterial({color:0x0a1218,metalness:.3,roughness:.03,clearcoat:1,envMapIntensity:1.6,transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide});
const black=std(linearColor(0x0e1216),.36,.4,{side:THREE.DoubleSide}),rubber=std(linearColor(0x222327),.83,0),alloy=std(linearColor(0x383d42),.3,.84),steel=std(linearColor(0x8a8f95),.35,.95);
const led=std(0xffffff,.2,0,{emissive:0xdcebff,emissiveIntensity:2}),red=std(0x500808,.3,.2,{emissive:0xff1710,emissiveIntensity:1.3}),caliper=std(0xff6a00,.35,.4);
const add=(geo,mat,x=0,y=0,z=0,to=g)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;to.add(m);return m};
const box=(a,b,c,mat,x,y,z)=>add(new THREE.BoxGeometry(a,b,c),mat,x,y,z);
// Smooth interpolation through key rows [t, ...values]
const at=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],p=K[i-1]||a,n=K[i+2]||b,h=b[0]-a[0],u=clamp((t-a[0])/h,0,1),u2=u*u,u3=u2*u;
 return a.slice(1).map((v,j)=>{j++;const m0=(b[j]-p[j])/(b[0]-p[0])*h,m1=(n[j]-a[j])/(n[0]-a[0])*h;return(2*u3-3*u2+1)*v+(u3-2*u2+u)*m0+(3*u2-2*u3)*b[j]+(u3-u2)*m1})};
const loft=(t0,t1,n,sec,mat,caps,skip)=>{const v=[],ix=[];let m;for(let j=0;j<=n;j++){const t=t0+(t1-t0)*j/n,s=sec(t);m=s.length;s.forEach(p=>v.push(p[0],p[1],t*L))}
 for(let j=0;j<n;j++)for(let i=0;i<m-1;i++){const q=j*m+i,r=q+m;if(skip&&skip(t0+(t1-t0)*(j+.5)/n,i))continue;ix.push(q,q+1,r,q+1,r+1,r)}
 const mk=(vv,ii)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vv,3));geo.setIndex(ii);geo.computeVertexNormals();add(geo,mat)};
 mk(v,ix);
 if(caps)for(const[j,t,f]of[[0,t0,1],[n,t1,0]]){const vv=v.slice(j*m*3,(j+1)*m*3),ii=[];vv.push(0,.42,t*L);for(let i=0;i<m-1;i++)ii.push(m,f?i+1:i,f?i:i+1);mk(vv,ii)}};
const mirrorSec=h=>h.concat(h.slice(0,-1).reverse().map(p=>[-p[0],p[1]]));
const R=sz=>(sz>0?.365:.39)*(d.wr||1);
if(d.body)roadBody(d,{g,add,box,loft,mirrorSec,paint,glass,black,aero,steel,alloy,accent,red,led,R});
else{
// Body: [t, half width, fender height, centre deck height]
const BK=[[-.5,.88,.70,.66],[-.42,.99,.86,.74],[-.31,1.04,.94,.76],[-.17,.93,.83,.76],[-.02,.89,.72,.70],[.15,.93,.72,.67],[.31,1.01,.87,.62],[.42,.93,.67,.52],[.5,.70,.43,.40]];

const half=t=>{const[hw,sh,dk]=at(BK,t),x=hw*W2,base=.2;
 let arch=base;for(const sz of[-1,1]){const r=R(sz),dz=(t-sz*.31)*L,A=r+.055;if(Math.abs(dz)<A)arch=Math.max(arch,r+Math.sqrt(A*A-dz*dz))}
 const mid=Math.min(Math.max(.47,arch+.02),sh-.03);
 return[[0,base],[x*.55,base],[x*.56,arch],[x*.95,arch],[x,mid],[x*.98,sh-.07],[x*.87,sh],[x*.66,dk+(sh-dk)*.55],[x*.34,dk],[0,dk+.012]]};
loft(-.5,.5,150,t=>mirrorSec(half(t)),paint,true,(t,i)=>t>-.2&&t<.17&&i>=7&&i<=10);
// Cockpit: [t, base half width, roof half width, roof height]
const CK=[[-.31,.40,.24,.77],[-.19,.62,.37,1.01],[-.05,.68,.42,1.18],[.07,.65,.40,1.15],[.26,.57,.44,.66]];
const cab=t=>{const[b,r,t0]=at(CK,t),y=at(BK,t)[2]-.05,top=y+(t0-y)*(d.roof||1);return mirrorSec([[b,y],[b*.92,y+(top-y)*.5],[r,top-.045],[r*.6,top-.008],[0,top]])};
loft(-.31,.26,40,cab,glass);
loft(-.17,.025,16,t=>cab(t).slice(2,7).map(p=>[p[0]*1.01,p[1]+.008]),black);
const tube=(pts,r,mat)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),24,r,8),mat);
// Point on the body surface: side s, distance along t, section index i
const on=(s,t,i,lift=.012)=>{const p=half(t)[i];return[s*(p[0]+(i<6?lift:0)),p[1]+(i>5?lift:0),t*L]};
for(const s of[-1,1]){
 tube([.26,.16,.07,-.05,-.19,-.31].map(t=>{const p=cab(t)[2];return[s*p[0],p[1],t*L]}),.022,black); // pillars
 tube([on(s,.38,7),on(s,.43,7),on(s,.485,6)],.052,black);tube([on(s,.385,7,.06),on(s,.43,7,.062),on(s,.48,6,.058)],.014,led); // headlights
 tube([on(s,-.02,4,0),on(s,-.11,5,0),on(s,-.2,5,0)],.065,black); // side intake
 tube([on(s,.19,4,0),on(s,.05,4,0),on(s,-.02,4,0)],.011,black); // door crease
 tube([on(s,.2,1,0),[s*W2*.93,.22,0],[s*W2*.9,.23,-L*.19]],.055,black); // sill
 tube([[s*.6,.77,L*.13],[s*.86,.88,L*.12],[s*1.02,.9,L*.11]],.022,black);
 const mir=add(new THREE.SphereGeometry(.12,20,14),paint,s*1.08,.92,L*.11);mir.scale.set(1.25,.62,.8);
 box(.21,.09,.02,glass,s*1.08,.92,L*.11-.095);
 box(.3,.09,.03,black,s*.44,.34,L*.5+.008); // front intakes
 add(new THREE.CylinderGeometry(.075,.075,.16,20).rotateX(Math.PI/2),steel,s*.26,.5,-L*.5-.04);
 add(new THREE.CircleGeometry(.055,20).rotateY(Math.PI),black,s*.26,.5,-L*.5-.121);
 if(d.wing!==0){const u=d.wing==2?.22:0;box(.06,.32+u,.08,black,s*.55,.81+u/2,-L*.43);box(.03,.14,.34,aero,s*W2*.93,1+u,-L*.445)}
 if(b.kit){
 box(.108,.095,L*.43,aero,s*W2*.924,.185,0);
 box(.12,.056,L*.42,accent,s*W2*.929,.154,0);
 if(b.kit===2)for(const end of [-1,1]){
 const points=[];for(let j=0;j<=22;j++){const a=j*Math.PI/22,t=.31*end+Math.cos(a)*(R(end)+.054)/L;points.push([s*(half(t)[4][0]+.018),R(end)+Math.sin(a)*(R(end)+.054),t*L])}
 tube(points,.044,aero)
 }}
 if(b.graphics===3)tube([-.19,-.13,-.05,.04,.13,.19].map(t=>on(s,t,4,.023)),.032,accent);
}
if(b.kit)box(w*.92,.042,.29,aero,0,.167,L*.484);
if(b.graphics){
 const bands=b.graphics===1?[[-.22,-.095],[.095,.22]]:b.graphics===2?[[-.16,.16]]:[[.085,.23],[.258,.29]];
 for(const [a,z] of bands){
 for(const [lo,hi] of [[.26,.499],[-.499,-.313]])loft(lo,hi,28,t=>[a,z].map(x=>[x,half(t)[9][1]+.008-.012*Math.abs(x)/half(t)[8][0]]),accent);
 loft(-.168,.024,18,t=>[a,z].map(x=>[x,cab(t)[4][1]+.017-.008*Math.abs(x)/cab(t)[3][0]]),accent)
 }
}
box(w*.34,.11,.03,black,0,.3,L*.5+.008);
box(w*.74,.035,.3,black,0,.19,L*.465);
// Recessed rear grille and diffuser fins follow the width of each chassis.
box(w*.85,.255,.064,black,0,.511,-L*.5-.023);
box(w*.82,.101,.036,aero,0,.341,-L*.5-.038);
for(const side of [-1,1]){
 for(let j=0;j<4;j++)box(w*.18,.008,.026,alloy,side*w*.306,.401+j*.026,-L*.5-.068);
 box(w*.16,.016,.029,red,side*w*.319,.355,-L*.5-.066);
 add(new THREE.TorusGeometry(.065,.006,6,28),alloy,side*.26,.5,-L*.5-.124)
}
for(const side of [-1,1]){
 box(w*.24,.042,.039,red,side*w*.279,.557,-L*.5-.071);
 box(.047,.086,.039,red,side*w*.393,.535,-L*.5-.071);
 for(let j=0;j<3;j++)box(.018,.068,.035,alloy,side*w*(.18+j*.032),.483,-L*.5-.06);
}
box(.33,.088,.024,alloy,0,.49,-L*.5-.064);
box(.304,.069,.008,black,0,.49,-L*.5-.078);
box(w*.78,.018,.035,red,0,.601,-L*.5-.061);
box(w*.84,.067,.37,black,0,.185,-L*.484);
for(let k=-3;k<=3;k++)box(.021,.125,.363,aero,k*w*.108,.211,-L*.488).rotation.x=.13;
if(d.wing!==0){
 const y=d.wing===2?1.21:.99,depth=d.wing===2?.5:.32;
 box(w*.93,.035,depth,aero,0,y,-L*.445).rotation.x=-.08;
 box(w*.925,.024,.025,alloy,0,y+.01,-L*.445-depth*.5)
}
}
const cabinStart=g.children.length;
// Interior
const leather=std(0x2a1c16,.65,.05),trim=std(0xc75a12,.55,.1),carbon=std(0x15171b,.5,.4),suit=std(0xb51f24,.7,0),skin=std(0xc68a62,.8,0);
const rod=(a,b,r,mat,to=g)=>{const A=new THREE.Vector3(...a),v=new THREE.Vector3(...b).sub(A),m=add(new THREE.CylinderGeometry(r,r,v.length(),10),mat,0,0,0,to);m.position.copy(A).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m};
box(1.3,.04,1.75,carbon,0,.27,-.07);box(1.3,.48,.04,carbon,0,.5,-.93);box(1.3,.44,.04,carbon,0,.48,.79);
for(const s of[-1,1]){box(.05,.44,1.72,leather,s*.64,.49,-.07);box(.02,.025,1.5,trim,s*.61,.67,-.07);
 const x=s*.3;box(.38,.1,.42,leather,x,.36,-.42);box(.2,.012,.38,trim,x,.416,-.42);
 const back=box(.38,.56,.1,leather,x,.66,-.68);back.rotation.x=-.2;const ins=box(.16,.46,.012,trim,x,.66,-.622);ins.rotation.x=-.2;
 box(.2,.16,.09,leather,x,.99,-.77);for(const o of[-1,1])box(.07,.46,.16,leather,x+o*.19,.63,-.63).rotation.x=-.2;}
box(.17,.2,1.15,carbon,0,.38,-.15);for(let k=0;k<4;k++)box(.035,.015,.035,steel,0,.488,-.22+k*.07);
box(1.26,.16,.26,leather,0,.65,.55);box(1.22,.012,.02,trim,0,.69,.415);
box(.3,.11,.02,std(0x08131f,.2,0,{emissive:0x2a9dff,emissiveIntensity:.8}),.3,.76,.42);
box(.17,.22,.02,std(0x08131f,.2,0,{emissive:0xff7a20,emissiveIntensity:.6}),0,.58,.41);
const sw=new THREE.Group();sw.position.set(.3,.71,.2);g.add(sw);
add(new THREE.TorusGeometry(.14,.022,12,32),carbon,0,0,0,sw);add(new THREE.BoxGeometry(.26,.04,.025),steel,0,0,0,sw);add(new THREE.BoxGeometry(.04,.13,.025),steel,0,-.065,0,sw);add(new THREE.BoxGeometry(.02,.03,.03),trim,0,.14,0,sw);
rod([.3,.71,.2],[.3,.68,.45],.035,carbon);
const driver=new THREE.Group();g.add(driver);const driverStart=g.children.length;rod([.3,.45,-.55],[.3,.74,-.5],.13,suit);
for(const o of[-1,1]){rod([.3+o*.15,.74,-.5],[.3+o*.19,.62,-.2],.045,suit);rod([.3+o*.19,.62,-.2],[.3+o*.13,.72,.18],.038,suit);add(new THREE.SphereGeometry(.04,10,8),carbon,.3+o*.135,.72,.19);rod([.3+o*.08,.43,-.45],[.3+o*.1,.48,0],.065,suit)}
const head=new THREE.Group();g.add(head);
fullFace(head,.3,.921,-.48,.86,helmet,visor,carbon,accent);
for(const side of [-1,1]){
 const pad=add(new THREE.SphereGeometry(1,16,10),suit,.3+side*.12,.73,-.5);pad.scale.set(.095,.078,.11);
 rod([.3+side*.095,.737,-.415],[.3+side*.062,.468,-.398],.018,trim);
 rod([.3+side*.175,.661,-.325],[.3+side*.19,.62,-.2],.049,carbon);
 rod([.3+side*.142,.694,.091],[.3+side*.135,.721,.19],.048,carbon)
}
rod([.3,.78,-.5],[.3,.85,-.49],.05,skin,head);
for(const item of g.children.slice(driverStart))driver.add(item);
if(d.body){
 const screen=new THREE.MeshBasicMaterial({map:dashReadout,side:THREE.DoubleSide});
 add(new THREE.PlaneGeometry(.279,.089).rotateY(Math.PI),screen,.3,.76,.406);
 for(const piece of g.children.slice(cabinStart)){
  piece.position.y+=d.seatY;piece.position.z+=d.seatZ
 }
}
// Wheels: rounded tyre, deep rim, five twin spokes
const wh=[],W=d.body?(d.body==="Truck"?.313:.271):.31;
for(const sx of[-1,1])for(const sz of[-1,1]){
 const r=R(sz),pv=new THREE.Group(),sp=new THREE.Group();pv.position.set(sx*(W2-.13),r,sz*L*.31);
 const prof=[[r*.7,-W/2],[r*.9,-W/2],[r*.98,-W*.4],[r,-W*.22],[r,W*.22],[r*.98,W*.4],[r*.9,W/2],[r*.7,W/2]].map(p=>new THREE.Vector2(...p));
 add(new THREE.LatheGeometry(prof,48).rotateZ(Math.PI/2),std(0x0b0b0c,.85,0,{side:THREE.DoubleSide}),0,0,0,sp);
 const face=sx*W*.42;
 if(d.body){
  for(const radius of [.768,.929])add(new THREE.TorusGeometry(r*radius,.004,4,36).rotateY(Math.PI/2),rubber,sx*W*(radius>.9?.463:.495),0,0,sp);
  for(let j=0;j<5;j++){
   const a=j*Math.PI*.4;
   add(new THREE.CylinderGeometry(.012,.012,.012,6).rotateZ(Math.PI/2),steel,face+sx*.028,.048*Math.sin(a),.048*Math.cos(a),sp)
  }
  add(new THREE.CylinderGeometry(.039,.039,.014,20).rotateZ(Math.PI/2),black,face+sx*.031,0,0,sp);
 }
 add(new THREE.CylinderGeometry(r*.7,r*.7,W*.9,40,1,true).rotateZ(Math.PI/2),std(0x15171a,.4,.8,{side:THREE.DoubleSide}),0,0,0,sp);
 add(new THREE.TorusGeometry(r*.69,.02,10,48).rotateY(Math.PI/2),rim,face,0,0,sp);
 add(new THREE.CylinderGeometry(r*.55,r*.55,.03,40).rotateZ(Math.PI/2),steel,sx*.02,0,0,sp);
 add(new THREE.CylinderGeometry(.075,.075,.05,24).rotateZ(Math.PI/2),alloy,face,0,0,sp);
 for(let k=0;k<[5,8,5,16][b.spokes];k++)for(const o of(b.spokes===2?[-.11,.11]:[0])){const a=k*2*Math.PI/[5,8,5,16][b.spokes]+o;
  if(!d.body){
   const sg=new THREE.Group();sg.rotation.x=a;
   add(new THREE.BoxGeometry(.035,r*.66,b.spokes===0?.065:.032),rim,face,r*.36,0,sg);sp.add(sg);continue
  }
  // Bake each spoke into the rotating rim batch rather than a group per spoke.
  const spoke=new THREE.BoxGeometry(.035,r*.66,b.spokes===0?.068:.029);
  {
   const pos=spoke.attributes.position;
   for(let i=0;i<pos.count;i++){
    const u=pos.getY(i)/r;
    pos.setZ(i,pos.getZ(i)*(1-u)+u*(o*.25+.024));
    pos.setX(i,pos.getX(i)+sx*(.006-.038*u))
   }
   spoke.computeVertexNormals()
  }
  add(spoke.translate(face,r*.36,0).rotateX(a),rim,0,0,0,sp)
 }
 add(new THREE.BoxGeometry(.06,.13,.2),caliper,sx*.07,0,r*.44,pv);
 pv.add(sp);g.add(pv);wh.push({pv,sp,f:sz>0,r});
}
g.rotation.order='YXZ';return{g,driver,wh,tail:red,sw,head,parts:{paint,accent,trim:aero,rim,brake:caliper,glass,led,seat:leather,suit,helmet,visor}};
}
function makeCar(d){
const g=new THREE.Group(),L=d.L,w=d.w,c=d.co,h=d.hh,k=d.cl/2;
const paint=new THREE.MeshPhysicalMaterial({color:d.col,metalness:.55,roughness:.3,clearcoat:1,clearcoatRoughness:.04});
const glass=new THREE.MeshPhysicalMaterial({color:0x07090f,metalness:.8,roughness:.06,clearcoat:1});
const blk=new THREE.MeshStandardMaterial({color:0x101114,roughness:.55,metalness:.4}),chr=new THREE.MeshStandardMaterial({color:0xcfd3d8,metalness:1,roughness:.15});
const lamp=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff2cc,emissiveIntensity:2.5}),tail=new THREE.MeshStandardMaterial({color:0x550000,emissive:0xff1010,emissiveIntensity:1});
const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m},B=(a,b,e)=>new THREE.BoxGeometry(a,b,e);
const s=new THREE.Shape();s.moveTo(-L/2,.32);s.lineTo(L/2-.1,.32);s.quadraticCurveTo(L/2+.05,.4,L/2,.52);s.quadraticCurveTo(L/2-.2,.62,L*.28,.68);s.lineTo(L*.05,.74);s.lineTo(-L*.38,.76);s.quadraticCurveTo(-L/2-.02,.74,-L/2,.55);s.lineTo(-L/2,.32);
const ex=(sh,dp,bv)=>new THREE.ExtrudeGeometry(sh,{depth:dp,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:4,curveSegments:16}).translate(0,0,-dp/2).rotateY(-Math.PI/2);
add(ex(s,w-.2,.1),paint,0,0,0);
const cs=new THREE.Shape();cs.moveTo(c-k*1.25,.72);cs.lineTo(c-k*.55,h);cs.lineTo(c+k*.45,h);cs.lineTo(c+k*1.35,.72);add(ex(cs,w*.72-.1,.08),glass,0,0,0);
add(B(w*.6,.035,k),paint,0,h+.07,c-k*.05);
add(B(w*.95,.05,.5),blk,0,.3,L/2-.05);add(B(w*.8,.12,.4),blk,0,.36,-L/2+.1);
for(const x of[-1,1]){add(B(.42,.09,.12),lamp,x*(w/2-.42),.56,L/2-.04);add(new THREE.CylinderGeometry(.07,.07,.25,12).rotateX(Math.PI/2),chr,x*.5,.38,-L/2-.05);add(B(.07,.1,.18),paint,x*(w/2*.78+.12),.84,c+k);}
add(B(w*.8,.07,.1),tail,0,.64,-L/2-.02);
if(d.sp==1){const l=add(B(w*.8,.04,.3),paint,0,.8,-L/2+.15);l.rotation.x=.15}else{for(const x of[-1,1]){add(B(.05,.32,.12),blk,x*.55,.95,-L/2+.35);add(B(.04,.18,.45),paint,x*w*.47,1.1,-L/2+.3)}add(B(w*.95,.05,.42),paint,0,1.12,-L/2+.3)}
const wh=[],tire=new THREE.MeshStandardMaterial({color:0x0b0b0b,roughness:.8}),rim=new THREE.MeshStandardMaterial({color:0xb8bcc4,metalness:1,roughness:.2});
for(const sx of[-1,1])for(const sz of[-1,1]){const pv=new THREE.Group(),sp=new THREE.Group();pv.position.set(sx*(w/2-.02),.36,sz*L*.31);
const t=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.3,32).rotateZ(Math.PI/2),tire);t.castShadow=true;sp.add(t);
sp.add(new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.31,24).rotateZ(Math.PI/2),rim));
for(let i=0;i<5;i++){const b=new THREE.Mesh(B(.33,.5,.045),blk);b.rotation.x=i*1.2566;sp.add(b)}
const cal=new THREE.Mesh(B(.08,.16,.2),new THREE.MeshStandardMaterial({color:0xd02020}));cal.position.set(-sx*.1,0,.05);pv.add(cal);
pv.add(sp);g.add(pv);wh.push({pv,sp,f:sz>0})}
g.rotation.order='YXZ';return{g,wh,tail}}
// Ambient contact remains visible on phones with shadow maps disabled.
const vehicleOcclusion=bike=>cv(128,128,(x,w,h)=>{
  // Rounded underbody occlusion and four tighter tyre contact patches.
  const image=x.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=Math.abs((i+.5)/w-.5),v=Math.abs((j+.5)/h-.5);
   const body=bike?(u/.205)**2+Math.max(0,v-.136)**2/.028:
    Math.max(0,u-.175)**2/.012+Math.max(0,v-.22)**2/.016;
   const tyre=bike?(u/.115)**2+(v-.227)**2/.0023:
    (u-.236)**2/.0025+(v-.216)**2/.0018;
   image.data[4*(j*w+i)+3]=Math.min(255,218*Math.exp(-body)+145*Math.exp(-tyre))
  }
  x.putImageData(image,0,0)
});
const shadeMat=new THREE.MeshBasicMaterial({map:vehicleOcclusion(false),transparent:true,depthWrite:false,toneMapped:false,opacity:.87});
const bikeShade=shadeMat.clone();bikeShade.map=vehicleOcclusion(true);
const all=CARS.map((d,i)=>{const b=saved[i]||defaults(i),m=assemble(i,b);d.col=parseInt(b.paint.slice(1),16);m.contact=new THREE.Mesh(new THREE.PlaneGeometry(d.w*1.76,d.L*1.42).rotateX(-Math.PI/2),d.type==='bike'?bikeShade:shadeMat);S.add(m.g,m.contact);return{i,d,m,pos:new THREE.Vector3(),h:0,v:0,idx:0,lap:-1,lat:0,prog:0,fin:0,lane:0,skill:1,ai:true,roll:0,pit:0,st:0,n:0,slip:0,dr:false,nit:false}});
let cars=all.slice(0,4);
// state
let mode='menu',sel=0,camA=0,camH=0,count=3,lastN=0,finN=0,rt=0,near=false,muted=false,AC,osc,gn,net=null;
const keys={},pl=()=>all[sel];
function stat(k,v){const a=CARS.map(c=>c[k]),lo=Math.min(...a);return 25+(v-lo)/(Math.max(...a)-lo)*75+'%'}
function show(i){if(!introOn&&fightWanted()&&CARS[i].type!=='bike')i=8;sel=i;if(!introOn)all.forEach(c=>applyTune(c,c.i===i&&!net));document.body.classList.toggle('bike-preview',CARS[i].type==='bike');all.forEach(c=>c.m.g.visible=c.i==i);const c=all[i],d=c.d;placeAt(c,N-14,0);if(!introOn)applyRaceCrew(c,raceCrew);
$('cname').textContent=d.n;$('cname').title=d.desc;$('b0').style.width=stat('max',d.max);$('b1').style.width=stat('acc',d.acc);$('b2').style.width=stat('hand',d.hand);
vehicleTabButtons.forEach((el,j)=>{
 const on=vehicleClass(d)===classes[j];el.setAttribute('aria-pressed',on);el.style.background=on?'#285774':'#18212e';
});
document.querySelectorAll('.chip').forEach((e,j)=>{e.classList.toggle('on',j==i);e.setAttribute('aria-pressed',j==i);if(CARS[j])e.style.display=vehicleClass(CARS[j])===vehicleClass(d)?'inline-flex':'none'})}
function placeAt(c,idx,lat){c.shortcut=false;c.air=null;c.roll=c.pit=c.st=0;c.m.head.visible=true;c.m.tail.emissiveIntensity=1;for(const w of c.m.wh){w.pv.rotation.y=0;w.sp.rotation.x=0}c.slip=0;c.dr=c.nit=false;c.idx=idx;c.lat=lat;c.pos.copy(P[idx]).addScaledVector(Nm[idx],lat);c.h=HD[idx];c.v=0;sync(c)}
function sync(c){const pitch=c.inCity?0:-Math.atan(grade[c.idx]||0)*Math.cos(c.h-HD[c.idx]);
 c.m.contact.position.copy(c.pos);c.m.contact.position.y+=.066;c.m.contact.rotation.set(pitch,c.h,0,'YXZ');const g=c.m.g;g.position.copy(c.pos);g.rotation.set(c.pit+pitch,c.h,c.roll,'YXZ');if(c.m.animate)c.m.animate(c);if(c.m.glow){const inv=c.m.glow.quaternion.copy(g.quaternion).invert();c.m.glow.position.set(0,.074,0).applyQuaternion(inv);inv.multiply(new THREE.Quaternion().setFromAxisAngle(UP,c.h))}}
const vehicleTabs=document.createElement('div');vehicleTabs.style.cssText='display:flex;gap:8px;margin:8px 0';$('chips').before(vehicleTabs);
const vehicleTabButtons=classes.map(name=>{const b=document.createElement('button');b.textContent=name;b.style.cssText='flex:1;min-width:0;padding:8px 1px;font-size:12px;border:1px solid #718096;border-radius:6px;background:#18212e;color:white;font-weight:700';b.onclick=()=>show(CARS.findIndex(d=>vehicleClass(d)===name));vehicleTabs.appendChild(b);return b});
CARS.forEach((d,i)=>{const b=document.createElement('button');b.className='chip';b.title=d.n;b.textContent=d.body?d.n.split(' ')[0]:d.type==='bike'?'B'+(i-7):'C'+(i+1);if(d.body)b.style.maxWidth='100px';if(i===8)b.id='bikePick';b.setAttribute('aria-label',d.n);b.onclick=()=>show(i);$('chips').appendChild(b)});
function browseVehicle(delta){const ids=CARS.map((d,i)=>i).filter(i=>vehicleClass(CARS[i])===vehicleClass(CARS[sel]));show(ids[(ids.indexOf(sel)+delta+ids.length)%ids.length])}
$('prev').onclick=()=>browseVehicle(-1);$('next').onclick=()=>browseVehicle(1);
function applyTune(c,solo){
 const b=saved[c.i]||defaults(c.i),base=factory[c.i],k=solo?1:0;
 for(const [stat,key,factor] of [['max','speed',.024],['acc','power',.04],['hand','turn',.03]])c.d[stat]=base[stat]*(1+k*b[key]*factor);
 c.braking=1+k*b.stop*.05;c.boost=1+k*b.nitro*.06
}
function startRace(grid){
 hazardReset();clearBattle();
 cruising=selectedMode==='chill'&&!grid&&!net&&!storyActive;
 document.body.classList.toggle('chilling',cruising);
 $('rst').textContent=cruising?'Restart drive':'Restart race';
 if(!cruising)drive?.stop();
 if(!grid&&fightWanted()&&CARS[sel].type!=='bike')show(8);C.clearViewOffset();document.body.classList.remove('bike-preview');audio();cinemaCamReady=false;cinemaLookReady=false;mode='count';count=3.99;lastN=0;finN=0;rt=0;
const slots=[2,0,3,1];
if(grid){const me=grid.find(g=>g.owner==net.id);if(me)sel=me.car;cars=grid.map(g=>all[g.car]);
 cars.forEach((c,k)=>{const o=grid[k].owner;c.owner=o;c.remote=o<0?!net.host:o!=net.id;c.ai=o<0&&net.host;c.pname=o>=0?(net.players.find(p=>p.id==o)||{}).name:null;c.net={seq:-1,t:0,raw:null}})}
else{const rivals=cruising?[]:fightWanted()?makeFighters():all.filter(c=>c.i!=sel&&(c.d.type==='bike')===(pl().d.type==='bike')).sort(()=>Math.random()-.5).slice(0,3);cars=[pl(),...rivals];cars.forEach(c=>{c.owner=-1;c.remote=false;c.ai=c!==pl();c.pname=null;c.net=null})}
if(!grid){cars.forEach((c,k)=>{const id=(raceCrew+k)%4;applyRaceCrew(c,id);c.pname=crew[id][0];if(battle)c.tag=crew[id][0]})}all.forEach(c=>c.m.g.visible=cars.includes(c));marks.count=0;mi=0;fx.forEach(q=>{q.t=0;q.s.visible=false});
cars.forEach(c=>{if(c.i<all.length)applyTune(c,!grid&&c===pl());c.n=.25;c.lap=-1;c.prog=0;c.fin=0;c.fsent=0;c.ftime=0;c.u=null;c.skill=.93+Math.random()*.06;c.lane=(Math.random()-.5)*8;c.roll=c.pit=0;c.st=0});
cars.forEach((c,k)=>placeAt(c,N-Math.round((10+slots[k]*9)/SP),(slots[k]%2?-4.2:4.2)));camH=pl().h;if(storyActive)storySetup();
if(cruising){
 mode='race';count=0;last.n=0;last.v=0;
 $('cd').textContent='';resetKeys();clearTouch();
 placeAt(pl(),N-5,-5.9);camH=pl().h;
 drive??=createChillDrive();drive.start()
}
if(!cruising&&!battle)startBikeGuns(cars.filter(c=>c.d.type==='bike'));
$('board').textContent='';$('again').textContent=net?'Back to lobby':'Race again';$('pb').textContent=net?'Menu':'Pause';
$('menu').classList.add('hide');$('mp').classList.add('hide');$('end').classList.add('hide');$('hud').classList.remove('hide');$('touchControls').classList.toggle('hide',!mobileMode)}
for(const [id,label] of [['metro','Neon Metro'],['fortress','Black Fortress'],['aurora','Aurora Bay']]){const o=document.createElement('option');o.value=id;o.textContent=label;$('mapPick').appendChild(o)}$('mapPick').value=MAP_ID;
for(const o of $('mapPick').options){
 const labels={aurora:'Aurora Bay · Neon night',sunset:'Sunset City · Sport',alpine:'Alpine Mountains · Expert',coast:'Coastal Highway · Sport',desert:'Desert Storm · Advanced',metro:'Neon Metro · Advanced',fortress:'Black Fortress · Expert'};
 if(labels[o.value])o.textContent=o.value===MAP_ID?routeName+' · '+(LEN/1000).toFixed(2)+' km · '+routeLevel:labels[o.value]
}$('modePick').value=RACE_MODE;
let battle=null,preFight=0;
const fightWanted=()=>selectedMode==='race'&&RACE_MODE==='fight';
function toggleBattleMenu(){
 const on=fightWanted();
 document.body.classList.toggle('fightMenu',on);
 $('fightGuide').classList.toggle('hide',!on);
 $('modePick').value=RACE_MODE;
 if(!introOn)show(on?8:preFight);
}
function armBikes(roster,group){
 const mesh=(geo,color,parent=group)=>{
  const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color}));parent.add(o);return o
 };
 roster.forEach((c,i)=>{
  const mount=new THREE.Group();c.m.g.add(mount);
  const street=!!battle?.world&&!!roam&&!storyActive&&$('worldPick').value==='city';
  const barrel=mesh(street?new THREE.CylinderGeometry(.044,.067,.52,12).rotateX(Math.PI/2):new THREE.BoxGeometry(.16,.16,.78),0x242e40,mount);barrel.position.z=street?.36:.24;
  const tip=mesh(street?new THREE.CylinderGeometry(.042,.046,.061,12).rotateX(Math.PI/2):new THREE.BoxGeometry(.18,.18,.14),0x65f6ff,mount);tip.position.z=.60;
  mount.position.set(.39,1.02,.18);
  const beam=mesh(new THREE.BoxGeometry(1,1,1),i?0xffad51:0x96fcff);
  beam.visible=false;
  Object.assign(c,{mount,beam,tag:[who(),'Volt','Blaze','Violet'][i],hp:100,kills:0,shot:1+i*.36,plasma:i?10+i*2:4,lock:null,out:false,flash:0,shield:0});
 });
 return mesh
}
function startBikeGuns(roster,world=false){
 if(roster.length<2)return;
 const group=new THREE.Group();S.add(group);
 battle={normal:true,world,roster,group,notice:0};
 armBikes(roster,group);
 roster.forEach((c,i)=>{
  c.crewId??=i%4;c.tag=c.pname||c.d.n;c.shot=0;c.fireCode=0;c.lastFire=0;
  if(world)c.mount.visible=false
 });
 $('life').style.display=$('plasmaKey').style.display='none';
 $('combatNote').textContent='';$('aimMark').classList.add('hide');
 $('riders').textContent='Bike gun';$('lockName').textContent='Ready at GO';
 if(!world&&roster.includes(pl()))showGun(true)
}
function showGun(on){
 $('battleUI').classList.toggle('hide',!on);document.body.classList.toggle('fighting',on)
}
function bikeHit(c,v){
 c.mount.lookAt(v.pos.x,v.pos.y+1,v.pos.z);bolt(c,v,false);
 sparks(v.pos.x,v.pos.z,v.pos.y);ejectRider(v)
}
function gunTick(dt,p){
 const b=battle;
 if((b.notice-=dt)<=0)$('combatNote').textContent='';
 for(const c of b.roster){
  c.flash-=dt;c.beam.visible=c.flash>0;c.shot-=dt;c.shield=Math.max(0,c.shield-dt);
  if(c.fall)recoverRider(c,dt)
 }
 if(!p||!b.roster.includes(p)||p.fall||p.fin||p.fsent)return;
 const v=nearRival(p);
 $('riders').textContent=p.shield>0?'Shield · '+Math.ceil(p.shield)+'s':p.shot>0?'Reload · '+p.shot.toFixed(1)+'s':'Bike gun ready';
 $('lockName').textContent=v?v.tag+' · '+Math.round(p.pos.distanceTo(v.pos))+' m':'No bike within 135 m';
 if(!v)return;
 p.mount.lookAt(v.pos.x,v.pos.y+1,v.pos.z);
 if(keys.KeyJ&&p.shot<=0){
  p.shot=2.5;
  // Repeat the numbered shot in state packets so a dropped packet cannot lose a hit.
  p.fireCode=(((p.fireCode>>5)+1)&32767)*32+v.i+1;
  if(b.world)roam?.law?.bikeShot();
  bikeHit(p,v)
 }
}
function receiveGun(c,flags){
 if(!battle?.normal||!battle.roster.includes(c)||c.fin)return;
 const code=flags>>>3;
 if(!code||c.lastFire===code)return;
 c.lastFire=code;
 const v=all[(code&31)-1];
 if(!battle.roster.includes(v)||v===c||v.fin||v.fsent||v.fall||v.shield>0||c.shot>0||c.pos.distanceTo(v.pos)>165)return;
 c.shot=2;bikeHit(c,v)
}
function makeFighters(){
 const rivals=['#00acfc','#ffb522','#ae52ff'].map((paint,k)=>{
  const id=8+(k+1)%(factory.length-8),b={...defaults(id),paint,helmet:paint,seat:paint,accent:'#151922',rim:paint,suit:paint};
  const m=assemble(id,b);m.contact=pl().m.contact.clone();S.add(m.g,m.contact);
  return {...pl(),m,i:factory.length+k,pos:new THREE.Vector3(),d:{...factory[id],col:parseInt(paint.slice(1),16)}}
 });
 const roster=[pl(),...rivals];
 const group=new THREE.Group();S.add(group);
 battle={roster,group,cut:null,done:false,notice:0,t:0,hit:0};$('battleUI').style.boxShadow='none';
 const mesh=armBikes(roster,group);
 const orb=mesh(new THREE.SphereGeometry(.39,24,16),0xffffff);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:neonTexture,color:0x008dff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));
 halo.scale.set(3.6,3.6,1);orb.add(halo);
 for(let i=0;i<4;i++){
  const ring=mesh(new THREE.TorusGeometry(.6+i*.14,.025,6,56),i%2?0x985aff:0x52faff,orb);
  ring.rotation.set(i*.62,i*1.2,0)
 }
 const wave=mesh(new THREE.TorusGeometry(1,.035,8,64),0x3eedff);
 wave.material.transparent=true;wave.rotation.x=Math.PI/2;wave.visible=orb.visible=false;
 Object.assign(battle,{orb,wave});
 $('battleUI').classList.remove('hide');document.body.classList.add('fighting');
 $('combatNote').textContent='';$('aimMark').classList.add('hide');$('armor').style.width='100%';
 $('plasmaKey').textContent=mobileMode?'Plasma':'K · Plasma';$('lockName').textContent='Weapons online at GO';$('riders').textContent='4 riders';
 return rivals
}
function clearBattle(){
 if(!battle)return;
 const dispose=o=>{if(o.parent)o.parent.remove(o);o.traverse(x=>{if(x.isMesh)x.geometry.dispose();if(x.material)x.material.dispose()})};
 for(const c of battle.roster){
  if(c.fall)finishRecovery(c);
  if(c.runner){releaseModel(c.runner);delete c.runner}
  dispose(c.mount);delete c.mount;delete c.beam;delete c.lock;c.out=false;
  delete c.fireCode;delete c.lastFire;
  if(!battle.normal&&c!==pl()){S.remove(c.m.contact);releaseModel(c.m)}
 }
 $('life').style.display=$('plasmaKey').style.display='';
 dispose(battle.group);if(!battle.normal)cars=[pl()];battle=null;resetKeys();
 document.body.classList.remove('fighting','plasmaScene');
 $('battleUI').classList.add('hide');$('plasmaFilm').classList.add('hide');
}
function nearRival(c){
 let best=null,min=135;
 for(const v of battle.roster)if(v!==c&&!v.air&&!v.fin&&!v.fsent&&(!battle.world||roam.traffic.includes(v))&&!v.out&&!v.fall&&!(v.shield>0)){
  const d=c.pos.distanceTo(v.pos);
  if(d<min&&Math.min(Math.abs(c.idx-v.idx),N-Math.abs(c.idx-v.idx))*SP<165){min=d;best=v}
 }
 return best
}
function bolt(c,v,power){
 const a=c.mount.localToWorld(new THREE.Vector3(0,0,.66)),b=v.pos.clone();b.y+=1;
 const o=c.beam;o.position.lerpVectors(a,b,.5);o.lookAt(b);
 const r=power?.24:.044;o.scale.set(r,r,a.distanceTo(b));o.material.color.setHex(power?0x55edff:c===pl()?0xadffff:0xffab31);
 o.visible=true;c.flash=power?.26:.085;
 if(AC&&!muted){burst(power?480:2300,power?.48:.11,power?.7:.21);tone(power?95:170,.11,'sawtooth',.09)}
}
function combatNote(msg){$('combatNote').textContent=msg;battle.notice=1.5}
// Fight Mode recovery runs in bike-local axes, independently of the tilted frame.
function ejectRider(c){
 const rig=c.runner??=battle.world&&c.m.cityWardrobe?XionStreetWear.person(c.crewId):makeWalker(c.crewId,false,!c.m.originalCrew);
 const side=c.lat*Math.cos(c.h-HD[c.idx])>0?1:-1;
 const skid=Math.min(2.4,Math.abs(c.v)*.06);
 const base=new THREE.Group();battle.group.add(base);
 base.position.copy(c.pos);base.rotation.set(-Math.atan(grade[c.idx])*Math.cos(c.h-HD[c.idx]),c.h,0,'YXZ');base.add(rig.g);
 rig.g.visible=true;rig.g.scale.setScalar(.86);
 c.fall={t:0,side,skid,base,roll:c.roll};
 c.v=c.st=c.slip=c.pit=c.roll=c.flash=0;c.dr=c.nit=c.beam.visible=false;c.lock=null;
 setDriver(c,false);if(c.m.glow)c.m.glow.visible=false;
 if(battle.world||c!==pl())combatNote(c.tag+' knocked off');
 recoverRider(c,0)
}
function finishRecovery(c){
 c.fall.base.remove(c.runner.g);battle.group.remove(c.fall.base);c.fall=null;
 setDriver(c,true);if(c.m.glow)c.m.glow.visible=true;
 c.shield=3;c.shot=.45;c.st=0;sync(c);
 if(!battle.world&&c===pl()){cinemaCamReady=false;combatNote('Back on bike · 3s shield')}
}
function recoverRider(c,dt){
 const q=c.fall,t=(q.t+=dt),s=q.side,a=c.runner,g=a.g;
 const phase=(start,duration)=>clamp((t-start)/duration,0,1);
 const ease=x=>x*x*(3-2*x);
 const fly=phase(0,.8),slide=1-(1-phase(0,.95))**2,rise=ease(phase(1.15,.68)),
 walk=ease(phase(1.83,1.13)),lift=ease(phase(2.96,.5)),seat=ease(phase(3.46,.48));
 const drop=ease(phase(0,.55)),tilt=q.roll*(1-drop)+s*1.42*drop*(1-lift);
 c.pos.copy(q.base.position).addScaledVector(new THREE.Vector3(Math.sin(c.h),0,Math.cos(c.h)),q.skid*slide);
 c.pos.y-=Math.sin(q.base.rotation.x)*q.skid*slide;sync(c);c.m.g.rotation.set(q.base.rotation.x,c.h,tilt,'YXZ');c.m.g.position.y+=.30*Math.sin(tilt)**2;
 if(t>=3.94){if(battle.world)c.route=(c.route+q.skid/SP)%N;finishRecovery(c);return}
 const reach=1-(1-fly)**2,flat=ease(fly)*(1-rise);
 const x=s*(2.45*reach*(1-walk)+.56*walk)*(1-seat);
 const z=-.43+(q.skid+2.3)*reach-2.3*walk;
 const run=Math.sin(Math.PI*walk);
 a.pose((t-1.83)*14,5*run,0,false,false,false);
 g.position.set(x,.27*(1-fly)+3.8*fly*(1-fly)+.23*flat+.29*seat,z);
 g.rotation.set(0,-s*2.45*ease(phase(1.25,.6))*(1-ease(phase(2.9,.54))),0);
 a.recover(flat,Math.sin(Math.PI*fly),Math.sin(Math.PI*rise),lift,seat,s);
 if(!battle.world&&c===pl()){
  $('lockName').textContent=t<1.15?'Rider down':t<1.83?'Getting up':t<2.96?'Returning to bike':'Remounting';
  $('riders').textContent=battle.normal?'Bike recovery':cars.length+' left · '+c.hp+' HP';
  $('plasmaKey').classList.remove('ready')
 }
}
function recoveryCamera(p){
 const q=p.fall,focus=p.runner.g.getWorldPosition(new THREE.Vector3()).lerp(p.pos,.5);
 focus.y=p.pos.y+.78;C.position.copy(focus).add(new THREE.Vector3(q.side*3.8,2.15,-5.1).applyQuaternion(q.base.quaternion));
 C.lookAt(focus);C.near=.08;C.fov=54;C.updateProjectionMatrix()
}
function damage(c,v,n){
 if(v.out||v.fall||battle.done||v.shield>0)return;
 v.hp=Math.max(0,v.hp-n);
 sparks(v.pos.x,v.pos.z,v.pos.y);
 if(v===pl()){
  $('armor').style.width=v.hp+'%';$('battleUI').style.boxShadow='inset 0 0 60px #ff341faa';battle.hit=.22
 }
 if(v.hp){ejectRider(v);return}
 v.out=true;c.kills++;v.m.g.visible=v.m.contact.visible=v.beam.visible=false;v.v=0;
 cars=cars.filter(x=>x!==v);
 for(let i=0;i<48;i++)emit(v.pos.x,v.pos.y+1,v.pos.z,rnd(13),Math.random()*11,rnd(13),i%3?0xff751a:0xffe29b,.72,.85,1.1,true,17);
 if(AC&&!muted){burst(220,.85,1);tone(64,.6,'sine',.7)}
 combatNote(v.tag+' eliminated');
 if(v===pl()||cars.length===1)endBattle(v===pl()?null:cars[0],v===pl()?'Taken out by '+c.tag:'Last rider standing')
}
function endBattle(winner,reason){
 if(battle.done)return;
 battle.done=true;vb.style.display='none';mode='fightEnd';resetKeys();pl().fin=1;
 $('touchControls').classList.add('hide');$('battleUI').classList.add('hide');$('hud').classList.add('hide');$('pb').classList.add('hide');
 $('eh').textContent=winner===pl()?'Victory':winner?'Race over':'Eliminated';
 $('et').textContent=reason+' · '+fmt(rt);
 $('board').textContent='Your eliminations · '+pl().kills+' / 3';
 $('again').textContent='Back to menu';$('end').classList.remove('hide');
 if(storyActive)storyResult(winner===pl());if(gn)gn.gain.value=0
}
function launchPlasma(v,source=pl()){
 const a=source.mount.localToWorld(new THREE.Vector3(0,0,.72)),b=v.pos.clone();b.y+=1;
 const f=b.clone().sub(a).normalize(),side=new THREE.Vector3(f.z,0,-f.x);
 battle.cut={a,b,v,f,side,t:0,source,fov:C.fov};source.plasma=16;
 vb.style.display='none';
 document.body.classList.add('plasmaScene');$('plasmaFilm').classList.remove('hide');
 $('phase').textContent='Charging  /  '+v.tag;
 if(AC&&!muted)for(let i=0;i<6;i++)tone(140*1.37**i,.38,'sine',.26,i*.075)
}
function plasmaFilm(dt){
 const {cut:q,orb,wave}=battle,{a,b,f,side,v}=q;
 q.t+=dt;const t=q.t,k=clamp((t-.48)/.78,0,1),h=clamp((t-1.26)/.52,0,1);
 const point=a.clone().lerp(b,k);point.y+=Math.sin(k*Math.PI)*1.4;
 orb.position.copy(point);orb.visible=true;orb.rotation.set(t*5,t*7,t*4);orb.scale.setScalar((.12+Math.min(1,t*2))*(1+Math.sin(t*40)*.06)*(1-h));
 if(t>.48&&!q.sent){q.sent=true;$('phase').textContent='Target locked  /  '+v.tag;if(AC&&!muted)burst(1200,.7,.8)}
 if(k<1){
  for(let i=0;i<5;i++)emit(point.x,point.y,point.z,rnd(3)-f.x*5,rnd(3),rnd(3)-f.z*5,i%2?0x21eaff:0x9870ff,.36,.36,.24,true)
 }else{
  if(!q.hit){q.hit=true;$('phase').textContent='Impact';damage(q.source,v,100)}
  wave.visible=true;wave.position.copy(b);wave.scale.setScalar(.3+h*9);wave.material.opacity=1-h
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  C.position.copy(point).addScaledVector(f,-3.2+1.8*h).addScaledVector(side,2.2+1.4*h);
  C.position.y+=1.35+h*1.8;
  C.lookAt(point.clone().addScaledVector(f,.8));C.fov=57+15*Math.sin(k*Math.PI);C.updateProjectionMatrix()
 }
 if(t>=1.78){
  orb.visible=wave.visible=false;battle.cut=null;document.body.classList.remove('plasmaScene');$('plasmaFilm').classList.add('hide');
  if(!battle.done){
   cinemaCamReady=false;C.fov=q.fov;
   setCam(pl(),Math.abs(pl().v),0,new THREE.Vector3(Math.sin(camH),0,Math.cos(camH)));
   if(q.source===pl())pl().shield=.65
  }
 }
}
function fightTick(dt){
 const p=pl(),b=battle;b.t+=dt;
 if((b.hit-=dt)<=0)$('battleUI').style.boxShadow='none';
 if((b.notice-=dt)<=0)$('combatNote').textContent='';
 let danger=false;
 for(const c of [...cars]){
  if(c.out||b.done)continue;
  if(c.fall){recoverRider(c,dt);continue}
  c.flash-=dt;c.beam.visible=c.flash>0;c.shot-=dt;c.plasma=Math.max(0,c.plasma-dt);c.shield=Math.max(0,c.shield-dt);
  const v=nearRival(c);
  if(v)c.mount.lookAt(v.pos.x,v.pos.y+1,v.pos.z);
  if(c===p){
   $('riders').textContent=cars.length+' left · '+c.hp+' HP';
   $('plasmaKey').textContent=c.plasma>0?(mobileMode?'':'K · ')+Math.ceil(c.plasma)+'s':mobileMode?'Plasma':'K · Plasma';
   $('plasmaKey').classList.toggle('ready',!c.plasma);
   $('lockName').textContent=v?v.tag+' · '+v.hp+' HP · '+Math.round(c.pos.distanceTo(v.pos))+' m':'No target within 135 m';
   if(v&&keys.KeyK&&!c.plasma){launchPlasma(v);return}
  }else if(c.lock){
   const u=c.lock; c.timer-=dt;
   if(u.out||u.fall||u.pos.distanceTo(c.pos)>135||u.nit||u.shield>0){
    if(u===p)combatNote('Plasma evaded');c.lock=null
   }else if(c.timer<=0){
    c.lock=null;launchPlasma(u,c);return
   }else if(u===p)danger=true;
   continue
  }else if(v&&!c.plasma){
   c.plasma=16;c.lock=v;c.timer=2.1;if(v===p)danger=true;continue
  }
  if(v&&c.shot<=0&&(c!==p||keys.KeyJ)){
   c.shot=c===p?.21:.72+Math.random()*.48;
   bolt(c,v,false);damage(c,v,c===p?6:4)
  }
 }
 if(danger&&!b.done)combatNote('Incoming plasma · Use nitro!')
}
function aimFight(p){
 const v=nearRival(p),mark=$('aimMark');mark.classList.add('hide');
 if(p.fall||p.fin||!v||battle.done)return;
 C.updateMatrixWorld(true);const pt=v.pos.clone();pt.y+=1.25;pt.project(C);
 if(pt.z<1&&pt.z>0&&Math.abs(pt.x)<.96&&Math.abs(pt.y)<.96){
  mark.style.left=(pt.x+1)*50+'%';mark.style.top=(1-pt.y)*50+'%';mark.classList.remove('hide')
 }
}

const menuModes=['race','chill','world','wifi'];let selectedMode='race';
function pickMode(m){
 const previous=fightWanted();
 selectedMode=m;
 $('fightOption').disabled=m!=='race';
 if(m==='wifi'&&RACE_MODE==='fight'){$('modePick').value='grandprix';$('modePick').onchange()}
 if(previous!==fightWanted()&&$('modePick').onchange)toggleBattleMenu();
 const cityMode=m==='world';
 const restricted=cityMode&&mobileMode;
 document.body.classList.toggle('worldRestricted',restricted);
 $('worldPC').hidden=!cityMode;
 $('worldPC').textContent=restricted?'Free Roam requires a PC with a keyboard and mouse.':'PC  /  ULTRA     ·     Keyboard + mouse';
 $('openWorld').disabled=restricted;
 document.body.classList.toggle('azureMenu',cityMode);
 $('worldLocation').classList.toggle('hide',!cityMode);
 $('portHours').classList.toggle('hide',!cityMode||$('worldPick').value!=='city');
 $('mapPick').parentElement.classList.toggle('hide',cityMode&&$('worldPick').value==='city');
 const easy=m==='chill';
 document.body.classList.toggle('chillMenu',easy);
 menuModes.forEach(v=>$(v+'Tab').setAttribute('aria-pressed',v===m));
 $('go').classList.toggle('hide',m!=='race'&&!easy);
 $('go').firstChild.nodeValue=easy?'Start drive ':'Start race ';
 $('openWorld').classList.toggle('hide',!cityMode||restricted);
 $('wifiBtn').classList.toggle('hide',m!=='wifi');
 $('format').classList.toggle('hide',m==='world'||easy);
 $('modeInfo').classList.toggle('hide',m==='race');
 $('modeInfo').textContent=easy?'Cruise with cars and bikes. No timer or finish line.':m==='world'?($('worldPick').value==='city'?'5 for phone · M for map · T for a cab · P for shops and banking.':'Walk and drive the selected circuit.'):'2–4 players on the same Wi-Fi. AI fills empty slots.';
 gan.visible=sl.visible=gridPaint.visible=!easy;
 lanePaint.value=future||easy?1:0;
}
function modeUrl(){
 const url=new URL(location.href);
 url.searchParams.set('mode',selectedMode==='chill'?'chill':selectedMode==='world'?'world':RACE_MODE);
 url.searchParams.set('map',MAP_ID);
 return url
}
menuModes.forEach(v=>$(v+'Tab').onclick=()=>{
 const first=v==='chill'&&selectedMode!=='chill';
 pickMode(v);
 if(first&&!future){
  $('mapPick').value='aurora';$('mapPick').onchange();return
 }
 history.replaceState(null,'',modeUrl())
});
pickMode(chillLink?'chill':params.get('mode')==='world'?'world':'race');
$('options').onclick=()=>$('preferences').showModal();
$('closePrefs').onclick=()=>$('preferences').close();
$('modePick').onchange=()=>{
 const oldFight=fightWanted();
 RACE_MODE=$('modePick').value;
 if(!oldFight&&fightWanted())preFight=sel;
 if(oldFight!==fightWanted())toggleBattleMenu();
 LAPS={sprint:1,grandprix:3,endurance:6,fight:3}[RACE_MODE];
 const u=new URL(location.href);u.searchParams.set('mode',RACE_MODE);history.replaceState(null,'',u)
};
$('mapPick').onchange=()=>{
 const u=modeUrl();u.searchParams.set('map',$('mapPick').value);
 try{sessionStorage.setItem('xionReturn',JSON.stringify([u.href,selectedMode,sel]))}catch{}
 loadingNext=true;window.loadCircuit?.($('mapPick').value);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{location.href=u.href}))
};
$('go').onclick=()=>startRace();$('again').onclick=()=>{clearBattle();$('touchControls').classList.add('hide');if(net?.lan){if(net.host)wake(net,'lobby');return}if(net){goLobby();return}mode='menu';$('hud').classList.add('hide');$('end').classList.add('hide');$('menu').classList.remove('hide');show(sel)};

 // Story campaign: sequential missions, route travel and combat.
let storyActive=false,storyPrevious=null,storyWon=false,storyIndex=0,storyDifficulty='normal',storyScore=0,storyEnergy=0,storyBoost=0,storyLoading=false;
let storyProgress=0;try{storyProgress=Math.min(10,Math.max(0,Number(localStorage.getItem('xion.story.progress'))|| (localStorage.getItem('xion.story.chapter1')==='won'?1:0)))}catch{}
const storyChapters=[
['Midnight Rivals','sunset','sprint','Faiz','Tonight we make our name. Win the race.'],
['The Secret Cargo','desert','fight','Candy','Baldman has sent armed riders. Intercept them.'],
['The Awakening','alpine','foot','Faiz','The Core has chosen you. Fly through three energy gates.'],
['No Way Out','coast','fight','Faiz','Escape the Black Empire pursuit.'],
['Operation Ghost','metro','foot','Candy','Recover three intelligence beacons before the guards overwhelm you.'],
['Breaking Point','fortress','foot','Sujal','Break the siege with ground shockwaves.'],
['The Last Driver','alpine','grandprix','Prasad','Win the mountain endurance challenge.'],
['The Betrayal','coast','foot','Faiz','Baldman has trapped your crew. Defeat his lieutenant.'],
['City of Chaos','metro','foot','Faiz','Protect the city. Survive the Black Empire assault.'],
['XION Unleashed','fortress','foot','Baldman','You were given power, Faiz. I was born to control it.']
];
const STORY_ENABLED=false;const storyButton=document.createElement('button');storyButton.textContent=STORY_ENABLED?'STORY MODE':'STORY MODE · LOCKED / COMING SOON';storyButton.disabled=!STORY_ENABLED;storyButton.style.cssText='width:100%;margin:8px 0;padding:12px;background:#741e2d;color:white;border:1px solid #f56b65;border-radius:8px;font-weight:800;letter-spacing:2px';if(STORY_ENABLED)$('go').parentElement.appendChild(storyButton);
const storyDialog=document.createElement('dialog');storyDialog.style.cssText='width:min(620px,90vw);max-height:85vh;overflow:auto;background:#11141c;color:#fff;border:1px solid #a63b46;border-radius:16px;padding:24px;box-shadow:0 0 70px #000';document.body.appendChild(storyDialog);
const storyHUD=document.createElement('div');storyHUD.style.cssText='display:none;position:fixed;top:22%;left:12px;z-index:20;background:#101421df;color:white;padding:10px;border:1px solid #5cdcff;border-radius:8px;width:150px;font:12px sans-serif';storyHUD.innerHTML='<b id="storyObjective"></b><p id="storyPoints"></p><progress id="storyMeter" max="100" value="0" style="width:100%"></progress><button id="storyPower" style="width:100%;padding:7px;margin-top:5px">X · Core boost</button>';document.body.appendChild(storyHUD);
function storyPower(){if(!storyActive||storyEnergy<100||mode!=='race'||pl().fin)return;storyEnergy=0;storyBoost=5;pl().n=1;if(battle)pl().shield=5;toast('XION CORE · Energy surge')}
storyHUD.querySelector('#storyPower').onclick=storyPower;
function storyTick(dt){if(!storyActive||mode!=='race'||pl().fin)return;const p=pl();if(p.dr||p.nit){storyScore+=dt*(p.dr?120:45);storyEnergy=Math.min(100,storyEnergy+dt*(p.dr?18:9))}if(storyBoost>0){storyBoost-=dt;p.n=1;p.v=Math.min(p.d.max+20,p.v+dt*15);if(battle)p.shield=Math.max(p.shield,.2)}storyHUD.querySelector('#storyPoints').textContent='STUNT '+Math.floor(storyScore)+' · '+Math.floor(storyEnergy)+'%';storyHUD.querySelector('#storyMeter').value=storyEnergy;storyHUD.querySelector('#storyPower').disabled=storyEnergy<100}
function storyResult(won){storyWon=won;if(won){storyProgress=Math.max(storyProgress,storyIndex+1);try{localStorage.setItem('xion.story.progress',String(storyProgress))}catch{}}storyHUD.style.display='none';$('eh').textContent=won?'MISSION COMPLETE':'MISSION FAILED';$('et').textContent=storyChapters[storyIndex][0]+' · '+(won?'Chapter cleared':'Try again')+' · Stunt '+Math.floor(storyScore);$('again').textContent='Back to story'}
let storyCheat=false;try{storyCheat=localStorage.getItem('xion.story.unlockAll')==='1'}catch{}
addEventListener('keydown',e=>{if(STORY_ENABLED&&e.ctrlKey&&e.code==='Backspace'){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;storyCheat=true;try{localStorage.setItem('xion.story.unlockAll','1')}catch{}if(storyDialog.open&&!storyLoading)storyMenu();toast('CHEAT ACTIVATED · ALL STORY CHAPTERS UNLOCKED')}},true);
function storyMenu(){if(!STORY_ENABLED)return;
 storyDialog.innerHTML='<div style="color:#ff7272;letter-spacing:3px">XION RACE / CAMPAIGN</div><h1>THE AWAKENING</h1><p>BALDMAN — The Shadow King</p><label>Difficulty <select id="storyDifficulty"><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label><div id="storyList" style="display:grid;gap:5px;margin:15px 0"></div><button id="storyClose">Back</button>';
 const diff=storyDialog.querySelector('#storyDifficulty');diff.value=storyDifficulty;diff.onchange=()=>storyDifficulty=diff.value;
 storyChapters.forEach((ch,i)=>{const el=document.createElement('button');el.style.cssText='padding:10px;text-align:left;color:white;background:#252b38;border:1px solid #444;border-radius:6px';el.disabled=!storyCheat&&i>storyProgress;el.textContent=String(i+1).padStart(2,'0')+' / '+ch[0]+' · '+ch[1]+' · '+(i<storyProgress?'Replay':i===storyProgress||storyCheat?'Play':'Locked');el.onclick=()=>storyTravel(i);storyDialog.querySelector('#storyList').appendChild(el)});
 storyDialog.querySelector('#storyClose').onclick=()=>storyDialog.close();if(!storyDialog.open)storyDialog.showModal();
}
function storyTravel(i){if(!STORY_ENABLED||storyLoading)return;storyIndex=i;const ch=storyChapters[i];if(ch[1]!==MAP_ID){try{sessionStorage.setItem('xion.story.travel',JSON.stringify([i,storyDifficulty]))}catch{toast('Route switching requires session storage');return}const u=new URL(location.href);u.searchParams.set('map',ch[1]);location.href=u.href;return}storyIntro(i)}
function storyIntro(i){if(!STORY_ENABLED)return;storyLoading=true;storyIndex=i;const ch=storyChapters[i];storyDialog.innerHTML='<div style="text-align:center;min-height:260px;padding:30px 5px;background:linear-gradient(145deg,#101421,'+(['#5e2631','#513d24','#24485e','#18515a'][i%4])+')"><p>CHAPTER '+String(i+1).padStart(2,'0')+'</p><h1>'+ch[0]+'</h1><p>'+ch[3]+' — '+ch[4]+'</p><p>LOADING / '+ch[1].toUpperCase()+'</p><progress max="100" value="0" style="width:90%"></progress></div>';if(!storyDialog.open)storyDialog.showModal();const panel=storyDialog.firstElementChild;panel.animate?.([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],{duration:900,fill:'both'});const t=performance.now();function load(){const n=Math.min(100,(performance.now()-t)/32);panel.querySelector('progress').value=n;if(n<100){requestAnimationFrame(load);return}storyLoading=false;storyDialog.close();storyPrevious={mode:RACE_MODE,laps:LAPS};pickMode('race');$('modePick').value=ch[2]==='foot'?'sprint':ch[2];$('modePick').onchange();storyActive=true;storyWon=false;if(ch[2]==='foot'){pickCrew=i===4?1:i===5?2:0;startWorld();storyFootStart()}else startRace();}requestAnimationFrame(load)}
storyDialog.addEventListener('cancel',e=>{if(storyLoading)e.preventDefault()});
storyButton.onclick=storyMenu;
function storySetup(){storyScore=storyEnergy=storyBoost=0;storyHUD.style.display='block';storyHUD.querySelector('#storyObjective').textContent=storyChapters[storyIndex][0];storyHUD.querySelector('#storyPower').textContent='X · Core boost';const f={easy:.78,normal:.95,hard:1.08}[storyDifficulty]||.95;cars.forEach(c=>{if(c!==pl())c.skill=f});if(battle&&storyIndex===9){const boss=cars[1];if(boss){boss.tag='Baldman';boss.hp=100;boss.plasma=2;boss.skill=f+.08}}}
let storyFoot=null;
const storyFilm=document.createElement('div');storyFilm.style.cssText='display:none;position:fixed;inset:0;z-index:9999;pointer-events:none;border-top:9vh solid #000;border-bottom:9vh solid #000;box-sizing:border-box;color:white;text-align:center;padding-top:65vh;background:linear-gradient(transparent 55%,#000b);font:700 20px sans-serif;letter-spacing:2px';document.body.appendChild(storyFilm);
function storyCut(title,line,seconds=2.8){if(!storyFoot)return;storyFoot.cut=seconds;storyFilm.innerHTML='<strong>'+title+'</strong><p style="font-size:14px">'+line+'</p>';storyFilm.style.display='block';resetKeys()}
function storyFootClear(){if(!storyFoot)return;for(const e of storyFoot.enemies)releaseModel(e.model);for(const g of storyFoot.gates){S.remove(g);g.geometry.dispose();g.material.dispose()}storyFoot=null;storyFilm.style.display='none';storyHUD.style.display='none';storyHUD.querySelector('#storyPower').onclick=storyPower;storyExtra.style.display='none'}
const storyExtra=document.createElement('div');storyExtra.style.cssText='display:none;position:fixed;right:12px;top:25%;z-index:25;gap:5px;flex-direction:column';document.body.appendChild(storyExtra);
for(const [label,fn] of [['G · Flight',()=>storyFly()],['H · Energy blast',()=>storyFootAttack(true)],['V · Shield',()=>storyShield()],['X · Super mode',()=>storyUltimate()]]){const b=document.createElement('button');b.textContent=label;b.style.cssText='padding:9px;background:#15243c;color:white;border:1px solid #57b7ed;border-radius:6px';b.onclick=fn;storyExtra.appendChild(b)}
function storyFly(){if(!storyFoot||roam.id!==0)return;storyFoot.fly=!storyFoot.fly;toast(storyFoot.fly?'FLIGHT · W/S move, Space ascend, C descend':'Landing')}
function storyShield(){if(storyFoot&&storyFoot.energy>=15){storyFoot.energy-=15;roam.guard=4;toast('Energy shield')}}
function storyUltimate(){if(!storyFoot||storyFoot.energy<100)return;storyFoot.energy=0;roam.ult=12;roam.guard=12;storyFoot.fly=roam.id===0;storyCut('XION ASCENSION','The Core has reached full power.',1.7)}
function storyFootStart(){storyScore=0;storyEnergy=0;const boss=storyIndex===9,training=storyIndex===2,intel=storyIndex===4;storyFoot={hp:100,cd:0,energy:training?100:45,enemies:[],gates:[],boss,training,intel,fly:false,cut:0,phase:1,elapsed:0,combo:0,anim:0,kind:'idle',shake:0,stamina:100,arena:roam.pos.clone()};const f=storyFoot;const count=training?0:boss?1:intel?2:storyIndex===7?1:storyIndex===8?6:5;
for(let i=0;i<count;i++){const model=makeWalker(2,boss||storyIndex===7);model.g.position.copy(roam.pos).addScaledVector(T[roam.idx],7+i*3).addScaledVector(Nm[roam.idx],(i%3-1)*2);if(boss)model.g.scale.setScalar(1.35);S.add(model.g);f.enemies.push({model,hp:boss?360:storyIndex===7?180:65,cd:1+i*.2,charge:0})}
if(training||intel){for(let i=0;i<3;i++){const g=new THREE.Mesh(new THREE.TorusGeometry(training?2.5:1,.14,12,32),new THREE.MeshBasicMaterial({color:training?0x55eaff:0xffc052}));const k=(roam.idx+5+i*6)%N;g.position.copy(P[k]).setY(training?4+i*3:1);g.rotation.y=HD[k];S.add(g);f.gates.push(g)}}
if(!training&&!intel){for(const c of cars){c.m.g.visible=false;c.m.contact.visible=false}roam.traffic=[];roam.park=[]}storyHUD.style.display='block';storyExtra.style.display='flex';storyHUD.querySelector('#storyObjective').textContent=boss?'DEFEAT BALDMAN':training?'FLY THROUGH ENERGY GATES':intel?'RECOVER INTELLIGENCE':storyIndex===8?'DEFEND NEON METRO':'DEFEAT ENEMIES';storyHUD.querySelector('#storyPower').textContent='F · Strike';storyHUD.querySelector('#storyPower').onclick=()=>storyFootAttack();storyHUD.querySelector('#storyPower').disabled=false;storyCut(storyChapters[storyIndex][0],storyChapters[storyIndex][4]);}
function storyFootAttack(ranged=false){const f=storyFoot;if(!f||f.cd>0||f.cut>0)return;if(ranged&&f.energy<12&&!roam.ult)return;if(ranged&&!roam.ult)f.energy-=12;if(f.stamina<10)return;f.stamina-=ranged?12:10;f.combo=(f.combo+1)%3;f.kind=ranged?'blast':f.combo===0?'kick':'punch';f.anim=ranged?.65:.42;f.cd=f.anim;roam.avatar.combat={kind:f.kind,p:0,side:f.combo%2};const range=ranged?45:roam.id===2?9:5;let hit=false;const origin=roam.pos.clone().setY(roam.y+1);for(const e of f.enemies){if(e.hp<=0||e.model.g.position.distanceTo(origin)>range)continue;e.hp-=roam.ult?65:ranged?42:f.kind==='kick'?38:roam.id===2?35:25;e.hit=.4;f.shake=.25;const knock=e.model.g.position.clone().sub(roam.pos);knock.y=0;if(knock.lengthSq()>.01)e.model.g.position.addScaledVector(knock.normalize(),ranged?2.5:1.1);hit=true;const p=e.model.g.position;for(let j=0;j<18;j++)emit(p.x,p.y+1,p.z,rnd(6),Math.random()*4,rnd(6),ranged?0x39ddff:0xffa24c,.35,.4,.4,true);if(ranged){const v=p.clone().sub(origin);for(let j=0;j<15;j++){const q=origin.clone().addScaledVector(v,j/15);emit(q.x,q.y,q.z,0,0,0,0x45cfff,.35,.2,.1,true)}}if(e.hp<=0)e.model.g.visible=false}if(hit){storyScore+=100;f.energy=Math.min(100,f.energy+18)}}
function storyFootTick(dt){const f=storyFoot,a=roam;if(document.hidden)return true;if(f.cut>0){f.cut-=dt;const e=f.enemies.find(e=>e.hp>0);const target=e?e.model.g.position:a.pos;const t=performance.now()*.001;C.position.set(target.x+Math.sin(t)*6,target.y+2.6,target.z+Math.cos(t)*6);C.lookAt(target.x,target.y+1,target.z);sky.position.copy(C.position);R.render(S,C);if(f.cut<=0)storyFilm.style.display='none';return true}f.elapsed+=dt;f.cd=Math.max(0,f.cd-dt);f.stamina=Math.min(100,f.stamina+dt*17);f.shake=Math.max(0,f.shake-dt);f.anim=Math.max(0,f.anim-dt);a.avatar.combat={kind:f.anim?f.kind:'idle',p:1-f.anim/(f.kind==='blast'?.65:.42),side:f.combo%2};f.energy=Math.min(100,f.energy+dt*3);
for(const g of f.gates){if(!g.visible)continue;g.rotation.z+=dt;const p=a.pos.clone().setY(a.y+1);if(p.distanceTo(g.position)<(f.training?3:2.5)){g.visible=false;storyScore+=250;f.energy=Math.min(100,f.energy+30);toast('Objective collected')}}
for(const e of f.enemies){if(e.hp<=0)continue;const p=e.model.g.position,d=a.pos.clone().setY(f.boss?a.y:0).sub(p),dist=d.length();e.cd-=dt;e.hit=Math.max(0,(e.hit||0)-dt);e.model.combat={kind:e.hit?'hit':e.cd<.45?'punch':'idle',p:e.hit?1-e.hit/.4:Math.max(0,1-e.cd/.45),side:0};if(f.boss){const phase=e.hp<=120?3:e.hp<=240?2:1;if(phase>f.phase){f.phase=phase;storyCut(phase===2?'BALDMAN · DARK ASCENSION':'FINAL COLLISION',phase===2?'You cannot escape my power.':'Faiz, unleash everything!',2.4);return true}}if(dist>2){p.addScaledVector(d.normalize(),Math.min(dist-2,dt*(f.boss?3.5+f.phase*2:2.8)));e.model.g.rotation.y=Math.atan2(d.x,d.z)}if(e.cd<=0&&dist<(f.boss&&f.phase>1?18:2.8)){e.cd=f.boss?2.1:1.1;if(!a.guard&&!a.ult&&f.kind!=='dodge'){f.shake=.35;f.kind='hit';f.anim=.42;f.hp-=({easy:5,normal:9,hard:14}[storyDifficulty]||9)*(f.boss?1+f.phase*.35:1)}for(let j=0;j<12;j++)emit(a.pos.x,a.y+1,a.pos.z,rnd(4),rnd(4),rnd(4),0xff3248,.4,.3,.2,true)}e.model.pose(a.time*9,dist>2?3:0,0,false,f.boss,false)}
const left=f.enemies.filter(e=>e.hp>0).length,gates=f.gates.filter(g=>g.visible).length;storyHUD.querySelector('#storyPoints').textContent='HP '+Math.max(0,Math.ceil(f.hp))+' · STA '+Math.floor(f.stamina)+' · Core '+Math.floor(f.energy)+'% · '+(f.gates.length?'Targets '+gates:'Enemies '+left)+(f.boss?' · Boss '+Math.max(0,f.enemies[0].hp):'');storyHUD.querySelector('#storyMeter').value=f.energy;
if((left||gates)&&f.hp>0)return false;const won=!left&&!gates;storyFootClear();storyActive=false;leaveWorld();storyActive=true;storyResult(won);storyExit();storyMenu();toast(won?'MISSION COMPLETE':'MISSION FAILED');return true}
function storyExit(){storyFootClear();storyActive=false;storyHUD.style.display='none';if(storyPrevious){$('modePick').value=storyPrevious.mode;$('modePick').onchange();LAPS=storyPrevious.laps;storyPrevious=null}}
const storyAgain=$('again').onclick;$('again').onclick=()=>{const was=storyActive;storyAgain();if(was){storyExit();storyMenu()}};
const storyQuit=$('quit').onclick;$('quit').onclick=()=>{const was=storyActive;storyQuit();if(was){storyExit();storyMenu()}};
addEventListener('keydown',e=>{if(storyDialog.open||$('preferences').open)return;if(roam||choosing){walkKey(e);return}if(garageOpen){if(e.code==='Escape')exitGarage(false);return}if(introOn){if(!e.repeat)endIntro();e.preventDefault();return}if(e.target.matches&&e.target.matches('input,textarea,select'))return;if(mode==='menu'&&e.target.matches?.('button,summary,a')&&e.code==='Enter')return;if(e.code==='Enter'&&e.target===$('openGarage'))return;
if((e.code=='Escape'||e.code=='KeyP')&&!e.repeat){setPause(!paused);return}
if(paused||battle?.done)return;if(storyActive&&e.code==='KeyX'&&!e.repeat){storyPower();return}if(battle?.cut&&['KeyR','KeyC'].includes(e.code))return;keys[e.code]=1;if(e.code=='KeyM')$('snb').click();if(e.code=='KeyC'&&!e.repeat)nextView();if(e.code==='KeyV'&&cruising&&!e.repeat)drive.toggle();
if(e.code=='KeyR'&&mode=='race'&&!pl().fall){if(cruising)drive.reset(pl());else placeAt(pl(),pl().idx,0)};
if(mode=='menu'&&!net&&MP.classList.contains('hide')){if(e.code=='ArrowLeft')show((sel+CARS.length-1)%CARS.length);if(e.code=='ArrowRight')show((sel+1)%CARS.length);if(e.code=='Enter')$({race:'go',chill:'go',world:'openWorld',wifi:'wifiBtn'}[selectedMode]).click()}
if(e.code=='Space')e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=0);
let SF,sndNoise,last={n:0,g:0,v:0,fin:0,hit:0};
function audio(){if(AC){AC.resume();return}AC=new(window.AudioContext||window.webkitAudioContext)();
 const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);gn=AC.createGain();gn.gain.value=0;gn.connect(comp);
 sndNoise=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const n=sndNoise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
 const gain=(v,to=gn)=>{const g=AC.createGain();g.gain.value=v;g.connect(to);return g},filt=(type,f,q,to)=>{const x=AC.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(to);return x};
 const osc_=(type,to)=>{const o=AC.createOscillator();o.type=type;o.connect(to);o.start();return o},loop=to=>{const x=AC.createBufferSource();x.buffer=sndNoise;x.loop=true;x.connect(to);x.start()};
 const eg=gain(0),lp=filt('lowpass',900,2,eg),ws=AC.createWaveShaper(),cur=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;cur[i]=Math.tanh(3*x)}ws.curve=cur;ws.connect(lp);
 const mix=gain(.5,ws),eng=[['sawtooth',1],['square',.5],['sawtooth',1.505],['triangle',.25]].map(([t,m])=>[osc_(t,mix),m]);
 const wg=gain(0);loop(filt('lowpass',600,.5,wg));const tg=gain(0);loop(filt('bandpass',1300,7,tg));const cg=gain(0);loop(filt('bandpass',750,.7,cg));
 const bg=gain(0),turbo=osc_('sine',bg),pan=AC.createStereoPanner?AC.createStereoPanner():AC.createGain();pan.connect(gn);const rg=gain(0,pan),rival=osc_('sawtooth',filt('lowpass',700,1,rg));
 SF={eg,lp,eng,wg,tg,cg,bg,turbo,rg,rival,pan}}
const to=(param,v,t=.05)=>param.setTargetAtTime(v,AC.currentTime,t);
function tone(f,dur,type='square',vol=.2,delay=0){const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+delay;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(gn);o.start(t);o.stop(t+dur)}
function burst(f,dur,vol,delay=0,type='lowpass'){const x=AC.createBufferSource(),q=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime+delay;x.buffer=sndNoise;q.type=type;q.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.3,dur*.2));g.gain.exponentialRampToValueAtTime(.001,t+dur);x.connect(q);q.connect(g);g.connect(gn);x.start(t);x.stop(t+dur)}
function snd(p,pu,sp,fr,gi){if(!SF)return;to(gn.gain,muted?0:cruising?.4:.8);
 const rev=mode=='count'?(pu.thr?.7+Math.random()*.15:.08):fr,f=48+rev*130+(mode=='count'?0:gi*9);
 SF.eng.forEach(([o,m])=>to(o.frequency,f*m,.03));to(SF.lp.frequency,500+rev*1800+(pu.thr?900:0));to(SF.eg.gain,.14+(pu.thr?.12:0));
 to(SF.wg.gain,Math.min(.5,sp*sp/14000),.2);to(SF.tg.gain,(sp>10&&pu.hb)||(sp>28&&Math.abs(p.st)>.7)?.22:0);
 to(SF.turbo.frequency,1400+rev*2600,.15);to(SF.bg.gain,pu.thr?.012+rev*.02:0,.2);
 const near=Math.min(...stands.map(q=>q.position.distanceTo(p.pos)));to(SF.cg.gain,cruising?0:.04+.4*clamp(1-near/70,0,1),.4);
 const o=cruising?drive.nearest:cars.filter(c=>c!==p).reduce((a,b)=>a.pos.distanceTo(p.pos)<b.pos.distanceTo(p.pos)?a:b),dx=o.pos.x-p.pos.x,dz=o.pos.z-p.pos.z,d=Math.hypot(dx,dz);
 to(SF.rg.gain,.16*clamp(1-d/45,0,1),.1);to(SF.rival.frequency,60+Math.abs(o.v)%14*9+Math.abs(o.v),.05);if(SF.pan.pan)to(SF.pan.pan,clamp((dz*Math.sin(p.h)-dx*Math.cos(p.h))/15,-1,1));
 if(mode=='count'&&lastN!=last.n)tone(440,.25,'square',.25);if(mode=='race'&&last.n>0){tone(880,.7,'square',.3);burst(900,3,.5,0,'bandpass')}last.n=mode=='count'?lastN:0;
 if(mode=='race'&&gi!=last.g){burst(gi>last.g?300:600,.16,.6);last.g=gi}
 if(!cruising&&mode=='race'&&last.v-sp>2.5&&AC.currentTime-last.hit>.5){burst(220,.35,1);tone(70,.3,'sine',.6);last.hit=AC.currentTime}last.v=sp;
 if(p.fin&&!last.fin){[523,659,784,1047].forEach((n,i)=>tone(n,i<3?.2:.9,'triangle',.35,i*.16));burst(1000,5,.8,0,'bandpass')}last.fin=p.fin}
addEventListener('visibilitychange',()=>{if(AC)document.hidden||(paused&&!net)?AC.suspend():AC.resume()});
// effects
const dot=cv(64,64,x=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
const fx=[];let fi=0;for(let i=0;i<220;i++){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,transparent:true,depthWrite:false}));q.visible=false;S.add(q);fx.push({s:q,v:new THREE.Vector3(),t:0})}
function emit(x,y,z,vx,vy,vz,color,size,life,grow,glow,g=0){const q=fx[fi=(fi+1)%fx.length];q.s.position.set(x,y,z);q.v.set(vx,vy,vz);q.t=q.life=life;q.size=size;q.grow=grow;q.g=g;q.a=glow?1:.45;const m=q.s.material;m.color.set(color);m.blending=glow?THREE.AdditiveBlending:THREE.NormalBlending;q.s.visible=true}
const rnd=a=>(Math.random()-.5)*a;
function sparks(x,z,y=0){for(let i=0;i<9;i++)emit(x,y+.6,z,rnd(12),Math.random()*7,rnd(12),i%2?0xffd36a:0xff7a2a,.28,.45,0,true,18)}
const marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.3,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.5,depthWrite:false}),1600);marks.count=0;marks.frustumCulled=false;S.add(marks);
let mi=0;const md=new THREE.Object3D();
const exhaustPoint=new THREE.Vector3();
function effects(c,mh,dt){const sn=Math.sin(c.h),cs=Math.cos(c.h),bike=c.d.type==='bike',back=bike?c.m.wh[1].pv.position.z:-c.d.L*.31;
 for(const side of(bike?[0]:[-1,1])){const o=side*(c.d.w/2-.13),x=c.pos.x+sn*back+cs*o,z=c.pos.z+cs*back-sn*o;
  if(c.dr){md.position.set(x,c.pos.y+.055,z);md.rotation.y=mh;md.scale.z=c.v*dt+.15;md.updateMatrix();marks.setMatrixAt(mi,md.matrix);mi=(mi+1)%1600;marks.count=Math.min(1600,marks.count+1);marks.instanceMatrix.needsUpdate=true;
   if(Math.random()<dt*25)emit(x,c.pos.y+.35,z,rnd(2),1.2,rnd(2),0xd9d2cc,.8,.9,3,false)}
  if(c.nit&&bike){
   for(const outlet of c.m.outlets){
    const point=exhaustPoint.copy(outlet).applyQuaternion(c.m.g.quaternion).add(c.pos);
    emit(point.x,point.y,point.z,sn*c.v*.8,0,cs*c.v*.8,Math.random()<.5?0x3aa0ff:0x9ae0ff,.44,.12,-2,true)
   }
  }else if(c.nit){const b=-c.d.L/2-.3,n=side*.26;emit(c.pos.x+sn*b+cs*n,c.pos.y+.5,c.pos.z+cs*b-sn*n,sn*c.v*.8,0,cs*c.v*.8,Math.random()<.5?0x3aa0ff:0x9ae0ff,.55,.12,-2,true)}}}
function tickFx(dt){for(const q of fx)if(q.t>0){q.t-=dt;if(q.t<=0){q.s.visible=false;continue}q.v.y-=q.g*dt;q.s.position.addScaledVector(q.v,dt);q.s.scale.setScalar(Math.max(.05,q.size+q.grow*(q.life-q.t)));q.s.material.opacity=q.a*q.t/q.life}}
const sl2=$('lines'),lx=sl2.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let hadLines=false;
function speedLines(k){
 const w=innerWidth,h=innerHeight;
 if(calm||k<=0){if(hadLines)lx.clearRect(0,0,w,h);hadLines=false;return}
 if(sl2.width!==w||sl2.height!==h){sl2.width=w;sl2.height=h}else lx.clearRect(0,0,w,h);
 hadLines=true;lx.strokeStyle=`rgba(255,240,225,${.35*k})`;lx.lineWidth=2;const R0=Math.hypot(w,h)/2;
 for(let i=0;i<50*k;i++){const a=Math.random()*6.283,a0=R0*(.55+Math.random()*.3),a1=a0+40+120*k;lx.beginPath();lx.moveTo(w/2+Math.cos(a)*a0,h/2+Math.sin(a)*a0);lx.lineTo(w/2+Math.cos(a)*a1,h/2+Math.sin(a)*a1);lx.stroke()}}
// username and pause
let paused=false,user='';
try{user=localStorage.getItem('xionName')||''}catch(e){}
$('uname').value=user;$('driverName').textContent=user||'Player';
$('uname').oninput=()=>{user=$('uname').value.trim();$('driverName').textContent=user||'Player';try{localStorage.setItem('xionName',user)}catch(e){}};
const who=()=>user||'Player';
function setPause(on){if(on&&mode!='race'&&mode!='count')return;paused=on;clearTouch();$('cruise').classList.toggle('hide',on||!cruising);for(const k in keys)keys[k]=0;$('pause').classList.toggle('hide',!on);$('pn').textContent=net?'The race keeps running for everyone.':who()+', take a break.';$('pause').querySelector('h1').textContent=net?'Menu':'Paused';$('rst').classList.toggle('hide',!!net);$('quit').textContent=net?'Leave room':'Main menu';if(AC&&!net)on?AC.suspend():AC.resume();if(on)$('res').focus();else document.activeElement.blur()}
function toMenu(){if(cruising){drive.stop();cruising=false;document.body.classList.remove('chilling')}clearBattle();setPause(false);mode='menu';$('touchControls').classList.add('hide');$('hud').classList.add('hide');$('end').classList.add('hide');$('menu').classList.remove('hide');show(sel)}
$('pb').onclick=()=>{$('pb').blur();setPause(!paused)};
$('res').onclick=()=>setPause(false);
$('rst').onclick=()=>{setPause(false);$('cd').textContent='';startRace()};
$('snb').onclick=()=>{muted=!muted;$('snb').textContent='Sound: '+(muted?'off':'on')};
$('quit').onclick=()=>net?leaveRoom():toMenu();
addEventListener('visibilitychange',()=>{if(document.hidden&&!net)setPause(true)});
// physics
function step(c,u,dt){const d=c.d,e=!c.inCity&&Math.abs(c.lat)>(c.shortcut?5.2:W/2+1.2);
 if(!c.inCity&&c.v>1)c.v-=9.81*grade[c.idx]*Math.cos(c.h-HD[c.idx])*dt;
 if(c.shortcut&&MAP_ID==='desert')c.v*=1-.12*dt;
if(u.thr>0)c.v+=d.acc*u.thr*(1-Math.pow(Math.max(c.v,0)/d.max,2))*dt*(c.inCity?.59:1.5);
if(u.brk>0)c.v-=(c.v>0?55*(c.braking||1):14)*u.brk*dt;
c.v-=c.v*.1*dt+(e?c.v*.9*dt:0);c.dr=!!u.hb&&Math.abs(u.steer)>.3&&c.v>12&&!e;
if(u.hb)c.v-=c.v*(c.dr?.14:.5)*dt;
c.nit=!!u.nit&&c.n>0&&c.v>0;
if(c.nit){c.v+=24*(c.boost||1)*dt;c.n=Math.max(0,c.n-.4*dt)}
if(c.dr)c.n=Math.min(1,c.n+.34*dt);else if(c.ai)c.n=Math.min(1,c.n+.05*dt);
c.slip+=((c.dr?u.steer*.45:0)-c.slip)*Math.min(1,dt*(c.dr?4:6));
c.v=clamp(c.v,-14,d.max+20);
const rate=u.steer*d.hand*(u.hb?2.1:1.55)*clamp(Math.abs(c.v)/10,0,1)/(1+Math.abs(c.v)/40);c.h+=rate*dt*Math.sign(c.v||1);
if(c.inCity){
 const cap=c.nit?62:37;
 if(c.v>cap)c.v-=(c.v-cap)*Math.min(1,dt*12)
}
const mh=c.h-c.slip;c.pos.x+=Math.sin(mh)*c.v*dt;c.pos.z+=Math.cos(mh)*c.v*dt;
effects(c,mh,dt);
if(c.inCity)roam.city.constrain(c);
else{
const bi=routeProjection(c);
const pi=c.idx;c.idx=bi;if(pi>N*.8&&bi<N*.2)c.lap++;else if(pi<N*.2&&bi>N*.8)c.lap--;c.prog=c.lap*N+bi;
const middle=c.shortcut?cut[bi-fork]:P[bi],normal=c.shortcut?cutNormals[bi-fork]:Nm[bi];
c.lat=(c.pos.x-middle.x)*normal.x+(c.pos.z-middle.z)*normal.z;
const lim=c.shortcut?5.05:W/2+2.7;
if(Math.abs(c.lat)>lim){
 const s=Math.sign(c.lat),x=c.lat-s*lim;c.pos.addScaledVector(normal,-x);c.lat=s*lim;
 if(Math.abs(c.v)>8&&Math.random()<dt*30)sparks(c.pos.x,c.pos.z,c.pos.y);
 c.v*=1-dt*2.5;c.h+=wrap((c.shortcut?Math.atan2(normal.z,-normal.x):HD[bi])-c.h)*dt*3
}
c.pos.y=onDeck(c.pos,bi);
if(bi>=jumpStart&&bi<jumpStart+3&&MAP_ID==='desert'){
 if(!c.air){c.v=Math.max(34,c.v);c.air={speed:c.v}}
 const distance=SP*3,t=clamp(((bi-jumpStart)*SP+c.pos.clone().sub(P[bi]).dot(T[bi]))/distance,0,1);
 c.pos.y=2.1+(distance*.14+4.905*(distance/c.air.speed)**2)*t*(1-t);
 c.v=c.air.speed
}else c.air=null;
}
c.roll+=(-u.steer*clamp(c.v/45,0,1)*(d.type==='bike'?.48:.05)-c.roll)*dt*6;c.pit+=((u.brk-u.thr)*.012*clamp(c.v/30,0,1)-c.pit)*dt*5;
for(const w of c.m.wh){w.sp.rotation.x+=c.v*dt/(w.r||.36);if(w.f)w.pv.rotation.y=u.steer*(d.type==='bike'?.18:.45)}
c.m.tail.emissiveIntensity=u.brk>0?5:1;sync(c)}
// Plan braking in metres instead of a fixed number of samples.
const pace=P.map((p,i)=>{
 const r=4*SP/Math.max(.001,T[(i+2)%N].distanceTo(T[(i+N-2)%N]));
 return clamp(Math.sqrt(20*r),15,110)
});
for(let i=N*2-1;i>=0;i--)pace[i%N]=Math.min(pace[i%N],Math.sqrt(pace[(i+1)%N]**2+69*SP));
const cutSP=cutCurve.getLength()/(merge-fork);
function ai(c){
 const takeCut=c.shortcut||(c.i+c.lap)%3===1;
 const nearCut=takeCut&&c.idx>=fork-22&&c.idx<merge;
 const dist=(nearCut?7:10)+Math.abs(c.v)*.34;
 let ti=(c.idx+Math.max(3,Math.round(dist/SP)))%N;
 if(nearCut){
  const before=Math.max(0,fork-c.idx)*SP;
  if(dist>before){
   const begin=Math.max(c.idx,fork),advance=(dist-before)/cutSP;
   ti=Math.round(begin+advance);
   if(ti>merge)ti=merge+Math.round((ti-merge)*cutSP/SP)
  }
 }
 const shortTarget=nearCut&&cut[ti-fork];
 const target=shortTarget||P[ti].clone().addScaledVector(Nm[ti],c.lane*.7);
 const df=wrap(Math.atan2(target.x-c.pos.x,target.z-c.pos.z)-c.h);
 const entry=MAP_ID==='sunset'||MAP_ID==='fortress'?18:MAP_ID==='coast'||MAP_ID==='desert'?36:23;
 const limit=nearCut?Math.sqrt(entry**2+55*Math.max(0,(fork-c.idx-1)*SP,Math.min(c.idx-fork-7,merge-c.idx-8)*cutSP)):120;
 const ta=Math.min(c.d.max,pace[c.idx],limit)*c.skill;
 return{thr:c.v<ta?1:0,brk:c.v>ta+2?.88:0,steer:clamp(df*2.65,-1,1),hb:0,nit:!nearCut&&c.n>.45&&pace[c.idx]>c.d.max+5&&Math.abs(df)<.1}
}
function ranking(){return[...cars].sort((a,b)=>(a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog))}
const mm=$('map').getContext('2d'),mb=document.createElement('canvas');mb.width=mb.height=300;
{const x=mb.getContext('2d');x.strokeStyle='rgba(255,243,230,.85)';x.lineWidth=7;x.lineJoin='round';x.beginPath();P.forEach((p,i)=>{const[a,b]=mp(p);i?x.lineTo(a,b):x.moveTo(a,b)});x.closePath();x.stroke()}
function mp(p){return future?[150+p.x*.332,121+p.z*.332]:[146+p.x*.36,110+p.z*.36]}
function drawCut(ctx,project){
 ctx.beginPath();cut.forEach((p,i)=>{const [x,y]=project(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
 ctx.lineWidth=4;ctx.strokeStyle='#ffbc38';ctx.stroke()
}
drawCut(mb.getContext('2d'),mp);
// loop

// Ultra visual layer: batched roadside details and optional local weather.
const visualModes=['clear','rain','mist'];let visualWeather=0;
try{visualWeather=Math.max(0,visualModes.indexOf(localStorage.getItem('xion.weather')))}catch{}
if(['metro','fortress','sunset'].includes(MAP_ID)){
 const rng=mulb(781),metro=MAP_ID==='metro';
 // Towers: PBR curtain wall and masonry with set-backs, crowns and roof plant, merged into a handful of draw calls.
 const XM=window.XionMat,asn=Math.min(mobileMode?4:16,R.capabilities.getMaxAnisotropy()),tsz=low?256:mobileMode?384:768,glowK=metro?1.3:MAP_ID==='sunset'?.53:.23;
 const pbr=(set,o)=>new THREE.MeshStandardMaterial(Object.assign({map:set.albedo,normalMap:set.normal,roughnessMap:set.orm,metalnessMap:set.orm,roughness:1,metalness:1,envMapIntensity:1.15,vertexColors:true,emissive:0xffffff,emissiveMap:set.emissive,emissiveIntensity:glowK},o));
 const cset=XM.concreteSet(THREE,tsz,asn),rset=XM.roofSet(THREE,mobileMode?256:512,asn);
 const louver=cv(128,128,(x,w,h)=>{x.fillStyle='#1d2127';x.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){x.fillStyle='#4a525c';x.fillRect(0,y,w,3);x.fillStyle='#07090b';x.fillRect(0,y+5,w,3)}});
 const mats={
  g0:pbr(XM.glassSet(THREE,0,tsz,asn)),g1:pbr(XM.glassSet(THREE,1,tsz,asn)),g2:pbr(XM.glassSet(THREE,2,tsz,asn)),
  s0:pbr(XM.stoneSet(THREE,0,tsz,asn)),s1:pbr(XM.stoneSet(THREE,1,tsz,asn)),
  conc:new THREE.MeshStandardMaterial({map:cset.albedo,normalMap:cset.normal,roughnessMap:cset.orm,roughness:1,metalness:0,vertexColors:true,envMapIntensity:.5}),
  roof:new THREE.MeshStandardMaterial({map:rset.albedo,normalMap:rset.normal,roughness:.92,metalness:0,vertexColors:true,envMapIntensity:.3}),
  trim:new THREE.MeshStandardMaterial({color:0xffffff,metalness:.75,roughness:.38,vertexColors:true,envMapIntensity:1.1}),
  dark:new THREE.MeshStandardMaterial({color:0xffffff,metalness:.9,roughness:.06,vertexColors:true,envMapIntensity:1.4}),
  louv:new THREE.MeshStandardMaterial({map:louver,metalness:.5,roughness:.55,vertexColors:true}),
  beacon:new THREE.MeshBasicMaterial({color:0xff3b25,toneMapped:false})
 };
 const TILE={g0:[6,7.2],g1:[6,7.2],g2:[6,7.2],s0:[6,7.2],s1:[6,7.2],louv:[2,2]};
 const ub=new THREE.BoxGeometry(1,1,1),UP=ub.attributes.position.array,UN=ub.attributes.normal.array,UI=ub.index.array,buckets={};
 // Box in the building's own frame. Textures map at metre scale and v follows height, so floor lines meet at every step.
 function addBox(key,b,w,h,d,cx,cy,cz,tint){
  const bk=buckets[key]||(buckets[key]={p:[],n:[],u:[],c:[],i:[]}),tw=(TILE[key]||[4,4])[0],th=(TILE[key]||[4,4])[1],base=bk.p.length/3,cs=Math.cos(b.yaw),sn=Math.sin(b.yaw);
  for(let k=0;k<24;k++){
   const nx=UN[k*3],ny=UN[k*3+1],nz=UN[k*3+2],lx=cx+UP[k*3]*w,ly=cy+UP[k*3+1]*h,lz=cz+UP[k*3+2]*d;
   let u,v;
   if(ny!==0){u=lx/tw;v=lz/th}else if(nx!==0){u=(nx>0?-lz:lz)/tw;v=ly/th}else{u=(nz>0?lx:-lx)/tw;v=ly/th}
   bk.p.push(b.x+lx*cs+lz*sn,ly,b.z-lx*sn+lz*cs);bk.n.push(nx*cs+nz*sn,ny,-nx*sn+nz*cs);bk.u.push(u,v);bk.c.push(tint[0],tint[1],tint[2])
  }
  for(let k=0;k<36;k++)bk.i.push(base+UI[k])
 }
 // Secondary city blocks behind the near facades. Keep sightlines open
 // between clusters and reject footprints that approach the racing line.
 if(metro||MAP_ID==='sunset'){
  const cityRng=mulb(6791),plots=[];
  for(let j=0;j<(mobileMode?120:240);j++){
   const k=cityRng()*N|0,side=cityRng()<.5?-1:1;
   const site=P[k].clone().addScaledVector(Nm[k],side*(88+cityRng()*235));
   const {x,z}=site;
   if(minD(x,z)<88||plots.some(p=>(p.x-x)**2+(p.z-z)**2<39**2))continue;
   plots.push(site);
   const b={x,z,yaw:Math.round(HD[k]*2)*.5},w=16+cityRng()*12,d=17+cityRng()*11;
   const high=Math.pow(cityRng(),2),h=3.6*Math.floor(5+high*(metro?39:24));
   const tint=.72+.26*cityRng(),skin=[tint,tint,tint],office='g'+(j%3);
   addBox(j%5===0?'s1':office,b,w,h,d,0,h*.5,0,skin);
   addBox('trim',b,w+.18,.61,d+.18,0,h,0,[.41,.45,.48]);
   const top=h*(j%3===0?.25:.09);
   addBox(j%3===0?office:'louv',b,w*.68,top,d*.69,w*.08,h+top*.5,0,skin);
   if(high>.63){
    addBox('trim',b,.5,10,.5,0,h+top+4.9,0,skin);
    addBox('beacon',b,.51,.65,.51,0,h+top+10,0,[1,1,1])
   }
  }
 }
 const ALU=[.86,.88,.92],CON=[.82,.82,.8],WHT=[1,1,1],BLK=[1,1,1];
 for(let k=0;k<N;k+=mobileMode?24:16)for(const side of [-1,1]){
  const h0=metro?30+rng()*65:MAP_ID==="sunset"?20+rng()*45:12+rng()*24,w=10+rng()*7,d=9+rng()*7,pos=P[k].clone().addScaledVector(Nm[k],side*(MAP_ID==="sunset"?44+rng()*18:30+rng()*13));if(minD(pos.x,pos.z)<25)continue;
  buildingZones.push({pos:pos.clone(),radius:Math.max(w,d)});
  const f=Math.floor(rng()*4),b={yaw:HD[k]+Math.PI/2,x:pos.x,z:pos.z},fl=Math.max(3,Math.round(h0/3.6)),H=fl*3.6;
  const glassy=rng()<.62,shaft=glassy?'g'+(f%3):'s'+(f%2),pk='s'+((f+1)%2),tv=.88+rng()*.14,tint=[tv,tv,tv*(.97+rng()*.05)];
  // podium with cornice, canopy and glazed entrance
  const ph=H>70?10.8:H>30?7.2:3.6,pw=w*1.16,pd=d*1.15;
  addBox(pk,b,pw,ph,pd,0,ph/2,0,tint);addBox('trim',b,pw*1.04,.5,pd*1.04,0,ph+.25,0,ALU);
  addBox('dark',b,pw*.5,3,.14,0,1.5,pd/2+.05,BLK);addBox('trim',b,pw*.56,.24,1.8,0,3.5,pd/2+.9,ALU);
  for(const sx of [-1,1])addBox('trim',b,.22,3.4,.22,sx*pw*.26,1.7,pd/2+1.65,ALU);
  // shaft in one to three set-back tiers
  let y=ph,bw=w*.83,bd=d*.84,ox=-w*.07,oz=-d*.05,rem=fl-Math.round(ph/3.6);const sh=rem*3.6,tiers=sh>50?3:sh>26?2:1;
  for(let t=0;t<tiers;t++){
   const fl2=t===tiers-1?rem:Math.max(2,Math.round(rem*(t?.5:.55))),th=fl2*3.6;rem-=fl2;
   addBox(shaft,b,bw,th,bd,ox,y+th/2,oz,tint);
   if(glassy)for(const sx of [-1,1])for(const sz of [-1,1])addBox('trim',b,.7,th,.7,ox+sx*(bw/2-.05),y+th/2,oz+sz*(bd/2-.05),ALU);
   if(th>28)addBox('louv',b,bw+.2,3.6,bd+.2,ox,y+3.6*Math.floor(fl2/2)+1.8,oz,WHT);
   addBox('trim',b,bw+.4,.45,bd+.4,ox,y+th+.225,oz,ALU);
   const roofY=y+th+.45;
   addBox('roof',b,bw-.2,.2,bd-.2,ox,roofY+.1,oz,WHT);
   addBox('conc',b,bw+.2,1,.3,ox,roofY+.5,oz+bd/2-.15,CON);addBox('conc',b,bw+.2,1,.3,ox,roofY+.5,oz-bd/2+.15,CON);
   addBox('conc',b,.3,1,bd-.4,ox+bw/2-.15,roofY+.5,oz,CON);addBox('conc',b,.3,1,bd-.4,ox-bw/2+.15,roofY+.5,oz,CON);
   if(t===tiers-1){
    const ry=roofY+.2;
    addBox('conc',b,bw*.44,3.6,bd*.42,ox-bw*.12,ry+1.8,oz-bd*.1,CON);addBox('trim',b,bw*.46,.25,bd*.44,ox-bw*.12,ry+3.72,oz-bd*.1,ALU);
    const units=3+Math.floor(rng()*4);
    for(let q=0;q<units;q++)addBox('trim',b,1.8+rng()*1.6,1+rng()*.9,1.6+rng()*1.4,ox+bw*(.18+rng()*.26),ry+.6,oz+(rng()-.5)*bd*.7,ALU);
    if(H>45){const mh=6+rng()*14;addBox('trim',b,.22,mh,.22,ox-bw*.12,ry+3.85+mh/2,oz-bd*.1,ALU);addBox('beacon',b,.5,.5,.5,ox-bw*.12,ry+3.85+mh+.25,oz-bd*.1,WHT)}
   }
   y+=th;bw*=.74;bd*=.76;ox+=(rng()-.5)*w*.1
  }
 }
 for(const key in buckets){
  const bk=buckets[key],g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(bk.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(bk.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(bk.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(bk.c,3));
  g.setIndex(bk.p.length/3>65535?new THREE.Uint32BufferAttribute(bk.i,1):new THREE.Uint16BufferAttribute(bk.i,1));
  const m=new THREE.Mesh(g,mats[key]);m.castShadow=true;m.receiveShadow=true;S.add(m)
 }
}
if(future){
 cityScene=buildAuroraBay();
 for(const t of towers)t.g.visible=false
}
const woodland=window.createWoodland?.({scene:S,camera:C,map:MAP_ID,phone:mobileMode,ultra,low,route:P,normals:Nm,
 shortcutDistance:cutDist,stands,towers,buildings:buildingZones,rocks:rockZones,seed:mulb,canvas:cv,reducedMotion:calm});
// Keep procedural trees when the standalone Wi-Fi host has no scenery folder.
if(!woodland){
function cv2(w,h,fn){const a=cv(w,h,x=>fn(x,0)),b=cv(w,h,x=>fn(x,1));b.encoding=THREE.LinearEncoding;for(const t of[a,b])t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return[a,b]}
// Realistic woodland: bark-textured trunks, leaf-card broadleaf crowns, whorled pines, shrubs.
function leafShape(x,cx,cy,len,wid,rot){x.save();x.translate(cx,cy);x.rotate(rot);x.beginPath();x.moveTo(0,0);x.bezierCurveTo(wid,-len*.2,wid*.9,-len*.7,0,-len);x.bezierCurveTo(-wid*.9,-len*.7,-wid,-len*.2,0,0);x.restore()}
const drawLeaf=(x,al)=>{const R=mulb(7);x.fillStyle=al?'#000':'#26351d';x.fillRect(0,0,256,256);const L=[];
 for(let i=0;i<320;i++){const a=R()*6.283,d=Math.sqrt(R())*98,cx=128+Math.cos(a)*d,cy=135+Math.sin(a)*d*.9;L.push([cx,cy,9+R()*9,2.8+R()*3,Math.atan2(cx-128,-(cy-250))+(R()-.5)*1.1,R()])}
 x.lineCap='round';for(const l of L.slice(0,16)){x.strokeStyle=al?'#fff':'#4a3523';x.lineWidth=al?3:2;x.beginPath();x.moveTo(128,252);x.lineTo(l[0],l[1]);x.stroke()}
 for(const l of L){leafShape(x,l[0],l[1],l[2],l[3],l[4]);
  if(al){x.fillStyle='#fff';x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke()}
  else{const hh=85+l[5]*25,ll=17+l[5]*14+(l[1]<130?5:0);x.fillStyle=`hsl(${hh},${23+l[5]*17}%,${ll}%)`;x.fill();x.strokeStyle='rgba(15,25,8,.55)';x.lineWidth=1;x.stroke();
   x.save();x.translate(l[0],l[1]);x.rotate(l[4]);x.strokeStyle=`hsla(${hh},40%,${ll+16}%,.6)`;x.lineWidth=1;x.beginPath();x.moveTo(0,-2);x.lineTo(0,-l[2]*.9);x.stroke();x.restore()}}};
const drawPine=(x,al)=>{const R=mulb(11);x.fillStyle=al?'#000':'#16240f';x.fillRect(0,0,128,256);x.lineCap='round';
 x.strokeStyle=al?'#fff':'#4b3a28';x.lineWidth=al?3.4:2.4;x.beginPath();x.moveTo(64,256);x.lineTo(64,6);x.stroke();
 for(let y=250;y>8;y-=2.6){const t=1-y/256,len=(30-t*14)*(.8+R()*.4)*(y<30?.5:1);for(const s of[-1,1]){const a=.95+R()*.35,ex=64+s*Math.sin(a)*len,ey=y-Math.cos(a)*len*.7;x.strokeStyle=al?'#fff':`hsl(${112+R()*22},${34+R()*12}%,${16+R()*14}%)`;x.lineWidth=al?2.6:1.5;x.beginPath();x.moveTo(64,y);x.lineTo(ex,ey);x.stroke()}}};
const [leafM,leafA]=cv2(512,512,(x,a)=>{x.scale(2,2);drawLeaf(x,a)}),[pineM,pineA]=cv2(128,256,drawPine);
const barkT=cv(256,512,(x,w,h)=>{const R=mulb(3);x.fillStyle='#6b5a4a';x.fillRect(0,0,w,h);
 for(let i=0;i<520;i++){const px=R()*w,v=R(),st=v<.55?`rgba(25,18,12,${.25+R()*.4})`:`rgba(150,130,108,${.12+R()*.25})`,lw=1+R()*3.5,seg=[];let y=R()*h*.2-30,xx=0;while(y<h+20){y+=14+R()*30;xx+=(R()-.5)*7;seg.push([xx,y])}
  for(const ox of[-w,0,w]){x.strokeStyle=st;x.lineWidth=lw;x.beginPath();x.moveTo(px+ox,seg[0][1]-20);for(const s of seg)x.lineTo(px+ox+s[0],s[1]);x.stroke()}}
 for(let i=0;i<2600;i++){const v=R()*255|0;x.fillStyle=`rgba(${v},${v},${v},.06)`;x.fillRect(R()*w,R()*h,2+R()*3,3+R()*9)}});barkT.repeat.set(2,3);
const trunkG=new THREE.CylinderGeometry(.085,.2,1,12,10);{const p=trunkG.attributes.position;for(let i=0;i<p.count;i++){const f=1+Math.max(0,-.28-p.getY(i))*1.8;p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}}
const TN=MAP_ID==='desert'?34:mobileMode?155:440,SN=MAP_ID==='desert'?80:mobileMode?110:235;
const barkM=new THREE.MeshStandardMaterial({map:barkT,bumpMap:barkT,bumpScale:.075,roughness:1});
const trI=new THREE.InstancedMesh(trunkG,barkM,TN),brI=new THREE.InstancedMesh(new THREE.CylinderGeometry(.03,.09,1,6,2).translate(0,.5,0),barkM,TN*5);
const leafI=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:leafM,alphaMap:leafA,alphaTest:.4,side:THREE.DoubleSide,roughness:.8,envMapIntensity:.35,emissive:0x050903,emissiveMap:leafM}),TN*72+SN*16);
const pineI=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),new THREE.MeshStandardMaterial({map:pineM,alphaMap:pineA,alphaTest:.4,side:THREE.DoubleSide,roughness:.85,envMapIntensity:.3,emissive:0x020502,emissiveMap:pineM}),TN*(mobileMode?240:320));
const D2=new THREE.Object3D(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),ZA=new THREE.Vector3(0,0,1),MX=new THREE.Matrix4(),tc=new THREE.Color();
let nT=0,nB=0,nL=0,nP=0;const setI=(im,i,c)=>{D2.updateMatrix();im.setMatrixAt(i,D2.matrix);im.setColorAt(i,c)};
for(let t=0;t<12000&&nT<TN;t++){
 const x=(Math.random()-.5)*850,z=Math.random()*700-230;if((MAP_ID==='coast'&&x>345)||minD(x,z)<W/2+16)continue;
 const pine=Math.random()<(MAP_ID==="alpine"?.88:.38),sc=.8+Math.random()*.8,H=pine?(11+Math.random()*8)*sc:(7.5+Math.random()*4.5)*sc,lean=(Math.random()-.5)*.06,lx=Math.random()*6.28,tw=pine?.55:1;
 D2.position.set(x,H*.43,z);D2.quaternion.setFromEuler(new THREE.Euler(lean*Math.cos(lx),0,lean*Math.sin(lx)));D2.scale.set(sc*tw*(.9+Math.random()*.3)*1.3,H,sc*tw*(.9+Math.random()*.3)*1.3);setI(trI,nT++,tc.setRGB(.7+Math.random()*.3,.7+Math.random()*.28,.68+Math.random()*.25));
 if(!pine){
  const R=(2.4+Math.random()*2.1)*sc,cy=H*.74,hu=[.88+Math.random()*.2,.92+Math.random()*.16,.7+Math.random()*.3];
  for(let b=0;b<5;b++){const a=b/5*6.283+Math.random(),sy=H*(.42+Math.random()*.25),len=R*(.75+Math.random()*.3);V.set(Math.cos(a)*len,len*.55,Math.sin(a)*len);const l=V.length();Q.setFromUnitVectors(UP,V.normalize());D2.position.set(x,sy,z);D2.quaternion.copy(Q);D2.scale.set(sc,l,sc);setI(brI,nB++,tc.setRGB(.55+Math.random()*.2,.5,.45))}
  for(let j=0;j<(mobileMode?54:72);j++){
   const dv=new THREE.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1);if(dv.lengthSq()>1||dv.lengthSq()<.01)continue;dv.normalize();
   const rad=R*(.35+.65*Math.cbrt(Math.random())),lobes=.82+.22*Math.sin(Math.atan2(dv.z,dv.x)*5+lx);D2.position.set(x+dv.x*rad*lobes,cy+dv.y*rad*(.75+.2*Math.sin(lx)),z+dv.z*rad*lobes);if(D2.position.y<H*.42)continue;
   V.copy(dv).add(new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.1)).normalize();Q.setFromUnitVectors(ZA,V);
   D2.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(ZA,Math.random()*6.283));
   const s=(1.65+Math.random()*1.4)*(.85+sc*.2)*(mobileMode?1.08:1);D2.scale.set(s,s,1);const lt=.72+.34*(dv.y*.5+.5)+Math.random()*.12;setI(leafI,nL++,tc.setRGB(hu[0]*lt,hu[1]*lt,hu[2]*lt))}
 }else{
  const nW=(mobileMode?10:14)+(Math.random()*2|0),Rm=H*.19;
  for(let w_=0;w_<nW;w_++){const tt=w_/(nW-1),y=H*(.15+.81*tt),rr=Rm*Math.pow(1-tt,.85)+.5,cnt=Math.round(8-tt*3.5)+(Math.random()<.5?1:0),off=Math.random()*6.283;
   for(let f=0;f<cnt;f++){const a=off+f/cnt*6.283+(Math.random()-.5)*.5,droop=-.42+tt*.45+(Math.random()-.5)*.2,d=new THREE.Vector3(Math.cos(a),droop,Math.sin(a)).normalize(),len=rr*(.9+Math.random()*.4)+.9;
    const xa=new THREE.Vector3().crossVectors(UP,d).normalize(),za=new THREE.Vector3().crossVectors(xa,d).normalize();MX.makeBasis(xa,d,za);
    for(const rl of[-.85,.85]){Q.setFromRotationMatrix(MX).multiply(new THREE.Quaternion().setFromAxisAngle(UP,rl+(Math.random()-.5)*.4));D2.quaternion.copy(Q);D2.position.set(x,y+Math.random()*.3,z);D2.scale.set(len*.88,len*1.07,1);const lt=.6+Math.random()*.35+tt*.1;setI(pineI,nP++,tc.setRGB(lt*.85,lt*.95,lt*.8))}}}
  for(let f=0;f<5;f++){const a=f/5*6.283,d=new THREE.Vector3(Math.cos(a)*.18,1,Math.sin(a)*.18).normalize(),xa=new THREE.Vector3().crossVectors(UP,new THREE.Vector3(Math.cos(a),0,Math.sin(a))).normalize(),za=new THREE.Vector3().crossVectors(xa,d).normalize();MX.makeBasis(xa,d,za);Q.setFromRotationMatrix(MX);D2.quaternion.copy(Q);D2.position.set(x,H*.96,z);D2.scale.set(H*.06,H*.1,1);setI(pineI,nP++,tc.setRGB(.55,.62,.5))}
 }
}
for(let s=0,n=0;s<3000&&n<SN;s++){const k=Math.random()*N|0,o=(Math.random()<.5?-1:1)*(W/2+6+Math.random()*28),x=P[k].x+Nm[k].x*o+(Math.random()-.5)*6,z=P[k].z+Nm[k].z*o+(Math.random()-.5)*6;if((MAP_ID==='coast'&&x>345)||minD(x,z)<W/2+5.5)continue;n++;
 const hs=.7+Math.random()*.9,hu=[.85+Math.random()*.25,.9+Math.random()*.15,.65+Math.random()*.3];
 for(let j=0;j<14;j++){const dv=new THREE.Vector3(Math.random()*2-1,Math.random(),Math.random()*2-1).normalize();D2.position.set(x+dv.x*hs*.9,.3+dv.y*hs*.8,z+dv.z*hs*.9);Q.setFromUnitVectors(ZA,dv.clone().add(new THREE.Vector3(0,.3,0)).normalize());D2.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(ZA,Math.random()*6.283));const sz=(.9+Math.random()*.8)*hs;D2.scale.set(sz,sz,1);const lt=.55+dv.y*.35+Math.random()*.15;setI(leafI,nL++,tc.setRGB(hu[0]*lt,hu[1]*lt,hu[2]*lt))}}
trI.count=nT;brI.count=nB;leafI.count=nL;pineI.count=nP;
for(const m of[trI,brI,leafI,pineI]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;S.add(m)}
// clear trees that would poke through a stand
{const m4=new THREE.Matrix4(),v=new THREE.Vector3(),zero=new THREE.Matrix4().makeScale(0,0,0);S.updateMatrixWorld(true);
 for(const im of[trI,brI,leafI,pineI]){for(let i=0;i<im.count;i++){im.getMatrixAt(i,m4);v.setFromMatrixPosition(m4);if(stands.some(q=>{const l=q.worldToLocal(v.clone());return Math.abs(l.x)<19&&l.z>-4&&l.z<15}))im.setMatrixAt(i,zero)}im.instanceMatrix.needsUpdate=true}}
}
 // Low-cost layered roadside vegetation: irregular tufts with natural seasonal variation.
const vergeRng=mulb(3821),vergeGeo=new THREE.BufferGeometry(),vp=[],vi=[];
for(let j=0;j<7;j++){const a=vergeRng()*Math.PI*2,x=(vergeRng()-.5)*.45,z=(vergeRng()-.5)*.45,h=.08+vergeRng()*.16,w=.009+vergeRng()*.014,n=vp.length/3;vp.push(x-Math.cos(a)*w,0,z-Math.sin(a)*w,x+Math.cos(a)*w,0,z+Math.sin(a)*w,x+Math.sin(a)*.16,h,z-Math.cos(a)*.16);vi.push(n,n+1,n+2)}
vergeGeo.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));vergeGeo.setIndex(vi);vergeGeo.computeVertexNormals();
const verge=new THREE.InstancedMesh(vergeGeo,new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:1}),mobileMode?850:8500),vd=new THREE.Object3D(),vc=new THREE.Color();
for(let j=0;j<verge.count;j++){const k=Math.floor(vergeRng()*N),side=vergeRng()<.5?-1:1,o=side*(W/2+5+vergeRng()*16);vd.position.copy(P[k]).addScaledVector(Nm[k],o);vd.position.y=.02;vd.rotation.y=vergeRng()*6.283;vd.scale.setScalar(.65+vergeRng()*1.25);if(minD(vd.position.x,vd.position.z)<W/2+3)vd.scale.setScalar(0);vd.updateMatrix();verge.setMatrixAt(j,vd.matrix);vc.setHSL(MAP_ID==='desert'?.11+vergeRng()*.04:.18+vergeRng()*.09,.18+vergeRng()*.28,.10+vergeRng()*.09);verge.setColorAt(j,vc)}
verge.receiveShadow=true;S.add(verge);
// Dense wind-swept grass cards, wildflowers and sculpted rocks along the verges.
const bxWind={value:0};
const bxBlade=cv(128,128,(x,w,h)=>{const R=mulb(21);x.clearRect(0,0,w,h);
 for(let i=0;i<11;i++){const bx=10+R()*108,lean=(R()-.5)*34,tip=34+R()*70,hw=3.2+R()*3.2,g=x.createLinearGradient(0,h,0,h-tip-10);g.addColorStop(0,'#1d3510');g.addColorStop(.55,'#4d7a22');g.addColorStop(1,'#a9cc4a');x.fillStyle=g;
  x.beginPath();x.moveTo(bx-hw,h);x.quadraticCurveTo(bx-hw*.5+lean*.2,h-tip*.55,bx+lean,h-tip);x.quadraticCurveTo(bx+hw*.5+lean*.2,h-tip*.55,bx+hw,h);x.closePath();x.fill()}});
bxBlade.wrapS=bxBlade.wrapT=THREE.ClampToEdgeWrapping;
const bxGrassMat=new THREE.MeshStandardMaterial({map:bxBlade,alphaTest:.42,side:THREE.DoubleSide,roughness:.9,metalness:0,envMapIntensity:.25});
bxGrassMat.onBeforeCompile=sh=>{sh.uniforms.bxT=bxWind;sh.vertexShader='uniform float bxT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
#ifdef USE_INSTANCING
vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);
#else
vec4 ip=vec4(0.);
#endif
float sw=sin(bxT*1.8+ip.x*.42+ip.z*.35)*.6+sin(bxT*3.1+ip.z*.9+ip.x*.2)*.25;
float bend=uv.y*uv.y;transformed.x+=sw*bend*.30;transformed.z+=sw*bend*.14;`)};
const bxCard=(()=>{const a=new THREE.PlaneGeometry(1,.8,1,3).translate(0,.4,0),b=a.clone().rotateY(Math.PI/2),pa=[],ua=[],ia=[];let o=0;
 for(const g of[a,b]){const p=g.attributes.position.array,u=g.attributes.uv.array,ix=g.index.array;for(let i=0;i<p.length;i++)pa.push(p[i]);for(let i=0;i<u.length;i++)ua.push(u[i]);for(let i=0;i<ix.length;i++)ia.push(ix[i]+o);o+=p.length/3}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pa,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(ua,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(pa.length).fill(0).map((_,i)=>i%3===1?1:0),3));g.setIndex(ia);return g})();
const bxGrass=new THREE.InstancedMesh(bxCard,bxGrassMat,low?720:mobileMode?2400:MAP_ID==='desert'?3500:15500),bxFlower=new THREE.InstancedMesh(new THREE.CircleGeometry(.055,6).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,side:THREE.DoubleSide}),low?60:mobileMode?175:MAP_ID==='desert'?120:1950),bxRng=mulb(5521),bxO=new THREE.Object3D(),bxC=new THREE.Color();
const bxPlace=(mesh,count,fn)=>{let n=0;for(let t=0;t<count*4&&n<count;t++){const k=Math.floor(bxRng()*N),side=bxRng()<.5?-1:1,o=side*(W/2+2.6+Math.pow(bxRng(),1.5)*(mesh===bxFlower?16:24)),x=P[k].x+Nm[k].x*o+(bxRng()-.5)*3,z=P[k].z+Nm[k].z*o+(bxRng()-.5)*3;
  if((future&&x>264)||P[k].y>.5||(MAP_ID==='coast'&&x>340)||P.some(p=>(p.x-x)**2+(p.z-z)**2<14.3**2)||cutDist(x,z)<10)continue;fn(n++,x,z)}mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true};
const dry=MAP_ID==='desert',snowy=MAP_ID==='alpine';
bxPlace(bxGrass,bxGrass.count,(i,x,z)=>{const sc=.36+bxRng()*.81;bxO.position.set(x,0,z);bxO.rotation.set((bxRng()-.5)*.18,bxRng()*6.283,(bxRng()-.5)*.18);bxO.scale.set(sc*1.1,sc*(.8+bxRng()*.6),sc*1.1);bxO.updateMatrix();bxGrass.setMatrixAt(i,bxO.matrix);
 const v=bxRng();bxGrass.setColorAt(i,dry?bxC.setRGB(1,.82+v*.15,.45+v*.2):snowy?bxC.setRGB(.6+v*.3,.75+v*.25,.55+v*.2):bxC.setRGB(.62+v*.5,.8+v*.3,.5+v*.25))});
const FL=[0xf4f0e6,0xffd43b,0xb88cf0,0xff6b6b,0xff9ecf];
bxPlace(bxFlower,bxFlower.count,(i,x,z)=>{bxO.position.set(x,.28+bxRng()*.3,z);bxO.rotation.set((bxRng()-.5)*.6,bxRng()*6.283,(bxRng()-.5)*.6);const sc=.7+bxRng()*.8;bxO.scale.setScalar(sc);bxO.updateMatrix();bxFlower.setMatrixAt(i,bxO.matrix);bxFlower.setColorAt(i,bxC.setHex(FL[Math.floor(bxRng()*FL.length)]))});
bxGrass.receiveShadow=true;bxGrass.frustumCulled=false;bxFlower.frustumCulled=false;S.add(bxGrass,bxFlower);
// Keep only nearby verge instances in the draw list. Reuse the buffers as the
// camera passes clipped sections of a circuit without resampling the vegetation.
const detailPools=[verge,bxGrass,bxFlower].map(mesh=>({
 mesh,matrices:mesh.instanceMatrix.array.slice(),colors:mesh.instanceColor?.array.slice(),count:mesh.count
}));
const vergeCamera=new THREE.Vector3(Infinity,0,0);
function updateVerge(){
 if(vergeCamera.distanceToSquared(C.position)<36)return;
 vergeCamera.copy(C.position);
 const radius2=(mobileMode?(low?54:88):142)**2;
 for(const {mesh,matrices,colors,count} of detailPools){
  let n=0;
  for(let k=0;k<count;k++){
   const i=k*16,dx=matrices[i+12]-C.position.x,dz=matrices[i+14]-C.position.z;
   if(dx*dx+dz*dz>radius2)continue;
   mesh.instanceMatrix.array.set(matrices.subarray(i,i+16),n*16);
   if(colors)mesh.instanceColor.array.set(colors.subarray(k*3,k*3+3),n*3);
   n++
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceMatrix.updateRange.count=16*n;
  if(colors){mesh.instanceColor.needsUpdate=true;mesh.instanceColor.updateRange.count=3*n}
 }
}
const bxRockGeo=(()=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+Math.sin(x*4.1+y*2.3)*Math.cos(z*3.7-y*1.9)*.24+Math.sin(x*9.3+z*8.1)*.07;p.setXYZ(i,x*f,y*f,z*f)}g.computeVertexNormals();return g})();
const detailDummy=new THREE.Object3D(),detailColor=new THREE.Color();
const detailRng=mulb(912);
const roadside=new THREE.InstancedMesh(bxRockGeo,new THREE.MeshStandardMaterial({roughness:.96}),mobileMode?280:1600);
for(let i=0;i<roadside.count;i++){const k=Math.floor(detailRng()*N),side=detailRng()<.5?-1:1,o=side*(W/2+5+detailRng()*11),s=.08+detailRng()*.45;detailDummy.position.copy(P[k]).addScaledVector(Nm[k],o);detailDummy.position.y=cutDist(detailDummy.position.x,detailDummy.position.z)<8?-20:s*.24;detailDummy.rotation.set(detailRng()*3,detailRng()*6,detailRng()*3);detailDummy.scale.set(s*1.5,s*.55,s);detailDummy.updateMatrix();roadside.setMatrixAt(i,detailDummy.matrix);roadside.setColorAt(i,detailColor.setHSL(.09+detailRng()*.06,.13+detailRng()*.18,.19+detailRng()*.23))}
roadside.receiveShadow=true;S.add(roadside);
const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.85,.13),new THREE.MeshStandardMaterial({color:0xd2d4cc,roughness:.6}),Math.ceil(N/8)*2);
const reflectors=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.14,.16),new THREE.MeshStandardMaterial({color:0xffb84e,emissive:0xff8a22,emissiveIntensity:.45}),posts.count);
for(let i=0;i<posts.count;i++){const k=Math.floor(i/2)*8%N,side=i%2?1:-1;detailDummy.position.copy(P[k]).addScaledVector(Nm[k],side*(W/2+2.1));detailDummy.position.y=cutDist(detailDummy.position.x,detailDummy.position.z)<7?-30:P[k].y+.425;detailDummy.rotation.set(0,HD[k],0);detailDummy.scale.setScalar(1);detailDummy.updateMatrix();posts.setMatrixAt(i,detailDummy.matrix);detailDummy.position.y+=.335;detailDummy.updateMatrix();reflectors.setMatrixAt(i,detailDummy.matrix)}
S.add(posts,reflectors);
const rainCount=mobileMode?350:1000,rainArray=new Float32Array(rainCount*6),rainSeeds=Array.from({length:rainCount},()=>[detailRng()*70-35,detailRng()*28,detailRng()*70-35]);
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArray,3).setUsage(THREE.DynamicDrawUsage));
const rainMesh=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xb9d9ef,transparent:true,opacity:.32,depthWrite:false}));rainMesh.frustumCulled=false;S.add(rainMesh);
const weatherButton=document.createElement('button');weatherButton.type='button';weatherButton.style.cssText='position:fixed;top:12px;right:12px;z-index:20;background:#101a29dd;color:white;border:1px solid #9bb5c877;border-radius:8px;padding:8px 12px;font:600 12px sans-serif;cursor:pointer';weatherButton.style.display='none';if(mobileMode){weatherButton.style.cssText='width:100%;margin:14px 0 8px';$('screenMode').before(weatherButton)}else document.body.appendChild(weatherButton);
function applyVisualWeather(){const rain=visualWeather===1,mist=visualWeather===2;
 skyUniforms.cloud.value=mist?1:rain?.85:0;surfaceMoisture.value=rain?.96:mist?.74:dryMoisture;
 roadMat.roughness=rain?.62:.87;
 const cityNight=future||MAP_ID==='metro';
 roadMat.envMapIntensity=cityNight?(rain?.46:.6):(rain?.97:.99);
S.fog.density=future?(mist?.0047:rain?.0029:.00193):mist?.0059:rain?.0031:MAP_ID==='alpine'?.0014:MAP_ID==='metro'?.00225:.00165;sun.intensity=lighting[6]*(rain?.55:mist?.72:1);rainMesh.visible=rain;weatherButton.textContent='Weather: '+visualModes[visualWeather].toUpperCase();try{localStorage.setItem('xion.weather',visualModes[visualWeather])}catch{}}
weatherButton.onclick=()=>{visualWeather=(visualWeather+1)%visualModes.length;applyVisualWeather()};applyVisualWeather();
function updateVisualWeather(dt){if(!calm)bxWind.value+=dt;weatherButton.style.display=mode==='menu'&&!introOn&&!garageOpen&&!roam&&!net?'':'none';if(!rainMesh.visible)return;for(let i=0;i<rainCount;i++){const q=rainSeeds[i];q[1]-=dt*21;if(q[1]<0)q[1]+=28;const j=i*6,x=C.position.x+q[0],y=C.position.y+q[1]-5,z=C.position.z+q[2];rainArray[j]=x;rainArray[j+1]=y;rainArray[j+2]=z;rainArray[j+3]=x+.14;rainArray[j+4]=y+.8;rainArray[j+5]=z+.08}rainGeo.attributes.position.needsUpdate=true}

const clock=new THREE.Clock();
// Dynamic race hazards: local races only, with advance warnings and non-disruptive chase cinematography.
let raceHazard=null,hazardNext=9,hazardShake=0,hazardZoom=0;
const hazardBanner=document.createElement('div');hazardBanner.style.cssText='display:none;position:fixed;top:17%;left:50%;transform:translateX(-50%);z-index:19;text-align:center;background:#15171de8;border:1px solid #ff9d43;border-radius:7px;padding:9px 20px;color:#fff;font:800 14px sans-serif;letter-spacing:2px;pointer-events:none';document.body.appendChild(hazardBanner);
function hazardReset(){if(raceHazard){if(raceHazard.giant)releaseModel(raceHazard.giant);for(const o of raceHazard.objects){S.remove(o);o.geometry.dispose();o.material.dispose()}raceHazard=null}hazardBanner.style.display='none';hazardNext=6;hazardShake=hazardZoom=0}
function hazardSpawn(p){const type=Math.floor(Math.random()*6),k=(p.idx+Math.max(18,Math.ceil(Math.max(25,Math.abs(p.v))*5/SP)))%N,side=Math.random()<.5?-1:1,pos=P[k].clone().addScaledVector(Nm[k],side*W*.23);
 const objects=[],add=(geo,mat)=>{const o=new THREE.Mesh(geo,mat);S.add(o);objects.push(o);return o};
 const ring=add(new THREE.RingGeometry(3.1,3.45,48),new THREE.MeshBasicMaterial({color:0xff6532,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.set(-Math.PI/2-Math.atan(grade[k]),HD[k],0,'YXZ');ring.position.copy(pos).setY(pos.y+.12);
 const rock=add(new THREE.DodecahedronGeometry(type===0?2.2:.65,1),new THREE.MeshStandardMaterial({color:type===0?0x55514c:0x343940,roughness:.9}));rock.position.copy(pos).setY(pos.y+26);rock.castShadow=true;
 const h=raceHazard={type,pos,ring,rock,objects,t:0,hit:new Set(),land:false,k,side,extras:[],shots:[]};
 if(type===1)rock.scale.set(.55,3,.55);if(type===2)rock.scale.set(3,.7,1.4);
 if(type===3){rock.visible=false;const hole=add(new THREE.PlaneGeometry(W*.48,11),new THREE.MeshBasicMaterial({color:0x100e0d,polygonOffset:true,polygonOffsetFactor:-4}));hole.rotation.set(-Math.PI/2,0,HD[k]);hole.position.copy(pos).setY(pos.y+.15);hole.visible=false;h.extras.push(hole);for(let j=0;j<7;j++){const slab=add(new THREE.BoxGeometry(W*.065,.35,1.7),new THREE.MeshStandardMaterial({color:0x45403c,roughness:1}));slab.position.copy(pos).addScaledVector(T[k],(j-3)*1.5).addScaledVector(Nm[k],(j%2?1:-1)*W*.21);slab.position.y+=.16;slab.visible=false;h.extras.push(slab)}}
 if(type===4){rock.visible=false;const water=add(new THREE.PlaneGeometry(W*.48,18,12,18),new THREE.MeshStandardMaterial({color:0x246d91,metalness:.25,roughness:.19,transparent:true,opacity:.82,side:THREE.DoubleSide}));water.rotation.set(-Math.PI/2,0,HD[k]);water.position.copy(pos).setY(pos.y+.17);water.visible=false;h.extras.push(water)}
 if(type===5){rock.visible=false;const giant=makeWalker(2,true);giant.g.scale.setScalar(13);giant.g.position.copy(P[(k+8)%N]).addScaledVector(Nm[k],side*(W*.5+8));giant.g.rotation.y=Math.atan2(p.pos.x-giant.g.position.x,p.pos.z-giant.g.position.z);S.add(giant.g);h.giant=giant;h.nextShot=2.6;h.shotCount=0}
 hazardBanner.innerHTML='<span style="color:#ffad63">⚠ EXTREME TRACK EVENT</span><br>'+['GIANT ROCKFALL','MISSILE STRIKE','FALLING DEBRIS','ROAD COLLAPSE · CHANGE LANE','FLASH FLOOD · KEEP TO DRY SIDE','GIANT BALDMAN · FIREBALL ATTACK'][type];hazardBanner.style.display='block';
}
function hazardTick(dt,p){hazardShake=Math.max(0,hazardShake-dt);hazardZoom=Math.max(0,hazardZoom-dt);if(net||storyActive||p.fin){if(raceHazard)hazardReset();return}if(!raceHazard){hazardNext-=dt;if(hazardNext<=0)hazardSpawn(p);return}const h=raceHazard;h.t+=dt;const impact=2.8;
 h.ring.material.opacity=.45+.35*Math.sin(h.t*12);h.rock.rotation.z+=dt*1.7;
 if(h.giant){const g=h.giant.g;g.rotation.y=Math.atan2(p.pos.x-g.position.x,p.pos.z-g.position.z);h.giant.combat={kind:'blast',p:(h.t%2.2)/2.2};h.giant.pose(h.t*3,0,0,false,true,false);if(h.t>=h.nextShot&&h.shotCount<4){h.nextShot+=2.1;h.shotCount++;const target=p.pos.clone().addScaledVector(T[p.idx],Math.max(12,Math.abs(p.v)*1.8));target.y+=.8;const m=new THREE.Mesh(new THREE.SphereGeometry(1.7,20,12),new THREE.MeshBasicMaterial({color:0xff650d}));m.position.copy(g.position).setY(g.position.y+15);S.add(m);h.objects.push(m);h.shots.push({m,target,origin:m.position.clone(),t:0,done:false});hazardBanner.textContent='BALDMAN · FIREBALL INCOMING';hazardShake=.3}
 for(const q of h.shots){if(q.done)continue;q.t+=dt/1.8;q.m.position.lerpVectors(q.origin,q.target,Math.min(1,q.t));const v=q.m.position;for(let j=0;j<3;j++)emit(v.x,v.y,v.z,rnd(3),rnd(3),rnd(3),j%2?0xffb029:0xff4200,1.2,.35,2,true);if(q.t>=1){q.done=true;q.m.visible=false;for(let j=0;j<60;j++)emit(v.x,v.y+.6,v.z,rnd(25),Math.random()*12,rnd(25),j%2?0xffc14c:0xff4b12,1,.8,3,true,9);for(const c of cars)if(c.pos.distanceTo(q.target)<7){c.v*=.25;c.n=Math.max(0,c.n-.3)}if(p.pos.distanceTo(q.target)<70){hazardShake=1;hazardZoom=1}}}if(h.t>12){hazardReset();hazardNext=5+Math.random()*5}return}
 if(h.t<impact){h.rock.position.y=h.pos.y+1.3+26*Math.pow(1-h.t/impact,1.5);if(h.type===1){const q=h.rock.position;emit(q.x,q.y+1,q.z,rnd(1),3,rnd(1),0xffad48,.7,.4,1,true)}return}
 if(!h.land){h.land=true;h.rock.position.y=h.pos.y+(h.type===0?1.15:.45);if(h.type===1)h.rock.visible=false;for(const o of h.extras)o.visible=true;const q=h.pos;for(let j=0;j<85;j++){const a=Math.random()*6.283,v=3+Math.random()*15;emit(q.x,q.y+.5,q.z,Math.cos(a)*v,Math.random()*9,Math.sin(a)*v,h.type===4?0x80cbe8:h.type===1?0xffa52a:0xa49a89,.5+Math.random(),.5+Math.random(),2,h.type===1,12)}if(p.pos.distanceTo(q)<110){hazardShake=.9;hazardZoom=1}hazardBanner.textContent=['ROCKFALL · DODGE','MISSILE IMPACT','DEBRIS · DODGE','COLLAPSED LANE · KEEP CLEAR','FLOODED LANE · LOSS OF GRIP'][h.type]}
 if(h.type===4){const water=h.extras[0],a=water.geometry.attributes.position;for(let j=0;j<a.count;j++)a.setZ(j,.09*Math.sin(a.getX(j)*2+h.t*6)+.06*Math.cos(a.getY(j)*2-h.t*5));a.needsUpdate=true;if(Math.random()<dt*25)emit(h.pos.x+rnd(W*.4),h.pos.y+.2,h.pos.z+rnd(10),rnd(2),2,rnd(2),0xa7dfff,.7,.6,1,false,5)}
 for(const c of cars){const d=c.pos.clone().sub(h.pos),long=Math.abs(d.dot(T[h.k])),lat=Math.abs(d.dot(Nm[h.k]));const inside=h.type>=3?long<(h.type===4?9:5.5)&&lat<W*.24:d.length()<(h.type===1?6:3.3);if(c.fin||Math.abs(d.y)>3||!inside)continue;if(h.type===4){c.v*=Math.exp(-dt*1.8);c.st*=.8;continue}if(h.hit.has(c)||h.type===1&&h.t>impact+.8)continue;h.hit.add(c);c.v*=h.type===3?.12:.25;c.n=Math.max(0,c.n-.25);sparks(c.pos.x,c.pos.z);if(c===p){hazardShake=1;hazardZoom=1;toast('HEAVY IMPACT · SPEED LOST')}}
 if(h.t>impact+(h.type===1?2:12)){hazardReset();hazardNext=5+Math.random()*6}
}
let lastDraw=-100,loadingNext=false,pauseDraw=-1000;
addEventListener('pageshow',e=>{if(e.persisted)loadingNext=false});
function adjustRaceResolution(now){
 perfFrames++;
 if(now-perfStart<=2500)return;
 const fps=perfFrames*1000/(now-perfStart),cap=renderCap();
 const floor=Math.min(cap,Math.max(1,cap*.66));
 let next=renderScale;
 if(fps<28)next=Math.max(floor,renderScale-.12);
 else if(fps>44)next=Math.min(cap,renderScale+.05);
 if(Math.abs(next-renderScale)>.01){
  renderScale=next;R.setPixelRatio(renderScale);R.setSize(innerWidth,innerHeight)
 }
 perfFrames=0;perfStart=now
}
function frame(){requestAnimationFrame(frame);const now=performance.now();
 if(loadingNext)return;
 if(mobileMode&&innerHeight>innerWidth&&!net){
  if(!paused&&['race','count'].includes(mode))setPause(true);
  return
 }
 if(mobileMode&&mode==='menu'&&!introOn&&!garageOpen&&now-lastDraw<31)return;
 lastDraw=now;
 if(mobileMode&&mode==='race'&&!paused&&!garageOpen&&!document.hidden)adjustRaceResolution(now);
 else if(mobileMode||renderScale!==renderCap()){
  perfFrames=0;perfStart=now;
  if((mode==='menu'||garageOpen||!mobileMode)&&renderScale!==renderCap()){
   renderScale=renderCap();R.setPixelRatio(renderScale)
  }
 }
 const dt=Math.min(clock.getDelta(),.033),p=pl();if(garageOpen){weatherButton.style.display='none';drawGarage(dt);return}if(roam){weatherButton.style.display='none';roamTick(dt);return}
$('pb').classList.toggle('hide',mode=='menu'||!!p.fin);if(paused&&!net){if(!mobileMode||now-pauseDraw>500){R.render(S,C);pauseDraw=now}return}
if(battle?.cut||battle?.done){
 if(battle.cut)plasmaFilm(dt);
 tickFx(dt);sky.position.copy(C.position);R.render(S,C);return
}
if(mode=='menu'){if(raceHazard)hazardReset();C.clearViewOffset();if(introOn){introT+=dt;const k=launchBike??equipped;if(k!=introCar){introCar=k;show(k)}const q=pl(),t=introT,ez=1-Math.pow(1-Math.min(1,t/3.2),3);camA=.65+Math.sin(t*.18)*.65;const rad=(q.d.type==='bike'?5.8:9.5)+(1-ez)*5,hg=1.35+(1-ez)*1.4;
C.position.set(q.pos.x+Math.cos(camA)*rad,hg,q.pos.z+Math.sin(camA)*rad);C.lookAt(q.pos.x,1.6,q.pos.z);C.fov=43+(1-ez)*8;C.near=.5;C.updateProjectionMatrix();if(gn)gn.gain.value=0}
else{camA+=dt*.25;const bike=p.d.type==='bike',portrait=innerWidth<=950&&innerHeight>innerWidth,rect=$('menu').querySelector('.panel').getBoundingClientRect(),space=portrait?innerWidth:innerWidth-rect.right,r=Math.max(bike?3.85:8.5,(bike?3.38:7.2)*innerHeight/Math.max(1,space),portrait?(bike?3:4.6)*innerHeight/Math.max(1,rect.top):0);C.position.set(p.pos.x+Math.cos(camA)*r,bike?1.75:p.d.body?p.d.hh+1.3:2.8,p.pos.z+Math.sin(camA)*r);C.lookAt(p.pos.x,bike?.87:p.d.body?p.d.hh*.48:.65,p.pos.z);C.fov=42;C.near=.5;{const x=portrait?0:-Math.max(0,rect.right/2);const y=portrait?Math.max(0,(innerHeight-rect.top)/2):0;C.setViewOffset(innerWidth,innerHeight,x,y,innerWidth,innerHeight)}C.updateProjectionMatrix();if(gn)gn.gain.value=0}}
else{
gridLamps.forEach((light,i)=>{light.emissiveIntensity=mode==='count'&&count<=(4.01-i*.764)?4.2:.009});
if(mode=='count'){count-=dt;const n=Math.ceil(count);if(n!=lastN){lastN=n;$('cd').textContent=n>0?n:'GO';$('cd').classList.remove('pop');void $('cd').offsetWidth;$('cd').classList.add('pop')}if(count<=0){mode='race';setTimeout(()=>$('cd').textContent='',900)}}
else rt+=dt;
const tg=((keys.ArrowLeft||keys.KeyA?1:0)-(keys.ArrowRight||keys.KeyD?1:0))||tiltValue;
p.st+=(tg-p.st)*Math.min(1,dt*8);
let pu=p.ai?ai(p):{thr:keys.ArrowUp||keys.KeyW?1:0,brk:keys.ArrowDown||keys.KeyS?1:0,steer:p.st,hb:keys.Space?1:0,nit:keys.ShiftLeft||keys.ShiftRight||keys.KeyN};
if(storyActive)storyTick(dt);
if(mode==='race'&&battle?.normal)gunTick(dt,p);
else if(mode==='race'&&battle){
 const winner=ranking().find(c=>c.lap>=LAPS);
 if(winner){endBattle(winner,winner.tag+' finished first');return}
 fightTick(dt);if(battle.cut||battle.done)return
}
if(cruising){
 pu=drive.inputs(p,pu,dt);p.u=pu;step(p,pu,dt);drive.tick(p,dt)
}else if(mode=='race')cars.forEach(c=>{if(c.fall)return;if(c.remote){netStep(c,dt);return}if(c.lap>=LAPS&&!c.fin&&!c.fsent)lapDone(c);const u=c===p?pu:ai(c);c.u=u;step(c,u,dt)});
else cars.forEach(c=>{c.v=0;sync(c)});
for(const a of cars)for(const b of cars)if(!a.fall&&!b.fall&&a.i<b.i){const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,q=Math.hypot(dx,dz);if(q<2.3&&q>.01&&Math.abs(a.pos.y-b.pos.y)<2){const f=(2.3-q)/2;const ka=a.remote?0:1,kb=b.remote?0:1;a.pos.x-=dx/q*f*ka;a.pos.z-=dz/q*f*ka;b.pos.x+=dx/q*f*kb;b.pos.z+=dz/q*f*kb;if(Math.abs(a.v-b.v)>3&&!(a.remote&&b.remote))sparks((a.pos.x+b.pos.x)/2,(a.pos.z+b.pos.z)/2);const s=Math.min(a.v,b.v)*.98;if(a.prog>b.prog)b.v=Math.min(b.v,s);else a.v=Math.min(a.v,s)}}
if(mode==='race'&&!cruising)hazardTick(dt,p);const sp=Math.abs(p.v),kh=Math.round(sp*3.6);camH+=wrap(p.h-camH)*Math.min(1,dt*4);
const f=new THREE.Vector3(Math.sin(camH),0,Math.cos(camH));if(p.fall)recoveryCamera(p);else setCam(p,sp,dt,f);if(!calm&&hazardShake>0&&view<2){C.position.x+=Math.sin(now*.071)*hazardShake*.28;C.position.y+=Math.cos(now*.083)*hazardShake*.16;C.fov+=hazardZoom*3;C.updateProjectionMatrix()}if(battle&&battle.roster.includes(p))aimFight(p);
if(!cruising){const r=ranking();$('pos').innerHTML=`${r.indexOf(p)+1}<small>/${cars.length}</small>`;$('lap').textContent=`${who()}  |  Lap ${clamp(p.lap+1,1,LAPS)} of ${LAPS}`}
$('kmh').textContent=kh;const gs=p.d.max/6,gi=clamp(Math.floor(sp/gs),0,5),fr=(sp-gi*gs)/gs;$('gear').textContent=gi+1;$('rev').firstChild.style.width=(25+fr*75)+'%';
$('nos').firstChild.style.width=p.n*100+'%';$('drift').textContent=p.nit?'Nitro!':p.dr?'Drift!':'';
speedLines(mode=='race'&&!cruising?clamp((sp-55)/30,0,1)*.6+(p.nit?.6:0):0);
$('vig').style.opacity=clamp((sp-45)/40,0,1);
mm.clearRect(0,0,300,300);mm.drawImage(mb,0,0);if(cruising)drive.dots(mm);cars.forEach(c=>{const[a,b]=mp(c.pos);mm.fillStyle='#'+c.d.col.toString(16).padStart(6,'0');mm.strokeStyle='#fff';mm.lineWidth=c===p?5:2;mm.beginPath();mm.arc(a,b,c===p?9:6,0,6.3);mm.fill();mm.stroke()});
snd(p,pu,sp,fr,gi);if(net&&!net.lan)netTick(dt)}
tickFx(dt);if(mode=='menu')speedLines(0);
sun.position.copy(p.pos).addScaledVector(SD,150);sun.target.position.copy(p.pos);sky.position.copy(C.position);
updateVisualWeather(dt);world(p,clock.elapsedTime);document.body.classList.toggle('cinema-active',mode!='menu');R.render(S,C)}
addEventListener('resize',()=>{renderScale=renderCap();perfStart=performance.now();perfFrames=0;R.setPixelRatio(renderScale);R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()});
/* ===== Multiplayer: WebRTC data channels, same Wi-Fi only (no servers, no STUN/TURN) ===== */
const MP=$('mp'),hex=c=>'#'+c.toString(16).padStart(6,'0'),fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`;
let toastT=0;
function toast(m){const e=$('toast');e.textContent=m;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,4500)}
// Invite codes: session description -> deflate -> base64url
const b64=u=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u};
const pipe=async(u,t)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
// Compact codes: only ICE user/pass, DTLS fingerprint and local addresses are sent; the rest of the SDP is rebuilt.
const HX=n=>n.toString(16).padStart(2,'0').toUpperCase();
function sdpToBin(k,sdp){const L=sdp.split(/\r?\n/),g=p=>{const l=L.find(x=>x.startsWith(p));return l?l.slice(p.length):null};
 if(L.filter(x=>x.startsWith('m=')).length!=1)return null;
 const uf=g('a=ice-ufrag:'),pw=g('a=ice-pwd:'),fp=g('a=fingerprint:sha-256 ');
 if(!uf||!pw||!fp||uf.length>255||pw.length>255)return null;
 const h=fp.split(':').map(x=>parseInt(x,16));if(h.length!=32||h.some(isNaN))return null;
 const te=new TextEncoder(),cs=[];
 for(const l of L){if(!l.startsWith('a=candidate:'))continue;const p=l.split(' ');
  if(p[1]!='1'||p[2].toLowerCase()!='udp'||p[7]!='host')continue;
  const ip=p[4],port=+p[5];if(!(port>0&&port<65536)||/^fe80/i.test(ip))continue;let b;
  if(/^\d+\.\d+\.\d+\.\d+$/.test(ip))b=[0,...ip.split('.').map(Number)];
  else{const m=/^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i.exec(ip);
   if(m){const x=m.slice(1).join('');b=[1];for(let i=0;i<32;i+=2)b.push(parseInt(x.substr(i,2),16))}
   else{const t=te.encode(ip);if(t.length>255)continue;b=[3,t.length,...t]}}
  cs.push(...b,port>>8,port&255);}
 let n=0;{let i=0;const c=cs;while(i<c.length){const t=c[i];i+=t==0?5:t==1?17:2+c[i+1];i+=2;n++}}
 return new Uint8Array([k=='a'?1:0,...h,uf.length,...te.encode(uf),pw.length,...te.encode(pw),n,...cs])}
function binToSdp(u){const td=new TextDecoder();let i=1;const ans=u[0]&1;
 const fp=[...u.slice(i,i+32)].map(HX).join(':');i+=32;
 let n=u[i++];const uf=td.decode(u.slice(i,i+n));i+=n;n=u[i++];const pw=td.decode(u.slice(i,i+n));i+=n;
 const cn=u[i++],cl=[];
 for(let j=0;j<cn;j++){const t=u[i++];let ip;
  if(t==0){ip=[...u.slice(i,i+4)].join('.');i+=4}
  else if(t==1){const x=[...u.slice(i,i+16)].map(b=>b.toString(16).padStart(2,'0')).join('');i+=16;ip=[x.slice(0,8),x.slice(8,12),x.slice(12,16),x.slice(16,20),x.slice(20)].join('-')+'.local'}
  else{const l=u[i++];ip=td.decode(u.slice(i,i+l));i+=l}
  const port=u[i]<<8|u[i+1];i+=2;cl.push(`a=candidate:${j+1} 1 udp ${2122260223-j} ${ip} ${port} typ host`)}
 return['v=0','o=- 1 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
  ...cl,'a=end-of-candidates','a=ice-ufrag:'+uf,'a=ice-pwd:'+pw,'a=fingerprint:sha-256 '+fp,'a=setup:'+(ans?'active':'actpass'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144',''].join('\r\n')}
async function pack(o){const sb=sdpToBin(o.k,o.s);if(sb)return 'S'+b64(sb);const raw=new TextEncoder().encode(JSON.stringify(o));if(window.CompressionStream){try{return 'Z'+b64(await pipe(raw,new CompressionStream('deflate-raw')))}catch(e){}}return 'R'+b64(raw)}
async function unpack(s){s=s.replace(/\s+/g,'');if(s[0]=='S'){const u=unb64(s.slice(1));return{k:u[0]&1?'a':'o',s:binToSdp(u)}}const u=unb64(s.slice(1));return JSON.parse(new TextDecoder().decode(s[0]=='Z'?await pipe(u,new DecompressionStream('deflate-raw')):u))}
// No ICE servers: only local-network (host) candidates, so a connection can only form between devices on the same network.
const mkPC=()=>new RTCPeerConnection({iceServers:[]});
const chans=pc=>({ctl:pc.createDataChannel('ctl',{negotiated:true,id:0}),st:pc.createDataChannel('st',{negotiated:true,id:1,ordered:false,maxRetransmits:0})});
const gather=pc=>new Promise(res=>{if(pc.iceGatheringState=='complete')return res();const f=()=>{if(pc.iceGatheringState=='complete'){pc.removeEventListener('icegatheringstatechange',f);res()}};pc.addEventListener('icegatheringstatechange',f);setTimeout(res,4000)});
const sendCtl=(ch,m)=>{if(ch&&ch.readyState=='open')ch.send(JSON.stringify(m))};
const bcCtl=m=>{if(net&&net.host)net.slots.forEach(s=>s.ch&&sendCtl(s.ch.ctl,m))};
function shareTa(t){const v=t.value.replace(/\s+/g,'');if(v&&navigator.share)navigator.share({text:v}).catch(()=>{})}
function copyTa(t,b){t.focus();t.select();t.setSelectionRange(0,t.value.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}if(!ok&&navigator.clipboard)navigator.clipboard.writeText(t.value).catch(()=>{});const o=b.textContent;b.textContent='Copied';setTimeout(()=>b.textContent=o,1300)}

// ---- room setup ----
function showMP(host){$('wifiSetup').classList.add('hide');net={host,id:host?0:-9,players:[],slots:[],seq:0,acc:0,dead:false,up:false,pc:null,ch:null};
 $('menu').classList.add('hide');MP.classList.remove('hide');$('mpt').textContent=host?'Host room':'Join room';
 $('hv').classList.toggle('hide',!host);$('gv').classList.toggle('hide',host);$('lob').classList.toggle('hide',!host);
 $('gout').classList.add('hide');$('gin').value='';$('gst').textContent='';
 if(host){$('slots').textContent='';for(let i=1;i<=3;i++){const sl={n:i,pc:null,ch:null,player:null,open:false};net.slots.push(sl);buildSlot(sl)}pushLobby()}
 else $('mps').textContent='Paste the room code your host sent you.'}
function buildSlot(sl){const d=document.createElement('div');d.className='slot';
 d.innerHTML=`<div class="sh"><b>Friend ${sl.n}</b><span class="ss">Not invited</span></div><button class="inv mini">Create invite</button><div class="si hide"><span class="mpl">1. Send this room code to their device</span><textarea class="ic" readonly aria-label="Room code"></textarea><button class="cp mini">Copy room code</button> <button class="shr mini hide">Share</button><span class="mpl">2. Paste the reply code they send back</span><textarea class="rc" placeholder="Reply code" aria-label="Reply code"></textarea><button class="cn mini">Connect</button></div>`;
 const q=s=>d.querySelector(s),ss=q('.ss');sl.el={inv:q('.inv'),si:q('.si'),ic:q('.ic'),rc:q('.rc'),cn:q('.cn'),cp:q('.cp'),shr:q('.shr')};if(navigator.share)sl.el.shr.classList.remove('hide');sl.el.shr.onclick=()=>shareTa(sl.el.ic);sl.el.rc.onpaste=()=>setTimeout(()=>{if(/^[SZR][\w-]{20,}$/.test(sl.el.rc.value.replace(/\s+/g,'')))accept(sl)},0);
 sl.stat=(t,k='')=>{ss.textContent=t;ss.className='ss '+k};
 sl.el.inv.onclick=()=>invite(sl);sl.el.cp.onclick=()=>copyTa(sl.el.ic,sl.el.cp);sl.el.cn.onclick=()=>accept(sl);$('slots').appendChild(d)}
function closeSlot(sl){const pc=sl.pc;sl.pc=null;sl.ch=null;try{pc&&pc.close()}catch(e){}}
async function invite(sl){const e=sl.el;e.inv.disabled=true;sl.stat('Creating invite…');closeSlot(sl);
 try{const pc=mkPC(),ch=chans(pc);sl.pc=pc;sl.ch=ch;sl.open=false;wireSlot(sl);
  await pc.setLocalDescription(await pc.createOffer());await gather(pc);
  e.ic.value=await pack({k:'o',s:pc.localDescription.sdp});e.rc.value='';e.si.classList.remove('hide');e.inv.textContent='New invite';{const ok=/a=candidate:/.test(pc.localDescription.sdp);sl.stat(ok?'Waiting for their reply code…':'No network address found. Join Wi‑Fi, open this page directly in Chrome or Safari (not inside another app), then make a new invite.',ok?'':'bad')}}
 catch(err){sl.stat('Couldn’t create an invite in this browser.','bad')}
 e.inv.disabled=false}
async function accept(sl){try{const o=await unpack(sl.el.rc.value);
  if(o.k=='o'){sl.stat('That’s a room code. Paste the reply code from the other device.','bad');return}
  if(o.k!='a'||!sl.pc)throw 0;await sl.pc.setRemoteDescription({type:'answer',sdp:o.s});sl.stat('Connecting…')}
 catch(err){sl.stat('That code didn’t work. Copy it again in full, or create a new invite.','bad')}}
function wireSlot(sl){const{ctl,st}=sl.ch,pc=sl.pc;
 ctl.onopen=()=>{sl.open=true;sl.stat('Connected…','ok')};
 ctl.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(pc===sl.pc)hostMsg(sl,m)};
 st.onmessage=e=>{if(!sl.player||pc!==sl.pc)return;try{for(const a of JSON.parse(e.data).a){const c=all[a[0]];if(c&&c.owner===sl.player.id)netRecv(a)}}catch(x){}};
 ctl.onclose=()=>{if(pc===sl.pc&&sl.open)dropSlot(sl)};
 pc.onconnectionstatechange=()=>{if(pc!==sl.pc)return;const s=pc.connectionState;if(s=='failed'||s=='closed'){if(sl.open)dropSlot(sl);else sl.stat('Couldn’t connect. Both devices must be on the same Wi‑Fi (not a guest network).','bad')}}}
function dropSlot(sl){if(!net||net.dead)return;const p=sl.player;sl.player=null;sl.open=false;closeSlot(sl);
 sl.stat(p?p.name+' left':'Disconnected','bad');sl.el.inv.classList.remove('hide');sl.el.inv.textContent='New invite';sl.el.si.classList.add('hide');
 if(p&&(mode=='race'||mode=='count')){const c=cars.find(x=>x.owner===p.id);if(c){c.owner=-1;c.remote=false;c.ai=true;c.pname=null;c.lane=(Math.random()-.5)*8;if(c.net){c.net.seq=-1;c.net.raw=null}bcCtl({t:'drop',car:c.i});toast(p.name+' left. An AI driver took over.')}}
 pushLobby()}
const uniq=n=>{const used=new Set([who(),...net.slots.filter(s=>s.player).map(s=>s.player.name)]);let r=n,i=2;while(used.has(r))r=n+' '+i++;return r};
function freeCar(w,id){w=(w%CARS.length+CARS.length)%CARS.length;const t=new Set([sel]);net.slots.forEach(s=>{if(s.player&&s.player.id!=id)t.add(s.player.car)});while(t.has(w))w=(w+1)%CARS.length;return w}
function hostMsg(sl,m){
 if(m.t=='hello'&&!sl.player){const nm=uniq(String(m.name||'').slice(0,14).trim()||'Player');sl.player={id:sl.n,name:nm,car:freeCar(+m.car|0,sl.n)};
  sendCtl(sl.ch.ctl,{t:'welcome',id:sl.n});sl.stat(nm+' · connected','ok');sl.el.si.classList.add('hide');sl.el.inv.classList.add('hide');pushLobby()}
 else if(!sl.player)return;
 else if(m.t=='car'){sl.player.car=freeCar(+m.car|0,sl.n);pushLobby()}
 else if(m.t=='fin'){const c=cars.find(x=>x.owner===sl.player.id);if(c&&!c.fin&&mode=='race'){const pos=++finN;finishCar(c,pos,+m.time||rt);bcCtl({t:'fin',car:c.i,pos,time:c.ftime})}}}
function pushLobby(){const ps=[{id:0,name:who(),car:sel}];net.slots.forEach(s=>{if(s.player)ps.push(s.player)});net.players=ps;bcCtl({t:'lobby',p:ps});
 $('mps').textContent=ps.length<2?'Create an invite for each friend, send them the code, then paste their reply.':'Pick your car and press Start when everyone has joined.';renderLobby()}
function renderLobby(){if(!net)return;const L=$('plist');L.textContent='';
 [...net.players].sort((a,b)=>a.id-b.id).forEach(p=>{const d=document.createElement('div'),i=document.createElement('i'),n=document.createElement('b'),c=document.createElement('span');
  d.className='pl';i.style.background=hex(CARS[p.car].col);n.textContent=p.name+(p.id==net.id?' (you)':'')+(p.id==0?' · host':'');c.textContent=CARS[p.car].n;d.append(i,n,c);L.appendChild(d)});
 const k=4-net.players.length;$('ainote').textContent=k>0?`${k} AI rival${k>1?'s':''} will fill the grid.`:'All four cars are human drivers.';
 $('lcar').textContent=CARS[sel].n;$('startb').classList.toggle('hide',!net.host);$('startb').disabled=net.players.length<2;$('waitb').classList.toggle('hide',net.host)}
function lobbyCar(d){if(net.lan){net.choice=((net.choice??sel)+d+CARS.length)%CARS.length;const taken=net.players.filter(p=>p.id!==net.id).map(p=>p.car);while(taken.includes(net.choice))net.choice=(net.choice+d+CARS.length)%CARS.length;wake(net,'car');return}const t=new Set(net.players.filter(p=>p.id!=net.id).map(p=>p.car));let i=sel;for(let k=0;k<CARS.length;k++){i=(i+d+CARS.length)%CARS.length;if(!t.has(i))break}
 show(i);if(net.host)pushLobby();else{const me=net.players.find(p=>p.id==net.id);if(me)me.car=i;sendCtl(net.ch&&net.ch.ctl,{t:'car',car:i});renderLobby()}}
function hostStart(){if(!net||!net.host||net.players.length<2||mode!='menu')return;
 if(net.lan){wake(net,'start');return}const used=new Set(net.players.map(p=>p.car)),free=all.map((_,i)=>i).filter(i=>!used.has(i)).sort(()=>Math.random()-.5);
 const grid=net.players.map(p=>({car:p.car,owner:p.id}));while(grid.length<4)grid.push({car:free.pop(),owner:-1});grid.sort(()=>Math.random()-.5);
 bcCtl({t:'start',grid});startRace(grid)}

// ---- joining ----
function wireGuest(pc,ch){const{ctl,st}=ch;
 ctl.onopen=()=>{net.up=true;$('gst').textContent='Connected. Joining the lobby…';sendCtl(ctl,{t:'hello',name:who(),car:sel})};
 ctl.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(net&&pc===net.pc)guestMsg(m)};
 st.onmessage=e=>{if(!net||pc!==net.pc)return;try{JSON.parse(e.data).a.forEach(netRecv)}catch(x){}};
 ctl.onclose=()=>{if(net&&!net.dead&&pc===net.pc&&net.up)leaveRoom('The host left the room.')};
 pc.onconnectionstatechange=()=>{if(!net||pc!==net.pc)return;const s=pc.connectionState;if(s=='failed'||s=='closed'){if(net.up)leaveRoom('Lost the connection to the host.');else $('gst').textContent='Couldn’t connect. Both devices must be on the same Wi‑Fi (not a guest network).'}}}
async function joinRoom(){const b=$('gjoin'),s=$('gst');b.disabled=true;s.textContent='Reading the code…';
 try{const o=await unpack($('gin').value);
  if(o.k=='a'){s.textContent='That’s a reply code. Paste the room code from the host instead.';b.disabled=false;return}
  if(o.k!='o')throw 0;try{net.pc&&net.pc.close()}catch(e){}
  const pc=mkPC(),ch=chans(pc);net.pc=pc;net.ch=ch;wireGuest(pc,ch);
  await pc.setRemoteDescription({type:'offer',sdp:o.s});await pc.setLocalDescription(await pc.createAnswer());await gather(pc);
  $('gcode').value=await pack({k:'a',s:pc.localDescription.sdp});$('gout').classList.remove('hide');
  s.textContent=/a=candidate:/.test(pc.localDescription.sdp)?'Send this reply code back to the host. This screen updates once you are connected.':'No network address found. Join Wi‑Fi and open this page directly in Chrome or Safari (not inside another app), then try again.'}
 catch(e){s.textContent='That code didn’t work. Copy the full room code again and retry.'}
 b.disabled=false}
function guestMsg(m){
 if(m.t=='welcome')net.id=m.id;
 else if(m.t=='lobby'){net.players=m.p;const me=m.p.find(x=>x.id==net.id);if(me&&me.car!=sel&&mode=='menu')show(me.car);
  $('gv').classList.add('hide');$('lob').classList.remove('hide');if(mode=='menu')$('mps').textContent='Connected. Pick your car and wait for the host to start.';renderLobby()}
 else if(m.t=='start'){MP.classList.add('hide');setPause(false);startRace(m.grid)}
 else if(m.t=='fin'){const c=all[m.car];if(c&&!c.fin)finishCar(c,m.pos,m.time)}
 else if(m.t=='drop'){const c=all[m.car];if(c&&c.net){c.net.seq=-1;c.net.raw=null}}}
function leaveRoom(msg){if(net?.lan){wifiExit(msg);return}if(net){net.dead=true;if(net.host)net.slots.forEach(closeSlot);else{try{net.pc&&net.pc.close()}catch(e){}}}
 net=null;all.forEach(c=>{c.remote=false;c.net=null;c.owner=-1});MP.classList.add('hide');toMenu();if(msg)toast(msg)}
function goLobby(){clearBattle();setPause(false);$('touchControls').classList.add('hide');mode='menu';$('hud').classList.add('hide');$('end').classList.add('hide');MP.classList.remove('hide');show(sel);renderLobby()}

// ---- race sync ----
function finishCar(c,pos,time){if(c===pl()&&battle?.normal)showGun(false);c.fin=pos;c.ftime=time;
 if(c===pl()){c.ai=true;$('end').classList.remove('hide');$('eh').textContent=(pos==1?'You win, ':'P'+pos+', ')+who();$('end').querySelector('h1').style.fontSize='40px';
  $('et').textContent=`Finished in ${fmt(time)}. `+(net?'Waiting for the others to finish.':'Choose another car or race again.')}
 if(c===pl()&&storyActive)storyResult(pos===1);
 if(net)updBoard()}
function updBoard(){const b=$('board');b.textContent='';cars.filter(c=>c.fin).sort((x,y)=>x.fin-y.fin).forEach(c=>{const d=document.createElement('div');d.textContent=`${c.fin}. ${c.pname||c.d.n+' (AI)'} · ${fmt(c.ftime)}`;b.appendChild(d)})}
function lapDone(c){if(net?.lan){c.fsent=1;c.ai=true;net.finished.push([c.i,rt]);return}if(!net){finishCar(c,++finN,rt);return}
 if(net.host){const pos=++finN;finishCar(c,pos,rt);bcCtl({t:'fin',car:c.i,pos,time:rt})}
 else{c.fsent=1;c.ai=true;sendCtl(net.ch.ctl,{t:'fin',time:rt})}}
// state: [car, seq, x, z, heading, speed, roll, pitch, steer, slip, lap, trackIndex, flags]
function packState(c){const u=c.u||{};return[c.i,net.seq,+c.pos.x.toFixed(2),+c.pos.z.toFixed(2),+c.h.toFixed(3),+c.v.toFixed(2),+c.roll.toFixed(3),+c.pit.toFixed(3),+(u.steer||0).toFixed(2),+c.slip.toFixed(3),c.lap,c.idx,(c.dr?1:0)|(c.nit?2:0)|(u.brk>0?4:0)|((c.fireCode||0)<<3)]}
function netRecv(a){const c=all[a[0]];if(!c||!c.remote||!c.net)return;const n=c.net;if(a[1]<=n.seq)return;
 const now=performance.now();if(n.t>0)n.prev={t:n.t,x:n.x,z:n.z,h:n.h,v:n.v,roll:n.roll,pit:n.pit,st:n.st,slip:n.slip};
 n.seq=a[1];n.t=now;n.raw=a;n.x=a[2];n.z=a[3];n.h=a[4];n.v=a[5];n.roll=a[6];n.pit=a[7];n.st=a[8];n.slip=a[9];n.lap=a[10];n.idx=a[11];n.f=a[12];receiveGun(c,n.f)}
function netStep(c,dt){const n=c.net;if(!n||n.seq<0){c.v=0;sync(c);return}
 const now=performance.now(),target=now-75,k=1-Math.exp(-dt*22);let tx=n.x,tz=n.z,th=n.h,tv=n.v,tr=n.roll,tp=n.pit,ts=n.st,tsp=n.slip;
 if(n.prev&&n.t>n.prev.t){const a=clamp((target-n.prev.t)/(n.t-n.prev.t),0,1);if(target<=n.t){tx=n.prev.x+(n.x-n.prev.x)*a;tz=n.prev.z+(n.z-n.prev.z)*a;th=n.prev.h+wrap(n.h-n.prev.h)*a;tv=n.prev.v+(n.v-n.prev.v)*a;tr=n.prev.roll+(n.roll-n.prev.roll)*a;tp=n.prev.pit+(n.pit-n.prev.pit)*a;ts=n.prev.st+(n.st-n.prev.st)*a;tsp=n.prev.slip+(n.slip-n.prev.slip)*a}}
 if(target>n.t){const ex=Math.min(.09,(target-n.t)/1000),mh=n.h-n.slip;tx+=Math.sin(mh)*n.v*ex;tz+=Math.cos(mh)*n.v*ex}
 const age=Math.max(0,(now-n.t)/1000);if(age>.35)tv*=Math.max(0,1-(age-.35)*2.5);
 if(Math.hypot(tx-c.pos.x,tz-c.pos.z)>35){c.pos.x=tx;c.pos.z=tz}else{c.pos.x+=(tx-c.pos.x)*k;c.pos.z+=(tz-c.pos.z)*k}
 c.h+=wrap(th-c.h)*k;c.v=tv;c.roll+=(tr-c.roll)*k;c.pit+=(tp-c.pit)*k;c.st=ts;c.slip=tsp;c.lap=n.lap;c.idx=n.idx;c.pos.y=onDeck(c.pos,c.idx);c.prog=n.lap*N+n.idx;c.dr=!!(n.f&1);c.nit=!!(n.f&2);
 for(const w of c.m.wh){w.sp.rotation.x+=c.v*dt/(w.r||.36);if(w.f)w.pv.rotation.y=c.st*(c.d.type==='bike'?.18:.45)}
 c.m.tail.emissiveIntensity=(n.f&4)?5:1;effects(c,c.h-c.slip,dt);sync(c)}
function netTick(dt){if(net.dead||mode!='race')return;net.acc+=dt;if(net.acc<1/30)return;net.acc=0;net.seq++;
 if(net.host){const a=[];cars.forEach(c=>{if(c.remote){if(c.net&&c.net.raw)a.push(c.net.raw)}else a.push(packState(c))});const s=JSON.stringify({a});
  net.slots.forEach(sl=>{const ch=sl.ch&&sl.ch.st;if(sl.player&&ch&&ch.readyState=='open'&&ch.bufferedAmount<32768)ch.send(s)})}
 else{const ch=net.ch&&net.ch.st;if(ch&&ch.readyState=='open'&&ch.bufferedAmount<32768)ch.send(JSON.stringify({a:[packState(pl())]}))}}

$('hostb').onclick=()=>{audio();showMP(true)};$('joinb').onclick=()=>{audio();showMP(false)};
$('mpleave').onclick=()=>leaveRoom();$('gjoin').onclick=joinRoom;if(navigator.share){$('gshare').classList.remove('hide');$('gshare').onclick=()=>shareTa($('gcode'))}$('gin').onpaste=()=>setTimeout(()=>{if(!$('gjoin').disabled&&/^[SZR][\w-]{20,}$/.test($('gin').value.replace(/\s+/g,'')))joinRoom()},0);$('gcopy').onclick=()=>copyTa($('gcode'),$('gcopy'));
$('lprev').onclick=()=>lobbyCar(-1);$('lnext').onclick=()=>lobbyCar(1);$('startb').onclick=hostStart;
if(!window.RTCPeerConnection){$('hostb').disabled=$('joinb').disabled=true}

// One room per local helper. All race requests are same-origin and stay on the LAN.
const wifi=window.XION_LAN_CONFIG||null;
let wifiIndex=0;
function inviteDisplay(){
 const link=wifi.links[wifiIndex]+'?map='+MAP_ID+'&mode='+RACE_MODE;
 const qr=qrcode(0,'M');qr.addData(link);qr.make();
 $('wifiQR').innerHTML=qr.createSvgTag(4,16);
 $('wifiURL').textContent=link;
 $('changeIP').classList.toggle('hide',wifi.links.length<2)
}
$('changeIP').onclick=()=>{wifiIndex=(wifiIndex+1)%wifi.links.length;inviteDisplay()};
function wifiMenu(){
 $('menu').classList.add('hide');MP.classList.remove('hide');
 for(const id of ['hv','gv','lob','wifiShare'])$(id).classList.add('hide');
 $('wifiSetup').classList.toggle('hide',!!wifi);
 $('mpt').textContent='Wi-Fi race';
 $('mps').textContent=wifi?'Connecting to the room…':'Up to four players on one private Wi-Fi network.';
 $('mpleave').textContent=wifi?'Leave room':'Back';
 if(!wifi)return;
 const n=net={lan:true,host:wifi.host,id:-1,players:[],slots:[],seq:0,race:0,key:'',pending:'join',finished:[],last:Date.now(),busy:false};
 if(n.host)inviteDisplay();
 pump(n)
}
function wifiExit(msg){
 const n=net;if(!n||!n.lan)return;
 clearTimeout(n.timer);n.dead=true;
 if(n.key)fetch('./play',{method:'POST',body:JSON.stringify({op:'leave',key:n.key}),keepalive:true}).catch(()=>{});
 $('wifiShare').classList.add('hide');$('again').disabled=false;
 net=null;all.forEach(c=>{c.remote=false;c.net=null;c.owner=-1});MP.classList.add('hide');toMenu();if(msg)toast(msg)
}
function wake(n,op){
 n.pending=op;clearTimeout(n.timer);if(!n.busy)pump(n)
}
async function pump(n){
 if(net!==n||n.dead||n.busy)return;
 n.busy=true;const op=n.pending||'sync';n.pending='';
 const data={op,key:n.key,race:n.race,car:n.choice??sel,host:n.host,setup:MAP_ID+'-'+RACE_MODE,name:who(),finished:n.finished};
 if(mode==='race'){n.seq++;data.state=cars.filter(c=>!c.remote).map(packState)}
 const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),3500);
 try{
  const res=await fetch('./play',{method:'POST',body:JSON.stringify(data),signal:ac.signal,cache:'no-store'});
  if(!res.ok)throw Error('Room unavailable');
  const r=await res.json();if(net!==n)return;
  if(r.error){wifiExit(r.error);return}
  n.last=Date.now();n.key=r.key;n.id=r.id;
  const changed=JSON.stringify(r.players)!==JSON.stringify(n.players);
  n.players=r.players;
  if(!r.grid.length){
   if(mode!=='menu'){goLobby();n.finished=[];$('again').disabled=false}
   const own=r.players.find(p=>p.id===n.id);
   if(own.car!==sel)show(own.car);
   if(!n.pending)n.choice=null;
   $('wifiShare').classList.toggle('hide',!n.host);$('lob').classList.remove('hide');
   $('mps').textContent=n.host?'Friends can scan this code with their phone camera.':'Connected · Choose your vehicle.';
   if(changed||op!=='sync'||n.retry)renderLobby()
  }else{
   if(r.race!==n.race||mode==='menu'){
    n.race=r.race;n.finished=[];n.seq=0;setPause(false);$('end').classList.add('hide');startRace(r.grid);
    $('again').disabled=!n.host;$('again').textContent=n.host?'Back to lobby':'Waiting for host'
   }
   for(const g of r.grid){
    const c=all[g.car];if(c.owner!==g.owner){c.owner=g.owner;c.pname=null;c.remote=!n.host;c.ai=n.host;c.net={seq:-1,t:0,raw:null};toast('A player left. AI took over.')}
   }
   r.states.forEach(netRecv);
   r.results.forEach(([id,time],i)=>{if(!all[id].fin)finishCar(all[id],i+1,time)})
  }
  n.retry=false
 }catch(err){
  if(net!==n)return;
  if(Date.now()-n.last>12000){wifiExit('Connection lost. Check Wi-Fi and rejoin the room.');return}
  if(!n.retry)toast('Reconnecting to Wi-Fi room…');n.retry=true;
  if(!n.pending)n.pending=op
 }finally{
  clearTimeout(timeout);n.busy=false;
  if(net===n)n.timer=setTimeout(()=>pump(n),n.retry?550:n.pending?0:mode==='menu'?350:32)
 }
}
addEventListener('pagehide',()=>{if(net?.lan&&net.key)navigator.sendBeacon('./play',JSON.stringify({op:'leave',key:net.key}))});
$('wifiBtn').onclick=()=>{audio();wifiMenu()};
if(wifi){
 $('wifiBtn').textContent=wifi.host?'Open Wi-Fi room':'Rejoin room';
 $('installApp').classList.add('hide');
 $('mapPick').disabled=$('modePick').disabled=!wifi.host;
 $('legacy').classList.add('hide');
 $('intro').querySelector('.press').textContent=wifi.host?'Tap to host a Wi-Fi race':'Tap to join the race';
}

// ---- animated intro ----
let introOn=true,introT=0,introCar=-1;
(function(){const el=$('intro'),box=el.querySelector('.streaks');
for(let i=0;i<16;i++){const s=document.createElement('i');s.style.top=(10+Math.random()*80)+'%';s.style.width=(120+Math.random()*260)+'px';s.style.animationDuration=(.7+Math.random()*1.1)+'s';s.style.animationDelay=(-Math.random()*2)+'s';s.style.opacity=.25+Math.random()*.5;box.appendChild(s)}
const tips=chillLink?[['Chill Mode','Pick a car or bike and follow the city lights.'],['Cruise control','Let the vehicle steer. Take the wheel whenever you want.']]:[['8 cars + 5 motorcycles','Choose a supercar or a red-and-white racing motorcycle.'],['Drift for nitro','Hold Space through corners to charge, then hit Shift to blast off.'],[LAPS+' '+(LAPS===1?'lap':'laps')+' · 3 rivals','Beat the AI grid as the sun goes down.'],['Race your friends','Up to 4 players over the same Wi‑Fi. No servers needed.']];
let ti=0;const tt=$('itip');
function tip(){tt.classList.remove('in');void tt.offsetWidth;tt.innerHTML='<b>'+tips[ti][0]+'</b><span>'+tips[ti][1]+'</span>';tt.classList.add('in');ti=(ti+1)%tips.length}
setTimeout(tip,2400);setInterval(()=>{if(introOn)tip()},2800);
el.addEventListener('click',()=>endIntro())})();
function endIntro(){if(!introOn||(!mobileMode&&!wifi&&introT<.25))return;introOn=false;try{audio()}catch(e){}const el=$('intro');el.classList.add('out');setTimeout(()=>el.classList.add('hide'),900);$('menu').classList.remove('hide');$('menu').classList.add('menuin');preFight=launchBike??equipped;if(fightWanted())toggleBattleMenu();else show(launchBike??equipped);if(wifi)wifiMenu()}

let garageOpen=false,studioScene,preview,model=0,drafts={},tabIndex=0,angle=.91,elevation=.29,zoom=1,spin=false,drag=null,dirty=false;
const gc=new THREE.PerspectiveCamera(36,1,.04,85);
function setupScene(){
 const scene=studioScene=new THREE.Scene();scene.environment=S.environment;scene.background=new THREE.Color(0x171c27);
 const wall=cv(1024,512,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h);
  for(const [t,c] of [[0,'#10121b'],[.42,'#202633'],[.8,'#424e60'],[.97,'#313d4c'],[1,'#141a25']])g.addColorStop(t,c);
  x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=64){x.fillStyle='#111620';x.fillRect(i,0,2,h);x.fillStyle='#ffffff20';x.fillRect(i+2,0,1,h)}
  x.fillStyle='#101925';x.fillRect(0,413,w,25);x.fillStyle='#ffb562';x.fillRect(0,423,w,3);
  for(let i=0;i<w;i+=256){x.fillStyle='#e7f1ff';x.fillRect(i+22,305,7,102);x.fillRect(i+35,305,3,102)}
 });wall.repeat.set(3,1);
 const room=new THREE.Mesh(new THREE.CylinderGeometry(13,13,12,128,1,true),new THREE.MeshBasicMaterial({side:THREE.BackSide,map:wall,toneMapped:false}));room.position.y=5.98;scene.add(room);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(16,128).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x07090e,metalness:.12,roughness:.82,envMapIntensity:.15}));floor.position.y=-.055;scene.add(floor);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(3.78,3.82,.14,128),new THREE.MeshStandardMaterial({color:0x10141b,metalness:.24,roughness:.57,envMapIntensity:.29}));base.position.y=-.07;scene.add(base);
 for(const [r,width,color] of [[3.57,.014,0xffab54],[3.64,.009,0x8a919e],[3.76,.012,0x18191e]]){
 const ring=new THREE.Mesh(new THREE.RingGeometry(r,r+width,160).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,toneMapped:false}));ring.position.y=.002;scene.add(ring)}
 scene.add(new THREE.HemisphereLight(0xe1eeff,0x685847,1.1));
 for(const [x,y,z,c,intensity] of [[4,6,4,0xfff4e7,3.1],[-4,4,-3,0xaccfff,3.4],[1,2,-5,0xffb26d,1.1]]){
 const light=new THREE.DirectionalLight(c,intensity);light.position.set(x,y,z);scene.add(light)}
}
function updateModel(){
 const next=assemble(model,drafts[model]);
 if(preview)releaseModel(preview);preview=next;
 const d=factory[model],pad=new THREE.Mesh(new THREE.PlaneGeometry(d.w*1.94,d.L*1.5).rotateX(-Math.PI/2),(d.type==='bike'?bikeShade:shadeMat).clone());
 pad.position.y=.012;next.g.add(pad);studioScene.add(next.g);dirty=false
}
function drawGarage(dt){
 if(dirty)updateModel();if(spin)angle+=dt*.34;
 const rect=$('studio').getBoundingClientRect(),d=factory[model],bike=d.type==='bike',aspect=rect.width/Math.max(rect.height,1);
 const distance=Math.max((bike?1.33:1.38)*d.L,d.L*(bike?1.86:2.12)/aspect)/zoom,target=bike?.82:d.body?d.hh*.48:.61;
 gc.aspect=innerWidth/innerHeight;gc.setViewOffset(innerWidth,innerHeight,(innerWidth-rect.width)/2-rect.left,(innerHeight-rect.height)/2-rect.top,innerWidth,innerHeight);
 const scale=rect.height/innerHeight;
 gc.fov=2*Math.atan(Math.tan(Math.PI/10)/scale)*180/Math.PI;gc.updateProjectionMatrix();
 gc.position.set(distance*Math.cos(elevation)*Math.sin(angle),target+distance*Math.sin(elevation),distance*Math.cos(elevation)*Math.cos(angle));gc.lookAt(0,target,0);
 R.render(studioScene,gc)
}
const paints=['#ff710c','#db1628','#fc436e','#ffcb27','#f4f4f1','#8e98a5','#16191f','#06070a','#852cce','#2441d9','#32b9ff','#00bfb3','#0e8050','#97dc23','#b48b56'];
const looks=[
 ['Midnight',{paint:'#101621',accent:'#46dfff',rim:'#596174',glow:1,neon:'#239aff',finish:2,graphics:3,kit:2,wing:2}],
 ['Heritage',{paint:'#0c5948',rim:'#c59a52',accent:'#ffefd1',finish:0,graphics:1,wing:1,kit:1,glow:0}],
 ['Circuit',{paint:'#e31827',accent:'#f7f6ea',rim:'#25262b',finish:0,graphics:2,kit:2,wing:2,lip:1,glow:0}],
 ['Glacier',{paint:'#d4e7ef',accent:'#3270ed',rim:'#91aec7',finish:1,graphics:3,kit:1,wing:1,glow:1,neon:'#44d8ff'}]
];
function renderControls(){
 const bike=factory[model].type==='bike',b=drafts[model],root=$('controls');
 root.replaceChildren();root.scrollTop=0;$('modelTitle').textContent=factory[model].n;$('modelList').value=model;
 const element=(parent,tag,txt,cls)=>{const el=document.createElement(tag);el.className=cls||'';if(txt!==undefined)el.textContent=txt;parent.appendChild(el);return el};
 const button=(p,t,fn,active=false)=>{const el=element(p,'button',t,active?'active':'');el.onclick=fn;return el};
 const tabs=$('gTabs');tabs.replaceChildren();
 ['Paint','Body','Wheels','Lights',bike?'Rider':'Cabin','Tuning'].forEach((name,i)=>button(tabs,name,()=>{tabIndex=i;renderControls()},tabIndex===i));
 function field(title){const box=element(root,'div',undefined,'gfield'),label=element(box,'label',title),out=element(label,'output');return {box,out,label}}
 function set(k,v){b[k]=v;dirty=true;
  if(k==='neon'&&!b.glow){b.glow=1;const buttons=root.querySelectorAll('.gopts button');buttons[0].classList.remove('active');buttons[1].classList.add('active')}
 }
 function options(title,key,labels){
  const row=element(field(title).box,'div',undefined,'gopts');
  labels.forEach((t,i)=>button(row,t,()=>{set(key,i);Array.from(row.children).forEach((el,n)=>el.classList.toggle('active',i===n))},b[key]===i))
 }
 function color(title,k){
  const {box,out,label}=field(title),row=element(box,'div',undefined,'colors');
  function mark(v){out.textContent=v;picker.value=v;Array.from(row.children).forEach((el,i)=>el.classList.toggle('picked',paints[i]===v))}
  paints.forEach(hex=>{const el=button(row,'',()=>{set(k,hex);mark(hex)});el.style.background=hex;el.title=title+' '+hex;el.setAttribute('aria-label',el.title)});
  const picker=element(row,'input');picker.type='color';picker.id='shade-'+k;label.htmlFor=picker.id;picker.title='Custom '+title;picker.setAttribute('aria-label',picker.title);
  picker.oninput=()=>{set(k,picker.value);mark(picker.value)};mark(b[k])
 }
 function slider(title,k,min,max,factor){
  const {box,out,label}=field(title),input=element(box,'input');input.type='range';input.min=min;input.max=max;input.value=b[k];input.id='level-'+k;label.htmlFor=input.id;
  const read=()=>out.textContent=factor?'+'+(b[k]*factor).toFixed(1)+'%':b[k]+'%';
  input.oninput=()=>{b[k]=+input.value;if(!factor)dirty=true;read()};read()
 }
 if(tabIndex===0){
  const row=element(field('Quick styles').box,'div',undefined,'gopts');
  looks.forEach(([name,v])=>button(row,name,()=>{Object.assign(b,v);dirty=true;renderControls()}));
  color('Body paint','paint');options('Finish','finish',['Gloss','Matte','Metallic','Chrome']);color('Accent','accent');
  options('Graphics','graphics',['Stock','Twin','Wide','Offset'])
 }else if(tabIndex===1){
  options(bike?'Winglets':'Rear spoiler','wing',['None','Sport','Race']);options(bike?'Lower fairing':'Aero kit','kit',bike?['Stock','Belly pan','Full']:['Stock','Splitter','Wide arches']);
  if(bike)options('Windscreen','screen',['Low','Sport','Tall']);
  slider(bike?'Screen tint':'Window tint','glass',10,85);color('Aero trim','trim');if(bike)color('Forks','fork')
 }else if(tabIndex===2){
  options('Wheel design','spokes',bike?['Five','Ten','Split','Sixteen']:['Five','Eight','Split','Sixteen']);color('Rims','rim');color('Brake calipers','brake');options('Accent rim stripe','lip',['Off','On'])
 }else if(tabIndex===3){
  options('Underglow','glow',['Off','On']);color('Glow color','neon');color('Headlights','headlight');color('Tail lights','rear')
 }else if(tabIndex===4){
  color(bike?'Suit panels':'Upholstery','seat');color('Helmet','helmet');color('Visor','visor');color('Racing suit','suit')
 }else{
  element(root,'p','Tuning applies to your solo races. Multiplayer uses factory performance for every racer.');
  for(const spec of [['Top speed','speed',2.4],['Acceleration','power',4],['Steering response','turn',3],['Brake force','stop',5],['Nitro thrust','nitro',6]])slider(spec[0],spec[1],0,5,spec[2])
 }
}
function selectGarage(i){
 model=(i+factory.length)%factory.length;if(fightWanted()&&factory[model].type!=='bike')model=8;drafts[model]??={...(saved[model]||defaults(model))};zoom=1;dirty=true;renderControls()
}
function exitGarage(apply){
 if(apply){
  for(const [key,b] of Object.entries(drafts)){
   const i=+key,c=all[i];saved[i]={...b};const next=assemble(i,b);next.contact=c.m.contact;releaseModel(c.m);c.m=next;S.add(next.g);
   c.d.col=parseInt(b.paint.slice(1),16);
  }
  equipped=model;sel=model;
  try{localStorage.setItem(storageKey,JSON.stringify({index:model,builds:saved}));toast('Garage saved · '+factory[model].n+' equipped')}catch{toast('Equipped for this session. Browser storage unavailable.')}
 }
 if(preview)releaseModel(preview);preview=null;garageOpen=false;drag=null;
 $('garage').classList.add('hide');$('menu').classList.remove('hide');show(sel);$('openGarage').focus({preventScroll:true})
}
for(const name of classes){const group=document.createElement('optgroup');group.label=name;factory.forEach((d,i)=>{if(vehicleClass(d)!==name)return;const o=document.createElement('option');o.value=i;o.textContent=d.n;group.appendChild(o)});$('modelList').appendChild(group)}
$('openGarage').onclick=()=>{
 $('modelList').disabled=false;for(const o of $('modelList').options)o.disabled=fightWanted()&&factory[+o.value].type!=='bike';if(!studioScene)setupScene();garageOpen=true;drafts={};angle=.91;elevation=.29;tabIndex=0;setSpin(false);
 $('menu').classList.add('hide');$('garage').classList.remove('hide');vb.style.display='none';selectGarage(sel);$('modelList').focus()
};
$('gPrev').onclick=()=>selectGarage(model-1);$('gNext').onclick=()=>selectGarage(model+1);
$('modelList').onchange=e=>selectGarage(+e.target.value);
$('applyBuild').onclick=()=>exitGarage(true);$('cancelBuild').onclick=()=>exitGarage(false);
$('undoBuild').onclick=()=>{drafts[model]=defaults(model);dirty=true;renderControls()};
function setSpin(on){spin=on;$('spin').classList.toggle('active',spin);$('spin').textContent=spin?'Stop rotation':'Auto rotate'}
$('spin').onclick=()=>setSpin(!spin);
for(const [id,a] of [['frontView',0],['sideView',Math.PI/2],['rearView',Math.PI]])$(id).onclick=()=>{setSpin(false);angle=a;elevation=.22};
const zoomBy=n=>zoom=clamp(zoom+n,.74,1.65);
$('zoomIn').onclick=()=>zoomBy(.12);$('zoomOut').onclick=()=>zoomBy(-.12);
const studio=$('studio');
studio.onwheel=e=>{e.preventDefault();zoomBy(-Math.sign(e.deltaY)*.08)};
studio.onpointerdown=e=>{if(e.target.closest('button'))return;setSpin(false);drag=[e.clientX,e.clientY,angle,elevation];studio.setPointerCapture(e.pointerId)};
studio.onpointermove=e=>{if(drag){angle=drag[2]-(e.clientX-drag[0])*.009;elevation=clamp(drag[3]+(e.clientY-drag[1])*.006,.065,1.25)}};
studio.onpointerup=studio.onpointercancel=studio.onlostpointercapture=()=>drag=null;

const crew=[
 ['Faiz','Leader · Reality control','Super speed, time freeze, energy shield, teleportation and super strength. XION Mode combines all five for 20 seconds.',0x191b21,0xa32924,0x202634,0xb2724d],
 ['Candy','Drone specialist','Deploy a scouting drone for a live overhead view of the circuit and nearby vehicles.',0xd45219,0x201d1c,0x28272b,0xba7651],
 ['Sujal','Enforcer','Use a ground strike to clear nearby traffic and push parked vehicles away.',0x535638,0x302f29,0xab8961,0x894d31],
 ['Prasad','Precision driver','Engage precision steering with improved braking and a tighter turning radius while driving.',0xe3ded1,0x213d79,0x17171b,0xc88d68]
];
let raceCrew=0;try{raceCrew=Math.max(0,Math.min(3,Number(localStorage.getItem('xion.raceCrew'))||0))}catch{}
let raceOutfit=false;try{raceOutfit=localStorage.getItem('xion.raceOutfit')==='original'}catch{}
function applyRaceCrew(c,id,outfit=null){
 const info=crew[id],m=c.m,p=m.parts,bike=c.d.type==='bike';
 c.crewId=id;
 if(m.originalCrew){releaseModel(m.originalCrew);m.originalCrew=null}
 m.driver.visible=m.head.visible=!raceOutfit;
 if(raceOutfit){const avatar=outfit?XionRetail.wear(id,outfit):makeWalker(id);avatar.seated(bike);if(m.coupe||c.d.body)avatar.g.position.add(m.driver.position);m.g.add(avatar.g);m.originalCrew=avatar;}
 p.suit.color.copy(linearColor(info[3]));p.helmet.color.copy(linearColor(info[4]));if(m.crewAccent)m.crewAccent.color.copy(linearColor(info[4]));
 // Character-specific helmet identification, keeping protective racing equipment.
 if(m.crewMark){m.crewMark.parent?.remove(m.crewMark);m.crewMark.geometry.dispose();m.crewMark.material.map.dispose();m.crewMark.material.dispose()}
 const cv=document.createElement('canvas');cv.width=256;cv.height=96;const x=cv.getContext('2d');x.fillStyle='#141820';x.fillRect(0,0,256,96);x.fillStyle='#ffffff';x.font='bold 45px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(info[0].toUpperCase(),128,48);const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
 const mark=new THREE.Mesh(new THREE.PlaneGeometry(.155,.052),new THREE.MeshStandardMaterial({map:tex,roughness:.33}));
 mark.rotation.y=Math.PI;mark.position.set(bike?0:.3,bike?1.514:.92,bike?.018:-.633);m.head.add(mark);m.crewMark=mark;
}
const raceCrewBar=document.createElement('div');raceCrewBar.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin:8px 0';$('chips').after(raceCrewBar);
const raceCrewButtons=crew.map((info,id)=>{const b=document.createElement('button');b.textContent=info[0];b.style.cssText='flex:1;padding:7px 4px;background:#17202c;color:white;border:1px solid #657489;border-radius:5px;font-weight:700';b.onclick=()=>{raceCrew=id;try{localStorage.setItem('xion.raceCrew',id)}catch{}refreshRaceCrew();applyRaceCrew(pl(),id)};raceCrewBar.appendChild(b);return b});
function refreshRaceCrew(){raceCrewButtons.forEach((b,i)=>{b.style.borderColor=i===raceCrew?'#ff943c':'#657489';b.setAttribute('aria-pressed',i===raceCrew)})}
refreshRaceCrew();
const outfitBar=document.createElement('div');outfitBar.style.cssText='display:flex;gap:6px;margin:6px 0';raceCrewBar.after(outfitBar);
const outfitButtons=['Racing suit','Without suit'].map((label,i)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='flex:1;padding:7px;background:#17202c;color:white;border:1px solid #657489;border-radius:5px';b.onclick=()=>{raceOutfit=!!i;try{localStorage.setItem('xion.raceOutfit',raceOutfit?'original':'suit')}catch{}refreshOutfit();applyRaceCrew(pl(),raceCrew)};outfitBar.appendChild(b);return b});
function refreshOutfit(){outfitButtons.forEach((b,i)=>{b.style.borderColor=!!i===raceOutfit?'#ff943c':'#657489';b.setAttribute('aria-pressed',!!i===raceOutfit)})}refreshOutfit();
function makeWalker(i,bald=false,suited=false){return XionCrew.create(i,bald,suited)}
const abilities=['Super speed','Freeze time','Shield','Teleport','Lift vehicle'];
let roam=null,choosing=false,pickCrew=0,portAzure=null;
function chooseCrew(i){
 pickCrew=i;$('crewSkill').textContent=crew[i][2];
 Array.from($('crewCards').children).forEach((b,j)=>b.classList.toggle('selected',i===j))
}
crew.forEach(([name,role],i)=>{
 for(const parent of ['crewCards','crewKeys']){
  const b=document.createElement('button');b.style.setProperty('--px',(i*100/3)+'%');b.title=name;b.setAttribute('aria-label',name);
  b.innerHTML='<i class="portrait"></i>'+(parent==='crewCards'?'<h3>'+name+'</h3><span>'+role+'</span>':(i+1)+' '+name);
  b.onclick=()=>parent==='crewCards'?chooseCrew(i):switchHero(i);$(parent).appendChild(b)
 }
});
$('portTime').value=future||MAP_ID==='metro'?'aurora':MAP_ID==='sunset'||MAP_ID==='fortress'?'sunset':'coast';
$('portTime').onchange=()=>{$('mapPick').value=$('portTime').value;$('mapPick').onchange()};
function toggleCityView(){
 if(!roam?.city||roam.map||roam.board||roam.law?.detained)return;
 if(roam.car)roam.pov=!roam.pov;
 else roam.closeView=!roam.closeView
}
$('portCamera').onclick=toggleCityView;
$('worldPick').onchange=()=>pickMode('world');
$('openWorld').onclick=()=>{if(mobileMode)return;choosing=true;chooseCrew(raceCrew);
 $('spawn').textContent=$('worldPick').value==='city'?'Enter Xion City →':'Enter circuit →';
 $('menu').classList.add('hide');$('crewScreen').classList.remove('hide')};
$('crewBack').onclick=()=>{choosing=false;$('menu').classList.remove('hide');$('crewScreen').classList.add('hide')};
function resetKeys(){for(const k in keys)keys[k]=0}
let savedCircuitShadow;
function worldGraphics(enabled,circuit=false){
 if(!!R.freeRoamUltra===enabled)return;
 R.freeRoamUltra=enabled;
 const scale=renderCap();
 if(renderScale!==scale){renderScale=scale;R.setPixelRatio(scale)}
 // The circuit is shared with Race. Its original shadow map is restored on exit.
 if(enabled&&circuit){
  savedCircuitShadow=sun.shadow;
  sun.shadow=savedCircuitShadow.clone();
  sun.shadow.mapSize.setScalar(Math.min(4096,R.capabilities.maxTextureSize))
 }else if(savedCircuitShadow){
  sun.shadow.map?.dispose();sun.shadow=savedCircuitShadow;savedCircuitShadow=null
 }
}
function startWorld(){
 if(!storyActive&&mobileMode)return;
 if(!storyActive)worldGraphics(true,$('worldPick').value==='track');
 choosing=false;mode='roam';weatherButton.style.display='none';resetKeys();$('crewScreen').classList.add('hide');$('roam').classList.remove('hide');$('pb').classList.add('hide');vb.style.display='none';$('menu').classList.add('hide');
 const city=!storyActive&&$('worldPick').value==='city'?(portAzure??=createPortAzure()):null;
 const home=N-29,bike=all.find(c=>c.d.type==='bike'),park=[pl(),pl().d.type==='bike'?all[0]:bike];
 if(city)for(let j=0;j<park.length;j++){
  const i=city.business.selected(pickCrew,park[j].d.type==='bike');
  if(i!=null)park[j]=all[i]
 }
 const available=all.filter(c=>!park.includes(c));
 const traffic=[...available.filter(c=>c.d.type==='bike').slice(0,2),available.find(c=>c.d.type!=='bike')];
 cars=[...park,...traffic];
 all.forEach(c=>{c.m.g.visible=cars.includes(c);c.m.contact.visible=c.m.g.visible;c.ai=false;c.remote=false;c.fin=0;c.n=1;c.slip=0;c.fsent=0;applyTune(c,park.includes(c));setDriver(c,!park.includes(c))});
 park.forEach((c,j)=>placeAt(c,home+j*3,5));
 traffic.forEach((c,i)=>{c.route=(home+6+i*8)%N;placeAt(c,Math.floor(c.route),-4)});
 roam={id:0,pos:P[home].clone().addScaledVector(Nm[home],2.65),heading:HD[home],idx:home,y:0,vy:0,pace:0,time:0,worldT:0,active:0,freeze:0,speed:0,guard:0,ult:0,cool:0,drone:0,stun:0,park,traffic,flying:[],orbit:0};
 if(!storyActive)startBikeGuns(cars.filter(c=>c.d.type==='bike'),true);
 roam.city=city;
 if(!storyActive)traffic.forEach((c,i)=>XionStreetWear.mount(c,i+1));
 switchHero(pickCrew);
 if(city){
  roam.city.enter(roam);
  roam.law=roam.city.law??=createStreetPlay(roam.city);
  roam.law.start(roam)
 }
 C.clearViewOffset();C.near=.08;marks.count=0;fx.forEach(q=>{q.s.visible=false;q.t=0});
}
function setDriver(c,on){c.m.driver.visible=on&&!c.m.originalCrew;c.m.head.visible=on&&!c.m.originalCrew;if(c.m.originalCrew)c.m.originalCrew.g.visible=on}
function switchHero(i){
 const a=roam;if(!a||a.board||a.law?.detained)return;
 if(a.held)throwCar(false);
 if(a.avatar)releaseModel(a.avatar);
 a.evade=null;a.action=null;a.travel=0;a.turn=0;a.land=0;a.id=i;a.avatar=a.city?a.city.business.avatar(i):makeWalker(i);(a.city?.scene||S).add(a.avatar.g);a.avatar.g.visible=!a.car;
 a.freeze=a.speed=a.guard=a.ult=a.drone=a.active=0;a.orbit=0;
 Array.from($('crewKeys').children).forEach((el,j)=>el.classList.toggle('selected',i===j));
 $('cyclePower').classList.toggle('hide',!!i);$('ultimate').classList.toggle('hide',!!i);
 if(a.car)driverColors(a.car,i);
 $('teleport').classList.add('hide');a.map=false
}
function driverColors(c,id){
 const outfit=roam?.city?.business.outfit(id);
 if(!storyActive)XionStreetWear.mount(c,id,outfit||XionStreetWear.outfit(id));else applyRaceCrew(c,id,outfit);
 const [jacket,trim]=outfit?.palette||crew[id].slice(3,5);
 const p=c.m.parts;p.helmet.color.copy(linearColor(jacket));p.suit.color.copy(linearColor(jacket));
 if(c.d.type==='bike')p.seat.color.copy(linearColor(trim))
}
function resetDriver(c){
 const b=saved[c.i]||defaults(c.i),p=c.m.parts;
 for(const k of ['helmet','suit','seat'])p[k].color.copy(linearColor(b[k]))
}
function leaveWorld(){
 const a=roam;if(!a)return;const wasStory=storyActive;a.board?.cancel();releaseLook();a.law?.exit();a.city?.exit(a);worldGraphics(false);clearBattle();storyFootClear();
 releaseModel(a.avatar);for(const c of cars){XionStreetWear.restore(c);setDriver(c,true);resetDriver(c);c.m.contact.visible=false;c.m.g.visible=false;placeAt(c,N-14,0)}
 resetKeys();roam=null;$('roam').classList.add('hide');$('teleport').classList.add('hide');$('g').style.filter='';if(gn)gn.gain.value=0;
 for(const q of fx){q.t=0;q.s.visible=false}cars=all.slice(0,4);toMenu();if(wasStory){storyExit();storyMenu()}
}
// Keep the two Free Roam parking slots and the traffic roster disjoint. A
// showroom model can already be on the road as one of the three local racers.
function changeCityRide(a,{ride,old,x,z,h}){
 const bike=ride.d.type==='bike',city=a.city;
 if(!bike)city.rides.clearTrim();
 if(ride!==old){
  const index=a.traffic.indexOf(ride);
  if(bike)clearBattle();
  if(index>=0){
   const moving=city.traffic.find(v=>v.racer===ride);
   // A short substitute leaves the existing road footprint clear.
   const spare=[old,...all.filter(c=>!cars.includes(c))].filter(c=>(c.d.type==='bike')===bike)
    .sort((a,b)=>a.d.L-b.d.L)[0];
   a.traffic[index]=moving.racer=spare;moving.model=spare.i;moving.kind=bike?2:0;
   spare.inCity=true;spare.idx=a.idx;spare.v=moving.v;spare.h=moving.h;
   spare.pos.copy(moving.pos);spare.roll=spare.pit=spare.st=spare.slip=0;
   spare.m.g.visible=spare.m.contact.visible=moving.placed;
   city.scene.add(spare.m.g,spare.m.contact);
   applyTune(spare,false);XionStreetWear.mount(spare,index+1);setDriver(spare,true);sync(spare)
  }
  if(!a.traffic.includes(old)){
   old.inCity=false;old.m.g.visible=old.m.contact.visible=false;
   S.add(old.m.g,old.m.contact);XionStreetWear.restore(old);resetDriver(old);setDriver(old,true)
  }
  a.park[a.park.indexOf(old)]=ride;cars=[...a.park,...a.traffic];
  city.scene.add(ride.m.g,ride.m.contact);
  if(bike){
   startBikeGuns(cars.filter(c=>c.d.type==='bike'),true);
   city.scene.add(battle.group)
  }
 }
 ride.idx=a.idx;ride.m.g.visible=ride.m.contact.visible=true;
 applyTune(ride,true);setDriver(ride,false);city.place(ride,x,z,h)
}
function nearestRide(){
 const a=roam;return a.park.filter(c=>c!==a.held&&!a.flying.some(f=>f.c===c)).sort((x,y)=>x.pos.distanceToSquared(a.pos)-y.pos.distanceToSquared(a.pos))[0]
}
function interact(){
 if(storyFoot)return;const a=roam;if(a.held||a.y>0||a.map||a.board||a.law?.detained||a.evade||a.stun)return;
 if(a.city)a.lookPitch=0;
 if(a.car){
  const c=a.car;if(Math.abs(c.v)>4){toast('Brake to a stop before exiting.');return}
  if(a.city){XionMotion.board(a,c,true);return}
  c.v=0;c.pit=c.roll=0;a.pov=false;c.m.originalCrew?.look(true,0);sync(c);setDriver(c,false);resetDriver(c);a.car=null;a.avatar.g.visible=true;
  a.heading=c.h;a.idx=c.idx;a.pos.copy(c.pos);
  if(a.city){a.pos.x-=2*Math.cos(c.h);a.pos.z+=2*Math.sin(c.h);a.city.resolve(a.pos,.36)}
  else a.pos.addScaledVector(Nm[c.idx],c.lat>0?-2:2);a.orbit=0;if(gn)gn.gain.value=0;return
 }
 if(a.city){if(!a.city.cabs.enter())a.city.rides.use(a);return}
 const c=nearestRide();if(!c||a.pos.distanceTo(c.pos)>4.3){toast('Move closer or press Recall.');return}
 a.action=null;a.travel=0;a.pov=false;a.car=c;a.avatar.g.visible=false;setDriver(c,true);driverColors(c,a.id);a.orbit=0;a.drone=0;c.n=1;c.st=0
}
function recall(){
 const a=roam;if(storyFoot||a.held||a.car||a.board||a.law?.detained||a.flying.length)return;
 if(a.city)a.city.recall(a);else a.park.forEach((c,i)=>placeAt(c,(a.idx+i*3)%N,a.pos.clone().sub(P[a.idx]).dot(Nm[a.idx])>3?1:5));
 toast('Your car and bike are nearby.')
}
function throwCar(launch){
 const a=roam,c=a.held;if(!c)return;
 a.held=null;const dir=new THREE.Vector3(Math.sin(a.heading),0,Math.cos(a.heading));
 if(!launch){if(a.city)a.city.drop(c);else placeAt(c,(a.idx+2)%N,5);return}
 gesture(a,'throw',.54);a.flying.push({c,t:0,dir,origin:a.pos.clone()})
}
function gesture(a,kind,duration){
 if(!a.car)a.action={kind,duration,p:0}
}
function groundStrike(a){
 for(const c of cars)if(!c.fall&&c.pos.distanceTo(a.pos)<14&&!a.flying.some(f=>f.c===c)){
  if(a.park.includes(c))a.flying.push({c,t:0,origin:c.pos.clone(),dir:c.pos.clone().sub(a.pos).normalize(),push:true});
  else c.route=(c.route+9)%N
 }
 for(let k=0;k<36;k++)emit(a.pos.x,a.pos.y+.15,a.pos.z,Math.sin(k)*12,1,Math.cos(k)*12,0xffbc64,.21,.42,.25,true)
}
function useSkill(){
 const a=roam;if(a.map||a.board||a.evade||a.law?.detained)return;
 if(a.id===1){gesture(a,'drone',.82);a.drone=a.drone?0:12;return}
 if(a.id===2){
  if(a.car)return toast('Exit to use ground strike.');
  if(!a.action||a.action.kind!=='strike')gesture(a,'strike',.85);return
 }
 if(a.id===3){if(!a.car)return toast('Enter a vehicle to use precision driving.');a.focus=!a.focus;return}
 if(a.held){throwCar(true);return}
 if(a.active===0){gesture(a,'ultimate',.5);a.speed=8}
 if(a.active===1){gesture(a,'blast',.63);a.freeze=10}
 if(a.active===2){gesture(a,'blast',.84);a.guard=10}
 if(a.active===3){
  if(a.car)return toast('Exit to teleport.');
  if(a.city){a.city.showMap(a,true);return}
  a.map=true;resetKeys();$('teleport').classList.remove('hide');
  const ctx=$('destination').getContext('2d');ctx.fillStyle='#101929';ctx.fillRect(0,0,520,360);ctx.strokeStyle='#9cbad2';ctx.lineWidth=7;ctx.beginPath();
  P.forEach((p,i)=>{const [x,y]=mapXY(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.stroke();
  drawCut(ctx,mapXY);for(const c of [...a.park,{pos:a.pos}]){const [x,y]=mapXY(c.pos);ctx.fillStyle=c.d?'#ffbc63':'#4ce9ff';ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fill()}
 }
 if(a.active===4){
  const c=nearestRide();if(a.car||!c||a.pos.distanceTo(c.pos)>5)return toast('Stand beside your parked car or bike.');
  a.held=c;gesture(a,'lift',.74);a.liftOrigin=c.pos.clone()
 }
}
const mapXY=p=>[252+p.x*.62,97+p.z*.56];
$('destination').onclick=e=>{
 const a=roam,r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*520/r.width,y=(e.clientY-r.top)*360/r.height;
 let dist=Infinity;a.shortcut=false;
 for(const line of [P,cut])line.forEach((p,i)=>{const [u,v]=mapXY(p),q=Math.hypot(x-u,y-v);if(q<dist){dist=q;a.shortcut=line===cut;a.idx=i+(a.shortcut?fork:0)}});
 a.pos.copy(a.shortcut?cut[a.idx-fork]:P[a.idx]).addScaledVector(Nm[a.idx],2);a.heading=HD[a.idx];a.orbit=0;a.y=a.vy=0;gesture(a,'teleport',.67);$('cancelJump').click()
};
$('cancelJump').onclick=()=>{roam.map=false;$('teleport').classList.add('hide')};
function ultimate(){
 const a=roam;if(a.board||a.evade||a.law?.detained||a.id||a.cool>0)return;gesture(a,'ultimate',1.04);a.ult=20;a.cool=50;a.stun=0;
 toast('XION Mode · Q selects teleport or lift. F uses it.')
}
function cyclePower(){if(!roam.held)roam.active=(roam.active+1)%5}
function walkKey(e){
 const k=e.code,a=roam;
 if(choosing){if(k==='Escape')$('crewBack').click();else if(/^Digit[1-4]$/.test(k))chooseCrew(+k.at(-1)-1);return}
 if(!a)return;
 if(a.flight){e.preventDefault();if(!e.repeat)a.city.airport.key(k);return}
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(a.city&&k==='Escape'&&!a.map&&(lockedLook()||performance.now()-mouseReleaseTime<260)){releaseLook();return}
 if(a.city&&!a.map&&k==='Digit5'){a.city.palace.life.open();return}
 if(a.city&&!a.map&&a.city.cabs.key(k))return;
 if((a.board||a.law?.detained)&&k!=='Escape'&&k!=='KeyH'&&k!=='KeyM')return;
 if(a.city&&!a.map&&k==='KeyP'){a.city.business.open();return}
 if(a.city&&!a.map&&k==='KeyL'){lockedLook()?releaseLook():takeLook();return}
 if(a.city&&(k==='KeyM'||k==='Escape'&&a.map)){releaseLook();a.city.showMap(a,false);return}
 if(k==='Escape'){a.map?$('cancelJump').click():leaveWorld();return}
 if(a.map)return;keys[k]=1;
 if(a.city?.palace.key(k)||a.law?.key(k))return;
 if(a.city&&k==='KeyN'){a.city.palace.life.open(-5);return}
 if(a.city&&k==='KeyC')toggleCityView();
 if(/^Digit[1-4]$/.test(k))switchHero(+k.at(-1)-1);
 if(k==='KeyF'){if(storyFoot)storyFootAttack();else useSkill();}if(k==='KeyE')interact();if(k==='KeyX'){if(storyFoot)storyUltimate();else ultimate()}if(storyFoot&&k==='KeyG')storyFly();if(storyFoot&&k==='KeyH')storyFootAttack(true);if(storyFoot&&k==='KeyV')storyShield();if(storyFoot&&k==='KeyB'&&storyFoot.stamina>=20){storyFoot.stamina-=20;storyFoot.kind='dodge';storyFoot.anim=.42;a.guard=.45;a.pos.addScaledVector(new THREE.Vector3(Math.sin(a.heading),0,Math.cos(a.heading)),-3)}if(k==='KeyQ')cyclePower();if(k==='KeyR')recall();
 if(k==='Space'&&!a.car&&a.y===0)a.vy=a.law?.leap?12.5:5.8
}
$('spawn').onclick=startWorld;$('leaveWorld').onclick=leaveWorld;$('interact').onclick=interact;$('recall').onclick=recall;
$('firePower').onclick=()=>storyFoot?storyFootAttack():useSkill();$('cyclePower').onclick=cyclePower;$('ultimate').onclick=()=>storyFoot?storyUltimate():ultimate();
document.querySelectorAll('[data-w]').forEach(b=>{
 b.onpointerdown=e=>{if(e.pointerType==='touch')return;e.preventDefault();b.setPointerCapture(e.pointerId);walkKey({code:b.dataset.w,preventDefault(){}})};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys[b.dataset.w]=0
});
addEventListener('blur',resetKeys);
let orbitDrag=null,warpOrigin=null,mouseWalk=false,mouseReleaseTime=-1000;
const lockedLook=()=>document.pointerLockElement===$('g');
function clearMouse(){
 orbitDrag=null;mouseWalk=false;warpOrigin=null;
 keys.KeyJ=keys.KeyK=0
}
function releaseLook(){
 clearMouse();
 if(lockedLook())document.exitPointerLock()
}
function takeLook(){
 if(!roam?.city||roam.map||roam.law.detained)return;
 const fallback=()=>toast('Drag the scene to look around');
 try{
  if(!$('g').requestPointerLock)return fallback();
  $('g').requestPointerLock()?.catch(fallback)
 }catch{fallback()}
}
document.addEventListener('pointerlockchange',()=>{
 clearMouse();
 if(lockedLook()){
  if(!roam?.city||roam.map||roam.law.detained){releaseLook();return}
  toast('Mouse look · L to release')
 }else mouseReleaseTime=performance.now()
});
addEventListener('blur',releaseLook);
function turnLook(dx,dy,orbit=false){
 const a=roam;
 if(!a?.city||a.map||a.law.detained||a.board)return;
 a.manualLook=a.time;
 if(a.law.armed()){a.law.aimDrag(dx,dy);return}
 const rate=2.06/Math.max(360,innerHeight);
 if(a.car||orbit)a.orbit=wrap(a.orbit-dx*rate);
 else{a.heading=wrap(a.heading+a.orbit-dx*rate);a.orbit=0}
 a.lookPitch=clamp(a.lookPitch-dy*rate,-.89,.69)
}
document.addEventListener('mousemove',e=>{
 if(!lockedLook())return;
 // Some remote pointers warp to the origin after every event. Strip
 // those return trips and measure the delta between actual positions.
 let dx=e.movementX,dy=e.movementY;
 if(!dx&&!dy)return;
 if(!warpOrigin&&dx===-e.clientX&&dy===-e.clientY&&Math.hypot(dx,dy)>60){
  warpOrigin={x:e.clientX,y:e.clientY};return
 }
 if(warpOrigin){
  if(dx===-warpOrigin.x&&dy===-warpOrigin.y)return;
  if(dx>=0&&dy>=0){
   const previous=warpOrigin;warpOrigin={x:dx,y:dy};dx-=previous.x;dy-=previous.y
  }else warpOrigin=null
 }
 if(Math.abs(dx)>innerWidth*.42||Math.abs(dy)>innerHeight*.48)return;
 turnLook(dx,dy)
});
$('g').addEventListener('contextmenu',e=>{if(roam?.city)e.preventDefault()});
function mouseAction(e){
 const a=roam;
 if(!a?.city||a.map||a.law.detained||a.board)return;
 if(e.button===1){mouseWalk=true;e.preventDefault();return}
 if(a.car)return;
 if(e.button===2&&a.law.armed()){a.law.key('KeyZ');return}
 if(e.button===2)keys.KeyK=1;
 if(!e.button&&lockedLook()){keys.KeyJ=1;a.law.key('KeyJ')}
}
// Pointer lock emits mouse events even on browsers without locked
// pointer events. Listen to just one event family for button actions.
$('g').addEventListener('mousedown',mouseAction);
addEventListener('mouseup',e=>{
 if(e.button===1)mouseWalk=false;
 if(e.button===2&&roam?.city)keys.KeyK=0;
 if(!e.button&&lockedLook())keys.KeyJ=0
});
$('g').addEventListener('pointerdown',e=>{
 if(!roam||e.pointerType==='touch'||roam.map||roam.board||roam.law?.detained||lockedLook()||e.button!==0)return;
 orbitDrag={x:e.clientX,y:e.clientY,armed:roam.law?.armed(),id:e.pointerId,moved:0};
 $('g').setPointerCapture(e.pointerId)
});
$('g').addEventListener('pointermove',e=>{
 if(!roam||orbitDrag?.id!==e.pointerId||roam.map||lockedLook())return;
 const q=orbitDrag,dx=e.clientX-q.x,dy=e.clientY-q.y;
 q.moved+=Math.hypot(dx,dy);q.x=e.clientX;q.y=e.clientY;
 if(roam.city)turnLook(dx,dy,e.altKey);
 else roam.orbit-=dx*.009
});
$('g').addEventListener('pointerup',e=>{
 if(orbitDrag?.id!==e.pointerId||!roam?.city||roam.map||orbitDrag.moved>=6)return;
 if(orbitDrag.armed&&roam.law.armed())roam.law.key('KeyJ');
 else if(e.pointerType==='mouse')takeLook()
});
$('g').addEventListener('lostpointercapture',()=>orbitDrag=null);
const cameraForward=new THREE.Vector3();
function roamTick(dt){
 const a=roam;let c=a.car;
 if(a.flight){if(!document.hidden)a.city.airport.frame(a,dt);return}
 if(storyFoot&&storyFootTick(dt))return;
 if((a.map||a.law?.detained||document.hidden)&&(lockedLook()||mouseWalk))releaseLook()
 if(a.map||document.hidden){if(!document.hidden)a.city?.business.preview(dt);return}
 for(const k of ['speed','freeze','guard','ult','cool','stun','drone'])a[k]=Math.max(0,a[k]-dt);
 const fast=a.speed||a.ult||a.law?.rush,frozen=a.freeze||a.ult||a.law?.stopped,guard=a.guard||a.ult;
 a.time+=dt;if(!frozen)a.worldT+=dt;
 const detained=a.law?.detained||a.board;
 const steer=detained?0:(+(!!(keys.KeyA||keys.ArrowLeft))-+(!!(keys.KeyD||keys.ArrowRight)));
 const forward=+(!detained&&!!(keys.KeyW||keys.ArrowUp||mouseWalk)),back=+(!detained&&!!(keys.KeyS||keys.ArrowDown)),run=keys.ShiftLeft||keys.ShiftRight;
 if(a.action){
  const q=a.action,old=q.p;
  q.p=Math.min(1,q.p+dt/q.duration);
  if(q.kind==='strike'&&old<.41&&q.p>=.41)groundStrike(a);
  if(q.p===1)a.action=null
 }
 a.law?.prepare(dt);
 const strafe=!!(!c&&a.city&&(lockedLook()||a.law.armed()||keys.KeyK||a.evade));
 const velocity=a.stun||detained||a.evade||a.action?.kind==='strike'?0:storyFoot?.fly?16:fast?39:
  a.law?.duel.kind?1.05:a.law?.duel.block>.1?1.39:run?7.5:1.92;
 const stepSpeed=velocity/Math.max(1,Math.hypot(forward-back,strafe?steer:0)),goal=(forward-back)*stepSpeed;
 a.sideSpeed=strafe?(a.sideSpeed||0)+((steer*stepSpeed)-(a.sideSpeed||0))*(1-Math.exp(-dt*13)):0;
 const accel=Math.abs(goal)>Math.abs(a.travel)?9:15;
 a.travel+=(goal-a.travel)*(1-Math.exp(-dt*accel));
 a.turn=strafe?0:a.turn+(steer-a.turn)*(1-Math.exp(-dt*12));
 if(Math.abs(a.travel)<.026&&!goal)a.travel=0;
 const speed=a.travel;
 if((steer||forward||back)&&!(c&&(lockedLook()||orbitDrag)))a.orbit*=Math.exp(-dt*6);
 if(a.board){a.board.frame(dt);c=a.car}
 else if(c){
  const u={thr:a.stun?0:forward,brk:back,steer,hb:keys.Space,nit:run||fast};
  const precision=a.id===3&&a.focus;
  if(precision){c.d.hand*=1.32;c.braking*=1.5}
  if(fast)c.n=1;
  step(c,u,dt);
  if(precision){c.d.hand/=1.32;c.braking/=1.5}
  a.pos.copy(c.pos);a.idx=c.idx;a.heading=c.h;
  if(gn){to(gn.gain,muted?0:.48);to(SF.eg.gain,.18);SF.eng.forEach(([osc,m])=>to(osc.frequency,(57+Math.abs(c.v)*2.1)*m))}
 }else{
  const startX=a.pos.x,startZ=a.pos.z,prevY=a.y;
  a.heading+=a.turn*dt*2.45;
  a.pos.x+=(Math.sin(a.heading)*speed+Math.cos(a.heading)*a.sideSpeed)*dt;
  a.pos.z+=(Math.cos(a.heading)*speed-Math.sin(a.heading)*a.sideSpeed)*dt;
  let evade=0,bend=0;
  if(a.evade){
   const slip=a.evade,old=slip.p;slip.p=Math.min(1,old+dt/.47);
   const step=.81*(Math.cos(Math.PI*old)-Math.cos(Math.PI*slip.p));
   bend=Math.sin(slip.p*Math.PI);evade=slip.side*bend;
   const angle=a.heading+slip.side*Math.PI*.55;
   a.pos.x+=Math.sin(angle)*step;a.pos.z+=Math.cos(angle)*step;
   if(slip.p===1)a.evade=null
  }
  if(a.city){
   // Powered sprints and sidesteps can cover more than a door in a frame.
   const dx=a.pos.x-startX,dz=a.pos.z-startZ,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.32));
   a.pos.x=startX;a.pos.z=startZ;
   for(let i=0;i<n;i++){
    a.pos.x+=dx/n;a.pos.z+=dz/n;a.city.resolve(a.pos,.36,a.y)
   }
  }else{
  a.idx=routeProjection(a);
  const normal=a.shortcut?cutNormals[a.idx-fork]:Nm[a.idx],limit=a.shortcut?5:11.55;
  const lat=a.pos.clone().sub(a.shortcut?cut[a.idx-fork]:P[a.idx]).dot(normal);
  if(Math.abs(lat)>limit)a.pos.addScaledVector(normal,clamp(lat,-limit,limit)-lat);
  }
  if(a.city&&a.vy>0&&!prevY)a.jumpLead=Math.cos(a.pace)>.1?-1:1;
  if(storyFoot?.fly){a.vy=0;a.y=clamp(a.y+dt*(keys.Space?7:keys.KeyC?-7:0),2,22)}else{a.vy-=15*dt;a.y=Math.max(0,a.y+a.vy*dt);if(!a.y)a.vy=0;}
  if(a.city?.venues.inside&&a.y>2.1){a.y=2.1;a.vy=Math.min(0,a.vy)}
  const travelled=Math.hypot(a.pos.x-startX,a.pos.z-startZ);
  const pace=travelled/Math.max(dt,.0001),stride=1.48+1.86*clamp((pace-2)/5.5,0,1);
  const stepDir=speed<-.06?-1:1;
  const lateral=evade||stepDir*a.sideSpeed/Math.max(.05,Math.hypot(speed,a.sideSpeed));
  a.pace+=stepDir*Math.PI*2*Math.min(travelled/stride,dt*3.45)+dt*Math.abs(a.turn)*5.4*clamp(1-pace,0,1);
  a.land=prevY>0&&a.y===0?1:Math.max(0,a.land-dt*3.75);
  a.pos.y=a.city?0:onDeck(a.pos,a.idx);a.avatar.g.visible=true;a.avatar.g.position.copy(a.pos).setY(a.pos.y+.049);a.avatar.g.rotation.y=a.heading;
  a.avatar.pose(a.pace,pace,a.y,!!a.held,!!a.ult,!!guard,{stride,time:a.time,turn:a.turn,lateral,vertical:a.vy,lead:a.jumpLead,evade,bend,duel:a.law?.duel,surrender:a.law?.surrender,
   slope:a.city?0:grade[a.idx]*Math.cos(a.heading-HD[a.idx]),action:a.action,land:Math.sin(a.land*Math.PI)});
  if(fast&&speed)emit(a.pos.x,a.pos.y+.85+a.y,a.pos.z,0,.3,0,0x2bceff,.66,.29,-1,true)
 }
 if(a.held){const h=a.held;h.h=a.heading;h.pos.copy(a.pos).setY(a.pos.y+2.062+a.y);if(a.action?.kind==='lift'){const k=clamp((a.action.p-.13)/.7,0,1);h.pos.lerp(a.liftOrigin,1-k*k*(3-2*k))}sync(h)}
 a.flying=a.flying.filter(f=>{
  f.t+=dt;const k=f.t;f.c.pos.copy(f.origin).addScaledVector(f.dir,k*(f.push?8:22));const altitude=(f.push?0:2.062)+k*(f.push?4:7)-9*k*k;f.c.pos.y=f.origin.y+Math.max(0,altitude);sync(f.c);
  if(altitude>0)return true;
  if(a.city){a.city.drop(f.c);sparks(f.c.pos.x,f.c.pos.z);return false}
  const idx=P.reduce((best,p,j)=>p.distanceToSquared(f.c.pos)<P[best].distanceToSquared(f.c.pos)?j:best,0);
  placeAt(f.c,idx,clamp(f.c.pos.clone().sub(P[idx]).dot(Nm[idx]),-9,9));sparks(f.c.pos.x,f.c.pos.z);return false
 });
 if(battle?.world){
  const armed=c?.d.type==='bike'&&battle.roster.includes(c);
  if(battle.active!==!!armed){
   battle.active=!!armed;showGun(!!armed);
   for(const bike of battle.roster)bike.mount.visible=armed&&bike===c
  }
  gunTick(dt,armed?c:null)
 }
 if(a.city)a.city.tick(a,dt,frozen,guard);else{
 for(const [j,v] of a.traffic.entries()){
  if(v.fall)continue;
  if(!frozen)v.route=(v.route+dt*(15+j*3)/SP)%N;
  const i=Math.floor(v.route);v.idx=i;v.lat=-4-j*1.95;v.v=frozen?0:15+j*3;v.pos.copy(P[i]).lerp(P[(i+1)%N],v.route-i).addScaledVector(Nm[i],-4-j*1.95);v.h=HD[i];sync(v);
  if(!frozen)for(const w of v.m.wh)w.sp.rotation.x+=dt*45;
  if(!frozen&&!a.stun&&a.y<.85&&v.pos.distanceTo(a.pos)<(c?2.4:1.45)){
   v.route=(v.route+4)%N;sparks(a.pos.x,a.pos.z);
   if(!guard){a.stun=.68;gesture(a,'hit',.68);if(c)c.v*=.25;else a.pos.addScaledVector(Nm[a.idx],2)}
  }
 }
 world(c||{pos:a.pos,h:a.heading},a.worldT);vb.style.display='none'}
 if(a.board&&a.stun)a.board.cancel();
 a.law?.tick(dt,frozen,guard);
 for(const v of a.park){setDriver(v,v===a.car);v.m.contact.visible=!a.flying.some(f=>f.c===v)&&v!==a.held}
 if(storyFoot&&!storyFoot.training&&!storyFoot.intel){const target=storyFoot.enemies.filter(e=>e.hp>0).sort((x,y)=>x.model.g.position.distanceToSquared(a.pos)-y.model.g.position.distanceToSquared(a.pos))[0];if(target){const d=target.model.g.position.clone().sub(a.pos);if(d.lengthSq()>.1){const h=Math.atan2(d.x,d.z);a.heading+=Math.atan2(Math.sin(h-a.heading),Math.cos(h-a.heading))*Math.min(1,dt*9);a.avatar.g.rotation.y=a.heading}}}
 // Frame both silhouettes at striking distance and ease back to chase view.
 const fightView=c||a.drone||a.held||a.law?.armed()?0:(a.law?.framing||0);
 const walking=a.city&&!c&&!a.drone&&!a.held&&!a.board&&!a.law?.armed()&&!fightView;
 const moving=clamp(Math.abs(speed)/7,0,1),pitch=a.lookPitch||0;
 let angle=a.heading+a.orbit+fightView;
 let dist=c?(c.d.type==='bike'?6.7:c.d.body?10+(c.d.L-4.5):10):a.held?5.15:3.36-.19*fightView+.46*moving;
 let height=c?3.4+(c.d.body?c.d.hh-1.17:0):1.58+.36*fightView+(a.held?.43:0);
 let lens=a.drone?65:c?58:fast?69:49+5*moving,shoulder=0;
 if(a.city&&c&&!a.drone&&!a.pov){
  const bike=c.d.type==='bike',pace=clamp(Math.abs(c.v)/48,0,1);
  const extra=c.d.body?Math.max(0,c.d.hh-1.17):0;
  dist=(bike?5.75:7.62+.52*Math.max(0,c.d.L-4.35))+.75*pace;
  height=(bike?2.02:2.29+extra*.87)+.35*pace;
  lens=52+6*pace
 }
 if(walking){
  // Keep feet and the path ahead in view. Follow keyboard turns softly,
  // but let mouse aiming control the view immediately.
  const indoors=!!a.city.venues.inside,near=a.closeView,t=1-Math.exp(-dt*8);
  const range=near?2.42:indoors?3.25:4.01+.51*moving;
  const rise=near?1.83:indoors?2.03:1.87+.16*moving;
  const fov=near?58:indoors?62:fast?69:53+5*moving;
  const view=a.footView??={angle,range,rise,fov,offset:.26};
  if(lockedLook()||orbitDrag||a.time-(a.manualLook??-1)<.14)view.angle=angle;
  else view.angle+=wrap(angle-view.angle)*(1-Math.exp(-dt*17));
  angle=view.angle;
  dist=view.range+=(range-view.range)*t;
  height=view.rise+=(rise-view.rise)*t;
  lens=view.fov+=(fov-view.fov)*t;
  const visitor=a.city.venues.contact,room=a.city.venues.inside;
  let offset=near?.55:indoors?.37:.47;
  if(visitor?.actor&&room){
   const x=room.x+room.s*(visitor.u+visitor.offset)-a.pos.x;
   const z=room.edge-room.s*visitor.v-a.pos.z;
   // Look past the player's shoulder when speaking across a counter.
   const side=z*Math.sin(angle)-x*Math.cos(angle);
   if(view.visitor!==visitor||side*view.side<-.53)view.side=side<-.2?-1:1;
   if(x*Math.sin(angle)+z*Math.cos(angle)>.35&&Math.abs(side)<1.55)offset=1.17*view.side
  }
  view.visitor=visitor;
  shoulder=view.offset+=(offset-view.offset)*t
 }else a.footView=null;
 const pan=.5*fightView,dx=Math.sin(angle),dz=Math.cos(angle);
 C.position.copy(a.pos).addScaledVector(cameraForward.set(dx,0,dz),-dist*Math.cos(pitch));
 C.position.y+=Math.max(.26,height+(c?0:a.y*.55)-Math.sin(pitch)*dist);
 C.position.x+=Math.sin(a.heading)*pan-dz*shoulder;C.position.z+=Math.cos(a.heading)*pan+dx*shoulder;
 a.city?.camera(a,dt);
 if(a.drone)C.position.copy(a.pos).add(cameraForward.set(0,32,-.2));
 const lead=c?3:walking?1.5:1;
 const focus=c?1+(c.d.body?(c.d.hh-1.17)*.56:0):walking?(a.boomLength<.9?1.51:1.08)+a.y*.58:.99+a.y*.38;
 C.lookAt(a.pos.x+dx*lead+Math.sin(a.heading)*pan-dz*shoulder*.72,a.pos.y+focus+Math.sin(pitch)*(c?3:1.35),a.pos.z+dz*lead+Math.cos(a.heading)*pan+dx*shoulder*.72);
 if(storyFoot){C.position.y+=a.y*.55;C.position.x+=Math.sin(a.time*85)*storyFoot.shake*.35;C.position.z+=Math.cos(a.time*72)*storyFoot.shake*.35;C.lookAt(a.pos.x+Math.sin(angle)*2,1+a.y,a.pos.z+Math.cos(angle)*2)}if(Math.abs(C.fov-lens)>.01){C.fov=lens;C.updateProjectionMatrix()}
 if(a.city){
  a.city.palace.frame(a,C);
  const cockpit=!!(c&&a.pov&&!a.drone);
  const switchView=$('portCamera'),caption=c?(cockpit?'Chase · C':'Cockpit · C'):a.closeView?'Wide · C':'Close · C';
  switchView.classList.toggle('hide',!c&&!walking);
  if(switchView.textContent!==caption)switchView.textContent=caption;
  if(c){
   c.m.head.visible=!cockpit&&!c.m.originalCrew;c.m.originalCrew?.look(!cockpit,c.st||0);
   if(cockpit){
    const oldView=view;view=2;cinemaCamReady=false;
    setCam(c,Math.abs(c.v),dt,null);view=oldView;cinemaCamReady=false
   }
  }
  if(!cockpit&&C.near!==.12){C.near=.12;C.updateProjectionMatrix()}
 }
 a.board?.camera();
 a.law?.view(dt);
 if(battle?.world&&battle.active)aimFight(c);
 if(a.city){a.city.fleet.finish();a.city.sky.position.copy(C.position);a.city.woods()}
 else{sun.position.copy(a.pos).addScaledVector(SD,150);sun.target.position.copy(a.pos);sky.position.copy(C.position)}
 tickFx(dt);
 $('g').style.filter=frozen?'saturate(.56) hue-rotate(15deg)':'';
 const option=a.city?.cabs.nearby?{label:'Board cab'}:a.city?.rides.candidate(a),near=a.city?null:nearestRide();
 const close=option||near&&near.pos.distanceTo(a.pos)<=4.3;
 const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
 set('interact',a.board?(a.board.out?'Exiting…':'Entering…'):a.car?'E · Exit':option?'E · '+option.label:close?'E · Enter '+near.d.n:'E · Enter');$('interact').disabled=!!a.board||!a.car&&!close;
 $('interact').classList.toggle('lit',!!close&&!c);$('recall').classList.toggle('hide',!!c);
 set('cyclePower','Q · '+abilities[a.active]);set('firePower',storyFoot?'F · Strike':['F · '+(a.held?'Throw':'Use'),a.drone?'F · Land':'F · Drone','F · Strike',a.focus?'F · Standard':'F · Precision'][a.id]);
 set('ultimate','X · XION'+(a.ult?' '+Math.ceil(a.ult)+'s':a.cool?' '+Math.ceil(a.cool)+'s':''));$('ultimate').disabled=a.cool>0;
 const buffs=[a.ult?'XION':null,a.freeze?'Frozen '+Math.ceil(a.freeze)+'s':null,a.guard?'Shield '+Math.ceil(a.guard)+'s':null,a.speed?'Speed '+Math.ceil(a.speed)+'s':null,a.stun?'Stunned':null].filter(Boolean);
 set('wprompt',crew[a.id][0]+' · '+(buffs.length?buffs.join(' · '):c?Math.round(Math.abs(c.v)*3.6)+' km/h':a.city?(lockedLook()?'WASD move · Shift run · Left strike · Right guard · L release':'WASD move · Shift run · Space jump · Click scene for mouse look'):'WASD move · Shift run · Space jump · Drag to look'));
 R.render(a.city?.scene||S,C)
}

show(0);
if(!wifi){
 let back;
 try{back=JSON.parse(sessionStorage.getItem('xionReturn'));sessionStorage.removeItem('xionReturn')}catch{}
 if(back&&back[0]===location.href&&menuModes.includes(back[1])&&Number.isInteger(back[2])&&CARS[back[2]]){
 introT=4;endIntro();$('intro').classList.add('hide');pickMode(back[1]);show(back[2])
 }
}
if(!wifi){try{const pending=JSON.parse(sessionStorage.getItem('xion.story.travel'));sessionStorage.removeItem('xion.story.travel');if(STORY_ENABLED&&pending&&Number.isInteger(pending[0])&&pending[0]>=0&&pending[0]<10&&(storyCheat||pending[0]<=storyProgress)&&storyChapters[pending[0]][1]===MAP_ID){introT=4;endIntro();$('intro').classList.add('hide');storyDifficulty=pending[1];storyIntro(pending[0])}}catch{}}
const touchKeys=new Map();
// Mobile display and steering. The first press supplies the gesture required by browsers.
let tiltValue=0,tiltEnabled=false,tiltCenter=null,tiltTimeout=0;
function clearTouch(){
 for(const {key,btn} of touchKeys.values()){keys[key]=0;btn.classList.remove('pressed')}
 touchKeys.clear();tiltValue=0;tiltCenter=null
}
if(mobileMode){
 document.querySelector('#arms [data-key=KeyJ]').textContent='Fire';
 const screenButton=$('screenMode'),tiltButton=$('steeringMode');
 const installed=matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone;
 if(installed)$('installApp').style.display='none';
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||matchMedia('(display-mode: fullscreen)').matches);
 async function landscape(){
  try{await screen.orientation?.lock?.('landscape')}catch{}
 }
 async function playFull(){
  if(!isFull()){
   const root=document.documentElement;
   try{
    if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
    else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen()
   }catch{}
  }
  await landscape();
  if(!isFull()&&innerHeight>innerWidth)$('turnHelp').textContent='Enable auto-rotate and turn your phone sideways. For a full app view, open Xion Race from your home screen.'
 }
 function displayChange(){
  if(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)screenButton.textContent=isFull()?'Fullscreen active':'Enter fullscreen';
  $('turnFull').hidden=isFull();
  clearTouch();
  if(innerHeight>innerWidth&&!net&&!paused&&['count','race'].includes(mode))setPause(true)
 }
 screenButton.onclick=playFull;$('turnFull').onclick=playFull;
 if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen){
  screenButton.textContent='Home screen instructions';screenButton.onclick=installHint
 }
 document.addEventListener('fullscreenchange',displayChange);
 addEventListener('orientationchange',clearTouch);
 matchMedia('(orientation: portrait)').addEventListener?.('change',displayChange);
 addEventListener('resize',displayChange);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTouch()});
 for(const id of ['intro','go','spawn','res','wifiBtn'])$(id).addEventListener('click',playFull);
 displayChange();if(installed)landscape();
 function tiltOff(message){
  clearTimeout(tiltTimeout);tiltEnabled=false;tiltCenter=null;tiltValue=0;
  tiltButton.textContent='Tilt steering';tiltButton.setAttribute('aria-pressed','false');
  if(message)toast(message)
 }
 let lastOrientation=0,lastSensor=0;
 function applyLean(lean){
  if(!tiltEnabled||!Number.isFinite(lean))return;
  lastSensor=performance.now();clearTimeout(tiltTimeout);
  if(tiltCenter===null){tiltCenter=lean;tiltButton.textContent='Tilt on · Tap to stop'}
  const d=((lean-tiltCenter+540)%360)-180;
  tiltValue=.45*tiltValue+.55*Math.sign(d)*clamp((Math.abs(d)-1.4)/15,0,1)
 }
 function screenAngle(){return (screen.orientation?.angle??window.orientation??(innerWidth>innerHeight?90:0))*Math.PI/180}
 function orientationInput(e){
  if(!tiltEnabled||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  lastOrientation=performance.now();
  const a=screenAngle(),b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180;
  const lean=Math.asin(clamp(Math.sin(g)*Math.cos(b)*Math.cos(a)-Math.sin(b)*Math.sin(a),-1,1))*180/Math.PI;
  applyLean(lean)
 }
 addEventListener('deviceorientation',orientationInput);
 addEventListener('deviceorientationabsolute',e=>{if(performance.now()-lastOrientation>500)orientationInput(e)});
 addEventListener('devicemotion',e=>{
  if(!tiltEnabled||(lastOrientation&&performance.now()-lastOrientation<500))return;
  const g=e.accelerationIncludingGravity;
  if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.z))return;
  const a=screenAngle(),mag=Math.hypot(g.x,g.y,g.z);
  if(mag<1)return;
  applyLean(Math.asin(clamp((g.x*Math.cos(a)-g.y*Math.sin(a))/mag,-1,1))*180/Math.PI)
 });
 setInterval(()=>{if(tiltEnabled&&lastSensor&&performance.now()-lastSensor>1500){tiltValue=0;tiltCenter=null;tiltButton.textContent='Hold level…'}},500);
 tiltButton.onclick=async()=>{
  if(tiltEnabled){tiltOff();return}
  try{
   const sensors=[window.DeviceOrientationEvent,window.DeviceMotionEvent].filter(Boolean);
   if(!sensors.length)return tiltOff('Motion unavailable · Use arrows');
   const permissions=await Promise.all(sensors.map(s=>typeof s.requestPermission==='function'?s.requestPermission().catch(()=> 'denied'):Promise.resolve('granted')));
   if(!permissions.includes('granted'))return tiltOff('Allow motion access · Use arrows');
   tiltEnabled=true;tiltCenter=null;lastOrientation=0;lastSensor=0;tiltButton.textContent='Hold level…';tiltButton.setAttribute('aria-pressed','true');
   tiltTimeout=setTimeout(()=>tiltOff('No motion detected · Check browser sensor permissions or use arrows'),6000)
  }catch{tiltOff('Use touch steering on this device')}
 }
}

document.querySelectorAll('#touchControls [data-key],#arms [data-key]').forEach(btn=>{const key=btn.dataset.key;
 const down=e=>{if(R.freeRoamUltra&&e.pointerType==='touch')return;e.preventDefault();btn.classList.add('pressed');keys[key]=1;touchKeys.set(e.pointerId,{key,btn});try{btn.setPointerCapture(e.pointerId)}catch(_){}};
 const up=e=>{const v=touchKeys.get(e.pointerId);if(!v)return;
  touchKeys.delete(e.pointerId);if(![...touchKeys.values()].some(x=>x.key===v.key)){keys[v.key]=0;v.btn.classList.remove('pressed')}};
 btn.addEventListener('pointerdown',down,{passive:false});btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);
});
document.addEventListener('contextmenu',e=>{if(e.target.closest('#touchControls,#arms'))e.preventDefault()});
addEventListener('blur',()=>{for(const v of touchKeys.values()){keys[v.key]=0;v.btn.classList.remove('pressed')}touchKeys.clear()});
let deferredInstall=null;const installButton=$('installApp');
function installHint(){const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);alert(ios?'Install Xion Race: tap Share in Safari, then choose “Add to Home Screen”.':'Open Chrome menu (⋮) and choose “Install app” or “Add to Home screen”.')}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;installButton.textContent='↓ Install Xion Race'});
installButton.addEventListener('click',async()=>{if(deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;installButton.textContent='Install option used'}else installHint()});
addEventListener('appinstalled',()=>{installButton.textContent='Xion Race installed ✓'});
if(!wifi&&'serviceWorker' in navigator&&isSecureContext&&location.protocol!=='file:'){
 const offline=$('offlineGame');
 const register=()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
 register().catch(()=>{});
 if(offline&&mobileMode){
  offline.hidden=false;
  const hint=$('offlineHint');
  async function prepare(){
   offline.disabled=true;offline.textContent='Saving game…';
   hint.textContent='Keep this page open.';
   let timer,channel;
   try{
    navigator.storage?.persist?.().catch(()=>{});
    const task=async()=>{
     if(!await navigator.serviceWorker.getRegistration())await register();
     const worker=(await navigator.serviceWorker.ready).active;
     channel=new MessageChannel();
     return new Promise((resolve,reject)=>{
      channel.port1.onmessage=e=>e.data===true?resolve():reject();
      worker.postMessage('SAVE_GAME',[channel.port2])
     })
    };
    await Promise.race([task(),new Promise((_,reject)=>{timer=setTimeout(reject,30000)})]);
    offline.textContent='✓ Ready offline';
    hint.textContent='Open this page or the installed app to race solo.';
   }catch{
    offline.disabled=false;offline.textContent='Retry download';
    hint.textContent='Check your connection and free space, then try again.'
   }finally{clearTimeout(timer);channel?.port1.close()}
  }
  offline.onclick=prepare
 }
}


frame();
requestAnimationFrame(()=>{window.circuitReady?.();perfStart=performance.now();perfFrames=0})
