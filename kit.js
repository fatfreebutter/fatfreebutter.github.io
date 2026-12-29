// Shared helpers: numbers, timing, simple geometry, canvas textures and file loading.
import * as T from './three.js'
import {mergeGeometries} from './utils.js'
export {T}
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>clamp(x)**2*(3-2*clamp(x)),TAU=Math.PI*2
export const ramp=(t,a,b)=>smooth((t-a)/(b-a))                       // 0 before a, 1 after b
export const line=(t,a,b)=>clamp((t-a)/(b-a))
export const bump=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))            // up from a to b, down from c to d
export const back=x=>{x=clamp(x);return 1+2.7*(x-1)**3+1.7*(x-1)**2}  // arrives a little too far, then settles
export const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// Rows are [t, value, value, ...]. A curve through all of them that never runs past a value it is about to stop at.
export function keys(rows,t,out=[]){
 const n=rows.length-1,end=t<=rows[0][0]?rows[0]:t>=rows[n][0]?rows[n]:null;if(end){for(let k=1;k<end.length;k++)out[k-1]=end[k];return out}
 let i=0;while(t>rows[i+1][0])i++
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],u=(t-a[0])/h
 const slope=(j,k)=>{ // monotone tangent
  if(j<=0||j>=n)return 0
  const p=rows[j-1],q=rows[j],r=rows[j+1],l=(q[k]-p[k])/(q[0]-p[0]),m=(r[k]-q[k])/(r[0]-q[0]);return l*m<=0?0:2*l*m/(l+m)
 }
 for(let k=1;k<a.length;k++){const m=slope(i,k)*h,o=slope(i+1,k)*h;out[k-1]=(1+2*u)*(1-u)**2*a[k]+u*(1-u)**2*m+u*u*(3-2*u)*b[k]+u*u*(u-1)*o}
 return out
}
// Damped spring, stepped finely enough for slow frames. loss = 2*sqrt(stiff) stops without overshoot.
export function spring(o,goal,stiff,loss,dt){for(let n=0;n<4;n++){o.v+=((goal-o.x)*stiff-o.v*loss)*dt/4;o.x+=o.v*dt/4}return o.x}

// ---------- simple sets ----------
// Collects painted shapes and joins them into one solid mesh and one glowing mesh.
export class Kit{
 constructor(){this.solid=[];this.lit=[]}
 add(g,color,at=[0,0,0],turn=[0,0,0],glow=0){
  g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new T.Matrix4().compose(V(...at),new T.Quaternion().setFromEuler(new T.Euler(...turn)),V(1,1,1)))
  const c=new T.Color(color).multiplyScalar(glow||1),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3)
  g.setAttribute('color',new T.BufferAttribute(a,3));(glow?this.lit:this.solid).push(g);return this
 }
 box(w,h,d,color,at,turn,glow){return this.add(new T.BoxGeometry(w,h,d),color,at,turn,glow)}
 round(w,h,d,r,color,at,turn,glow){return this.add(slab(w,h,d,r),color,at,turn,glow)}
 tube(r,R,h,color,at,turn,glow,n=20){return this.add(new T.CylinderGeometry(r,R,h,n),color,at,turn,glow)}
 ball(r,color,at,glow,n=16){return this.add(new T.SphereGeometry(r,n,n/2),color,at,[0,0,0],glow)}
 group({rough=.7,metal=0,shadow=true}={}){
  const g=new T.Group()
  if(this.solid.length){const m=new T.Mesh(mergeGeometries(this.solid),new T.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:metal}));m.castShadow=m.receiveShadow=shadow;g.add(m)}
  if(this.lit.length)g.add(new T.Mesh(mergeGeometries(this.lit),new T.MeshBasicMaterial({vertexColors:true})))
  for(const x of [...this.solid,...this.lit])x.dispose()
  return g
 }
}
export function outline(w,h,r){
 const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s
}
export function slab(w,h,d,r){const b=Math.min(r,d)*.3,g=new T.ExtrudeGeometry(outline(w-2*b,h-2*b,Math.max(.001,r-b)),{depth:Math.max(.001,d-2*b),bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5});g.translate(0,0,-d/2+b);return g}
// uv from 0 to 1 over the face, for screens
export function plate(w,h,r){const g=new T.ShapeGeometry(outline(w,h,r),6),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g}
export function canvas(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');paint(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
let blur
// Written as plain numbers: Safari turns faint pixels of a canvas into coloured specks.
export function soft(){
 if(blur)return blur
 const n=64,d=new Uint8Array(n*n*4).fill(255);for(let i=0;i<n*n;i++){const k=Math.min(1,Math.hypot(i%n-31.5,(i/n|0)-31.5)/32);d[i*4+3]=Math.round(255*Math.exp(-k*k*5)*(1-k))}
 blur=new T.DataTexture(d,n,n);blur.magFilter=T.LinearFilter;blur.minFilter=T.LinearMipmapLinearFilter;blur.generateMipmaps=true;blur.needsUpdate=true;return blur
}
export function glow(color,size,opacity=1){const s=new T.Sprite(new T.SpriteMaterial({map:soft(),color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));s.scale.setScalar(size);return s}
// Round points in one draw call. Every point has a colour, a size and a phase. `move` is GLSL that may change p, c and s.
export function dots(n,put,{move='',size=1,add=true,uniforms={},soft=true}={}){
 const P=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n*2),c=new T.Color()
 for(let i=0;i<n;i++){const d=put(i);P.set(d.p,i*3);c.set(d.c??0xffffff).toArray(C,i*3);S[i*2]=d.s??1;S[i*2+1]=d.f??rnd(i)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('info',new T.BufferAttribute(S,2))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{t:{value:0},k:{value:1},size:{value:size},px:screen,...uniforms},
  vertexShader:`attribute vec3 color;attribute vec2 info;uniform float t,k,size,px;${Object.keys(uniforms).map(u=>`uniform ${uniforms[u].value?.isVector3?'vec3':'float'} ${u};`).join('')}varying vec4 v;
   void main(){vec3 p=position,c=color;float s=info.x,f=info.y,a=1.;${move}
   vec4 eye_=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye_;float dot_=s*size*px*.5*projectionMatrix[1][1]/max(.05,-eye_.z);v=vec4(c,a*min(1.,dot_*dot_*.5)*smoothstep(.05,.4,-eye_.z));gl_PointSize=clamp(dot_,1.4,px*.3);}`,
  fragmentShader:`varying vec4 v;void main(){float r=length(gl_PointCoord-.5)*2.,a=${soft?'exp(-r*r*3.5)*smoothstep(1.,.7,r)':'smoothstep(1.,.8,r)'};if(a*v.a<.004)discard;gl_FragColor=vec4(v.rgb,a*v.a);}`})
 const o=new T.Points(g,m);o.frustumCulled=false;return o
}
export const screen={value:810}   // drawing height in pixels, shared by all point clouds
// Materials are left alone: disposing one throws away its finished shader, and building that again is what makes a phone stutter.
export function free(root){root.removeFromParent();root.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const k in m)if(m[k]?.isTexture&&m[k]!==blur)m[k].dispose();for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture&&u.value!==blur&&!u.value.isRenderTargetTexture)u.value.dispose()}o.skeleton?.dispose();if(o.isInstancedMesh)o.dispose()})}

// ---------- files ----------
// Download with progress. Gives up when nothing arrives for 20 seconds.
export async function download(file,progress=()=>{}){
 const stop=new AbortController(),chunks=[];let timer,got=0
 const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>stop.abort(Error(file+' stalled')),20000)}
 try{
  alive()
  const r=await fetch(file,{signal:stop.signal});if(!r.ok)throw Error(file+' '+r.status)
  const total=+r.headers.get('content-length'),reader=r.body.getReader()
  for(let c;!(c=await reader.read()).done;){alive();chunks.push(c.value);got+=c.value.length;if(total)progress(Math.min(1,got/total))}
 }finally{clearTimeout(timer)}
 return new Blob(chunks)
}
// Undo pack.py, which describes the format. Returns an ordinary GLB. A plain GLB passes through.
export async function unpack(blob){
 const magic=new Uint8Array(await blob.slice(0,2).arrayBuffer())
 if(magic[0]!==31||magic[1]!==139)return blob.arrayBuffer()
 const src=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const [headSize,binSize,planSize]=new Uint32Array(src,0,3),head=new Uint8Array(src,12,headSize),read=a=>JSON.parse(new TextDecoder().decode(a))
 const views=read(head).bufferViews,plan=read(new Uint8Array(src,12+headSize,planSize)),pad=(headSize+3)&~3
 const out=new Uint8Array(28+pad+binSize),info=new DataView(out.buffer);let at=12+headSize+planSize
 ;[0x46546C67,2,out.length,pad,0x4E4F534A].forEach((x,i)=>info.setUint32(i*4,x,true))
 out.fill(32,20,20+pad);out.set(head,20);info.setUint32(20+pad,binSize,true);info.setUint32(24+pad,0x4E4942,true)
 let since=performance.now()
 for(const [i,[kind,cols,step]] of plan.entries()){
  if(performance.now()-since>5){await new Promise(r=>setTimeout(r));since=performance.now()} // in small bites, so the film keeps moving
 const {byteOffset=0,byteLength:size}=views[i]
 if(kind==='raw'){out.set(new Uint8Array(src,at,size),28+pad+byteOffset);at+=size;continue}
 const a=new({u8:Uint8Array,u16:Uint16Array,u32:Uint32Array}[kind]||Float32Array)(size/({u8:1,u16:2}[kind]||4)),rows=a.length/cols,oct=kind==='oct',n=(oct?2:cols)*rows,b=new Uint8Array(src,at,n*4);at+=n*4
 for(let c=0,k=0;c<n/rows;c++)for(let j=0,q=0;j<rows;j++,k++){const z=b[k]|b[k+n]<<8|b[k+2*n]<<16|b[k+3*n]<<24;q+=z>>>1^-(z&1);a[j*cols+c]=q*step}
 if(oct)for(let j=0;j<a.length;j+=3){
 let x=a[j],y=a[j+1],z=1-Math.abs(x)-Math.abs(y)
 if(z<0)[x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)]
 const l=Math.hypot(x,y,z);a[j]=x/l;a[j+1]=y/l;a[j+2]=z/l
 }
 out.set(new Uint8Array(a.buffer),28+pad+byteOffset)
 }
 return out.buffer
}
// A walk along the Path_ points of a set. at(d) gives the place and the direction after d metres.
export function walk(points){
 const c=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal'),length=c.getLength(),p=V(),q=V()
 return {length,at(d){const u=clamp(d/length);c.getPointAt(u,p);c.getTangentAt(clamp(u,.001,.999),q);return {pos:p.toArray(),yaw:Math.atan2(q.x,q.z)}}}
}
const ca=new T.Color(),cb=new T.Color()
export const tone=(a,b,t)=>ca.set(a).lerp(cb.set(b),clamp(t)).getHex()
export const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t   // the short way round
