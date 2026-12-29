import {grip} from './grip.js'
// 12. Baseline. The camera lies on the floor and rises with the bar. A dial behind him settles on one answer.
import {T,V,ramp,TAU,mix,clamp,rnd} from '../kit.js'
import {stage} from './stage.js'
const N=72,m=new T.Matrix4(),q=new T.Quaternion(),z=V(0,0,1),p=V(),s=V(),c=new T.Color(),cold=new T.Color('#2be08a'),warm=new T.Color('#ffc13d'),hot=new T.Color('#ff3b47')
export default {
 id:'baseline',name:'Baseline',set:'projects',len:2.6,stop:.55,beat:[.24,.84],side:'left',push:.42,out:['dots',.9],zoom:1.75,
 cam:[[0,-1.5,.14,2.9,.1,1.1,0,48,-.06],[.3,-.9,.35,4.7,0,1.3,0,40,-.02],[.6,-.3,1.0,4.6,0,1.18,0,38,0],[1,.7,2.9,5.2,0,1.3,0,40,.02]],
 light:{key:['#fff4e4',3.2],pink:['#ff5148',6],violet:['#2be0a0',4],hemi:['#f3fff4','#22303a',.8],sky:['#0e2226','#2f6a5c','#0b1416'],env:.5},
 hero:(t,{time,set})=>({pos:[0,set?.at?.Move_Needle?.isObject3D ? .032 : 0,0],clips:[['Lift',1,time]],props:['Barbell'],gaze:.35,mood:{BrowDown:.4,Squint_L:.3,Squint_R:.3,Puff:.35*Math.max(0,Math.sin(time*1.85)),Smile_R:.2+.3*ramp(t,.6,.8),Smile_L:.1+.3*ramp(t,.6,.8)}}),
 build(){const fx=new T.Group(),dial=new T.InstancedMesh(new T.BoxGeometry(.035,.26,.02),new T.MeshBasicMaterial(),N),needle=new T.Mesh(new T.BoxGeometry(.05,.5,.03),new T.MeshBasicMaterial({color:new T.Color('#ffffff').multiplyScalar(1.6)}));dial.frustumCulled=false;for(let i=0;i<N;i++)dial.setColorAt(i,c);fx.add(dial,needle);fx.position.set(0,1.35,-1.5);return {fx,dial,needle}},
 update(t,{o,set,time,hero}){
  stage(set,'Baseline',time)
  grip(hero,'Lift','Barbell')
  const needle=set?.at?.Move_Needle
  o.fx.visible=!needle
  
  const settle=ramp(t,.12,.6),wob=(1-settle)*(.35*Math.sin(t*34)+.2*Math.sin(t*61)),v=clamp(.62*settle+.2*(1-settle)+wob)+.006*Math.sin(time*2)
  if(needle){needle.rotation.z=mix(2.2,-2.2,v);return}
  for(let i=0;i<N;i++){const u=i/(N-1),a=mix(2.2,-2.2,u),on=u<=v;p.set(-Math.sin(a)*1.72,Math.cos(a)*1.72,0);q.setFromAxisAngle(z,a);o.dial.setMatrixAt(i,m.compose(p,q,s.set(1,on?1:.55,1)));c.copy(u<.5?cold:warm).lerp(u<.5?warm:hot,u<.5?u*2:u*2-1).multiplyScalar(on?1.5:.10);o.dial.setColorAt(i,c)}
  o.dial.instanceMatrix.needsUpdate=o.dial.instanceColor.needsUpdate=true;const a=mix(2.2,-2.2,v);o.needle.position.set(-Math.sin(a)*1.32,Math.cos(a)*1.32,.02);o.needle.rotation.z=a
 }
}
