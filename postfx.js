/* Bloom, color grading and a warm bounce light for three.js r128. Add ?fx=0 to the URL to turn off. */
window.XionFX={install(THREE,R,map){
 if(/[?&]fx=0/.test(location.search)||!R.capabilities.isWebGL2)return;
 const draw=R.render.bind(R),size=new THREE.Vector2(),lit=new WeakSet();
 const target=(w,h,Type=THREE.WebGLRenderTarget)=>{const t=new Type(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat});t.texture.generateMipmaps=false;return t};
 const full=target(1,1,THREE.WebGLMultisampleRenderTarget);full.texture.encoding=THREE.sRGBEncoding;
 const mips=[2,4,8].map(d=>({d,a:target(1,1),b:target(1,1)}));
 mips.forEach(m=>{m.a.depthBuffer=m.b.depthBuffer=false});
 const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));scene.add(quad);
 const mat=(uniforms,body)=>new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 v;'+body});
 const bright=mat({t:{value:null}},'uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.82,1.,l),1.);}');
 const blur=mat({t:{value:null},s:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+s*1.385).rgb+texture2D(t,v-s*1.385).rgb)*.316;c+=(texture2D(t,v+s*3.231).rgb+texture2D(t,v-s*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
 // Display-referred grade: lift/gamma/gain, S-curve contrast, vibrance, split toning, edge fringing, vignette and grain.
 const V=(r,g,b)=>new THREE.Vector3(r,g,b);
 const PRESETS={
  sunset:{exp:1.04,con:1.14,sat:1.2,lift:V(.012,.004,.02),gain:V(1.07,1,.9),sh:V(.1,.2,.38),hi:V(1,.7,.4),split:.16,vig:.42,grain:.025,ca:.0016,bloom:.85},
  alpine:{exp:1.03,con:1.1,sat:1.08,lift:V(.004,.01,.024),gain:V(.97,1,1.06),sh:V(.14,.3,.55),hi:V(.9,.95,1),split:.14,vig:.34,grain:.02,ca:.0012,bloom:.7},
  coast:{exp:1.05,con:1.13,sat:1.24,lift:V(0,.012,.02),gain:V(1.05,1.01,.94),sh:V(.0,.4,.5),hi:V(1,.72,.45),split:.2,vig:.36,grain:.02,ca:.0014,bloom:.8},
  desert:{exp:1.04,con:1.12,sat:1.14,lift:V(.016,.004,.012),gain:V(1.09,.98,.84),sh:V(.3,.12,.34),hi:V(1,.68,.32),split:.18,vig:.4,grain:.025,ca:.0014,bloom:.8},
  metro:{exp:1.08,con:1.2,sat:1.26,lift:V(.014,.008,.03),gain:V(.98,1,1.06),sh:V(.14,.12,.55),hi:V(.25,.9,1),split:.24,vig:.46,grain:.03,ca:.002,bloom:1.15},
  fortress:{exp:1.02,con:1.16,sat:.96,lift:V(.01,.01,.016),gain:V(1.05,1,.92),sh:V(.05,.3,.38),hi:V(1,.72,.45),split:.17,vig:.48,grain:.035,ca:.0014,bloom:.8},
  asphalt:{exp:1.1,con:1.3,sat:1.42,lift:V(0,.01,.03),gain:V(1.05,1,1.03),sh:V(0,.4,.7),hi:V(1,.62,.28),split:.32,vig:.5,grain:.012,ca:.0022,bloom:1.5,streak:.55},
  neutral:{exp:1,con:1.05,sat:1.04,lift:V(0,0,0),gain:V(1,1,1),sh:V(.2,.3,.5),hi:V(1,.9,.8),split:.04,vig:.28,grain:.012,ca:0,bloom:.8}
 };
 const NAMES=Object.keys(PRESETS),q=/[?&]grade=(\w+)/.exec(location.search);
 let cur=q&&PRESETS[q[1]]?q[1]:'asphalt';
 const U={t:{value:null},a:{value:mips[0].a.texture},b:{value:mips[1].a.texture},c:{value:mips[2].a.texture},T:{value:0},exp:{value:1},con:{value:1},sat:{value:1},lift:{value:V(0,0,0)},gain:{value:V(1,1,1)},sh:{value:V(0,0,0)},hi:{value:V(1,1,1)},split:{value:0},vig:{value:0},grain:{value:0},ca:{value:0},bloom:{value:.8},streak:{value:.2},rb:{value:0}};
 const apply=n=>{cur=n;const p=Object.assign({streak:.2},PRESETS[n]);for(const k in p)if(U[k])U[k].value.copy?U[k].value.copy(p[k]):U[k].value=p[k]};apply(cur);
 const grade=mat(U,`uniform sampler2D t,a,b,c;uniform float T,exp,con,sat,split,vig,grain,ca,bloom,streak,rb;uniform vec3 lift,gain,sh,hi;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+T)*43758.5453);}
  void main(){
   vec2 d=v-.5;float r2=dot(d,d);
   vec3 col=vec3(texture2D(t,clamp(v+d*ca*r2*5.,.002,.998)).r,texture2D(t,v).g,texture2D(t,clamp(v-d*ca*r2*5.,.002,.998)).b);
   float edge=smoothstep(.08,.6,length(d))*rb;
   if(edge>.001){vec3 acc=col;for(int i=1;i<8;i++){acc+=texture2D(t,clamp(v-d*edge*float(i)*.06,.002,.998)).rgb;}col=acc/8.;}
   vec3 glow=texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.3+texture2D(c,v).rgb*.25;
   vec3 st=vec3(0.);for(int i=-6;i<=6;i++){float o=float(i)*.018;st+=texture2D(c,clamp(v+vec2(o,0.),.002,.998)).rgb*(1.-abs(float(i))/7.);}
   glow+=st*vec3(.35,.6,1.)*streak*.22;
   col=1.-(1.-col)*(1.-glow*bloom);
   col*=exp;
   col=pow(max(col*gain+lift*(1.-col),0.),vec3(.96));
   col=mix(col,col*col*(3.-2.*col),clamp((con-1.)*3.,0.,1.));
   col=(col-.5)*(1.+(con-1.)*.55)+.5;
   float l=dot(col,vec3(.2126,.7152,.0722));
   float mx=max(col.r,max(col.g,col.b)),mn=min(col.r,min(col.g,col.b));
   float vib=1.+(sat-1.)*(1.-(mx-mn))*.6;
   col=mix(vec3(l),col,sat*.55+vib*.45);
   col=mix(col,col*(.7+sh*.9),split*(1.-smoothstep(.0,.5,l)));
   col=mix(col,col*(.75+hi*.5),split*smoothstep(.45,1.,l));
   col*=1.-r2*vig;
   col+=(h(v*vec2(1920.,1080.))-.5)*grain;
   gl_FragColor=vec4(max(col,0.),1.);}`);
 const pass=(m,out)=>{quad.material=m;R.setRenderTarget(out);draw(scene,cam)};
 let W=0,H=0,lastT=performance.now();const lastP=new THREE.Vector3();
 R.render=(S,C)=>{
  if(R.getRenderTarget()!==null)return draw(S,C);
  if(!lit.has(S)){lit.add(S);S.add(new THREE.HemisphereLight(0x000000,0x9a7350,.45))}
  R.getDrawingBufferSize(size);
  if(size.x!==W||size.y!==H){W=size.x;H=size.y;full.setSize(W,H);mips.forEach(m=>{const w=Math.max(1,W/m.d|0),h=Math.max(1,H/m.d|0);m.a.setSize(w,h);m.b.setSize(w,h)})}
  R.setRenderTarget(full);draw(S,C);
  let src=full.texture;
  mips.forEach((m,i)=>{
   const first=i?blur:bright;first.uniforms.t.value=src;if(i)first.uniforms.s.value.set(0,0);pass(first,m.a);
   blur.uniforms.t.value=m.a.texture;blur.uniforms.s.value.set(1/m.a.width,0);pass(blur,m.b);
   blur.uniforms.t.value=m.b.texture;blur.uniforms.s.value.set(0,1/m.a.height);pass(blur,m.a);
   src=m.a.texture});
  const dt=Math.max(.001,(performance.now()-lastT)/1000);lastT=performance.now();const sp=C.position.distanceTo(lastP)/dt;lastP.copy(C.position);U.rb.value+=((sp<250?Math.max(0,Math.min(1,(sp-28)/70)):0)*.55-U.rb.value)*.12;
  U.t.value=full.texture;U.T.value=performance.now()%1000/1000;pass(grade,null);
 };
 addEventListener('keydown',e=>{if(e.code!=='BracketRight')return;apply(NAMES[(NAMES.indexOf(cur)+1)%NAMES.length]);const n=document.getElementById('xionGrade')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'xionGrade'}));n.style.cssText='position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:30;background:#101a29dd;color:#fff;border:1px solid #9bb5c877;border-radius:8px;padding:8px 16px;font:700 13px sans-serif;letter-spacing:2px;pointer-events:none';n.textContent='COLOR GRADE: '+cur.toUpperCase();clearTimeout(n._t);n._t=setTimeout(()=>n.style.display='none',1600)});
 window.XionFX.grade=apply;window.XionFX.grades=NAMES;
}};
