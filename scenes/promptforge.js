import {grip} from './grip.js'
// 11. Prompt Forge. Straight down on a storm of notes, then a drop to the anvil: every blow presses them into one clean block.
import {T,V,Kit,ramp,rnd,mix,smooth,canvas,plate,slab,glow,dots,clamp} from '../kit.js'
import {stage} from './stage.js'
const N=34,m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=V(),s=V()
const scribble=()=>canvas(256,320,(x,w,h)=>{x.fillStyle='#fff6df';x.fillRect(0,0,w,h);x.strokeStyle='#4a3b6b';x.lineCap='round';for(let i=0;i<13;i++){x.lineWidth=3+3*rnd(i);x.beginPath();const y=34+i*21;x.moveTo(24,y);for(let k=1;k<18;k++)x.lineTo(24+k*(8+5*rnd(i+3)),y+Math.sin(k*2.1+i)*7*rnd(k+i*3));x.stroke()}x.strokeStyle='#ff4f6d';x.lineWidth=6;x.beginPath();x.ellipse(120,150,78,34,-.2,0,7);x.stroke();x.beginPath();x.moveTo(40,250);x.lineTo(210,226);x.stroke()})
const neat=()=>canvas(512,320,(x,w,h)=>{x.fillStyle='#1c0f33';x.fillRect(0,0,w,h);const c=['#ffd36b','#8ff0ff','#c7a1ff','#8dffb0'];for(let i=0;i<4;i++){x.fillStyle=c[i];x.beginPath();x.roundRect(36,34+i*68,92,20,10);x.fill();x.fillStyle='#ffffffd0';for(let k=0;k<2;k++){x.beginPath();x.roundRect(150,34+i*68+k*22,300-90*rnd(i*2+k),9,5);x.fill()}}})
export default {
 id:'promptforge',name:'Prompt Forge',set:'projects',len:2.7,stop:.6,beat:[.32,.86],side:'right',out:['hammer',.7],zoom:1.5,
 cam:[[0,.25,5.2,.9,0,.9,.35,38,.5],[.22,.6,3.9,1.7,0,.95,.35,38,.3],[.5,1.45,1.55,3.4,-.05,1.09,.1,38,0],[1,2.5,1.0,2.2,-.02,1.12,.15,36,-.03]],
 light:{key:['#ffe2bd',2.8],pink:['#ff6a2c',7],violet:['#7a4dff',5],hemi:['#ffdcb8','#2b1636',.7],sky:['#2a0a06','#b8431a','#1c0705'],env:.45,lamps:[['#ffb04a',.85,0,1.05,.65,2.6]]},
 hero:(t,{time})=>({clips:[['Hammer',1,time]],gaze:.5,look:t<.7?AT:undefined,mood:{BrowDown:.45*(1-ramp(t,.6,.75)),Squint_L:.25,Squint_R:.25,Smile_R:.35+.3*ramp(t,.6,.75),Smile_L:.1+.45*ramp(t,.6,.75),Grin:.6*ramp(t,.65,.8)}}),
 build(){
  const fx=new T.Group(),notes=new T.InstancedMesh(new T.PlaneGeometry(.22,.275),new T.MeshBasicMaterial({map:scribble(),side:T.DoubleSide}),N);notes.frustumCulled=false
  const block=new T.Group(),edge=new T.Mesh(slab(.18,.14,.07,.015),new T.MeshBasicMaterial({color:new T.Color('#ff9a3d').multiplyScalar(1.7)})),face=new T.Mesh(plate(.165,.125,.012),new T.MeshBasicMaterial({map:neat()}));face.position.z=.036;block.add(edge,face);block.rotation.x=-Math.PI/2
  const sparks=dots(90,i=>({p:[0,0,0],c:i%3?'#ffb84d':'#fff1c9',s:.016+.02*rnd(i),f:rnd(i+50)}),{uniforms:{hit:{value:0},at:{value:AT}},move:'float w=f*6.283*7.;p=at+vec3(cos(w)*(.3+f),.5+fract(f*17.)*1.3,sin(w)*(.3+f))*hit*.9-vec3(0.,hit*hit*1.6,0.);a=1.-hit;'})
  const halo=glow('#ff8a2a',1.8,.6);halo.position.copy(AT);const hammer=new Kit().tube(.016,.019,.36,0xa25835,[0,.07,0]).round(.082,.083,.15,.012,0x737890,[0,.24,-.036]).round(.086,.088,.018,.009,0xd5d9ed,[0,.24,.029]).group({metal:.48})
  const stand=new Kit().tube(.19,.25,.5,0x704132,[0,.25,.53]).round(.5,.18,.24,.035,0x5e6076,[0,.59,.53]).group()
  fx.add(notes,block,sparks,halo,hammer,stand);return {fx,notes,block,sparks,halo,hammer,stand}
 },
 update(t,{o,set,time,hero}){
  stage(set,'Forge',time)
  if(!grip(hero,'Hammer','Hammer',o.hammer))hero.hand('r',o.hammer.position)
  o.stand.visible=!set?.at?.Move_Block
  if(set?.at?.Move_Block){
   set.at.Move_Block.visible=false
   if(set.at.Move_Sparks)set.at.Move_Sparks.visible=false
   for(let i=0;i<N;i++){const note=set.at['Move_Note_'+String(i).padStart(2,'0')];if(note)note.visible=false}
  }
  const L=hero.lasts('Hammer'),beat=((time-(hero.meta.Hammer?.events?.strike??0))%L+L)%L/L,hot=Math.exp(-beat*6),done=ramp(t,.2,.62)
  for(let i=0;i<N;i++){const k=smooth(clamp((done*1.5-rnd(i)*.5))),a=i*2.4+time*.35*(rnd(i+7)-.3)+t*2,r=1.0+1.1*rnd(i+20);p.set(Math.cos(a)*r,1.0+1.5*rnd(i+40)+.12*Math.sin(time+i),Math.sin(a)*r-.1);p.lerp(AT,k);p.y+=Math.sin(k*3.14)*.35;q.setFromEuler(e.set(-1.2+Math.sin(time*.7+i)*.8*(1-k),a*2,Math.cos(time*.5+i)*.6*(1-k)));o.notes.setMatrixAt(i,m.compose(p,q,s.setScalar(k>.985?0:1-.55*k)))}
  o.notes.instanceMatrix.needsUpdate=true;const lift=ramp(t,.84,.98);o.block.position.copy(AT);o.block.position.y+=-.035+lift*.35;o.block.rotation.x=mix(-Math.PI/2,-.35,lift);o.block.scale.set(.55+.45*done,.55+.45*done,1-.12*hot);o.block.scale.multiplyScalar(1+lift)
  o.sparks.material.uniforms.hit.value=Math.min(1,beat*2.4);o.halo.material.opacity=.25+.7*hot
 }
}
export const AT=V(0,.75,.53)
