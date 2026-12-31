// Build the real street grid and animated cast. No browser or GPU required.
const fs=require('node:fs'),THREE=require('../three.js');
const read=file=>fs.readFileSync(file,'utf8'),game=read('game.js');
const low=false,mobileMode=false,ultra=true;
const MAP_ID=process.env.LOW?'metro':'sunset',future=false,params=new URLSearchParams(),lighting=[,,,,,0xffeaac];
const R={capabilities:{maxTextureSize:4096,getMaxAnisotropy:()=>4}},C=new THREE.PerspectiveCamera();
const S=new THREE.Scene(),sky=new THREE.Mesh(),roadMat=new THREE.MeshStandardMaterial(),SD=new THREE.Vector3(.4,1,.2);
const noop=()=>{},ctx=new Proxy({},{get:()=>noop});
const elements=new Map(),storage=new Map(),releaseLook=noop;
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
const element=tagName=>({tagName,isConnected:true,setAttribute:noop,showModal(){this.open=true},close(){this.open=false},replaceChildren(){this.children=[]},classList:{contains:()=>false,remove:noop,add:noop,toggle:noop},getContext:()=>ctx,style:{setProperty:noop},dataset:{},children:[],get firstChild(){return this.children[0]||{}},get lastChild(){return this.children.at(-1)||{}},addEventListener:noop,appendChild:noop,append(...items){this.children.push(...items)}});
const toast=noop,document={body:element(),addEventListener:noop,createElement:element,createTextNode:text=>({textContent:text}),getElementById(id){if(!elements.has(id))elements.set(id,element(id));return elements.get(id)}},window=document;
const linearColor=c=>new THREE.Color(c).convertSRGBToLinear(),cv=()=>new THREE.Texture(element()),dot=cv();
THREE.TextureLoader.prototype.load=cv;
const photoLoader=new THREE.TextureLoader(),createGarageFleet=()=>({vehicle:noop,begin:noop}),batchRigid=noop;
// Exercise the actual boarding solver and garage swap with lightweight car meshes.
let roam,cars=[],battle;
const azureLaunch=Promise.resolve(null),keys={},gn=null;
const AC=null,resetKeys=noop,driverColors=noop,resetDriver=noop,applyTune=noop,clearBattle=noop;
const startBikeGuns=()=>{battle={group:new THREE.Group()}};
const {city,all,XionCrew,XionMotion,createStreetPlay:streetPlay,createDocksStory:storyFactory,cityForecast:forecast,citySunlight:sunlightAt}=eval([game.slice(0,game.indexOf('const classes=')),'const factory=CARS;',game.match(/^const mulb=.*$/m)[0],
 game.slice(game.indexOf('const crew=['),game.indexOf('];',game.indexOf('const crew=['))+2),
 game.match(/^const bikeGrip=.*$/m)[0],game.match(/^function setDriver.*$/m)[0],
 game.slice(game.indexOf('function changeCityRide('),game.indexOf('function nearestRide(')),
 game.slice(game.indexOf('function sync(c)'),game.indexOf('const vehicleTabs=')),
 ...['crew.js','retail.js','palace.js','airport.js','movement.js','city-life.js','cab.js','city-systems.js'].map(read),
 read('street.js').slice(read('street.js').indexOf('function createStreetPlay(')),
 read('port-azure.js').replace('return {airport,business,','return {roadLife,locate,airport,business,'),
 `const all=CARS.map((d,i)=>({i,d,pos:new THREE.Vector3(),inCity:true,v:0,h:0,slip:0,
   m:{g:new THREE.Group(),contact:new THREE.Group(),driver:new THREE.Group(),head:new THREE.Group(),
      parts:{trim:new THREE.MeshBasicMaterial()},wh:[],tail:{}}}));
 ({city:createPortAzure(),createDocksStory,cityForecast,citySunlight,all,XionCrew,XionMotion,createStreetPlay})`].join('\n'));
const a=roam={id:0,pos:new THREE.Vector3(),time:1,worldT:14,city,heading:0,orbit:0,y:0,avatar:{g:new THREE.Group()}};
module.exports={createDocksStory:storyFactory,cityForecast:forecast,citySunlight:sunlightAt,document,storage,THREE,ctx,city,a,C,all,XionCrew,XionMotion,createStreetPlay:streetPlay,setCars:list=>{cars=list}};
