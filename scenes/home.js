// 1. Hello. An eclipse lights up behind him, a railway draws itself round his head and the red tram rides it.
// He follows it with his eyes. Scrolling opens the loop and the camera falls through it.
import {T,V,TAU,clamp,mix,smooth,dots,ramp,bump,rnd,glow,free,download,unpack} from '../kit.js'
import {GLTFLoader} from '../loader.js'
import {MID,pose,shot} from './fall.js'

const LAP=13,START=-2.6                       // seconds for one round, and the angle where the tram first appears (0 is in front of him)
const rail=(a,rx,out=V())=>out.set(Math.sin(a)*rx,-.26*Math.cos(a)+.05*Math.sin(a)-.01,Math.cos(a)*.37)
const grown=(age,t)=>smooth(age/3)            // how much of the line is laid
const angle=(age,time,t)=>START+TAU*(smooth(age/3)+Math.max(0,age-1.5)/LAP)+3.4*t*t
const DROP=1.6/2.8,sink=t=>(t-DROP)/(1-DROP)     // the clouds come at DROP: len and out below, see film.js
const f=V(),u=V(),v=V(),at=V(),basis=new T.Matrix4(),gaze=V()

function track(rx){
 const g=new T.Group(),n=260,p=V(),q=V(),out=V(),steel=new T.MeshStandardMaterial({color:0xc9b8d8,metalness:.85,roughness:.28})
 const line=k=>{const c=[];for(let i=0;i<n;i++){const a=START+i/n*TAU;rail(a,rx,p);rail(a+.01,rx,q).sub(p).normalize();out.crossVectors(q,V(0,1,0)).normalize();c.push(p.clone().addScaledVector(out,k))}return new T.CatmullRomCurve3(c,true)}
 const rails=[-.021,.021].map(k=>{const m=new T.Mesh(new T.TubeGeometry(line(k),n,.0028,6,true),steel);m.castShadow=true;g.add(m);return m})
 const N=96,ties=new T.InstancedMesh(new T.BoxGeometry(.064,.004,.0105),new T.MeshStandardMaterial({color:0x6d4433,roughness:.8}),N)
 for(let i=0;i<N;i++){const a=START+(i+.5)/N*TAU;rail(a,rx,p);rail(a+.01,rx,q).sub(p).normalize();u.set(0,1,0).addScaledVector(q,-q.y).normalize();out.crossVectors(u,q);ties.setMatrixAt(i,basis.makeBasis(out,u,q).setPosition(p.addScaledVector(u,-.005)))}
 ties.castShadow=true;ties.frustumCulled=false;g.add(ties)
 // the light that the tram leaves between the rails
 const P=[],U=[],I=[];for(let i=0;i<=n;i++){const a=START+i/n*TAU;rail(a,rx,p);rail(a+.01,rx,q).sub(p).normalize();out.crossVectors(q,V(0,1,0)).normalize();for(const k of [-1,1]){at.copy(p).addScaledVector(out,k*.05);P.push(at.x,at.y+.003,at.z);U.push(i/n,k)}if(i<n){const j=i*2;I.push(j,j+1,j+2,j+1,j+3,j+2)}}
 const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(P,3));s.setAttribute('uv',new T.Float32BufferAttribute(U,2));s.setIndex(I)
 const trail=new T.Mesh(s,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{head:{value:0},laid:{value:0},on:{value:1}},vertexShader:'varying vec2 w;void main(){w=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 w;uniform float head,laid,on;void main(){float d=fract(head-w.x),e=abs(w.y),k=exp(-d*7.)*step(w.x,laid);vec3 c=mix(vec3(.55,.16,1.8),vec3(2.4,.32,.30),exp(-d*9.));gl_FragColor=vec4(c*k*(exp(-e*e*5.)*.8+exp(-pow((e-.42)*13.,2.))*1.5)*on,1.);}'}))
 trail.renderOrder=5;trail.frustumCulled=false;g.add(trail)
 return {g,trail,lay(k){for(const m of rails)m.geometry.setDrawRange(0,Math.floor(k*n)*36);ties.count=Math.floor(k*N)}}
}
// A black sun: a hard bright rim and slow flames, violet on his right and red on his left.
function eclipse(){
 const m=new T.Mesh(new T.PlaneGeometry(4.6,4.6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{t:{value:0},k:{value:1},size:{value:.6},on:{value:1}},vertexShader:'varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 w;uniform float t,k,size,on;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float d=length(w),r=d/(size*max(k,.001));vec2 q=w/max(d,.001);
   float slow=n(q*2.2+vec2(t*.05,-t*.04)),ray=n(q*7.+vec2(-t*.07,t*.05))*.6+n(q*19.+vec2(t*.06,t*.09))*.4;
   float out_=max(0.,r-1.),flame=exp(-out_*mix(9.,2.6,slow*slow*1.4))*(.35+1.1*ray*ray*1.6);
   float rim=exp(-abs(r-1.)*85.)*2.6+exp(-out_*24.)*step(1.,r)*.9;
   vec3 c=mix(vec3(.42,.13,1.25),vec3(1.5,.13,.26),smoothstep(-.75,.75,q.x+.25*q.y));
   float spark=pow(max(0.,dot(q,normalize(vec2(.62,.78)))),700.);
   vec3 l=c*(flame*step(1.,r)*.95+rim*(.55+.7*slow))+vec3(1.,.86,.95)*rim*.28+vec3(1.6,1.1,1.2)*spark*exp(-abs(r-1.)*30.)*1.9;
   float edge=smoothstep(2.3,1.5,d);gl_FragColor=vec4(l*on*edge,(1.-smoothstep(.985,1.,r))*.94*min(on,1.));}`}))
 m.renderOrder=-1;m.frustumCulled=false;return m
}
export default {
 id:'home',name:'Hello',len:2.2,stop:0,beat:[0,.5],side:'center',follow:t=>1-ramp(t,.15,.5),lift:.2,zoom:1.5,out:['clouds',1.2],
 cam:(t,{hero})=>{const y=hero.height.eye-.035,d=sink(t),c=[0,MID,0];if(d>=0)return [shot(d,c)];return [[0,.10,y+.02,1.78,0,y,0,27,0],[.3,-.2,y+.08,1.7,0,y,0,27,.03],[DROP,...shot(0,c).slice(1)]]},
 light:(t,{age})=>{const on=mix(.05,1,ramp(age,.7,2.3)),rim=ramp(age,.1,1.1);return {key:['#fff0e2',3.9*on,-1.6,2.1,3.8],pink:['#ff3558',8.5*rim],violet:['#8a45ff',10*rim],hemi:['#fff2ea','#5a3a80',.95*on],sky:['#030207','#0b0518','#020104'],stars:1.15,haze:.42,env:.5*on}},
 hero(t,{time,age,pointer,camera,hero,phone}){
  const fall=ramp(t,.25,.6),d=sink(t),body=pose(d,[.012*Math.sin(time*.7),MID+.022*Math.sin(time*.95),0],time),a=angle(age,time,t),near=Math.cos(a)
  // He looks at the visitor, and steals a glance whenever the tram passes in front.
  const glance=hero.touch.over||hero.touch.held||hero.touch.feel?0:.9*smooth((near-.35)/.4)*(1-fall)
  rail(a,phone?.29:.325,at).add(hero.skull);at.y+=.05;at.z+=.25
  gaze.copy(camera.position);gaze.x+=pointer.sx*.5;gaze.y-=pointer.sy*.36;gaze.lerp(at,glance)
  return {pos:body.pos,tilt:[body.tilt[0],body.tilt[1]+.03*Math.sin(time*.6)*(1-fall)],clips:[['Type',(1-fall)*.82,1.2+.35*Math.sin(time*.5)],['Float',.18+.82*fall,time]],look:fall<1?gaze:undefined,
   mood:{Smile_L:mix(.35,.3,fall),Smile_R:mix(.65+.15*glance,.55,fall),Grin:.3*(1-glance)*(1-fall),BrowUp_L:mix(.25+.45*glance,.75,fall),BrowUp_R:mix(.1,.7,fall),LookSoft:.4*(1-fall),Oh:.5*ramp(d,.2,.8)}}
 },
 build({phone}){
  const fx=new T.Group(),loop=new T.Group(),dust=dots(phone?320:620,i=>({p:[(rnd(i)-.5)*7,(rnd(i+400)-.42)*5,(rnd(i+900)-.75)*6],c:['#ffb0c4','#a884ff','#ffffff','#ff7a5c'][i%4],s:.008+.028*rnd(i+77)**4}),{uniforms:{burst:{value:0}},move:'p*=1.+burst*(.6+f);p+=.18*vec3(sin(t*.31+f*40.),sin(t*.23+f*70.),cos(t*.27+f*90.));a=.35+.4*sin(t*(.6+f)+f*30.);'})
  const sun=eclipse(),way=track(phone?.29:.325),tram=new T.Group(),lamp=glow('#ffd9a0',.17,0),shine=glow('#ff3b2f',.42,0)
  loop.add(way.g,tram,lamp,shine);fx.add(dust,sun,loop)
  // At the start the film waits for the tram, because the first picture shows it. Without a tram it runs too.
  const wait=download('tram.glb').then(unpack).then(b=>new GLTFLoader().parseAsync(b,'')).then(({scene})=>{
   if(!fx.parent?.parent){free(scene);return}
   const box=new T.Box3().setFromObject(scene),mid=box.getCenter(V()),k=.155/(box.max.x-box.min.x)
   scene.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});if(o.isMesh)o.material.color.setScalar(1.35)})
   scene.position.sub(V(mid.x,box.min.y,mid.z));const g=new T.Group();g.scale.setScalar(k);g.add(scene);tram.add(g);tram.userData.ready=true
  }).catch(e=>console.info('The tram did not load: '+e.message))
  return {fx,wait,dust,sun,loop,way,tram,lamp,shine,rx:phone?.29:.325}
 },
 update(t,{o,time,age,hero,camera}){
  const a=angle(age,time,t),laid=grown(age,t),open=ramp(t,.4,.85),{way,tram,lamp,shine,sun}=o
  o.dust.material.uniforms.t.value=time;o.dust.material.uniforms.burst.value=-.75*(1-smooth(age/1.8))
  o.loop.position.copy(hero.skull);o.loop.scale.setScalar(1+2.2*open);o.loop.rotation.x=.5*open
  way.lay(laid);way.trail.material.uniforms.head.value=(a-START)/TAU%1;way.trail.material.uniforms.laid.value=laid
  rail(a,o.rx,at);rail(a+.02,o.rx,f).sub(at).normalize();u.set(-.25*Math.sin(a),1,-.25*Math.cos(a)).normalize();v.crossVectors(f,u).normalize();u.crossVectors(v,f)
  tram.position.copy(at).addScaledVector(u,.002);tram.quaternion.setFromRotationMatrix(basis.makeBasis(f,u,v));tram.visible=!!tram.userData.ready
  const live=tram.visible?ramp(age,.2,.8):0;tram.scale.setScalar(Math.max(.001,live))
  lamp.position.copy(at).addScaledVector(f,.082).addScaledVector(u,.026);lamp.material.opacity=live*clamp(.45+.55*f.dot(gaze.copy(camera.position).sub(o.loop.position).normalize()))
  shine.position.copy(at).addScaledVector(u,-.01);shine.material.opacity=.34*live
  sun.quaternion.copy(camera.quaternion);sun.position.copy(hero.skull).addScaledVector(gaze.set(0,0,-1).applyQuaternion(camera.quaternion),1.6);sun.position.y+=.02
  const s=sun.material.uniforms;s.t.value=time;s.k.value=mix(.25,1,smooth(age/1.5))*(1+1.3*open);s.on.value=ramp(age,.05,.9)*(1+.6*bump(age,.3,1,1.1,2.4))*(1-ramp(t,.62,.85))
 }
}
