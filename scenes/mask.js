import {grip} from './grip.js'
// 14. Face mask detection. A finder that snaps closer in three hard steps, and says what it sees.
import {T,V,ramp,line,canvas,mix,clamp} from '../kit.js'
import {stage} from './stage.js'
const sign=(text,color)=>canvas(512,96,(x)=>{x.fillStyle=color;x.beginPath();x.roundRect(0,0,512,96,20);x.fill();x.fillStyle='#07120c';x.font='800 58px -apple-system,Arial';x.textBaseline='middle';x.fillText(text,30,52)})
const worn=t=>ramp(t,.325,.355)*(1-ramp(t,.71,.745)),green=new T.Color('#3dff9e').multiplyScalar(1.4),amber=new T.Color('#ffb13d').multiplyScalar(1.4)
export default {
 id:'mask',name:'Face Mask Detection',set:'projects',len:2.7,stop:.55,beat:[.2,.86],side:'right',out:['whip',.6],zoom:1.35,
 cam:[[0,.35,1.7,4.6,0,1.35,0,40,.03],[.13,.35,1.7,4.6,0,1.35,0,40,.03],[.18,-.2,1.6,3.2,0,1.42,0,36,-.03],[.34,-.2,1.6,3.2,0,1.42,0,36,-.02],[.39,.12,1.56,2.1,0,1.5,0,34,.02],[.86,.05,1.56,2.05,0,1.5,0,33,0],[1,.05,1.56,2.05,.5,1.5,0,38,0]],
 light:{key:['#ffffff',3],pink:['#5affb0',4],violet:['#4aa0ff',5],hemi:['#eafff4','#1b2a33',.9],sky:['#dfe6ec','#f4f7f9','#c3ccd4'],env:.5},
 hero(t,{time,hero}){
  const on=1-ramp(t,.56,.61),off=1-on,m=worn(t)
  return {clips:[['MaskOn',on,line(t,.24,.55)*hero.lasts('MaskOn')],['MaskOff',off,line(t,.62,.92)*hero.lasts('MaskOff')]],gaze:.6,mood:{Smile_L:.35+.4*ramp(t,.8,.9),Smile_R:.5+.35*ramp(t,.8,.9),Grin:.7*ramp(t,.8,.9),BrowUp_L:.3+.4*m,BrowUp_R:.3+.3*m,Squint_L:.35*m,Squint_R:.35*m}}
 },
 build(){
  const fx=new T.Group(),mat=new T.MeshBasicMaterial({color:'#ffffff',depthTest:false,transparent:true}),L=.09,W=.007
  for(const x of [-1,1])for(const y of [-1,1]){const a=new T.Mesh(new T.PlaneGeometry(L,W),mat),b=new T.Mesh(new T.PlaneGeometry(W,L),mat);a.position.set(x*(.27-L/2),y*.31,0);b.position.set(x*.27,y*(.31-L/2),0);fx.add(a,b)}
  const tags=[['No mask','#ffb13d'],['Mask','#3dff9e']].map(([s,c])=>{const o=new T.Mesh(new T.PlaneGeometry(.24,.045),new T.MeshBasicMaterial({map:sign(s,c),transparent:true,depthTest:false}));o.position.set(-.15,.35,0);fx.add(o);return o})
  const scan=new T.Mesh(new T.PlaneGeometry(.52,.05),new T.MeshBasicMaterial({color:'#5affb0',transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}));fx.add(scan);fx.children.forEach(o=>o.renderOrder=8);const group=new T.Group(),mask=new T.Group()
  const cloth=new T.PlaneGeometry(.264,.115,32,12),points=cloth.attributes.position
  for(let i=0;i<points.count;i++){
   const x=points.getX(i)/.132,y=points.getY(i)/.0575
   points.setXYZ(i,x*.132,y*(.0575-.017*x*x)+.016*Math.exp(-14*x*x)*Math.max(y,0),-.082*x*x+.009*y+.003*Math.cos(y*10))
  }
  cloth.computeVertexNormals()
  mask.add(new T.Mesh(cloth,new T.MeshStandardMaterial({color:0x79c6ed,side:T.DoubleSide,roughness:.85})))
  for(const side of [-1,1]){
   const curve=new T.CatmullRomCurve3([V(side*.132,.041,-.076),V(side*.17,.052,-.15),V(side*.17,-.007,-.17),V(side*.132,-.041,-.094)])
   mask.add(new T.Mesh(new T.TubeGeometry(curve,20,.003,6),new T.MeshStandardMaterial({color:0xe9f9ff})))
  }
  group.add(fx,mask)
  return {fx:group,finder:fx,mask,mat,tags,scan}
 },
 update(t,{o,set,time,hero,camera}){
  stage(set,'Mask',time)
  for(const key of ['Move_Frame','Move_Scan'])if(set?.at?.[key])set.at[key].visible=false
  const head=hero.root.getObjectByName('head'),mask=o.mask,m=worn(t)
  if(head){
   head.getWorldQuaternion(q).multiply(rest.copy(head.userData.face).invert())
   head.getObjectByName('eye_l').getWorldPosition(target).lerp(head.getObjectByName('eye_r').getWorldPosition(p),.5)
   target.add(offset.set(0,-.103,.087).applyQuaternion(q))
   if(t<.56){
    const left=hero.root.getObjectByName('index_03_l'),right=hero.root.getObjectByName('index_03_r')
    if(left&&right){
     left.getWorldPosition(p);right.getWorldPosition(mask.position).lerp(p,.5)
     mask.position.z+=.055
    }else hero.hand('r',mask.position)
    mask.quaternion.copy(q)
   }else{
    if(!grip(hero,'MaskOff','Mask',mask))hero.hand('r',mask.position)
    mask.quaternion.setFromAxisAngle(axis,-.8)
    mask.position.add(offset.set(.14,-.04,.105).applyQuaternion(mask.quaternion))
   }
   mask.position.lerp(target,m);mask.quaternion.slerp(q,m)
  }
  const on=worn(t)>.6;o.finder.position.copy(hero.skull).addScaledVector(p.copy(camera.position).sub(hero.skull).normalize(),.3);o.finder.quaternion.copy(camera.quaternion);o.finder.position.y-=hero.size*.15
  const near=hero.size*2.1*(1+.5*(1-ramp(t,.08,.2)));o.finder.scale.setScalar(near);o.mat.color.copy(on?green:amber);o.tags[0].visible=!on;o.tags[1].visible=on;o.scan.position.y=.28*Math.sin(time*1.7)
 }
}
const p=V(),target=V(),offset=V(),axis=V(0,0,1),q=new T.Quaternion(),rest=new T.Quaternion()
