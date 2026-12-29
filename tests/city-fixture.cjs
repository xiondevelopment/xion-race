// Build the real street grid and animated cast. No browser or GPU required.
const fs=require('node:fs'),THREE=require('../three.js');
const read=file=>fs.readFileSync(file,'utf8'),game=read('game.js');
const low=!!process.env.LOW,mobileMode=low||!!process.env.MOB,ultra=!mobileMode;
const MAP_ID=low?'metro':'sunset',future=false,params=new URLSearchParams(),lighting=[,,,,,0xffeaac];
const R={capabilities:{maxTextureSize:4096,getMaxAnisotropy:()=>4}},C=new THREE.PerspectiveCamera();
const S=new THREE.Scene(),sky=new THREE.Mesh(),roadMat=new THREE.MeshStandardMaterial(),SD=new THREE.Vector3(.4,1,.2);
const noop=()=>{},ctx=new Proxy({},{get:()=>noop});
const element=()=>({classList:{remove:noop,add:noop,toggle:noop},getContext:()=>ctx,style:{},dataset:{},children:[],addEventListener:noop,appendChild:noop,append:noop});
const toast=noop,document={body:element(),addEventListener:noop,createElement:element,getElementById:element},window=document;
const linearColor=c=>new THREE.Color(c).convertSRGBToLinear(),cv=()=>new THREE.Texture(element()),dot=cv();
THREE.TextureLoader.prototype.load=cv;
const photoLoader=new THREE.TextureLoader(),createGarageFleet=()=>({vehicle:noop,begin:noop}),batchRigid=noop;
let roam;
const city=eval([game.slice(0,game.indexOf('const classes=')),'const factory=CARS;',game.match(/^const mulb=.*$/m)[0],
 game.slice(game.indexOf('const crew=['),game.indexOf('];',game.indexOf('const crew=['))+2),
 ...['crew.js','retail.js','palace.js','airport.js','port-azure.js'].map(read),'createPortAzure()'].join('\n'));
const a=roam={id:0,pos:new THREE.Vector3(),time:1,worldT:14,city,heading:0,orbit:0,y:0,avatar:{g:new THREE.Group()}};
module.exports={THREE,ctx,city,a,C};
