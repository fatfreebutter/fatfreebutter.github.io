// 5. The flight. From his window back to the whole aircraft, over the night side of the globe, then diving after it to Europe.
import {T,Kit,ramp,bump,glow} from '../kit.js'
const cameraPath=[
  [0,-.25,.42,4.1,.035,.36,1.2,26,0],
  [.18,-.34,.5,5.2,.035,.36,1.2,30,0],
  [.33,-21,-3.3,18,2,0,0,38,0],
  [.46,-13,14,39,2,-3,0,40,0],
  [.63,12,71,66,-5,-19,-6,42,0],
  [.74,29,33,40,-7,-13,-3,41,0],
  [.865,22,3,26,2,-1,0,38,0],
  [1,15,2,16,-2,-1,0,39,0]
 ]
// Back up along the same sightline to fit the swept wings on narrow screens.
const phonePath=cameraPath.map(([t,x,y,z,u,v,w,f,r],i)=>{
 const scale=[1,1,1.6,1.19,1,1.16,1.48,1.55][i]
 const shift=[0,0,2,1,0,6,3,4][i]
 return [t,u+shift+(x-u)*scale,v+(y-v)*scale,w+(z-w)*scale,u+shift,v,w,f,r]
})
export default {
 id:'flight',name:'New Delhi to Frankfurt',set:'flight',len:3.8,stop:.62,beat:[.36,.86],count:[.34,.86],side:'left',out:['landing',.48],far:1600,near:.1,zoom:1.58,push:.22,
 cam:cameraPath,camPhone:phonePath,
 light:{key:['#dfe6ff',2.4],pink:['#ff6a8a',3],violet:['#5a7dff',5],hemi:['#a9bcff','#1b1838',.9],sky:['#02030a','#0a1230','#02030a'],stars:1,env:.4,fog:['#02030a',900,1600]},
 hero:(t,{time})=>({pos:[.14,-.76,1.18],yaw:-Math.PI/2,clips:[['SitTrain',1,time]],show:t<.6,gaze:.9,mood:{Smile_L:.35,Smile_R:.45,BrowUp_L:.5,BrowUp_R:.45,LookSoft:.5}}),
 build(){
  // Match Delhi's twin wheels. All three assemblies share one merged mesh.
  const fx=new T.Group(),k=new Kit(),axle=[Math.PI/2,0,0]
  k.tube(.115,.085,2.1,0xbcc9da,[0,-.6,0])
   .tube(.14,.14,.22,0x59617a,[0,-1,0])
   .tube(.08,.08,.72,0xa7b0ce,[0,-1.65,0],axle)
  for(const z of [-.24,.24]){
   k.tube(.42,.42,.25,0x1b1b2b,[0,-1.65,z],axle)
    .tube(.21,.21,.28,0x9ba7ba,[0,-1.65,z],axle)
  }
  const leg=k.group({metal:.3,shadow:false}),gear=[leg,leg.clone(),leg.clone()]
  gear[0].position.set(-4.2,-1.38,0)
  gear[1].position.set(4.6,-1.38,-1.5)
  gear[2].position.set(4.6,-1.38,1.5)
  fx.add(...gear)
  // Soft spill around the lamps already baked into the wing tips.
  for(const sign of [-1,1]){
   const light=glow(sign>0?'#ff3428':'#38ff7a',1.45,.65)
   light.position.set(7.2,-.2,sign*9.95);fx.add(light)
  }
  return {fx,gear,frame:new T.Quaternion(),angles:new T.Euler()}
 },
 update(t,{set,time,o,camera}){
  o.fx.visible=!!set
  if(!set)return
  set.tick(time)
  const travel=ramp(t,.15,.97),high=bump(t,.19,.48,.69,.97)
  const pitch=.15*bump(t,.17,.32,.34,.51)-.075*bump(t,.66,.765,.79,.885)+.045*bump(t,.81,.895,.91,.98)
  const bank=.15*bump(t,.32,.49,.5,.65)-.095*bump(t,.66,.76,.76,.88)
  // Fly in cabin coordinates. Apply inverse attitude to the camera and
  // terrain so the seated hero, window and baked airframe stay registered.
  const q=o.frame.setFromEuler(o.angles.set(-bank,0,pitch,'XZY'))
  camera.position.applyQuaternion(q);camera.quaternion.premultiply(q);camera.updateMatrixWorld(true)
  const g=set.at.Move_Globe
  if(g){
   g.position.set(0,-(g.userData.radius??300)-14-6*high,0).applyQuaternion(q)
   g.rotation.set(0,0,(g.userData.range?.[1]??-.9608)*travel)
   g.quaternion.premultiply(q)
  }
  for(const name of ['Near','Mid','Far']){
   const layer=set.at['Move_Cloud'+name]
   if(!layer)continue
   layer.position.set(layer.userData.period*travel,.65-1.65*high,0).applyQuaternion(q)
   layer.quaternion.copy(q)
  }
  const fold=bump(t,.315,.43,.73,.83)
  for(const leg of o.gear)leg.visible=fold<1
  o.gear[0].rotation.z=1.86*fold
  for(let i=1;i<3;i++){
   const leg=o.gear[i]
   leg.position.y=-1.38+.44*fold
   leg.rotation.x=Math.sign(leg.position.z)*1.57*fold
  }
 },
 rush:t=>.9*ramp(t,.18,.3)*(1-ramp(t,.4,.52))
}
