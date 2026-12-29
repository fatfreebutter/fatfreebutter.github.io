// DPR cap, pixel budget, MSAA samples, shadow map side
export const tiers=[[2,3500000,4,2048],[1.5,2200000,2,1024],[1.15,1550000,0,0]]
export function scale(q,w,h,dpr){
 const [limit,pixels]=tiers[q]
 return Math.min(dpr,limit,Math.sqrt(pixels/(w*h)))
}
// Phones keep one set of shaders and only change how many pixels they draw: a tier change would rebuild every shader mid-scroll.
export const pocket=[2,1.6,1.25]
// Every second: too slow draws fewer pixels. If that did not help, the pixels were not the problem (Low Power Mode shows 30 pictures a second), so go back and stay.
export function pocketGovernor(){
 let span=0,n=0,slow=0,skip=1,before=0,locked=false,crawl=0
 return (level,ms)=>{
  if(ms<=0||ms>250)return level
  span+=ms;n++
  if(span<1000)return level
  const mean=span/n;span=n=0
  if(skip){skip--;return level}
  crawl=mean>75?crawl+1:0
  if(crawl>=6)return 3
  if(before){const helped=mean<before*.9;before=0;if(!helped){locked=true;return level-1}}
  slow=mean>21?slow+1:0
  if(locked||slow<2||level===2)return level
  slow=0;skip=1;before=mean;return level+1
 }
}
// Ignore transient compilation stalls. Require sustained headroom to promote.
// A failed promotion doubles the cooldown, avoiding loops on 30Hz displays.
export function governor(){
 let span=0,n=0,slow=0,fast=0,wait=0,minFast=5
 return (q,ms)=>{
  if(ms<=0||ms>500)return q
  span+=ms;n++
  if(span<1000)return q
  const mean=span/n
  span=n=0
  if(wait){wait--;return q}
  slow=mean>[22,27,51][q]?slow+1:0
  fast=mean<18.7?fast+1:0
  if(slow>=(q===2?5:2)){
   slow=fast=0;wait=1;return q+1
  }
  if(q&&fast>=minFast){
   minFast=Math.min(20,minFast*2)
   slow=fast=0;wait=2;return q-1
  }
  return q
 }
}
