// The site studies its visitor. It learns how this pointer or finger moves, then says when a movement is not like the ones before.
// Movements live in this tab's memory only. The panel is plain HTML, so it also works without 3D and with reduced motion.
import {describe,fit,reader,robot,stranger,NEED} from './model.js'
const $=q=>document.querySelector(q),MAX=400,FRESH=20             // FRESH: how many must come from this scene, since scrolling and playing are not the same movement
export const watch={spots:[],alarm:0,win:0,known:0}           // read by scenes/anomaly.js. spots: [x, y, odd] on the map of the autoencoder
const rows=[],recent=[];let model=null,busy=false,run=false,here=false,shown='',ended=0
const box=$('#watch'),line=$('#watch strong'),more=$('#watch .more'),marks=[...document.querySelectorAll('#watch li')],button=$('#watch button'),ghost=$('#ghost')
const wait=ms=>new Promise(r=>setTimeout(r,ms)),size=()=>Math.hypot(innerWidth,innerHeight),nameOf=id=>$('#route a[href="#'+id+'"]')?.title||id
const say=(a,b,mood='')=>{const k=a+b+mood;if(k===shown)return;shown=k;line.textContent=a;more.textContent=b;box.dataset.mood=mood}
const vote=v=>marks.forEach((m,i)=>m.classList.toggle('odd',!!v?.[i]))
function place(row,odd){const [x,y]=model.code(row);watch.spots.push([x,y,odd]);if(watch.spots.length>MAX)watch.spots.shift()}

const listen=reader(p=>{
 const row=describe(p,size());if(!row)return
 if(!model){rows.push({row,at:document.body.dataset.scene});if(rows.length>MAX)rows.shift();if(here)learn();return}
 if(!here||run)return
 const got=model.judge(row);recent.push(got.odd);if(recent.length>20)recent.shift()
 place(row,got.odd);vote(got.votes);if(got.odd)watch.alarm=1
 if(performance.now()-ended<4000)return                       // leave the verdict on the robot readable
 if(recent.length===20&&recent.filter(Boolean).length>9)say('Is that still you?',recent.filter(Boolean).length+' of your last '+recent.length+' movements are not like you.','odd')
 else say(got.odd?'That one was odd.':'That’s you.',got.odd?'At least two of three do not recognise it.':'Try to move like a robot.',got.odd?'odd':'you')
})
addEventListener('pointermove',e=>{if(e.pointerType!=='touch')listen(e.timeStamp,e.clientX,e.clientY)},{passive:true})
addEventListener('touchmove',e=>{const f=e.touches[0];if(e.touches.length===1)listen(e.timeStamp,f.clientX,f.clientY)},{passive:true})      // scrolling ends pointer events, not these

async function learn(){
 if(model||busy)return
 const done=Math.min(rows.length/NEED,rows.filter(r=>r.at==='anomaly').length/FRESH);if(done<1){say('Move around a little.','I am learning how you move. '+Math.floor(done*100)+'%');return}
 busy=true;say('Learning how you move…','')
 try{
  const data=rows.slice(),m=await fit(data.map(r=>r.row),{rest:()=>wait(0)});model=m
  let top=null;for(const r of data){const j=m.judge(r.row);place(r.row,j.odd);if(!top||j.score[2]>top.s)top={s:j.score[2],at:r.at}}
  $('#watch .fine').textContent='Trained just now, in this tab, on '+data.length+' of your movements. Nothing is saved or sent.'
  box.classList.add('ready');button.disabled=false;say('I know how you move now.',top.at==='anomaly'?'Keep moving. I will tell you when it stops looking like you.':'Your oddest move so far: '+nameOf(top.at)+'.','you')
 }catch(e){console.warn('The movement model did not train',e);box.hidden=true}
 busy=false
}
button.onclick=async()=>{
 if(run||!model)return
 run=true;button.disabled=true;recent.length=0;say('A robot is trying to be you…','')
 const odd=[],W=innerWidth,H=innerHeight,read=reader(p=>{const row=describe(p,Math.hypot(W,H));if(!row)return;const got=model.judge(row);odd.push(got.odd);place(row,got.odd);vote(got.votes);if(got.odd)watch.alarm=1})
 const path=robot(W,H),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,t0=performance.now()
 ghost.hidden=calm
 for(let i=0;i<path.length;){
  const now=calm?Infinity:performance.now()-t0
  while(i<path.length&&path[i][0]<=now)read(...path[i++])
  const q=path[Math.max(0,i-1)];ghost.style.transform=`translate(${q[1]}px,${q[2]}px)`
  if(!calm&&!here)break
  if(i<path.length)await wait(12)
 }
 ghost.hidden=true;const n=odd.filter(Boolean).length
 if(here||calm)watch.win=1,stranger(odd)?say('Robot caught.',n+' of its '+odd.length+' movements were not like you.','odd'):say('It fooled me.','Only '+n+' of its '+odd.length+' movements looked odd. Every model misses some.','you')
 $('#watch [role=status]').textContent=line.textContent+' '+more.textContent
 ended=performance.now();run=false;button.disabled=false;vote()
}
const arrive=()=>{const was=here;here=document.body.dataset.scene==='anomaly';if(here&&!was){recent.length=0;vote();learn()}}
box.hidden=false;button.disabled=true;new MutationObserver(arrive).observe(document.body,{attributes:true,attributeFilter:['data-scene']});arrive()
