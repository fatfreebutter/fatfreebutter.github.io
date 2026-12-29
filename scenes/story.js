// 2. HCLTech, night. He drops out of the clouds, in through the open window and into his chair. Then the whole wall comes on.
import {T,V,ramp,mix,tone,bump,rnd,clamp} from '../kit.js'
import {LAND,MID,pose,shot} from './fall.js'
const LOOK=V(.05,1.02,.62),BACK=-1.12,SIT=.42,OPEN=SIT/LAND      // OPEN: the clouds are gone. It equals out[1] of home / length of this scene, see film.js
const way=new T.CatmullRomCurve3([[-5,40,46],[-4,30.5,36.5],[-2.6,21,27],[-1.2,12.6,18],[-.3,6.9,11],[0,4.6,6.2],[0,3.75,3],[0,3.3,.7],[0,2.7,BACK+.35],[0,1.7,BACK],[0,MID,BACK]].map(p=>V(...p)),false,'centripetal')
const at=t=>way.getPoint(clamp(t/SIT)**1.35).toArray()
// from the landing on: rolled back a little by the blow, a turn, then he pulls himself up to the desk
const seat=t=>{const q=ramp(t,.455,.545);return {z:mix(BACK-.16*ramp(t,SIT,.445)*(1-q),0,q),yaw:t<SIT?0:.5*Math.sin((t-SIT)*62)*Math.exp(-(t-SIT)*30)*(1-q),typing:ramp(t,.55,.575)}}
const after=[[SIT,-.9,2.05,3.48,0,1.15,BACK,40,0],[.5,-1.5,1.85,3.5,.05,1.15,-.6,38,0],[.6,-1.9,1.7,3.3,.1,1.2,-.3,36,0],[.76,-1.1,1.95,3.5,.05,1.4,-.7,40,.02],[1,.3,3.2,4.6,0,2.2,-1.5,52,0]]
const EDGE_L=V(.34,.79,.42),EDGE_R=V(-.34,.79,.42),SHEETS=30,o3=new T.Object3D()
export default {
 id:'story',name:'HCLTech, Noida',set:'office',len:4,stop:.74,beat:[.52,.93],count:[.54,.76],side:'left',out:['wall',.8],far:600,zoom:1.5,ground:.03,dof:t=>ramp(t,.42,.55)*(1-.8*ramp(t,.58,.72)),
 cam:t=>{if(t>=SIT)return after;const c=shot(t/OPEN,at(t));return [c]},
 light:t=>{const b=ramp(t,.2,.36),n=(p,q)=>mix(p,q,b);return {key:[tone('#fff0e2','#ffe9d6',b),n(3.9,2.7),n(-1.6,-2.4),n(2.1,2.6),n(3.8,3.4)],pink:[tone('#ff3558','#ff4f9a',b),n(8.5,3.6)],violet:[tone('#8a45ff','#3f8bff',b),n(10,9)],hemi:[tone('#fff2ea','#9fc4ff',b),tone('#5a3a80','#1a2347',b),1],sky:['#050816','#101a3c','#070a18'],stars:.6,env:.5,lamps:[['#6fc3ff',.6*b,0,1.05,.6,2],['#ffb070',5*b,.9,2.6,-.7,5]]}},
 hero(t,{time}){
  const d=t/OPEN,{pos,tilt,sit}=pose(d,at(t),time),hit=bump(t,SIT-.015,SIT+.005,SIT+.01,SIT+.05)
  pos[1]-=.05*hit;const {z,yaw,typing}=seat(t),pull=ramp(t,.455,.485),hold=e=>[V(e.x,mix(.70,e.y,pull),mix(z+.16,e.z,pull)),sit*(1-typing)];     // hands on the armrests, then on the edge of the desk, then on the keys
  if(t>=SIT)pos[2]=z
  return {pos,yaw,tilt,clips:[['Float',1-sit,time],['Type',sit,typing?time:0]],hands:{l:hold(EDGE_L),r:hold(EDGE_R)},gaze:t<SIT?1:.4+.5*ramp(t,.84,.96),look:t<SIT+.02||t>.84?undefined:LOOK,
   mood:{BrowUp_L:.75*(1-sit),BrowUp_R:.7*(1-sit),Oh:.5*(1-sit)*ramp(d,.2,.8)+.5*hit,Smile_L:.3,Smile_R:.55,BrowDown:.35*sit*(1-ramp(t,.8,.94)),Squint_L:.2*sit,Squint_R:.2*sit}}
 },
 build(){ // his notes take off when he lands
  const fx=new T.Group(),sheets=new T.InstancedMesh(new T.PlaneGeometry(.21,.297),new T.MeshStandardMaterial({color:0xf4efe4,roughness:.9,side:T.DoubleSide}),SHEETS)
  sheets.frustumCulled=false;sheets.castShadow=true;fx.add(sheets);return {fx,sheets}
 },
 update(t,{o,set,time}){
  const q=clamp((t-SIT+.012)*9,0,1.7);o.sheets.visible=q>0
  if(q>0){for(let i=0;i<SHEETS;i++){const a=rnd(i)*6.28,v=.5+1.5*rnd(i+50),lift=1.6+2.1*rnd(i+90),y=.78+lift*q-2.7*q*q,air=ramp(y,.05,.5)
   o3.position.set(Math.cos(a)*(.35+v*q),Math.max(.04+i*.0006,y),.62+Math.sin(a)*(.25+v*q));o3.rotation.set(-Math.PI/2+air*(2.4*Math.sin(q*4+i)+.3*Math.sin(time*1.1+i)),air*1.2*Math.cos(q*3+i*2),a*3);o3.updateMatrix();o.sheets.setMatrixAt(i,o3.matrix)}
   o.sheets.instanceMatrix.needsUpdate=true}
  const chair=set?.at?.Move_Chair;if(chair){const {z,yaw}=seat(t);chair.position.z=z;chair.rotation.y=yaw}
  if(set){set.wave.value=ramp(t,.56,.92);set.tick(time)}
 },
 rush:t=>.75*ramp(t,.1,.2)*(1-ramp(t,.3,.38))
}
