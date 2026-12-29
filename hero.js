// Anurag: model, clips, face, gaze, hands, props and the stickers on him.
// place(state) poses him completely from the state of a scene, so the same scroll position always gives the same picture.
// Only small living things run on the clock: springs of the face, gaze, blinks and stickers.
import {T,clamp,mix,smooth,spring,V,Kit,slab,canvas,plate} from './kit.js'
const ray=new T.Raycaster(),mouse=new T.Vector2(),targets=[],solids=[],part={},bones={},clips={},morphs={},pose={}
export const root=new T.Group(),stickers=[],skull=V(0,1.6,0)
export const touch={held:null,over:null,feel:null}   // set by film.js
export let size=.2      // from his eyes to the top of his hair, set once he is loaded
export const height={eye:1.6}
let model,head,mixer,camera
const names=['spine_01','spine_02','spine_03','neck_01','head','clavicle_l','clavicle_r','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','hand_l','hand_r']
export function wear(gltf,cam){
 model=gltf.scene;camera=cam;root.add(model)
 model.traverse(o=>{part[o.name]??=o;if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}})
 head=part.head;for(const n of [...names,'eye_l','eye_r','pelvis'])if(part[n])bones[n]=part[n]
 model.updateMatrixWorld(true)
 for(const k in bones){const b=bones[k];b.userData.face=b.getWorldQuaternion(new T.Quaternion());b.userData.rest=b.quaternion.clone()}
 const eye=bones.eye_l.getWorldPosition(V()),crown=new T.Box3().setFromObject(model).max.y
 height.eye=eye.y;size=crown-eye.y;head.getWorldPosition(skull);skull.y=eye.y;mind.copy(head.worldToLocal(skull.clone()))
 model.traverse(o=>{for(const k in o.morphTargetDictionary||{})(morphs[k.replace(/_?([LR])$/,'_$1')]??=[]).push([o.morphTargetInfluences,o.morphTargetDictionary[k]])})
 dress();model.traverse(even)
 for(const n of names)if(bones[n])pose[n]=bones[n].quaternion.clone()
 mixer=new T.AnimationMixer(model);learn(gltf.animations)
}
export function learn(animations){for(const c of animations||[]){if(clips[c.name])clips[c.name].stop();const a=clips[c.name]=mixer.clipAction(c);a.play();a.setEffectiveWeight(0)}}
// The number of shapes is part of a shader. With empty ones up to ten, all stickers and hair share theirs, and Safari starts seconds sooner.
function even(o){
 const g=o.isMesh&&o.geometry,shapes=g&&g.morphAttributes.position;if(!shapes?.length||shapes.length>=10)return
 for(const list of Object.values(g.morphAttributes)){const zero=new T.BufferAttribute(new Float32Array(list[0].count*list[0].itemSize),list[0].itemSize);while(list.length<10)list.push(zero)}
 while(o.morphTargetInfluences.length<10)o.morphTargetInfluences.push(0)
}
// Until the real clips arrive, the nearest old one stands in.
const NEAR={Conduct:'Present',SwipeL:'Present',SwipeR:'Present',Grab:'Present',Open:'Present',Walk:'Glide',WalkCase:'Glide',StairsUp:'Glide',Salute:'Wave',PickPoint:'Present',Drag:'Present'}
export const has=n=>!!clips[n],lasts=n=>(clips[n]||clips[NEAR[n]]||clips.Float)?.getClip().duration||1
export const meta={}   // motion/clips.json
export const stride=(n,or)=>{const v=meta[n]?.travel;return v?Math.hypot(...v):meta[n]?.stride||or}
const missing=new Set()
function clip(n){if(clips[n])return clips[n];if(!missing.has(n)){missing.add(n);console.info('Clip '+n+' is not there yet, using '+(clips[NEAR[n]]?NEAR[n]:'Float'))}return clips[NEAR[n]]||clips.Float}

function dress(){
 // Solid surfaces. A skinned one gets a still copy per bone, because testing rays against moving skin is slow.
 for(const n of ['Face','Body','Hair','Jacket'])part[n]?.traverse(o=>{
 if(!o.isMesh||o.userData.solid)return
 for(const m of o.isSkinnedMesh?still(o):[o]){m.userData.solid=true;m.userData.hair=n.startsWith('Hair');solids.push(m)}
 })
 for(const m of solids)targets.push(coarse(m))
 // Ears are thin and turn away with the head, so a ball on each makes them easier to touch. They are the widest part of the head.
 const skin=solids.find(m=>m.parent===head&&!m.userData.hair&&!m.geometry.index)
 if(skin&&part.eye_l){skin.geometry.computeBoundingBox();const {min,max}=skin.geometry.boundingBox,q=part.eye_l.position,unit=Math.abs(q.x);for(const x of [min.x,max.x]){const o=new T.Mesh(new T.SphereGeometry(.85*unit,8,6),skin.material);o.position.set(x*.95,q.y-.6*unit,q.z-2.8*unit);o.userData={solid:true,ear:true};head.add(o);targets.push(o)}}
 const nodes=[];model.traverse(o=>{if(o.name.startsWith('Sticker_'))nodes.push(o)})
 for(const node of nodes){
 // k: size of one old model unit here. The node's own turn tells which way is out, unless the file says so.
 const raw=node.userData.skill||node.name.replace('Sticker_','').replace(/_.*/,''),name=({LiveKit:'LiveKit Agents',HuggingFace:'Hugging Face',VSCode:'VS Code'})[raw]||raw,k=node.userData.scale??wideness(node)/.115,rest=node.position.clone(),base=node.quaternion.clone(),out=node.userData.normal
 const normal=out?new T.Vector3(...out):new T.Vector3(0,0,1).applyQuaternion(base)
 const s={node,k,skill:name,rest,normal,home:{parent:node.parent,rest:rest.clone(),normal:normal.clone(),face:base},turn:base.clone(),face:base.clone(),pos:new T.Vector3(),vel:new T.Vector3(),goal:new T.Vector3(),peel:0,peelV:0,spin:0,skins:[],ghosts:[]}
 node.traverse(o=>{if(o.isMesh)s.skins.push(o)})
 for(const o of s.skins){
 curl(o.geometry)
 // An invisible copy stays flat on the face for hit tests, so a lifted corner cannot make hover flicker.
 const flat=new T.BufferGeometry();flat.setAttribute('position',o.geometry.attributes.position);flat.setIndex(o.geometry.index)
 const g=new T.Mesh(flat,new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));g.userData.sticker=s;g.position.copy(rest);g.quaternion.copy(base);node.parent.add(g);s.ghosts.push(g);targets.push(g)
 }
 stickers.push(s)
 }
}
// Normals for the peeled shape, so the curl and its paper back catch the light.
function wideness(node){let r=0;node.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();r=Math.max(r,o.geometry.boundingSphere.radius)}});return r||.03}
function curl(geo){
 const flat=geo.attributes.position,move=geo.morphAttributes.position?.[0];if(!move||geo.morphAttributes.normal?.length)return
 const shape=peeled=>{const g=new T.BufferGeometry(),p=flat.clone();if(peeled)for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+move.getX(i),p.getY(i)+move.getY(i),p.getZ(i)+move.getZ(i));g.setAttribute('position',p);g.setIndex(geo.index);g.computeVertexNormals();return g.attributes.normal}
 const a=shape(false),b=shape(true);for(let i=0;i<a.array.length;i++)b.array[i]-=a.array[i]
 geo.morphAttributes.normal=geo.morphAttributes.position.map((_,i)=>i?new T.BufferAttribute(new Float32Array(b.array.length),3):b)
}
// Still copies of a skinned mesh, one per bone that a sticker can hang on.
function still(mesh){
 const {skeleton,geometry:g}=mesh,at=g.attributes,index=g.index,out=[],p=new T.Vector3()
 for(const [name,near] of [['head',/^head$/],['spine_03',/^(spine|clavicle)/]]){
 const b=skeleton.bones.findIndex(o=>o.name===name);if(b<0)continue
 const on=i=>{let w=0;for(let j=0;j<4;j++)if(near.test(skeleton.bones[at.skinIndex.getComponent(i,j)].name))w+=at.skinWeight.getComponent(i,j);return w>.5}
 const pts=[];for(let i=0;i<index.count;i+=3){const t=[0,1,2].map(j=>index.getX(i+j));if(t.every(on))for(const v of t)pts.push(...p.fromBufferAttribute(at.position,v).applyMatrix4(mesh.bindMatrix).applyMatrix4(skeleton.boneInverses[b]))}
 if(!pts.length)continue
 const copy=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.MeshBasicMaterial({visible:false}));skeleton.bones[b].add(copy);out.push(copy)
 }
 return out
}
// A light copy for the pointer: corners that share a cell (15 mm on the head, 40 mm on the body) are joined, which leaves a small part of the triangles.
function coarse(m){
 if(!m.geometry.attributes.position||m.geometry.index)return m
 const a=m.geometry.attributes.position,cells=new Map(),pts=[],size=m.parent===head?.015:.04,seen=new Set()
 const corner=i=>{const k=[a.getX(i),a.getY(i),a.getZ(i)].map(x=>Math.round(x/size)).join();if(!cells.has(k))cells.set(k,i);return cells.get(k)}
 for(let i=0;i<a.count;i+=3){const t=[corner(i),corner(i+1),corner(i+2)];const id=t.slice().sort().join();if(new Set(t).size===3&&!seen.has(id)){seen.add(id);for(const v of t)pts.push(a.getX(v),a.getY(v),a.getZ(v))}}
 const o=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),m.material);Object.assign(o.userData,m.userData);m.parent.add(o);return o
}
// Fit a smooth patch to the surface around a point: 25 rays, all of which must land. Heights are along the normal.
function patch(parent,at,normal,k){
 const size=.1*k,n=normal.clone(),from=new T.Vector3(),dir=new T.Vector3(),there=new T.Vector3();let fit=null
 for(let pass=0;pass<3;pass++){
 const t=new T.Vector3(0,1,0).cross(n).normalize(),b=n.clone().cross(t),hs=[]
 for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){
 from.copy(at).addScaledVector(t,i*size/2).addScaledVector(b,j*size/2).addScaledVector(n,.2*k)
 ray.set(parent.localToWorld(there.copy(from)),dir.copy(n).negate().transformDirection(parent.matrixWorld))
 const got=ray.intersectObjects(solids,false)[0];if(!got||got.object.userData.hair)return null
 const h=.2*k-parent.worldToLocal(got.point).distanceTo(from);if(h<-.2*k)return null
 hs.push([i/2,j/2,h])
 }
 // orthogonal on this grid, so each term is a plain average
 const sum=f=>{let a=0,c=0;for(const [u,v,h] of hs){const q=f(u,v);a+=q*h;c+=q*q}return a/c}
 const c=[sum(()=>1),sum(u=>u),sum((u,v)=>v),sum(u=>u*u-.5),sum((u,v)=>u*v),sum((u,v)=>v*v-.5)]
 const high=(u,v)=>c[0]+c[1]*u+c[2]*v+c[3]*(u*u-.5)+c[4]*u*v+c[5]*(v*v-.5)
 fit={size,n:n.clone(),t,b,high,rough:Math.max(...hs.map(([u,v,h])=>Math.abs(h-high(u,v))))}
 n.addScaledVector(t,-c[1]/size).addScaledVector(b,-c[2]/size).normalize()
 }
 return fit
}
// A point on the head as [side, up, front], in half eye distances from the point between the eyes. His left is positive.
function onFace(at){
 const l=head.worldToLocal(bones.eye_l.getWorldPosition(new T.Vector3())),r=head.worldToLocal(bones.eye_r.getWorldPosition(new T.Vector3()))
 const half=l.distanceTo(r)/2,side=l.clone().sub(r).normalize(),front=side.clone().cross(new T.Vector3(0,1,0)).normalize(),up=front.clone().cross(side),q=at.clone().sub(l.add(r).multiplyScalar(.5)).divideScalar(half)
 return [q.dot(side),q.dot(up),q.dot(front)]
}
// Eyes with brows, nose and mouth stay clear of stickers.
function clear(at){
 const [u,y,front]=onFace(at),x=Math.abs(u),near=(cx,cy,rx,ry)=>Math.hypot((x-cx)/rx,(y-cy)/ry)<1
 return front>-1.4&&!near(1,.4,1.13,1.1)&&!near(0,-.55,.88,.95)&&!near(0,-2.05,1.5,.75)
}
// Which part of him was touched. The limits sit between the features, so they hold while the face is reshaped.
function zone({point,object}){
 const [u,y,front]=onFace(head.worldToLocal(point.clone())),x=Math.abs(u),side=u<0?-1:1
 const name=y<-4?'body':object.userData.ear||front<-1.7&&x>1.5&&y<1&&y>-2.3?'ear':object.userData.hair?'hair':y>.4?'brow':y>-.5&&x>.35&&x<1.8?'eye':y>-1.4?x<.75?'nose':'cheek':y>-2.45?x<1.4?'mouth':'cheek':x<1.5?'chin':'cheek'
 return {name,side}
}
// Stick to a new spot when it is smooth, free and clear of the face's features. Otherwise the sticker goes home.
function reseat(s,e){
 aimAt(e);ray.setFromCamera(mouse,camera)
 const view=ray.ray.direction.clone(),got=ray.intersectObjects(solids,false)[0];if(!got||got.object.userData.hair)return false
 const k=s.k,parent=[head,...stickers.map(o=>o.home.parent)].find(o=>{for(let q=got.object;q;q=q.parent)if(q===o)return true}),spot=new T.Vector3()
 if(!parent)return false
 const at=parent.worldToLocal(got.point.clone()),wide=o=>{const g=o.ghosts[0].geometry;if(!g.boundingSphere)g.computeBoundingSphere();return g.boundingSphere.radius},near=(o,where)=>where.parent.localToWorld(spot.copy(where.rest)).distanceTo(got.point)<.85*(wide(s)+wide(o))*parent.getWorldScale(new T.Vector3()).x
 if(parent===head&&!clear(at))return false
 if(stickers.some(o=>o!==s&&(near(o,{parent:o.node.parent,rest:o.rest})||near(o,o.home))))return false
 const old=s.home.fit??=patch(s.home.parent,s.home.rest,s.home.normal,k)
 const n=view.transformDirection(parent.matrixWorld.clone().invert()).negate()     // start from the view: a single knitted rib can face anywhere
 const now=old&&patch(parent,at,n,k);if(!now||now.rough>.03*k)return false
 // same upright angle as at home, only the bend of the surface changes
 const lift=now.high(0,0)+.008*k,rest=at.addScaledVector(now.n,lift)
 const face=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(now.t,now.b,now.n).multiply(new T.Matrix4().makeBasis(old.t,old.b,old.n).transpose())).multiply(s.home.face)
 settle(s,parent,rest,now.n,face,(u,v)=>now.high(u,v)-now.high(0,0)-old.high(u,v)+old.high(0,0));return true
}
// Give a sticker its new seat. It keeps its place in the air and springs there.
function settle(s,parent,rest,normal,face,bend){
 const p=s.node.getWorldPosition(new T.Vector3()),turn=s.node.parent.getWorldQuaternion(new T.Quaternion()),{fit}=s.home
 if(parent!==s.node.parent){s.turn.premultiply(turn).premultiply(parent.getWorldQuaternion(new T.Quaternion()).invert());parent.add(s.node);s.vel.set(0,0,0)}
 s.pos.copy(parent.worldToLocal(p)).sub(rest);s.rest.copy(rest);s.normal.copy(normal);s.face.copy(face)
 if(fit)for(const o of s.skins){
 const a=o.geometry.attributes.position,out=s.home.normal.clone().applyQuaternion(s.home.face.clone().invert());s.flat??=new Map();if(!s.flat.has(o))s.flat.set(o,a.array.slice());a.array.set(s.flat.get(o))
 if(bend)for(let i=0;i<a.count;i++){const h=bend(p.fromBufferAttribute(a,i).applyQuaternion(s.home.face).dot(fit.t)/fit.size,p.dot(fit.b)/fit.size);p.fromBufferAttribute(a,i).addScaledVector(out,h);a.setXYZ(i,p.x,p.y,p.z)}
 a.needsUpdate=true;o.geometry.computeBoundingSphere()
 }
 for(const g of s.ghosts){parent.add(g);g.geometry.computeBoundingSphere();g.position.copy(rest);g.quaternion.copy(face)}
}
function goHome(s){const {parent,rest,normal,face}=s.home;settle(s,parent,rest,normal,face)}
// Spring each sticker back to the face. Hover lifts an edge, a drag peels it off.
function stick(dt,still){
 const {held}=touch
 if(touch.held)drag()
 for(const s of stickers){
 const hover=s===touch.over&&!touch.held,mine=s===touch.held&&s.pulled
 if(!mine)s.goal.copy(s.normal).multiplyScalar(s===held?.05*s.k:hover?.035*s.k:0)
 const peel=mine?.85:s===held||hover?.3:0
 if(still){s.pos.copy(s.goal);s.peel=peel;s.spin=0}
 else for(let n=0;n<4;n++){
 const h=dt/4
 s.vel.addScaledVector(s.goal.clone().sub(s.pos),(mine?420:190)*h).multiplyScalar(Math.exp(-(mine?26:9)*h));s.pos.addScaledVector(s.vel,h)
 s.peelV=(s.peelV+(peel-s.peel)*260*h)*Math.exp(-13*h);s.peel+=s.peelV*h
 }
 // never sink into the skin while it bounces
 const depth=s.pos.dot(s.normal);if(depth<0)s.pos.addScaledVector(s.normal,-depth)
 s.spin*=Math.exp(-dt*4.5)
 s.node.position.copy(s.rest).add(s.pos).addScaledVector(s.normal,.16*s.k*Math.sin(Math.min(1,Math.abs(s.spin)/6.28)*Math.PI))
 s.turn.slerp(s.face,still?1:1-Math.exp(-dt*14))
 s.node.quaternion.setFromAxisAngle(s.normal,s.spin).multiply(s.turn)
 s.node.scale.setScalar(1+.12*clamp(s.peel*2))
 for(const o of s.skins)if(o.morphTargetInfluences)o.morphTargetInfluences[0]=clamp(s.peel,-.15,1)
 }
}
const plane=new T.Plane(),point=new T.Vector3()
function drag(){
 const front=head.getWorldPosition(point).z+1.1*touch.held.k*head.getWorldScale(point).x
 touch.held.node.getWorldPosition(point);plane.setFromNormalAndCoplanarPoint(new T.Vector3(0,0,1),new T.Vector3(0,0,Math.max(point.z,front)))
 ray.setFromCamera(mouse,camera)
 if(touch.held.pulled&&ray.ray.intersectPlane(plane,point))touch.held.goal.copy(touch.held.node.parent.worldToLocal(point)).sub(touch.held.rest)
}

const mind=V()
function aimAt(e){mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)}
// The nearest part of him or sticker under the pointer. A sticker wins over the skin it lies on.
export function hit(e){
 aimAt(e);ray.setFromCamera(mouse,camera)
 const all=ray.intersectObjects(targets,false),got=all.find(x=>x.object.userData.sticker&&x.distance<all[0].distance+.03)||all[0]
 return got&&{sticker:got.object.userData.sticker,felt:got.object.userData.solid?zone(got):null}
}
export function grab(s){touch.held=s;s.pulled=false;s.goal.copy(s.normal).multiplyScalar(.05*s.k)}
export function letGo(e,done){const s=touch.held;touch.held=null;if(s?.pulled){s.pulled=false;if(!done||!reseat(s,e))goHome(s)}}
export function pullTo(e){aimAt(e)}

// ---------- face ----------
// Three layers: the mood of the scene with small drifts, what he feels under the pointer, and a reaction. Their sum is only
// the goal of a spring per muscle, so nothing can snap and everything returns to rest. _L is his own left.
const FACE=['Blink_L','Blink_R','Squint_L','Squint_R','Smile_L','Smile_R','BrowUp_L','BrowUp_R','BrowDown','MouthOpen','Oh','Puff','Sneer','Grin','LookSoft']
// Written for his left side and mirrored for the right. ms: how long it is held. look: where the eyes go, right and down positive.
// yaw, pitch and roll turn the head, cross turns the eyes inwards, buzz twitches the moustache, ha shakes him with laughter.
const POSE={
 nose:{ms:900,Sneer:1,Squint_L:.55,Squint_R:.5,BrowDown:.4,Smile_L:.15,pitch:-.06,cross:.2,look:[0,.35]},
 cheek:{ms:1000,Puff:1,BrowUp_L:.6,BrowUp_R:.45,yaw:-.1,roll:.05,look:[.75,.35]},
 eye:{ms:750,Blink_L:1,Squint_L:.3,Smile_L:.85,Smile_R:.4,BrowUp_R:.3,roll:-.09},
 brow:{ms:1000,BrowUp_L:1,Smile_R:.55,Squint_R:.35,roll:.05,look:[.1,-.25]},
 mouth:{ms:1000,buzz:1,Oh:.35,Sneer:.25,BrowUp_L:.25,BrowUp_R:.35,look:[0,.6]},
 chin:{ms:1100,Smile_L:.35,Smile_R:.8,Squint_L:.3,Squint_R:.4,BrowUp_L:.5,pitch:-.14,look:[0,.5]},
 hair:{ms:1200,BrowUp_L:.95,BrowUp_R:.85,Oh:.4,pitch:-.13,look:[.15,-1]},
 ear:{ms:1000,Squint_L:.6,Smile_L:.8,Smile_R:.5,BrowUp_R:.4,yaw:.08,roll:-.14,look:[.9,0]},
 body:{ms:900,Smile_R:.5,BrowUp_L:.5,pitch:.09,look:[.2,.8]},
 laugh:{ms:1900,Smile_L:.9,Smile_R:.9,MouthOpen:.55,Squint_L:.65,Squint_R:.6,BrowUp_L:.2,BrowUp_R:.15,pitch:-.09,ha:1},
 hello:{ms:750,BrowUp_L:.8,BrowUp_R:.65,Smile_L:.5,Smile_R:.65},
 bye:{ms:900,BrowUp_L:.45,BrowUp_R:.15,Smile_R:.4,roll:.04},
 rest:{Smile_L:.75,Smile_R:.8,Squint_L:.35,Squint_R:.35},
 peel:{BrowUp_L:.85,BrowUp_R:.7,Oh:.4,MouthOpen:.1},
 dream:{Blink_L:.2,Blink_R:.22,BrowUp_L:.2,BrowUp_R:.1,Smile_L:.1,Smile_R:.25,roll:.04}
}
const muscle={};for(const k of [...FACE,'yaw','pitch','roll','cross','buzz','ha'])muscle[k]={x:0,v:0}
let act=null,tickle=0,dream=0,greeted=0,feltAt=0,feltName='',seen=performance.now()
const pull=(pose,side,k)=>side>0?pose[k]||0:k==='yaw'||k==='roll'?-(pose[k]||0):pose[/_[LR]$/.test(k)?k.slice(0,-1)+(k.endsWith('L')?'R':'L'):k]||0
export function react(name,side){act={name,side,pose:POSE[name],until:performance.now()+POSE[name].ms}}
export function greet(){const now=performance.now();if((!greeted||now-greeted>5000)&&!(act?.until>now)){greeted=now;react('hello',1)}}

// Each poke adds to the tickle. Around the fifth quick one he cannot hold it any longer.
export function poke({name,side}){
 tickle+=1;if(tickle>4){tickle=4;name='laugh'}
 // A repeated poke gives way for a moment, so it reads as a new one.
 if(act?.name===name&&name!=='laugh')for(const k in muscle)muscle[k].v-=3*muscle[k].x
 react(name,side)
}
function feelings(mood,now,t,dt,still){
 const {feel,over,held}=touch
 if(act&&now>act.until)act=null
 if(feel?.name!==feltName){feltName=feel?.name;feltAt=now}
 if(feel||over||held||act)seen=now
 tickle*=Math.exp(-dt*.3)
 const lonely=now-seen>12000;dream+=((lonely?1:0)-dream)*(1-Math.exp(-dt*(lonely?.9:5)))
 const layers=still?[]:[[POSE.dream,1,.5*dream]]
 if(!still){
  if(feel){layers.push([{...POSE[feel.name],Blink_L:0,buzz:0},feel.side,.32],[POSE.rest,1,.6*smooth((now-feltAt-700)/900)])}
  if(over||held)layers.push([POSE.peel,1,held?.9:.6])
  if(act)layers.push([act.pose,act.side,1])
 }
 let n=0
 for(const k in muscle){
  const o=muscle[k],shape=n<FACE.length;n++
  let goal=mood[k]||0
  // slow drifts with unrelated periods, so the two sides never match and nothing loops
  if(!still&&shape&&/^(Smile|Squint|BrowUp)/.test(k))goal+=.045*Math.sin(t*(.31+.053*n)+n*2.4)+.03*Math.sin(t*(.83+.037*n)+n)
  if(!still&&k.startsWith('Smile'))goal+=.12*Math.min(4,tickle);if(!still&&k.startsWith('Squint'))goal+=.07*Math.min(4,tickle)
  for(const [pose,side,weight] of layers)goal=goal*(1-.85*weight)+pull(pose,side,k)*weight
  if(shape)goal=clamp(goal)
  if(still){o.x=goal;o.v=0;continue}
  const stiff=(k.startsWith('Blink')?300:k.startsWith('Brow')?180:shape?140:80)*(act?1:.5);spring(o,goal,stiff,2*Math.sqrt(stiff),dt)
 }
}
// Write the muscles to the model. Older files have Smile, Smirk (his right) and BrowUp instead of a key per side.
function show(shut,t){
 const v={};for(const k of FACE)v[k]=muscle[k].x
 const twitch=muscle.buzz.x*Math.sin(t*27),laugh=muscle.ha.x*Math.sin(t*23)
 v.Smile_L+=.3*twitch;v.Smile_R-=.3*twitch;v.Sneer+=.2*twitch;v.MouthOpen+=.16*laugh
 v.Blink_L=Math.max(v.Blink_L,shut);v.Blink_R=Math.max(v.Blink_R,shut)
 if(!morphs.Grin){v.Smile_L=Math.max(v.Smile_L,v.Grin);v.Smile_R=Math.max(v.Smile_R,v.Grin);v.MouthOpen+=.25*v.Grin}
 if(!morphs.Smile_L){
  v.Smile=Math.min(v.Smile_L,v.Smile_R);v.Smirk=Math.max(0,v.Smile_R-v.Smile_L);v.BrowUp=Math.max(v.BrowUp_L,v.BrowUp_R)
  for(const k of ['L','R'])v['Blink_'+k]=Math.max(v['Blink_'+k],.35*v['Squint_'+k]+.2*v.Sneer);v.BrowDown+=.5*v.Sneer;v.MouthOpen+=.45*v.Oh
 }
 for(const k in v)morphs[k]?.forEach(([list,i])=>list[i]=clamp(v[k]))
}

// ---------- body ----------
const a=V(),b=V(),c=V(),g=V(),n=V(),pole=V(),elbow=V(),qa=new T.Quaternion(),qb=new T.Quaternion(),e=new T.Euler()
// A turn seen from his own front, rewritten in the bone's own axes.
function local(bone,yaw,pitch,roll){const f=bone.userData.face;return qa.copy(f).invert().multiply(qb.setFromEuler(e.set(pitch,yaw,roll,'YXZ'))).multiply(f)}
function swing(bone,from,to){ // turn a bone in the world so that one direction becomes another
 qa.setFromUnitVectors(from.normalize(),to.normalize());bone.parent.getWorldQuaternion(qb)
 bone.quaternion.premultiply(qb).premultiply(qa).premultiply(qb.invert());bone.updateMatrixWorld(true)
}
// Two-bone reach. The elbow keeps the side it already bends to. w fades between the clip and the goal.
function reach(side,to,w){
 const U=bones['upperarm_'+side],L=bones['lowerarm_'+side],H=bones['hand_'+side];if(!U||w<.002)return
 U.getWorldPosition(a);L.getWorldPosition(b);H.getWorldPosition(c)
 const u=a.distanceTo(b),l=b.distanceTo(c);g.copy(c).lerp(to,w).sub(a);const d=clamp(g.length(),Math.abs(u-l)*1.15+.02,(u+l)*.985);n.copy(g).normalize()
 pole.copy(b).sub(a);pole.y-=.04;pole.addScaledVector(n,-pole.dot(n)).normalize()
 const cos=clamp((u*u+d*d-l*l)/(2*u*d),-1,1);elbow.copy(n).multiplyScalar(u*cos).addScaledVector(pole,u*Math.sqrt(1-cos*cos))
 swing(U,b.sub(a),elbow);L.getWorldPosition(b);H.getWorldPosition(c);g.copy(a).addScaledVector(n,d);swing(L,c.sub(b),g.sub(b))
}
export const hand=(side,out)=>(bones['hand_'+side]||root).getWorldPosition(out)
let gx=0,gy=0,px=0,py=0,faceYaw=0,facePitch=0,blink=1e9,blinkAt=0
const lookAt=V()
/* state: pos [x,y,z], yaw, tilt [pitch, roll], clips [[name, weight, seconds]], mood {}, look (a point or null), gaze (how much
   the head joins, 0 to 1), hands {l:[point, weight], r:[...]}, props [names].
   dt is 0 for a second picture in the same frame, so the springs do not run twice. */
export function place(state,{now,t,dt,still,flip}){
 if(!model)return
 const {pos=[0,0,0],yaw=0,tilt=[0,0],clips:play=[['Float',1,t]],mood={},gaze=1}=state
 root.position.set(...pos);root.rotation.set(tilt[0],yaw,tilt[1],'YXZ');root.visible=state.show!==false
 for(const k in pose)bones[k].quaternion.copy(pose[k])     // undo last frame's additions: the mixer skips values that did not change
 let sum=0;for(const k in clips)clips[k].w=0
 for(const [name,w,at] of play){const o=clip(name);if(!o||w<=0)continue;const d=o.getClip().duration;if(o.w<w)o.time=(meta[name]?.loop??(name in LOOPS))?((at%d)+d)%d:clamp(at,0,d-1e-4);o.w+=w;sum+=w}
 for(const k in clips)clips[k].setEffectiveWeight(clips[k].w/(sum||1))
 mixer.update(0)
 for(const k in pose)pose[k].copy(bones[k].quaternion)
 root.updateMatrixWorld(true)
 const air=still?0:Math.sin(t*1.45)+.3*Math.sin(t*2.9+1)
 if(dt||still)feelings(mood,now,t,dt,still)
 const shake=muscle.ha.x*Math.sin(t*23);bones.spine_03?.quaternion.multiply(local(bones.spine_03,0,-.009*air+.012*shake,0))
 // where the face points now, seen from his own front
 head.getWorldQuaternion(qb).premultiply(root.getWorldQuaternion(qa).invert()).multiply(qa.copy(head.userData.face).invert());a.set(0,0,1).applyQuaternion(qb);faceYaw=Math.atan2(a.x,a.z);facePitch=-Math.asin(clamp(a.y,-1,1))
 if(dt||still){
  let sx=0,sy=0
  if(act?.pose.look){sx=act.pose.look[0]*act.side;sy=act.pose.look[1]}
  else if(state.look){
   lookAt.copy(state.look);root.worldToLocal(lookAt);lookAt.sub(root.worldToLocal(a.copy(skull)))
   const y=Math.atan2(lookAt.x,lookAt.z)-faceYaw,turn=Math.atan2(Math.sin(y),Math.cos(y)),can=1-smooth((Math.abs(turn)-1.7)/.8)     // behind his back he gives up instead of swinging round
   sx=can*clamp(turn/.8,-1,1);sy=can*clamp((Math.atan2(-lookAt.y,Math.hypot(lookAt.x,lookAt.z))-facePitch)/.8,-1,1)
  }
  if(still)gx=px=sx,gy=py=sy
  else{const lead=1-Math.exp(-dt*17),lag=1-Math.exp(-dt*4.6);if(Math.abs(sx-gx)>.75&&blink>900&&Math.random()<.2)blinkAt=now;gx=mix(gx,sx,lead);gy=mix(gy,sy,lead);px=mix(px,gx,lag);py=mix(py,gy,lag)}
  blink+=1000*Math.min(dt,.04)/(1+dream);if(now>blinkAt&&blink>290){blink=0;blinkAt=now+(Math.random()<.18?300:1700+3900*Math.random())}
 }
 const {yaw:my,pitch:mp,roll:mr,cross}=muscle
 head.quaternion.multiply(local(head,px*.5*gaze+my.x,.3*py*gaze+mp.x+.007*air+.014*shake,-.05*px*gaze+mr.x))
 for(const [k,s] of [['eye_l',-1],['eye_r',1]])if(bones[k])bones[k].quaternion.copy(bones[k].userData.rest).multiply(local(bones[k],clamp(gx*.26+(gx-px)*.25,-.42,.42)+s*cross.x,clamp(gy*.17+(gy-py)*.14,-.26,.26),0))
 root.updateMatrixWorld(true)
 if(state.hands)for(const s of ['l','r'])if(state.hands[s])reach(s,...state.hands[s])
 if(dt||still)show(still?0:blink<80?smooth(blink/80):1-smooth((blink-110)/160),t)
 head.localToWorld(skull.copy(mind))
 carry(state.props||[],state)
}
export const LOOPS={Float:1,Type:1,Drag:1,Walk:1,WalkCase:1,StairsUp:1,SitTrain:1,Conduct:1,PhoneTalk:1,Hammer:1,Lift:1,SitRoof:1,Present:1,Glide:1}
export {stick}

// ---------- things he carries ----------
// Simple versions until props.glb arrives. Each one follows his bones after the pose is done.
const props={},p1=V(),p2=V(),up=V(0,1,0),frame=new T.Matrix4()
const MAKE={
 Phone:()=>new Kit().round(.075,.155,.012,.012,0x15131c,[0,0,0]).round(.066,.14,.004,.008,0x7ef0ff,[0,0,.007],[0,0,0],2.2).group(),
 Hammer:()=>new Kit().tube(.014,.017,.42,0xb98a5a,[0,.1,0]).round(.17,.075,.075,.015,0x9aa3b5,[0,.32,0]).group({metal:.3}),
 Barbell:()=>{const k=new Kit().tube(.014,.014,2,0xc9ced9,[0,0,0],[0,0,Math.PI/2]);for(const s of [-1,1]){k.tube(.225,.225,.05,0xd6293a,[s*.72,0,0],[0,0,Math.PI/2],0,36).tube(.19,.19,.04,0x20222c,[s*.78,0,0],[0,0,Math.PI/2],0,36).tube(.14,.14,.035,0xf2c230,[s*.825,0,0],[0,0,Math.PI/2],0,30).tube(.03,.03,.05,0xc9ced9,[s*.87,0,0],[0,0,Math.PI/2])}return k.group({rough:.45,metal:.25})},
 Mask:()=>{const g=new T.SphereGeometry(.088,28,16,Math.PI*.12,Math.PI*.76,Math.PI*.28,Math.PI*.46);g.rotateY(Math.PI);g.scale(1,1.05,.95);const o=new T.Group();o.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x9fdcf0,roughness:.85,side:T.DoubleSide})));return o},
 Backpack:()=>new Kit().round(.32,.46,.18,.07,0x2b2f3a,[0,0,0]).round(.25,.2,.07,.03,0x39404f,[0,-.09,-.11]).box(.2,.012,.01,0xe0a13a,[0,.03,-.148]).group(),
 Suitcase:()=>{ // its back with the two rods looks at him, so +z is his walking direction. The handle slides: see pull()
  const k=new Kit().round(.38,.5,.22,.055,0xc23a2c,[0,.31,0]).round(.17,.03,.03,.012,0x1a1a20,[0,.6,0]).box(.02,.05,.02,0x1a1a20,[-.075,.575,0]).box(.02,.05,.02,0x1a1a20,[.075,.575,0]).round(.05,.025,.012,.004,0xe8c56a,[0,.4,-.112])
  for(const x of [-.135,-.08,-.027,.027,.08,.135])for(const z of [-.111,.111])k.round(.018,.4,.008,.004,0x9c2b20,[x,.31,z])
  for(const x of [-.17,.17])for(const y of [.09,.53])for(const z of [-.09,.09])k.ball(.035,0x23202a,[x,y,z],0,12)
  for(const x of [-.13,.13])for(const z of [-.075,.075])k.tube(.03,.03,.03,0x15151a,[x,.03,z],[0,0,Math.PI/2])
  const g=k.group({rough:.38}),pull=new Kit().box(.014,.42,.014,0xc4c8d2,[-.075,-.21,0]).box(.014,.42,.014,0xc4c8d2,[.075,-.21,0]).round(.19,.03,.032,.012,0x15151a,[0,0,0]).group({rough:.35,metal:.3})
  pull.position.set(0,.74,.075);g.userData.pull=pull;g.add(pull);return g},
 Laptop:()=>new Kit().round(.34,.015,.24,.006,0x9aa0ad,[0,0,0]).group()
}
const HOLD={
 Phone(o){hand('r',p1);o.position.copy(p1);o.quaternion.copy(root.quaternion).multiply(qa.setFromEuler(e.set(-.2,-.9,.12)))},
 Hammer(o){hand('r',p1);bones.lowerarm_r.getWorldPosition(p2);o.position.copy(p1);p2.sub(p1).negate().normalize();n.set(0,0,1).applyQuaternion(root.quaternion);o.quaternion.setFromUnitVectors(up,g.copy(n).addScaledVector(up,.8).normalize())},
 Barbell(o){hand('l',p1);hand('r',p2);o.position.copy(p1).add(p2).multiplyScalar(.5);o.quaternion.setFromUnitVectors(n.set(1,0,0),p1.sub(p2).normalize())},
 Mask(o,s){const w=s.mask??1;o.quaternion.copy(head.getWorldQuaternion(qa)).multiply(qb.copy(head.userData.face).invert());o.position.set(0,-.075,.02+.02*(1-w)).applyQuaternion(o.quaternion).add(skull);if(w<1){hand('r',p1);o.position.lerp(p1,1-w)}},
 Backpack(o){const b=bones.spine_03;o.quaternion.copy(b.getWorldQuaternion(qa)).multiply(qb.copy(b.userData.face).invert());b.getWorldPosition(p1);o.position.set(0,.1,-.24).applyQuaternion(o.quaternion).add(p1)},
 // Held at the palm. Rolling: the line from the wheels to the hand tips it. carry lifts it by the short grip, stand leaves it at a place.
 Suitcase(o,s){
  const {stand=0,carry=0,at,yaw=0}=s.case||{},pull=o.userData.pull,palm=bones.hand_r.localToWorld(p1.set(-.0242,.1141,.0126))
  n.set(0,0,1).applyQuaternion(root.quaternion).setY(0).normalize()
  p2.copy(palm).addScaledVector(n,-.46);p2.y=root.position.y+.03
  const y=g.copy(palm).sub(p2),reach=y.length();y.divideScalar(reach);const x=elbow.crossVectors(y,n).normalize(),z=pole.crossVectors(x,y)
  o.quaternion.setFromRotationMatrix(frame.makeBasis(x,y,z));o.position.copy(p2).addScaledVector(z,-.075).addScaledVector(y,-.03);let tall=reach+.03
  if(carry){qa.setFromAxisAngle(up,Math.atan2(n.x,n.z)+Math.PI/2);o.quaternion.slerp(qa,carry);o.position.lerp(p2.copy(palm).addScaledVector(up,-.6),carry);tall=mix(tall,.62,carry)}
  if(stand){qa.setFromAxisAngle(up,yaw);o.quaternion.slerp(qa,stand);o.position.lerp(at,stand);tall=mix(tall,.74,stand)}
  if(pull)pull.position.y=clamp(tall,.61,.95)
 },
 Laptop(o){hand('l',p1);o.position.copy(p1)}
}
export const propRoot=new T.Group()
export function equip(gltf){for(const n in MAKE){const o=gltf.scene.getObjectByName(n);if(!o)continue;props[n]?.removeFromParent();o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});props[n]=o;propRoot.add(o)}}
function carry(list,state){
 for(const n in props)props[n].visible=list.includes(n)&&root.visible
 for(const n of list){if(!props[n]){props[n]=MAKE[n]();propRoot.add(props[n])}props[n].visible=root.visible;HOLD[n](props[n],state)}
}
