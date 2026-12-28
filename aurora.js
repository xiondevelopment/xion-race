// Aurora Bay. Distances and geometry use the circuit's metre scale.
function buildAuroraBay(){
 const random=mulb(83215),V=THREE.Vector3;
 const cyan=0x47faff,pink=0xff318a,gold=0xffb253,violet=0x9a64ff,white=0xc8eaff;
 const palette=[cyan,cyan,pink,violet,white,0x307cff,gold,0x28ffc9];
 const pick=()=>palette[Math.floor(random()*palette.length)];
 const lamp=new THREE.MeshBasicMaterial({toneMapped:false});
 const metal=new THREE.MeshStandardMaterial({color:0x263455,metalness:.62,roughness:.35,envMapIntensity:1.15});
 const pos=(i,s,y)=>P[i].clone().addScaledVector(Nm[i],s).add(new V(0,y,0));
 const unit=new THREE.BoxGeometry(),dummy=new THREE.Object3D();
 const rods=[],columns=[],shade=[];
 const insert=(list,p,w,h,d,colour,yaw=0)=>{
  dummy.position.copy(p);dummy.scale.set(w,h,d);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();
  list.push([dummy.matrix.clone(),colour])
 };
 function line(a,b,w,c,list=rods,h=w){
  dummy.position.lerpVectors(a,b,.5);dummy.lookAt(b);
  dummy.scale.set(w,h,a.distanceTo(b)+.016);
  dummy.updateMatrix();list.push([dummy.matrix.clone(),c])
 }
 function batch(list,geometry,material,glow=false){
  const o=new THREE.InstancedMesh(geometry,material,list.length);
  list.forEach(([matrix,hex],i)=>{
   o.setMatrixAt(i,matrix);
   o.setColorAt(i,new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(glow?1.48:1))
  });
  o.frustumCulled=false;S.add(o);return o
 }
 // A separate city light probe keeps the high-rise windows visible in glossy paint.
 const probe=cv(1024,512,(ctx,w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);
  ['#010317','#0b1c40','#26386c','#191a34','#030916'].forEach((col,i)=>g.addColorStop(i/4,col));
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let x=0;x<w;){
   const a=random()*27+7,top=70+random()*149;
   ctx.fillStyle='#05081b';ctx.fillRect(x,top,a,264-top);
   const tint=['#17baff','#8182ff','#ecc6a5','#f63083','#52ffe3'][random()*5|0];
   ctx.fillStyle=tint;ctx.fillRect(x,top,1,266-top);
   for(let y=top+4;y<260;y+=5)for(let u=x+2;u<x+a-2;u+=4)if(random()>.72){
    ctx.fillStyle=random()>.57?'#d8edff':tint;ctx.fillRect(u,y,2,2)
   }
   ctx.globalAlpha=.32;ctx.fillStyle=tint;ctx.fillRect(x,267,4,44+random()*72);
   ctx.globalAlpha=1;x+=a
  }
  ctx.fillStyle='#81efff';ctx.fillRect(0,252,1024,4)
 });
 probe.mapping=THREE.EquirectangularReflectionMapping;
 const pm=new THREE.PMREMGenerator(R),filtered=pm.fromEquirectangular(probe);
 S.environment=filtered.texture;pm.dispose();probe.dispose();environment.dispose();
 const clockTime={value:0};
 sky.material.dispose();
 sky.material=new THREE.ShaderMaterial({
  depthWrite:false,side:THREE.BackSide,toneMapped:false,
  uniforms:{weather:skyUniforms.cloud,clockTime},
  vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 ray;
   uniform float weather,clockTime;
   float hash(vec2 p){return fract(sin(dot(p,vec2(31.375,15.279)))*24352.64);}
   void main(){
    vec3 d=normalize(ray);
    float height=max(d.y,0.);
    float yaw=atan(d.z,d.x);
    vec3 light=mix(vec3(.044,.034,.16),vec3(.085,.315,.53),.5+.5*sin(yaw*3.));
    vec3 sky=vec3(.008,.015,.076)+light*exp(-height*4.);
    float arc=height-.35-.065*sin(yaw*4.+clockTime*.021)-.04*sin(11.*yaw+height*6.);
    float curtain=exp(-abs(arc)*12.)*(.51+.18*cos(yaw*34.+height*18.)+.25*sin(yaw*8.-clockTime*.026));
    sky+=curtain*mix(vec3(.32,.015,.37),vec3(.008,.46,.39),.5+.5*sin(3.*yaw+clockTime*.043));
    vec2 star=vec2(yaw,height)*340.;
    sky+=step(.993,hash(floor(star)))*(1.-smoothstep(.06,.47,length(fract(star)-.5)))*smoothstep(.12,.6,height);
    float moon=distance(d,normalize(vec3(.99,.226,-.14)));
    sky+=vec3(.37,.64,1.)*(.23*exp(-moon*8.)+.52*exp(-moon*32.)+.95*(1.-smoothstep(.032,.034,moon)));
    gl_FragColor=vec4(mix(sky,vec3(.066,.102,.196),weather*.63),1.);
   }`
 });
 // Open the eastern bank for the bay. The bridge sits above the waterline.
 const shore=gr.geometry.attributes.position;
 for(let i=0;i<shore.count;i++){
  const f=clamp((shore.getX(i)-265)/31,0,1);
  shore.setY(i,-f*f*13)
 }
 gr.geometry.computeVertexNormals();
 const water=new THREE.Mesh(new THREE.PlaneGeometry(1500,2400).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
  uniforms:{clockTime},vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
  fragmentShader:`varying vec3 v;uniform float clockTime;
   void main(){
    vec3 d=normalize(v-cameraPosition);
    float wave=sin(v.x*3.+clockTime+sin(v.z*2.))+sin(13.*v.z-2.*clockTime);
    float x=atan(d.z,d.x)*51.+wave*.28;
    float stripes=pow(max(0.,sin(x)*sin(x*.14)),5.);
    vec3 col=vec3(.022,.08,.18)+stripes*mix(vec3(.15,.64,.9),vec3(.97,.07,.5),.5+.5*sin(x*.5))*(.5+.22*wave);
    gl_FragColor=vec4(col,1.);
   }`
 }));
 water.position.set(1015,-1.65,100);S.add(water);
 // Real-scale windows with bright office floors, unoccupied suites and dark spandrels.
 const offices=cv(1024,1024,(x,w,h)=>{
  x.fillStyle='#080f20';x.fillRect(0,0,w,h);
  for(let r=0;r<32;r++){
   const bright=random(),tone=random();
   for(let c=0;c<32;c++){
    const lit=random()<.13+bright*.32;
    x.fillStyle=lit?(tone<.27?'#ffe4bc':tone<.6?'#89dafe':'#e0ebff'):'#285486';
    x.globalAlpha=lit?random()*.65+.26:.08+random()*.38;
    x.fillRect(c*32+2,r*32+1,29,23);
    x.fillStyle='#161830';x.fillRect(c*32+4,r*32+9,6+random()*16,15);
    x.globalAlpha=1;
    if(lit){x.fillStyle='#bcd9ff';x.fillRect(c*32+3,r*32+2,19,2)}
   }
   if(r%8===0){x.fillStyle='#304972';x.fillRect(0,r*32+29,w,2)}
  }
 });
 const glass=new THREE.MeshStandardMaterial({map:offices,emissiveMap:offices,emissive:0xbac9ef,emissiveIntensity:.76,roughness:.23,metalness:.61,envMapIntensity:.93});
 glass.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vUv=vec2(uv.x*length(instanceMatrix[0].xyz)/51.,uv.y*length(instanceMatrix[1].xyz)/100.);
    vUv.x+=fract(instanceMatrix[3].x*.18);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance*=vColor.rgb;`)
 };
 const track=new THREE.CatmullRomCurve3([[64,22,-202],[82,22,-48],[61,23,32],[11,25,105],[-68,36,216],[-186,43,275],[-322,44,202],[-373,44,45],[-297,49,-87],[-164,34,-208]].map(q=>new V(...q)),true);
 const railPts=track.getSpacedPoints(200),rail=[],guide=[];
 const plots=[];
 function tower(x,z,w,h,d,style){
  const c=pick(),t=random(),silhouette=style%4;
  const levels=silhouette===0?3:silhouette===1?2:1;
  let y=0;
  for(let k=0;k<levels;k++){
   const a=w*(1-.17*k),b=d*(1-.17*k),height=levels===1?h:k===0?h*.63:levels===2?h*.37:h*.185;
   const tint=t<.3?0x94efff:t<.57?0xffcfa6:0xb4bbff;
   insert(columns,new V(x,y+height/2,z),a,height,b,tint);
   insert(shade,new V(x,y+height,z),a+.6,1.1,b+.6,0xffffff);
   insert(rods,new V(x,y+height-.59,z),a+.69,.33,b+.69,c);
   if(k===0&&style%3!==1){
    for(const sign of [-1,1]){
     insert(rods,new V(x+sign*(a*.5+.09),y+height*.55,z+b*.5),.32,height*.89,.37,c);
     insert(rods,new V(x-sign*a*.5,y+height*.55,z-b*.5),.34,height*.89,.34,c)
    }
   }
   y+=height
  }
  if(style%3===0){
   insert(shade,new V(x,h+3,z),w*.43,6,d*.4,0xffffff);
   insert(rods,new V(x,h+6,z),w*.44,.86,d*.41,c);
   insert(shade,new V(x,h+10,z),.4,15,.4,0xffffff);
   insert(rods,new V(x,h+18,z),.66,.68,.66,0xff2438)
  }
  if(style%5===0)for(let i=0;i<5;i++)insert(rods,new V(x,9+i*1.35,z),w+.1,.21,d+.1,c);
 }
 // Keep the inside of the boulevard open around the scenic approach.
 for(let i=0;i<1100&&plots.length<(mobileMode?155:236);i++){
  const x=random()*1160-580,z=random()*1010-445;
  const w=13+random()*20,d=12+random()*21,r=.55*Math.hypot(w,d);
  if(x>269-r&&x<483+r||Math.hypot(x-172,z-23)<45+r||minD(x,z)<r+19||
     plots.some(p=>(x-p.x)**2+(z-p.z)**2<(r+p.r+4)**2))continue;
  const h=19+random()**1.67*(x>470?165:113);
  if(railPts.some(a=>a.y<h+5&&(a.x-x)**2+(a.z-z)**2<(r+5)**2))continue;
  plots.push({x,z,r});buildingZones.push({pos:new V(x,0,z),radius:r});
  tower(x,z,w,h,d,i)
 }
 // Landmarks at the end of the avenue.
 tower(173,24,24,89,24,7);
 const torus=(r,t,c,p,a,b)=>{
  const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,96),new THREE.MeshBasicMaterial({color:c,toneMapped:false}));
  o.position.copy(p);o.rotation.set(a,b,0,'YXZ');S.add(o);return o
 };
 for(let i=0;i<3;i++)torus(26-i*2,.35-i*.045,[cyan,violet,pink][i],new V(173,93+i*2,24),1.23,.82);
 const orbit=torus(20,.53,cyan,new V(202,39,-7),0,1.28);
 torus(18.9,.22,pink,orbit.position,0,1.28);
 for(let i=0;i<70;i++){
  const a=i*Math.PI/35;
  insert(rods,new V(202+5.92*Math.cos(a),39+20.61*Math.sin(a),-7-19.74*Math.cos(a)),.23,.49,.24,i%5?cyan:white)
 }
 for(let z of [-23,9])insert(shade,new V(202,13,z),1.7,26,1.7,0xffffff);
 // Spline-mounted street lighting, coloured parapets and the port skybridge.
 bar.material.color.setRGB(.14,.22,.34);
 for(let k=0;k<N;k++){
  const j=(k+1)%N,c=k<61||k>564?cyan:k<165?0x398dff:k<258?pink:k<366?violet:k<471?0xff8c36:cyan;
  for(const side of [-1,1]){
   const a=pos(k,12.36*side,.81),b=pos(j,12.36*side,.81);
   if(cutDist(a.x,a.z)<10||cutDist(b.x,b.z)<10)continue;
   line(a,b,.125,side===1?c:k>200&&k<300?cyan:pink);
   if(k%3===0)line(pos(k,side*12.09,.22),pos(k,side*12.09,.64),.125,white);
   if(k>=65&&k<160){
    const h=3+29*(.5+.5*Math.cos((k-65)*Math.PI/24));
    const h1=3+29*(.5+.5*Math.cos((j-65)*Math.PI/24));
    line(pos(k,side*13.54,h),pos(j,side*13.54,h1),.22,c);
    line(pos(k,side*13.54,1),pos(k,side*13.54,h),.092,white,shade);
    if((k-65)%48===0)line(pos(k,side*13.54,0),pos(k,side*13.54,35),1.35,white,shade)
   }
  }
  const portal=(k>=580||k<=24)&&k%4===0||k>=210&&k<240&&k%2===0||k>312&&k<339&&k%3===0;
  if(portal){
   const h=inTube(k)?7.7:12.8,shift=inTube(k)?0:3.9;
   const hue=inTube(k)?(k%4===0?pink:violet):k>300&&k<340?gold:k%12===0?pink:cyan;
   const point=(x,y)=>pos(k,x,y).addScaledVector(T[k],-shift*y/h);
   const rail=[point(-12,.84),point(-12,h*.69),point(-8.5,h),point(8.5,h),point(12,h*.69),point(12,.84)];
   for(let i=1;i<rail.length;i++){
    line(rail[i-1],rail[i],.45,white,shade);
    for(const sign of [-1,1])line(rail[i-1].clone().addScaledVector(T[k],sign*.25),rail[i].clone().addScaledVector(T[k],sign*.25),.129,hue)
   }
  }
 }
 // Backlit wayfinding and individual district marquees.
 function placard(k,side,title,small,hue,wide=false){
  const tex=cv(1024,256,(x,w,h)=>{
   x.fillStyle='#08152b';x.fillRect(0,0,w,h);
   x.fillStyle=hue;x.fillRect(0,0,10,h);x.fillRect(0,h-6,w,6);
   x.textAlign='left';x.font='bold 40px sans-serif';x.fillText(small,46,65);
   x.fillStyle='#ebfaff';x.font='bold 99px sans-serif';x.fillText(title,40,182,930);
   x.fillStyle=hue;for(let i=0;i<4;i++)x.fillRect(870+i*29,34,15,25)
  });
  tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const o=new THREE.Mesh(new THREE.PlaneGeometry(wide?17:10,wide?4.25:2.5),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  o.position.copy(pos(k,side*18.9,wide?11.5:5.4));
  o.rotation.y=HD[k]+Math.PI+side*.53;
  if(cutDist(o.position.x,o.position.z)<12)return;
  insert(shade,o.position.clone().addScaledVector(new V(Math.sin(o.rotation.y),0,Math.cos(o.rotation.y)),-.31),wide?17.3:10.3,wide?4.54:2.8,.56,white,o.rotation.y);
  line(pos(k,side*18.9,0),o.position,.43,white,shade);S.add(o)
 }
 placard(10,1,'AURORA BAY','01    /    CENTRAL','#50ffed',true);
 placard(51,-1,'TIDEWAY','02    /    HARBOUR','#73bbff');
 placard(181,1,'PRISM','03    /    UNDERPASS','#ff4188',true);
 placard(282,-1,'ORBITAL','04    /    MAGLEV','#af9dff');
 placard(366,1,'SKYLINE','05    /    OVERLOOK','#ffae69');
 placard(505,-1,'GARDENS','06    /    CANAL WALK','#63ffce');
 placard(572,1,'AURORA BAY','01    /    CENTRAL','#64fffc');
 batch(columns,unit,glass);batch(rods,unit,lamp,true);batch(shade,unit,metal);
 // Elevated express line follows a closed curve well above the road.
 for(let k=0;k<200;k++){
  const a=railPts[k],b=railPts[k+1];line(a,b,4.3,white,rail,1.25);
  line(a.clone().add(new V(0,.72,0)),b.clone().add(new V(0,.72,0)),4.32,violet,guide,.093);
  if(k%6===0&&minD(a.x,a.z)>17)line(new V(a.x,0,a.z),a,1.46,white,rail)
 }
 batch(rail,unit,metal);batch(guide,unit,lamp,true);
 const carriage=new THREE.Group();
 function coach(w,h,d,x,y,z,mat){
  const part=new THREE.Mesh(unit,mat);part.scale.set(w,h,d);part.position.set(x,y,z);carriage.add(part)
 }
 const windows=new THREE.MeshBasicMaterial({color:0x70ddff,toneMapped:false});
 const paint=new THREE.MeshStandardMaterial({color:0x909db2,metalness:.73,roughness:.34});
 coach(3.4,2.94,10.8,0,2.43,0,paint);
 coach(3.45,.2,10.81,0,1.45,0,windows);
 for(let j=0;j<6;j++)coach(3.48,1,1.29,0,2.79,j*1.76-4.4,windows);
 batchRigid(carriage);
 const train=Array.from({length:6},()=>{const o=carriage.clone();S.add(o);return o});
 const length=track.getLength();
 return {update(t){
  clockTime.value=calm?0:t;
  train.forEach((o,i)=>{
   let u=(.178+(t*18-i*11.4)/length+1)%1;
   o.position.copy(track.getPointAt(u));o.lookAt(track.getPointAt((u+.002)%1))
  })
 }}
}
