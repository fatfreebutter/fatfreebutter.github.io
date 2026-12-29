const asset = name => new URL('./posters/'+name+'.webp', import.meta.url).href
let dispose
export function activatePosters(){
 if(dispose) return dispose
 const pins = [...document.querySelectorAll('.fallback main section > .pin')]
 if(!pins.length) return
 const css = document.createElement('style')
 css.textContent = `
.poster-layer{display:none}
.fallback section .pin{isolation:isolate}
.fallback #home .pin{background:none}
.fallback .poster-layer{display:block;position:absolute;inset:-4% 0;width:100%;height:108%;object-fit:cover;pointer-events:none;z-index:-2}
.fallback main section[id] .pin:before,.fallback #home .pin:before,.fallback #mask .pin:before{
 display:block;z-index:-1;background:linear-gradient(90deg,#07060bf5,#07060bc9 34%,transparent 60%)}
.fallback main #home .pin:before{background:linear-gradient(90deg,#07060be0,transparent 42% 59%,#07060bd9)}
.fallback main #lab .pin:before{background:#07060b99}
@media(max-aspect-ratio:11/10){
 .fallback .poster-layer{height:65svh;top:0;object-position:68% center}
 .fallback [data-side=right] .poster-layer{object-position:32% center}
 .fallback #leap .poster-layer{object-position:82% center}
 .fallback #home .poster-layer,.fallback #lab .poster-layer{object-position:center}
 .fallback main section[id] .pin:before,.fallback #home .pin:before,.fallback #mask .pin:before{
 transform:none;background:linear-gradient(transparent 28svh,#07060bd9 49svh,#07060b 61svh)}
 .fallback section:not(#lab) .pin{padding-top:43svh}
}`
 document.head.append(css)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const images=pins.map(pin=>{
  const id=pin.parentElement.id, img=new Image()
  img.className='poster-layer'
  img.alt=''
  img.decoding='async'
  if(id!=='home')img.loading='lazy'
  img.src=asset(id==='flight'?'flight-still':id)
  pin.prepend(img)
  return img
 })
 const flight=document.querySelector('#flight .poster-layer')
 let frame=0
 function paint(){
  frame=0
  for(const img of images){
   const {top,height}=img.parentElement.getBoundingClientRect()
   if(top<innerHeight && top+height>0)
    img.style.transform='translateY('+((innerHeight-height-2*top)/(innerHeight+height)*2.8)+'%)'
  }
 }
 function update(){if(!frame)frame=requestAnimationFrame(paint)}
 function sync(){
  cancelAnimationFrame(frame)
  frame=0
  for(const type of ['scroll','resize']){
   removeEventListener(type,update)
   if(!motion.matches)addEventListener(type,update,{passive:true})
  }
  if(motion.matches)images.forEach(img=>img.style.transform='')
  else update()
  if(flight){
   flight.onerror=()=>{flight.onerror=null;flight.src=asset('flight-still')}
   flight.src=asset('flight-still') // flight.webp still shows the old plane, without a cockpit window
  }
 }
 motion.addEventListener('change',sync)
 sync()
 return dispose=()=>{
  motion.removeEventListener('change',sync)
  removeEventListener('scroll',update)
  removeEventListener('resize',update)
  cancelAnimationFrame(frame)
  images.forEach(img=>img.remove())
  css.remove()
  dispose=null
 }
}
