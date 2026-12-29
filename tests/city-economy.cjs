const assert=require('assert'),fs=require('fs');
class Element{
 constructor(){this.items=[];this.isConnected=true}
 append(x){this.items.push(x)}
 replaceChildren(){this.items=[]}
 showModal(){this.open=true}
 close(){this.open=false}
}
const panel=new Element(),button=new Element(),$=id=>id==='cityDesk'?panel:button;
let now=0,data,performance={now:()=>now},localStorage={getItem:()=>data,setItem:(_,v)=>data=v},document={addEventListener(){},createElement:()=>new Element()},window=document;
const crew=['Faiz','Candy','Sujal','Prasad'].map(n=>[n]),releaseLook=()=>{},resetKeys=()=>{},toast=()=>{};
const roam={id:1,pos:{x:0,z:0},city:{},law:{stars:1,health:10,restore(n){this.health=Math.min(100,this.health+n)},settleFine(){this.stars=0}}};
// Run from the repository root with node tests/city-economy.cjs
const code=fs.readFileSync('port-azure.js','utf8');
eval(code.slice(code.indexOf('function createCityDesk(')));
const places=['bank','hotel','police','food','gear','house','dock'].map((id,i)=>({id,x:i*100,z:0,title:id}));
const desk=createCityDesk(places,()=>{}),tick=n=>{now+=n;desk.tick(roam)},account=()=>JSON.parse(data).accounts[0];
tick(0);tick(59999);desk.save();assert.equal(account().bank,0);tick(0);tick(1);assert.equal(account().bank,130000);assert.equal(JSON.parse(data).accounts[1].bank,0);
roam.id=0;
const click=s=>{let b=panel.items.find(x=>x.textContent.startsWith(s)&&x.onclick);assert(b,s);b.onclick()};
function visit(i){if(panel.open)click('Close');roam.pos.x=i*100;desk.open()}
visit(0);click('Deposit ₹5,000');click('Withdraw ₹1,000');assert.equal(account().bank,134000);assert.equal(account().cash,1000);
visit(1);click('Deluxe');assert.equal(account().bank,131500);click('Rest');assert.equal(roam.law.health,100);click('Room service');click('Check out');assert.equal(account().room,'');
visit(2);click('Settle');assert.equal(roam.law.stars,0);
visit(5);click('Request');visit(3);click('Meal · ₹180');assert.equal(account().food,2);
visit(4);click('First aid kit');assert.equal(account().kits,1);tick(120000);click('Close');tick(0);const before=account().bank;tick(60000);assert.equal(account().bank,before+130000);console.log('PASS');
