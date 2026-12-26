// 7. Train to Freiburg. Beside him in the carriage, out through the glass, then up over the roof until the Münster shows.
import {ramp,mix,tone,V} from '../kit.js'
const OUT=V(9,1.3,3)
export default {
 id:'train',name:'Train to Freiburg',set:'rhine',len:3.6,stop:.3,beat:[.1,.56],side:'left',out:['tunnel',1],far:1500,zoom:1.4,
 cam:[[0,-1,1.5,2,.7,1.05,0,46,0],[.34,-.62,1.42,1.75,.75,1.1,-.1,42,0],[.5,3.4,1.35,2.9,.5,1.1,-.1,40,0],[.66,7.5,1.7,4.4,.4,1.2,-.4,34,.03],[.82,5,7,-7,8,3,14,38,0],[1,-4,9.5,-16,24,3.5,34,34,0]],
 light:t=>({key:[tone('#fff3df','#ffb05e',ramp(t,.1,.8)),3.4,3.6,2,2.2],fixed:true,pink:['#ff8a4a',3.5],violet:['#c98bff',2],hemi:['#ffe9cc','#5b4a3c',1],sky:['#6b8fd0','#ffd9a0','#6b6a4a'],env:.55}),
 hero:(t,{time})=>({pos:[.58,0,0],clips:[['SitTrain',1,time]],gaze:.9,look:OUT,mood:{Smile_L:.4+.3*ramp(t,.5,.8),Smile_R:.45+.3*ramp(t,.5,.8),LookSoft:.7,BrowUp_L:.25,BrowUp_R:.25}}),
 update(t,{set,time}){
  if(!set)return;set.tick(time);set.tint(tone('#ffffff','#ffc07a',ramp(t,.15,.85)));const d=t*420+time*14
  for(const [n,p] of [['Move_Near',30],['Move_Mid',90],['Move_Hills',240]]){const o=set.at[n];if(o)o.position.z=-((d*(n==='Move_Hills'?.55:1))%(o.userData.period||p))}
 }
}
