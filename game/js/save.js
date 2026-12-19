// One private browser save per origin. Persist stable values, never Three.js objects.
const saveKey='sunline.pacific.v2'
let saved=null,lastSave=-5,saveFailed=false
function vectorOK(v){
 return Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=extent)
}
function readSave(){
 try{
  const d=JSON.parse(localStorage.getItem(saveKey))
  if(!d||d.version!==2||!Number.isInteger(d.stage)||d.stage<0||d.stage>titles.length||!vectorOK(d.player)||!vectorOK(d.car)||
    !arsenal[d.slot]||!Number.isInteger(d.slot)||!Array.isArray(d.left)||!Array.isArray(d.ammo)||
    ![d.clock,d.money,d.hits,d.yaw,d.pitch,d.heading,d.time,...d.ammo].every(Number.isFinite))return null
  return d
 }catch{return null}
}
function saveProgress(force=false){
 if(typeof crewSession!=='undefined'&&crewSession)return
 if(!playing||panel==="defeat"||(!force&&time-lastSave<1))return
 lastSave=time
 const data={version:2,streets:1,district:17,hour,hp,armor,ride:vehicles.indexOf(current),
  garage:vehicles.map(r=>({taken:r.taken,pos:r.g.position.toArray(),angle:r.g.rotation.y,condition:r.integrity})),date:Date.now(),player:p.toArray(),car:cp.toArray(),heading:car.rotation.y,
  driving,first,yaw,pitch,stage,money,clock,active,time,hits,slot,ammo,reserve,
  treated:crowd.flatMap((a,i)=>a.treated?[i]:[]),owned:[...owned],
  wanted,incident:caseSave(),waypoint:waypoint?.toArray(),tail,quarry:fleet.indexOf(quarry),
  cleared:structures.filter(u=>u.gone&&!u.yard).map(u=>u.id),
  crew:stage===5?targets.map(g=>[crowd.indexOf(g.actor),g.actor.g.userData.hp,...g.position.toArray()]):[],
  left:targets.map(g=>g.position.toArray()),lanes:fleet.map(a=>a.t),
  drones:bots.map(a=>[a.hp,a.back])}
 try{localStorage.setItem(saveKey,JSON.stringify(data))}
 catch{
  if(!saveFailed)flash('Browser storage unavailable')
  saveFailed=true
 }
}
function restore(d){
 // Old coordinates and lanes no longer line up with the Manila street grid.
 if(d.district!==17){
  d.player=[7,0,23];d.car=[7.6,0,30];d.heading=0;d.yaw=d.driving?0:-.52;d.pitch=.085;d.lanes=[]
  const old=[[[7,7]],[[-12,32],[-29,34],[-32,21],[-17,22],[-6,24]],[[3,-78]]]
  if(d.active&&d.stage<3)d.left=spots[d.stage].flatMap(([x,z],i)=>{
   const [u,v]=old[d.stage][i]
   return d.stage!==1||d.left.some(q=>q[0]===u&&q[2]===v)?[[x,0,z]]:[]
  })
  if(d.active&&d.stage===2)d.clock=45
 }
 if(Number.isFinite(d.hour))hour=d.hour
 p.fromArray(d.player);p.y=0
 hp=clamp(d.hp??100,1,100);armor=clamp(d.armor??50,0,50)
 useRide(vehicles[d.ride]||rides[0])
 rides.forEach((r,i)=>{
  const savedRide=d.garage?.[i]
  if(vectorOK(savedRide?.pos)&&Number.isFinite(savedRide.angle)){
   positionRide(r,savedRide.pos[0],savedRide.pos[2],savedRide.angle)
   if(!d.streets&&i<2&&Math.abs(savedRide.pos[0]-(i?7.5:7.6))<.02&&Math.abs(savedRide.pos[2]-r.home.z)<.02)positionRide(r,r.home.x,r.home.z,0)
   r.integrity=clamp(savedRide.condition??100,0,100);if(!r.integrity)r.g.scale.y=.52
  }else if(i===0)positionRide(r,d.car[0],d.car[2],d.heading)
  else if(distanceToRide(r,cp.x,cp.z)<2.6||distanceToRide(r,p.x,p.z)<.5){
   const offset=i%2===0?-8:8
   positionRide(r,r.home.x,r.home.z+offset,0)
  }
 })
 driving=d.driving;first=d.first;yaw=d.yaw;pitch=d.pitch;player.rotation.y=yaw
 time=d.time;stage=d.stage;money=d.money;hits=d.hits
 // Keep existing campaigns equipped. Old saves at the starting line begin unarmed.
 const unlocked=Array.isArray(d.owned)?d.owned:(stage>0||active?arsenal.map((_,i)=>i):[])
 owned.clear();owned.add(2)
 for(const i of unlocked)if(Number.isInteger(i)&&arsenal[i])owned.add(i)
 slot=owned.has(d.slot)?d.slot:2
 for(const [i,a] of crowd.entries())a.treated=Array.isArray(d.treated)&&d.treated.includes(i)
 for(const [i,w] of arsenal.entries()){
  const count=d.reserve?.[i]
  reserve[i]=owned.has(i)&&w.capacity&&Number.isSafeInteger(count)&&count>0?count:0
 }
 d.ammo.slice(0,8).forEach((value,i)=>ammo[i]=owned.has(i)?clamp(value,0,arsenal[i].capacity):0)
 loadCase(d)
 if(vectorOK(d.waypoint))waypoint=new V().fromArray(d.waypoint)
 for(const id of d.cleared||[])if(structures[id])collapse(structures[id],true)
 fleet.forEach((a,i)=>{
  const t=d.lanes?.[i]
  if(Number.isFinite(t)&&t>=0&&t<400)a.t=t
  const rec=d.garage?.[rides.length+i],q=lanePoint(a,a.t)
  if(vectorOK(rec?.pos)&&Number.isFinite(rec.angle)){
   positionRide(a,rec.pos[0],rec.pos[2],rec.angle)
   a.taken=!!rec.taken||driving&&current===a;a.integrity=clamp(rec.condition??100,0,100)
   if(!a.integrity){a.g.scale.y=.49;if(!a.taken)a.wreck=time+22}
  }else if(!a.police){
   const dir=lanePoint(a,a.t+1).sub(q)
   positionRide(a,q.x,q.z,Math.atan2(-dir.x,-dir.z))
  }
 })
 if(d.active&&stage<titles.length){
  accept()
  if(stage===3){
   quarry=fleet[d.quarry]||quarry;tail=d.tail||0
   targets[0].position.copy(quarry.g.position)
  }else targets=targets.filter(g=>{
   if(stage===5){
    const rec=d.crew?.find(v=>crowd[v[0]]===g.actor)
    if(rec){
     g.actor.g.userData.hp=rec[1];g.position.fromArray(rec,2);g.actor.g.position.copy(g.position);return true
    }
    g.actor.alarm=0;g.actor.g.userData.hp=0;g.actor.recover=Infinity;g.actor.fadeAt=time+20
   }else if(d.left.some(v=>v[0]===g.position.x&&v[2]===g.position.z))return true
   S.remove(g);return false
  })
  clock=d.clock
 }
 bots.forEach((a,i)=>{if(d.drones?.[i])[a.hp,a.back]=d.drones[i]})
 // Old positions may land in a redesigned lot or a restored pile.
 for(const r of rides){
  const q=r.g.position
  if(!free(q.x,q.z,.45)){
   const spot=openSpot(q,r.length*.55,1,r)
   if(spot)positionRide(r,spot.x,spot.z,r.g.rotation.y)
  }
 }
 if(!driving){
  const top=atRoof(p.x,p.z,.12)
  if(top&&d.player[1]>=roofHeight(top)-.04){support=top;p.y=roofHeight(top)}
  else if(!free(p.x,p.z,.43)||!canStand(p.x,p.z,0,.39))p.copy(openSpot(p,.43)||new V(7,0,23))
 }
 flash('Game resumed')
}
saved=readSave()
if(saved){
 $('start').textContent='▶  Resume'
 $('fresh').hidden=$('record').hidden=false
 const progress=saved.active&&saved.stage===1?' · '+(5-saved.left.length)+'/5 parcels':saved.active&&saved.stage===2?' · '+Math.ceil(saved.clock)+'s':''
 $('record').textContent=(titles[saved.stage]||'Free roam')+progress+'  ·  '+saved.stage+'/'+titles.length+' jobs  ·  $'+saved.money+'  ·  '+saved.hits+(saved.hits===1?' drone':' drones')
}
addEventListener('pagehide',()=>saveProgress(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveProgress(true)})
