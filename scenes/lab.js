// 9. The lab. The train circles him, breaks into light, lifts him up, and all his skills orbit him.
// Drag or swipe spins the rings, a tile wakes under the pointer, a click pulls it into his hand, a group comes forward.
import {T,V,clamp,mix,smooth,ramp,line,bump,rnd,TAU,dots,slab,glow} from '../kit.js'
const $$=q=>[...document.querySelectorAll(q)],still=matchMedia('(prefers-reduced-motion: reduce)').matches
const HUE=['#b18cff','#ffd24a','#4cb7ff','#ff8a3d','#ff4f6a','#45e6c4','#7dff8a','#ff86d8']
// Four orbits. Every group keeps its own stretch of one orbit, so spacing stays even.
//            middle y, radius x, radius z, front drop, lean, drift
const ORBIT=[[1.36,2.75,1.65,.24,.03,.035],[1.70,2.4,1.25,.34,.5,-.04],[1.72,2.6,1.4,-.8,-.36,.03],[2.36,1.75,.95,-.2,.2,-.045]],ON=[0,1,1,2,2,3,3,2]
const SIZE=.34,COLS=10,group=[],tiles=[]
$$('#skills [data-group]').forEach((g,i)=>{const list=[...g.querySelectorAll('button')];group.push({name:g.dataset.group,n:list.length,list});list.forEach((b,j)=>tiles.push({b,g:i,j,n:list.length,name:b.dataset.skill,p:V(),want:V(),s:0,glow:0,dim:1,wob:rnd(tiles.length)*6}))})
for(let o=0;o<4;o++){const on=tiles.filter(t=>ON[t.g]===o);on.forEach((t,k)=>{t.o=o;t.u=k/on.length*TAU})}     // the first tile of each orbit starts in front: PyTorch and Python
const START=[-.16,.22,.4,.2]
const ROWS=Math.ceil(tiles.length/COLS)
let mesh=null,atlas=null,art={},spin=0,turned=0,drift=0,fold=0,shown=0,pulse=9,burst=9,side=1,landed=false,touched=false,lit=0,push=0,vel=0,seek=null,picked=-1,over=-1,open=-1,home=-1,focus=-1,act=null,swiped=0,dragging=false,active=false,seen=0
const hands={l:{at:V(-.4,1.6,.6),to:V(),w:0,want:0},r:{at:V(.4,1.6,.6),to:V(),w:0,want:0}},eyes=V(0,2,4),PALM=V(-.62,1.72,.62),point=V()
const play=name=>{act={name,at:null}}

// ---------- the pictures on the tiles: one canvas for all ----------
function wrap(x,text,max){const out=[];let row='';for(const w of text.split(' ')){if(row&&x.measureText(row+' '+w).width>max){out.push(row);row=w}else row=row?row+' '+w:w}out.push(row);return out}
// One simple sign per group, 60 units high, for skills without a logo.
function symbol(x,g,hue){
 const go=(...p)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()},dot=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()}
 x.strokeStyle=x.fillStyle=hue;x.lineWidth=7;x.lineCap=x.lineJoin='round'
 if(g===0){go([8,14],[42,32],[8,50]);go([8,14],[8,50]);go([42,32],[72,32]);for(const p of [[8,14],[8,50],[42,32],[72,32]])dot(...p,9)}
 else if(g===1){go([22,12],[4,32],[22,52]);go([56,12],[74,32],[56,52])}
 else if(g===2){x.beginPath();x.arc(20,40,14,1.57,4.4);x.arc(38,26,18,3.6,5.9);x.arc(60,40,14,4.6,7.85);x.closePath();x.stroke()}
 else if(g===3)go([4,36],[20,36],[30,10],[44,56],[54,30],[60,36],[76,36])
 else if(g===4){go([32,6],[58,14],[56,38],[32,58],[8,38],[6,14],[32,6]);go([22,30],[30,38],[44,22])}
 else if(g===5){go([34,4],[62,18],[62,46],[34,60],[6,46],[6,18],[34,4]);go([6,18],[34,32],[62,18]);go([34,32],[34,60])}
 else if(g===6){x.beginPath();x.roundRect(8,18,52,38,10);x.stroke();go([34,18],[34,6]);dot(24,36,5);dot(44,36,5)}
 else{x.beginPath();x.arc(32,32,15,0,7);x.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;go([32+21*Math.cos(a),32+21*Math.sin(a)],[32+27*Math.cos(a),32+27*Math.sin(a)])}}
}
let painting=0
async function paint(cell){ // in small bites, so the film keeps moving
 const turn=++painting,c=atlas?.image||document.createElement('canvas');c.width=COLS*cell;c.height=ROWS*cell;const x=c.getContext('2d'),u=cell/256,font=(w,s)=>`${w} ${s*u}px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif`
 if(!atlas){atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8}
 let since=performance.now()
 for(const [i,t] of tiles.entries()){
  if(performance.now()-since>4){await new Promise(r=>setTimeout(r));if(turn!==painting)return;since=performance.now()}
  const X=i%COLS*cell,Y=Math.floor(i/COLS)*cell,hue=HUE[t.g],im=art[t.b.dataset.logo];x.save();x.translate(X,Y);x.beginPath();x.rect(2,2,cell-4,cell-4);x.clip();x.textAlign='center'
  if(im){x.drawImage(im,64*u,38*u,128*u,128*u);x.fillStyle='#fff';let s=27;x.font=font(700,s);while(x.measureText(t.name).width>214*u)x.font=font(700,--s);x.fillText(t.name,128*u,216*u)}
  else{ // no logo: the name itself is the picture, set large, with a mark in the colour of its group
   let s=66,rows;do{x.font=font(800,s);rows=wrap(x,t.name,214*u);s-=2}while(s>20&&(rows.length*s*1.02>140||rows.some(r=>x.measureText(r).width>214*u)))
   x.textAlign='left';x.fillStyle='#fff';const h=(s+2)*1.02*u;rows.forEach((r,k)=>x.fillText(r,22*u,226*u-(rows.length-1-k)*h));x.translate(22*u,20*u);x.scale(u,u);symbol(x,t.g,hue)
  }
  x.restore()
 }
 atlas.needsUpdate=true
}
const material=()=>new T.ShaderMaterial({transparent:true,uniforms:{map:{value:atlas},time:{value:0},grid:{value:new T.Vector2(COLS,ROWS)}},
 vertexShader:`attribute vec2 cell;attribute vec3 hue;attribute vec3 state;varying vec2 vU,vC;varying vec3 vN,vV,vH,vS;varying float vF;
  void main(){vU=position.xy/${SIZE.toFixed(3)}+.5;vC=cell;vH=hue;vS=state;vF=normal.z;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D map;uniform vec2 grid;uniform float time;varying vec2 vU,vC;varying vec3 vN,vV,vH,vS;varying float vF;
  void main(){vec3 N=normalize(vN),W=normalize(vV);float face=step(.6,abs(vF)),f=pow(max(0.,1.-abs(dot(N,W))),2.5);vec3 R=reflect(-W,N);
   vec2 u=vU;if(vF<0.)u.x=1.-u.x;vec2 e=abs(vU-.5)*2.;float edge=smoothstep(.86,.99,max(e.x,e.y));
   vec4 t=texture2D(map,vec2((vC.x+clamp(u.x,.01,.99))/grid.x,1.-(vC.y+1.-clamp(u.y,.01,.99))/grid.y));
   float band=smoothstep(.10,.0,abs(fract(R.x*.55+R.y*.8+.18)-.5)-.02);
   vec3 g=mix(vec3(.022,.016,.050),vH*.17,vU.y*vU.y*.8)+vH*(f*.6+edge*(.75+1.8*vS.x))+vec3(1.,.96,1.)*band*.10+vH*vS.x*.16;
   vec3 c=mix(g,t.rgb*(1.18+.5*vS.x),t.a*face);float a=mix(.62+.3*f+.3*edge+.25*vS.x,1.,t.a*face);
   gl_FragColor=vec4(c*vS.y,clamp(a,0.,1.)*vS.z);}`})

// ---------- where everything is ----------
const tmp=V(),mat=new T.Matrix4(),quat=new T.Quaternion(),flip=new T.Quaternion(),eul=new T.Euler(),size=V(),order=tiles.map((_,i)=>i),tone=new T.Color(),up=V(0,1,0)
const rate=t=>picked<0?1-.12*t.o:t.g===picked?1:.25
const angle=t=>picked>=0&&t.g===picked?t.j/t.n*TAU+spin:t.u+START[t.o]+spin*rate(t)+drift*ORBIT[t.o][5]
function spotOf(t,phone,out){ // the seat of a tile, returned with its size and light
 const a=angle(t),sx=Math.sin(a),cz=Math.cos(a),narrow=phone?.5:1
 if(picked>=0){
  if(t.g===picked){const big=t.n>12;out.set(sx*(big?2.5:2)*narrow,1.50-cz*.34,cz*1.45+.1);return [1.14,1,cz]}
  const [y,rx,,,lean]=ORBIT[t.o];out.set(sx*rx*.72*narrow,y+.55+sx*lean*.4,-2.5+cz*.25);return [.55,.24,-1]
 }
 const [y,rx,rz,drop,lean]=ORBIT[t.o];out.set(sx*rx*narrow,y-cz*drop+sx*lean,cz*rz);return [1,mix(.3,1,smooth((cz+.75)/1.25)),cz]
}
function step(t,ctx){
 const {time,dt,camera,phone,W,H}=ctx,come=ramp(t,.22,.42),leave=ramp(t,.9,1),ease=n=>ctx.still?1:1-Math.exp(-dt*n)
 if(dt){
  // The hand leads and the rings follow a moment later.
  if(!dragging){if(seek!=null){vel=(seek-turned)*5;if(Math.abs(seek-turned)<.004)seek=null}else vel*=Math.exp(-dt*1.5);turned+=vel*dt}else vel*=Math.exp(-dt*9)
  spin+=(turned-spin)*ease(8);if(open<0&&over<0&&focus<0)drift+=dt;pulse+=dt;burst+=dt
 }
 const title=1-shown,half=camera.projectionMatrix.elements[5]*SIZE*.5
 // A tile behind a nearer one steps back, so the front row always reads.
 for(const o of tiles){tmp.copy(o.p).project(camera);const z=Math.max(.3,Math.sqrt(o.d||9));o.sx=tmp.x*W/H;o.sy=tmp.y;o.r=half*o.s/z;o.z=z}
 for(const o of tiles){let cover=0;for(const q of tiles)if(q!==o&&q.z<o.z&&q.s>.2){const x=o.r+q.r-Math.abs(o.sx-q.sx),y=o.r+q.r-Math.abs(o.sy-q.sy);if(x>0&&y>0)cover=Math.max(cover,Math.min(1,x*y/(2*o.r*o.r+1e-6)))}o.cover=cover}
 tiles.forEach((o,i)=>{
  const [s,light,cz]=spotOf(o,phone,o.want),mine=i===open,wake=i===over||i===focus,far=mix(2.6,0,smooth(come*1.5-rnd(i)*.5))+leave*(2+4*rnd(i+4));tmp.copy(o.want);tmp.y=0;o.want.addScaledVector(tmp.normalize(),far);o.want.y+=.025*Math.sin(time*.9+o.wob)+(rnd(i+9)-.5)*leave*5
  let big=s*(phone?.82:1)*smooth(come*1.7-rnd(i+3)*.6)*(1-leave),glow=wake?1:0,dim=light*(1-.9*smooth(o.cover*1.6))*(1-smooth((o.sy+o.r-.82)/.08))     // the strip of the logo and menu stays free

  if(mine){o.want.copy(PALM);big=phone?1.15:1.35;glow=.8;dim=1}else if(wake){o.want.y+=.04;big*=1.22;dim=1}else if(open>=0)dim*=.45
  // the heading keeps a quiet place behind it until the first touch
  if(title>.01&&!mine){tmp.copy(o.p).project(camera);if(tmp.y>.5&&Math.abs(tmp.x)<(phone?.95:.42))dim*=1-.93*title}
  const speed=mine||i===home?6.5:o.s<.02?60:14
  if(dt||ctx.still){o.p.lerp(o.want,ease(speed));o.s=mix(o.s,big,ease(11));o.glow=mix(o.glow,glow,ease(12));o.dim=mix(o.dim,dim,ease(6))}
  o.d=o.p.distanceToSquared(camera.position);o.cz=cz
 })
 if(open>=0&&!landed&&tiles[open].p.distanceTo(PALM)<.12){landed=true;pulse=0}
 if(home>=0&&tiles[home].p.distanceTo(tiles[home].want)<.05)home=-1
 // far tiles first, so the glass blends in the right order. All of them face the lens.
 order.sort((a,b)=>tiles[b].d-tiles[a].d);const at=mesh.geometry.attributes
 order.forEach((i,n)=>{
  const o=tiles[i],lean=clamp(vel*.05,-.35,.35);quat.setFromEuler(eul.set(Math.atan2(o.p.y-camera.position.y,Math.hypot(camera.position.x-o.p.x,camera.position.z-o.p.z))*.8,Math.atan2(camera.position.x-o.p.x,camera.position.z-o.p.z)*.85+.06*Math.sin(time*.8+o.wob)+lean,.02*Math.sin(time*.7+o.wob),'YXZ'))
  mesh.setMatrixAt(n,mat.compose(o.p,quat,size.setScalar(Math.max(o.s,.0001))));at.cell.setXY(n,i%COLS,Math.floor(i/COLS));tone.set(HUE[o.g]);at.hue.setXYZ(n,tone.r,tone.g,tone.b);at.state.setXYZ(n,o.glow,mix(.35,1,o.dim),Math.min(1,o.dim*1.35)*smooth((Math.sqrt(o.d)-.9)/.7))
 })
 mesh.instanceMatrix.needsUpdate=at.cell.needsUpdate=at.hue.needsUpdate=at.state.needsUpdate=true
}
function under(px,py,ctx,fat=1){ // the tile under the pointer, nearest first
 let best=-1,d=1e9;const {camera,W,H,phone}=ctx,k=camera.projectionMatrix.elements[5]*H/2
 tiles.forEach((o,i)=>{if(o.s<.2)return;tmp.copy(o.p).project(camera);const x=(tmp.x+1)*W/2,y=(1-tmp.y)*H/2,z=Math.sqrt(o.d),r=SIZE*o.s*.5*k/z;if(o.dim<.2)return;if(o.p.z<-.2&&Math.abs(o.p.x)<.42&&o.p.y<2.6)return;if(Math.abs(px-x)<Math.max(r,phone?18:9)*fat&&Math.abs(py-y)<Math.max(r,phone?18:9)*fat&&z<d){d=z;best=i}});return best
}
// ---------- what the visitor does ----------
let pressed=-1,now=null     // the last frame's context
function front(i){const o=tiles[i],a=angle(o)+(turned-spin)*rate(o)-.3,d=Math.atan2(Math.sin(-a),Math.cos(-a));seek=turned+d/rate(o)}
function meet(){touched=true}
function take(i){meet();landed=false;if(open===i)return put();if(open>=0)home=open;open=i;play('Grab');lab.card.open(tiles[i].b);$$('#skills button').forEach(b=>b.ariaExpanded=b===tiles[i].b?'true':'false')}
function put(){if(open<0)return;home=open;tiles[open].b.ariaExpanded='false';open=-1;play('SwipeL');lab.card.close()}
function choose(g){meet();burst=0;side=0;picked=picked===g?-1:g;seek=null;put();play(picked<0?'SwipeR':'Open');vel=spin=turned=0;$$('#groups button').forEach((b,i)=>b.ariaPressed=String(i-1===picked))}
{const box=document.querySelector('#groups');['All',...group.map(g=>g.name)].forEach((name,i)=>{const b=document.createElement('button');if(i){const dot=document.createElement('i');b.style.setProperty('--c',HUE[i-1]);b.append(dot)}b.append(name);b.ariaPressed=String(!i);b.onclick=()=>i?choose(i-1):choose(picked);box.append(b)})}
tiles.forEach((o,i)=>{
 o.b.setAttribute('aria-controls','card');o.b.ariaExpanded='false'
 o.b.addEventListener('focus',()=>{if(!o.b.matches(':focus-visible'))return;focus=i;over=-1;if(picked>=0&&picked!==o.g)choose(o.g);front(i)})
 o.b.addEventListener('blur',()=>{if(focus===i)focus=-1});o.b.addEventListener('click',()=>take(i))
 o.b.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d||e.key==='Home'||e.key==='End'){e.preventDefault();tiles[d?(i+d+tiles.length)%tiles.length:e.key==='Home'?0:tiles.length-1].b.focus({preventScroll:!still&&!document.body.classList.contains('fallback')})}})
})

const lab={
 id:'lab',name:'The lab: my skills',set:'lab',len:5.4,stop:.58,beat:[.38,.92],side:'center',lift:.2,out:['shatter',1],zoom:1.55,far:400,
 card:{open(){},close(){}},
 cam(t,ctx){const a=mix(-3.6,0,ramp(t,0,.4)),r=mix(8.2,4.15,ramp(t,.05,.42))*(1-.07*push),up=ramp(t,.88,1);return [[0,Math.sin(a+.7*up)*r,mix(.9,1.3,ramp(t,.1,.42))+2.2*up,Math.cos(a+.7*up)*r,0,mix(1.5,1.56,ramp(t,.2,.4)),0,38,.08*bump(t,.02,.12,.24,.38)]]},
 pan:({phone})=>phone?-.5*lit:.26*lit,
 light:()=>({key:['#fff0ea',2.9],pink:['#ff2f6e',8],violet:['#7a3dff',9],hemi:['#eadcff','#2c1246',.8],sky:['#07040f','#1d0b36','#050309'],stars:.9,haze:.9,env:.55,lamps:[['#a66bff',2,0,.4,1.4,5],[HUE[tiles[open>=0?open:Math.max(0,home)].g],1.0*lit,PALM.x+.12,PALM.y,PALM.z-.05,2.4]]}),
 hero(t,ctx){
  const {time,dt,hero}=ctx,up=line(t,.1,.36),fly=ramp(t,.30,.38);now=ctx;active=t>.3&&t<.94
  let one=0,at=0
  if(act){
   act.at??=time;at=time-act.at
   // Grab ends on Open's first pose. Keep its weight through the join.
   const d=hero.lasts(act.name),join=act.name==='Grab'&&open>=0
   one=(act.joined?1:smooth(at/.18))*(join?1:1-smooth((at-d+.35)/.35))
   if(at>=d){at-=d;act=join?{name:'Open',at:time-at,joined:true}:null;one=act?1:0}
  }
  if(!active)one=0
  // eyes: the tile in his hand, the one that is awake, else the visitor
  const target=open>=0?open:over>=0?over:focus,{l,r}=hands
  if(dt){
   lit=mix(lit,open>=0?1:0,1-Math.exp(-dt*5));push=mix(push,Math.max(open>=0?.7:0,1.4*Math.exp(-burst*3)),1-Math.exp(-dt*6));shown=mix(shown,touched?1:0,1-Math.exp(-dt*3));document.querySelector('#lab .title').style.opacity=1-shown
   l.want=r.want=0
   if(open>=0){r.to.copy(tiles[open].p);r.to.y-=.31;r.to.z-=.06;r.want=.9*ramp(tiles[open].p.distanceTo(PALM),2.2,.4)+.0}
   if(target>=0&&target!==open||dragging||open<0&&ctx.pointer.on&&active){
    if(target>=0&&target!==open)point.copy(tiles[target].p);else{point.set(ctx.pointer.x,-ctx.pointer.y,.5).unproject(ctx.camera).sub(ctx.camera.position).normalize();point.multiplyScalar((ctx.camera.position.z-.8)/Math.max(.2,-point.z)).add(ctx.camera.position)}
    const side=open>=0||point.x>0?l:r,w=target>=0?.72:dragging?.8:.45;side.to.copy(point);side.want=w*(open>=0?.4:1)
    if(dragging){const o=side===l?r:l;if(open<0){o.to.copy(point);o.to.x-=side===l?.7:-.7;o.to.y-=.12;o.want=.55}}
   }
   const k=1-Math.exp(-dt*7);for(const h of [l,r]){h.at.lerp(h.to,k);h.w=mix(h.w,active?h.want*(1-.75*one):0,1-Math.exp(-dt*5))}
   eyes.lerp(target>=0?tiles[target].p:tmp.copy(ctx.camera.position).addScaledVector(V(1,0,0),ctx.pointer.sx*2.2).addScaledVector(V(0,-1,0),ctx.pointer.sy*1.4),1-Math.exp(-dt*9))
  }
  const base=[['LiftOff',1-fly,up*hero.lasts('LiftOff')],['Conduct',fly*(1-one),time]];if(one)base.push([act.name,fly*one,at])
  return {pos:[0,.55*ramp(t,.12,.34),0],clips:base,look:t>.36?eyes:undefined,gaze:.9,hands:{l:[l.at,l.w],r:[r.at,r.w]},
   mood:open>=0?{Smile_L:.55,Smile_R:.7,BrowUp_L:.55,BrowUp_R:.35,Grin:.35}:{Smile_L:.3+.2*fly,Smile_R:.55,BrowUp_L:.2+.6*bump(t,.12,.2,.34,.42),BrowUp_R:.15+.6*bump(t,.12,.2,.34,.42),Oh:.6*bump(t,.14,.2,.3,.38),Grin:.3*fly,Squint_L:over>=0?.25:0,Squint_R:over>=0?.25:0}}
 },
 build({phone}){
  const fx=new T.Group(),n=tiles.length;paint(phone?160:256)
  const g=slab(SIZE,SIZE,.028,.055);for(const [k,s] of [['cell',2],['hue',3],['state',3]]){const a=new T.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
  mesh=new T.InstancedMesh(g,material(),n);mesh.frustumCulled=false;mesh.renderOrder=7;fx.add(mesh)
  // The train is made of light: dots in the shape of three cars run round him, then every dot finds its place in a ring.
  const N=phone?2600:5200,train=dots(N,i=>{const car=Math.floor(rnd(i)*3),side=rnd(i+.3),e=rnd(i+.6),u=rnd(i+.9);let x,y;if(side<.36){x=-.42;y=e*1.05}else if(side<.72){x=.42;y=e*1.05}else{x=(e-.5)*.84;y=1.05}const pane=side<.72&&y>.5&&y<.86&&(u*9)%1>.18
    return {p:[x,y,car*.55+u*.5],c:pane?'#ffd9a0':y<.12||(y>.98&&y<1.03)?'#ffffff':'#ff2036',s:.034+.02*rnd(i+5),f:rnd(i+8)}},
   {uniforms:{head:{value:0},k2:{value:0},on:{value:1}},move:`a=head-p.z*1.15;float R=4.6+p.x;vec3 q=vec3(sin(a)*R,.35+p.y+.35*sin(a*1.+.5),cos(a)*R);
     float ring=floor(f*6.),z=clamp(k2*1.8-fract(f*37.)*.8,0.,1.);z=z*z*(3.-2.*z);float b=f*6.283*41.+t*(.25+.09*ring)*(mod(ring,2.)*2.-1.),r=1.35+ring*.42;vec3 o=vec3(sin(b)*r,1.7+(ring-2.5)*.18+cos(b)*r*.32*(mod(ring,2.)-.5),cos(b)*r);
     p=mix(q,o,z)+vec3(sin(f*90.),cos(f*70.),sin(f*50.))*sin(z*3.1416)*.9;c=mix(c,mix(vec3(1.,.12,.3),vec3(.45,.2,1.),fract(f*6.)),z*.85);s*=mix(1.,.6,z);a=on*(1.-.62*z);`})
  fx.add(train);// Thin orbits: fine dots, a small tick every so often, and sparks that run along them.
  const lines=dots(4*900,i=>{const o=Math.floor(i/900),q=ORBIT[o],tick=i%30===0;return {p:[i%900/900*TAU,o,0],c:['#a77bff','#ffce5c','#ff5f7c','#58dcff'][o],s:tick?.03:.010,f:i%900/900}},{uniforms:{narrow:{value:phone?.5:1},turn:{value:0},hit:{value:0},on:{value:0}},
   move:`float w=p.x,o=p.y;vec4 A=o<.5?vec4(1.36,2.75,1.65,.24):o<1.5?vec4(1.70,2.4,1.25,.34):o<2.5?vec4(1.72,2.6,1.4,-.8):vec4(2.36,1.75,.95,-.2);float L=o<.5?.03:o<1.5?.5:o<2.5?-.36:.2;
    w+=turn*(1.-.12*o);p=vec3(sin(w)*A.y*narrow,A.x-cos(w)*A.w+sin(w)*L,cos(w)*A.z);float run=fract(f*3.-t*(.10+.03*o)+o*.3),spark=pow(run,26.);s*=1.+4.*spark+1.5*hit;c*=1.+2.5*spark+2.*hit;a=on*(.30+.7*spark+.5*hit)*smoothstep(-2.4,.8,p.z+.6);`})
  const flash=dots(phone?160:320,i=>({p:[rnd(i)-.5,rnd(i+50)-.5,rnd(i+90)-.5],c:['#ff4f7f','#b18cff','#7ff0ff','#fff0c8'][i%4],s:.02+.035*rnd(i+7)}),{uniforms:{age:{value:9},way:{value:V()},at:{value:V()}},move:'float g=1.-exp(-age*3.2);p=at+way*g*(.4+1.9*f)+normalize(p+.001)*g*(.25+.9*fract(f*31.));p.y-=age*age*.12;a=smoothstep(0.,.05,age)*exp(-age*2.6);'})
  const palm=new T.Mesh(new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));fx.add(lines,flash,palm)
  const halo=glow('#7a2bff',5,.5);halo.position.set(0,1.7,-1.6);fx.add(halo);return {fx,train,halo,lines,flash,palm}
 },
 update(t,ctx){
  const {o,set,time}=ctx,u=o.train.material.uniforms;u.t.value=time;u.head.value=-1.2+t*24+time*.0;u.k2.value=ramp(t,.17,.36);u.on.value=ramp(t,-.02,.03)*(1-.75*ramp(t,.4,.5))*(1-ramp(t,.92,1));o.halo.material.opacity=.15+.4*ramp(t,.25,.4)
  if(set){set.tick(time);const at=set.at,lift=at.Move_Lift,beam=bump(t,.08,.18,.30,.42);if(lift){lift.visible=beam>.01;lift.scale.set(beam,Math.max(beam,.01),beam)}
   for(const n in at)if(/^Move_Ring/.test(n))at[n].visible=false     // this file draws the orbits
   for(const n in at)if(/^Move_P_/.test(n)){const p=at[n];p.visible=t<.3;const ring=p.userData.ring,to=Array.isArray(ring)?ring:ring?.at;if(Array.isArray(to)){p.userData.rest??=p.position.clone();p.position.copy(p.userData.rest).lerp(tmp.set(...to),ramp(t,.17,.32))}}}
  if(mesh)step(t,ctx)
  const v=o.lines.material.uniforms,g=o.flash.material.uniforms,hit=Math.exp(-burst*3);v.t.value=time;v.turn.value=spin;v.hit.value=hit;v.on.value=ramp(t,.30,.42)*(1-ramp(t,.9,.98))*(picked<0?1:.35)*(open<0?1:.5)
  g.age.value=Math.min(burst,9);if(burst<.05){const h=hands[side>0?'l':'r'];g.at.value.copy(side?h.at:tmp.set(0,1.55,.5));g.way.value.set(side*1.2,.15,.1)}
  o.palm.position.copy(PALM);o.palm.lookAt(ctx.camera.position);o.palm.scale.setScalar(.18+pulse*1.5);o.palm.material.opacity=active?Math.exp(-pulse*4)*.9:0;o.palm.material.color.set(HUE[tiles[Math.max(0,open)].g]).multiplyScalar(2)
  if(!active){pressed=over=-1;dragging=false;if(open>=0)put()}
 },
 hover(p,canvas,tip){
  if(!active||!now)return;const i=under(p.px,p.py,now);over=i===open?-1:i;if(over>=0)meet();canvas.style.cursor=over>=0?'pointer':'grab';tip.hidden=over<0;if(over>=0){tip.textContent=tiles[over].name;tip.style.left=Math.min(p.px+22,innerWidth-190)+'px';tip.style.top=Math.max(p.py-56,5)+'px'}
 },
 down(e){if(!active)return;dragging=true;seek=null;vel=0;pressed=under(e.clientX,e.clientY,now,e.pointerType==='touch'?1.4:1.1);over=pressed},
 drag(dx){if(!active||!now)return;const turn=dx/Math.min(now.W,1100)*3.4;meet();turned+=turn;vel=mix(vel,turn*60,.35);if(Math.abs(dx)>3&&over>=0)over=-1;const at=performance.now();if(Math.abs(vel)>2.2&&at-swiped>1500&&open<0){swiped=at;burst=0;side=Math.sign(vel);play(vel>0?'SwipeL':'SwipeR')}},
 up(e,tap){const i=pressed;pressed=-1;dragging=false;over=-1;vel=tap?0:clamp(vel,-9,9);if(active&&tap){if(i>=0)take(i);else put()}},
 close(){if(open>=0)put()},
 async logos(list){await Promise.all(Object.entries(list).map(async([k,src])=>{const im=new Image();im.src=src;try{await im.decode();art[k]=im}catch{console.info('Logo '+k+' did not decode')}}));if(atlas)paint(atlas.image.width/COLS)},
 debug:{tiles,get open(){return open},get spin(){return spin},get vel(){return vel},get over(){return over},get picked(){return picked},get act(){return act?.name}}
}
export default lab
