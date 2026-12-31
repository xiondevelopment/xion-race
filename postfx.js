/* Bloom, grading, ambient occlusion and wet road reflections for three.js r128. Add ?fx=0 to the URL to turn off. */
window.XionFX={install(THREE,R,mobile=false){
 if(/[?&]fx=0/.test(location.search)||!R.capabilities.isWebGL2)return;
 const draw=R.render.bind(R),size=new THREE.Vector2();
 const target=(w,h,Type=THREE.WebGLRenderTarget)=>{const t=new Type(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat});t.texture.generateMipmaps=false;return t};
 const full=target(1,1,mobile?THREE.WebGLRenderTarget:THREE.WebGLMultisampleRenderTarget);if(!mobile)full.samples=4;full.texture.encoding=THREE.sRGBEncoding;
 const mips=[2,4,8].map(d=>({d,a:target(1,1),b:target(1,1)}));
 mips.forEach(m=>{m.a.depthBuffer=m.b.depthBuffer=false});
 const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));scene.add(quad);
 const mat=(uniforms,body)=>new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 v;'+body});
 // Resolve against the original MSAA depth. Free Roam uses one occlusion
 // and reflection sample grid per render pixel, including after a resize.
 const useAO=!mobile&&!/[?&]ao=0/.test(location.search);
 R.roadReflections=useAO;
 const occlusion=target(1,1);
 occlusion.depthBuffer=false;
 if(useAO)full.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
 const ao=mat({sceneColor:{value:full.texture},camProj:{value:new THREE.Matrix4()},zMap:{value:full.depthTexture},pixel:{value:new THREE.Vector2()},
   inverseProjection:{value:new THREE.Matrix4()},focal:{value:1}},
 `uniform sampler2D zMap,sceneColor;uniform mat4 camProj;
 uniform mat4 inverseProjection;
 uniform vec2 pixel;
 uniform float focal;
 vec3 viewPos(vec2 uv){
  float d=texture2D(zMap,uv).r;
  vec4 p=inverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);
  return p.xyz/p.w;
 }
 vec3 tangent(vec3 p,vec2 uv,vec2 offset){
  vec3 a=viewPos(uv+offset)-p,b=p-viewPos(uv-offset);
  return abs(a.z)<abs(b.z)?a:b;
 }
 // Reuse the depth buffer for reflections. Trace only on roadway pixels.
 vec2 projectUV(vec3 p){
  vec4 q=camProj*vec4(p,1.);
  return q.xy*(.5/q.w)+.5;
 }
 vec3 roadReflection(vec3 p,vec3 n){
  vec3 ray=reflect(normalize(p),n);
  if(ray.z>-.05)return vec3(0.);
  vec2 uv=projectUV(p+ray*260.);
  float start=.035,end=.13;
  for(int i=0;i<TRACE_STEPS;i++){
   vec3 q=p+ray*end;
   vec2 probe=projectUV(q);
   if(any(greaterThan(abs(probe-.5),vec2(.499))))break;
   if(q.z<viewPos(probe).z-.018){
    for(int j=0;j<REFINE_STEPS;j++){
     float t=(start+end)*.5;
     vec3 m=p+ray*t;
     if(m.z<viewPos(projectUV(m)).z)end=t;else start=t;
    }
    uv=projectUV(p+ray*end);break;
   }
   start=end;end=end*TRACE_GROWTH+.043;
  }
  float fade=1.-smoothstep(.44,.502,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec2 dist=vec2(.52,1.84)*pixel;
  vec3 reflected=texture2D(sceneColor,uv).rgb*.5+
   (texture2D(sceneColor,uv-dist).rgb+texture2D(sceneColor,uv+dist).rgb)*.25;
  float fresnel=pow(1.-clamp(dot(-normalize(p),n),0.,1.),3.);
  return reflected*fade*(.51+.49*fresnel)*(1.-smoothstep(47.,86.,-p.z));
 }
 void main(){
  // Anchor the whole kernel at one pixel centre. Independently rounding
  // neighbouring taps can give a zero tangent at reduced resolution.
  vec2 centre=(floor(v/pixel)+.5)*pixel;
  vec3 p=viewPos(centre);
  if(p.z < -88.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec3 g=cross(tangent(p,centre,vec2(pixel.x,0.)),tangent(p,centre,vec2(0.,pixel.y)));
  vec3 n=g*inversesqrt(max(dot(g,g),1.e-18));
  float radius=clamp(-p.z*.037,.35,1.45);
  float stride=clamp(radius*focal/(-p.z),3.,44.);
  vec2 dir=vec2(.84,.543);
  float occ=0.;
  for(int i=0;i<AO_TAPS;i++){
   vec2 tap=floor(dir*stride*((float(i)+.8)/float(AO_TAPS))+.5);
   vec3 d=viewPos(centre+tap*pixel)-p;
   float r2=dot(d,d);
   float facing=max(0.,(dot(d,n)-.011)*inversesqrt(max(r2,.0001))-.085);
   occ+=facing*max(0.,1.-r2/(radius*radius));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float vis=1.-min(.38,occ*(1.92/float(AO_TAPS)))*(1.-smoothstep(54.,88.,-p.z));
  vec3 bounce=vec3(0.);
  if(texture2D(sceneColor,centre).a<.93)bounce=roadReflection(p,n);
  gl_FragColor=vec4(bounce,vis);
 }`);
 const bright=mat({t:{value:null}},'uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float peak=max(c.r,max(c.g,c.b));float mask=max(smoothstep(.81,.995,l),smoothstep(.77,.993,peak)*smoothstep(.22,.65,peak-l));gl_FragColor=vec4(c*mask,1.);}');
 const blur=mat({t:{value:null},s:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+s*1.385).rgb+texture2D(t,v-s*1.385).rgb)*.316;c+=(texture2D(t,v+s*3.231).rgb+texture2D(t,v-s*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
 const grade=mat({texel:{value:new THREE.Vector2()},cityLook:{value:false},sunDisc:{value:new THREE.Vector3()},aoMap:{value:occlusion.texture},useAO:{value:useAO},t:{value:null},a:{value:mips[0].a.texture},b:{value:mips[1].a.texture},c:{value:mips[2].a.texture},style:{value:new THREE.Vector4()},strength:{value:1},speed:{value:0}},
 `uniform sampler2D t,a,b,c,aoMap;uniform bool useAO,cityLook;uniform vec3 sunDisc;uniform vec2 texel;uniform vec4 style;uniform float strength,speed;void main(){
  vec4 base=texture2D(t,v);
  vec3 col=base.rgb;
  if(cityLook){
   // Resolve fine foliage and subpixel cables along the local edge.
   vec3 lum=vec3(.25,.64,.11);
   float p=dot(col,lum);
   float l=dot(texture2D(t,v-vec2(texel.x,0.)).rgb,lum);
   float r=dot(texture2D(t,v+vec2(texel.x,0.)).rgb,lum);
   float u=dot(texture2D(t,v+vec2(0.,texel.y)).rgb,lum);
   float d=dot(texture2D(t,v-vec2(0.,texel.y)).rgb,lum);
   float spread=max(p,max(max(l,r),max(u,d)))-min(p,min(min(l,r),min(u,d)));
   if(spread>.085){
    vec2 tangent=vec2(u-d,l-r);
    tangent=texel*.74*tangent/(.028+length(tangent));
    vec3 pair=.5*(texture2D(t,v+tangent).rgb+texture2D(t,v-tangent).rgb);
    col=mix(col,pair,.61*smoothstep(.085,.37,spread));
   }else{
    // Lift low-contrast weave and road grain without outlining silhouettes.
    float detail=p-.25*(l+r+u+d);
    col+=clamp(detail,-.031,.031)*.38*smoothstep(.019,.09,p);
   }
  }
  if(useAO){
   vec4 lighting=texture2D(aoMap,v);
   float water=max(0.,.94-base.a);
   col=(col*(1.-.29*water)+lighting.rgb*water)*pow(max(.001,lighting.a),cityLook?1.18:1.);
  }
  vec2 delta=v-.5;
  float amount=smoothstep(.22,.64,length(delta))*speed;
  if(amount>.002){
   vec2 stepV=amount*delta*.012;
   vec3 streak=(texture2D(t,v-stepV).rgb+texture2D(t,v-stepV*2.).rgb+texture2D(t,v-stepV*3.).rgb)/3.;
   col=mix(col,streak,amount*.28);
  }
  vec3 glow=texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.3+texture2D(c,v).rgb*.25;
  col=1.-(1.-col)*(1.-glow*strength);
  float l=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(l),col,style.x);
  col+=vec3(.012,.017,.023)*(1.-smoothstep(.025,.37,l));
  col=mix(col,col*col*(3.-2.*col),style.y);
  col*=mix(vec3(1.-style.z,1.0,1.+style.z),vec3(1.+style.w,1.0,1.-style.w),smoothstep(.1,.8,l));
  if(cityLook){
   // Scatter the existing bloom towards the projected sun. A building
   // covering the disc also extinguishes the glow behind it.
   if(sunDisc.z>.0){
    vec2 ray=sunDisc.xy-v;
    float falloff=max(0.,1.-1.74*length(ray*vec2(texel.y/texel.x,1.)));
    if(falloff>0.){
     vec3 shaft=vec3(0.);
     vec3 source=texture2D(c,sunDisc.xy).rgb;
     for(int j=1;j<=7;j++)shaft+=texture2D(b,v+ray*(float(j)*.125)).rgb;
     float power=smoothstep(.12,.71,dot(source,vec3(.27,.59,.14)))*sunDisc.z;
     col+=(1.-col)*(shaft*.022+source*.075)*falloff*power*vec3(1.,.91,.78);
    }
   }
   // Retain blue skylight in the shadows and warm specular highlights.
   float y=dot(col,vec3(.2126,.7152,.0722));
   vec3 ink=mix(vec3(.945,.986,1.035),vec3(1.045,1.008,.953),smoothstep(.11,.83,y));
   float chroma=max(max(col.r,col.g),col.b)-min(min(col.r,col.g),col.b);
   col=mix(vec3(y),col,.926-.126*smoothstep(.17,.68,chroma))*ink;
   col+=vec3(.006,.011,.018)*(1.-smoothstep(.01,.39,y));
   col+=(y-.42)*(.126*(1.-smoothstep(.59,1.,y))*smoothstep(.02,.36,y));
   col+=vec3(.006,.007,.009)*(1.-smoothstep(.05,.29,y));
   vec3 high=max(vec3(0.),col-.78);
   col=clamp(col-high+high/(1.+high*.93),0.,1.);
   col+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)*.005;
  }
  vec2 d=v-.5;col*=1.-dot(d,d)*.24;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
 const query=new URLSearchParams(location.search);
 const map=query.get('map')||(query.get('mode')==='chill'?'aurora':'sunset');
 const looks={aurora:[1.075,.17,.058,.014,.84],sunset:[.95,.17,.045,.039,.43],metro:[.93,.20,.053,.018,.67],alpine:[.93,.12,.025,.013,.33],coast:[.95,.12,.022,.013,.38],desert:[.90,.18,.018,.045,.43],fortress:[.87,.18,.04,.023,.45]};
 // Keep the existing grade URL, cycling key and programmatic controls.
 looks.asphalt=[1.17,.31,.052,.037,.59];
 looks.neutral=[1,.035,0,0,.16];
 const NAMES=Object.keys(looks);
 let cur=map;
 const apply=name=>{
  if(!NAMES.includes(name))return;
  const look=looks[name];cur=name;
  grade.uniforms.style.value.set(...look.slice(0,4));grade.uniforms.strength.value=look[4];
 };
 const preset=new URLSearchParams(location.search).get('grade');
 apply(NAMES.includes(preset)?preset:NAMES.includes(map)?map:'sunset');
 window.XionFX.grade=apply;window.XionFX.grades=NAMES;
 addEventListener('keydown',event=>{
  if(event.code!=='BracketRight'||event.repeat||event.target.matches?.('input,textarea,[contenteditable]'))return;
  apply(NAMES[(NAMES.indexOf(cur)+1)%NAMES.length]);
  const label=document.getElementById('xionGrade')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'xionGrade'}));
  label.style.cssText='position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:30;background:#101a29dd;color:#fff;border:1px solid #9bb5c877;border-radius:8px;padding:8px 16px;font:700 13px sans-serif;letter-spacing:2px;pointer-events:none';
  label.textContent='COLOR GRADE  /  '+cur.toUpperCase();clearTimeout(label._t);
  label._t=setTimeout(()=>label.style.display='none',1600)
 });
 const pass=(m,out)=>{quad.material=m;R.setRenderTarget(out);draw(scene,cam)};
 const solar=new THREE.Vector3(),previous=new THREE.Vector3(),still=matchMedia('(prefers-reduced-motion: reduce)');
 let W=0,H=0,last=0,worldPass;
 // Compile the two kernels separately so the extra rays never run in racing modes.
 function sizeTargets(w,h,world){
  if(worldPass!==world){
   worldPass=world;
   ao.defines=world?{AO_TAPS:18,TRACE_STEPS:28,REFINE_STEPS:6,TRACE_GROWTH:1.245}:
                    {AO_TAPS:12,TRACE_STEPS:19,REFINE_STEPS:4,TRACE_GROWTH:1.389};
   ao.needsUpdate=true
  }
  if(useAO){
   occlusion.setSize(world?w:Math.ceil(w/2),world?h:Math.ceil(h/2));
   ao.uniforms.pixel.value.set(1/w,1/h)
  }
  if(w===W&&h===H)return;
  W=w;H=h;full.setSize(W,H);
  for(const m of mips){
   const x=Math.max(1,Math.ceil(w/m.d)),y=Math.max(1,Math.ceil(h/m.d));
   m.a.setSize(x,y);m.b.setSize(x,y)
  }
 }
 R.render=(S,C)=>{
  if(R.getRenderTarget()!==null)return draw(S,C);

  R.getDrawingBufferSize(size);
  const world=!!R.freeRoamUltra;
  if(size.x!==W||size.y!==H||world!==worldPass)sizeTargets(size.x,size.y,world);
  grade.uniforms.texel.value.set(1/W,1/H);
  grade.uniforms.cityLook.value=!!S.userData?.xionCity;
  R.setRenderTarget(full);draw(S,C);
  const disc=grade.uniforms.sunDisc.value,dir=S.userData?.citySun;
  disc.z=0;
  if(dir&&!mobile){
   solar.copy(dir).transformDirection(C.matrixWorldInverse);
   if(solar.z<-.25){
    solar.applyMatrix4(C.projectionMatrix);
    const fade=1.-Math.max(Math.abs(solar.x),Math.abs(solar.y));
    if(fade>0)disc.set(.5+.5*solar.x,.5+.5*solar.y,Math.min(1,fade*6))
   }
  }
  if(useAO){
   ao.uniforms.camProj.value.copy(C.projectionMatrix);
   ao.uniforms.inverseProjection.value.copy(C.projectionMatrixInverse);
   ao.uniforms.focal.value=C.projectionMatrix.elements[5]*H*.5;
   pass(ao,occlusion)
  }
  let src=full.texture;
  mips.forEach((m,i)=>{
   const first=i?blur:bright;first.uniforms.t.value=src;if(i)first.uniforms.s.value.set(0,0);pass(first,m.a);
   blur.uniforms.t.value=m.a.texture;blur.uniforms.s.value.set(1/m.a.width,0);pass(blur,m.b);
   blur.uniforms.t.value=m.b.texture;blur.uniforms.s.value.set(0,1/m.a.height);pass(blur,m.a);
   src=m.a.texture});
  const now=performance.now(),dt=Math.max(.001,(now-last)*.001),rate=previous.distanceTo(C.position)/dt;
  const moving=rate>180||mobile||still.matches?0:Math.min(1,Math.max(0,(rate-32)/65));
  grade.uniforms.speed.value+=(moving-grade.uniforms.speed.value)*(1.-Math.exp(-dt*8));
  last=now;previous.copy(C.position);
  grade.uniforms.t.value=full.texture;pass(grade,null);
 };
}};
