// Xion crew • All dimensions in metres, facing +Z. Geometry and skin weights
// are authored in a common bind pose so sleeves and trouser legs bend as one.
const XionCrew=(()=>{
 const V=THREE.Vector3,TAU=Math.PI*2,PI=Math.PI;
 const {sin,cos,abs,pow,sqrt,atan2}=Math;
 const sat=x=>Math.max(0,Math.min(1,x)),ramp=(x,a,b)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
 const blend=(a,b,t)=>a+(b-a)*t;
 const gauss=x=>Math.exp(-x*x);
 const portrait=new THREE.TextureLoader().load('./scenery/crew.webp');
 portrait.encoding=THREE.sRGBEncoding;portrait.anisotropy=4;
 const texCache={},uniforms=new Map();
 // Share the bind-pose mesh across pedestrians and staff. Uniform colour,
 // skeleton, expressions and animation remain independent for each person.
 function dress(model,palette){
  const geo=new THREE.BufferGeometry(),base=model.body;
  geo.setIndex(base.index);
  for(const [key,attr] of Object.entries(base.attributes))geo.setAttribute(key,attr);
  const colors=base.attributes.color.clone(),tints=palette.map(c=>linearColor(c));
  for(const [start,end,slot] of model.panels){
   const tint=tints[slot];
   for(let i=start;i<end;i++){
    const light=colors.getX(i);
    colors.setXYZ(i,light*tint.r,light*tint.g,light*tint.b)
   }
  }
  return geo.setAttribute('color',colors)
 }
 // The left half of the atlas contains the four leads, the right half
 // twelve residents. Coordinates are measured in the original photographs.
 // Eye midpoint, spacing, roll, nose tip, lip seam, chin, complexion,
 // hair colour, beard coverage, jaw breadth and nose projection.
 const faces=new THREE.TextureLoader().load('./scenery/faces.webp');
 faces.encoding=THREE.sRGBEncoding;faces.anisotropy=4;
 const heads=new Map(),cuts=new Map();
 const portraits=[
  [338,250,181,.013,342,355,344,443,602,0xb27656,0x241c19,.96,.016,1.02],
  [947,278,187,.004,950,390,950,474,593,0xbb7d5f,0x241a17,0,-.115,.86],
  [322,854,194,.004,325,946,327,1043,1220,0x955d43,0x211b19,1,.066,1.06],
  [956,862,185,-.012,965,968,964,1056,1196,0xc8906f,0x281e18,.13,-.026,.94],
  [185,130,132,-.012,187,202,187,264,358,0xb27b5e,0x241c19,.49,.025,1.04],
  [546,136,135,-.01,547,205,547,268,355,0xbb7e5c,0x211917,0,-.05,.87],
  [910,126,131,.007,912,197,910,262,359,0x855339,0x59534d,.38,.037,1.1],
  [1274,131,124,-.014,1275,204,1275,268,357,0xc38c68,0x201d1d,0,-.038,.93],
  [186,475,129,-.016,187,551,187,613,708,0xa76f50,0x362e29,.22,.048,1.10],
  [546,491,129,0,548,553,548,620,705,0xb67956,0x2a221e,0,.008,.9],
  [908,485,126,-.01,911,538,911,603,711,0x714630,0x221a19,0,.082,.96],
  [1266,483,131,.003,1268,553,1267,616,710,0xc58b67,0x35261c,.7,-.035,1.05],
  [186,857,130,.004,187,914,186,983,1084,0xa6785e,0x696561,.32,.065,1.07],
  [543,859,128,-.005,543,925,545,994,1076,0xd19a7d,0x30211a,0,-.105,1],
  [908,851,133,-.015,912,916,912,983,1082,0x794831,0x221d18,.075,.033,1.06],
  [1277,852,137,-.013,1275,924,1275,992,1083,0xb77c56,0x1c1918,.15,-.019,1.13]
 ];
 // Keep the body rig independent of facial identity and outfit colours.
 function resident(id,seed,outfit,officer=0,style=null){
  return create(id,false,false,outfit,officer,style,4+id+4*(Math.abs(seed)%3))
 }
 function surface(){
  if(!texCache.weave){
   texCache.weave=cv(512,512,(ctx,w,h)=>{
    const rng=mulb(83612),im=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const k=(x+y*w)*4;
     const grain=(rng()-.5)*47+8*sin((x+y)*PI/2)+6*cos(y*PI);
     const v=221+grain+6*cos((x+2*y)*PI/8);
     im.data.set([v,v,v,255],k)
    }
    ctx.putImageData(im,0,0)
   });texCache.weave.encoding=THREE.LinearEncoding
  }
  return texCache.weave
 }
 function create(id,boss=false,suit=false,wardrobe=null,officer=0,style=null,identity=id){
  const cast=portraits[identity],civilian=identity>=4;
  const g=new THREE.Group(),lady=id===1,big=id===2;
  const small=low||mobileMode,random=mulb(627+id),segments=small?16:26;
  const height=officer?.992+officer*.012:(lady?.948:big?1.046:1)*(civilian?1+.024*sin(identity*5):1),width=officer?1.042:lady?.885:big?1.095:.978;
  // Negative material IDs distinguish editable panels even if
  // two garments, or a garment and the face, have the same colour.
  const key=wardrobe&&!boss&&!suit?[id,!!officer,style||'uniform',small].join(':'):null;
  const palette=key?[-1,-2,-3]:wardrobe;
  const info=palette?[...crew[id].slice(0,3),...palette,crew[id][6]]:crew[id],coat=boss?0x1f1e23:info[3],stripe=boss?0xa81d28:info[4],trousers=suit?coat:info[5];
  const shirt=style?-4:wardrobe?0x24303d:id===0?0xd8cfc0:id===3?0x162337:0x17191d,skin=suit?0x252634:cast[9];
  const shoe=style?-5:officer?0x171d24:big?0x714831:id===3?0xe5e6e1:0x201f23,rubber=0x171619,sole=style==='tailored'?0x1f1b19:officer?0x13171d:lady||id===3?0xe1ded8:big?0x342920:0x0f1011;
  const armX=big?.225:lady?.192:.207, hipX=lady?.094:.099;
  const pelvisY=.946,shoulderY=1.452,headY=1.574,ankleY=.093;
  // The officer's two-link leg solver assumes equal thigh and shin lengths.
  const L=officer?(pelvisY-ankleY)/2:.435;
  const bones=[],rest=[];
  const bone=(parent,x,y,z,name)=>{
   const b=new THREE.Bone();b.name=name;b.userData.n=bones.length;bones.push(b);
   const p=new V(x,y,z);rest.push(p);b.position.copy(p);
   if(parent){b.position.sub(rest[parent.userData.n]);parent.add(b)}return b
  };
  const root=bone(null,0,pelvisY,0,'Hips'),spine=bone(root,0,1.046,0,'Lumbar'),chest=bone(spine,0,1.255,0,'Chest');
  const neck=bone(chest,0,1.493,.002,'Neck'),head=bone(neck,0,headY,.012,'Head');
  const pony=bone(head,0,1.78,-.099,'Hair');
  const sides=[-1,1].map(s=>{
   const side=s===1?' right':' left';
   const upper=bone(chest,s*armX,shoulderY,0,'Upper arm'+side),fore=bone(upper,s*armX,1.139,0,'Forearm'+side),hand=bone(fore,s*armX,.879,0,'Hand'+side);
   const thigh=bone(root,s*hipX,pelvisY,0,'Thigh'+side),shin=bone(thigh,s*hipX,pelvisY-L,0,'Shin'+side),foot=bone(shin,s*hipX,ankleY,0,'Foot'+side);
   const knuckles=bone(hand,s*armX,.803,0,'Knuckles'+side),tips=bone(knuckles,s*armX,.769,0,'Finger curl'+side);
   return {s,upper,fore,hand,knuckles,tips,thigh,shin,foot}
  });
  // Store all cloth, trim, hands and footwear in one draw call.
  let packet;
  const begin=()=>packet={p:[],n:[],c:[],uv:[],panels:[],idx:[],bi:[],bw:[]};
  begin();
  // Sample the fabric panels in the local cast atlas in bind space. The
  // colours stay independent so pedestrians can wear different outfits.
  const [jx,jw,top,hem,mid]=[[192,19,492,648,44],[585,18,485,605,93],[998,24,475,650,75],[1337,18,491,642,181]][id];
  function tailor(zone,x,y,z,u,v){
   if(style==='tailored'&&zone!==5)return [x,y,zone?-1:0,z];
   if(!zone)return [0,0,0,1];
   const arc=sin((u-.5)*TAU),side=cos((u-.5)*TAU);
   let px,py,base,amount;
   if(zone===1){
    px=jx+jw*(.92*arc+.07*sin(y*16))+(id===1?5*(1-v):0);
    py=blend(hem,top,v);base=mid;
    amount=.81-.21*abs(arc)-.26*ramp(v,.78,1)
   }else if(zone===2){
    // Elbow creases from a full-length sleeve.
    px=529+arc*13+7*gauss((v-.04)/.18)+10*ramp(v,.4,1);
    py=blend(645,504,v);base=98;amount=(big?.31:.61)-.27*ramp(v,.68,1)
   }else if(zone===5){
    // Neck grain from the same portrait as the face.
    const [center,light]=[[221,91],[594,115],[979,83],[1373,125]][id];
    px=center+x*319;py=248-(y-1.51)*310;base=light;amount=.38
   }else if(zone===4){
    px=1018+arc*18;py=800-116*v;base=135;amount=.58
   }else{
    // A tapered segment of the cargo trousers, avoiding hands and shoes.
    px=blend(1035,1006,v)+arc*(16+5*v);
    py=blend(936,690,v)+side*4;amount=.99;base=135
   }
   return [px/1536,1-py/1024,amount,base/255]
  }
  const model=key?(uniforms.get(key)||{panels:[]}):null,hardware=0x93959a;
  const colours=new Map();
  const two=(a,b,t)=>[a,b,t];
  const add=(geo,col,weight,grain=0,light=1,zone=0)=>{
   const {position:p,normal:n,uv}=geo.attributes,off=packet.p.length/3;
   const bare=col===skin&&!suit;
   if(model&&bare&&!model.body)col=-6;
   if(model&&col<0){model.panels.push([off,off+p.count,-col-1]);col=0xffffff}
   if(!colours.has(col))colours.set(col,linearColor(col));
   const color=colours.get(col);
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const w=typeof weight==='function'?weight(x,y,z):weight;
    const [a,b,t]=Array.isArray(w)?w:[w,w,0];
    const px=uv.getX(i),py=uv.getY(i);
    if(zone>=6)packet.panels.push(px,py,zone-5,0);
    else if(zone)packet.panels.push(...tailor(zone,x,y,z,px/1.5,py));
    else packet.panels.push(0,0,0,1);
    const shade=zone===1?(.78+.22*ramp(y,base,base+.16))*(1-.33*gauss(x/.086)*ramp(y,1.4,1.505)):
      zone===3||zone===4?(.81+.19*ramp(y,.13,.5)-.28*ramp(y,.74,.96))*(.65+.35*ramp(abs(x),0,.066)):
      zone===2?(style==="tailored"?1.12:lady?.595:big?.83:id===0?1.25:.88)-.37*ramp(y,1.2,1.46)*ramp(-Math.sign(x)*(x-Math.sign(x)*armX),0,.069):
      bare?.79+.21*ramp(y,1.53,1.66):1;
    const sh=shade*(typeof light==='function'?light(x,y,z,i):light)*(1+grain*(random()-.5));
    packet.p.push(x,y,z);packet.n.push(n.getX(i),n.getY(i),n.getZ(i));
    packet.c.push(color.r*sh,color.g*sh,color.b*sh);if(zone===6)packet.uv.push(3*px+.31*py,py);
    else if(zone===7)packet.uv.push(.041*px+off*.0187,py);
    else packet.uv.push(px,py);
    packet.bi.push(a.userData.n,b.userData.n,0,0);packet.bw.push(1-t,t,0,0)
   }
   if(geo.index)for(const ix of geo.index.array)packet.idx.push(off+ix);
   else for(let i=0;i<p.count;i++)packet.idx.push(off+i);
   geo.dispose()
  };
  const finish=()=>{
   const a=packet,geo=new THREE.BufferGeometry();
   for(const [key,data,size] of [['position',a.p,3],['normal',a.n,3],['uv',a.uv,2],['panelUV',a.panels,4],['color',a.c,3],['skinWeight',a.bw,4]])geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
   geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(a.bi,4));geo.setIndex(a.idx);return geo
  };
  function panel(U,H,fn,loop=true){
   const p=[],uv=[],ix=[];
   for(let y=0;y<=H;y++)for(let x=0;x<=U;x++){
    const t=x/U,v=y/H,pt=fn(t,v,y,x);p.push(pt[0],pt[1],pt[2]);uv.push(pt[3]??t,pt[4]??v);
    if(x&&y){const k=y*(U+1)+x;ix.push(k-U-2,k-U-1,k,k-U-2,k,k-1)}
   }
   const a=new THREE.BufferGeometry();a.setIndex(ix);a.setAttribute('position',new THREE.Float32BufferAttribute(p,3));a.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));a.computeVertexNormals();
   if(loop){
    const n=a.attributes.normal;
    for(let j=0;j<=H;j++){
     const k=j*(U+1),l=k+U,dir=new V().fromBufferAttribute(n,k).add(new V().fromBufferAttribute(n,l)).normalize();
     n.setXYZ(k,dir.x,dir.y,dir.z);n.setXYZ(l,dir.x,dir.y,dir.z)
    }
   }
   return a
  }
  // Cross sections taper through the anatomical landmarks. A raised ridge
  // and a smaller valley next to it form each fabric compression fold.
  function form(col,w,rows,x=0,fold=0,res=segments,power=1,zone=0){
   const geo=panel(res,rows.length-1,(u,v,j)=>{
    const [y,rx,rz,cz=0,cx=0,wave=0]=rows[j],a=u*TAU-PI;
    const tension=zone===3?gauss((y-.462)/.088)+.68*gauss((y-.195)/.07):zone===2?gauss((y-1.13)/.087):0;
    const ridge=tension*.0041*sin(88*y+1.7*sin(2*a))+.0029*tension*sin(131*y+3.2*cos(a));
    const f=ridge+(zone===2?.002*sin(3*a+y*29)+.0025*gauss((y-1.28)/.11)*sin(5*a-y*14):0)+fold*(.27*sin(5*a+31*y)+.23*cos(3*a-16*y)+.23*sin(a*8+61*y));
    const k=t=>Math.sign(t)*pow(abs(t),power);
    return [x+cx+(rx+f)*k(sin(a)),y+wave*sin(2*a+y*25),cz+(rz+f)*k(cos(a)),u*1.5,v]
   });
   add(geo,col,w,fold?.07:.022,(x,y,z,i)=>{
    const k=zone===1?.18*gauss((y-1.17)/.115):zone===2?.19*gauss((y-1.13)/.086):zone===3?.21*(gauss((y-.46)/.08)+gauss((y-.19)/.064)):0;
    const cuff=zone===2?.14*gauss((y-1.061)/.104)*cos(141*y+z*44)+.07*sin(9*x+83*z)*ramp(y,1.41,1.21):0;
    return 1+fold*9*sin(i*1.548+y*20)+k*sin(y*96+sin(x*25+z*31)*2)+cuff
   },zone)
  }
  function line(col,w,pts,r,steps=8,quality=5){
   const path=new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)));
   add(new THREE.TubeGeometry(path,steps,r,quality),col,w)
  }
  function oval(col,w,x,y,z,rx,ry,rz,angle=0,detail=10){
   add(new THREE.SphereGeometry(1,detail,Math.max(5,detail>>1)).scale(rx,ry,rz).rotateZ(angle).translate(x,y,z),col,w)
  }
  function patch(col,w,x,y,z,sx,sy,sz,rot=0,yaw=0){
   add(new THREE.BoxGeometry(sx,sy,sz).rotateZ(rot).rotateY(yaw).translate(x,y,z),col,w)
  }
  const torso=(x,y)=>y<1.15?two(root,spine,ramp(y,.97,1.15)):two(spine,chest,ramp(y,1.15,1.35));
  const collar=(x,y)=>two(chest,neck,ramp(y,1.495,1.57));
  const waist=lady?.151:big?.181:.166,bust=lady?.19:big?.223:.207,base=lady?1.04:big?.927:.937;
  if(!model?.body){
   form(trousers,root,[[.805,.04,.042],[.849,.14,.099,-.004],[.878,.169,.115,-.012],[.919,.18,.122,-.005],[.954,.18,.121,-.002],[.989,.174,.115],[1.028,.164,.112],[1.066,.154,.105]],0,.002,segments,.93,4);
   if(suit||officer)form(shirt,torso,[[.982,.139,.097],[1.007,.15,.094],[1.08,.144,.081],[1.184,.143,.088],[1.225,.146,.096],[1.42,.189,.113],[1.51,.076,.073]]);
   const throat=lady?.78:big?1.015:.91;
   const throatJoint=(x,y)=>y<1.54?two(chest,neck,ramp(y,1.49,1.54)):two(neck,head,ramp(y,1.54,1.602));
   const neckRows=[[1.448,.126,.084],[1.498,.101,.074],[1.524,.082,.072],[1.545,.072,.069],[1.567,.063,.061],[1.588,.058,.062],[1.615,.055,.059],[1.647,.046,.049]];
   add(panel(segments,neckRows.length-1,(u,v,j)=>{
    const [y,w,d]=neckRows[j],a=u*TAU-PI;
    const cord=.0064*gauss((abs(a)-.42-.79*v)/.163)*sin(PI*v)
     +.004*gauss(a/.22)*gauss((y-1.555)/.018)+.0036*gauss((abs(a)-2.75)/.22)*sin(PI*v);
    return [sin(a)*w*throat,y,cos(a)*(d*throat+cord)+.011*v-.007]
   }),skin,throatJoint,.056,(x,y,z)=>.53+.41*ramp(y,1.455,1.536)-.55*ramp(y,1.524,1.595)*ramp(z,-.04,.053)
     -.23*ramp(y,1.528,1.611)*ramp(-z,.005,.044)-.15*gauss((abs(x)-.031)/.008)*ramp(z,.015,.041),5);
   const formal=style==="tailored",casual=!suit&&!officer&&!formal;
   const thread=officer?0x394758:id===3?0xb7a990:big?0x757354:0x46464b;
   if(formal){
    // A shaped two-button coat. All the cut pieces use the same section
    // curve and bone weights, including the folds of the notched lapels.
    const hemY=lady?.896:.845;
    const outline=[[hemY,.215,.173],[.96,.206,.156],[1.034,.184,.139],
     [1.144,waist-.008,.118],[1.21,waist-.004,.121],[1.31,bust-.014,.137],
     [1.377,bust,.146],[1.425,armX+.009,.133],[1.465,armX+.012,.104],
     [1.484,armX-.016,.094],[1.513,.099,.081],[1.532,.078,.067]];
    function cut(y){
     let i=1;while(i<outline.length-1&&outline[i][0]<y)i++;
     const a=outline[i-1],b=outline[i],t=sat((y-a[0])/(b[0]-a[0]));
     return [blend(a[1],b[1],t),blend(a[2],b[2],t)]
    }
    const hang=(x,y)=>y<.97?two(root,sides[x<0?0:1].thigh,.72*ramp(y,.965,hemY)*ramp(abs(x),.01,.08)):torso(x,y);
    function wool(y,a,off=0){
     const [w,d]=cut(y),s=sin(a),c=cos(a);
     const pull=gauss((y-1.134)/.14),blade=gauss((y-1.345)/.115);
     const drape=.0025*sin(13*a+2*sin(13*y))+.0018*cos(8*a-7*y)+
      pull*(.0019*sin(78*y+8*abs(s))+.0016*sin(98*y-13*abs(s)))+
      blade*.005*gauss((abs(s)-.49)/.27)-.003*gauss(s/.065);
     const k=off+drape*(1-ramp(y,1.44,1.51));
     return [(w+k)*s,y+.023*gauss(s/.23)*ramp(y,.968,hemY)-.022*ramp(y,1.47,1.532)*ramp(c,.14,.9),c*(d+k)-.009*blade,
      (a/TAU+.5)*1.5,(y-hemY)/(1.532-hemY)]
    }
    const face=(x,y,h)=>wool(y,Math.asin(Math.max(-.999,Math.min(.999,x/cut(y)[0]))),h);
    const tailoring=(x,y,z)=>1.02-.31*gauss((abs(x)-.176)/.038)*gauss((y-1.287)/.125)-
     .18*gauss(x/.009)-.31*gauss((y-1.496)/.041)*gauss(x/.117)+.061*cos(57*x+6*y);
    add(panel(small?34:56,small?32:55,(u,v)=>wool(blend(hemY,1.532,v),TAU*(u-.5))),coat,hang,.032,tailoring,1);
    const stitch=(col,fn,r=.0013)=>line(col,hang,Array.from({length:18},(_,i)=>fn(i/17).slice(0,3)),r,18,4);
    // Contrasting cotton shirt, raised collar, silk tie and four-in-hand knot.
    const collarBand=(u,v)=>{
     const a=TAU*(u-.5),front=gauss(a/.84),s=sin(a),c=cos(a);
     const w=blend(.094,big?.08:.075,v),d=blend(.086,.078,v);
     return [w*s,1.476+.064*v-.0175*front*v,c*d+.005]
    };
    add(panel(38,6,collarBand),shirt,collar,.014,(x,y,z)=>.78-.26*ramp(y,1.5,1.544));
    line(shirt,collar,Array.from({length:33},(_,i)=>collarBand(i/32,1)),.00175,34);
    add(panel(18,30,(u,v)=>face((u*2-1)*(.001+.077*v),1.174+.347*v,.006),false),shirt,hang,.025,(x,y)=>.92-.3*gauss(x/.024)-.25*ramp(y,1.42,1.52));
    add(panel(10,26,(u,v)=>face((u*2-1)*(.003+.022*sin(v*2.68)),1.178+.281*v,.011+.002*sin(PI*u)),false),stripe,hang,.04,(x,y)=>1.12+.14*sin(y*405));
    form(stripe,chest,[[1.439,.011,.015,.131],[1.451,.014,.02,.13],[1.469,.017,.021,.126],[1.491,.024,.017,.111],[1.513,.021,.014,.098],[1.522,.001,.002,.087]]);
    for(const s of [-1,1]){
     const fold=(col,rows,raise,light)=>add(panel(10,rows.length-1,(u,v,i)=>{
      const [y,l,r]=rows[i];
      const pt=face(s*blend(l,r,u),y,raise+.006*sin(PI*u));
      if(col===shirt)pt[1]=y;
      return pt
     },false),col,hang,.035,light);
     const points=[[1.437,.039,.041],[1.469,.026,.058],[1.492,.021,.066],[1.51,.015,.067],[1.522,.021,.066],[1.533,.047,.06]];
     fold(shirt,points,.018,.93);
     line(shirt,hang,points.map(([y,x])=>{
      const p=face(s*x,y,.021);return [p[0],y,p[2]]
     }),.00134,12);
     const lapel=[[1.164,0,.001],[1.218,.011,.034],[1.275,.022,.063],[1.333,.034,.09],[1.38,.044,.116],[1.412,.051,.14],[1.435,.057,.099],[1.448,.06,.068]];
     fold(coat,lapel,.011,1.32);
     fold(coat,[[1.433,.095,.096],[1.443,.067,.114],[1.452,.062,.128],[1.484,.067,.108],[1.509,.072,.093],[1.527,.075,.079]],.014,1.27);
     line(coat,hang,lapel.map(([y,x])=>face(s*x,y,.015).slice(0,3)),.0024,18);
     fold(coat,[[1.003,.069,.155],[1.013,.061,.164],[1.039,.061,.16],[1.045,.063,.156]],.006,1.23);
     stitch(0x171b22,t=>face(s*(.063+.093*t),1.044,.015),.00135);
     stitch(coat,t=>face(s*(.063+.093*t),1.04,.015),.00158);
     stitch(coat,t=>wool(blend(hemY,1.443,t),s*(2.68-.36*t),.0017));
     stitch(coat,t=>wool(1.445-.047*t,s*(1.58+1.54*t),.002),.0018)
    }
    add(panel(12,4,(u,v)=>face(.099+.072*u,1.335+.013*u+v*(.008+.014*sin(u*PI)),.007),false),shirt,hang);
    stitch(coat,t=>face(.091+.083*t,1.334+.013*t,.009),.0064);
    stitch(0x151d25,t=>face(.003+.058*(1-t)**3,blend(hemY,1.17,t),.003));
    stitch(coat,t=>wool(blend(hemY,1.515,t),PI,.002));
    stitch(0x181c24,t=>wool(blend(hemY,1.075,t),PI+.022,.003),.0016);
    add(panel(36,5,(u,v)=>{
     const a=.846+(TAU-1.692)*u;
     return [( .118-.029*v)*sin(a),1.478+.047*v,(.105-.016*v)*cos(a)-.005]
    },false),coat,collar,.022,.89);
    for(const y of [1.069,1.162]){
     const p=face(0,y,.009);oval(0x171514,hang,...p.slice(0,3),.011,.011,.004);
     oval(0xb7a072,hang,0,y+.004,p[2]+.004,.005,.0015,.001)
    }
   }else if(casual){
    const utility=style?style==='field':big;
    // Open fronts. The zip tape, pocket welts and yoke all use the same
    // deformed surface as the outer fabric so they stay sewn to the body.
    const rows=[[base,.19,.15],[base+.029,.191,.149],[base+.074,.188,.146],
     [1.15,waist,.124],[1.227,waist+.006,.123],[1.306,bust-.016,.139],
     [1.365,bust,.147],[1.402,armX+.004,.142],[1.443,armX+.009,.121],
     [1.467,armX+.005,.104],[1.487,armX-.019,.09],[1.503,.136,.085],
     [1.516,.102,.082],[1.535,.094,.083]];
    function section(y){
     let i=1;while(i<rows.length-1&&rows[i][0]<y)i++;
     const a=rows[i-1],b=rows[i],v=sat((y-a[0])/(b[0]-a[0]));
     return [blend(a[1],b[1],v),blend(a[2],b[2],v)]
    }
    const gap=y=>blend(utility?.054:lady?.022:.047,utility?.069:.049,ramp(y,base,1.372))
      +.012*ramp(y,1.39,1.485)-.021*ramp(y,1.475,1.54)+.005*sin(y*11+id);
    const opening=y=>Math.asin(gap(y)/section(y)[0]);
    function clothPoint(y,a,offset=0){
     const [w,d]=section(y),side=sin(a),front=cos(a);
     const pinch=.66*gauss((y-base-.088)/.062)+.46*gauss((y-1.211)/.06);
     const bias=y*97+side*7+2.8*sin(a*2+19*y)+id;
     const folds=pinch*(.006*sin(bias)+.0027*sin(bias*1.8))+
       .003*cos(a*12+11*y)+.002*sin(a*7-21*y)+.0025*sin(a*4+y*42);
     const edge=ramp(y,base,base+.038)*(1-ramp(y,1.466,1.521));
     const r=offset+folds*edge;
     return [(w+r)*side,y+.0045*edge*sin(4*a+y*27),-.01*gauss((y-1.411)/.088)+(d+r)*front,
      (a/TAU+.5)*1.5,(y-base)/(1.535-base)]
    }
    const bands=small?21:38,around=small?26:46;
    const outer=panel(around,bands,(u,v)=>{
     const y=blend(base,1.535,v),start=opening(y);
     return clothPoint(y,blend(start,TAU-start,u))
    },false);
    const dye=(x,y,z)=> (id===0?1.42:lady?.58:utility?.86:.82)*
     (1+.064*sin(83*y+cos(x*44-z*16)*2)+.052*sin(59*x+y*28+sin(24*z)))*
     (1-.42*ramp(y,1.41,1.523)*gauss(x/.094))*
     (.98-.32*gauss((abs(x)-.171)/.037)*gauss((y-1.324)/.098))*
     (1-.25*gauss((abs(x)-gap(y))/.014)*ramp(z,0,.08));
    add(outer,coat,torso,.09,dye,1);
    const tee=(u,v)=>{
     const t=2*u-1,y=blend(base+.001,1.471+.02*t*t,v);
     const x=t*(gap(y)+.014),[w,d]=section(y);
     const z=d*sqrt(1-(x/w)**2)-.009+.003*cos(49*y+3*t)+.002*sin(y*93-t*3);
     return [x,y,z-.002*ramp(y,1.39,1.466)]
    };
    add(panel(14,small?17:34,tee,false),shirt,torso,.095,(x,y,z,i)=>{
     const u=(i%15)/7-1;
     return (.89-.41*pow(abs(u),1.7))*(1+.15*sin(y*89+2*u)+.07*cos(y*66-u*3))
    });
    const welt=(col,fn,r,count=14)=>{
     if(small)count=Math.ceil(count*.62);
     line(col,torso,Array.from({length:count+1},(_,j)=>fn(j/count).slice(0,3)),r,count,small?4:5)
    };
    welt(shirt,t=>tee(t,1),.006);
    // Stand collar and folded overshirt points.
    const seam=utility?0x353327:lady?0x4f2e22:id===0?0x39393c:0xaa9a84;
    for(const s of [-1,1]){
     const edge=(t,d=0,h=0)=>{
      const y=blend(base,1.535,t);
      return clothPoint(y,s*(opening(y)+h),d)
     };
     welt(seam,t=>edge(t,.001,.053),utility?.008:.006,34);
     welt(utility?coat:hardware,t=>edge(t,.002),utility?.004:.0017,34);
     welt(seam,t=>clothPoint(base+.022,s*blend(opening(base+.022),PI,t),.001),.002,24);
     welt(seam,t=>clothPoint(1.533,s*blend(opening(1.533),PI,t),.001),.003,22);
     welt(seam,t=>clothPoint(1.489,s*blend(opening(1.489),PI,t),.001),.002,22);
     if(utility){
      const flap=(u,v)=>{
       const y=1.529-.094*v+.048*u*v;
       return clothPoint(y,s*(opening(y)+.026+u*.77-.33*u*v),.003+.016*v)
      };
      add(panel(9,7,flap,false),coat,torso,.09,1.12);
      welt(seam,t=>flap(t,.97),.0015);
      for(const [lo,hi,h] of [[1.293,1.39,.005],[1.371,1.404,.009]]){
       const po=(u,v)=>clothPoint(blend(lo,hi,v)+.011*(1-v)*abs(2*u-1),s*(.407+.488*u),h+.004*sin(u*PI));
       add(panel(8,6,po,false),coat,torso,.16,h>.006?1.16:.89);
       welt(seam,t=>po(t,0),.0016);
       oval(seam,chest,...po(.51,.36).slice(0,3),.005,.005,.005)
      }
      if(s<0)for(let k=0;k<6;k++)oval(thread,torso,...edge(.111+k*.14,.009,.079).slice(0,3),.004,.004,.004)
     }else{
      const yoke=(u,v)=>{
       const y=1.462-.067*u+.011*sin(PI*u)+v*(id===3?.035:.019);
       return clothPoint(y,s*blend(.48,1.48,u),.003)
      };
      add(panel(16,4,yoke,false),stripe,torso,.08,.83);
      welt(seam,t=>yoke(t,0),.0018);
      welt(seam,t=>yoke(t,1),.0015);
      const pocket=t=>clothPoint(base+.054+.131*t,s*(.56+.52*t),.002);
      welt(rubber,pocket,.005);
      welt(hardware,t=>{const p=pocket(t);p[2]+=.004;return p},.0013);
      oval(hardware,torso,...pocket(.87).slice(0,3),.004,.007,.004);
      if(s<0){
       const [x,y,z]=edge(.092,.009);
       patch(hardware,torso,x,y,z,.01,.013,.005);
       patch(seam,torso,x-.002,y-.014,z+.003,.008,.02,.004,-.19);
       oval(hardware,torso,...edge(.968,.007,.16).slice(0,3),.004,.004,.004)
      }
     }
     // Shoulder and side seams remain visible in the chase camera.
     welt(seam,t=>clothPoint(1.432-.041*t,s*(1.52+t*1.62),.001),.0023,20);
     welt(seam,t=>clothPoint(blend(base+.021,1.413,t),s*(2.35-.253*t),.0015),.0019,24);
     welt(thread,t=>clothPoint(1.506,s*(1.03+2.11*t),.002),.0016,16)
    }
    if(style==='hood'){
     // Folded hood drapes from the back yoke and follows the chest.
     add(panel(18,12,(u,v)=>{
      const a=2*u-1,y=1.309+.121*a*a+.219*v-.104*a*a*v;
      return [a*(.128+.032*sin(PI*v)),y,-.15+.071*a*a-.048*sin(PI*v)+.056*v**5]
     },false),coat,chest,.12,(x,y)=>.6+.4*ramp(y,1.32,1.47));
     for(const side of [-1,1]){
      const pts=[[side*.062,1.516,.068],[side*.061,1.447,.113],[side*.047,1.384,.151],[side*.055,1.335,.15]];
      line(stripe,chest,pts,.003,12);
      oval(hardware,chest,...pts[3],.004,.01,.004)
     }
    }
    if(lady){
     form(trousers,root,[[.994,.173,.123],[1.003,.176,.124],[1.034,.172,.121],[1.04,.168,.119]]);
     patch(hardware,root,0,1.017,.125,.055,.029,.007)
    }
   }else{
    const shape=[[base,.164,.124],[base+.018,.167,.125],[base+.046,.17,.127,-.005,0,.005],[base+.061,.167,.123,0,0,.007],[base+.076,.17,.13,0,0,.008],[1.107,waist-.002,.125,-.009,0,.005],[1.184,waist,.119,-.006,0,.008],[1.201,waist+.006,.123,-.005,0,.006],[1.22,waist,.118,-.003,0,.009],[1.265,waist+.011,.128,-.001,0,.006],[1.328,bust-.016,.135,0],[1.378,bust,.141,.001],[1.421,armX+.003,.123,-.006],[1.461,armX+.003,.104,-.01],[1.485,armX-.019,.088,-.01],[1.507,.118,.083,-.002],[1.522,.078,.077]];
    // Sculpt the trapezius and shoulder cap. Give the back a natural arc.
    for(let j=0;j<shape.length;j++){
     const row=shape[j];
     if(j<5)row[1]+=lady?.002:.011;
     if(j>9){row[3]=(row[3]||0)-.009*gauss((row[0]-1.406)/.066);
      row[2]+=.01*gauss((row[0]-1.375)/.072)}
     if(j===14)row[1]-=.022
    }
    form(coat,torso,shape,0,.0034,small?26:42,.94,1);
    form(coat,collar,[[1.477,.123,.104,-.008],[1.503,.105,.098,-.006],[1.529,.094,.09,-.008],[1.535,.091,.086,-.008]],0,.001);
    form(rubber,collar,[[1.527,.096,.091,-.008],[1.535,.093,.087,-.008],[1.536,.077,.078,-.003],[1.53,.068,.068,-.003]]);
    if(suit)for(const s of [-1,1]){
     line(stripe,chest,[[s*.065,1.478,.071],[s*.123,1.472,.081],[s*.201,1.443,.064],[s*.23,1.4,.052]],.005);
     line(stripe,chest,[[s*.083,1.485,-.095],[s*.149,1.464,-.098],[s*.207,1.432,-.086]],.005)
    }
   }
   for(const {s,upper,fore,hand,knuckles,tips,thigh,shin,foot} of sides){
    const x=s*armX,h=s*hipX;
    const arm=(x,y)=>y>1.39?two(upper,chest,.37*ramp(y,1.398,1.534)):two(fore,upper,ramp(y,1.076,1.207));
    const short=style?style==='summer':big&&!suit&&!officer;
    const sleeve=[[.891,.047,.046],[.921,.05,.046],[.947,.047,.047,0,0,.007],[.964,.056,.057,.004,0,.009],[1.035,.061,.059,.001],[1.075,.065,.066,-.005,0,.011],[1.095,.062,.06,-.003,0,.01],[1.115,.072,.068,-.003,0,.01],[1.143,.067,.068,0,0,.012],[1.18,.067,.067],[1.265,.077,.076],[1.29,.08,.081,0,0,.006],[1.352,.079,.085],[1.397,.081,.092,0,-s*.004],[1.426,.08,.093,0,-s*.01],[1.446,.073,.087,-.002,-s*.015],[1.465,.067,.076,-.006,-s*.028],[1.478,.057,.068,-.007,-s*.039],[1.49,.045,.052,-.011,-s*.056],[1.498,.004,.009,-.01,-s*.091]];
    if(formal){
     const sleeveRows=sleeve.map(([y,r,d,z,cx,wrinkle])=>[y+.024*ramp(y,1.03,.891),r*.894,d*.91,z,cx,(wrinkle||0)*.79]);
     // Compress the wool at the inner elbow and just above the shirt cuff.
     sleeveRows.splice(4,0,[.992,.049,.049,.003,0,.006],[1.007,.054,.055,0,0,.005]);
     sleeveRows.splice(10,0,[1.129,.06,.055,-.004,0,.009]);
     form(coat,arm,sleeveRows,x,.0037,segments,1,2);
     form(shirt,fore,[[.887,.041,.038],[.891,.042,.04],[.932,.038,.036]],x);
     for(let j=0;j<4;j++)oval(0x241e1b,fore,x+s*(.034+j*.002),.93+j*.012,-.029,.005,.006,.005);
     line(coat,arm,sleeveRows.slice(1,-3).map(([y,r,d,z=0,cx=0])=>[x+cx+s*r*.7,y,z-d*.725]),.0016,19)
    }else if(short){
     form(skin,arm,[[.859,.034,.026],[.914,.035,.031],[.986,.042,.039],[1.06,.057,.052],[1.107,.058,.058],[1.147,.054,.057],[1.215,.066,.067],[1.278,.067,.066]],x,.001);
     form(coat,arm,[[1.235,.082,.083],[1.248,.083,.084],...sleeve.slice(10)],x,.0045,segments,1,2);
     if(s===1){form(rubber,fore,[[.919,.044,.04],[.955,.046,.04]],x);oval(hardware,fore,x+.044,.934,.003,.012,.026,.024);oval(0x162435,fore,x+.051,.934,.003,.008,.019,.018)}
    }else if(officer){
     form(coat,arm,sleeve,x,.004,segments,1,2);
     form(0x192432,fore,[[.887,.05,.052],[.894,.052,.054],[.929,.053,.054],[.937,.05,.051]],x)
    }else{
     form(style==='varsity'?stripe:coat,arm,sleeve,x,.005,segments,1,2);
     if(style==='varsity'){
      form(coat,fore,[[.907,.053,.053],[.921,.052,.053],[.928,.052,.052]],x);
      for(const j of [1.243,1.268])form(coat,upper,[[j,.082,.081],[j+.014,.082,.083]],x)
     }
     form(stripe,fore,[[.889,.048,.05],[.899,.051,.052],[.904,.051,.052],[.915,.049,.049]],x);
     const path=sleeve.slice(1,-2).map(([y,r,d,z=0,cx=0])=>[x+cx+s*(r-.002),y,z-.012]);
     line(stripe,arm,path,lady?.003:.005,19,6);
     line(thread,arm,path.map(([x,y,z])=>[x-s*.003,y,z-.018]),.002,19);
     if(id===3&&!style)form(stripe,upper,[[1.247,.081,.08],[1.27,.081,.082]],x);
    }
    const glove=officer?0x222933:skin;
    // Thumb crosses the palm. Fingers are relaxed around separate knuckles.
    form(glove,hand,[[.793,.021,.035],[.817,.027,.043],[.847,.028,.045],[.879,.031,.034],[.916,.032,.031]],x);
    for(let f=0;f<4;f++){
     const z=(f-1.5)*.019,end=.728+[.018,.006,0,.008][f],r=.0098;
     const pts=[[x,.818,z],[x+s*.002,.79,z],[x-s*.009,end+.025,z+.001],[x-s*.018,end,z+.003]];
     const grip=(x,y)=>y>.784?two(hand,knuckles,ramp(y,.815,.794)):two(knuckles,tips,ramp(y,.78,.756));
     line(glove,grip,pts,r,8,6);oval(glove,tips,...pts[3],r,r,r,0,6);
     oval(glove,hand,x+s*.016,.811,z,.009,.016,.011,0,6)
    }
    oval(glove,hand,x-s*.014,.837,.022,.019,.033,.022,-.4*s);
    line(glove,hand,[[x-s*.009,.852,.019],[x-s*.025,.827,.043],[x-s*.035,.798,.049]],.013,6,7);
    oval(glove,hand,x-s*.035,.798,.049,.012,.013,.012);
    const leg=(x,y)=>y>.78?two(thigh,root,ramp(y,.775,.931)):two(shin,thigh,ramp(y,.435,.582));
    const cargo=style?(style==='field'||style==='hood'):officer||big||lady||id===3,f=big?1.1:lady?1.04:1.015;
    const pants=[[.116,.063,.073],[.138,.069,.076,-.007,0,.007],[.154,.061,.067,0,0,.01],[.166,.076,.08,-.003,0,.009],[.184,.061,.072,0,0,.012],[.214,.063,.072,0,0,.012],[.241,.061,.069,-.005,0,.007],[.318,.069,.084,-.014],[.375,.074,.081,-.009],[.417,.07,.077,0,0,.012],[.441,.067,.077,0,0,.01],[.462,.074,.085,.003,0,.013],[.476,.068,.083,.008,0,.01],[.514,.075,.087,.009],[.546,.076,.082,.003,0,.009],[.585,.076,.089,0,0,.008],[.69,.086,.096,.006],[.767,.096,.108,.006],[.839,.1,.124,-.006,-.004*s,.007],[.879,.099,.12,-.012,-.006*s,.007],[.931,.09,.12,-.012,-s*.012],[.974,.076,.105,0,-s*.013]];
    if(formal){
     for(const p of pants){
      p[1]=blend(p[1],.071,.79*ramp(p[0],.51,.12));if(p[5])p[5]*=.36
     }
     for(const s of [-1,1])line(trousers,leg,pants.slice(1,-3).map(([y,r,d,z=0,cx=0])=>[h+cx,y,z+s*(d+.001)]),.0023,22)
    }
    form(trousers,leg,pants.map(([y,r,d,...o])=>[y,r*f,d,...o]),h,formal?.0022:.005,segments,1,3);
    line(formal?trousers:thread,leg,pants.slice(5,-1).map(([y,r,d,z=0,cx=0])=>[h+cx+s*(r*f-.002),y,z-.012]),.0017,22);
    if(cargo){
     // Wrap soft cargo bellows around the thigh, with an overlapping flap.
     for(const flap of [false,true]){
      const pocket=(u,v)=>{
       const a=(u-.5)*1.84+.16,y=flap?.714+.045*v:.598+.151*v+.015*abs(u*2-1)*(1-v);
       const fold=.0025*sin(3*a+v*9)+.004*cos(6*a);
       const d=.012*sin(u*PI)+fold+(flap?.011:0);
       return [h+s*((.085+.054*(y-.66))*f+d)*cos(a),y,.005+(.106+d)*sin(a),u*1.5,.54+.18*v]
      };
      add(panel(10,flap?3:7,pocket,false),trousers,thigh,.08,flap?.92:.77,3);
      line(trousers,thigh,[0,.25,.5,.75,1].map(t=>pocket(t,0).slice(0,3)),.002,9,4);
      if(flap)for(const t of [.21,.8])oval(rubber,thigh,...pocket(t,.45).slice(0,3),.004,.005,.005)
     }
    }
    // Shaped toe cap, tread, upper, tongue, heel and crossed laces.
    form(sole,foot,[[.003,.0001,.0001,.049],[.002,.05,.127,.049],[0,.057,.136,.049],[.011,.067,.15,.05],[.031,.068,.15,.05],[.038,.066,.146,.049]],h,0,segments,.77);
    form(shoe,foot,[[.032,.065,.144,.05],[.062,.064,.141,.047],[.081,.061,.122,.031],[.103,.061,.095,.011],[.146,.062,.077,-.006],[.169,.059,.073,-.009]],h,.001,segments,.77);
    // Roll the heel around the boot and close the outsole under the toes.
    add(panel(12,4,(u,v)=>{
     const a=PI+(u-.5)*1.46;
     return [h+.063*sin(a),.042+.089*v,-.002+(.095-.014*v)*cos(a)]
    },false),shoe,foot,.07,.66);
    for(let j=0;j<7;j++){
     const z=-.059+j*.036;
     line(rubber,foot,[[h-.041,.003,z],[h,.003,z+.017],[h+.041,.003,z]],.003,4,4)
    }
    for(let j=0;j<4;j++){
     const y=.083+j*.013,z=.153-j*.022;
     line(officer?0x41484d:big?0x29231d:sole,foot,[[h-.039,y-.011,z-.014],[h,y,z],[h+.039,y+.003,z-.026]],.0035,4,4)
    }
    if(!formal&&!officer&&(lady||id===3))line(stripe,foot,[[h+.065*s,.071,-.055],[h+.068*s,.066,.016],[h+.055*s,.073,.105]],.007)
   }
   if(casual){
    for(const s of [-1,1]){
     const a=s*.109;
     // Tailored rear pockets give the pelvis and upper legs a continuous silhouette.
     const pocket=panel(9,8,(u,v)=>{
      const q=(u-.5)*.12,y=.812+v*.106+.032*abs(u-.5)*(1-v);
      const z=-.009-(.107+.018*v)*sqrt(1-(q/.108)**2)-.011*sin(PI*u)*sin(PI*v);
      return [a+q,y,z]
     },false);
     const joint=sides[s===1?1:0].thigh,weight=(x,y)=>two(joint,root,ramp(y,.798,.921));
     add(pocket,trousers,weight,.08,1.18,3);
     line(thread,weight,[[a-.053,.909,-.12],[a,.907,-.138],[a+.053,.909,-.12]],.0013,9);
    }
   }
   if(officer){
    // The carrier, webbing and belt are skinned with the shirt. The belt
    // follows the hips while the shoulder panels turn with the upper back.
    const vest=0x202c3d,tape=0x3e5166,web=0x304155,boot=0x171d23,brass=0xd4ba7b;
    const chestW=big?.224:.212;
    form(vest,torso,[
     [1.072,.155,.11],[1.082,.199,.144],[1.096,.201,.148],[1.109,.196,.145],
     [1.21,.195,.146],[1.27,.203,.153],[1.336,chestW,.164],
     [1.389,chestW,.166],[1.428,.173,.154],[1.447,.139,.131],[1.452,.113,.107]
    ],0,.0015,small?24:36,.78);
    form(boot,root,[[.941,.167,.124],[.95,.199,.152],[.961,.201,.154],
     [1.014,.2,.155],[1.026,.198,.151],[1.03,.171,.124]],0,0,26,.88);
    patch(0x677582,root,0,.986,.155,.085,.05,.011);
    patch(boot,root,0,.986,.162,.064,.031,.006);
    patch(0x536270,root,0,.986,.166,.013,.027,.003);
    // Flush fabric panels carry the printed chest and back patches.
    patch(web,chest,0,1.361,.155,.204,.069,.031);
    patch(web,chest,0,1.352,-.154,.266,.081,.032);
    for(const s of [-1,1]){
     const limb=sides[s===1?1:0],x=s*.127;
     // Woven shoulder yoke. Follow the collar from the front to the back.
     const strap=[[1.362,.133],[1.427,.127],[1.462,.103],[1.494,.067],[1.505,.006],[1.494,-.074],[1.454,-.11],[1.394,-.128]];
     add(panel(7,strap.length-1,(u,v,j)=>{
      const [y,z]=strap[j],q=(u-.5)*.061;
      return [x+q,y-.003*(2*u-1)**2,z-.48*s*q*Math.sign(z)]
     },false),web,chest,.11);
     for(const dx of [-.025,.025])line(tape,chest,strap.map(([y,z])=>[x+dx,y,z-.48*s*dx*Math.sign(z)]),.0016,12,4);
     patch(boot,chest,x,1.425,.139,.066,.022,.018,0,s*.46);
     patch(tape,chest,x,1.427,.147,.048,.009,.008,0,s*.46);
     // Utility pouches, seams, snaps and side cinch bands.
     for(const j of [0,1]){
      const a=s*(.031+.059*j),z=.169-.013*j;
      patch(web,torso,a,1.215,z-.016,.055,.125,.039,0,s*(.13+.24*j));
      patch(tape,torso,a,1.248,z+.006,.056,.045,.016,0,s*(.13+.24*j));
      oval(boot,torso,a,1.235,z+.015,.006,.006,.005,0,7)
     }
     for(let j=0;j<3;j++){
      const y=1.147+j*.054;
      line(web,torso,[[s*.093,y,.134],[s*.161,y,.097],[s*.197,y,.053],[s*.2,y,-.024],[s*.181,y,-.079],[s*.115,y,-.131]],.011,12,5);
      line(tape,torso,[[s*.147,y,-.118],[s*.094,y,-.14],[0,y,-.153]],.004,7,4)
     }
     patch(boot,root,s*.186,.979,.046,.066,.117,.091,0,s*.33);
     patch(web,root,s*.205,1.011,.053,.04,.039,.095,0,s*.33);
     patch(boot,root,s*.095,.983,.147,.055,.093,.04,0,s*.38);
     oval(tape,root,s*.096,.991,.17,.007,.007,.006);
     // Shield sewn to the sleeve. The patch follows the arm as it bends.
     const outer=s*(armX+.085);
     oval(vest,limb.upper,outer,1.346,0,.009,.059,.046);
     for(const [col,d,r] of [[brass,.007,.003],[web,.009,.0013]]){
      line(col,limb.upper,[[.035,.032],[.04,0],[.035,-.032],[-.012,-.029],[-.043,0],[-.012,.029],[.035,.032]]
       .map(([y,z])=>[outer+s*d,1.346+y,z]),r,16,4)
     }
     for(const dy of [-.01,.006])line(0xc2ccdb,limb.upper,[[outer+s*.011,1.348+dy,-.018],[outer+s*.011,1.36+dy,0],[outer+s*.011,1.348+dy,.018]],.0036,4,4);
     // High-laced duty boots, ankle cuff and padded heel.
     const h=s*hipX;
     form(boot,limb.shin,[[.129,.073,.078],[.169,.073,.081],[.181,.078,.084],[.197,.075,.079],[.201,.066,.073]],h);
     form(0x0e141c,limb.foot,[[.003,.062,.141,.049],[.011,.071,.155,.048],[.03,.07,.153,.048]],h,0,segments,.76);
     for(let j=0;j<3;j++)patch(boot,limb.foot,h,.013,.15-j*.083,.139,.02,.032)
    }
    // Shoulder radio and coiled lead.
    patch(boot,chest,-.133,1.331,.146,.065,.091,.036,0,-.48);
    for(let j=0;j<5;j++)patch(0x4c5e6c,chest,-.14,1.314+.009*j,.163,.043,.003,.006,0,-.48);
    line(boot,chest,[[-.135,1.377,.14],[-.142,1.438,.123],[-.138,1.497,.058],[-.134,1.5,-.023]],.005,12);
    oval(0x83b6be,chest,-.131,1.365,.17,.004,.004,.004)
   }
   if(model){model.body=finish();uniforms.set(key,model)}
  }
  const cloth=new THREE.MeshStandardMaterial({vertexColors:true,skinning:true,map:surface(),roughness:style==='tailored'?.81:id===0||suit?.76:.89,side:THREE.DoubleSide});
  cloth.onBeforeCompile=shader=>{
   shader.uniforms.castFabric={value:portrait};
   shader.vertexShader='attribute vec4 panelUV; varying vec4 vPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPanel=panelUV;');
   shader.fragmentShader='uniform sampler2D castFabric; varying vec4 vPanel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vPanel.z<-.5){
     float weave=texture2D(map,vPanel.xy*vec2(2.8,2.8)).r;
     float twill=sin(vPanel.y*1120.+vPanel.x*620.);
     float nearDetail=1.-smoothstep(.35,1.4,length(vViewPosition));
     diffuseColor.rgb*=1.+.038*twill*nearDetail+.046*sin(vPanel.x*81.+vPanel.y*13.);
     float pull=exp(-pow(abs(vPanel.y-1.142)*8.5,2.));
     float lapel=1.-smoothstep(.025,.131,abs(vPanel.x));
     float fold=sin(98.*vPanel.y+abs(vPanel.x)*38.+sin(vPanel.w*41.));
     float crease=.15*pull*fold*(1.-lapel)+.075*sin(vPanel.y*53.-abs(vPanel.x)*61.+vPanel.w*18.);
     diffuseColor.rgb*=1.07+.74*(weave-.83)+crease;
     diffuseColor.rgb*=1.-.28*smoothstep(.79,.91,vPanel.y)*(1.-smoothstep(.91,1.,vPanel.y));
    }
    if(vPanel.z>0.001){
     vec3 patchRGB=texture2D(castFabric,vPanel.xy).rgb;
     float crease=dot(patchRGB,vec3(.30,.59,.11))/max(.08,vPanel.w);
     diffuseColor.rgb*=mix(1.,clamp(crease*crease,.28,2.14),min(.9,vPanel.z*1.13));
    }`).replace('#include <aomap_fragment>',`#include <aomap_fragment>
     // Soft grazing reflection from the fine fibres of the suiting.
     float nap=max(0.,1.-abs(dot(normal,normalize(vViewPosition))));
     if(vPanel.z<-.5)reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.092+.43*nap*nap);
    `)
  };
  const shell=new THREE.SkinnedMesh(model?dress(model,[...wardrobe.slice(0,3),wardrobe[3]??0x24303d,wardrobe[4]??0x201f23,skin]):finish(),cloth);
  g.add(shell);shell.add(root);shell.frustumCulled=false;shell.receiveShadow=shell.castShadow=true;
  shell.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);shell.bind(skeleton);
  const expression=new THREE.Vector4(),eyes=new THREE.Vector2();
  const figure=new THREE.Group();head.add(figure);
  if(suit){
   const mat=c=>new THREE.MeshStandardMaterial({color:linearColor(c)});
   fullFace(figure,0,.122,0,.92,mat(stripe),mat(0x132735),mat(0x202029),mat(0xd5d9e1))
  }else{
   begin();
   // Head space in metres. Use a smooth surface through the jaw angle,
   // zygoma and temple instead of connecting the skull sections with cones.
   const [cx,ey,span,roll,nose,ny,lip,ly,chin]=cast;
   const eyeSpace=lady?.0308:.032;
   const headKey=identity+':'+Number(small)+':'+Number(boss);
   let faceGeo=heads.get(headKey);
   if(!faceGeo){
    const faceMask=[],beard=[];
    const rings=[
     [-.123,.001,.002,.058],[-.12,.023,.035,.048],[-.111,.04,.055,.035],[-.096,.054,.066,.022],
     [-.079,.064,.076,.01],[-.061,.069,.083,.005],[-.039,.073,.09,.001],[-.019,.077,.096,-.003],
     [0,.076,.097,-.006],[.022,.077,.102,-.008],[.042,.08,.104,-.011],[.063,.078,.098,-.012],
     [.085,.066,.083,-.014],[.103,.045,.057,-.014],[.114,.001,.002,-.013]
    ];
    const n=small?(civilian?44:52):civilian?64:96,m=small?(civilian?38:44):civilian?54:78;
    faceGeo=panel(n,m,(u,v)=>{
     const y=blend(-.123,.114,v)-.015*sin(PI*v);
     let j=1;while(j<rings.length-1&&rings[j][0]<y)j++;
     const angle=(u-.5)*TAU,a=angle-.57*sin(angle),front=cos(a);
     const A=rings[j-1],B=rings[j],t=(y-A[0])/(B[0]-A[0]);
     const prev=rings[Math.max(j-2,0)],next=rings[Math.min(j+1,rings.length-1)];
     const section=k=>blend(A[k],B[k],t*t*(3-2*t))+
      t*(1-t)*(B[0]-A[0])*((1-t)*(B[k]-prev[k])/(B[0]-prev[0])-t*(next[k]-A[k])/(next[0]-A[0]));
     const jaw=1-ramp(y,-.102,-.024),temple=gauss((y-.009)/.022);
     const r=section(1)*(1+cast[12]*jaw-.015*temple);
     const x=r*sin(a),xx=abs(x);
     let z=section(3)+section(2)*front;
     if(front>0){
      const bulge=(u,v,w,h)=>gauss((xx-u)/w)*gauss((y-v)/h);
      // Build a bony rim over a recessed orbit and roll the lids over the eye.
      const orbital=bulge(eyeSpace,.0005,.021,.014);
      const arc=1-((xx-eyeSpace)/.015)**2;
      const brow=.0058*bulge(.03,.015+.002*arc,.025,.009);
      const lids=.0048*bulge(eyeSpace,0,.014,.007)
       +.0016*bulge(eyeSpace,.0045*arc,.016,.002)+.0013*bulge(eyeSpace,-.004*arc,.015,.002)
       -.0013*bulge(eyeSpace,.008*arc,.016,.002)-.0014*bulge(.031,-.011,.018,.004);
      const cheek=.010*bulge(.044,-.022,.025,.022)+.004*bulge(.055,-.015,.016,.027)
       -.0025*bulge(.051,-.055,.014,.016)-.0016*bulge(.02-(y+.046)*.42,-.056,.0039,.016);
      const bridge=.013*bulge(0,-.017,.0095,.03)+.004*bulge(0,.012,.011,.013);
      const tip=cast[13]*(.013*bulge(0,-.034,.012,.011)+.004*bulge(0,-.041,.004,.006));
      const ala=.010*bulge(.013,-.038,.0068,.006)-.0033*bulge(.010,-.0415,.0035,.0025);
      const seam=-.065-.001*gauss(x/.003)+.0009*gauss((xx-.007)/.005);
      const lipPad=.0048*bulge(.005,seam+.004,.014,.004)+.005*bulge(0,seam-.004,.016,.0046)
       -.0011*bulge(0,seam,.016,.0016)+.0016*bulge(.004,-.053,.0026,.006);
      const chinPad=.008*bulge(0,-.099,.028,.014)-.002*bulge(0,-.081,.019,.005);
      z+=ramp(front,.03,.59)*(cheek+brow-.007*orbital+lids+bridge+tip+ala+lipPad+chinPad+
       .008*bulge(0,-.059,.034,.022)+.002*bulge(.024,-.06,.027,.024))
     }
     // Project the scan using the measured eye line, nose, mouth and chin.
     // Preserve pore scale on the cheek by sampling around the side arc.
     const center=blend(blend(cx,nose,ramp(y,.003,-.034)),lip,ramp(y,-.034,-.065));
     const py=y>0?ey-y*span/(eyeSpace*2):y>-.034?blend(ey,ny,-y/.034):y>-.065?
      blend(ny,ly,(-y-.034)/.031):blend(ly,chin,(-y-.065)/.057);
     const width=eyeSpace*2;
     const forehead=ramp(y,.015,.037)*ramp(xx,.03,.054);
     const disp=x*span/width*(1-.12*ramp(xx,.042,.075)-.037*jaw-(lady?.19:.11)*forehead);
     const reach=blend(.074,.055,jaw)-(lady?.023:.014)*ramp(y,.009,.043);
     faceMask.push(ramp(front,.16,.57)*ramp(xx,reach,reach-.015)*ramp(y,.071,.045)*ramp(y,-.122,-.111));
     const hairline=-.073+.017*ramp(xx,.027,.051)+.028*ramp(xx,.048,.078)+.003*sin(168*x);
     const burn=ramp(xx,.055,.075)*ramp(front,.035,.25)*ramp(y,-.056,-.009);
     beard.push(boss?0:cast[11]*Math.max(ramp(y,hairline+.013,hairline-.014)*ramp(front,-.115,.23),burn));
     const s=center+Math.sign(disp)*Math.min(abs(disp),span*1.18);
     const rowH=civilian?362:627,rowY=Math.floor(ey/rowH)*rowH;
     const scanY=Math.max(rowY+3,Math.min(rowY+rowH-4,py+disp*roll));
     return [x,y+.125,z,civilian?.5+s/2896:s/2508,1-scanY/(civilian?1086:1254)]
    });
    faceGeo.setAttribute('coverage',new THREE.Float32BufferAttribute(faceMask,1));
    faceGeo.setAttribute('stubble',new THREE.Float32BufferAttribute(beard,1));
    heads.set(headKey,faceGeo)
   }
   const complex=new THREE.MeshStandardMaterial({map:faces,roughness:.65,envMapIntensity:.56});
   const texel=new THREE.Vector2(span/(2*eyeSpace*(civilian?2896:2508)),span/(2*eyeSpace*(civilian?1086:1254)));
   complex.onBeforeCompile=sh=>{
    sh.uniforms.complexion={value:linearColor(skin)};
    sh.uniforms.expression={value:expression};
    sh.uniforms.eyes={value:eyes};
    sh.uniforms.scanScale={value:texel};
    sh.vertexShader='attribute float coverage,stubble; varying float beardMask; varying float maskFace; varying vec3 landmark; uniform vec4 expression;\n'+sh.vertexShader
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      maskFace=coverage;beardMask=stubble;
      landmark=position-vec3(0.,.125,0.);
      float x=abs(landmark.x),y=landmark.y;
      float jaw=(1.-smoothstep(-.073,-.057,y))*smoothstep(-.052,.046,position.z);
      float brow=(1.-smoothstep(.001,.029,abs(y-.019)))*smoothstep(.025,.08,position.z);
      transformed.y-=.008*jaw*expression.z+.004*brow*expression.y*(1.-smoothstep(.01,.055,x));
      transformed.z+=expression.y*.002*brow-.002*jaw*expression.z;
      transformed.y+=.004*expression.w*(1.-smoothstep(.002,.024,abs(y+.065)))*smoothstep(.002,.03,x)*maskFace;
     `);
    sh.fragmentShader='varying float beardMask; varying float maskFace; varying vec3 landmark; uniform vec3 complexion; uniform vec4 expression; uniform vec2 eyes,scanScale;\n'+sh.fragmentShader
     .replace('#include <map_fragment>',`
      float x=abs(landmark.x),y=landmark.y;
      float detail=1.-smoothstep(1.8,6.,length(vViewPosition));
      vec2 socket=vec2((x-.0316)/.016,y/.0065);
      float rim=length(socket);
      float eyeMask=(1.-smoothstep(.79,1.18,rim))*maskFace;
      float blink=expression.x;
      float opening=expression.z*(1.-smoothstep(.008,.024,x));
      // Part the lips along their resting seam as the jaw lowers.
      float lineY=y+.065+.0009*cos(min(3.14159,x*360.));
      float lips=1.-smoothstep(.009,.019,abs(lineY));
      vec2 uv=vUv-scanScale*eyes*eyeMask;
      uv.y-=scanScale.y*opening*.0023*lips*smoothstep(-.002,.002,lineY)*2.;
      vec3 tint=mapTexelToLinear(texture2D(map,uv)).rgb;
      float temple=smoothstep(.018,.045,y)*smoothstep(.019,.047,x);
      tint=mix(tint,complexion,.47*temple);
      if(blink>.015 && eyeMask>.0){
       float edge=mix(1.22,-.42,blink)-(.40-.59*blink)*socket.x*socket.x;
       float lid=max(smoothstep(.85,.99,blink),smoothstep(edge-.15,edge+.14,socket.y))*
         (1.-smoothstep(.94,1.33,rim))*maskFace;
       vec3 skinLid=mapTexelToLinear(texture2D(map,vUv-vec2(.0,scanScale.y*(.012+.78*y)))).rgb;
       skinLid=mix(skinLid,complexion,.32);
       float lash=1.-smoothstep(.068,.252,abs(socket.y-edge));
       tint=mix(tint,skinLid*(1.09-.53*lash),lid);
       tint*=1.-.64*lash*eyeMask*blink;
      }
      float gap=(1.-smoothstep(.0002,.0014,abs(lineY)-.003*opening))*smoothstep(.06,.28,opening);
      vec3 mouth=mix(vec3(.027,.008,.006),vec3(.47,.37,.286),smoothstep(.48,.8,opening)*smoothstep(.0,.0015,lineY));
      tint=mix(tint,mouth,gap);
      // Match the unlit portrait and exposed skin in linear space.
      tint*=1.07/(1.+.35*dot(tint,vec3(.22,.7,.08)));
      float edgeMix=smoothstep(.045,.074,x);
      float underJaw=1.-smoothstep(-.123,-.091,y);
      float pore=fract(52.982*fract(dot(floor(vUv*vec2(9360.,4680.)),vec2(.06711,.00584))));
      float shade=(.76+.24*smoothstep(-.122,-.043,y))*(1.-.27*smoothstep(.033,.068,y));
      vec3 sideSkin=complexion*vec3(.95,.99,1.055)*shade*(1.-beardMask*(.984-.13*pore));
      sideSkin*=1.-.24*smoothstep(.055,.078,x)*(1.-smoothstep(.012,.05,abs(landmark.z)));
      float coverage=maskFace*step(.0001,dot(tint,vec3(1.)));
      diffuseColor.rgb=mix(sideSkin,tint*(1.-.23*underJaw),coverage);
      diffuseColor.rgb*=1.+(pore-.5)*detail*(.064+.055*edgeMix);
      float wet=eyeMask*(1.-blink);
      float tzone=(1.-smoothstep(.01,.026,x))*(1.-smoothstep(.022,.061,abs(y+.014)));
     `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.65+.14*beardMask-.098*tzone-.065*wet+.07*(pore-.5)*detail,.31,.85);
     `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
      // Warm wrap under the cheek and chin in shadow. Keep the whites
      // of the eye inside the sockets and catch light on the cornea.
      reflectedLight.directSpecular*=1.-.83*wet;
      vec3 scatter=diffuseColor.rgb*vec3(.17,.113,.084);
      reflectedLight.indirectDiffuse+=scatter*(1.-.61*underJaw)*(1.-.72*beardMask);
      float glint=length(vec2(abs(landmark.x-eyes.x-.0014)-.0316,y-eyes.y-.0018));
      reflectedLight.indirectSpecular+=vec3(.27,.25,.23)*wet*detail*(1.-smoothstep(.00024,.00084,glint));
     `)
   };
   const face=new THREE.Mesh(faceGeo,complex);face.castShadow=face.receiveShadow=true;figure.add(face);
   if(officer)face.scale.set(1.016,1,.984);
   const hairKey=headKey+':'+Number(!!officer);
   let hairGeo=cuts.get(hairKey);
   if(!hairGeo){
    const hair=cast[10];
    for(const s of [-1,1]){
     // Tilt the outer helix away from the skull. The inner ridge, concha
     // and tragus share the head bone, including the shadow below the rim.
     const ear=s*.076;
     const pinna=(h,d,r)=>[ear+s*(r-.19*d+.05*h),1.676+h,.007+d+.14*h];
     oval(skin,head,...pinna(0,0,.002),.009,.028,.015,s*-.13,16);
     oval(lady?0x884936:0x733c2c,head,...pinna(0,0,.009),.002,.019,.009,0,12);
     const ridge=path=>path.map(([h,d,z])=>pinna(h*.001,d*.001,z*.001));
     line(skin,head,ridge([[-20,-4,7],[-12,-11,9],[8,-14,11],[23,-10,11],[29,0,9],[26,10,9],[13,13,7],[8,7,9]]),.0037,17,7);
     line(skin,head,ridge([[-13,0,10],[-6,-6,11],[5,-6,11],[12,-2,12],[18,5,12]]),.0023,11);
     line(skin,head,ridge([[8,-5,11],[12,-8,12],[17,-8,11]]),.0018,6);
     oval(skin,head,...pinna(-.005,.009,.007),.003,.006,.004);
     oval(skin,head,...pinna(-.021,.002,.004),.007,.009,.009,0,12);
     if(!officer&&(lady||identity===2))oval(hardware,head,...pinna(-.021,.004,.011),.003,.0035,.003)
    }
    if(!boss){
     // A continuous cap follows the temples and nape. The shallow crop
     // clears the police hat. Other cuts have a separate part and crown.
     const short=big||!!officer||identity===12||identity===7;
     const curly=!short&&(id===3&&identity!==15||identity===4);
     const updo=identity===9||identity===13;
     const sweep=identity===8||identity===5||identity===15?-1:1;
     const crown=short?1.818:lady?1.827:curly?1.844:1.839;
     const hairPoint=(a,v,d=0)=>{
      const side=sin(a),front=cos(a),temple=gauss((front-.26)/.13);
      const edge=1.603+.075*ramp(front,-.91,-.09)+.074*ramp(front,.11,.77)
       -.021*temple+.003*sin(a*4+.7)+.0008*sin(17*a)+.0007*sin(31*a)
       +.007*gauss((abs(a)-.57)/.24)+.003*sin(a*5)*sin(a*5);
      const wave=short?0:sin(PI*v)*(.0026*sin(a*5+v*6)+.0018*cos(9*a+v*5));
      const y=blend(edge+(short?.015:lady?.011:id===0?.008:0),crown,sin(v*PI*.5));
      const dome=sqrt(Math.max(0,1-(Math.max(0,y-1.756)/(crown-1.756))**2));
      const taper=1-.29*ramp(y,1.701,1.608);
      const k=dome*taper,part=ramp(y,1.753,crown);
      const rx=short?.082:lady?.084:curly?.09:.088;
      const rz=short?.109:lady?.116:curly?.12:.118;
      const volume=(short?0:(lady?.002:.005)*sin(a*3+v*2)*sin(PI*v))-.013*(1-ramp(v,0,.108));
      return [(rx*k+volume+d)*side+(short?0:sweep*.009*part),y+wave,
       (rz*k+volume+d)*front-.001-(lady?.016:.009)*part]
     };
     const shade=(x,y,z)=>.51+.47*ramp(y,1.66,1.817);
     const cap=panel(small?58:90,22,(u,v)=>hairPoint((u-.5)*TAU,v));
     add(cap,hair,head,short?.45:.14,(x,y,z)=>shade(x,y,z)*(short?1.04+.86*ramp(y,1.773,1.69):.92),6);
     // Profiled locks have a wide root, a raised centre and a fine end.
     // Their arc follows the scalp instead of converging on a single point.
     function lock(pts,radius,tint,bone,steps){
      const curve=new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)));
      const path=curve.getPoints(steps),axis=new V(),right=new V(),out=new V();
      const geo=panel(3,steps,(u,v,j,i)=>{
       const p=path[j];
       if(!i){
        axis.subVectors(path[Math.min(steps,j+1)],path[Math.max(0,j-1)]).normalize();
        out.set(p.x,Math.max(0,p.y-1.732),p.z+(bone===pony?.173:0)).normalize();
        right.crossVectors(axis,out).normalize();out.crossVectors(right,axis)
       }
       const r=radius*pow(sin(PI*(.075+v*.924)),.56);
       return [...p.clone().addScaledVector(right,(u*2-1)*r).addScaledVector(out,(i===1||i===2?.23:-.14)*r).toArray(),u,v]
      },false);
      add(geo,tint,bone,.17,(x,y,z,i)=>shade(x,y,z)*(i%4===1?1.25:i%4===2?1:.69),7)
     }
     const count=short?(small?20:68):small?(civilian?50:76):civilian?94:167;
     for(let l=0;l<count;l++){
      const a=(l+random()*.66)/count*TAU-PI;
      const curl=curly||(!short&&!lady),phase=TAU*random();
      const arc=.56+.423*random(),start=l%3===0?.001:random()*.12;
      const pts=Array.from({length:9},(_,j)=>{
       const v=j/8,t=start+v*(arc-start);
       const turn=short?.12*v:lady?.18*sin(a)*v+.045*sin(v*5+phase):sweep*(.77*v+.13*sin(6*v+phase));
       const wave=curl?sin(v*(curly?14:8)+phase)*(curly?.005:.0028):0;
       const p=hairPoint(a+turn,t,(short?0:.001+wave)+sin(PI*v)*(short?.0007:curly?.007:.004));
       p[1]+=wave;
       return p
      });
      lock(pts,short?.0017:lady?.003:.0019+random()*.0035,hair,head,small?6:9)
     }
     // Fine tapered strands soften the transition at the temples and fringe.
     for(let i=0;i<(small?15:civilian?34:60);i++){
      const a=(random()-.5)*3.7,d=sweep*(.08+random()*.17);
      const points=Array.from({length:6},(_,j)=>{
       const t=j/5,p=hairPoint(a+d*t,.022+t*.23,.004*sin(PI*t));
       p[1]-=(.0006+.002*gauss(a/.82))*(1-t);
       return p
      });
      lock(points,.00038+.00055*random(),hair,head,5)
     }
     if(!short&&!lady){
      // Loose fringe. Offset curls break up the hairline at the temples.
      for(let j=0;j<(curly?28:13);j++){
       const a=(random()-.5)*1.98,phase=random()*TAU;
       const dip=curly?.007+.015*random():.004+gauss((a+.53*sweep)/.2)*.014;
       const pts=Array.from({length:9},(_,k)=>{
        const v=k/8,p=hairPoint(a+.24*(1-v)+.11*cos(v*6+phase),.39*(1-v),.004+.01*sin(PI*v));
        p[1]-=dip*v*v;p[0]+=.006*sin(8*v+phase);p[2]+=.012*v;
        return p
       });
       lock(pts,.0006+random()*.0018,hair,head,small?7:11)
      }
     }
     if(lady&&!officer){
      oval(hair,pony,0,1.789,-.103,.046,.046,.05,0,16);
      for(let j=0;j<(small?22:42);j++){
       const a=j*2.4,k=.015+.025*random(),end=updo?1.711+.047*random():1.421+.094*random();
       const pts=Array.from({length:10},(_,i)=>{
        const v=i/9,r=k*(.55+.58*sin(PI*v)),b=a+1.9*v;
        return [r*sin(b)+.016*v+.009*sin(10*v+a),1.81-(1.81-end)*v*v,
         -.105-(updo?.028:.077)*sin(PI*v*.85)-(updo?.005:.047)*v*v+r*cos(b)+.01*sin(v*13+a)]
       });
       lock(pts,.012+random()*.01,j%4?hair:0x39251d,pony,small?9:15)
      }
      for(const s of [-1,1])for(let j=0;j<4;j++){
       const x=s*(.073+.0007*j);
       lock([[x,1.773,.062],[x+s*.006,1.718,.056],[x-s*.004,1.666,.058],[x-s*.006,1.644+j*.009,.065]],.0006,hair,head,9)
      }
     }
    }
    hairGeo=finish();
    cuts.set(hairKey,hairGeo)
   }
   // The cap and the locks share a single draw. Lay the strand texture
   // along each lock, keeping the underlying scalp completely opaque.
   const locks=new THREE.SkinnedMesh(hairGeo,new THREE.MeshStandardMaterial({vertexColors:true,skinning:true,side:THREE.DoubleSide,roughness:.77,envMapIntensity:.5}));
   if(!texCache.hair)texCache.hair=cv(512,256,(ctx,w,h)=>{
    const rng=mulb(802),image=ctx.createImageData(w,h);
    const fibres=Array.from({length:w},()=>.2+.8*rng()**2);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=x*TAU/w,b=y*TAU/h;
     const f=fibres[(w+x+Math.round(2*sin(b+a*9)+sin(b*2+a*7)))%w];
     const shade=.34+.65*f+.089*sin(a*29+b)+.046*sin(a*13-b*2)+.08*rng();
     const i=(y*w+x)*4;
     image.data.set([Math.min(255,shade*255),f*255,rng()*255,255],i)
    }
    ctx.putImageData(image,0,0)
   });
   texCache.hair.encoding=THREE.LinearEncoding;locks.material.map=texCache.hair;
   locks.material.onBeforeCompile=sh=>{
    sh.vertexShader='attribute vec4 panelUV; varying vec4 groom;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n groom=panelUV;');
    sh.fragmentShader='varying vec4 groom;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
     vec3 strand=texture2D(map,vUv).rgb;
     float nearHair=1.-smoothstep(1.1,4.1,length(vViewPosition));
     if(groom.z<.5){
      diffuseColor.rgb*=.68+.12*strand.b;
     }else{
      float hair=1.;
      if(groom.z>1.5){
       float tip=smoothstep(.57,1.,groom.y);
       float edge=smoothstep(.28,1.,abs(groom.x*2.-1.));
       if(nearHair*(.45*edge+.31*tip)>.11+.88*strand.g)discard;
       hair=.38+strand.r*strand.r*2.48;
      }else{
       float root=smoothstep(.0,.16,groom.y+nearHair*(strand.g-.6)*.082);
       hair=mix(.48+strand.b*.53,.37+strand.r*strand.r*1.85,root);
      }
      diffuseColor.rgb*=.80*hair;
     }
    `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
      if(groom.z>.5){
       float rim=1.-abs(dot(normalize(vViewPosition),normal));
       reflectedLight.directSpecular*=.22+.3*strand.g;
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.12+.55*rim*rim);
      }
    `)
   };
   g.add(locks);locks.bind(skeleton,new THREE.Matrix4());locks.frustumCulled=false;locks.castShadow=true;figure.userData.locks=locks
  }
  // Settle the head into the collar after binding the hair to the skeleton.
  // Leave the positions used by helmets and police accessories unchanged.
  if(!officer&&!suit){
   head.position.y-=lady?.018:.022;
   head.scale.x=lady?1.07:big?.969:1.016;
  }
  g.scale.set(style==="tailored"?width*.963:width,height,height);
  const contact=(w,d)=>{
   if(!texCache.shadow)texCache.shadow=cv(96,96,(ctx)=>{
    const f=ctx.createRadialGradient(48,48,2,48,48,47);
    f.addColorStop(0,'#060510eb');f.addColorStop(.52,'#06051064');f.addColorStop(1,'#06051000');
    ctx.fillStyle=f;ctx.fillRect(0,0,96,96)
   });
   const shadow=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:texCache.shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
   g.add(shadow);return shadow
  };
  const shadow=contact(1.18,1.03);shadow.position.y=.008;
  for(const limb of sides)limb.contact=contact(.31,.54);
  const field=new THREE.Mesh(new THREE.SphereGeometry(1.13,32,18),new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   uniforms:{time:{value:0},power:{value:0}},
   vertexShader:`varying float edge;varying vec3 pos;
    void main(){vec4 v=modelViewMatrix*vec4(position,1.);
    edge=1.-abs(dot(normalize(-v.xyz),normalize(normalMatrix*normal)));
    pos=position;gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying float edge;varying vec3 pos;uniform float time,power;
    void main(){float rim=pow(clamp(edge,0.,1.),3.);
     float beam=pow(max(0.,cos(12.*pos.y-time*4.)),24.);
     vec3 c=mix(vec3(.05,.49,.97),vec3(.20,.94,1.),power);
     gl_FragColor=vec4(c,.026+rim*.83+beam*(.024+.22*rim));}`
  }));
  field.visible=false;g.add(field);
  const pulse=new THREE.Mesh(new THREE.RingGeometry(.925,1,64).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x81ebff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  pulse.visible=false;g.add(pulse);
  const temp=new V(),inv=new THREE.Quaternion(),up=new V(0,1,0);
  function legPose(limb,x,y,z,pitch,yaw){
   const {s,thigh,shin,foot,contact}=limb;
   // Solve the knee triangle in the pelvis frame. The sampled foot target
   // remains fixed on the ground throughout the loaded part of each step.
   inv.copy(root.quaternion).invert();
   temp.set(x,y,z).sub(root.position).applyQuaternion(inv).sub(thigh.position);
   // A recycled body can still have twist and roll left by a fall.
   // Set every axis of the knee and solve with the actual bone lengths.
   const lower=-foot.position.y,upper=-shin.position.y;
   const length=Math.max(.01,temp.length());
   const angle=(a,b,c)=>Math.acos(Math.max(-1,Math.min(1,(a*a+b*b-c*c)/(2*a*b))));
   const lift=angle(upper,length,lower),bend=PI-angle(upper,lower,length);
   thigh.rotation.set(-atan2(temp.z,Math.hypot(temp.x,temp.y))-lift,0,atan2(temp.x,-temp.y),'ZXY');
   shin.rotation.set(bend,0,0,'XYZ');
   inv.copy(root.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
   foot.rotation.set(pitch,yaw,0,'YXZ');foot.quaternion.premultiply(inv);
   contact.position.set(x,.009,z+.04);contact.material.opacity=.95*(1-ramp(y,.09,.28))
  }
  function mood(time,strain=0,wince=0,speaking=0,relax=0){
   const interval=3.62+(identity*1.37%1.46),phase=((time+identity*.87+.91)%interval)/interval;
   // Short fixations break the stare between blinks.
   const shift=time+identity*2.43;
   eyes.set(.00075*Math.tanh(5*sin(shift*2.36))+.00038*sin(shift*5.1),
    .00041*sin(shift*2.13)-.00073*speaking);
   const blink=ramp(phase,.924,.94)*(1-ramp(phase,.948,.982));
   expression.set(Math.max(blink,wince,.19*strain),sat(.7*strain+wince),
    sat(.32*strain+.76*wince+speaking*(.42+.32*sin(time*19)+.19*sin(time*31))),.43*relax-.55*wince)
  }
  function pose(t,speed,air,carry,powered,guard,motion={}){
   if(shadow.scale.y!==1)shadow.scale.setScalar(1);
   shadow.rotation.y=0;
   for(const l of sides){l.fore.position.y=-.313;l.hand.position.y=-.26;l.hand.scale.setScalar(1)}
   const now=motion.time??t*.12,turn=motion.turn||0,run=ramp(speed,2.1,5.5),moving=ramp(speed,0,1.1);
   const walking=Math.max(moving,abs(turn)*.48),stride=motion.stride??blend(1.44,3.1,run);
   const wave=((t/TAU)%1+1)%1,breath=sin(now*2.6+id);
   const flight=ramp(air,0,.22),land=motion.land||0,crouch=motion.crouch||0;
   const q=this.combat||motion.action||{},p=sat(q.p||0),hit=sin(PI*p),thrust=ramp(p,.12,.44)*(1-ramp(p,.51,.95));
   const punch=q.kind==='punch'?thrust:0,kick=q.kind==='kick'?thrust:0;
   const heavy=q.kind==='strike'?ramp(p,.19,.45)*(1-ramp(p,.56,.97)):0;
   const wind=q.kind==='strike'?sin(PI*sat(p/.35)):0;
   const hurt=q.kind==='hit'?hit:0,duck=q.kind==='dodge'?hit:0;
   const cast=q.kind==='blast'||q.kind==='drone'?hit:0;
   const lift=carry?(q.kind==='lift'?ramp(p,.24,.88):1):q.kind==='throw'?1-ramp(p,.09,.59):0;
   const prep=q.kind==='lift'?sin(PI*sat(p/.63)):0,release=q.kind==='throw'?hit:0;
   const strong=q.kind==='ultimate'?hit:0;
   // Keep the strike and its contact test on the same normalized timeline.
   const duel=motion.duel||{},r=duel.p||0,side=duel.side||1;
   const ready=(duel.ready||0)*(1-hurt*.52)*(1-flight),block=duel.block||0;
   const cock=sin(PI*sat(r/.48)),drive=ramp(r,.28,.54)*(1-ramp(r,.58,.97));
   const push=duel.kind==='kick'?0:drive,boot=duel.kind==='kick'?drive:0;
   const chamber=duel.kind==='kick'?ramp(r,.03,.36)*(1-ramp(r,.64,1)):0;
   const sight=motion.sight||0;
   const surrender=motion.surrender||0;
   const idle=(1-moving)*(1-ready)*(1-flight)*(1-sight),weight=sin(now*.86+id)*idle;
   const focus=motion.gaze||0,evade=motion.evade||0,bend=motion.bend||0;
   const rising=flight*ramp(motion.vertical||0,-2,4),falling=flight-rising;
   const glance=sin(now*.63+id*1.8)*ramp(cos(now*1.56+id),.12,.9)*idle;
   const effort=run*moving*.84+ready*.56+.45*drive+.38*land;
   mood(now,effort+sight*.6,hurt,motion.talk?1:0,idle*.5);
   eyes.x+=.0025*glance+.0021*Math.tanh(focus*2.6);
   const shift=-.085*evade+idle*.014+weight*.019+ready*(.014*sin(now*4.7)+side*.052*push-side*.087*chamber);
   const pivot=ready*(.14+side*(.23*cock-.52*push-.27*boot));
   const fight=!!this.combat,stance=blend(.59,.33,run),stepBeat=sin(TAU*(wave-stance*.5));
   const drop=.062*sight+.18*bend+.151*land+.26*heavy+.25*duck+.164*prep+.078*crouch+.067*(fight?1:0)+ready*(.076+.021*block+.013*cos(now*5)-.032*drive)+.27*surrender+.037*hurt;
   const sway=-.038*stepBeat*walking*(1-flight),twist=.115*cos(TAU*(wave+.04))*moving*(1-.8*sight);
   const bob=blend(.911-.021*cos(2*t-.29),.857-.045*cos(2*t-1.47),run);
   root.position.set(sway+shift,blend(pelvisY-.011,bob,walking)+air/height-drop+.004*breath,.004*breath-.042*land+.102*push-.054*cock-.071*hurt);
   if(officer){
    // Transfer weight over the support leg on a kick and sit into the stance.
    root.position.x-=side*.066*chamber;
    root.position.z-=.045*sight
   }
   root.rotation.set(0,twist+pivot*.31+.11*sight,-.038*walking*stepBeat-.038*turn-.029*weight);
   const lean=.18*sight+.33*bend+.11*rising-.06*falling+(.054+.216*run)*moving+.24*land+.48*heavy+.17*prep+.12*crouch-.26*hurt-.19*kick+.25*release-.085*lift+.026*idle+.115*ready+.084*push-.31*boot+.102*surrender;
   spine.rotation.set(lean*.58,-twist*1.28,.026*stepBeat*walking+.12*hurt-.10*turn*moving);
   chest.rotation.set(lean*.42+.009*breath+.11*duck-.13*wind,-twist*1.12+turn*.105+(q.side?1:-1)*punch*.44-.52*wind+.44*heavy+.19*cast,.16*heavy+.25*duck);
   spine.rotation.y+=pivot*.38-.064*weight;chest.rotation.y+=pivot*.57+.13*hurt;
   chest.rotation.z+=side*(.12*cock-.096*push)+.053*weight+.067*block;
   neck.rotation.set(-lean*.41,.07*turn,.026*sin(now*.91));
   head.rotation.set(-lean*.36-.015*breath+.12*cast+.23*heavy-.14*hurt,twist*.73+.19*turn+.105*sin(now*.81+id*2)*(1-moving),-.023*stepBeat*walking);
   head.rotation.y-=pivot*.94+.18*hurt;head.rotation.x+=.095*ready+.074*block+.26*surrender;
   head.rotation.y+=.32*glance+focus*.67;neck.rotation.y+=.14*glance+.29*focus;
   chest.rotation.y+=.091*glance-.11*bend;
   spine.rotation.z+=.28*evade;chest.rotation.z+=.18*evade;head.rotation.z-=.24*evade;
   chest.rotation.x+=.011*sin(now*2.8+.67)*idle;
   head.rotation.x+=.048*glance-.081*falling+.08*land;
   pony.rotation.set(.07+.15*moving+.093*sin(2*t-.8)*walking-.32*flight-.32*land,.16*turn,.134*stepBeat*walking+.033*sin(now*2));
   for(const limb of sides){
    const {s,upper,fore,hand,thigh,shin,foot}=limb;
    const u=(wave+(s<0?.5:0))%1,swing=sat((u-stance)/(1-stance)),rise=sin(PI*swing);
    const amplitude=stance*stride*.5;
    let forward=u<stance?amplitude-u*stride:amplitude*(2*ramp(swing,.04,.91)-1)-.19*run*sin(TAU*swing);
    const toe=ramp(u,stance*.65,stance)*(1-ramp(swing,.13,.61));
    const heel=(1-ramp(u,0,.14))+ramp(swing,.8,1);
    const high=rise*blend(.075,.239,run)+toe*.065+heel*.01;
    forward=forward*moving+s*.055*(1-moving)+s*.14*turn*(1-moving)*cos(t);
    const pitch=(.46*toe-.17*heel+rise*(.32+.73*run))*walking;
    const lateral=motion.lateral||0,stepX=forward*lateral*.53;
    forward*=Math.sqrt(Math.max(0,1-lateral*lateral));
    forward+=s*ready*.114*(1-moving*.73)+s*.14*surrender+(s===side?.084*push:0);
    const wide=hipX+.092*bend+.026*(1-moving)+.04*abs(turn)+.083*heavy+.058*ready;
    let x=s*wide+stepX,y=ankleY+high*walking,roll=pitch;
    if(officer){
     // Short shuffles under a stable upper body. Never let the moving
     // foot cross the opposite boot during a lateral step or a turn.
     const brace=Math.max(sight,ready);
     x=s*Math.max(.09,wide+.021*(1-run)+.073*sight+s*stepX*(1-.54*brace));
     forward=forward*(1-.42*sight)+s*.143*sight;
     roll*=1-.69*brace;
     y=ankleY+Math.max(high*walking*(1-.57*brace),.183*sin(roll),-.09*sin(roll))
    }
    legPose(limb,x,y+(motion.slope||0)*forward,forward,roll,-s*(.126-.076*moving+.106*ready+.096*sight));
    if(chamber&&s===side){
     thigh.rotation.x=blend(thigh.rotation.x,-1.52-.45*boot,chamber);
     shin.rotation.x=blend(shin.rotation.x,1.91-1.72*boot,chamber);
     foot.rotation.x=blend(foot.rotation.x,.33-.44*boot,chamber);
     limb.contact.material.opacity*=1-chamber
    }
    if(flight){
     const lead=s===(motion.lead||-1),extend=sat(falling*.97);
     thigh.rotation.x=blend(thigh.rotation.x,blend(lead?-1.37:.03,lead?-.47:-.18,extend),flight);
     shin.rotation.x=blend(shin.rotation.x,blend(lead?1.25:1.68,lead?.34:.55,extend),flight);
     foot.rotation.x=blend(foot.rotation.x,.33-.27*extend,flight)
    }
    if(kick&&s===-1){thigh.rotation.x=-1.97*kick;shin.rotation.x=.23+.59*sin(PI*kick);foot.rotation.x=.25}
    const pump=cos(TAU*(u-.036))*moving*(1-.83*flight);
    let shoulder=.143+.038*s*idle+pump*(.397+.569*run)+.25*run-.28*flight+(s===(motion.lead||-1)?.39:-.83)*rising+.34*land+.037*breath*idle+.045*s*weight;
    let elbow=-.345-.028*sin(now*1.72+s)*idle-.14*moving-.86*run+.17*pump-.55*flight-.06*s*idle;
    let spread=(officer?.151:.082)+.027*run+.009*breath+.41*rising+.98*falling+.32*land+.35*hurt;
    if(fight){shoulder=-.86;elbow=-1.64;spread=.19;if((s===1)===(q.side===1)){shoulder-=.72*punch;elbow+=1.51*punch}}
    if(s>0){shoulder-=2.45*wind+.32*heavy;elbow-=.76*wind;spread+=.27*wind}
    else{shoulder+=.82*heavy;spread+=.42*heavy}
    if(s<0||q.kind==='blast'){shoulder=blend(shoulder,-1.38,cast);elbow=blend(elbow,q.kind==='drone'?-.99:-.13,cast)}
    shoulder=blend(shoulder,-2.92,lift)-1.08*release-.45*prep-.31*strong;
    elbow=blend(elbow,-.14,lift)-.29*prep-.43*strong;
    spread=blend(spread+.23*prep+.81*strong,.18,lift);
    upper.rotation.set(shoulder,s*.08,s*spread,'ZXY');fore.rotation.set(elbow,-s*.08,0);hand.rotation.set(-.08+.63*lift,.09*s,.035*s);
    const curl=blend(.23+.2*run+.024*sin(now*2+s)*idle,1,ready)*(1-surrender);
    limb.knuckles.rotation.z=-s*curl*1.14;limb.tips.rotation.z=-s*curl*1.32;
    if(ready){
     const lead=s===side,extend=lead?push:0,load=lead?cock:0;
     upper.rotation.x=blend(shoulder,blend(-.74-s*.09-.27*block+.39*load+.24*boot,-1.51-.102*push,extend),ready);
     upper.rotation.z=s*blend(spread,.17+.14*load+.16*chamber-.13*extend,ready);
     upper.rotation.y=s*blend(.08,-.18-.12*block+.19*extend,ready);
     fore.rotation.x=blend(elbow,blend(-1.94-.17*block-.13*load+.26*boot,-.145,extend),ready);
     fore.rotation.z=-s*.28*ready*(1-extend);
     hand.rotation.y=s*ready*(.42+extend*.86);hand.scale.set(1+.085*ready,1,1+.075*ready)
    }
    if(bend){
     upper.rotation.x=blend(upper.rotation.x,-.76+s*evade*.45,bend);
     fore.rotation.x=blend(fore.rotation.x,-1.58,bend)
    }
    if(surrender){
     upper.rotation.set(blend(shoulder,-1.86,surrender),0,s*blend(spread,.68,surrender),'XZY');
     fore.rotation.x=blend(elbow,-1.26,surrender);fore.rotation.z=-s*.36*surrender;hand.rotation.y=s*1.2*surrender
    }
    if(heavy&&s===1){upper.rotation.x=blend(upper.rotation.x,-.26,heavy);fore.rotation.x=blend(fore.rotation.x,-.12,heavy)}
   }
   field.visible=guard||powered;field.position.y=root.position.y;
   field.material.uniforms.time.value=now;field.material.uniforms.power.value=powered?1:0;
   const flash=q.kind==='strike'?sat((p-.41)/.58):q.kind==='teleport'||q.kind==='ultimate'?p:0;
   pulse.visible=flash>0&&flash<1;pulse.position.y=.028;pulse.scale.setScalar(.12+flash*(q.kind==='strike'?7:2.7));pulse.material.opacity=(1-flash)*.79;
   pulse.material.color.setHex(q.kind==='strike'?0xffb863:0x55deff);
   shadow.material.opacity=.66-.31*flight;shadow.visible=true;
   for(const l of sides){l.contact.visible=flight<.1;l.contact.position.y+=l.contact.position.z*(motion.slope||0)}
  }
  // Two-handed grip. Solve both elbows in chest space so hands remain on
  // the moving weapon as the player walks, aims, reloads or absorbs recoil.
  const downAxis=new V(0,-1,0);
  function hold(point,rotation,long,reload,kick,stroke=0){
   if(officer){
    // Face down the sight line with some forward lean. Keep a little
    // flex in both elbows so the wrists can follow recoil.
    spine.rotation.x=.11;chest.rotation.x=.092-.034*kick;
    spine.rotation.y=-.052;chest.rotation.y=-.11;
    neck.rotation.set(-.09,.033,.025);
    head.rotation.set(-.068-.037*kick,.035,.059)
   }else{
    spine.rotation.x*=.32;chest.rotation.x=kick*.05+.045;
    chest.rotation.y=-.13;neck.rotation.y=.09;
    head.rotation.set(.061+.31*reload,.08,.047)
   }
   chest.updateWorldMatrix(true,false);
   for(const {s,upper,fore,hand} of sides){
    const right=s<0;
    const dest=right?new V(-.022,.002,-.056):new V(long?.042:.052,(long?-.039:-.009)-.128*reload,(long?.179:-.004)-(long?.065:.025)*reload-stroke);
    dest.applyQuaternion(rotation).add(point);
    g.localToWorld(dest);chest.worldToLocal(dest);dest.sub(upper.position);
    const reach=dest.length(),l=.313,r=.26;
    const stretch=Math.max(1,(reach+.005)/(l+r));
    const dist=Math.max(.08,reach),d=dest.normalize();
    const bend=new V(s*(officer?.56:.86),-1,-.07);bend.addScaledVector(d,-bend.dot(d)).normalize();
    const proj=((l*l-r*r)*stretch*stretch+dist*dist)/(2*dist);
    const joint=d.clone().multiplyScalar(proj).addScaledVector(bend,sqrt(Math.max(0,l*l*stretch*stretch-proj*proj)));
    upper.quaternion.setFromUnitVectors(downAxis,joint.clone().normalize());
    fore.position.y=-l*stretch;hand.position.y=-r*stretch;
    fore.quaternion.setFromUnitVectors(downAxis,d.multiplyScalar(dist).sub(joint).normalize()).premultiply(inv.copy(upper.quaternion).invert());
    hand.scale.setScalar(.005)
   }
  }
  function react(kind,t){
   if(kind==='down'){
    expression.x=1;
    const f=ramp(t,0,.64);
    root.rotation.x=-f*1.51;root.rotation.z=.29*f;root.position.y=blend(root.position.y,.178,f);
    spine.rotation.x=.17*f;chest.rotation.x=.13*f;head.rotation.y=f*.86;
    for(const l of sides){
     l.contact.visible=false;l.upper.rotation.z=l.s*(.41+.31*f);
     l.fore.rotation.x=-.32;l.thigh.rotation.z=l.s*.17;l.shin.rotation.x=l.s<0?.19:.46
    }
    shadow.material.opacity=.3;shadow.scale.set(1,2,1);shadow.rotation.set(0,0,0)
   }else if(kind==='cover'||kind==='report'||kind==='stop'){
    if(kind==='cover'){spine.rotation.x=.61;chest.rotation.x=.55;root.position.y-=.17}
    for(const l of sides)if(kind==='cover'||l.s===-1){
     if(kind==='stop'){
      const reach=ramp(t,0,.26)*(1-ramp(t,1.53,2.1));
      l.upper.rotation.x=blend(l.upper.rotation.x,-1.38,reach);l.fore.rotation.x=blend(l.fore.rotation.x,-.39,reach);
      l.hand.rotation.x=-1.22*reach;continue
     }
     l.upper.rotation.set(-.53+.06*sin(t*3),0,l.s*.36);
     l.fore.rotation.x=-2.36
    }
   }
  }
  function seat(bike){
   shadow.visible=field.visible=pulse.visible=false;
   const scale=bike?.932:.71;
   g.scale.set(width*scale,height*scale,height*scale);
   root.rotation.set(0,0,0);root.position.set(0,pelvisY,0);
   g.position.set(bike?0:.3,(bike?1.062:.402)-pelvisY*g.scale.y,bike?-.417:-.469);
   spine.rotation.x=bike?.86:.13;chest.rotation.x=bike?.08:0;
   head.rotation.x=bike?-.66:-.12;neck.rotation.x=bike?-.19:0;pony.rotation.x=.67;
   const down=new V(0,-1,0);
   // Both hands and feet reach fixed contact points on each vehicle.
   function reach(a,b,c,point,bend){
    g.updateMatrixWorld(true);
    const target=a.parent.worldToLocal(point.clone()),origin=a.position;
    const dir=target.clone().sub(origin),dist=dir.length();
    const length=b.position.length()+c.position.length();
    const stretch=Math.max(1,(dist+.006)/length);
    const l=b.position.length()*stretch,r=c.position.length()*stretch;
    dir.normalize();bend.addScaledVector(dir,-bend.dot(dir)).normalize();
    const u=(l*l+dist*dist-r*r)/(2*dist);
    const joint=origin.clone().addScaledVector(dir,u).addScaledVector(bend,sqrt(Math.max(0,l*l-u*u)));
    a.quaternion.setFromUnitVectors(down,joint.clone().sub(origin).normalize());
    b.position.y=-l;c.position.y=-r;
    b.quaternion.setFromUnitVectors(down,target.sub(joint).normalize()).premultiply(inv.copy(a.quaternion).invert());
    inv.copy(root.quaternion);
    if(a.parent===chest)inv.multiply(spine.quaternion).multiply(chest.quaternion);
    c.quaternion.copy(inv.multiply(a.quaternion).multiply(b.quaternion).invert())
   }
   for(const {s,thigh,shin,foot,upper,fore,hand,knuckles,tips,contact} of sides){
    contact.visible=false;
    reach(thigh,shin,foot,bike?new V(s*.29,.594,-.363):new V(.3+s*.095,.168,.042),new V(s*(bike?.62:.13),.8,1));
    foot.rotateX(bike?.18:-.41);
    const grip=bike?bikeGrip(s):new V(.3+s*.136,.71,.2);
    reach(upper,fore,hand,grip.clone().add(new V(0,.036,-.051)),new V(s*.92,-1,.2));
    hand.rotateX(-.97);hand.rotateY(-s*1.16);
    // Close the fingers around the controls independently of the last walk pose.
    knuckles.rotation.z=-s*(bike?.98:.84);tips.rotation.z=-s*(bike?1.1:.96)
   }
  }
  function recover(flat,air,kneel,lift,seat,s){
   shadow.visible=flat+air+seat<.01;
   root.rotation.x=-flat*PI/2;
   root.position.y=pelvisY*(1-flat)-.32*kneel+.055*seat;
   spine.rotation.x+=.57*kneel+.38*lift+.43*seat;
   for(const l of sides){
    l.contact.visible=false;
    l.upper.rotation.z+=l.s*(air+.31*flat+.16*lift);
    l.upper.rotation.x-=.72*air+.85*kneel+1.32*lift;
    l.fore.rotation.x-=.54*kneel;
    l.thigh.rotation.z+=l.s*(.24*air+.17*flat+.52*seat+(l.s===-s?.91*sin(PI*seat):0));
    l.thigh.rotation.x-=.42*air+(l.s===s?1.43:.45)*kneel+1.12*seat;
    l.shin.rotation.x+=.51*air+1.33*kneel+1.48*seat
   }
  }
  function look(on,steer){
   figure.visible=on;if(figure.userData.locks)figure.userData.locks.visible=on;
   head.rotation.y=steer*.31;head.rotation.z=steer*.08
  }
  return {g,pose,seated:seat,recover,look,hold,react,mood,mounts:{head,chest,root,spine,neck,sides,shadow,field,pulse},combat:null,skeleton}
 }
 return {create,resident}
})();
