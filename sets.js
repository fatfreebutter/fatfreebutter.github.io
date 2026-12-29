// Turns a loaded set (sets/out/*.glb) into its final look. Light is already baked, so sets need no lights and cost little.
//   const set = prepare(gltf.scene); scene.add(set.root); each frame: set.tick(seconds)
//   set.at.Spot, set.at.Move_Door ...  every named node | set.cam('Cam_0', camera) puts a camera there | set.tint(0xffc080) recolours the baked light
//   set.wave.value 0..1 switches the endpoint wall on from the middle outwards (office only)
import * as T from './three.js'
export function prepare(root,{instanced=true}={}){
 const at={},u={uTime:{value:0},uWave:{value:1},uSky:{value:new T.Color().fromArray(root.children[0]?.userData.reflect??root.userData.reflect??[.35,.3,.5])}},tinted=[],slides=[],waves=[],base=new T.Color(1,1,1)
 root.traverse(o=>{if(o.userData.reflect)u.uSky.value.fromArray(o.userData.reflect);if(o.name&&!o.isMesh||/^(Move|Spot|Cam|Path)_?/.test(o.name))at[o.name]??=o})
 const seen=new Map()
 const dress=m=>{
  if(seen.has(m))return seen.get(m)
  const k=m.name.split('_')[0];m.toneMapped=false;seen.set(m,m)
  if(['Flat','Gloss','Big'].includes(k)){tinted.push(m);m.side=T.DoubleSide}
  if(k==='Add'||k==='Spark'){m.transparent=true;m.side=m.name==='Add_atmo'?T.BackSide:T.DoubleSide;m.blending=T.AdditiveBlending;m.depthWrite=false;m.fog=false}
  if(m.name==='Add_wave')waves.push(m)
  if(k==='Tex'&&m.transparent)m.depthWrite=false
  if(k==='Slide'){slides.push(m);m.map=m.map.clone();m.map.wrapS=T.RepeatWrapping}
  if(k==='Gloss'||k==='Glass'||/^Add_(beam|atmo)/.test(m.name)){
   if(k!=='Add')m.depthWrite=k==='Gloss'
   m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader='varying vec3 vN,vP;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
     mat3 nm=mat3(modelMatrix);vec4 wp=modelMatrix*vec4(transformed,1.);
     #ifdef USE_INSTANCING
      wp=modelMatrix*instanceMatrix*vec4(transformed,1.);nm=mat3(modelMatrix*instanceMatrix);
     #endif
     vN=nm*normal;vP=wp.xyz;`)
    // A soft studio: a bright panel above, a dim floor and a rim from the sky colour.
    if(k==='Add'){s.fragmentShader='varying vec3 vN,vP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',(m.name==='Add_atmo'?'float q=abs(dot(normalize(vN),normalize(vP-cameraPosition)));outgoingLight*=pow(smoothstep(0.,.42,q),1.6)*1.1;\n':'outgoingLight*=pow(abs(dot(normalize(vN),normalize(vP-cameraPosition))),2.2);\n')+'#include <opaque_fragment>');return}
    s.fragmentShader='uniform vec3 uSky;varying vec3 vN,vP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 N=normalize(vN),W=normalize(vP-cameraPosition);if(dot(N,W)>0.)N=-N;vec3 R=reflect(W,N);
     float F=.05+.95*pow(1.-clamp(-dot(N,W),0.,1.),4.),band=smoothstep(.35,.5,R.y)*(1.-smoothstep(.72,.9,R.y));
     vec3 sheen=uSky*(.35+.65*smoothstep(-.2,.6,R.y))+vec3(1.,.96,.9)*band*.9;
     ${k==='Glass'?'outgoingLight*=.3;':''}outgoingLight+=sheen*F*${k==='Glass'?'.9':'.75'};
     #include <opaque_fragment>
     ${k==='Glass'?'gl_FragColor.a=clamp(.10+F*.75+band*F,0.,.85);':''}`)
   }
   m.customProgramCacheKey=()=>'set'+m.name.replace(/^(Gloss|Glass).*/,'$1')
  }
  if(k==='Dot'){ // 25 lights per tile. uv counts tiles: whole part = tile, fraction = place inside it. Vertex colour red = distance from the middle.
   m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader='varying vec2 vC;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvC=uv;')
    s.fragmentShader=`uniform float uTime,uWave;varying vec2 vC;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n`+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
     vec2 g=vC*5.,c=floor(g),f=fract(g)-.5;float r=h(c+3.),r2=h(c*1.37+141.),r3=h(floor(vC)+77.),r4=h(floor(vC/vec2(7.,4.))+19.),far=vColor.r;
     float on=smoothstep(0.,.05,uWave*1.25-far-r*.16),edge=on*(1.-smoothstep(.05,.22,uWave*1.25-far-r*.16));
     float twinkle=.72+.28*sin(uTime*(1.+3.*r2)+r*40.),px=fwidth(g.x);
     float dotm=mix(smoothstep(.36,.24,max(abs(f.x),abs(f.y))),.42,smoothstep(.35,.9,px)),halo=.16*on;
     twinkle*=(.22+.9*r*r)*(.45+.75*r3)*(.55+.6*r4)*(1.15-.55*far);vec3 blue=mix(vec3(.10,.26,1.),vec3(.10,.80,1.),clamp(r4*.8+r*.3,0.,1.)),lit=r2>.985?vec3(1.,.45,.12):r2>.95?vec3(.25,1.,.62):blue;
     diffuseColor.rgb=mix(vec3(.012,.018,.045),lit*twinkle*1.9+edge*vec3(.8,.95,1.),on)*dotm+lit*halo*.35+vec3(.004,.007,.018);`)
   };m.customProgramCacheKey=()=>'setdot'
  }
  return m
 }
 const groups=new Map()
 const own=new Map(),variant=(m,key,edit)=>{const id=m.uuid+key;if(!own.has(id)){const c=m.clone();c.toneMapped=m.toneMapped;edit(c);own.set(id,c)}return own.get(id)}
 root.traverse(o=>{if(!o.isMesh)return;o.material=dress(o.material);const k=o.material.name.split('_')[0]
  // Packing rounds positions by about 1 mm, enough for a dashboard's board to cut through its display.
  if(k==='Dim'&&/^Move_Screen/.test(o.parent?.name))o.material=variant(o.material,'front',m=>{m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-200})
  if(k==='Slide'){o.material.polygonOffset=true;o.material.polygonOffsetFactor=-1;o.material.polygonOffsetUnits=-400}
  if(/^(Moon|Sky|Sun)$/.test(o.name)||/^(Moon|Sky|Sun)$/.test(o.parent?.name))o.material=variant(o.material,'clear',m=>{m.fog=false}) // they hang behind the far end of the fog, which would paint them in one flat colour
  o.renderOrder=k==='Add'||k==='Spark'?6:k==='Glass'?5:k==='Tex'&&o.material.transparent?4:0
  if(o.name==='Sky'||o.parent?.name==='Sky')o.renderOrder=-1
  let n=o;while(n&&!/^I_/.test(n.name)&&n!==root)n=n.parent
  if(instanced&&n&&n!==root){const key=n.parent.uuid+o.geometry.uuid+o.material.uuid;(groups.get(key)??groups.set(key,[]).get(key)).push([o,n])}
 })
 root.updateMatrixWorld(true)
 for(const list of groups.values()){
  const [o,n]=list[0],host=n.parent,inv=host.matrixWorld.clone().invert(),im=new T.InstancedMesh(o.geometry,o.material,list.length)
  list.forEach(([m],i)=>im.setMatrixAt(i,inv.clone().multiply(m.matrixWorld)));im.computeBoundingSphere();im.renderOrder=o.renderOrder;im.name=n.name;host.add(im)
  for(const [,k] of list)k.removeFromParent()
 }
 return {root,at,wave:u.uWave,uniforms:u,
  tick(t){u.uTime.value=t;for(const m of slides)m.map.offset.x=t*.02
   const w=u.uWave.value;for(const m of waves)m.opacity=w;if(waves.length)for(const m of tinted)m.color.copy(base).multiplyScalar(.8+.2*w)},
  tint(c){base.set(c);for(const m of tinted)m.color.set(c)},
  cam(name,camera){const o=at[name];o.updateWorldMatrix(true,false);o.matrixWorld.decompose(camera.position,camera.quaternion,new T.Vector3());camera.fov=o.userData.fov??35;camera.updateProjectionMatrix()},
  dispose(){root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();o.isInstancedMesh&&o.dispose()}})}}
}
