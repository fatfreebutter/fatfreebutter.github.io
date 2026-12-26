import {grip} from './grip.js'
// 10. Voice agent. Close on the ringing phone, then a spiral out while his voice becomes light.
import {T,V,ramp,TAU,glow,mix,smooth} from '../kit.js'
import {stage} from './stage.js'
const N=132,m=new T.Matrix4(),q=new T.Quaternion(),up=V(0,1,0),c=new T.Color(),s=V(),p=V()
// speech-like loudness: syllables inside phrases
const loud=x=>(.35+.65*Math.abs(Math.sin(x*3.1)*Math.sin(x*1.27+1)))*(.3+.7*smooth(.5+1.2*Math.sin(x*.62)))
export default {
 id:'work',name:'Voice Agent',set:'projects',len:2.7,stop:.58,beat:[.3,.86],side:'left',push:.4,out:['wave',.8],zoom:1.5,
 cam:[[0,-.95,1.62,.75,-.08,1.55,.05,30,.08],[.2,-.75,1.6,1.15,-.04,1.52,0,32,.03],[.55,-.5,1.7,3.9,.05,1.3,0,36,0],[.8,1.5,1.9,3.9,0,1.3,0,36,-.02],[1,3.1,2.6,2.6,0,1.25,0,40,-.05]],
 light:{key:['#ffeede',2.8],pink:['#ff4aa0',6],violet:['#19d3c5',7],hemi:['#d9fff8','#24204a',.8],sky:['#02161c','#0b5a5e','#021013'],stars:.5,haze:.3,env:.45,lamps:[['#6ff6ff',.24,-.22,1.5,.25,1.6]]},
 hero:(t,{time})=>({clips:[['PhoneTalk',1,time]],props:['Phone'],gaze:.17,mood:{MouthOpen:.55*loud(time)*ramp(t,.18,.3),Smile_L:.35,Smile_R:.5,BrowUp_L:.35+.3*loud(time*.5),BrowUp_R:.3,Oh:.25*loud(time+4)*ramp(t,.18,.3)}}),
 build(){
  const fx=new T.Group(),bars=new T.InstancedMesh(new T.BoxGeometry(.034,1,.034),new T.MeshBasicMaterial({transparent:true,opacity:.92}),N),rings=[]
  for(let i=0;i<4;i++){const r=new T.Mesh(new T.RingGeometry(.965,1,72),new T.MeshBasicMaterial({color:'#7dfcf0',transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));fx.add(r);rings.push(r)}
  bars.frustumCulled=false;for(let i=0;i<N;i++)bars.setColorAt(i,c.set('#26e6d2').lerp(new T.Color('#ff4fb0'),i/N).multiplyScalar(1.6));fx.add(bars);const halo=glow('#7ef6ff',.9,.8);fx.add(halo);return {fx,bars,rings,halo}
 },
 update(t,{o,set,time,hero,camera}){
  stage(set,'Voice',time);for(let i=0;i<5;i++){const arc=set?.at?.['Move_Wave_'+i];if(arc)arc.visible=false}
  const open=ramp(t,.16,.42)
  for(let i=0;i<N;i++){const a=i/N*TAU,front=.5+.5*Math.cos(a),h=.04+open*(1-.86*front)*1.25*loud(time*1.1-Math.abs(i/N-.5)*5.2)*(.45+.55*Math.abs(Math.sin(i*1.7)));const clear=camera.aspect<1?1:ramp(p.set(Math.sin(a)*1.75,1.2,Math.cos(a)*1.75).project(camera).x,-.22,.02);p.set(Math.sin(a)*1.75,1.04-.32*front,Math.cos(a)*1.75);q.setFromAxisAngle(up,a);o.bars.setMatrixAt(i,m.compose(p,q,s.set(open*clear,h*clear,open*clear)))}
  o.bars.instanceMatrix.needsUpdate=true
  o.rings.forEach((r,i)=>{const k=(time*.42+i/4)%1;r.position.copy(hero.skull);r.position.y-=.13;r.position.addScaledVector(p.copy(camera.position).sub(hero.skull).normalize(),.2);r.lookAt(camera.position);r.scale.setScalar(.06+k*1.15);r.material.opacity=.4*open*(1-k)**2*loud(time-k)})
  const phone=grip(hero,'PhoneTalk','Phone');o.halo.position.copy(phone?.position??hero.hand('r',p));o.halo.material.opacity=.075+.15*Math.abs(Math.sin(time*5))*(1-ramp(t,.2,.32))
 }
}
