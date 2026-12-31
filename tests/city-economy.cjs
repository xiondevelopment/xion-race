const assert=require('assert'),fs=require('fs');
class Element{
 constructor(){this.items=[];this.isConnected=true;this.classList={toggle(){},remove(){}}}
 append(x){this.items.push(x)}
 replaceChildren(){this.items=[]}
 showModal(){this.open=true}
 close(){this.open=false}
}
const panel=new Element(),button=new Element(),$=id=>id==='cityDesk'?panel:button;
const THREE=require('../three.js'),factory=[],CARS=[];
let now=0,data,performance={now:()=>now},localStorage={getItem:()=>data,setItem:(_,v)=>data=v},document={addEventListener(){},createElement:()=>new Element()},window=document;document.body=new Element();
const crew=['Faiz','Candy','Sujal','Prasad'].map(n=>[n]),releaseLook=()=>{},resetKeys=()=>{},toast=()=>{};
const roam={id:1,pos:{x:0,z:0},city:{},law:{stars:1,health:10,restore(n){this.health=Math.min(100,this.health+n)},settleFine(){this.stars=0}}};
// Run from the repository root with node tests/city-economy.cjs
const code=fs.readFileSync('port-azure.js','utf8');
eval(fs.readFileSync('retail.js','utf8')+'\n'+code.slice(code.indexOf('function createCityDesk(')));
const places=['bank','hotel','police','food','gear','house','dock'].map((id,i)=>({id,x:i*100,z:0,title:id}));
const venues={};
const village={spot:{id:'village',title:'Old village'}},desk=createCityDesk(places,()=>{},venues,village),tick=n=>{now+=n;desk.tick(roam)},account=()=>JSON.parse(data).accounts[0];
tick(0);tick(59999);desk.save();assert.equal(account().bank,0);tick(0);tick(1);assert.equal(account().bank,130000);
assert.equal(JSON.parse(data).accounts[2].bank,50000);
assert.match(JSON.parse(data).accounts[2].log[0],/Sujal Customs/);
assert.equal(JSON.parse(data).accounts[1].bank,0);
roam.id=0;
const click=s=>{let b=panel.items.find(x=>x.textContent.startsWith(s)&&x.onclick);assert(b,s);b.onclick()};
function visit(i,service=places[i].id){if(panel.open)click('Close');roam.pos.x=i*100;venues.inside={spot:places[i]};venues.contact={service};desk.open()}
visit(0);click('Deposit ₹5,000');click('Withdraw ₹1,000');assert.equal(account().bank,134000);assert.equal(account().cash,1000);
visit(1);click('Deluxe');assert.equal(account().bank,131500);assert.equal(desk.room(0),'Deluxe');
visit(1,'suite');click('Rest');assert.equal(roam.law.health,100);click('Room service');assert(!panel.items.some(x=>x.textContent==='Check out'));
visit(1);click('Check out');assert.equal(account().room,'');
visit(2);click('Settle');assert.equal(roam.law.stars,0);
visit(5);click('Request');visit(3);click('Meal · ₹180');assert.equal(account().food,2);
visit(4);click('First aid kit');assert.equal(account().kits,1);tick(120000);click('Close');tick(0);const before=account().bank;tick(60000);assert.equal(account().bank,before+130000);
roam.law.health=5;
visit(2,'dispatch');click('Request first aid');assert.equal(roam.law.health,55);
visit(5,'protocol');click('Ask about market prices');assert(panel.items.some(x=>x.textContent.includes('10% off')));
visit(1,'dine');const old=account();click('Brasserie dinner');
assert.equal(account().food,old.food+1);assert.equal(roam.law.health,95);
assert.equal(account().bank+account().cash,old.bank+old.cash-650);
visit(1);click('Penthouse');assert.equal(desk.room(0),'Penthouse');assert.equal(desk.room(1),'');
click('Close');venues.contact=null;desk.open();
assert(!panel.items.some(x=>x.textContent==='Check out'),'no reception actions from outside the counter');
click('Close');venues.inside=null;roam.pos.x=4820;
village.contact={name:'Ravi',service:'market',index:1};roam.law.health=30;desk.open();
const funds=account().cash+account().bank;click('Masala chai');assert.equal(roam.law.health,45);
assert.equal(account().cash+account().bank,funds-35);
console.log('PASS · earnings, transfers, purchases, hotel, dining, dispatch and presidential policy');
