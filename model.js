// Is this movement like the ones before it? The three methods of the anomaly pipeline, small enough to train in the page:
// an autoencoder, an isolation forest and Mahalanobis distance. No page code in here, so refined/model.test.mjs can run it.
export const STEP=40,POINTS=13          // one movement: 13 places, 40 ms apart. In a shorter look, a steady hand and a robot are alike.
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length,dev=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))}
export const random=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}

// Eight numbers for how a movement is made, not where it goes. size is the diagonal of the window. null: hardly moved.
export function describe(p,size){
 const v=[],turn=[],way=[];let path=0
 for(let i=1;i<p.length;i++){const x=p[i][0]-p[i-1][0],y=p[i][1]-p[i-1][1],d=Math.hypot(x,y);path+=d;v.push(d);if(d>.01)way.push(Math.atan2(y,x))}
 if(path/size<.012||way.length<5)return null
 for(let i=1;i<way.length;i++){const a=way[i]-way[i-1];turn.push(Math.abs(Math.atan2(Math.sin(a),Math.cos(a))))}
 const m=path/v.length,l=x=>Math.log(.01+x),third=v.length/3|0
 return [l(path/size),l(dev(v)/m),l(1-Math.hypot(p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1])/path),l(mean(turn)),l(dev(turn)),l(mean(v.slice(1).map((x,i)=>Math.abs(x-v[i])))/m),v.indexOf(Math.max(...v))/v.length,(mean(v.slice(-third))-mean(v.slice(0,third)))/m]
}

function mahalanobis(X){
 const n=X[0].length,A=X[0].map((_,i)=>[...X[0].map((_,j)=>mean(X.map(x=>x[i]*x[j]))+(i===j?.1:0)),...X[0].map((_,j)=>+(i===j))])
 for(let i=0;i<n;i++){const d=A[i][i];A[i]=A[i].map(x=>x/d);for(let j=0;j<n;j++)if(j!==i){const f=A[j][i];A[j]=A[j].map((x,k)=>x-f*A[i][k])}}
 return x=>{let s=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++)s+=x[i]*A[i][n+j]*x[j];return Math.sqrt(s)}
}

const usual=n=>n<2?0:2*(Math.log(n-1)+.5772)-2*(n-1)/n      // mean depth of a random tree with n leaves
function forest(X,rand,trees=80){
 const size=Math.min(64,X.length),deep=Math.ceil(Math.log2(size))
 const grow=(a,d)=>{
  const k=rand()*a[0].length|0,c=a.map(x=>x[k]),lo=Math.min(...c),hi=Math.max(...c);if(d>=deep||a.length<2||lo===hi)return {n:a.length}
  const at=lo+rand()*(hi-lo),l=a.filter(x=>x[k]<at),r=a.filter(x=>x[k]>=at);return l.length&&r.length?{k,at,l:grow(l,d+1),r:grow(r,d+1)}:{n:a.length}
 }
 const all=Array.from({length:trees},()=>grow(Array.from({length:size},()=>X[rand()*X.length|0]),0))
 return x=>2**(-mean(all.map(t=>{let d=0;while(t.l){t=x[t.k]<t.at?t.l:t.r;d++}return d+usual(t.n)}))/usual(size))
}

// 8 numbers > 6 > 2 > 6 > 8. What cannot be rebuilt from two numbers is unusual. Those two numbers are also the map in the scene.
async function autoencoder(X,rand,rest,rounds=120){
 const sizes=[X[0].length,6,2,6,X[0].length],L=sizes.slice(1).map((n,l)=>Array.from({length:n},()=>Array.from({length:sizes[l]+1},()=>(rand()*2-1)/Math.sqrt(sizes[l]))))
 const M=L.map(w=>w.map(r=>r.map(()=>[0,0]))),run=x=>L.reduce((a,w,l)=>{const i=a.at(-1);a.push(w.map(r=>{let s=r[i.length];for(let k=0;k<i.length;k++)s+=r[k]*i[k];return l%2?s:Math.tanh(s)}));return a},[x])
 let n=0
 for(let e=0;e<rounds;e++){
  const rate=.01*(1-e/rounds)+.0005
  for(let c=0;c<X.length;c++){
   const x=X[rand()*X.length|0],a=run(x);let g=a[4].map((y,i)=>y-x[i]);n++
   for(let l=3;l>=0;l--){
    const back=a[l].map(()=>0),i=a[l]
    L[l].forEach((r,j)=>{const d=g[j]*(l%2?1:1-a[l+1][j]**2);for(let k=0;k<r.length;k++){if(k<i.length)back[k]+=d*r[k];const q=d*(i[k]??1),m=M[l][j][k];m[0]=.9*m[0]+.1*q;m[1]=.999*m[1]+.001*q*q;r[k]-=rate*m[0]/(1-.9**n)/(Math.sqrt(m[1]/(1-.999**n))+1e-8)}})
    g=back
   }
  }
  if(e%8===7)await rest()                                    // let the page draw
 }
 return {score:x=>Math.sqrt(mean(run(x)[4].map((y,i)=>(y-x[i])**2))),code:x=>run(x)[2]}
}

// Every fourth group of five movements is kept out of training and only sets the limits.
export async function fit(rows,{seed=7,rest=()=>{}}={}){
 const rand=random(seed),kept=(_,i)=>(i/5|0)%4===3,train=rows.filter((r,i)=>!kept(r,i)),held=rows.filter(kept)
 const mid=rows[0].map((_,k)=>mean(train.map(r=>r[k]))),wide=rows[0].map((_,k)=>Math.max(.12,dev(train.map(r=>r[k]))))
 const z=r=>r.map((x,k)=>Math.max(-8,Math.min(8,(x-mid[k])/wide[k]))),X=train.map(z),ae=await autoencoder(X,rand,rest)
 const judges=[ae.score,forest(X,rand),mahalanobis(X)],limit=judges.map(f=>{const s=held.map(r=>f(z(r))).sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*.97))]})
 return {code:r=>ae.code(z(r)),judge(r){const q=z(r),score=judges.map((f,i)=>f(q)/limit[i]),votes=score.map(s=>s>1);return {score,votes,odd:votes.filter(Boolean).length>1}}}
}
// Turns a stream of places into movements. Six new places make the next one, a pause of 160 ms starts afresh.
export function reader(found){
 let last=null,due=0,row=[]
 return (t,x,y)=>{
  if(!last||t-last[0]>160||t<last[0]){last=[t,x,y];due=t;row=[]}
  while(due<=t){const k=t>last[0]?(due-last[0])/(t-last[0]):1;row.push([last[1]+(x-last[1])*k,last[2]+(y-last[2])*k]);due+=STEP;if(row.length===POINTS){found(row);row=row.slice(6)}}
  last=[t,x,y]
 }
}
// A robot walks a zigzag at one speed. Whole pixels, like a real pointer.
export function robot(W,H,ms=4200){
 const p=[[.42,.3],[.9,.3],[.55,.62],[.9,.72],[.42,.3]].map(([x,y])=>[x*W,y*H]),d=p.slice(1).map((q,i)=>Math.hypot(q[0]-p[i][0],q[1]-p[i][1])),all=d.reduce((a,b)=>a+b),out=[]
 for(let t=0;t<=ms;t+=8){let s=t/ms*all,i=0;while(i<3&&s>d[i])s-=d[i++];const k=Math.min(1,s/d[i]);out.push([t,Math.round(p[i][0]+(p[i+1][0]-p[i][0])*k),Math.round(p[i][1]+(p[i+1][1]-p[i][1])*k)])}
 return out
}
// One odd movement means little: everybody makes some. A run is not you when more than three in ten are odd.
export const NEED=60,stranger=odd=>odd.length>7&&odd.filter(Boolean).length/odd.length>.3
