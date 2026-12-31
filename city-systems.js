// Xion City • live sky, phone and the South Docks story.
// One real second is a game minute. The household owns the clock, including saves.
function cityForecast(minutes,mode){
 const t=((minutes-442)%360+360)%360;
 const pattern=[[75,'Clear'],[110,'Cloudy'],[167,'Rain'],[216,'Storm'],[272,'Rain'],[303,'Cloudy'],[360,'Clear']];
 const i=pattern.findIndex(s=>t<s[0]),kind=mode==='Auto'?pattern[i][1]:mode;
 const [cloud,rain]=({Clear:[.04,0],Cloudy:[.67,0],Rain:[.82,.64],Storm:[1,1]})[kind];
 const next=i===6?1:i+1;
 return {kind,cloud,rain,next:pattern[next][1],wait:Math.ceil(pattern[i][0]-t+(i===6?75:0))}
}
function cityClock(t){
 return [Math.floor(t/60)%24,Math.floor(t)%60].map(v=>String(v).padStart(2,'0')).join(':')
}
function citySunlight(t){
 const phase=(t%1440-360)*Math.PI/720,elevation=Math.sin(phase);
 const q=Math.min(1,Math.max(0,(elevation+.17)/.41));
 return {phase,elevation,day:q*q*(3-2*q),gold:Math.exp(-((elevation-.11)**2)/.069)}
}
function createCityClimate({scene,sky,sun,fill,skyLight,lightPool,bright,fronts,conditions}){
 const G=THREE,sunDir=new G.Vector3(),tint=new G.Color(),fog=new G.Color(),c=new G.Color();
 const options=['Auto','Clear','Rain','Storm'];
 let mode='Auto',wet=0,rain=0,cloud=0,flash=0,nextStrike=0,thunder=0,clock=0,first=true;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 try{
  const s=JSON.parse(localStorage.getItem('xion.climate.1'));
  if(options.includes(s?.mode))mode=s.mode;
  if(s?.wet>=0&&s.wet<=1)wet=+s.wet
 }catch{}
 function save(){try{localStorage.setItem('xion.climate.1',JSON.stringify({mode,wet}))}catch{}}
 const sunColor=new G.Color(),lowColor=new G.Color();
 let noise,level,rumble;
 // Engine gain goes to zero on foot. Give weather its own filtered mix.
 function ambience(strength,boom){
  if(typeof AC==='undefined'||!AC||!sndNoise)return;
  if(!noise&&strength>.015&&!muted){
   level=AC.createGain();level.gain.value=0;level.connect(AC.destination);
   noise=AC.createBufferSource();noise.buffer=sndNoise;noise.loop=true;
   const filter=AC.createBiquadFilter();filter.type='lowpass';filter.frequency.value=2100;
   noise.connect(filter);filter.connect(level);noise.start()
  }
  if(!noise)return;
  const t=AC.currentTime;
  level.gain.setTargetAtTime(muted||document.hidden?0:.072*strength,t,.14);
  if(!boom||muted||document.hidden)return;
  const sound=AC.createBufferSource(),filter=AC.createBiquadFilter(),amp=AC.createGain();
  sound.buffer=sndNoise;sound.loop=true;sound.playbackRate.value=.78;
  filter.type='lowpass';filter.frequency.setValueAtTime(330,t);filter.frequency.exponentialRampToValueAtTime(74,t+1.35);
  amp.gain.setValueAtTime(.001,t);amp.gain.linearRampToValueAtTime(.64,t+.08);amp.gain.exponentialRampToValueAtTime(.001,t+2.9);
  sound.connect(filter);filter.connect(amp);amp.connect(AC.destination);sound.start();sound.stop(t+3);rumble=sound
 }
 function silence(){
  if(noise){noise.stop();level.disconnect();noise=null}
  if(rumble){rumble.stop();rumble=null}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
 if(sky.material.isShaderMaterial){
  const m=sky.material;
  // Clone the mutable sky uniforms only. Panorama and horizon finish loading asynchronously.
  Object.assign(m.uniforms,{haze:{value:scene.fog.color},sunDir:{value:sunDir},cloud:{value:0},
   tint:{value:tint},front:{value:conditions},stormPulse:{value:0},strikeAngle:{value:0}});
  m.fragmentShader='uniform vec4 front; uniform float stormPulse,strikeAngle;\n'+m.fragmentShader.replace(
    'gl_FragColor=vec4(mix(haze,rgb',`
    vec2 upwind=d.xz/max(.145,d.y+.16);
    float overcast=front.w;
    float daylight=front.y;
    float moonlight=1.-daylight;
    float grain=texture2D(panorama,fract(upwind*.086+vec2(front.z*.002,.32))).g;
    float billows=texture2D(panorama,fract(upwind*.032+vec2(.37,front.z*.00075))).r;
    vec3 veil=mix(vec3(.12,.155,.207),vec3(.59,.64,.69),daylight)*(.46+.58*grain+.23*billows);
    rgb*=mix(vec3(.105,.161,.26),vec3(1.),daylight);
    vec2 tile=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*175.;
    float star=fract(sin(dot(floor(tile),vec2(15.721,81.311)))*4387.);
    rgb+=moonlight*(1.-smoothstep(.0,.21,length(fract(tile)-.5)))*step(.984,star)*smoothstep(.08,.4,d.y)*.72;
    float lunar=max(0.,dot(d,normalize(vec3(-sunDir.x,.42,-sunDir.z))));
    rgb+=moonlight*vec3(.71,.83,1.)*(smoothstep(.99979,.99984,lunar)+.27*pow(lunar,190.));
    rgb=mix(rgb,veil,overcast*(.62+.31*smoothstep(.1,.82,billows)));
    rgb+=stormPulse*vec3(.32,.41,.52)*(.43+grain);
    if(stormPulse>.05 && d.y>.04){
     float altitudeM=d.y;
     float x=atan(d.x,d.z)-strikeAngle;
     x=atan(sin(x),cos(x))+.026*sin(altitudeM*32.)+.008*sin(altitudeM*109.)+.003*sin(altitudeM*319.);
     float fork=x-max(0.,.38-altitudeM)*.41;
     float arc=min(abs(x),abs(fork)*1.6);
     rgb+=vec3(.76,.85,1.)*stormPulse*(1.-smoothstep(.38,.7,altitudeM))*
       (1.9*(1.-smoothstep(.0005,.003,arc))+.27*exp(-arc*62.));
    }
    gl_FragColor=vec4(mix(haze,rgb`)
 }
 // Vertex animation keeps rain stable in world space while the camera turns.
 const count=4100,points=new Float32Array(count*6);
 const tips=new Float32Array(count*2),seeds=new Float32Array(count*2),rng=mulb(621);
 for(let i=0;i<count;i++){
  const x=rng()*36,y=rng()*16,z=rng()*36,s=rng();
  points.set([x,y,z,x,y,z],6*i);tips[2*i+1]=1;
  seeds[2*i]=seeds[2*i+1]=s
 }
 const geo=new G.BufferGeometry();
 geo.setAttribute('position',new G.BufferAttribute(points,3));
 geo.setAttribute('tip',new G.BufferAttribute(tips,1));
 geo.setAttribute('speed',new G.BufferAttribute(seeds,1));
 const mat=new G.ShaderMaterial({
  uniforms:{seconds:{value:0},strength:{value:0},shade:{value:1}},
  vertexShader:`attribute float speed,tip;
   uniform float seconds,strength;varying float alpha;
   void main(){
    vec3 q=position+vec3(3.4,-19.-speed*5.,1.8)*seconds;
    vec3 span=vec3(36.,16.,36.);
    vec3 p=mod(q-cameraPosition,span)-span*.5+tip*vec3(.038+speed*.07,-.29-speed*.48,.04);
    float edge=1.-smoothstep(14.,17.,length(p.xz));
    float visible=step(-.05,p.y+cameraPosition.y)*smoothstep(1.,2.6,length(p))*edge;
    alpha=visible*strength*(.13+.19*speed);
    gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
   }`,
  fragmentShader:`uniform float shade;varying float alpha;void main(){gl_FragColor=vec4(vec3(.72,.84,.96)*shade,alpha);}`,
  transparent:true,depthWrite:false,blending:G.AdditiveBlending
 });
 const drops=new G.LineSegments(geo,mat);
 drops.frustumCulled=false;drops.visible=false;drops.renderOrder=7;scene.add(drops);
 const base=fronts.map(m=>m.emissiveIntensity);
 function update(a,dt){
  const t=a.city.palace.life.time,{phase,elevation,day,gold}=citySunlight(t),f=cityForecast(t,mode);
  const blend=first?1:1-Math.exp(-dt*.55);
  cloud+=(f.cloud-cloud)*blend;rain+=(f.rain-rain)*blend;
  wet+=(rain-wet)*(1-Math.exp(-dt*(rain>wet?.24:.019)));
  clock+=dt;
  if(first)nextStrike=clock+2.1;
  first=false;
  if(f.kind==='Storm'&&rain>.74&&clock>=nextStrike){
   nextStrike=clock+8+rng()*17;thunder=clock+.85+rng()*2;
   if(!reduced){
    flash=.85;
    if(sky.material.isShaderMaterial)sky.material.uniforms.strikeAngle.value=a.heading+(a.orbit||0)+(rng()-.5)*1.4
   }
  }
  const boom=thunder>0&&clock>=thunder;
  if(boom)thunder=0;
  flash*=Math.exp(-dt*5.4);
  const lights=Math.max(1-day,rain*.71);
  // Sun and moon cast into the same moving shadow volume.
  sunDir.set(Math.cos(phase),elevation,.43).normalize();
  sun.position.copy(a.pos).addScaledVector(sunDir,212);
  sun.position.y+=Math.max(0,76-212*sunDir.y);
  sun.target.position.copy(a.pos);
  sunColor.setRGB(1,.946,.852).lerp(c.setRGB(1,.69,.435),gold);
  sun.color.setRGB(.43,.6,1).lerp(sunColor,day).lerp(c.setRGB(.79,.87,1),cloud*.75);
  sun.intensity=(.61+day*(4.22-.92*gold))*(1-.83*cloud)+flash*2.7;
  fill.color.setRGB(.21,.35,.67).lerp(c.setRGB(.77,.89,1),day);
  fill.groundColor.setRGB(.17,.14,.22).lerp(c.setRGB(.61,.52,.44),day);
  fill.intensity=.58+.63*day+.23*cloud+flash*1.64;
  skyLight.intensity*=.28+.72*day;
  // Fog colours are supplied in display space in this build of Three.
  lowColor.setRGB(.07,.117,.203).lerp(c.setRGB(.675,.767,.85),day);
  lowColor.lerp(c.setRGB(.99,.726,.537),gold*day*.8);
  fog.setRGB(.115,.152,.21).lerp(c.setRGB(.476,.545,.601),day);
  scene.fog.color.lerp(lowColor,.86).lerp(fog,cloud*.92).addScalar(flash*.16);
  scene.fog.density+=cloud*.00036+rain*.00176;
  scene.userData.citySun=day>.42&&cloud<.55?sunDir:null;
  tint.setRGB(.87,.976,1.05).lerp(c.setRGB(1.1,.89,.77),gold);
  conditions.set(wet,day,clock,cloud);
  if(sky.material.isShaderMaterial){
   sky.material.uniforms.cloud.value=cloud*.36;
   sky.material.uniforms.stormPulse.value=flash
  }
  lightPool.opacity=.205*lights;lightPool.visible=lights>.012;
  bright.color.setScalar(1.09+1.62*lights);
  fronts.forEach((m,i)=>m.emissiveIntensity=base[i]*(1-lights)+lights*(i===0?.68:.36));
  const area=a.city.palace.zone(a.pos),terminal=a.city.airport?.locate(a.pos);
  const cover=a.city.venues.inside||/hall|room|Office|pavilion/i.test(area)||
   (terminal&&terminal.v>0&&terminal.v<36&&Math.abs(terminal.u)<58);
  ambience(rain*(cover?.17:a.car?.68:1),boom);
  drops.visible=rain>.018&&!cover&&!a.flight;
  mat.uniforms.seconds.value=clock;mat.uniforms.strength.value=rain;mat.uniforms.shade.value=.68+.32*day;
  return lights
 }
 return {update,save,get mode(){return mode},options,set(value){if(options.includes(value)){mode=value;save()}},
  stop(){silence();drops.visible=false;thunder=flash=clock=0;first=true;save()}}
}

// A contact's actual position, gang simulation and police state determine progress.
function createDocksStory(a){
 const city=a.city,life=city.palace.life,storageKey='xion.manifest.1';
 const spot=id=>city.spots.find(p=>p.id===id);
 const gate=city.spots[9],hotel=spot('hotel'),docks=spot('dock'),police=spot('police'),volt=city.spots[0];
 const titles=['A forged signature','Eyes on the harbour','The second truck'];
 const targets=[gate,hotel,docks,police,volt,gate];
 const detail=[
  ['Mira','Rafiq stopped a truck carrying a Crown Grand receipt. Ayan says the driver knew his name. Can you check the log at our gate?'],
  ['Rafiq','The signature is yours, sir. The plate is not on the list. Ask Riya at the hotel reception who signed for truck 27.'],
  ['Riya','We never sent that van. The last scan came from South Docks. Film the handoff from a safe distance so Singh can identify the crews.'],
  ['Faiz','The Harbour Vipers and Ridge Wolves were both there. I saved the recording. Inspector Singh needs the original at the public desk.'],
  ['Inspector Singh','The other truck is heading home. Stop at Volt station to copy the plate number from the camera before the footage rolls over.'],
  ['Rafiq','Two identical trucks are here. Which one should we hold for the police? Park outside the palace gate and check the plate.']
 ];
 let state={step:0,active:false,route:'',remaining:0,proof:false},recorded=0,savedSecond=0;
 try{
  const s=JSON.parse(localStorage.getItem(storageKey));
  if(s&&Number.isInteger(s.step)&&s.step>=0&&s.step<=6&&['','patrol','camera'].includes(s.route)&&
    Number.isFinite(s.remaining)&&s.remaining>=0&&s.remaining<=100)state=s
 }catch{}
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}};
 const distance=p=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z);
 // The two delivery vehicles use the garage truck and street collision grid.
 const trucks=[];
 function stageGate(){
  const count=state.active?(state.step===0?1:state.step===5?2:0):0;
  while(trucks.length>count){
   const i=city.parked.indexOf(trucks.pop());if(i>=0)city.parked.splice(i,1)
  }
  while(trucks.length<count){
   const side=trucks.length?1:-1;
   const v={pos:new THREE.Vector3(gate.x+side*16,.035,-312.5),model:CARS.findIndex(c=>c.cargo),
    kind:0,park:true,evidence:true,h:-side*Math.PI/2,lean:0};
   if(v.model<0)break;
   trucks.push(v);city.parked.push(v)
  }
 }
 stageGate();
 const target=()=>targets[state.step],chapter=()=>Math.min(2,Math.floor(state.step/2));
 const valid=()=>state.active&&a.id===0&&!a.law?.detained&&!a.board&&!a.flight&&!a.city.cabs.riding;
 function route(){
  if(!valid()||!target())return;
  a.tour=null;city.navigate(a,target())
 }
 function start(){
  if(a.id||state.step===6)return;
  state.active=true;stageGate();save();route()
 }
 function pause(){
  if(a.dest===target())city.navigate(a,null);
  state.active=false;stageGate();recorded=0;save()
 }
 function blocked(){
  if(a.id!==0)return 'Switch to Faiz · 1';
  if(a.law?.stars||a.law?.detained)return 'Lose your wanted level';
  if(a.law?.selected||a.held||a.drone)return 'Put your weapon or power away';
  return ''
 }
 function ready(){
  if(!valid()||blocked()||a.y>.2||a.car&&Math.abs(a.car.v)>1.5)return false;
  switch(state.step){
   case 0:case 5:return distance(gate)<16;
   case 1:return !a.car&&city.venues.contact?.service==='hotel';
   case 2:{
    if(a.car||distance(city.gangs.bases[0])>=50)return false;
    const dir=a.heading+(a.orbit||0);
    return city.gangs.active.some(p=>{
     const dx=p.pos.x-a.pos.x,dz=p.pos.z-a.pos.z;
     return dx*Math.sin(dir)+dz*Math.cos(dir)>Math.hypot(dx,dz)*.55&&
      (!a.law?.canSee||a.law.canSee(p.pos,a.pos))
    })
   }
   case 3:return !a.car&&city.venues.contact?.service==='police';
   case 4:return distance(volt)<22
  }
  return false
 }
 const objective=()=>blocked()||[
  'Meet Rafiq at the palace gate','Talk to Riya at Crown Grand',
  'Film both crews on foot at South Docks','Visit Singh at the police desk',
  'Stop at Volt station','Stop at the palace gate'
 ][state.step];
 function hint(){
  if(!state.active)return state.step===6?'Case closed':'Story available';
  if(blocked())return blocked();
  if(state.step===2){
   if(ready())return 'Recording · '+Math.floor(100*recorded/6)+'%';
   if(distance(docks)<35&&a.car)return 'Park and step out to film';
   if(distance(city.gangs.bases[0])<50&&!a.car)return 'Face the crews for 6 seconds'
  }
  if(ready())return ['Read gate log','Ask Riya','Record','Give evidence','Copy plate','Identify truck'][state.step]+'  ›';
  if([0,4,5].includes(state.step)&&distance(target())<13&&a.car)return 'Stop the vehicle';
  return objective()
 }
 function advance(step){
  const old=target();state.step=step;recorded=0;
  const report=step===6?['Mira','Singh has the manifest. Ayan and I are safe. Come home, Faiz.']:detail[step];
  city.systems?.message?.(report);
  if(a.dest===old)city.navigate(a,null);
  if(step===6)state.active=false;
  stageGate();
  save();route()
 }
 function award(ch,n){
  const fresh=city.business.reward(ch,n);
  toast(titles[ch]+' · '+(fresh?'₹'+n.toLocaleString('en-IN')+' credited':'Complete'))
 }
 function act(choice){
  if(!ready())return;
  const s=state.step;
  if(s===0){life.dispatchStory(2,detail[1][1],true);advance(1)}
  else if(s===1){award(0,25000);advance(2)}
  else if(s===3){
   if(!['patrol','camera'].includes(choice))return;
   state.route=choice;state.remaining=choice==='camera'?100:0;
   life.dispatchStory(2,choice==='camera'?'I’ll keep both trucks outside. Check the Volt cameras.':'Singh sent the plate. Hold XC 427. I’m securing the gate.',true);
   award(1,45000);advance(choice==='camera'?4:5)
  }else if(s===4){state.proof=state.remaining>0;state.remaining=0;advance(5)}
  else if(s===5){
   if(choice!=='427')return 'That plate belongs to a cleared driver. Check the evidence and try again.';
   life.dispatchStory(0,'Singh has the forged manifest. Ayan and I are safe. Come home, Faiz.',true);
   life.dispatchStory(1,'I saw you from my window. Can we go to the park tomorrow?');
   award(2,state.proof?125000:75000);advance(6)
  }
 }
 function tick(dt){
  if(!valid()||!dt)return;
  if(state.step===2){
   recorded=ready()?recorded+dt:Math.max(0,recorded-dt*2);
   if(recorded>=6){
    advance(3);toast('Recording saved · Take it to Inspector Singh')
   }
  }else if(state.step===4&&state.remaining>0){
   state.remaining=Math.max(0,state.remaining-dt);
   if(Math.ceil(state.remaining)!==savedSecond){savedSecond=Math.ceil(state.remaining);save()}
   if(!state.remaining)toast('Clip expired · Copy the plate from the backup log')
  }
 }
 function panel({make,main,action,close}){
  const s=state.step,ch=chapter();
  make('small',main,'South Docks  /  '+String(ch+1).padStart(2,'0')+' of 03');
  make('h2',main,titles[ch]);
  if(s===6){
   make('p',main,'Case closed. The family is safe and Crown Grand is cleared. '+(state.proof?'You recovered the full recording.':'Singh verified the plate.'));
   make('p',main,'Total earned  ·  '+(state.proof?'₹1,95,000':'₹1,45,000'));
   return
  }
  const quote=make('div',main,undefined,'caseMessage');
  make('b',quote,detail[s][0]);
  make('p',quote,detail[s][1]);
  if(city.systems?.partners?.together&&a.id===0){
   const tip=make('div',main,undefined,'caseMessage');
   make('b',tip,'Sujal');
   make('p',tip,[
    'I’ll come with you, Faiz. Let’s check the gate log before we wake Ayan.',
    'We know Riya from the hotel deliveries. She’ll have the original receipt.',
    'I’ll keep watch. Face the crews for six seconds so we get a clear shot.',
    'I checked the footage. The two crews swapped trucks. Let’s show Singh.',
    'Straight to Volt, Faiz. I’ll watch the clock.',
    'Check the plate against the log. Those vans are identical.'
   ][s])
  }
  if(s===4)make('p',main,state.remaining>0?'Recover the clip in '+Math.ceil(state.remaining)+'s for a ₹50,000 bonus.':'Footage lost. Use the backup log instead.');
  if(s===5)make('p',main,(state.route==='camera'?'Volt station log':'Singh’s report')+'   /   XC 427');
  make('b',main,objective(),'missionHint');
  const button=(label,fn,style='appPrimary')=>action(main,label,fn,style);
  if(a.id!==0)return;
  if(!state.active){button((s?'Resume':'Start')+'  ·  '+titles[ch],()=>{start();close()});return}
  function confirm(key){act(key);close()}
  if(ready()&&s!==2){
   if(s===3){
    button('Ask Singh for the plate',()=>confirm('patrol'));
    button('Race for the camera clip  ·  100s',()=>confirm('camera'),'appAlt')
   }else if(s===5){
    for(const n of ['472','427']){
     const b=button('Hold XC '+n,()=>{},'appAlt');
     b.onclick=()=>{const error=act(n);if(error)quote.lastChild.textContent=error;else close()}
    }
   }else button(hint(),()=>confirm())
  }else button('Route to '+target().title,()=>{route();close()});
  button('Pause story',()=>{pause();close()},'appAlt')
 }
 return {get step(){return state.step},get active(){return state.active},get target(){return target()},
  get title(){return titles[chapter()]},get timer(){return state.step===4&&state.remaining>0?Math.ceil(state.remaining)+'s':''},
  get recording(){return recorded/6},hint,ready,panel,start,act,tick,pause,route,save}
}

// A single companion slot follows the other playable friend. Walking uses a
// short trail of the player's actual path to get around furniture and corners.
function createPartnership(a,story,message,cast=new Map()){
 const city=a.city,bank=city.business;
 const address=id=>city.spots.find(p=>p.id===id);
 const home=address('cove'),shop=address('customs'),dock=address('dock');
 const mate=()=>a.id===0?2:a.id===2?0:-1;
 const name=()=>a.id===2?'Faiz':'Sujal';
 const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
 let job=bank.jointProgress(),together=job.active,actor,seat,pace=0,stuck=0,talking=0,chat=0;
 const trail=[];
 const rural=()=>job.runs%2===1;
 const title=()=>rural()?'The Valley Run':'Two Keys';
 const fee=()=>rural()?'₹45,000':'₹25,000';
 const target=()=>[home,shop,dock,rural()?city.village.spot:address('hotel')][job.step];
 function blocked(){
  if(mate()<0)return 'Switch to Faiz (1) or Sujal (3)';
  if(a.law?.stars||a.law?.detained)return 'Lose your wanted level';
  if(city.palace.together)return 'Drop the family at the palace';
  if(city.cabs.riding||a.flight)return 'Finish your trip first';
  if(a.held||a.drone||a.law?.selected)return 'Put your weapon or power away';
  return ''
 }
 function ready(){
  if(!job.active||blocked()||a.board||a.y>.2||!actor)return false;
  if(job.step===2||job.step===3&&rural())
   return !!a.car&&seat===a.car&&Math.abs(a.car.v)<.8&&distance(a.pos,target())<18;
  return !a.car&&city.venues.inside?.spot===target()&&distance(actor.g.position,a.pos)<6
 }
 const objective=()=>['Meet inside Cove Villa','Visit Sujal Customs together','Park together at South Docks',
  rural()?'Park together in Old village':'Enter Crown Grand together'][job.step];
 const choice=()=>['Take the spare key','Prepare the car','Load the parts','Hand over the delivery'][job.step];
 function hint(){
  if(blocked())return blocked();
  if(ready())return 'N · '+choice();
  if(job.step===2||job.step===3&&rural()){
   if(!a.car||a.car.d.type==='bike')return 'Get into a car together';
   if(distance(a.pos,target())<18)return 'Stop the car'
  }
  return objective()
 }
 function dialogue(){
  return [
   ['Sujal',rural()?'Remember the broken jeep in Old village? They need our suspension kit before the harvest.':'Remember our first car, Faiz? One key, two friends, always arguing over who got to drive. This time I cut a spare.'],
   ['Faiz',rural()?'You tune the shocks. I’ll check the mountain road and get us a slot at the docks.':'I got us a job with Crown Grand. You handle the workshop, I’ll clear the parts through South Docks.'],
   ['Sujal','The car’s ready. Pick any four-wheeler and I’ll bring the tools. We’ll load up at your dock.'],
   ['Faiz',rural()?'Everything’s aboard. Take the east road through the mountains. They’re waiting in Old village.':'Parts are in. Let’s park outside Crown Grand and carry the order in together.']
  ][job.step]
 }
 function say(line){talking=a.time+4;message(line)}
 function route(){
  if(!job.active||mate()<0)return;
  a.tour=null;city.navigate(a,target())
 }
 function start(){
  if(job.active||blocked())return;
  if(story.active)story.pause();
  bank.setJointActive(true);job=bank.jointProgress();together=true;
  route();say(dialogue())
 }
 function pause(){
  if(!job.active)return;
  if(a.dest===target())city.navigate(a,null);
  bank.setJointActive(false);job=bank.jointProgress()
 }
 function act(){
  if(!ready())return false;
  const old=target(),payout=fee();
  if(!bank.jointStep(job.runs,job.step))return false;
  job=bank.jointProgress();
  if(a.dest===old)city.navigate(a,null);
  if(job.active){route();say(dialogue())}
  else say([name(),'We did it! '+payout+' each, straight into our bank accounts. Fancy another drive?']);
  return true
 }
 function detach(){
  if(actor)actor.g.parent?.remove(actor.g);
  actor=seat=null;trail.length=0;stuck=pace=0
 }
 function invite(on){
  if((on&&blocked())||(!on&&job.active))return;
  together=on;
  if(!on)detach();
  say([name(),on?'I’m with you. You drive, I’ll take the passenger seat.':'See you back at the villa. Call me any time.'])
 }
 function ride(car){
  if(seat===car)return;
  const {g,rig,scale}=actor,{root,spine,head,sides,shadow}=rig.mounts;
  seat=car;trail.length=0;car.m.g.add(g);
  rig.pose(0,0,0,false,false,false,{time:a.worldT});
  g.scale.copy(scale).multiplyScalar(.71);g.rotation.set(0,0,0);
  const coupe=!!car.m.coupe;
  g.position.set(coupe?-.38:-.3,(car.d.seatY||0)+.414-(coupe?.05:0)-.946*g.scale.y,
   (car.d.seatZ||0)+(coupe?.66:0)-.462);
  root.position.set(0,.946,0);root.rotation.set(0,0,0);
  spine.rotation.set(.09,0,0);head.rotation.set(-.07,0,0);shadow.visible=false;
  for(const l of sides){
   l.contact.visible=false;l.thigh.rotation.set(-1.42,0,l.s*.08);
   l.shin.rotation.set(1.24,0,0);l.foot.rotation.set(.18,0,0);
   l.upper.rotation.set(-.32,0,l.s*.2);l.fore.rotation.set(-1.06,l.s*.26,0)
  }
 }
 function spawn(venue){
  const {g,scale}=actor;
  seat=null;trail.length=0;stuck=0;city.scene.add(g);
  g.scale.copy(scale);g.rotation.set(0,a.heading,0);
  if(venue)g.position.set(venue.x-3*venue.s,.065,venue.edge-6*venue.s);
  else{
   const h=a.heading;
   g.position.set(a.pos.x-1.4*Math.sin(h)+.77*Math.cos(h),.052,a.pos.z-1.4*Math.cos(h)-.77*Math.sin(h))
  }
  city.resolve(g.position,.34)
 }
 function tick(dt){
  if(a.board||a.map)return;
  const id=mate(),venue=city.venues.inside;
  const visiting=!together&&id===2&&venue?.spot.owner===2;
  if(id<0||!together&&!visiting||a.flight||a.law?.detained||city.cabs.riding||city.palace.together||a.car?.d.type==='bike'){
   if(actor)detach();
   return
  }
  if(!actor||actor.id!==id){
   detach();
   const look=bank.outfit(id);
   let entry=cast.get(id);
   if(entry?.look!==look){
    if(entry)releaseModel(entry.rig);
    const rig=bank.avatar(id),g=rig.g;
    g.name='Best friend / '+name();g.userData.partner=true;
    entry={id,rig,g,scale:g.scale.clone(),look};cast.set(id,entry)
   }
   actor=entry
  }
  if(a.car){ride(a.car);return}
  const {g,rig}=actor,p=g.position;
  if(seat||!g.parent||distance(p,a.pos)>32||stuck>3)spawn(visiting?venue:null);
  let speed=0;
  if(together&&dt>0){
   const gap=distance(p,a.pos);
   if(gap>1.6&&(!trail.length||distance(trail[trail.length-1],a.pos)>.42))trail.push(a.pos.clone());
   while(trail.length>60||trail.length>1&&distance(trail[0],p)<.48)trail.shift();
   if(gap>1.6){
    const dx=trail[0].x-p.x,dz=trail[0].z-p.z,d=Math.hypot(dx,dz);
    const move=Math.min(d,Math.min(10,2.3+gap*1.35)*dt,.34,gap-1.5);
    const x=p.x,z=p.z;
    if(d>0){p.x+=dx*move/d;p.z+=dz*move/d}
    city.resolve(p,.34);
    const progress=Math.hypot(p.x-x,p.z-z);
    speed=progress/dt;pace+=progress*3.65;
    stuck=speed<.15?stuck+dt:0;
    if(speed>.15)g.rotation.y=Math.atan2(p.x-x,p.z-z)
   }else{trail.length=0;stuck=0}
  }
  if(speed<=.15)g.rotation.y=Math.atan2(a.pos.x-p.x,a.pos.z-p.z);
  rig.pose(pace,speed,0,false,false,false,{time:a.worldT,talk:talking>a.time})
 }
 function panel({main,make,action,close}){
  make('small',main,'FAIZ & SUJAL   /   BEST FRIENDS');
  make('h2',main,title());
  const quote=make('div',main,undefined,'caseMessage');
  const [speaker,line]=dialogue();
  make('b',quote,speaker);make('p',quote,line);
  make('p',main,fee()+' each   ·   '+job.runs+' completed   ·   Stop '+(job.step+1)+' of 4');
  const button=(label,f,cls='appAlt')=>action(main,label,()=>{f();close()},cls);
  make('b',main,job.active?hint():blocked()||objective(),'missionHint');
  if(job.active){
   if(ready())button(choice(),act,'appPrimary');
   else if(mate()>=0)button('Route to '+target().title,route,'appPrimary');
   button('Pause job and keep exploring',pause)
  }else{
   const verb=job.step?'Resume':'Start';
   if(!blocked())button((story.active?'Pause South Docks and '+verb.toLowerCase():verb)+' · '+title(),start,'appPrimary');
   if(mate()>=0&&(together||!blocked()))button(together?'Say goodbye to '+name():'Invite '+name()+' to hang out',()=>invite(!together))
  }
  if(together&&mate()>=0&&!blocked())button('Talk to '+name(),()=>{
   const lines=a.id===0?['I still have that old photo of us pushing your first car up the hill.','Come round for chai at the villa. I saved you the seat by the water.','You gave me the first job at your dock. Now we both have our names over a door.']:
    ['Remember when we fixed up that garage with just a toolbox and a radio?','Mira and Ayan keep asking when you’ll come over for dinner.','You built something special at the workshop, Sujal. I’m proud of you.'];
   say([name(),lines[chat++%lines.length]])
  });
  make('p',main,'Press N at each stop. Switch between Faiz (1) and Sujal (3). Your friend follows on foot and rides in your car.');
  make('h3',main,'Sujal’s places');
  for(const spot of [home,shop])button(spot.title+'  →',()=>{a.tour=null;city.navigate(a,spot)})
 }
 if(job.active){if(story.active)story.pause();route()}
 return {tick,panel,ready,hint,start,act,pause,invite,exit:detach,
  get active(){return job.active},get together(){return together},get title(){return title()},
  get position(){return actor&&!seat?actor.g.position:null}}
}

// App launchers use the existing modal lifecycle, so input and physics pause together.
const cityGlyphs={
 Family:'M15 20v-2a6 6 0 0 0-12 0v2M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M16 4a3 3 0 0 1 0 6m1 3q4 1 4 6',
 Maps:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
 Cabs:'M3 12l2-6h14l2 6v6H3zM3 12h18M7 15h1m8 0h1M9 3h6M5 18v2m14-2v2',
 Bank:'M2 9l10-6 10 6H2m4 3v5m6-5v5m6-5v5M3 21h18',
 Weather:'M8 20a5 5 0 1 1 3.7-8.4A4.5 4.5 0 1 1 17 20H8M10 7a4 4 0 0 1 8 1m-4-6v1m6 0-1 1m3 4h-1M7 4l1 1',
 Story:'M4 4h12l4 4v12H4zM8 9h4m-4 4h8m-8 4h6',
 Settings:'M4 6h6m4 0h6M4 12h2m4 0h10M4 18h10m4 0h2M10 4v4m-4 2v4m8 2v4',
 Gear:'M5 6h14M5 12h14M5 18h14'
};
function cityGlyph(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+cityGlyphs[name]+'"/></svg>'
}
function createCitySystems(climate){
 const companions=new Map();
 let player,story,partners,stamp,caseCard,tools,bar,subtitle,until=0,previous='',last=-1;
 function start(a){
  player=a;story=createDocksStory(a);partners=createPartnership(a,story,message,companions);
  if(!bar){
   bar=document.createElement('div');bar.id='cityLive';
   bar.innerHTML='<button id="cityTime" title="Weather and time"></button><button id="cityCase" aria-label="Open story"></button>';
   subtitle=document.createElement('div');subtitle.id='cityDialogue';subtitle.hidden=true;
   subtitle.setAttribute('role','status');
   $('portHud').append(bar,subtitle);
   stamp=$('cityTime');caseCard=$('cityCase');
   tools=document.createElement('button');tools.id='cityTools';tools.title='Show or hide actions';
   tools.innerHTML=cityGlyph('Gear')+'<span>Actions</span>';
   $('wactions').append(tools);
   stamp.onclick=()=>player.city.palace.life.open(-4);
   caseCard.onclick=()=>player.city.palace.life.open(-5);
   tools.onclick=()=>toggle(!document.body.classList.contains('cityToolsOpen'));
   window.addEventListener('pagehide',()=>{if(player){story.save();climate.save()}})
  }
  last=-1;until=0;previous='';toggle(false);
  if(story.active)story.route();
  tick(a,0)
 }
 function toggle(on){
  document.body.classList.toggle('cityToolsOpen',on);
  tools.setAttribute('aria-expanded',String(on));tools.lastChild.textContent=on?'Less':'Actions'
 }
 function exit(){
  partners?.exit();story?.save();player=null;climate.stop();toggle(false)
 }
 function message([sender,line]){
  if(!player||!subtitle)return;
  until=player.time+Math.min(9,4+line.length/24);
  const who=document.createElement('b');who.textContent=sender;
  subtitle.replaceChildren(who,document.createTextNode(line))
 }
 function tick(a,dt){
  story.tick(dt);partners.tick(dt);
  subtitle.hidden=a.time>=until||a.map||!!a.law?.stars;
  if(a.time<last)return;
  last=a.time+.1;
  const t=a.city.palace.life.time,f=cityForecast(t,climate.mode);
  const text=cityClock(t)+'  ·  '+f.kind;
  if(stamp.textContent!==text)stamp.textContent=text;
  const current=partners.active?partners:story,idle=!current.active;
  const head=idle?'Story':current.title+(current.timer?'  /  '+current.timer:'');
  const body=idle?(story.step===6?'Case closed':(story.step?'Resume':'New')+' · '+story.title):current.hint();
  const ready=!idle&&current.ready();
  const key=head+body+ready+idle;
  if(key!==previous){
   previous=key;
   caseCard.className=(idle?'idle':'live')+(ready?' ready':'');
   caseCard.innerHTML='<small></small><b></b>';
   caseCard.firstChild.textContent=head;
   caseCard.lastChild.textContent=body
  }
  caseCard.style.setProperty('--recorded',(100*story.recording)+'%')
 }
 function screen(ui){
  const {page,main,make,action,close,setPage,wait}=ui,a=player;
  const t=a.city.palace.life.time,f=cityForecast(t,climate.mode);
  const to=page=>()=>setPage(page);
  const launch=f=>()=>{close();f()};
  if(page===-6||page===-5&&partners.active){partners.panel(ui);return}
  if(page===-5){
   story.panel(ui);
   action(main,'Faiz & Sujal  ·  Best friends',to(-6),'appAlt');return
  }
  if(page===-4){
   make('small',main,a.city.zone(a.pos)+'  /  '+cityClock(t));
   make('h2',main,f.kind==='Storm'?'Thunderstorm':f.kind);
   make('p',main,climate.mode==='Auto'?f.next+' in '+f.wait+' game minutes':'Manual weather · Choose Auto to restore forecasts');
   const opts=make('div',main,undefined,'skyOptions');
   for(const option of climate.options){
    const b=action(opts,option,()=>climate.set(option),'choice');
    b.setAttribute('aria-pressed',String(option===climate.mode))
   }
   make('h3',main,'Wait until');
   const times=make('div',main,undefined,'skyOptions');
   for(const [title,h] of [['Dawn',6],['Noon',12],['Dusk',18],['Night',22]]){
    const b=action(times,title,()=>{wait(h);close()},'choice');
    b.disabled=!!(a.law?.stars||a.city.cabs.active||story.timer||a.city.palace.life.danger())
   }
   make('p',main,'Time moves forward for the household too. Waiting is disabled during danger, a cab trip or a timed objective.');
   return
  }
  const hero=action(main,undefined,to(-4),'phoneHero');
  hero.dataset.sky=citySunlight(t).day<.4?'night':f.rain?'rain':'day';
  make('span',hero,a.city.zone(a.pos)+'   /   '+f.kind);
  make('b',hero,cityClock(t));
  make('small',hero,climate.mode==='Auto'?f.next+' in '+f.wait+' min':'Weather settings');
  const friends=action(main,undefined,to(-6),'phoneStory partnerCard');
  make('small',friends,partners.active?'Working together  /  '+partners.title:'Best friends');
  make('b',friends,'Faiz & Sujal');
  make('span',friends,partners.active?partners.hint():partners.together?'Together  ·  Talk or take a job  →':'Hang out or take a job  →');
  if(!partners.active){
   const featured=action(main,undefined,to(-5),'phoneStory');
   make('small',featured,story.active?'Story in progress':'South Docks  /  Story');
   make('b',featured,story.step===6?'Case closed':story.title);
   make('span',featured,story.active?story.hint():'View case  →');
  }
  const apps=make('div',main,undefined,'phoneApps');
  const app=(title,fn)=>{
   const b=action(apps,undefined,fn,'phoneApp');
   const i=make('i',b);i.innerHTML=cityGlyph(title);
   make('span',b,title);return b
  };
  const fam=app('Family',to(-1));
  const unread=a.city.palace.life.contacts.reduce((n,c)=>n+c.unread,0);
  if(unread)make('u',fam,String(unread));
  app('Maps',launch(()=>a.city.showMap(a)));
  app('Cabs',launch(()=>a.city.cabs.open()));
  app('Bank',launch(()=>a.city.business.open()));
  app('Story',to(-5));app('Weather',to(-4));
  make('div',main,'Available  ·  ₹'+a.city.business.available(a.id).toLocaleString('en-IN'),'phoneBalance')
 }
 return {start,exit,tick,screen,message,get story(){return story},get partners(){return partners}}
}
