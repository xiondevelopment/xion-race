// Xion motorcycles. +Z is forward, +Y is up. The chassis, fork, wheel hubs,
// handlebars and rider have separate pivots. Dimensions are in game metres.
const XionBikes=(()=>{
 const {PI,sin,cos,abs,sqrt}=Math,TAU=2*PI,V=THREE.Vector3;
 const mix=(x,y,t)=>x+(y-x)*t;
 const textures=new Map();
 function texture(key,w,h,fn){
  if(!textures.has(key))textures.set(key,cv(w,h,fn));
  return textures.get(key)
 }
 function fibre(){
  return texture('carbon',256,256,(ctx,w,h)=>{
   const noise=mulb(3872),data=ctx.createImageData(w,h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=x+y,q=x-y+256,a=((p>>3)+(q>>3))%4<2;
    const n=(a?p:q),k=4*(x+y*w),c=(a?47:28)+7*cos(n*PI*.25)+noise()*10;
    data.data[k]=c;data.data[k+1]=c+2;data.data[k+2]=c+6;data.data[k+3]=255
   }
   ctx.putImageData(data,0,0)
  })
 }
 function rubber(){
  return texture('tyres',1024,256,(ctx,w,h)=>{
   const noise=mulb(2887),g=ctx.createLinearGradient(0,0,0,h);
   ['#0d0d10','#1c1c1f','#302f30','#242327','#313032','#1c1c1f','#0d0d10'].forEach((c,i)=>g.addColorStop(i/6,c));
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   for(let k=0;k<15000;k++){
    ctx.fillStyle='rgba(162,158,148,'+noise()*.12+')';ctx.fillRect(noise()*w,noise()*h,1+noise()*8,1)
   }
   ctx.lineCap='round';
   for(let x=-64;x<=w+64;x+=64)for(const s of [-1,1]){
    const a=x+(s<0?23:-9);
    for(const [offset,c,width] of [[2,'#515257',3],[0,'#0b0c0e',5]]){
     ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();
     ctx.moveTo(a+offset,128+s*13);ctx.bezierCurveTo(a-27+offset,128+s*32,a-29+offset,128+s*56,a-41+offset,128+s*85);ctx.stroke();
     ctx.beginPath();ctx.moveTo(a+9+offset,128+s*54);ctx.lineTo(a-5+offset,128+s*83);ctx.stroke()
    }
   }
  })
 }
 function disc(){
  return texture('rotor',512,512,(c)=>{
   c.translate(256,256);
   const rng=mulb(5044);
   for(let r=179;r<250;r++){
    const v=166+Math.round(52*rng());
    c.strokeStyle='rgb('+v+','+v+','+(v+5)+')';c.lineWidth=2;
    c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
   }
   c.globalCompositeOperation='destination-out';
   for(let k=0;k<36;k++){
    c.rotate(TAU/36);
    for(let j=0;j<3;j++){
     c.beginPath();c.arc(194+j*20,10-j*7,5.7,0,TAU);c.fill()
    }
    c.beginPath();c.arc(258,0,12,0,TAU);c.fill()
   }
  })
 }
 function emboss(){
  return texture('sidewall',512,512,c=>{
   c.translate(256,256);
   c.textAlign='center';c.fillStyle='#928e86';c.font='bold italic 15px sans-serif';
   for(let i=0;i<2;i++){
    c.rotate(PI);
    for(const word of ['X I O N   •   S P O R T','RADIAL   /   ZR 17']){
     c.rotate(PI/2);c.save();c.rotate(-word.length*.022);
     for(const letter of word){c.fillText(letter,0,-191);c.rotate(.044)}c.restore()
    }
   }
  })
 }
 const profiles=[
  // family, badge, tail tip, height, wheelbase offset, nose, screen, rim finish
  ['corse','V4',-.997,1.155,0,1.124,.301,'#22252b'],
  ['aero','RR',-1.105,1.111,.043,1.184,.346,'#414959'],
  ['naked','SV',-.883,1.078,-.036,.874,.14,'#2d3035'],
  ['gp','46',-.96,1.205,-.02,1.139,.235,'#23242a'],
  ['carbon','ZX',-1.025,1.179,.008,1.087,.252,'#695740']
 ];
 function config(i){
  const p=profiles[i-8];
  return {rim:p[7],spokes:[2,1,0,2,3][i-8],seat:['#bd191d','#174790','#3b4755','#de9e27','#41495a'][i-8],
   accent:['#f6f3e9','#b5ebfc','#ea5428','#171821','#a1ff73'][i-8],wing:[1,1,0,2,1][i-8],
   brake:['#ba2224','#db5726','#b78b4e','#e32323','#c6b188'][i-8]}
 }
 function make(d){
  const b=d.custom,id=Math.max(0,profiles.findIndex(p=>p[0]===d.style));
  const [family,code,tip,tipY,wb,nose,shieldH]=profiles[id];
  const naked=id===2,gp=id===3,zx=id===4,rr=id===1,corse=id===0;
  const simple=mobileMode&&!ultra,steps=simple?32:56;
  const root=new THREE.Group();root.name=d.n;root.rotation.order='YXZ';
  const group=(parent=root,x=0,y=0,z=0)=>{const o=new THREE.Group();o.position.set(x,y,z);parent.add(o);return o};
  const body=group(),driver=group(),head=group(driver),wh=[],wings=[];
  const mat=(c,r=.41,m=.24,opt={})=>new THREE.MeshStandardMaterial({color:linearColor(c),roughness:r,metalness:m,envMapIntensity:1.31,...opt});
  const coat=(c,rough=.19)=>new THREE.MeshPhysicalMaterial({color:linearColor(c),clearcoat:1,clearcoatRoughness:.075,roughness:rough,metalness:.39,envMapIntensity:1.28,side:THREE.DoubleSide});
  const paint=coat(d.col),accent=coat(0xffffff),trim=mat(0x1c1e24,.34,.37,{side:THREE.DoubleSide});
  const alloy=mat(0x535862,.27,.84),steel=mat(0xb8babe,.23,.82),bronze=mat(0x987957,.36,.77),block=mat(0x22242a,.39,.54);
  const dark=mat(0x111216,.55,.12,{side:THREE.DoubleSide}),hole=mat(0x060709,.88,.01,{side:THREE.DoubleSide});
  const carbon=mat(0xffffff,.33,.33,{map:fibre(),side:THREE.DoubleSide});
  const tread=mat(0xf8f8ff,.74,.008,{map:rubber(),bumpMap:rubber(),bumpScale:.00145,side:THREE.DoubleSide});
  const lettering=mat(0xb2afaa,.74,.03,{map:emboss(),alphaTest:.35,side:THREE.DoubleSide});
  const rotors=mat(0xffffff,.31,.74,{map:disc(),alphaTest:.45,side:THREE.DoubleSide});
  const rim=mat(0x373b40,.235,.72,{side:THREE.DoubleSide}),brake=mat(0xae3309,.31,.49),fork=mat(0xddad47,.24,.76);
  const glass=coat(0x52657a,.08);Object.assign(glass,{transparent:true,opacity:.42,depthWrite:false,metalness:.21,envMapIntensity:.79});
  const led=mat(0xe7faff,.15,.1,{emissive:0xd9f7ff,emissiveIntensity:2.4}),tail=mat(0xce0b14,.18,.17,{emissive:0xff0811,emissiveIntensity:1.4});
  const suit=mat(0x1b1c21,.61,.08),seat=mat(0xc22324,.43,.21),helmet=coat(0xc22324),visor=coat(0x152a45,.07);
  const add=(geo,m,to=body,x=0,y=0,z=0)=>{
   const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!m.transparent;to.add(o);return o
  };
  const box=(to,m,x,y,z,w,h,l)=>add(new THREE.BoxGeometry(w,h,l),m,to,x,y,z);
  const dot=(to,m,x,y,z,w,h,l,n=12)=>add(new THREE.SphereGeometry(1,n,Math.ceil(n*.63)).scale(w,h,l),m,to,x,y,z);
  const cylinder=(to,m,x,y,z,r,l,n=12)=>add(new THREE.CylinderGeometry(r,r,l,n).rotateZ(PI/2),m,to,x,y,z);
  const hoop=(to,m,x,y,z,r,t,n=steps)=>add(new THREE.TorusGeometry(r,t,simple?5:7,n).rotateY(PI/2),m,to,x,y,z);
  function strut(to,m,a,b,r,t=r,N=10){
   const v=new V(...b).sub(new V(...a)),mid=new V(...a).addScaledVector(v,.5);
   const o=add(new THREE.CylinderGeometry(t,r,v.length(),N),m,to,...mid.toArray());
   o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o
  }
  const tube=(to,m,pts,r,n=9,q=6)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V(...p))),n,r,q),m,to);
  function patch(to,m,n,k,fn,reverse=false,wrap=false){
   const verts=[],uv=[],ix=[];
   for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/k,p=fn(u,v,i,j),a=verts.length/3;
    verts.push(p[0],p[1],p[2]);uv.push(p[3]??u,p[4]??v);
    if(i&&j){const A=a-n-2,B=A+1,D=a-1;ix.push(...(reverse?[A,D,a,A,a,B]:[A,B,a,A,a,D]))}
   }
   const mesh=new THREE.BufferGeometry();mesh.setIndex(ix);
   mesh.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));mesh.computeVertexNormals();
   if(wrap){
    const norm=mesh.attributes.normal;
    for(let j=0;j<=k;j++){
     const a=j*(n+1),b=a+n,d=new V().fromBufferAttribute(norm,a).add(new V().fromBufferAttribute(norm,b)).normalize();
     for(const l of [a,b])norm.setXYZ(l,d.x,d.y,d.z)
    }
   }
   return add(mesh,m,to)
  }
  // Cubic interpolation along successive tooling sections. Width and depth
  // can be different above and below each panel's shoulder line.
  function interp(rows,u){
   const t=u*(rows.length-1),j=Math.min(rows.length-2,t|0),a=rows[Math.max(0,j-1)],b=rows[j],c=rows[j+1],d=rows[Math.min(rows.length-1,j+2)],v=t-j;
   return b.map((x,i)=>x+.5*v*(c[i]-a[i]+v*(2*a[i]-5*x+4*c[i]-d[i]+v*(3*(x-c[i])+d[i]-a[i]))))
  }
  function loft(to,m,rows,power=.78,res=18){
   const sections=rows.map(([z,y,w,h,dx=0,lower=h])=>[z,y,w,h,dx,lower]);
   const nn=(rows.length-1)*(simple?2:3);
   const table=Array.from({length:nn+1},(_,i)=>interp(sections,i/nn));
   const shape=a=>Math.sign(a)*Math.pow(abs(a),power);
   return patch(to,m,res,nn,(u,v,i,j)=>{
    const [z,y,w,h,x,l]=table[j],a=TAU*u,c=cos(a);
    return [x+shape(sin(a))*w,y+shape(c)*(c<0?l:h),z,2*u,v*2]
   },true,true)
  }
  // A ribbon between two sculpted curves, with optional convex crown.
  function skin(to,m,s,A,B,bulge=0,n=12,k=4){
   const pts=Array.from({length:n+1},(_,i)=>[interp(A,i/n),interp(B,i/n)]);
   return patch(to,m,n,k,(u,v,i)=>{
    const [a,b]=pts[i];return [s*(mix(a[0],b[0],v)+bulge*sin(PI*v)),mix(a[1],b[1],v),mix(a[2],b[2],v)]
   },s>0)
  }
  const mirror=(pts,s)=>pts.map(([x,y,z])=>[x*s,y,z]);
  const panel=(to,m,s,outline,x,thick=.015,bevel=.006)=>{
   const path=new THREE.Shape(outline.map(([z,y])=>new THREE.Vector2(-z,y)));
   const geo=new THREE.ExtrudeGeometry(path,{depth:thick,bevelSegments:simple?1:2,bevelSize:bevel,bevelThickness:bevel,curveSegments:6});
   return add(geo.translate(0,0,-thick/2).rotateY(PI/2),m,to,x*s)
  };
  const tyreZ=[.893+wb,-.858-wb],tyreR=[.369,.387],base=.031;
  for(const [i,z] of tyreZ.entries()){
   const front=i===0,r=tyreR[i],w=front?.081:.123;
   const pv=group(root,0,r+base,z),sp=group(pv);
   pv.name=front?'Front fork':'Rear axle';sp.name='Wheel';wh.push({pv,sp,r,f:front});
   const tireProfile=[[.68,-.74],[.697,-.92],[.75,-1],[.824,-.992],[.892,-.89],[.96,-.59],[.991,-.28],[1,0],[.991,.28],[.96,.59],[.892,.89],[.824,.992],[.75,1],[.697,.92],[.68,.74],[.68,-.74]];
   patch(sp,tread,steps,tireProfile.length-1,(u,v,k,j)=>{
    const [rad,dx]=tireProfile[j],a=TAU*u;return [w*dx,r*rad*cos(a),r*rad*sin(a),u,.5+.5*dx]
   },false,true);
   cylinder(sp,alloy,0,0,0,.056,2*w+.039,22);
   add(new THREE.CylinderGeometry(r*.691,r*.691,w*1.47,steps,1,true).rotateZ(PI/2),rim,sp);
   const spokes=[5,10,5,16][b.spokes];
   for(let j=0;j<spokes;j++){
    const a=j*TAU/spokes,split=b.spokes===2;
    for(let k=0;k<(split?2:1);k++){
     const a1=a+(split?(k?-.234:.234):.126);
     const path=[[.04,a,.016,.041],[.093,a+.03,.012,.032],[.16,mix(a,a1,.59),.011,.026],[r*.676,a1,.013,.031]];
     const zz=(b.spokes===0?1.32:b.spokes===3?.61:.91);
     patch(sp,rim,8,6,(u,v)=>{
      const [rad,t,d,x]=interp(path,v),l=d*zz*Math.sign(sin(TAU*u))*sqrt(abs(sin(TAU*u)));
      return [x*cos(TAU*u),rad*cos(t)-l*sin(t),rad*sin(t)+l*cos(t)]
     },false,true)
    }
   }
   for(const s of [-1,1]){
    hoop(sp,rim,s*w*.788,0,0,r*.683,.011);
    hoop(sp,alloy,s*w*.838,0,0,r*.699,.003);
    if(!simple)hoop(sp,tread,s*w*.995,0,0,r*.846,.0019);
    const markGeo=new THREE.PlaneGeometry(2*r,2*r).rotateY(s*PI/2);
    add(markGeo,lettering,sp,s*(w+.001));
    const x=s*(front?.079:.109),rt=front?.184:.136;
    if(front||s===1){
     add(new THREE.PlaneGeometry(rt*2,rt*2).rotateY(s*PI/2),rotors,sp,x);
     hoop(sp,steel,x,0,0,rt*.702,.005);
     for(let j=0;j<6;j++){
      const a=j*TAU/6;
      strut(sp,block,[x,.033*cos(a),.033*sin(a)],[x,rt*.736*cos(a+.25),rt*.736*sin(a+.25)],.024,.014,6);
      cylinder(sp,bronze,x,rt*.716*cos(a+.25),rt*.716*sin(a+.25),.009,.015,8)
     }
     const caliper=dot(pv,brake,x,rt*.34,-rt*.84,.039,.074,.033);caliper.rotation.x=.39;
     for(const h of [-1,1])cylinder(pv,alloy,x+s*.034,rt*.34+h*.029,-rt*.84+h*.012,.009,.017,8)
    }
    if(front){
     strut(pv,steel,[s*.127,.003,0],[s*.128,.395,-.15],.022);
     strut(pv,fork,[s*.128,.281,-.107],[s*.128,.844,-.318],.034,.031,16);
     for(const h of [.28,.31,.63,.82])strut(pv,block,[s*.128,h,-.377*h],[s*.128,h+.018,-.377*h-.007],.036);
     strut(pv,alloy,[s*.13,-.039,.014],[s*.13,.102,-.039],.044,.032,12);
     tube(pv,dark,[[s*.106,.06,-.121],[s*.164,.212,-.172],[s*.158,.45,-.213],[s*.156,.785,-.366]],.006);
     panel(pv,zx?carbon:paint,s,[[-.201,.28],[-.097,.19],[-.014,.09],[-.038,.24],[.061,.332],[-.026,.36]],.106,.012,.006);
    }
    cylinder(pv,alloy,s*(front?.144:.174),0,0,.042,.025);
    cylinder(pv,steel,s*(front?.156:.189),0,0,.027,.018,8);
    cylinder(pv,dark,s*(front?.167:.201),0,0,.016,.009)
   }
   const mud=front?(zx?carbon:paint):carbon;
   patch(pv,mud,front?18:14,10,(u,v)=>{
    const a=front?mix(-.98,.75,u):mix(-.15,1.18,u),k=2*v-1,rr=r+.04-.059*k*k;
    return [k*(w+.023)*(.98-.23*u**6),rr*cos(a),rr*sin(a),u*2,v]
   })
  }
  // The pivot sits ahead of the rear axle. The chain runs to the gearbox
  // output shaft on the opposite side from the pipe.
  const rear=tyreZ[1],rearH=tyreR[1]+base;
  const wheel=wh[1].sp;
  cylinder(wheel,block,-.142,0,0,.128,.018,32);
  hoop(wheel,bronze,-.146,0,0,.124,.008,40);
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   cylinder(wheel,steel,-.152,cos(a)*.086,sin(a)*.086,.009,.011,6)
  }
  for(const h of [-1,1]){
   const path=[[-.151,rearH+h*.126,rear],[-.151,.535+h*.077,-.24]];
   strut(body,bronze,...path,.009,.009,6);
   if(!simple)for(let i=0;i<28;i++)cylinder(body,alloy,-.156,mix(path[0][1],path[1][1],i/28),mix(rear,-.24,i/28),.0068,.013,6)
  }
  cylinder(body,alloy,0,.533,-.21,.096,.375,24);
  const suspension=[];
  for(let j=0;j<=86;j++){
   const t=j/86; suspension.push([cos(t*TAU*8)*.041,.52+t*.333,-.45+t*.203+sin(t*TAU*8)*.041])
  }
  strut(body,alloy,[0,.496,-.476],[0,.88,-.22],.031);
  tube(body,accent,suspension,.009,78);
  const trellis=naked?accent:zx?carbon:alloy;
  for(const s of [-1,1]){
   const groupSide=group(body);
   panel(groupSide,block,s,[[rear-.039,.394],[rear-.036,.45],[-.52,.562],[-.293,.653],[-.16,.613],[-.179,.486],[-.456,.409]],.168,.041,.008);
   panel(groupSide,alloy,s,[[rear+.026,.418],[-.436,.47],[-.23,.56],[-.448,.529]],.193,.006,.003);
   panel(groupSide,carbon,s,[[-.318,.628],[-.21,.429],[-.124,.475],[.094,.888],[-.081,.875]],.189,.026);
   for(const [y,z,r] of [[.547,-.216,.036],[rearH,rear,.03],[.577,-.292,.012],[.657,-.213,.013]]){
    cylinder(groupSide,steel,s*.205,y,z,r,.017,16);
    cylinder(groupSide,block,s*.215,y,z,r*.64,.021,8)
   }
   for(const [a,c,h] of [[[.152,.562,-.207],[.163,.963,.427],.036],[[.154,.62,-.225],[.118,.957,-.697],.024],[[.117,.963,-.7],[.173,.858,-.14],.022],[[.166,.823,-.123],[.135,1.042,.417],.039]]){
    strut(groupSide,trellis,...mirror([a,c],s),h)
   }
   for(let j=0;j<3;j++){
    const z=-.182+j*.188;
    strut(groupSide,trellis,[s*.17,.83+j*.067,z],[s*.165,.69+.121*j,z+.16],.019)
   }
   // Rearsets and the peg support under the arch of the boot.
   panel(groupSide,steel,s,[[-.378,.515],[-.177,.43],[-.183,.569],[-.224,.642]],.213,.019);
   cylinder(groupSide,alloy,s*.268,.51,-.344,.022,.127);
   cylinder(groupSide,steel,s*.328,.51,-.344,.024,.016);
   strut(groupSide,steel,[s*.236,.475,-.211],[s*.27,.492,-.155],.009)
  }
  // Stacked cylinder banks, ribbed clutch case, starter covers and radiator.
  loft(body,block,[[-.298,.604,.089,.081],[-.213,.598,.185,.172],[.074,.581,.204,.221],[.317,.619,.141,.168],[.36,.63,.093,.113]],.58);
  for(const s of [-1,1]){
   const depth=s<0?.177:.202;
   for(const [r,l,x,m] of [[.137,.065,depth-.023,block],[.126,.019,depth+.014,alloy],[.104,.028,depth+.019,bronze],[.081,.027,depth+.024,block],[.067,.007,depth+.04,alloy]]){
    cylinder(body,m,s*x,.568,-.04,r,l,26)
   }
   for(let j=0;j<10;j++)cylinder(body,steel,s*(depth+.029),.568+.115*cos(j*PI/5),-.04+.115*sin(j*PI/5),.007,.015,6);
   cylinder(body,block,s*.186,.64,.163,.094,.058,20);
   cylinder(body,alloy,s*.213,.64,.163,.081,.02,24);
   cylinder(body,dark,s*.227,.64,.163,.054,.009,24)
  }
  for(const dir of [-1,1]){
   for(let j=0;j<7;j++){
    const m=box(body,j===6?alloy:block,0,.705+j*.029,.041+dir*(.121+j*.014),.383,.018,.153);
    m.rotation.x=dir*.43
   }
   for(const s of [-1,1]){
    const x=s*(dir>0?.141:.047);
    tube(body,bronze,[[x,.679,.243],[x,.618,.391],[x,.464,.371],[x,.331,.259],[x*.7,.286,-.134],[.136,.331,-.35]],.027,14,8)
   }
  }
  box(body,block,0,.807,.417,.425,.293,.058).rotation.x=.32;
  for(let j=0;j<14;j++)box(body,alloy,0,.68+j*.019,.415+j*.0065,.406,.006,.027);
  // Brushed exhaust with a rolled lip and a recessed dark bore.
  const outlets=[];
  for(const s of zx||rr?[-1,1]:[1]){
   const z=gp?-.669:corse?-.764:naked?-.79:-.925,y=gp?.44:naked?.643:rr?.634:.565;
   const x=s*(zx?.256:.245);
   tube(body,bronze,[[.11,.29,-.221],[s*.204,.287,-.335],[x,.365,-.478],[x,y-.077,z+.129]],.044,13,10);
   const end=new V(x,y,z),start=new V(s*.211,.312,-.412);
   const pos=t=>start.clone().lerp(end,t).toArray();
   strut(body,gp||zx?carbon:alloy,pos(.13),pos(.915),.071,.091,18);
   for(const t of [.14,.31,.78,.91])strut(body,steel,pos(t),pos(t+.031),.074+t*.019,.074+t*.019,16);
   strut(body,trim,pos(.944),pos(1),.092,.076,18);
   strut(body,steel,pos(.993),pos(1.02),.067,.067,20);
   strut(body,hole,pos(1.021),pos(1.027),.056,.055,20);
   outlets.push(new V(...pos(1.04)))
  }

  // The tank, side cheeks, rear cowl and cushion have independent sections.
  const tankH=gp?1.222:naked?1.255:1.237,tankW=naked?.229:rr?.227:.211;
  loft(body,paint,[[-.325,.956,.062,.034],[-.272,.994,.128,.071],[-.157,1.04,.169,.096],[-.012,1.086,tankW*.96,.131],[.135,1.084,tankW,tankH-1.084],[.264,1.074,tankW*.91,.14],[.382,1.045,.142,.095],[.434,1.011,.058,.047]],.84,28);
  for(const [y,r,m] of [[tankH,.058,dark],[tankH+.004,.049,steel],[tankH+.007,.037,alloy]])add(new THREE.CylinderGeometry(r,r,.007,24),m,body,0,y,.138);
  loft(body,carbon,[[-.824,.996,.063,.019],[-.644,.943,.149,.068],[-.427,.883,.162,.084],[-.221,.804,.161,.131],[.015,.827,.151,.145],[.329,.899,.159,.105],[.39,.938,.073,.051]],.65);
  loft(body,dark,[[-.757,1.065,.063,.019],[-.65,1.031,.159,.042],[-.531,.986,.163,.044],[-.377,.959,.147,.031],[-.27,.968,.111,.037],[-.207,1.012,.097,.024]],.78,24);
  const tipWidth=gp?.083:naked?.141:rr?.145:.113;
  loft(body,zx?carbon:paint,[[tip-.008,tipY,.038,.009],[tip+.026,tipY,tipWidth,.042],[tip+.156,tipY-.013,.171,.076],[-.659,1.028,.184,.086],[-.576,.951,.171,.061],[-.4,.923,.146,.041],[-.192,.842,.109,.023]],.7,22);
  loft(body,zx?paint:carbon,[[tip+.006,tipY-.032,tipWidth*.94,.021],[tip+.106,tipY-.055,.151,.042],[-.64,.948,.167,.052],[-.415,.858,.128,.021]],.69);
  if(!gp)loft(body,dark,[[tip+.046,tipY+.045,.068,.009],[tip+.125,tipY+.059,.124,.023],[-.716,1.103,.149,.033],[-.649,1.08,.129,.026]],.76);
  for(const s of [-1,1]){
   const a=[s*.014,tipY-.013,tip-.014],c=[s*tipWidth,tipY+.024,tip-.01];
   const row=[a,[s*tipWidth*.75,tipY+.002,tip-.021],c,[s*(tipWidth+.037),tipY+.012,tip+.057]];
   tube(body,dark,row,.024,10);tube(body,tail,row.map(([x,y,z])=>[x,y,z-.016]),.012,10);
   if(rr||zx||corse)tube(body,tail,[[s*.037,tipY-.035,tip-.016],[s*tipWidth*.8,tipY-.018,tip-.029],[s*tipWidth,tipY+.005,tip-.02]],.006);
   const A=[[tipWidth,tipY+.014,tip+.02],[.179,tipY-.011,tip+.18],[.182,1.041,-.664],[.163,.937,-.534]];
   skin(body,accent,s,A,A.map(([x,y,z],j)=>[x+.002,y-(j===1?.027:.009),z]),.002,14,2);
   if(!gp){
    strut(body,dark,[s*.048,tipY-.041,tip+.061],[s*.093,tipY-.134,tip-.038],.011);
    strut(body,trim,[s*.062,tipY-.115,tip-.029],[s*.181,tipY-.111,tip-.043],.009);
    dot(body,block,s*.18,tipY-.11,tip-.045,.041,.013,.017)
   }
  }
  if(!gp){
   const badge=mat(0xffffff,.49,.09,{map:plates[id]});
   box(body,block,0,tipY-.16,tip-.041,.202,.082,.015).rotation.x=.29;
   add(new THREE.PlaneGeometry(.189,.069).rotateY(PI),badge,body,0,tipY-.159,tip-.052).rotation.x=.29
  }
  // Clear-coated decals follow the panel curvature instead of hovering over it.
  const print=(key,word,smallText,number=false)=>{
   const logo=texture(key,512,160,(x,w,h)=>{
    x.fillStyle=gp?'#18191c':'#f6f6f5';x.textAlign='center';
    x.font='italic 1000 '+(number?146:97)+'px sans-serif';
    x.fillText(word,w/2,number?131:103,493);
    if(!number){x.font='bold 26px sans-serif';x.fillText(smallText,w/2,143,455)}
   });
   return mat(0xffffff,.28,.26,{map:logo,alphaTest:.43,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  };
  const wordmark=print('tank'+id,id===0?'CORSE':id===2?'STREET':'X I O N',['V4     /     SPORT','APEX       R R','SERIES     /     V','FACTORY   RACING','ZX    CARBON'][id]);
  const number=print('num'+id,code,'',true);
  function sticker(to,m,s,x,y,z,w,h,turn=0,yaw=0){
   const o=add(new THREE.PlaneGeometry(w,h),m,to,s*x,y,z);
   o.rotation.set(0,s*(PI/2+yaw),turn*s,'YXZ');o.castShadow=false;return o
  }
  const bellyLower=b.kit===2?.218:.253;
  if(!naked||b.kit){
   loft(body,trim,[[-.513,.305,.061,.018],[-.398,.323,.171,.047],[-.068,.363,.226,.363-bellyLower],[.25,.387,.221,.387-bellyLower],[.416,.409,.183,.089],[.47,.467,.076,.029]],.59,20);
  }
  for(const s of [-1,1]){
   const A=[[.137,1.002,-.228],[.196,1.022,-.063],[tankW+.002,1.071,.127],[.193,1.098,.251],[.13,1.098,.403]];
   const B=[[.152,.932,-.2],[.194,.917,-.041],[.225,.962,.138],[.229,1.015,.293],[.159,1.024,.41]];
   skin(body,zx?carbon:trim,s,B,A,.009);
   skin(body,accent,s,A,A.map(([x,y,z])=>[x+.001,y+.009,z]),.002,14,2);
   if(naked){
    sticker(body,wordmark,s,.236,1.115,.103,.162,.052,.065);
    if(b.graphics)for(let j=0;j<[0,2,1,3][b.graphics];j++){
     const p=[[.254,.878,.262],[.267,.95,.325],[.256,1.036,.392]].map(([x,y,z])=>[x,y,z+.046*j-.057]);
     skin(body,accent,s,p,p.map(([x,y,z])=>[x+.002,y,z+(b.graphics===2?.059:.023)]),.002)
    }
   }
   if(!naked||b.kit){
    const A=[[.162,.286,-.412],[.216,.268,-.151],[.227,.262,.169],[.217,.325,.343],[.184,.449,.451]];
    const B=[[.162,.322,-.396],[.231,.444,-.126],[.254,.526,.119],[.247,.59,.273],[.195,.586,.444]];
    skin(body,naked||zx?carbon:paint,s,A,B,.014);
    if(b.kit){
     const p=A.map(([x,y,z])=>[x+.038,y-.014,z-.024]);
     skin(body,carbon,s,A,p,.007);
     if(b.kit===2)skin(body,accent,s,p,p.map(([x,y,z])=>[x,y+.024,z]),.002)
    }
    const aa=[[.185,.322,-.346],[.234,.311,-.08],[.243,.326,.177],[.235,.392,.318]];
    skin(body,accent,s,aa,aa.map(([x,y,z],j)=>[x+.001,y+(j===2?.042:.012),z]),.004,12,2)
   }
   if(naked){
    const lower=[[.175,.916,.014],[.231,.853,.232],[.247,.856,.362],[.206,.902,.49]];
    const upper=[[.171,.992,.068],[.215,1.073,.265],[.249,1.054,.417],[.166,.992,.537]];
    skin(body,paint,s,lower,upper,.025);
    tube(body,trim,mirror(lower,s),.014);
    panel(body,carbon,s,[[.287,.675],[.384,.776],[.458,.916],[.388,.919],[.294,.824]],.216);
    for(let j=0;j<3;j++)strut(body,accent,[s*.234,.771+j*.04,.339],[s*.234,.769+j*.04,.381+j*.021],.005);
    continue
   }
   // Continuous side fairing with a deep, rear-facing cutout.
   const baseLine=[[.229,.421,-.132],[.252,.444,.044],[.257,.463,.173],[.245,.476,.294],[.205,.482,.426],[.191,.519,.45]];
   const kine=[[.214,.765,-.079],[.263,.86,.09],[.288,.888,.217],[.307,.948,.359],[.32,.979,.546],[.284,.962,.722]];
   skin(body,trim,s,baseLine,kine,.012,16,5);
   const lo=[[.222,.394,-.092],[.247,.426,.065],[.268,.441,.22],[.254,.469,.342],[.208,.527,.445],[.221,.698,.515],[.26,.853,.618],[.284,.933,.78]];
   const hi=[[.215,.416,-.1],[.27,.506,.04],[.3,.614,.205],[.328,.782,.308],[.344,.901,.402],[.34,.958,.521],[.323,.998,.65],[.298,1.074,.776]];
   skin(body,zx?carbon:paint,s,lo,hi,.017,24,7);
   const above=[[.178,.752,-.121],[.26,.78,.029],[.295,.813,.154],[.323,.857,.311],[.349,.873,.45],[.338,.889,.6],[.302,.885,.742]];
   const upper=[[.184,.826,-.112],[.231,.95,.045],[.263,.975,.167],[.295,1.023,.329],[.317,1.066,.472],[.31,1.108,.586],[.293,1.137,.752]];
   skin(body,zx?carbon:paint,s,above,upper,.03,22,6);
   const ductA=[[.292,.78,.063],[.318,.758,.183],[.337,.798,.302],[.347,.856,.434],[.345,.876,.519]];
   const ductB=[[.298,.79,.094],[.312,.825,.183],[.345,.859,.31],[.356,.88,.434],[.344,.878,.518]];
   skin(body,hole,s,ductA,ductB,.007,17,5);
   skin(body,zx||gp?accent:carbon,s,ductB,ductB.map(([x,y,z],i)=>[x+.004,y+(i===2?.029:.009),z]),.002,17,3);
   const blade=[[.244,.472,-.063],[.275,.536,.109],[.307,.644,.217],[.33,.747,.32],[.346,.822,.448],[.34,.851,.551]];
   skin(body,rr||zx?accent:paint,s,blade,blade.map(([x,y,z],j)=>[x+.007,y+(j===2?.069:.014),z-.013]),.007,15);
   const fin=rr?3:zx?2:gp?1:2;
   for(let i=0;i<fin;i++){
    const a=.034*i;
    const edge=[[.293,.659+a,.135],[.327,.709+a,.254],[.341,.779+a,.369]];
    skin(body,rr?accent:carbon,s,edge,edge.map(([x,y,z])=>[x+.007,y+.012,z]),.004,10,2)
   }
   for(const [x,y,z] of [[.337,.927,.311],[.326,.924,.716],[.271,.482,.224]])cylinder(body,alloy,s*x,y,z,.0075,.01,9);
   sticker(body,wordmark,s,.368,.977,.486,.2,.066,.065,.018);
   sticker(body,number,s,.282,.443,.185,.178,.063,.053,-.05);
   if(b.graphics){
    for(let k=0;k<[0,2,1,3][b.graphics];k++){
     const line=[[.347,.892,.231],[.335,.962,.284],[.303,1.018,.35]].map(([x,y,z])=>[x+.002,y,z+k*.044-(b.graphics===3?.11:0)]);
     skin(body,accent,s,line,line.map(([x,y,z])=>[x+.003,y,z+(b.graphics===2?.074:.022)]),.003,8,2)
    }
   }
  }

  // A separate front mask per family. The street bike has an annular lamp
  // and exposed yokes, the others have recessed intakes under a brow.
  const cowlingW=gp?.345:rr?.332:zx?.289:.307,tipH=gp?1.024:rr?1.045:zx?1.117:1.061;
  if(!naked){
   loft(body,zx?carbon:paint,[[.43,1.004,.119,.053],[.559,1.028,.256,.094],[.739,1.057,cowlingW,.117],[.887,1.062,cowlingW*.9,.121],[nose-.108,tipH+.007,.22,.082],[nose-.046,tipH,.153,.044],[nose,tipH-.002,.033,.009]],.79,26);
   loft(body,trim,[[.401,.814,.09,.021],[.568,.867,.222,.066],[.724,.921,.287,.084],[.865,.955,.252,.079],[nose-.126,tipH-.068,.191,.045],[nose-.017,tipH-.027,.012,.004]],.72);
   for(const s of [-1,1]){
    const A=[[.293,.853,.565],[cowlingW,.893,.713],[.279,.919,.867],[.202,tipH-.074,nose-.098],[.048,tipH-.011,nose]];
    const B=[[.296,1.049,.566],[cowlingW+.011,1.136,.723],[.294,1.139,.873],[.229,tipH+.036,nose-.115],[.046,tipH+.014,nose]];
    skin(body,zx?carbon:paint,s,A,B,.026,16,7);
    const brow=[[cowlingW+.019,1.113,.746],[.314,1.087,.859],[.246,tipH+.014,nose-.089],[.131,tipH-.011,nose-.012],[.044,tipH-.014,nose+.002]];
    const cut=brow.map(([x,y,z],j)=>[x+.004,y-[.007,.056,.086,.059,.027][j],z+.002]);
    skin(body,hole,s,cut,brow,.013,16);
    const drl=brow.map(([x,y,z],j)=>[x+.012,y-(j===1?.018:.012),z+.007]);
    tube(body,led,mirror(drl,s),gp?.006:.009,15,7);
    if(!gp)for(let i=0;i<(rr?2:1);i++){
     const x=.17+i*.046;
     dot(body,alloy,s*x,tipH-.044,nose-.023-i*.027,.029,.025,.024);
     dot(body,led,s*x,tipH-.041,nose-.009-i*.027,.022,.016,.016)
    }
    const bevel=[[.298,.914,.765],[.283,.956,.893],[.173,tipH-.077,nose-.041],[.042,tipH-.043,nose+.002]];
    skin(body,rr||zx?accent:paint,s,bevel,cut,.009,13);
    const ridge=[[.19,1.136,.621],[.209,1.162,.793],[.164,tipH+.087,nose-.17],[.089,tipH+.044,nose-.064],[.015,tipH+.009,nose]];
    skin(body,gp?trim:accent,s,ridge,ridge.map(([x,y,z],j)=>[x+(j===2?.035:.008),y-.011,z]),.004)
   }
   if(gp||rr){
    const decal=add(new THREE.PlaneGeometry(.165,.083),number,body,0,1.183,nose-.158);
    decal.rotation.x=-1.21
   }
  }else{
   const pod=group(body,0,1.044,.818);pod.rotation.x=-.118;
   for(const [m,z,r,l] of [[block,-.025,.169,.168],[alloy,.047,.166,.041],[hole,.071,.148,.042],[steel,.086,.094,.022],[led,.099,.079,.011]]){
    add(new THREE.CylinderGeometry(r,r,l,36).rotateX(PI/2),m,pod,0,0,z)
   }
   add(new THREE.TorusGeometry(.129,.011,8,44),led,pod,0,0,.104);
   box(pod,trim,0,0,.115,.284,.019,.023);
   for(const s of [-1,1])strut(body,alloy,[s*.139,.964,.65],[s*.143,1.042,.815],.025)
  }
  const screen=group(body,0,naked?1.168:1.119,naked?.89:.988);
  const screenWidth=naked?.16:rr?.217:.192;
  const bubble=(u,v)=>{
   const k=u*2-1,f=1-k*k;
   return [screenWidth*k*(1-.17*v),shieldH*(v*(.52+.48*f)+.097*f),-(naked?.168:.438)*v-.179*k*k*(1-.51*v)+.034*sin(PI*v)]
  };
  patch(screen,glass,22,12,bubble);
  tube(screen,trim,Array.from({length:19},(_,j)=>bubble(j/18,1)),.004,18);
  for(const s of [-1,1]){
   tube(screen,zx?carbon:trim,Array.from({length:8},(_,j)=>bubble(s<0?0:1,j/7)),.012,9);
   // Two-element airfoils with their pivots at the fairing rather than the origin.
   const wing=group(body,s*(naked?.204:.273),naked?.889:.907,naked?.444:.808);
   wings.push(wing);
   for(let k=0;k<(gp||zx?2:1);k++){
    const l=k*.076;
    const a=[[.001,-.016-l,-.199],[.099,-.021-l,-.138],[.16,-.036-l,.022],[.17,-.012-l,.104]];
    const c=[[.001,.004-l,.152],[.096,.01-l,.13],[.156,-.017-l,.115],[.172,-.005-l,.105]];
    skin(wing,trim,s,a,c,.007);tube(wing,trim,mirror(c,s),.008,9);
    strut(wing,carbon,[s*.159,-.032-l,.011],[s*.173,.038-l,.107],.011,.008)
   }
   if(!gp){
    tube(body,block,mirror([[.186,1.11,.717],[.271,1.227,.666],[.42,1.275,.587]],s),.015);
    loft(body,trim,[[.545,1.274,.083,.032,s*.453],[.562,1.277,.105,.042,s*.453],[.599,1.279,.093,.043,s*.451],[.624,1.273,.036,.016,s*.445]],.78,14);
    dot(body,steel,s*.454,1.275,.544,.081,.031,.007)
   }
  }
  const sw=group(root,0,1.24,.34);
  const barMount=[0,1.169,.558];
  strut(body,block,[0,.908,.417],barMount,.071);
  strut(body,alloy,[-.161,1.221,.582],[.161,1.221,.582],.044);
  const cluster=group(body,0,1.299,.576);cluster.rotation.x=.445;
  box(cluster,dark,0,0,0,.27,.101,.044);
  strut(body,block,[0,1.217,.607],[0,1.288,.633],.032);
  for(const s of [-1,1]){
   tube(cluster,trim,mirror([[.133,-.036,.002],[.136,.036,0],[.125,.047,-.005],[.102,.052,-.008],[0,.052,-.008]],s),.009);
   for(let j=0;j<2;j++)dot(cluster,steel,s*.128,j?.04:-.04,-.024,.0035,.0035,.002,7)
  }
  const display=add(new THREE.PlaneGeometry(.248,.076).rotateY(PI),new THREE.MeshBasicMaterial({map:dashReadout,toneMapped:false}),cluster,0,0,-.023);
  display.castShadow=false;
  for(const s of [-1,1]){
   for(const [r,y,m] of [[.041,1.244,alloy],[.032,1.242+.014,fork],[.019,1.263,steel]]){
    add(new THREE.CylinderGeometry(r,r,.019,12),m,body,s*.128,y,.568)
   }
   strut(sw,alloy,[s*.103,-.02,.217],[s*.244,.002,.029],.021);
   cylinder(sw,dark,s*.303,0,0,.026,.177,18);
   cylinder(sw,block,s*.226,0,0,.043,.056,14);
   cylinder(sw,alloy,s*.397,0,0,.025,.026,14);
   cylinder(sw,dark,s*.409,0,0,.018,.012);
   box(sw,brake,s*.215,.022,-.033,.025,.019,.02);
   tube(sw,steel,mirror([[.206,.013,.043],[.237,.025,.099],[.362,.006,.076],[.395,.001,.048]],s),.009);
   dot(sw,steel,s*.395,.001,.048,.014,.015,.014,8);
   tube(sw,dark,mirror([[.211,.009,.005],[.206,.026,.135],[.109,.039,.177],[.041,-.008,.181]],s),.007);
   if(s===1){
    add(new THREE.CylinderGeometry(.029,.027,.047,14),bronze,sw,.196,.057,.089);
    add(new THREE.CylinderGeometry(.031,.031,.012,14),dark,sw,.196,.085,.089)
   }
  }
  // Leathers. The hip stays planted on the seat while the rider moves his
  // shoulders into the turn. Both elbows and gloves follow the moving grips.
  const chest=group(driver,0,1.08,-.398),jacket=group(chest,0,-1.08,.398);
  jacket.add(head);
  const white=mat(0xe5e7ea,.49,.11);
  loft(jacket,suit,[[-.586,1.083,.048,.046],[-.534,1.088,.154,.093],[-.418,1.108,.181,.129],[-.336,1.152,.154,.129],[-.223,1.216,.159,.134],[-.122,1.289,.19,.157],[-.025,1.335,.212,.143],[.052,1.365,.165,.096],[.104,1.385,.072,.049]],.91,20);
  loft(jacket,dark,[[-.355,1.237,.041,.021],[-.24,1.313,.093,.059],[-.13,1.392,.104,.078],[-.064,1.412,.094,.061],[.015,1.41,.069,.025]],.92,14);
  const logo=mat(0xffffff,.49,.1,{map:texture('leathers',512,128,(x,w,h)=>{
   x.fillStyle='white';x.font='italic 1000 125px sans-serif';x.textAlign='center';x.fillText('X I O N',256,110,500)
  }),alphaTest:.5});
  const tag=add(new THREE.PlaneGeometry(.171,.042).rotateY(PI),logo,jacket,0,1.38,-.233);tag.rotation.x=.935;
  strut(head,dark,[0,1.341,-.007],[0,1.49,.143],.117,.101,16);
  fullFace(head,0,1.526,.191,1,helmet,visor,dark,white);
  const forearms=[],zAxis=new V(0,0,1);
  const lid=group(head,0,1.526,.191);
  // Split crown striping and rear diffuser, following the helmet curvature.
  for(const s of [-1,1]){
   const crown=[[.031,.092,.105],[.026,.124,.08],[.021,.148,.032],[.02,.155,-.021],[.028,.145,-.075],[.041,.112,-.126],[.042,.087,-.151]];
   skin(lid,dark,s,crown,crown.map(([x,y,z])=>[x+.028,y-.008,z+(z<-.08?.011:0)]),.001,16,3);
   const flash=[[.141,-.062,.066],[.153,-.039,-.018],[.13,-.01,-.097],[.081,.02,-.151],[.019,.037,-.172]];
   skin(lid,dark,s,flash,flash.map(([x,y,z],i)=>[x+.001,y-(i===1?.024:.011),z]),.002);
   dot(lid,trim,s*.09,-.115,.135,.025,.013,.015,8);
   tube(lid,dark,mirror([[.113,.048,-.119],[.08,.047,-.163],[.043,.045,-.179],[0,.045,-.182]],s),.006);
  }
  function limb(to,m,a,b,rows){
   const dir=b.clone().sub(a),len=dir.length();
   const obj=loft(to,m,rows.map(([t,r,h=r])=>[len*t,0,r,h]),.92,simple?8:12);
   obj.position.copy(a);obj.quaternion.setFromUnitVectors(zAxis,dir.normalize());return obj
  }
  for(const s of [-1,1]){
   // Back, shoulder caps, spine protectors and stretch panels.
   const seam=[[.119,1.167,-.48],[.132,1.222,-.326],[.138,1.308,-.189],[.164,1.389,-.094],[.185,1.418,-.035],[.19,1.391,.043]];
   tube(jacket,seat,mirror(seam,s),.017,13);
   tube(jacket,white,mirror(seam.map(([x,y,z])=>[x-.023,y+.012,z]),s),.0045,13);
   tube(head,seat,mirror([[.047,1.482,.034],[.11,1.517,.071],[.147,1.544,.121]],s),.008,9);
   const shoulder=new V(s*.178,1.353,.003),elbow=new V(s*.317,1.112,.126);
   limb(jacket,suit,shoulder,elbow,[[-.245,.034],[-.145,.083],[.053,.104],[.36,.087],[.68,.076],[.92,.066],[1.061,.052],[1.151,.017]]);
   dot(jacket,seat,s*.209,1.357,.006,.089,.089,.108);
   dot(jacket,carbon,s*.245,1.375,.009,.062,.063,.084);
   dot(jacket,alloy,s*.268,1.39,.003,.041,.04,.06);
   limb(jacket,seat,shoulder,elbow,[[.356,.087],[.37,.09],[.494,.085],[.508,.082]]);
   limb(jacket,white,shoulder,elbow,[[.536,.081],[.55,.084],[.584,.082],[.6,.078]]);
   dot(jacket,carbon,s*.336,1.113,.117,.059,.065,.072);
   const fore=group(driver,...elbow.toArray()),glove=group(driver);
   const grip=bikeGrip(s),length=grip.distanceTo(elbow);
   forearms.push({fore,glove,s,grip,elbow,length,aim:new V()});
   const base=new V(),end=new V(0,0,length);
   limb(fore,suit,base,end,[[-.177,.049],[.063,.071],[.28,.077],[.56,.058],[.89,.042]]);
   limb(fore,seat,base,end,[[.347,.069],[.369,.076],[.474,.067],[.487,.06]]);
   limb(fore,dark,base,end,[[.504,.067],[.542,.069],[.744,.054],[.866,.048]]);
   limb(fore,white,base,end,[[.57,.067],[.613,.066]]);
   dot(glove,dark,0,.014,-.009,.065,.047,.066);
   dot(glove,seat,0,.043,-.013,.058,.026,.041);
   for(let k=0;k<4;k++){
    const x=s*(k-1.5)*.026;
    dot(glove,dark,x,.007,.032,.016,.042-k*.002,.024,8);
    dot(glove,carbon,x,.055,.009,.014,.014,.019,8)
   }
   dot(glove,dark,-s*.048,-.015,-.022,.021,.027,.041,9);
   const hip=new V(s*.096,1.093,-.42),knee=new V(s*.289,.861,-.009),foot=new V(s*.286,.598,-.345);
   limb(driver,suit,hip,knee,[[-.179,.025],[-.114,.095],[.051,.135,.122],[.27,.132],[.56,.111],[.82,.097],[.984,.088],[1.109,.057],[1.15,.012]]);
   limb(driver,suit,knee,foot,[[-.083,.062],[.072,.085],[.268,.091],[.552,.077],[.868,.061],[1.076,.054]]);
   tube(driver,seat,mirror([[.143,1.159,-.504],[.224,1.12,-.382],[.289,1.026,-.256],[.342,.935,-.107],[.358,.881,-.05]],s),.021,14);
   dot(driver,seat,s*.323,.866,-.005,.069,.085,.095);
   dot(driver,carbon,s*.367,.853,.004,.033,.066,.07);
   dot(driver,dark,s*.386,.846,.012,.022,.049,.051);
   limb(driver,dark,knee,foot,[[.276,.093],[.345,.095],[.635,.077],[.917,.072],[1.094,.064]]);
   limb(driver,seat,knee,foot,[[.332,.096],[.388,.096],[.405,.091]]);
   limb(driver,white,knee,foot,[[.452,.089],[.493,.087]]);
   loft(driver,dark,[[-.454,.589,.033,.021,s*.287],[-.411,.592,.069,.065,s*.287],[-.331,.593,.072,.086,s*.286],[-.261,.572,.063,.052,s*.287],[-.175,.562,.066,.044,s*.285],[-.132,.556,.034,.027,s*.284]],.76,12);
   loft(driver,trim,[[-.458,.538,.051,.011,s*.287],[-.386,.531,.073,.02,s*.286],[-.308,.532,.069,.013,s*.287],[-.186,.514,.069,.019,s*.284],[-.128,.528,.043,.014,s*.284]],.6,10);
   dot(driver,seat,s*.345,.603,-.344,.023,.044,.049);
   dot(driver,carbon,s*.359,.603,-.344,.016,.031,.036)
  }
  function animate(c){
   const yaw=c?.m.originalCrew?0:wh[0].pv.rotation.y;
   sw.rotation.y=yaw;
   chest.rotation.z=Math.max(-.135,Math.min(.135,(c?.roll||0)*.25));
   head.rotation.z=-chest.rotation.z*.48;
   head.rotation.y=yaw*.42;
   head.position.set(0,1.526,.191).applyQuaternion(head.quaternion).negate();head.position.y+=1.526;head.position.z+=.191;
   for(const {fore,glove,s,grip,elbow,length,aim} of forearms){
    glove.position.set(grip.x*cos(yaw),grip.y,grip.z-grip.x*sin(yaw));glove.rotation.y=yaw;
    fore.position.copy(elbow).sub(chest.position).applyQuaternion(chest.quaternion).add(chest.position);
    aim.subVectors(glove.position,fore.position);
    fore.scale.z=aim.length()/length;fore.quaternion.setFromUnitVectors(zAxis,aim.normalize())
   }
  }
  animate();
  return {g:root,driver,head,sw,wh,tail,crewAccent:seat,outlets,animate,parts:{paint,accent,trim,rim,brake,glass,helmet,suit,seat,fork,visor,led,wings,screen}}
 }
 return {make,config}
})();
