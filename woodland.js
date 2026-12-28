// Trees share the same eight silhouettes in the 3D models and the distant atlas.
function createWoodland({scene, camera, map, phone, ultra, low, route, normals, shortcutDistance,
                         stands, towers, buildings, rocks, seed, canvas, reducedMotion}){
 const rng=seed(179137), point=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
 const desert=map==='desert', coast=map==='coast', city=map==='metro'||map==='aurora';
 const variants={
  aurora:[0,1,2,5,5,5],sunset:[0,0,1,1,2,2,3],metro:[0,2,2,2,5],coast:[0,1,5,5,5,5],
  desert:[6,6,6,5],alpine:[0,3,3,3,4,4,4],fortress:[0,1,2,3,3,4,4]
 }[map];
 const heights=[[9,15],[9,14],[10,17],[12,21],[11,18],[9,16],[5,9],[1.1,3.6]];
 const trees=[],buckets=Array.from({length:8},()=>[]);
 const zones=buildings.concat(rocks);
 for(const t of towers)zones.push({pos:t.g.position,radius:4});
 for(let j=0;j<8;j++){
  const k=Math.floor(j*route.length/8);
  zones.push({pos:route[k].clone().addScaledVector(normals[k],j%2?19:-19),radius:8});
 }
 for(let j=0;j<route.length;j+=12)for(const s of [-1,1])
  zones.push({pos:route[j].clone().addScaledVector(normals[j],s*16.5),radius:2.4});
 const grandstands=stands.map(g=>({pos:g.position,c:Math.cos(g.rotation.y),s:Math.sin(g.rotation.y)}));
 // Test whole crowns before planting. A tree cannot lose just its trunk to a grandstand.
 function space(x,z,r){
  if(map==='aurora'&&x>267-r||coast&&x>(phone?248:293)-r||shortcutDistance(x,z)<15+r)return false;
  for(const p of route){
   const dx=p.x-x,dz=p.z-z;
   if(dx*dx+dz*dz<(Math.min(20,15.7+p.y*.5)+r)**2)return false;
  }
  for(const {pos,c,s} of grandstands){
   const dx=x-pos.x,dz=z-pos.z,lz=s*dx+c*dz;
   if(Math.abs(c*dx-s*dz)<16.4+r&&lz>-1.5-r&&lz<12+r)return false;
  }
  for(const {pos,radius} of zones)if((x-pos.x)**2+(z-pos.z)**2<(radius+r)**2)return false;
  for(const t of trees)if((x-t.x)**2+(z-t.z)**2<(.74*(r+t.r))**2)return false;
  return true
 }
 function plant(x,z,id){
  const [lo,hi]=heights[id],h=lo+rng()*(hi-lo),width=.77+rng()*.49;
  const r=h*width*[.32,.35,.21,.18,.16,.23,.5,.49][id];
  if(!space(x,z,r))return false;
  const warm=.48+.31*Math.sin(x*.028+z*.019)+.43*(rng()-.5),light=.81+.43*rng();
  const tint=new THREE.Color(.78+.53*warm,1.01-.12*warm,.76+.28*rng()).multiplyScalar(light);
  if(!desert&&!coast&&id<3&&Math.sin(x*.071)*Math.sin(z*.051)>.73)
   tint.multiply(new THREE.Color(1.49,.94,.66));
  if(desert)tint.multiply(new THREE.Color(1.2,.96,.71));
  const t={x,z,h,r,width,tint,angle:rng()*6.283,detail:false};
  trees.push(t);buckets[id].push(t);return true
 }
 const count=(desert?105:city?530:map==='alpine'?1740:1220)*(low?.32:phone?ultra?.74:.51:1);
 for(let attempt=0;attempt<count*10&&trees.length<count;attempt++){
  const k=Math.floor(rng()*route.length),side=rng()<.5?-1:1;
  const id=variants[Math.floor(rng()*variants.length)];
  const offset=20+Math.pow(rng(),2.3)*118;
  point.copy(route[k]).addScaledVector(normals[k],side*offset);
  const x=point.x+rng()*9-4.5,z=point.z+rng()*9-4.5;
  if(!plant(x,z,id))continue;
  for(let j=0;j<3&&trees.length<count&&!city;j++){
   const a=rng()*6.283,d=6+rng()*12;
   plant(x+Math.cos(a)*d,z+Math.sin(a)*d,j===1?variants[Math.floor(rng()*variants.length)]:id)
  }
 }
 const shrubs=(desert?135:city?240:510)*(low?.28:phone?.48:1);
 for(let j=0;j<shrubs*4&&buckets[7].length<shrubs;j++){
  const k=Math.floor(rng()*route.length);
  point.copy(route[k]).addScaledVector(normals[k],(rng()<.5?1:-1)*(17+rng()*20));
  plant(point.x+rng()*6-3,point.z+rng()*6-3,7)
 }
 const batches=[],dummy=new THREE.Object3D();
 function instances(geo,mat,n,name){
  const mesh=new THREE.InstancedMesh(geo,mat,n);
  mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // Allocate colour before the first shader compilation.
  if(n)mesh.setColorAt(0,new THREE.Color());
  mesh.count=0;
  scene.add(mesh);return mesh
 }
 const contact=canvas(96,96,(ctx,w)=>{
  const g=ctx.createRadialGradient(48,48,0,48,48,47);
  g.addColorStop(0,'rgba(5,7,3,.87)');g.addColorStop(.16,'rgba(5,7,3,.51)');
  g.addColorStop(.53,'rgba(8,11,5,.23)');g.addColorStop(1,'rgba(8,11,5,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,w);
 });
 const shade=instances(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),trees.length,'Root occlusion');
 // The shadow texture has no per-instance tints.
 shade.instanceColor=null;
 for(const t of trees){
  dummy.position.set(t.x,.022,t.z);dummy.scale.set(t.r*3.1,1,t.r*2.9);dummy.updateMatrix();
  shade.setMatrixAt(shade.count++,dummy.matrix)
 }
 const wind={value:0},textureLoader=new THREE.TextureLoader();
 let dirty=true;
 const missing=e=>console.warn('Vegetation asset unavailable',e);
 const atlas=textureLoader.load('./scenery/treeline.webp',()=>{dirty=true},undefined,missing);
 atlas.encoding=THREE.sRGBEncoding;
 const distanceMat=new THREE.MeshLambertMaterial({color:0x828681,map:atlas,side:THREE.DoubleSide,alphaTest:.34});
 for(const [id,list] of buckets.entries()){
  if(!list.length)continue;
  const geo=new THREE.PlaneGeometry(1.56,1.04).translate(0,.50,0);
  const {uv,normal}=geo.attributes;
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,(id%4+.006+uv.getX(i)*.988)/4,(1-Math.floor(id/4)+.006+uv.getY(i)*.988)/2);
   normal.setXYZ(i,0,1,0)
  }
  batches.push({id,list,far:instances(geo,distanceMat,list.length,'Treeline '+id),near:null});
 }
 const atlasReady=textureLoader.loadAsync('./scenery/boughs.webp');
 const modelReady=THREE.GLTFLoader?new THREE.GLTFLoader().loadAsync('./scenery/woodland.glb'):Promise.reject(new Error("GLTF loader unavailable"));
 Promise.all([atlasReady,modelReady]).then(([map,model])=>{
  map.encoding=THREE.sRGBEncoding;map.flipY=false;map.anisotropy=phone?1:4;
  const material=new THREE.MeshStandardMaterial({map,vertexColors:true,alphaTest:.39,
   side:THREE.DoubleSide,roughness:.91,envMapIntensity:.68});
  const depth=new THREE.MeshDepthMaterial({map,alphaTest:.41,side:THREE.DoubleSide,depthPacking:THREE.RGBADepthPacking});
  // Use the same wind deformation in the shadow pass. Bend leaf tips only.
  const animate=shader=>{
   shader.uniforms.windTime=wind;
   shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float leaf = step(0.5, max(uv.x,uv.y));
    float tip = 1.0-fract(uv.y*2.0);
    float phase = dot(instanceMatrix[3].xz,vec2(.22,.14)) + position.y*2.;
    transformed.xz += vec2(.0035,.0016)*leaf*tip*position.y*(sin(phase+windTime*1.5)+.48*sin(phase*3.2+windTime*2.7));`);
  };
  material.onBeforeCompile=shader=>{
   animate(shader);
   shader.uniforms.canopyLight={value:city?.039:map==="fortress"?.055:.12};
   // Leaf normals describe the crown, independent of which side of a twig is visible.
   shader.fragmentShader='uniform float canopyLight;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     // Warm light transmitted through the thin foliage on the far side of a branch.
     vec3 keyDir=mat3(viewMatrix)*normalize(vec3(.6,.38,.8));
     float backlit=max(0.,-dot(normal,keyDir));
     float edgeLight=pow(max(0.,dot(-normalize(vViewPosition),keyDir)),3.);
     if(max(vUv.x,vUv.y)>.5)
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.4,1.,.53)*canopyLight*(.28+backlit+edgeLight*1.65);`)
    .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    if(max(vUv.x,vUv.y)>.5)normal=normalize(vNormal);`);
  };
  depth.onBeforeCompile=animate;
  for(const batch of batches){
   const node=model.scene.getObjectByName('tree'+batch.id);
   if(!node?.isMesh)continue;
   const m=instances(node.geometry,material,batch.list.length,'Woodland '+batch.id);
   m.castShadow=ultra;m.customDepthMaterial=depth;batch.near=m;
  }
  dirty=true
 }).catch(missing);
 const last=new THREE.Vector3(Infinity,0,0);
 function update(t){
  wind.value=reducedMotion?0:t;
  if(!dirty&&last.distanceToSquared(camera.position)<4)return;
  last.copy(camera.position);dirty=false;
  for(const {id,list,near,far} of batches){
   far.count=0;if(near)near.count=0;
   for(const tree of list){
    const {x,z,h,width,tint,angle}=tree;
    const dx=last.x-x,dz=last.z-z,d2=dx*dx+dz*dz;
    const limit=(id===7?(phone?28:48):phone?ultra?79:low?31:54:104)+(tree.detail?10:0);
    tree.detail=!!near&&d2<limit*limit;
    if(d2>(phone?(low?245:370):665)**2)continue;
    if(!tree.detail&&!atlas.image)continue;
    const m=tree.detail?near:far;
    dummy.position.set(x,-.025,z);dummy.rotation.set(0,tree.detail?angle:Math.atan2(dx,dz),0);
    dummy.scale.set(h*width,h,h*width);dummy.updateMatrix();
    m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,tint);
   }
   for(const m of [near,far])if(m){
    m.visible=m.count>0;
    if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
   }
  }
 }
 return {update}
}
