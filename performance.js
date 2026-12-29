// DPR cap, pixel budget, MSAA samples, shadow map side
export const tiers=[[2,3500000,4,2048],[1.5,2200000,2,1024],[1.15,1550000,0,0]]
export function scale(q,w,h,dpr){
 const [limit,pixels]=tiers[q]
 return Math.min(dpr,limit,Math.sqrt(pixels/(w*h)))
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
