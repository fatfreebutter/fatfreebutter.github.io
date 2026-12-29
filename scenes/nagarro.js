// 3. Nagarro, bright day. One long sideways move past the floating dashboards, which he slides into place.
import {ramp,back,mix} from '../kit.js'
export default {
 id:'nagarro',name:'Nagarro, Gurugram',set:'ops',len:2.9,stop:.56,beat:[.26,.82],count:[.26,.5],side:'right',out:['zip',.9],zoom:1.5,ground:.004,
 cam:[[0,-6.4,1.5,3.2,.4,1.5,-1,40,0],[.3,-2.4,1.45,4.6,.2,1.4,-.7,38,0],[.6,.6,1.5,4.6,0,1.35,-.4,36,0],[1,3.6,3.3,3.4,-.3,1.1,-.8,40,.04]],
 light:{key:['#fff6ea',3.4],pink:['#ffb37a',2.2],violet:['#7fb8ff',3],hemi:['#ffffff','#b9c4d8',1.5],sky:['#8fc0f0','#dcecff','#a9b7cc'],env:.7},
 hero:(t,{time})=>({clips:[['Drag',1,time]],gaze:.7,look:t<.55?undefined:null,mood:{Smile_L:.45,Smile_R:.55,BrowUp_L:.25,BrowUp_R:.2,Grin:.25*ramp(t,.5,.7)}}),
 update(t,{set,time}){
  if(!set)return;set.tick(time)
  for(let i=0;i<9;i++){const o=set.at['Move_Screen_'+i];if(!o)continue;o.userData.x??=o.position.x;o.userData.y??=o.position.y;const a=.04+i*.065,k=back((t-a)/.2),s=i%2?1:-1;o.position.x=o.userData.x+(1-k)*1.5*s;o.position.y=o.userData.y+(1-k)*.35*s}
 }
}
