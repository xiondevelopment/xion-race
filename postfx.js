/* Bloom, color grading and depth-based ambient occlusion for three.js r128. Add ?fx=0 to the URL to turn off. */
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
 // Reconstruct view positions from the resolved MSAA depth. Half-resolution AO
 // shares the scene render and skips distant geometry. Phones use contact masks.
 const useAO=!mobile&&!/[?&]ao=0/.test(location.search);
 const occlusion=target(1,1);
 occlusion.depthBuffer=false;
 if(useAO)full.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
 const ao=mat({zMap:{value:full.depthTexture},pixel:{value:new THREE.Vector2()},
   inverseProjection:{value:new THREE.Matrix4()},focal:{value:1}},
 `uniform sampler2D zMap;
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
 void main(){
  // Anchor the whole kernel at one pixel centre. Independently rounding
  // neighbouring taps can give a zero tangent at half resolution.
  vec2 centre=(floor(v/pixel)+.5)*pixel;
  vec3 p=viewPos(centre);
  if(p.z < -88.){gl_FragColor=vec4(1.);return;}
  vec3 g=cross(tangent(p,centre,vec2(pixel.x,0.)),tangent(p,centre,vec2(0.,pixel.y)));
  vec3 n=g*inversesqrt(max(dot(g,g),1.e-18));
  float radius=clamp(-p.z*.037,.35,1.45);
  float stride=clamp(radius*focal/(-p.z),3.,44.);
  vec2 dir=vec2(.84,.543);
  float occ=0.;
  for(int i=0;i<12;i++){
   vec2 tap=floor(dir*stride*((float(i)+.8)/12.)+.5);
   vec3 d=viewPos(centre+tap*pixel)-p;
   float r2=dot(d,d);
   float facing=max(0.,(dot(d,n)-.011)*inversesqrt(max(r2,.0001))-.085);
   occ+=facing*max(0.,1.-r2/(radius*radius));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float vis=1.-min(.38,occ*.16)*(1.-smoothstep(54.,88.,-p.z));
  gl_FragColor=vec4(vec3(vis),1.);
 }`);
 const bright=mat({t:{value:null}},'uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float peak=max(c.r,max(c.g,c.b));float mask=max(smoothstep(.81,.995,l),smoothstep(.77,.993,peak)*smoothstep(.22,.65,peak-l));gl_FragColor=vec4(c*mask,1.);}');
 const blur=mat({t:{value:null},s:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+s*1.385).rgb+texture2D(t,v-s*1.385).rgb)*.316;c+=(texture2D(t,v+s*3.231).rgb+texture2D(t,v-s*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
 const grade=mat({aoMap:{value:occlusion.texture},useAO:{value:useAO},t:{value:null},a:{value:mips[0].a.texture},b:{value:mips[1].a.texture},c:{value:mips[2].a.texture},style:{value:new THREE.Vector4()},strength:{value:1}},
 `uniform sampler2D t,a,b,c,aoMap;uniform bool useAO;uniform vec4 style;uniform float strength;void main(){
  vec3 col=texture2D(t,v).rgb;
  if(useAO)col*=texture2D(aoMap,v).r;
  vec3 glow=texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.3+texture2D(c,v).rgb*.25;
  col=1.-(1.-col)*(1.-glow*strength);
  float l=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(l),col,style.x);
  col+=vec3(.012,.017,.023)*(1.-smoothstep(.025,.37,l));
  col=mix(col,col*col*(3.-2.*col),style.y);
  col*=mix(vec3(1.-style.z,1.0,1.+style.z),vec3(1.+style.w,1.0,1.-style.w),smoothstep(.1,.8,l));
  vec2 d=v-.5;col*=1.-dot(d,d)*.12;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
 const map=new URLSearchParams(location.search).get('map')||'sunset';
 const looks={sunset:[.90,.14,.032,.025,.38],metro:[.93,.20,.053,.018,.67],alpine:[.93,.12,.025,.013,.33],coast:[.95,.12,.022,.013,.38],desert:[.90,.18,.018,.045,.43],fortress:[.87,.18,.04,.023,.45]};
 const look=looks[map]||looks.sunset;grade.uniforms.style.value.set(...look.slice(0,4));grade.uniforms.strength.value=look[4];
 const pass=(m,out)=>{quad.material=m;R.setRenderTarget(out);draw(scene,cam)};
 let W=0,H=0;
 R.render=(S,C)=>{
  if(R.getRenderTarget()!==null)return draw(S,C);

  R.getDrawingBufferSize(size);
  if(size.x!==W||size.y!==H){W=size.x;H=size.y;full.setSize(W,H);if(useAO){occlusion.setSize(Math.ceil(W/2),Math.ceil(H/2));ao.uniforms.pixel.value.set(1/W,1/H)}mips.forEach(m=>{const w=Math.max(1,W/m.d|0),h=Math.max(1,H/m.d|0);m.a.setSize(w,h);m.b.setSize(w,h)})}
  R.setRenderTarget(full);draw(S,C);
  if(useAO){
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
  grade.uniforms.t.value=full.texture;pass(grade,null);
 };
}};
