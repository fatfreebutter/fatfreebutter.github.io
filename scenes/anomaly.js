import {grip} from './grip.js'
// 13. Anomaly detection. A bird over a calm sea of points swoops down to the only red one, just as he picks it out.
import {T,V,ramp,line,dots,rnd,glow,mix} from '../kit.js'
import {stage} from './stage.js'
import {watch} from '../watch.js'
const SPOTS=400,gold=new T.Color('#ffd27a'),alert=new T.Color('#ff2436')
const NX=150,NZ=110,HOME=V(-.03,1.155,.587),p=V()
export default {
 id:'anomaly',name:'Anomaly Detection',set:'projects',len:2.7,stop:.6,beat:[.3,.86],side:'left',out:['focus',.9],zoom:1.55,
 cam:[[0,-6,11,-7,0,0,1,46,.35],[.24,-4.6,6.4,4.6,0,.3,.3,44,.14],[.5,1.2,2.5,4.1,-.05,1.0,-.2,40,0],[.78,.75,1.75,3.1,-.08,1.15,0,38,0],[1,-.15,1.62,2.3,-.02,1.35,0,36,0]],
 light:{key:['#e8f0ff',2.7],pink:['#ff3344',5],violet:['#3d7dff',7],hemi:['#cfe0ff','#101a3c',.8],sky:['#020617','#0a2a78','#01030c'],stars:.35,env:.45},
 hero:(t,{time,hero,o})=>({clips:[['PickPoint',1,line(t,.24,.8)*hero.lasts('PickPoint')]],gaze:.6,look:t<.82&&!watch.known?o.red.position:undefined,mood:{Grin:.8*ramp(watch.win,0,.3),BrowDown:.45*(1-ramp(t,.6,.72))*(1-watch.known),Squint_L:.4*(1-ramp(t,.6,.7))*(1-watch.known),Squint_R:.45*(1-ramp(t,.6,.7))*(1-watch.known),BrowUp_L:Math.max(.6*ramp(t,.62,.74),.9*watch.alarm),BrowUp_R:Math.max(.45*ramp(t,.62,.74),.5*watch.alarm),Smile_R:.25+.5*Math.max(ramp(t,.65,.8),watch.known*.6,ramp(watch.win,0,.3)),Smile_L:.15+.45*Math.max(ramp(t,.65,.8),ramp(watch.win,0,.3))}}),
 build(){
  const fx=new T.Group(),sea=dots(NX*NZ,i=>{const x=(i%NX/NX-.5)*17,z=(Math.floor(i/NX)/NZ-.55)*13;return {p:[x+.03*rnd(i),0,z],c:rnd(i+5)>.86?'#8fe3ff':'#2f74ff',s:.045+.03*rnd(i+2)}},{move:'float d=length(p.xz);p.y=.2+.09*sin(p.x*1.3+t*.9)+.08*sin(p.z*1.9-t*.7+p.x*.4);a=.85*(1.-smoothstep(5.,8.,d))*smoothstep(.22,.5,d);c*=.55+1.1*smoothstep(.22,.36,p.y);a*=1.-.8*known;',uniforms:{known:{value:0}}})
  const red=new T.Mesh(new T.SphereGeometry(.027,24,16),new T.MeshBasicMaterial({color:new T.Color('#ff2436').multiplyScalar(2)})),halo=glow('#ff2030',1.1,.9);red.add(halo);const ring=new T.Mesh(new T.RingGeometry(.115,.125,48),new T.MeshBasicMaterial({color:new T.Color('#ff5a66').multiplyScalar(1.5),transparent:true,side:T.DoubleSide,depthWrite:false}));red.position.copy(HOME)
  // Your own movements, laid out by the autoencoder: gold is you, red is not like you.
  const you=dots(SPOTS,()=>({p:[0,-9,0],c:'#ffd27a',s:.1}),{move:'p.y+=.035*sin(t*1.7+f*6.28);'});for(const k of ['position','color','info'])you.geometry.attributes[k].setUsage(T.DynamicDrawUsage)
  fx.add(sea,red,ring,you);return {fx,sea,red,ring,you}
 },
 update(t,{o,set,time,dt,hero,camera}){
  stage(set,'Anomaly',time);for(const n of ['I_Pt0','I_Pt20_1']){const p=set?.root.getObjectByName(n);if(p)p.visible=!watch.spots.length}o.sea.material.uniforms.t.value=time;if(set?.at?.Move_Red)set.at.Move_Red.visible=false
  watch.alarm=Math.max(0,watch.alarm-dt*.7);watch.win=Math.max(0,watch.win-dt*.16);watch.known=mix(watch.known,watch.spots.length?1:0,1-Math.exp(-dt*2));o.sea.material.uniforms.known.value=watch.known;o.you.material.uniforms.t.value=time
  if(o.last!==watch.spots.at(-1)){
   o.last=watch.spots.at(-1);const {position,color,info}=o.you.geometry.attributes,n=watch.spots.length
   watch.spots.forEach(([x,y,odd],i)=>{const fresh=Math.max(0,1-(n-1-i)/8);const h=Math.max(-1.9,Math.min(2.5,x*1.05+.35));position.setXYZ(i,odd&&Math.abs(h)<.6?(h<0?-.6:.6)+h*.5:h,(odd?.95+.55*rnd(i+3):.3+.3*rnd(i))+.2*fresh,Math.max(-1.6,Math.min(1.3,y*.8))-.35);const c=odd?alert:gold,l=1.1+1.6*fresh;color.setXYZ(i,c.r*l,c.g*l,c.b*l);info.setX(i,(odd?.13:.1)+.05*fresh)})
   position.needsUpdate=color.needsUpdate=info.needsUpdate=true
  }
  const seconds=line(t,.24,.8)*hero.lasts('PickPoint'),pinch=hero.meta.PickPoint?.events?.pinch??2.42
  p.copy(HOME);p.y+=.02*Math.sin(time*3)*(1-ramp(seconds,1.9,pinch))
  if(!grip(hero,'PickPoint','RedPoint',o.red))hero.hand('r',o.red.position)
  o.red.position.lerp(p,1-ramp(seconds,pinch-.08,pinch+.03))
  o.red.children[0].material.opacity=.35+.15*Math.sin(time*5);o.ring.position.copy(o.red.position);o.ring.lookAt(camera.position);o.ring.scale.setScalar(1+.6*((time*.8)%1));o.ring.material.opacity=1-(time*.8)%1
 }
}
