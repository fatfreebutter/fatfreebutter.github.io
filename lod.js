import {BufferGeometry, BufferAttribute, Matrix4, Sphere, StaticDrawUsage, Source} from './three.js'

const families=new WeakMap(), textures=new WeakMap()
const sphere=new Sphere(), instance=new Matrix4()
const maps=['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap']

// Keep texture identity, sampler settings and animated offsets. A new source
// isolates resized images from clones (notably the scrolling Slide material).
function resize(t,q){
 if(!t?.isTexture||t.isDataTexture||t.isVideoTexture||t.isCanvasTexture||
    t.isCompressedTexture||t.isRenderTargetTexture||t.mipmaps.length)return
 let state=textures.get(t)
 if(state?.quality===q||(!state&&!q))return
 const source=state?.original??t.source, image=source.data
 if(!image?.width||!image.height||image.data)return
 const size=Math.max(image.width,image.height)
 if(size<=256)return
 if(!state){
  state={original:source,levels:[source],quality:0}
  textures.set(t,state)
 }
 const scale=q===0?1:Math.min(1,(q===1?1024:Math.min(512,size/2))/size)
 let next=source
 if(scale<1){
  if(!state.levels[q]){
   const w=Math.max(1,Math.round(image.width*scale)),h=Math.max(1,Math.round(image.height*scale))
   const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):globalThis.document?.createElement('canvas')
   if(!canvas)return
   canvas.width=w;canvas.height=h
   const ctx=canvas.getContext('2d')
   if(!ctx)return
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(image,0,0,w,h)
   state.levels[q]=new Source(canvas)
  }
  next=state.levels[q]
 }
 if(t.source!==next){
  // Release the previous immutable WebGL allocation before changing dimensions.
  t.dispose()
  t.source=next
  t.needsUpdate=true
 }
 state.quality=q
}

// Cluster positions while retaining separate corners for hard normals, UVs
// and baked colours. Collapse triangles only when two corners coincide.
function simplify(g,cells){
 const p=g.attributes.position,index=g.index,count=index?.count??p.count
 const {center,radius}=g.boundingSphere,scale=cells/(2*radius)
 const clusters=new Map(),ids=new Uint32Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=Math.round((p.getX(i)-center.x+radius)*scale)
  const y=Math.round((p.getY(i)-center.y+radius)*scale)
  const z=Math.round((p.getZ(i)-center.z+radius)*scale)
  const key=x+128*y+16384*z
  if(!clusters.has(key))clusters.set(key,i)
  ids[i]=clusters.get(key)
 }
 const kept=[]
 for(let i=0;i<count;i+=3){
  const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2
  if(ids[a]!==ids[b]&&ids[b]!==ids[c]&&ids[c]!==ids[a])kept.push(a,b,c)
 }
 if(!kept.length||kept.length>count*.92)return g
 const out=new BufferGeometry(),vertices=[],lookup=new Map()
 for(let i=0;i<kept.length;i++){
  const v=kept[i]
  if(!lookup.has(v)){lookup.set(v,vertices.length);vertices.push(v)}
  kept[i]=lookup.get(v)
 }
 out.setIndex(kept)
 for(const [name,attr] of Object.entries(g.attributes)){
  const n=attr.itemSize,data=new attr.array.constructor(vertices.length*n)
  for(let i=0;i<vertices.length;i++){
   const v=name==='position'?ids[vertices[i]]:vertices[i]
   for(let j=0;j<n;j++)data[i*n+j]=attr.array[v*n+j]
  }
  out.setAttribute(name,new BufferAttribute(data,n,attr.normalized))
 }
 out.boundingSphere=g.boundingSphere.clone()
 return out
}

function family(g){
 if(families.has(g))return families.get(g)
 const p=g.attributes.position
 if(!p||g.attributes.skinIndex||Object.keys(g.morphAttributes).length||
    g.drawRange.start||g.drawRange.count!==Infinity||(g.index?.count??p.count)<300||
    Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.usage!==StaticDrawUsage)){
  families.set(g,null)
  return null
 }
 if(!g.boundingSphere)g.computeBoundingSphere()
 const levels=[g]
 // Set teardown disposes whichever level is attached. Release siblings too,
 // including the original if every instance switched away from it.
 function release({target}){
  for(const geo of new Set(levels)){
   if(!geo)continue
   geo.removeEventListener('dispose',release)
   families.delete(geo)
   if(geo!==target)geo.dispose()
  }
 }
 levels.release=release
 g.addEventListener('dispose',release)
 families.set(g,levels)
 return levels
}

// Fraction of viewport height. For batches use the largest projected member,
// since a single instanced draw must use the same geometry for every copy.
function projected(bounds,matrix,camera){
 sphere.copy(bounds).applyMatrix4(matrix).applyMatrix4(camera.matrixWorldInverse)
 const depth=camera.isOrthographicCamera?1:Math.max(.0001,-sphere.center.z-sphere.radius)
 return sphere.radius*camera.projectionMatrix.elements[5]/depth
}

const medium=[.035,.065,.1],coarse=[.014,.028,.045]
export function detail(root,quality,camera){
 if(!root||!camera)return
 const q=quality===2?2:quality===1?1:0
 camera.updateWorldMatrix(true,false)
 root.updateWorldMatrix(true,true)
 root.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(Array.isArray(m)){
   for(const mat of m)for(const slot of maps)resize(mat[slot],q)
   return
  }
  for(const slot of maps)resize(m[slot],q)
  if(!o.frustumCulled||o.isSkinnedMesh||o.userData.solid||o.userData.sticker||!m.visible||
     m.transparent||m.alphaTest||/^(Dot|Slide|Hair|Sticker|Skin|Eye)/.test(m.name))return
  const levels=family(o.geometry)
  if(!levels)return
  const base=levels[0],bounds=base.boundingSphere
  let size=0
  if(o.isInstancedMesh){
   for(let i=0;i<o.count&&size<medium[q];i++){
    o.getMatrixAt(i,instance)
    size=Math.max(size,projected(bounds,instance.premultiply(o.matrixWorld),camera))
   }
  }else size=projected(bounds,o.matrixWorld,camera)
  const tier=size<coarse[q]?2:size<medium[q]?1:0
  if(!levels[tier]){
   const geo=simplify(base,tier===2?24:56)
   levels[tier]=geo
   if(geo!==base){
    families.set(geo,levels)
    geo.addEventListener('dispose',levels.release)
   }
  }
  o.geometry=levels[tier]
 })
}
