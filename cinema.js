import {T} from './kit.js'

// A woven tile, in linear space. Green stores roughness, RGB stores tangent normals separately.
export function fabric(root){
 const n=128,rough=new Uint8Array(n*n*4),normal=rough.slice()
 for(let i=0;i<n*n;i++){
  const x=i%n,y=i>>7,a=Math.PI/4,b=Math.cos(a*(x+y))
  rough.set([255,220+Math.round(b*26),255,255],4*i)
  normal.set([128+16*Math.sin(a*x),128+16*Math.sin(a*y),253,255],4*i)
 }
 function tile(data){
  const t=new T.DataTexture(data,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,10)
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 const r=tile(rough),m=tile(normal)
 root.traverse(o=>{
  const mat=o.material
  if(!mat?.isMeshStandardMaterial||!o.geometry.attributes.uv||!/^(Cloth|Knit)/.test(mat.name))return
  mat.roughnessMap??=r;mat.normalMap??=m
  // Matte cotton: its sheen and highlights turned the indigo grey under the full key light.
  if(!mat.userData.dyed){mat.userData.dyed=true;mat.color.multiply(new T.Color(.62,.60,.85));if(mat.isMeshPhysicalMaterial){mat.sheen*=.15;mat.specularIntensity=.25}else mat.envMapIntensity=.5}
 })
}

const floors={office:[17,13.4,-.7],ops:[20,17,-1]}
export function cinema(world){
 const rt=new T.WebGLRenderTarget(384,256,{type:T.HalfFloatType}),mirror=new T.PerspectiveCamera()
 const res=new T.Vector2()
 const surface=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{image:{value:rt.texture},res:{value:res}},
  vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D image;uniform vec2 res;
  void main(){
   vec2 p=gl_FragCoord.xy/res;p.y=1.-p.y;
   vec2 d=vec2(0.,.004);
   vec4 c=.4*texture2D(image,p)+.2*(texture2D(image,p+d)+texture2D(image,p-d))+.1*(texture2D(image,p+d*2.)+texture2D(image,p-d*2.));
   gl_FragColor=vec4(c.rgb/max(.001,c.a),.21*c.a);
  }`
 }))
 surface.rotation.x=-Math.PI/2
 const leaves=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.8}),56)
 const pose=new T.Object3D()
 leaves.frustumCulled=false
 for(let i=0;i<leaves.count;i++)leaves.setColorAt(i,new T.Color([0xffae51,0xd46632,0xc79942][i%3]))
 surface.visible=leaves.visible=false;world.add(surface,leaves)
 return (renderer,target,name,{camera,time,set,o,hero},quality)=>{
  surface.visible=false
  leaves.visible=name==='university'
  if(leaves.visible){
   leaves.count=[56,36,16][quality]
   for(let i=0;i<leaves.count;i++){
    const t=time*(.55+i%5*.08)+i*17.73
    pose.position.set(6*Math.sin(i*37)+.6*Math.sin(t),10-t%10,-1.2-6*(i%13)/13+.35*Math.cos(2*t))
    pose.rotation.set(t,2*t,.6*Math.cos(t));pose.scale.set(.057,.007,.026)
    pose.updateMatrix();leaves.setMatrixAt(i,pose.matrix)
   }
   leaves.instanceMatrix.needsUpdate=true
  }
  if(!set||!floors[name]||camera.position.y<=0||quality>=2||!hero.root.visible)return
  rt.setSize(quality?256:512,quality?160:320)
  const [w,h,z]=floors[name]
  surface.position.set(0,.002,z);surface.scale.set(w,h,1);res.set(target.width,target.height)
  // Reflect the lens as well as its off-axis framing. Only dynamic actors need a second pass.
  mirror.copy(camera,false);mirror.position.y*=-1;mirror.quaternion.x*=-1;mirror.quaternion.z*=-1
  mirror.projectionMatrix.elements[9]*=-1;mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  const alpha=renderer.getClearAlpha(),auto=renderer.shadowMap.autoUpdate
  set.root.visible=o.g.visible=false;renderer.shadowMap.autoUpdate=false
  try{
   renderer.setClearAlpha(0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(world,mirror)
  }finally{
   renderer.setClearAlpha(alpha);renderer.shadowMap.autoUpdate=auto;set.root.visible=o.g.visible=true
  }
  surface.visible=true
 }
}
