// The director. Scroll position is the only clock of the story: it picks the scene, its moment t (0 to 1) and the transition.
// One scene module describes one scene: set, camera, his path and clips, face, light, text beat and how it leaves.
import {T,clamp,mix,smooth,ramp,bump,spring,keys,free,download,unpack,screen,V} from './kit.js'
import {GLTFLoader} from './loader.js'
import {createPost,KINDS} from './post.js'
import * as hero from './hero.js'
import {prepare} from './sets.js'
import {cinema,fabric} from './cinema.js'
import {tiers,scale,governor,pocket,pocketGovernor} from './performance.js'
import {detail} from './lod.js'
import scenes from './scenes/index.js'
const labScene=scenes.find(s=>s.id==='lab')
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const canvas=$('canvas'),tip=$('output'),card=$('#card'),sections=scenes.map(s=>document.getElementById(s.id)),articles=sections.map(s=>s.querySelector('.beat'))
const N=scenes.length,LAST=N-1,reduced=matchMedia('(prefers-reduced-motion: reduce)'),query=new URLSearchParams(location.search)
const PACE=.62      // screens of scrolling per unit of scene length: the one knob for how long the whole film is
scenes.forEach((s,i)=>{s.len=i===LAST?(s.len-1)*PACE+1:s.len*PACE;if(s.out)s.out[1]*=PACE;s.i=i;sections[i].style.setProperty('--len',s.len);sections[i].dataset.side=s.side||'left'})

// ---------- timeline, measured in screens ----------
const S=[0];scenes.forEach((s,i)=>S.push(S[i]+s.len-(i===LAST?1:0)))
const END=S[N],gap=i=>scenes[i]?.out?.[1]||0      // length of the transition after scene i
const from=i=>i?S[i]-gap(i-1)/2:0,until=i=>i<LAST?S[i+1]+gap(i)/2:END
const moment=(i,x)=>clamp((x-from(i))/(until(i)-from(i)))
const stopAt=i=>mix(from(i),until(i),scenes[i].stop)
let tops=[],W=1,H=1,phone=false,current=-1,goal=null,x=0,ready=false
const still=()=>reduced.matches
function readScroll(){
 const i=Math.max(0,tops.findLastIndex(t=>t<=scrollY+1)),size=(tops[i+1]??document.documentElement.scrollHeight-innerHeight)-tops[i]
 return S[i]+clamp((scrollY-tops[i])/Math.max(1,size))*(S[i+1]-S[i])
}
function yOf(x){const i=clamp(S.findLastIndex(s=>s<=x),0,LAST),size=(tops[i+1]??document.documentElement.scrollHeight-innerHeight)-tops[i];return tops[i]+size*(x-S[i])/(S[i+1]-S[i])}
const flow={x:0,v:0},jump={v:0,to:null}
export function go(i,instant){
 i=clamp(i,0,LAST);goal=i;history.replaceState(null,'','#'+scenes[i].id)
 if(still()||!ready){sections[i].scrollIntoView();return}
 const y=yOf(stopAt(i))
 if(instant){scrollTo({top:y,behavior:'instant'});flow.x=readScroll();flow.v=0}
 else if(Math.abs(stopAt(i)-flow.x)>4)jump.to=y                 // a far stop: one quick cut instead of racing through the whole film
 else scrollTo({top:y,behavior:'smooth'})
}
const hop=d=>go((goal??current)+d)
for(const e of ['wheel','touchmove'])addEventListener(e,()=>{goal=null},{passive:true})
addEventListener('scrollend',()=>{if(jump.to==null)goal=null})
scenes.forEach((s,i)=>{const a=document.createElement('a');a.href='#'+s.id;a.title=a.ariaLabel=s.name;a.style.setProperty('--i',i/LAST);$('#route').append(a)})
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.metaKey||e.ctrlKey)return;const i=scenes.findIndex(s=>'#'+s.id===a.hash);if(i>=0){e.preventDefault();go(i)}})
$('#prev').onclick=()=>hop(-1)
$('#next').onclick=()=>(goal??current)===LAST?go(0):hop(1)
addEventListener('keydown',e=>{if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest?.('#lab'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft')hop(e.key==='ArrowRight'?1:-1)})
// Tabbing to a link in another scene brings that scene into view.
$('main').addEventListener('focusin',e=>{const i=sections.indexOf(e.target.closest('section'));if(i!==current&&i>=0&&e.target.matches(':focus-visible'))go(i)})

const dots=[...$('#route').children],counts=$$('[data-count]').map(o=>({o,i:sections.indexOf(o.closest('section')),to:+o.dataset.count,full:o.textContent,last:o.textContent}))
function page(x,step){
 const j=step;if(j!==current){
  current=j;$('#stop').textContent=scenes[j].name;if(!j&&document.activeElement===$('#prev'))$('#next').focus()
  $('#prev').hidden=!j;$('#next').textContent=j===LAST?'Back to start':j?'Next scene':'Scroll to begin';$('#next').classList.toggle('up',j===LAST)
  dots.forEach((a,i)=>{a.classList.toggle('active',i===j);a.classList.toggle('done',i<j);a.ariaCurrent=i===j?'true':null})
  document.body.dataset.scene=scenes[j].id;tip.hidden=true
 }
 $('#route').style.setProperty('--at',clamp((j+moment(j,x)-scenes[j].stop*(j<LAST?1:1)+.0)/LAST))
 scenes.forEach((s,i)=>{
  const t=moment(i,x),on=still()||document.body.classList.contains('fallback')?1:x<from(i)||x>until(i)?0:beat(s,t),a=articles[i]
  if(a.on!==on){a.on=on;a.style.opacity=on;a.parentElement.style.setProperty('--on',on);a.style.setProperty('--shift',still()?0:(clamp((s.beat[0]+.08-t)/.08)-clamp((t-s.beat[1]+.08)/.08)).toFixed(3));sections[i].classList.toggle('here',on>.5)}
 })
 for(const c of counts){const s=scenes[c.i],t=moment(c.i,x),k=still()||!s.count||document.body.classList.contains('fallback')?1:ramp(t,...s.count),text=k>=1?c.full:Math.round(c.to*k).toLocaleString('en-US');if(text!==c.last)c.o.textContent=c.last=text}
}
const beat=(s,t)=>bump(t,s.beat[0]-(s.i?0:1),s.beat[0]+.08,s.beat[1]-.08,s.beat[1]+(s.i===LAST?9:0))

// ---------- picture ----------
const modes=['high','standard','low','lite'],forced=modes.indexOf(query.get('quality'))
// A phone or tablet. iPhones report few cores whatever they can do, so cores say nothing here. ?phone tries it on a computer.
const mobile=forced<0&&(query.has('phone')||matchMedia('(pointer:coarse)').matches)
const limited=navigator.connection?.saveData||navigator.deviceMemory<=2||!mobile&&navigator.hardwareConcurrency<=2
const adapt=mobile?pocketGovernor():governor();let level=0,sized=''
let renderer,post,parts={sets:{}},quality=forced>=0?forced:limited?3:mobile?1:navigator.hardwareConcurrency<=4?2:1
let lite=false
const select=$('#display')
select.value=modes[forced]||'auto'
select.onchange=()=>{
 const link=new URL(location.href)
 if(select.value==='auto')link.searchParams.delete('quality')
 else link.searchParams.set('quality',select.value)
 link.hash=scenes[Math.max(0,current)].id
 location.replace(link)
}
async function illustrated(){
 if(lite)return
 lite=true;ready=false;quality=3
 const i=Math.max(0,current),id=location.hash.slice(1)
 document.body.classList.add('fallback')
 post?.a.dispose();post?.b.dispose();renderer?.dispose();renderer=null
 resize();page(0,i)
 const target=scenes.findIndex(s=>s.id===id)
 go(target>=0&&!i?target:i,true)
 try{(await import('./posters.js')).activatePosters();resize();sections[current]?.scrollIntoView()}catch(e){console.warn(e)}
}
const world=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.05,400),loader=new GLTFLoader()
const finish=cinema(world)
world.fog=new T.Fog(0,10,100);world.add(hero.root,hero.propRoot)
const rig=new T.Group(),key=new T.DirectionalLight(0xffffff,3),pink=new T.DirectionalLight(0xff4f8b,4),violet=new T.DirectionalLight(0x8b4dff,4),hemi=new T.HemisphereLight(0xffffff,0x332244,1),lamps=[0,1,2].map(()=>new T.PointLight(0xffffff,0,8,2))
rig.add(key,key.target,pink,pink.target,violet,violet.target);world.add(rig,hemi,...lamps)
const dome=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{top:{value:new T.Color()},mid:{value:new T.Color()},low:{value:new T.Color()},stars:{value:0},time:{value:0},haze:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*50.,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 v;uniform vec3 top,mid,low;uniform float stars,time,haze;
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){vec3 d=normalize(v);vec3 c=d.y>0.?mix(mid,top,pow(d.y,.6)):mix(mid,low,pow(-d.y,.5));
  if(haze>0.){float a=n(d*2.6+3.)*.6+n(d*6.1)*.3+n(d*13.)*.1;c+=haze*(vec3(.20,.045,.34)*pow(a,3.)*1.3+vec3(.40,.03,.09)*pow(n(d*2.1+9.),4.)*.6);}
  if(stars>0.){for(int k=0;k<2;k++){float s=k==0?70.:150.;vec3 q=d*s,i=floor(q);float r=h(i);if(r>.985){vec3 o=fract(q)-.5-(vec3(h(i+1.),h(i+2.),h(i+3.))-.5)*.6;c+=stars*vec3(1.,.93,1.)*smoothstep(.16,.0,length(o))*(.35+.9*h(i+7.))*(.75+.25*sin(time*(1.+3.*h(i+5.))+r*900.));}}}
  gl_FragColor=vec4(c,1.);}`}));dome.frustumCulled=false;dome.renderOrder=-10;world.add(dome)
const floor=new T.Mesh(new T.CircleGeometry(30,48),new T.MeshStandardMaterial({color:0x3a3550,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.visible=false;world.add(floor)     // only while a set is missing
// The light of a set is baked, so this sheet under his feet is what carries his shadow.
const under=new T.Mesh(new T.PlaneGeometry(4.4,4.4),new T.ShadowMaterial({color:0x05030f,opacity:.62,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-60}));under.rotation.x=-Math.PI/2;under.receiveShadow=true;under.visible=false;under.renderOrder=1;world.add(under)
under.material.onBeforeCompile=s=>{s.vertexShader='varying vec2 vAt;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvAt=position.xy;');s.fragmentShader='varying vec2 vAt;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.a*=1.-smoothstep(.5,1.65,length(vAt));\n#include <tonemapping_fragment>')}
// Soft boxes for the reflections in eyes, stickers, glass and chain.
function studio(){
 const room=new T.Scene();room.background=new T.Color(0x14101c)
 for(const [color,power,x,y,z,sx,sy] of [[0xfff1e2,8,-5,5,6,5,4],[0xd9ccff,3,6,1,5,3,5],[0x9a4dff,6,6,3,-5,3,6],[0xff5a6a,5,-6,2,-4,3,6],[0xffffff,2.5,0,8,0,7,7]]){
  const box=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide}));box.position.set(x,y,z);box.lookAt(0,0,0);room.add(box)
 }
 const maker=new T.PMREMGenerator(renderer);world.environment=maker.fromScene(room,.03).texture;maker.dispose()
}
function resize(){
 W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;phone=W/H<=1.1;tops=sections.map(s=>s.offsetTop)
 if(!renderer||lite)return
 const [, ,samples,shadow]=tiers[quality],r=mobile?Math.min(devicePixelRatio||1,pocket[level],Math.sqrt(2.2e6/(W*H))):scale(quality,W,H,devicePixelRatio||1)
 // Hiding the address bar also fires resize. Setting the same size again would clear the picture and make every buffer anew.
 const now=[W,H,r,quality].join();if(now===sized)return;sized=now
 renderer.setPixelRatio(r);renderer.setSize(W,H,false)
 post.size(canvas.width,canvas.height,samples,quality);screen.value=canvas.height
 if(shadow&&key.shadow.mapSize.x!==shadow){
  key.shadow.map?.dispose();key.shadow.map=null;key.shadow.mapSize.setScalar(shadow)
 }
 key.castShadow=!!shadow
}
addEventListener('resize',resize)

// ---------- sets: loaded ahead, freed behind ----------
const sets={},stage=scenes.map(()=>null);let busy=false,supplied=-1
const read=async(file,progress)=>loader.parseAsync(await unpack(await download(file,progress)),'')
function build(i){
 if(stage[i])return stage[i]
 const s=scenes[i],g=new T.Group(),got=s.build?.({phone})||{};if(got.fx)g.add(got.fx);g.visible=false;world.add(g)
 const o=stage[i]={...got,g,warm:false};if(sets[s.set]?.root)o.real=sets[s.set]
 return o
}
async function fetchSet(name){
 if(!name||sets[name])return
 const file=parts.sets[name];if(!file){if(!sets[name]){sets[name]={missing:true};console.info('Set '+name+'.glb is not there yet, using a simple one')}return}
 const o=sets[name]={}
 try{
  const gltf=await read(file);if(sets[name]!==o){free(gltf.scene);return}
  Object.assign(o,prepare(gltf.scene));o.root.visible=false;world.add(o.root)
  stage.forEach((x,i)=>{if(x&&scenes[i].set===name){x.real=o;x.warm=false}})
 }catch(e){console.info('Set '+name+' did not load, using a simple one: '+e.message);o.missing=true}
}
const single=r=>{if(mobile)r.traverse(o=>{for(const m of [o.material].flat())if(m)m.forceSinglePass=true})} // see-through things in one pass: half the shaders and draws
// Asking a shader for its inputs for the first time makes Safari wait for all drawing before it. Ask early, and one shader per frame.
const known=new WeakSet(),tick=()=>new Promise(r=>setTimeout(r,16))
async function meet(){
 for(const p of [...renderer.info.programs]){
  if(known.has(p))continue;known.add(p)
  for(let n=0;n<200&&!p.isReady();n++)await tick()
  if(lite)return
  p.getUniforms();p.getAttributes();if(ready)await tick()
 }
}
async function warm(i){ // compile and upload before the scene is seen
 const o=stage[i];if(!o||o.warm)return;o.warm=true
 const list=[o.g,o.real?.root].filter(Boolean);list.forEach(single)
 // Shaders depend on where they draw to. Without this they were built for the screen, never used, and built again at first sight.
 const compile=what=>{renderer.setRenderTarget(post.a);renderer.compile(what,camera,world)}
 try{
  if(!ready)compile(world)
  else{
   const parts=[];for(const r of list)r.traverse(m=>{if(m.material)parts.push(m)})
   let since=performance.now()
   for(const m of parts){
    const n=renderer.info.programs.length;compile(m)
    if(renderer.info.programs.length>n)await meet();else if(performance.now()-since>4)await tick();else continue
    if(lite)return
    since=performance.now()
   }
  }
  await meet()
 }catch(e){console.info('Scene '+scenes[i].id+' was not prepared: '+e.message)}
 if(lite)return
 const images=new Set();for(const r of list)r.traverse(m=>{for(const q of [m.material].flat())if(q)for(const k of ['map','emissiveMap'])if(q[k])images.add(q[k])})
 for(const t of images){renderer.initTexture(t);if(ready)await tick();if(lite)return}
 if(ready)await rehearse(list)
}
// The graphics chip finishes a thing only when it is first drawn. So draw it once on a stamp-sized canvas of the same kind, three things per frame.
const REHEARSAL=31,spare=new T.PerspectiveCamera();spare.layers.set(REHEARSAL);let stamp
async function rehearse(list){
 const kind=post.a;if(stamp?.samples!==kind.samples){stamp?.dispose();stamp=new T.WebGLRenderTarget(8,8,{type:kind.texture.type,samples:kind.samples})}
 world.traverse(l=>{if(l.isLight)l.layers.enable(REHEARSAL)})
 for(const r of list){
  const all=[];r.traverse(m=>{if(m.material&&m.geometry)all.push(m)})
  for(let i=0;i<all.length;i+=3){
   const some=all.slice(i,i+3),was=some.map(m=>m.frustumCulled),seen=r.visible,auto=renderer.shadowMap.autoUpdate
   for(const m of some){m.layers.enable(REHEARSAL);m.frustumCulled=false}
   r.visible=true;renderer.shadowMap.autoUpdate=false
   try{renderer.setRenderTarget(stamp);renderer.render(world,spare)}
   finally{some.forEach((m,j)=>{m.layers.disable(REHEARSAL);m.frustumCulled=was[j]});r.visible=seen;renderer.shadowMap.autoUpdate=auto}
   await tick();if(lite)return
  }
 }
}
async function supply(){
 if(busy||supplied===current||lite)return;busy=true
 try{
  const i=current,dir=flow.v<0?-1:1,near=[i,i+dir,i-dir,...(quality<2?[i+2*dir]:[])].filter(j=>j>=0&&j<N)
  for(const j of near)if(stills[j]&&!sets[scenes[j].set]?.root)new Image().src=stills[j]
  for(const j of near){
   if(!stage[j]){build(j);await pause()}
   if(lite)return
   if(!sets[scenes[j].set])await fetchSet(scenes[j].set)
   if(lite)return
   await warm(j)
   if(i!==current||lite)return
  }
  supplied=i
  const keep=mobile?2:3
  stage.forEach((o,j)=>{if(o&&Math.abs(j-current)>keep){free(o.g);stage[j]=null}})
  for(const n in sets)if(sets[n].root&&!scenes.some((s,j)=>s.set===n&&Math.abs(j-current)<=keep)){sets[n].root.removeFromParent();sets[n].dispose();stage.forEach(o=>{if(o?.real===sets[n])o.real=null});delete sets[n]}
 }finally{busy=false}
}
// Until the room of a scene is here, its still picture stands in for the empty one.
const cover=new Image();cover.id='cover';cover.alt='';canvas.after(cover)
const stills=scenes.map(s=>s.set?'posters/'+(s.id==='flight'?'flight-still':s.id)+'.webp':'')
function curtain(i){
 const name=scenes[i].set,on=!!name&&!sets[name]?.root&&!sets[name]?.missing&&!still()
 if(on&&cover.at!==i){cover.at=i;cover.src=stills[i];cover.dataset.side=scenes[i].side||'left'}
 if(cover.on!==on){cover.on=on;cover.classList.toggle('on',on)}
}
const pause=()=>new Promise(r=>setTimeout(r,0))

// ---------- one frame ----------
const eye=V(),aim=V(),side=V(),pointer={x:0,y:0,sx:0,sy:0,on:false,touch:false},look=V(),row=[],paint=(u,c)=>u.value.set(c)
let last=performance.now(),born=0,age=0,clockAt=last
function shoot(i,x,target,now,dt,first){
 const s=scenes[i],o=build(i),t=still()?s.stop:moment(i,x),time=still()?3.5:(now-clockAt)/1000,text=beat(s,t)
 const ctx={t,time,dt:first?dt:0,still:still(),phone,W,H,pointer,camera,hero,set:o.real,o,text,x,scroll:flow.v,busy:!first,age:still()?99:age}
 for(let j=0;j<N;j++)if(stage[j])stage[j].g.visible=j===i
 for(const n in sets)if(sets[n].root)sets[n].root.visible=n===s.set
 floor.visible=!o.real&&i>0&&s.id!=='lab'&&s.id!=='flight';dome.visible=!o.real||s.set==='projects'
 // camera
 const cam=typeof s.cam==='function'?s.cam(t,ctx):s.cam;keys(phone&&s.camPhone||cam,t,row)
 eye.set(row[0],row[1],row[2]);aim.set(row[3],row[4],row[5])
 if(s.follow){const f=typeof s.follow==='function'?s.follow(t):s.follow;for(const v of [eye,aim]){v.x+=f*hero.skull.x;v.y+=f*(hero.skull.y-hero.height.eye);v.z+=f*hero.skull.z}}
 if(!i&&!still()){const z=(1-smooth(age/2.4))*(1-smooth(t*6));eye.sub(aim).multiplyScalar(1+1.6*z).add(aim)}
 const far=eye.distanceTo(aim),calm=still()?0:1
 camera.up.set(0,1,0);camera.position.copy(eye);camera.lookAt(aim);side.set(1,0,0).applyQuaternion(camera.quaternion)
 camera.position.addScaledVector(side,calm*far*(.022*pointer.sx+.004*Math.sin(time*.7))).y+=calm*far*(-.014*pointer.sy+.004*Math.sin(time*.93+1));camera.lookAt(aim);camera.rotateZ((row[7]||0)+calm*.0025*Math.sin(time*.51))
 const aspect=W/H,zoom=phone?(s.zoom||1.3)*Math.max(1,.5/aspect):Math.max(1,1.6/aspect)
 camera.aspect=aspect;camera.fov=2*Math.atan(Math.tan(row[6]*Math.PI/360)*zoom)*180/Math.PI;camera.near=s.near||.05;camera.far=s.far||300;camera.updateProjectionMatrix()
 // The picture makes room for the text: sideways on a wide screen, upwards on a phone.
 const room=still()?1:text,dir=s.side==='right'?-1:s.side==='center'?0:1,e=camera.projectionMatrix.elements,pan=s.pan?.(ctx)||0
 if(phone){
  e[9]=-(s.lift??.34)*room-pan*.5
  if(s.id==='leap')e[8]=.48*room
 }else e[8]=-(s.push??.3)*dir*room+pan
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true)
 // him
 const state=s.hero(t,ctx);if(state.look===undefined)state.look=look.copy(camera.position).addScaledVector(side,pointer.sx*far*.28).add(aim.set(0,-pointer.sy*far*.2,0))
 hero.place(state,{now,t:time,dt:first?dt:0,still:still()})
 if(first&&!i)hero.stick(dt,still())
 s.update?.(t,ctx)
 // Re-evaluate projected size on camera travel, not every idle frame.
 // Phones skip it: the models are light enough, and simplifying them stops the page while it scrolls.
 if(!mobile&&o.real&&(o.real.level!==quality||o.real.shot!==i||Math.abs(t-o.real.atTime)>.035)){
  detail(o.real.root,quality,camera)
  Object.assign(o.real,{level:quality,shot:i,atTime:t})
 }
 if(!mobile&&hero.root.userData.level!==quality){
  detail(hero.root,quality,camera);hero.root.userData.level=quality
 }
 // light turns with the camera around him, so both rims always draw his outline
 const l=typeof s.light==='function'?s.light(t,ctx):s.light,az=l.fixed?0:Math.atan2(camera.position.x-hero.root.position.x,camera.position.z-hero.root.position.z)
 rig.position.copy(hero.root.position);rig.position.y+=1.1;rig.rotation.y=az
 const [kc,ki,kx=-2.4,ky=2.6,kz=3.4]=l.key;key.color.set(kc);key.intensity=ki;key.position.set(kx,ky,kz);pink.color.set(l.pink?.[0]??0xff4f8b);pink.intensity=l.pink?.[1]??4;pink.position.set(3,1.6,-2.8);violet.color.set(l.violet?.[0]??0x8b4dff);violet.intensity=l.violet?.[1]??4;violet.position.set(-3,1.9,-2.6)
 hemi.color.set(l.hemi[0]);hemi.groundColor.set(l.hemi[1]);hemi.intensity=l.hemi[2];world.environmentIntensity=l.env??.45
 lamps.forEach((p,j)=>{const q=l.lamps?.[j];p.intensity=q?q[1]:0;if(q){p.color.set(q[0]);p.position.set(q[2],q[3],q[4]);p.distance=q[5]||8}})
 const u=dome.material.uniforms;paint(u.top,l.sky[0]);paint(u.mid,l.sky[1]);paint(u.low,l.sky[2]);u.stars.value=l.stars||0;u.haze.value=l.haze||0;u.time.value=time
 world.fog.color.set(l.fog?.[0]??l.sky[1]);world.fog.near=l.fog?.[1]??50;world.fog.far=l.fog?.[2]??400
 const ground=typeof s.ground==='function'?s.ground(t):s.ground;under.visible=ground!=null&&!!o.real&&hero.root.visible&&quality<2
 if(under.visible)under.position.set(hero.root.position.x,ground,hero.root.position.z)
 const here=target===post.a?'A':'B',blur=typeof s.dof==='function'?s.dof(t):s.dof||0
 post.u['l'+here].value.set(camera.near,camera.far,camera.position.distanceTo(hero.skull),blur);post.u['p'+here].value.set(o.real&&!mobile?1/Math.tan(camera.fov*Math.PI/360):0,s.crease??.8)
 finish(renderer,target,s.set,ctx,mobile?2:quality)
 renderer.setRenderTarget(target);renderer.clear();renderer.render(world,camera)
 return s.rush?.(t,ctx)||0
}
const cost={n:0,sum:0,worst:0,list:[]}
function draw(now){
 if(lite)return
 requestAnimationFrame(draw)
 if(document.hidden||renderer.getContext().isContextLost()){last=now;return}
 const raw=now-last,dt=clamp(raw/1000,0,.1);last=now
 if(born)age=(now-born)/1000;else{born=now-3000; /* the picture in #first shows this moment */document.body.classList.add('born');hero.greet()}
 // a far jump: shut, move, open
 if(jump.to!=null){jump.v=Math.min(1,jump.v+dt*4.5);if(jump.v>=1){scrollTo({top:jump.to,behavior:'instant'});jump.to=null;flow.x=readScroll();flow.v=0}}else jump.v=Math.max(0,jump.v-dt*2.6)
 // A critically damped chase turns wheel steps into one glide. It always ends exactly on the scroll position.
 const want=readScroll(),i0=clamp(S.findLastIndex(s=>s<=want+1e-6),0,LAST)
 if(still()){flow.x=stopAt(i0);flow.v=0}else {
  const d=flow.x-want,w=7.5,h=flow.v+w*d,f=Math.exp(-w*dt)
  flow.x=want+(d+h*dt)*f;flow.v=(flow.v-w*h*dt)*f
 }
 x=clamp(flow.x,0,END);const i=still()?i0:clamp(S.findLastIndex(s=>s<=x+1e-6),0,LAST)
 page(x,i);curtain(i)
 const damp=1-Math.exp(-dt*5);pointer.sx=mix(pointer.sx,pointer.on?pointer.x:0,damp);pointer.sy=mix(pointer.sy,pointer.on?pointer.y:0,damp)
 // two pictures only while a transition runs
 let a=i,k=0,type=0
 if(!still())for(const j of [i-1,i]){const g=gap(j);if(j>=0&&j<LAST&&g&&Math.abs(x-S[j+1])<g/2){a=j;k=(x-S[j+1])/g+.5;type=KINDS.indexOf(scenes[j].out[0])}}
 feel(now,type)
 // At low power dissolve through the cut without drawing two full sets.
 const cut=quality===2&&type
 const fade=cut ? .28*Math.sin(Math.PI*k)**6:0
 if(cut){if(k>=.5)a++;k=type=0}
 const u=post.u,lead=k<.5
 let rush=shoot(a,x,post.a,now,dt,lead);if(type)rush=mix(rush,shoot(a+1,x,post.b,now,dt,!lead),k)
 u.k.value=k;u.kind.value=type;u.time.value=still()?3.5:(now-clockAt)/1000%60;u.fade.value=fade;u.jump.value=smooth(jump.v);u.rush.value=still()?0:clamp(rush*(.25+Math.abs(flow.v)*.9));u.grain.value=still()||quality>=2?0:.018
 post.draw()
 if(!busy&&raw>0&&raw<=500){
  cost.n++;cost.sum+=raw;cost.worst=Math.max(cost.worst,raw)
  if(cost.n===50){cost.list.push(+(cost.sum/50).toFixed(1));if(cost.list.length>60)cost.list.shift();cost.n=cost.sum=0}
  if(forced<0){
   const next=adapt(mobile?level:quality,raw)
   if(next===3){illustrated();return}
   if(mobile){if(next!==level){level=next;resize()}}else if(next!==quality){quality=next;supplied=-1;resize()}
  }
 }
 supply()
}

// ---------- pointer: face, stickers, skills ----------
let grip=null,tested=0
const live=()=>scenes[current],skillOf=name=>$$('#lab [data-skill]').find(b=>b.dataset.skill.toLowerCase().replace(/\W/g,'')===name.toLowerCase().replace(/\W/g,''))
function feel(now,type){
 if(!ready||grip||now-tested<70)return;tested=now
 const {over}=hero.touch;hero.touch.over=hero.touch.feel=null
 if(!pointer.on||pointer.touch||type||still()||document.elementFromPoint(pointer.px,pointer.py)!==canvas){if(over)tip.hidden=true;return}
 if(live().hover){live().hover(pointer,canvas,tip);return}
 const got=hero.hit({clientX:pointer.px,clientY:pointer.py});if(!current)hero.touch.over=got?.sticker||null;hero.touch.feel=got?.felt||null
 canvas.style.cursor=hero.touch.over?'grab':got?.felt&&got.felt.name!=='body'?'pointer':''
 tip.hidden=!hero.touch.over;if(hero.touch.over){tip.textContent=hero.touch.over.skill;tip.style.left=Math.min(pointer.px+24,W-180)+'px';tip.style.top=Math.max(pointer.py-60,5)+'px'}
}
function note(e){pointer.px=e.clientX;pointer.py=e.clientY;pointer.x=e.clientX/W*2-1;pointer.y=e.clientY/H*2-1;pointer.touch=e.pointerType==='touch';pointer.on=true}
addEventListener('pointermove',e=>{
 if(grip&&e.pointerId!==grip.id)return
 note(e);if(!grip)return
 const far=Math.hypot(e.clientX-grip.x,e.clientY-grip.y)>=8;grip.far||=far
 if(grip.sticker){hero.pullTo(e);grip.sticker.pulled||=far;tip.hidden=true}else live().drag?.(e.clientX-grip.lx,e.clientY-grip.ly,e);grip.lx=e.clientX;grip.ly=e.clientY
})
document.documentElement.addEventListener('pointerleave',e=>{if(grip||e.pointerType==='touch')return;pointer.on=false;tip.hidden=true})
canvas.onpointerdown=e=>{
 if(!ready||grip||e.button||e.ctrlKey)return
 note(e);grip={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,id:e.pointerId}
 if(still())return
 if(live().down){live().down(e);canvas.setPointerCapture(e.pointerId);return}
 const got=hero.hit(e);grip.felt=got?.felt
 if(got?.sticker&&!current){grip.sticker=got.sticker;hero.grab(got.sticker);canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'}
}
// Every way a press can end comes through here, so no sticker stays in the air.
function release(e,done){
 if(!grip||e.pointerId!==grip.id)return
 const {sticker:s,felt,far}=grip,tap=done&&!far;grip=null
 if(s)hero.letGo(e,done&&far);if(e.pointerType==='touch')setTimeout(()=>{if(!grip)pointer.on=false},1200)
 live().up?.(e,tap)
 if(!tap||still())return
 if(s){s.spin=6.28;const b=skillOf(s.skill);if(b)openCard(b);return}
 if(felt)hero.poke(felt)
}
addEventListener('pointerup',e=>release(e,true));addEventListener('pointercancel',e=>release(e));canvas.addEventListener('lostpointercapture',e=>release(e))
// Keep the page still while a finger drags a sticker.
canvas.addEventListener('touchstart',e=>{const f=e.changedTouches[0];if(hero.touch.held||ready&&!current&&hero.hit(f)?.sticker)e.preventDefault()},{passive:false})

// ---------- one card for every skill, from a tile, a sticker or the keyboard ----------
let opener=null
export function openCard(b){
 opener=b;$('#card h3').textContent=b.dataset.skill;$('#card p').textContent=b.dataset.line;$('#card small').textContent=b.closest('[data-group]').dataset.group
 $('#card .where').textContent=b.dataset.where?'Used in '+b.dataset.where:'';const art=$('#card .logo');art.innerHTML='';const svg=logos[b.dataset.logo];if(svg){const im=new Image();im.alt='';im.src=svg;art.append(im)}art.hidden=!svg
 card.hidden=false
}
export function closeCard(){if(card.hidden)return;card.hidden=true;labScene.close()}
labScene.card={open:openCard,close:closeCard}
$('#card button').onclick=()=>{const b=opener;closeCard();if(document.activeElement===document.body&&live().id==='lab')b?.focus({preventScroll:true})}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!card.hidden)$('#card button').click()})
const logos={}
const watchCard=()=>{if(!card.hidden&&!['home','lab'].includes(live()?.id))closeCard()};addEventListener('scroll',()=>{watchCard();if(document.body.classList.contains('fallback')){const x=readScroll();page(x,clamp(S.findLastIndex(s=>s<=x),0,LAST))}},{passive:true})

// ---------- start ----------
// Draw fewer pixels if this device cannot keep up: see cost in draw().
async function start(){
 const fallback=on=>document.body.classList.toggle('fallback',on)
 resize();page(readScroll(),0);document.body.classList.add('up')
 if(quality===3)return illustrated()
 // Nothing hides the page while it loads: his name is there at once. Whoever scrolls first, or waits long, gets the still pictures of every scene, and the film takes over at the same place.
 let posters,shown=false
 const stills=async()=>{if(lite||ready||shown)return;shown=true;fallback(true);resize();const p=await import('./posters.js').catch(()=>{});if(!ready&&!lite)posters=p?.activatePosters()},early=()=>{if(scrollY>8)stills()},slow=setTimeout(stills,still()?900:mobile?9000:6000)
 addEventListener('scroll',early,{passive:true});early()
 renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 renderer.debug.checkShaderErrors=query.has('debug')     // asking Safari for each error log stops the page for up to 60 ms
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.autoClear=false
 if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return illustrated()
 post=createPost(renderer,mobile)
 Object.assign(key.shadow.camera,{left:-1.7,right:1.7,top:1.7,bottom:-1.7,near:.5,far:14});key.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);key.shadow.bias=-.002;key.shadow.normalBias=0;key.shadow.radius=5
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback(true);resize()});canvas.addEventListener('webglcontextrestored',()=>{if(!lite){studio();fallback(false);resize()}})
 studio();resize()
 parts=await fetch('parts/parts.json').then(r=>r.json()).catch(()=>parts);parts.sets??={}
 fetch('logos.json').then(r=>r.json()).then(j=>{Object.assign(logos,j);labScene.logos(j)}).catch(e=>console.info('Logos did not load: '+e.message))
 if(!parts.character)console.info('character.glb is not there yet, using the earlier avatar')
 const [body,moves,props]=await Promise.all([read(parts.character||'avatar.glb'),parts.clips?read(parts.clips).catch(e=>console.info('Clips did not load: '+e.message)):console.info('clips.glb is not there yet, using the earlier clips'),parts.props?read(parts.props).catch(()=>null):null,parts.meta?fetch(parts.meta).then(r=>r.json()).then(j=>Object.assign(hero.meta,j.clips||j)).catch(()=>{}):null])
 fabric(body.scene);hero.wear(body,camera);single(hero.root);if(moves)hero.learn(moves.animations);if(props)hero.equip(props)
 const at=()=>document.body.classList.contains('fallback')&&current>0?current:scenes.findIndex(s=>'#'+s.id===location.hash)
 const first=Math.max(0,at());build(first)
 await Promise.race([Promise.all([Promise.all([fetchSet(scenes[first].set),stage[first].wait]).then(()=>warm(first)),post.compile()]),new Promise(r=>setTimeout(r,8000))])
 if(lite)return
 const i=at()
 clockAt=performance.now();ready=true;clearTimeout(slow);removeEventListener('scroll',early);posters?.();fallback(false);resize()
 if(i>0)go(i,true);else flow.x=readScroll()
 current=-1;page(flow.x,clamp(S.findLastIndex(s=>s<=flow.x),0,LAST))
 requestAnimationFrame(t=>{last=t;draw(t)})
}
reduced.addEventListener('change',()=>location.reload())
document.documentElement.classList.toggle('still',still())
window.film={get ready(){return ready},S,scenes,cost,stopAt,from,until,go,stage,sets,get x(){return flow.x},get quality(){return quality},get level(){return level},mobile,get renderer(){return renderer},at(v){scrollTo({top:yOf(v),behavior:'instant'})},settle(){flow.x=readScroll();flow.v=0}}
start().catch(e=>{console.warn('Opening illustrated mode',e);illustrated()})
