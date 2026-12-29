// 15. Let's talk. From the sky over Freiburg down to the roof of the night train, and closer, until he salutes.
import {V,ramp,line,mix} from '../kit.js'
export default {
 id:'contact',name:'Let’s talk',set:'night',len:4,stop:.79,beat:[.5,1],side:'left',far:900,zoom:1.45,
 cam:[[0,-7,9,15,1,2.4,-3,40,0],[.3,-3.6,4.6,9.5,.1,1.7,-1,38,0],[.6,1.5,1.15,4.2,-.2,1.05,-.3,38,0],[.85,.6,.8,2.75,-.03,1.1,-.1,36,.02],[1,.42,.86,2.4,0,1.14,0,34,0]],
 light:{key:['#ffe4cd',2.6],pink:['#ff4d63',6.5],violet:['#7d5bff',7],hemi:['#cfc6ff','#2a1a3c',.8],sky:['#050716','#1c1540','#080612'],stars:1,env:.45},
 hero(t,{time,hero}){
  const f=ramp(t,0,.42),sit=ramp(t,.3,.44),a=line(t,.68,.92),w=ramp(t,.67,.7)*(1-ramp(t,.92,.96))
  return {pos:[0,mix(3.2,0,f),-.09*f],tilt:[.08*(1-f),.05*Math.sin(time)*(1-f)],clips:[['Float',1-sit,time],['SitRoof',sit*(1-w),a*hero.lasts('Salute')],['Salute',w,a*hero.lasts('Salute')]],gaze:.65-.55*w,mood:{Smile_L:.5+.35*w,Smile_R:.6+.3*w,Grin:.35+.6*w,LookSoft:.5,BrowUp_L:.2+.3*w,BrowUp_R:.2}}
 },
 update(t,{set,time}){set?.tick(time)}
}
