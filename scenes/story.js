// 2. HCLTech, night. Down from the clouds, in through the open window, round the desk, back until the whole wall is on.
import {ramp} from '../kit.js'
export default {
 id:'story',name:'HCLTech, Noida',set:'office',len:3.2,stop:.66,beat:[.42,.9],count:[.42,.68],side:'left',out:['wall',.8],far:600,zoom:1.5,
 cam:[[0,-9,27,44,0,1.5,0,32,-.12],[.2,-2.5,6.5,18,0,1.5,0,34,-.05],[.33,-.4,2.5,8.6,0,1.45,0,36,0],[.52,-1.9,1.7,3.3,.1,1.2,-.3,36,0],[.72,-1.1,1.95,3.5,.05,1.4,-.7,40,.02],[1,.3,3.2,4.6,0,2.2,-1.5,52,0]],
 light:{key:['#e6eeff',1.7],pink:['#ff4f9a',2.6],violet:['#3f8bff',7],hemi:['#9fc4ff','#1a2347',1],sky:['#050816','#101a3c','#070a18'],stars:.6,env:.4,lamps:[['#6fc3ff',.35,0,1.05,.6,2]]},
 hero:(t,{time})=>({clips:[['Type',1,time]],gaze:.4+.5*ramp(t,.8,.95),look:t<.78?LOOK:undefined,mood:{BrowDown:.35*(1-ramp(t,.75,.9)),Squint_L:.2,Squint_R:.2,Smile_R:.35+.3*ramp(t,.75,.9),Smile_L:.1+.3*ramp(t,.75,.9)}}),
 update(t,{set,time}){if(set){set.wave.value=ramp(t,.36,.86);set.tick(time)}}
}
import {V} from '../kit.js'
const LOOK=V(.05,1.02,.62)
