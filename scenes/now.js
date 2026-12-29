// 8. University of Freiburg. From his shoes up the whole front of the building, then down again to his face.
import {V,ramp,line} from '../kit.js'
// He arrives with his suitcase and lets go of it when he sees the building.
const CASE=V(-.36,0,.06),HANDLE=V(-.36,.83,-.015)
export default {
 id:'now',name:'University of Freiburg',set:'university',len:2.6,stop:.72,beat:[.52,.93],side:'left',out:['spiral',.8],far:700,zoom:1.4,ground:.004,dof:t=>ramp(t,.5,.7),
 cam:[[0,1.5,.35,3.6,-.3,1.2,-2,46,0],[.18,1.7,.7,4.8,-.5,3.2,-6,46,0],[.38,.9,6.2,6.5,0,7,-9,46,.02],[.62,-.7,2.1,4.4,.15,1.5,-1,38,0],[.8,-.75,1.55,3.5,.1,1.42,-1,36,0],[1,0,1.35,4.2,0,1.7,0,40,0]],
 light:{key:['#ffe6c4',3.2],pink:['#ff9b62',3.5],violet:['#9fb4ff',2.6],hemi:['#fff1dc','#7d6650',1.2],sky:['#5b8bd6','#ffe2b8','#a88f74'],env:.6},
 hero:(t,{time,hero})=>({clips:[['StandLookUp',1,line(t,.02,.74)*hero.lasts('StandLookUp')]],props:['Backpack','Suitcase'],case:{at:CASE,yaw:0,stand:1},hands:t<.34?{r:[HANDLE,1-ramp(t,.2,.34)]}:undefined,gaze:ramp(t,.5,.7),look:t>.5?undefined:null,mood:{BrowUp_L:.55-.3*ramp(t,.55,.7),BrowUp_R:.55-.3*ramp(t,.55,.7),Oh:.3*(1-ramp(t,.4,.55)),Smile_L:.3+.5*ramp(t,.55,.7),Smile_R:.35+.5*ramp(t,.55,.7),Grin:.8*ramp(t,.6,.74)}}),
 update(t,{set,time}){set?.tick(time)}
}
