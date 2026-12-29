// 4. Leaving New Delhi at dusk. The camera walks with him, waits at the steps, meets him at the door and is left outside.
import {T,V,walk,ramp,line,mix,turn,dots,rnd} from '../kit.js'
const way=walk([[-7.4,0,7.05],[-3.6,0,6.6],[-.7,0,5.7],[0,0,4.25]])
// The case waits at his right hand. He takes the handle, tips it and pulls it to the steps, then lifts it.
const first=way.at(0),fwd=V(Math.sin(first.yaw),0,Math.cos(first.yaw)),CASE={at:V(...first.pos).addScaledVector(V(-fwd.z,0,fwd.x),.31).addScaledVector(fwd,-.02),yaw:first.yaw},grab=CASE.at.clone().addScaledVector(fwd,.075)
export default {
 id:'leap',name:'Leaving New Delhi',set:'delhi',len:3,stop:.3,beat:[.13,.5],side:'left',out:['door',.8],far:900,zoom:1.45,ground:t=>t<.47?.004:null,dof:.8,
 cam:[[0,-8.3,1.15,10.5,-6.7,1.05,6.6,40,0],[.2,-6.9,1.0,10.5,-6.1,1.05,6.4,38,0],[.32,-4.4,1.1,10.4,-3.2,1.45,5,38,0],[.46,-3.8,1.4,9.2,-.4,1.9,2.6,36,0],[.62,-1.6,2.6,7.4,0,3,1,34,0],[.76,1.35,4.05,3.7,-.02,3.95,.2,33,0],[.88,1.5,4.0,4.3,-.05,3.75,-.4,34,0],[1,2.6,3.9,6.4,-.2,3.6,-1,34,0]],
 camPhone:[[0,-8.5,1.15,11,-7.85,1,7,40,0],[.2,-8.1,1.0,11,-7.7,1,7,38,0],[.32,-4.4,1.1,10.4,-3.2,1.45,5,38,0],[.46,-3.8,1.4,9.2,-.4,1.9,2.6,36,0],[.62,-1.6,2.6,7.4,0,3,1,34,0],[.76,1.35,4.05,3.7,-.02,3.95,.2,33,0],[.88,1.5,4.0,4.3,-.05,3.75,-.4,34,0],[1,2.6,3.9,6.4,-.2,3.6,-1,34,0]],
 light:(t)=>({key:['#ffc080',4.2],pink:['#ff5a4a',5],violet:['#b45cff',3.4],hemi:['#ffd9b8','#5a3350',.9],sky:['#3a2a63','#ff9a5c','#54303f'],env:.5}),
 hero(t,{time,hero}){
  const a=line(t,.2,.47)*mix(ramp(t,.2,.26),1,ramp(t,.2,.26)),b=line(t,.47,.68),c=line(t,.69,.815),d=ramp(t,.805,.91),w=hero.stride('WalkCase',.7247),s=hero.stride('StairsUp',.56)
  const go=way.length*a,p=way.at(go);let pos=p.pos,yaw=p.yaw,clips=[['WalkCase',ramp(t,.185,.225),go/w],['LiftOff',1-ramp(t,.185,.225),0]]
  if(t>.47){yaw=turn(p.yaw,Math.PI,ramp(t,.46,.5));pos=[0,2.52*b,mix(4.25,.35,b)];const stop=ramp(t,.66,.7)*(1-ramp(t,.795,.82)),walkIn=ramp(t,.795,.82);const climb=ramp(t,.455,.49)*(1-stop)*(1-walkIn);clips=[['WalkCase',1-ramp(t,.455,.49)+walkIn,(go+2.25*d)/w],['StairsUp',climb,3.92*b/s],['LookBack',stop,c]]}
  if(d>0)pos=[0,2.52,mix(.35,-1.9,d)]
  return {pos,yaw,clips:clips.map(([n,w,u])=>[n,w,u*hero.lasts(n)]),props:['Backpack','Suitcase'],case:{...CASE,stand:1-ramp(t,.185,.235),carry:ramp(t,.45,.49)},hands:t<.235?{r:[grab.clone().setY(.74+.09+.12*(1-ramp(t,.12,.165))),ramp(t,.1,.16)*(1-ramp(t,.2,.235))]}:undefined,show:t<.91,gaze:.35+.5*ramp(t,.7,.75),look:t>.7&&t<.805||t<.1?undefined:t<.18?CASE.at.clone().setY(.7):null,
   mood:{Smile_L:.3,Smile_R:.4,LookSoft:.6,BrowUp_L:.2+.4*ramp(t,.7,.78),BrowUp_R:.2+.4*ramp(t,.7,.78)}}
 },
 build(){const fx=new T.Group(),dust=dots(260,i=>({p:[(rnd(i)-.5)*22,rnd(i+300)*5,rnd(i+600)*14-2],c:'#ffc27d',s:.02+.05*rnd(i+9)**2}),{move:'p.x+=mod(t*.25+f*9.,3.)-1.5;p.y+=.2*sin(t*.4+f*50.);a=.35;'});fx.add(dust);return {fx,dust}},
 update(t,{o,set,time}){o.dust.material.uniforms.t.value=time;if(set){set.tick(time);const d=set.at.Move_Door;if(d)d.rotation.y=mix(d.userData.open??-2.75,d.userData.closed??0,ramp(t,.89,.985))}}
}
