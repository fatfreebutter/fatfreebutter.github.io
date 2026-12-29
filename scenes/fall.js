// One fall joins the first two scenes. Both use this pose and this lens, measured from the middle of his body,
// so the change of set inside the clouds cannot be seen. d is 0 where the clouds come, 1 where they open, LAND in the chair.
import {T,V,keys,mix,ramp} from '../kit.js'
export const LAND=1.75
const MID=.95,up=V(),turn=new T.Euler(),row=[]
const lens=[[0,.35,.8,3.3,0,.3,0,38,-.04],[.5,-.5,1.7,4,0,.15,0,42,.06],[1,-.9,2.4,4.5,0,0,0,45,.1],[1.35,-.5,1.9,4.6,0,0,0,44,.03],[LAND,-.9,1.1,4.6,0,.2,0,40,0]]
export function shot(d,[x,y,z]){
 keys(lens,d,row);return [0,row[0]+x,row[1]+y,row[2]+z,row[3]+x,row[4]+y,row[5]+z,row[6],row[7]]
}
export function pose(d,[x,y,z],time){
 const air=1-ramp(d,1.4,1.72),lean=-1.02*ramp(d,-.38,.4)*air,roll=(.16*Math.sin(d*3.4)+.05*Math.sin(time*.8))*ramp(d,-.2,.3)*air
 up.set(0,MID,0).applyEuler(turn.set(lean,0,roll,'YXZ'))
 return {pos:[x-up.x,y-up.y,z-up.z],tilt:[lean,roll],sit:1-air}
}
export {MID}
