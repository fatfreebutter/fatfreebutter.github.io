// The five projects share one set. Each scene moves its own stage to the middle and hides the others.
const ORDER=['Voice','Forge','Baseline','Anomaly','Mask'],TINT={Voice:0x4fd8c8,Forge:0xff9a55,Baseline:0xffd9a8,Anomaly:0x5a8cff,Mask:0xffffff}
export function stage(set,name,time){
 if(!set)return
 set.tick(time);set.root.position.x=-16*ORDER.indexOf(name);if(set.stage===name)return
 set.stage=name;set.tint(TINT[name]);set.root.traverse(o=>{if(/^Sky/.test(o.name))o.visible=false;else if(ORDER.some(k=>o.name==="Stage_"+k))o.visible=o.name==='Stage_'+name})     // every project has a sky of its own, drawn by the film
}
