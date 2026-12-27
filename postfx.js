/* Bloom, color grading and a warm bounce light for three.js r128. Add ?fx=0 to the URL to turn off. */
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
 const bright=mat({t:{value:null}},'uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=dot(c,vec3(.2126,.7152,.0722));float peak=max(c.r,max(c.g,c.b));float mask=smoothstep(.72,.96,max(l,peak*.88));gl_FragColor=vec4(c*mask,1.);}');
 const blur=mat({t:{value:null},s:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+s*1.385).rgb+texture2D(t,v-s*1.385).rgb)*.316;c+=(texture2D(t,v+s*3.231).rgb+texture2D(t,v-s*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
 const grade=mat({t:{value:null},a:{value:mips[0].a.texture},b:{value:mips[1].a.texture},c:{value:mips[2].a.texture},style:{value:new THREE.Vector4()},strength:{value:1}},
 `uniform sampler2D t,a,b,c;uniform vec4 style;uniform float strength;void main(){
  vec3 col=texture2D(t,v).rgb;
  vec3 glow=texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.3+texture2D(c,v).rgb*.25;
  col=1.-(1.-col)*(1.-glow*strength);
  float l=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(l),col,style.x);
  col=mix(col,col*col*(3.-2.*col),style.y);
  col*=mix(vec3(1.-style.z,1.0,1.+style.z),vec3(1.+style.w,1.0,1.-style.w),smoothstep(.1,.8,l));
  vec2 d=v-.5;col*=1.-dot(d,d)*.12;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
 const map=new URLSearchParams(location.search).get('map')||'sunset';
 const looks={sunset:[.94,.20,.035,.045,.48],metro:[.92,.24,.055,.015,.70],alpine:[.96,.14,.018,.012,.36],coast:[.97,.15,.025,.018,.40],desert:[.90,.18,.018,.045,.43],fortress:[.88,.24,.04,.025,.49]};
 const look=looks[map]||looks.sunset;grade.uniforms.style.value.set(...look.slice(0,4));grade.uniforms.strength.value=look[4];
 const pass=(m,out)=>{quad.material=m;R.setRenderTarget(out);draw(scene,cam)};
 let W=0,H=0;
 R.render=(S,C)=>{
  if(R.getRenderTarget()!==null)return draw(S,C);

  R.getDrawingBufferSize(size);
  if(size.x!==W||size.y!==H){W=size.x;H=size.y;full.setSize(W,H);mips.forEach(m=>{const w=Math.max(1,W/m.d|0),h=Math.max(1,H/m.d|0);m.a.setSize(w,h);m.b.setSize(w,h)})}
  R.setRenderTarget(full);draw(S,C);
  let src=full.texture;
  mips.forEach((m,i)=>{
   const first=i?blur:bright;first.uniforms.t.value=src;if(i)first.uniforms.s.value.set(0,0);pass(first,m.a);
   blur.uniforms.t.value=m.a.texture;blur.uniforms.s.value.set(1/m.a.width,0);pass(blur,m.b);
   blur.uniforms.t.value=m.b.texture;blur.uniforms.s.value.set(0,1/m.a.height);pass(blur,m.a);
   src=m.a.texture});
  grade.uniforms.t.value=full.texture;pass(grade,null);
 };
}};
