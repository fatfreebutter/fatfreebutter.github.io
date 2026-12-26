// 1. Hello. A close portrait in space. The camera pushes in, then lets go and falls.
import {T,dots,ramp,rnd,glow} from '../kit.js'
export default {
 id:'home',name:'Hello',len:1.9,stop:0,beat:[0,.55],side:'center',follow:.55,lift:.2,zoom:1.5,out:['clouds',.9],
 cam:(t,{hero,phone})=>{
  // Follow more of Float's sideways drift in the narrow portrait crop.
  const y=hero.height.eye-.02,x=phone?.38*hero.skull.x:0
  return [[0,.22+x,y+.03,1.62,x,y,0,27,0],[.4,-.42+x,y+.1,1.42,x,y,0,27,.035],[.62,-.75,y-.06,1.6,0,y-.05,0,29,.02],[1,-1.3,-2.6,3.2,0,1.1,0,46,-.2]]},
 light:{key:['#fff0e2',3],pink:['#ff3f7f',7],violet:['#8a45ff',8],hemi:['#fff2ea','#4a2f78',.7],sky:['#0a0616','#1b0c33','#05030b'],stars:1,haze:1,env:.5},
 hero:(t,{time})=>({pos:[.018*Math.sin(time*.7),.03*Math.sin(time*.95),0],clips:[['Float',1,time]],mood:{Smile_L:.35+.3*t,Smile_R:.65,Grin:.3,BrowUp_L:.25+.5*ramp(t,.55,.8),BrowUp_R:.1+.6*ramp(t,.55,.8),LookSoft:.4,Oh:.5*ramp(t,.7,.9)}}),
 build(){
  const fx=new T.Group(),dust=dots(360,i=>({p:[(rnd(i)-.5)*7,(rnd(i+400)-.35)*5,(rnd(i+900)-.7)*6],c:['#ffc9e4','#b48cff','#ffffff','#ff8f6b'][i%4],s:.012+.03*rnd(i+77)**3}),{move:'p+=.18*vec3(sin(t*.31+f*40.),sin(t*.23+f*70.),cos(t*.27+f*90.));a=.35+.4*sin(t*(.6+f)+f*30.);'})
  fx.add(dust);const a=glow('#8b2dff',7,.28),b=glow('#ff2d5f',6,.2);a.position.set(-2.6,1.9,-4);b.position.set(2.9,1.2,-4);fx.add(a,b)
  return {fx,dust}
 },
 update(t,{o,time}){o.dust.material.uniforms.t.value=time}
}
