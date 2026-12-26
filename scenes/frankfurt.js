// 6. Frankfurt Airport, cold dawn. A patient camera low on the platform. The red train enters past the lens and he steps up to its doors.
import {T,walk,ramp,line,mix,turn,dots,rnd} from '../kit.js'
const way=walk([[-9.5,0,4.6],[-5,0,3.2],[-1.6,0,1.6],[0,0,.4]])
// Ease out of the landing wipe before the train takes over.
const come=(t,range)=>mix(range[0],range[1],ramp(t,.26,.62))
export default {
 id:'frankfurt',name:'Frankfurt Airport',set:'frankfurt',len:3.2,stop:.42,beat:[.16,.6],side:'right',out:['train',.9],far:500,zoom:1.5,
 cam:[[0,-13,3.8,8.4,-7,1.2,3,40,0],[.2,-10.6,1.05,7.8,-6.4,1.3,3.2,40,0],[.4,-1.2,.8,6.6,-3,1.35,1.2,40,0],[.62,3.9,1.2,5.2,-1.6,1.6,-.8,40,0],[.84,-.9,1.9,4.6,.1,1.45,-1.3,36,0],[1,-.15,1.6,2.6,0,1.45,-2,38,0]],
 light:{key:['#d5e6ff',2.4],pink:['#ff7a5c',3.4],violet:['#5a9dff',6],hemi:['#cfe0ff','#3b4a66',1.1],sky:['#27405f','#a9bfd6','#4a5a70'],env:.6},
 hero(t,{hero}){
  const a=line(t,0,.52),w=hero.stride('WalkCase',1.3),go=way.length*a,p=way.at(go),d=line(t,.84,1),stop=ramp(t,.5,.55)*(1-ramp(t,.82,.86))
  return {pos:d>0?[0,0,mix(.4,-2.4,d)]:p.pos,yaw:turn(p.yaw,Math.PI,ramp(t,.52,.62)),clips:[['WalkCase',1-stop,(go+2.8*d)/w*hero.lasts('WalkCase')],['StandLookUp',stop,.02]],props:['Backpack','Suitcase'],gaze:.8,look:null,
   mood:{Oh:.35*ramp(t,.05,.15)*(1-ramp(t,.4,.5)),Smile_L:.25+.35*ramp(t,.5,.6),Smile_R:.3+.35*ramp(t,.5,.6),BrowUp_L:.4,BrowUp_R:.45,Squint_L:.15,Squint_R:.15}}
 },
 build(){
  const fx=new T.Group(),snow=dots(900,i=>({p:[(rnd(i)-.5)*24,rnd(i+100)*6,rnd(i+500)*13-4],c:'#ffffff',s:.018+.03*rnd(i+9)}),{add:false,move:'p.y=mod(p.y-t*(.45+.4*f),6.);p.x+=.3*sin(t*.6+f*60.);a=.75;'})
  const breath=dots(26,i=>({p:[0,0,0],c:'#dfeaff',s:1,f:i/26}),{uniforms:{mouth:{value:new T.Vector3()},way:{value:new T.Vector3(0,0,1)}},move:'float q=fract(t*.32+f*.3);q=fract(t*.32)*1.6-f*.5;a=q>0.?.13*smoothstep(0.,.1,q)*smoothstep(1.,.3,q):0.;p=mouth+way*q*.42+vec3(sin(f*90.),.5+cos(f*70.),sin(f*50.))*.07*q;s=.05+q*.22;'})
  fx.add(snow,breath);return {fx,snow,breath}
 },
 update(t,{o,set,time,hero}){
  for(const d of [o.snow,o.breath])d.material.uniforms.t.value=time
  const u=o.breath.material.uniforms,y=hero.root.rotation.y;u.way.value.set(Math.sin(y),0,Math.cos(y));u.mouth.value.copy(hero.skull).addScaledVector(u.way.value,.17).y-=.12
  if(!set)return;set.tick(time);const {Move_Train:m,Move_DoorL:l,Move_DoorR:r}=set.at,k=ramp(t,.66,.78);if(m)m.position.x=come(t,m.userData.range??[-62,0])
  for(const [d,s] of [[l,-1],[r,1]])if(d){d.userData.x??=d.position.x;d.position.x=d.userData.x+s*.62*k}
 },
 rush:t=>.7*ramp(t,.36,.42)*(1-ramp(t,.5,.6))
}
