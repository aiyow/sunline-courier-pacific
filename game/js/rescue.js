// One dispatch and one possible pickup per casualty, regardless of damage source.
const calls=[],drops=[],units=[],responders=new Set()
const reviveChance=.5
const mintLight=new T.MeshBasicMaterial({color:0x56ffca})
function casualty(a,cause,responsible){
 if(a.call)return
 const q=a.g.position
 a.recover=Infinity
 a.fadeAt=time+35
 // A fallen responder cannot recursively dispatch another crew.
 if(!a.responder&&!a.treated){
  a.call={a,point:q.clone().setY(0)}
  calls.push(a.call);a.fadeAt=0
 }
 downFX(q)
 if(responsible)reportDeath(a,cause)
 const officer=a.g.userData.role==='police'
 if(Math.random()<(officer?.75:.35)){
  const roll=Math.random(),i=roll<.5?0:roll<.76?1:roll<.92?4:5
  const g=group(q.x,q.z),gun=weapons[i].clone()
  gun.visible=true;gun.rotation.set(0,pi/2,0);gun.scale.setScalar(i===0?2:1.3)
  const ring=new T.Mesh(beaconGeometry,mintLight)
  ring.rotation.x=pi/2;ring.position.y=.12;ring.scale.setScalar(.66)
  g.add(gun,ring);drops.push({g,gun,i,born:time})
 }
 if(responsible&&officer)saveProgress(true)
}
function lootTick(){
 for(let k=drops.length-1;k>=0;k--){
  const {g,gun,i,born}=drops[k],age=time-born,d=distance(g.position)
  g.visible=d<48;g.rotation.y=time*2;gun.position.y=.84+.13*Math.sin(time*4)
  if(age<90){
   if(driving||age<.85||d>1.65||p.y>1.8)continue
   const dir=g.position.clone().sub(p).setY(0).normalize()
   if(sight(p.clone().setY(.9),dir,d)<d-.05)continue
   const fresh=!owned.has(i)
   grantAmmo(i)
   flash(arsenal[i].title+(fresh?' unlocked · Open the wheel':' · +'+arsenal[i].capacity+' rounds'))
   sample('pickup');saveProgress(true)
  }
  S.remove(g);drops.splice(k,1)
 }
}
// Emergency vehicles stay separate from garage slots so old vehicle IDs remain stable.
function ambulance(id){
 const g=commuter(0,0xf5f8fa),trim=joint(g,0,0,0),teal=0x00867f
 box(trim,0,1.46,.71,1.93,1.45,2.62,white)
 for(const s of [-1,1]){
  box(trim,s*.97,.72,.05,.035,.22,3.78,teal)
  box(trim,s*.98,1.48,.92,.04,.69,.21,teal)
  box(trim,s*.98,1.48,.92,.04,.21,.69,teal)
  box(trim,s*.46,1.52,2.04,.75,.56,.04,glass)
  box(trim,s*.77,.66,2.05,.25,.19,.04,0xe3482c)
 }
 box(trim,0,2.22,-.31,1.6,.1,.36,ink);merge(trim)
 badge(g,0,1,2.08,'RESCUE  0'+(id+1),'#007675')
 const lights=[-1,1].map(s=>{
  const m=box(g,s*.47,2.35,-.31,.72,.19,.32,white)
  m.material=new T.MeshBasicMaterial({color:s<0?0xff4b25:0x46ceff});return m
 })
 const team=[-1,1].map(s=>{
  const actor=person(0,0,0x12a996,'medic',s+4)
  actor.visible=false
  box(actor.body,0,1.21,.18,.27,.08,.04,white)
  box(actor.body,0,1.21,.18,.08,.27,.04,white)
  return {actor,g:actor,s,responder:true,to:1}
 })
 const sign=group(0,0)
 for(const size of [[.64,.18],[.18,.64]]){
  const m=box(sign,0,0,0,...size,.09,white);m.material=mintLight
 }
 sign.visible=g.visible=false
 return {g,team,lights,sign,width:2,length:4.2}
}
for(let i=0;i<2;i++)units.push(ambulance(i))

// Choose a clear approach along a nearby road. Walk the remaining distance.
function dispatchMedic(u,call){
 const q=call.point,options=[]
 for(const swap of [false,true]){
  const along=swap?q.z:q.x,across=swap?q.x:q.z
  for(const side of [-2,2])for(const direction of [-1,1])for(const offset of [5,9,14]){
   const lane=48*Math.round(across/48)+side
   const axis=n=>swap?new V(lane,0,n):new V(n,0,lane)
   const end=axis(along+offset*direction),start=axis(along+(offset+21)*direction)
   if(!free(start.x,start.z,1.2)||!free(end.x,end.z,1.2))continue
   let cost=end.distanceTo(q)
   for(const a of [...vehicles,...units.filter(v=>v.call)]){
    const pos=a.g.position,x=swap?pos.z:pos.x,z=swap?pos.x:pos.z
    if(Math.abs(z-lane)<2.3&&Math.abs(x-along-direction*(offset+10.5))<15)cost+=20
   }
   options.push({start,end,cost})
  }
 }
 const route=options.sort((a,b)=>a.cost-b.cost)[0]
 if(!route)return false
 const {start,end}=route
 Object.assign(u,{call,start,end,phase:'arrive',t:0})
 u.g.position.copy(start);u.g.rotation.y=Math.atan2(start.x-end.x,start.z-end.z)
 u.g.visible=true
 u.body=collider(start.x,start.z,2,4.2,0,CANNON.Body.KINEMATIC)
 u.body.quaternion.setFromEuler(0,u.g.rotation.y,0)
 return true
}
// Local best-first search lets medics round corners and parked vehicles.
function medicPath(start,goal){
 const todo=[{p:start.clone(),cost:0,rank:0}],seen=new Set()
 let best=todo[0],gap=Infinity
 for(let n=0;n<800&&todo.length;n++){
  todo.sort((a,b)=>b.rank-a.rank)
  const curr=todo.pop(),d=curr.p.distanceTo(goal)
  if(d<gap){gap=d;best=curr}
  if(d<1.28)break
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=curr.p.x+dx*.7,z=curr.p.z+dz*.7,key=Math.round(x*10)+','+Math.round(z*10)
   if(seen.has(key))continue
   seen.add(key)
   if(!free(x,z,.31)||!canStand(x,z,0,.31))continue
   const p=new V(x,0,z),cost=curr.cost+.7
   todo.push({p,cost,rank:cost+1.28*p.distanceTo(goal),prev:curr})
  }
 }
 const path=[]
 for(let a=best;a.prev;a=a.prev)path.push(a.p)
 return path
}
function walkMedic(m,goal,dt){
 const g=m.actor,q=g.position
 if(!m.path||time>=m.refresh){m.path=medicPath(q,goal);m.refresh=time+1.8}
 while(m.path.length&&m.path.at(-1).distanceTo(q)<.15)m.path.pop()
 const dest=m.path.at(-1)||goal,dir=dest.clone().sub(q).setY(0)
 const pace=q.distanceTo(goal)>1.31?4:0
 if(pace){
  dir.setLength(Math.min(dir.length(),dt*pace))
  move(q,dir.x,dir.z,.31)
 }
 g.rotation.y=Math.atan2(-dir.x,-dir.z);pose(g,dt,pace)
 return !pace
}
function standDown(m){
 responders.delete(m);m.actor.visible=false
}
function endTreatment(u,success){
 const {a,point}=u.call,g=a.g
 a.call=null;a.treated=true;a.fadeAt=time+22
 if(success){
  Object.assign(g.userData,{hp:g.userData.role==='police'?125:100,hit:0,fall:0,knocked:false})
  Object.assign(a,{downUntil:0,angryUntil:0,alarm:0,swing:null,nextAttack:time+3})
  g.rotation.x=0;g.position.copy(openSpot(point,.33)||point)
 }
 if(distance(point)<23)flash(success?'Medics revived an NPC':'Rescue unsuccessful')
 u.sign.visible=false;u.phase='return';u.t=0
 for(const m of u.team)m.path=null
}
function finishCall(u){
 for(const m of u.team)standDown(m)
 u.sign.visible=u.g.visible=false;physics.removeBody(u.body);u.call=null
}
function rescueTick(dt){
 lootTick()
 for(const u of units){
  while(!u.call&&calls.length){
   const call=calls.shift()
   if(call.a.call!==call||call.a.g.userData.hp)continue
   if(!dispatchMedic(u,call)){call.a.treated=true;call.a.fadeAt=time+22;call.a.call=null}
  }
  if(!u.call)continue
  const {a,point}=u.call
  if(a.call!==u.call&&u.phase!=='return'&&u.phase!=='leave'){finishCall(u);continue}
  u.t+=dt
  u.lights.forEach((m,i)=>m.visible=(Math.floor(time*6)%2===i))
  if(u.phase==='arrive'||u.phase==='leave'){
   const arriving=u.phase==='arrive',t=Math.min(1,u.t/3.6)
   u.g.position.lerpVectors(u.start,u.end,arriving?1-(1-t)**2:1-t*t)
   u.body.position.copy(u.g.position);u.body.aabbNeedsUpdate=true
   if(arriving&&distance(u.g.position)<37&&time>sirenAt){effect('siren');sirenAt=time+2}
   if(t<1)continue
   if(!arriving){finishCall(u);continue}
   u.phase='walk';u.t=0
   u.g.updateMatrixWorld(true)
   for(const m of u.team){
    m.door=u.g.localToWorld(new V(m.s*1.55,0,-.6))
    m.actor.position.copy(openSpot(m.door,.32)||m.door)
    Object.assign(m.actor.userData,{hp:100,fall:0,knocked:false,hit:0})
    m.actor.rotation.x=0
    Object.assign(m,{path:null,downUntil:0,bumpUntil:0,angryUntil:0,alarm:0,swing:null})
    m.actor.visible=true;responders.add(m)
   }
  }
  // Only actual crew members on foot participate in collisions and targeting.
  const available=[]
  for(const m of u.team){
   const g=m.actor
   g.userData.knocked=m.downUntil>time
   if(!g.userData.hp||g.userData.knocked){pose(g,dt,0);continue}
   if(g.userData.fall){g.userData.fall=0;g.rotation.x=0;g.position.y=0}
   if(m.angryUntil>time&&u.phase!=='return'){confront(m,dt,false);m.path=null;continue}
   available.push(m)
  }
  if(u.phase!=='return'&&!u.team.some(m=>m.actor.userData.hp)){
   endTreatment(u,false);continue
  }
  if(u.phase==='walk'||u.phase==='return'){
   const back=u.phase==='return'
   let ready=0
   for(const m of available){
    const goal=back?m.door:point.clone().add(new V(.54*m.s,0,0))
    if(walkMedic(m,goal,dt))ready++
   }
   if(back&&((ready===u.team.filter(m=>m.actor.userData.hp).length&&u.t>1.4)||u.t>11)){
    for(const m of u.team)standDown(m)
    u.g.rotation.y+=pi;u.phase='leave';u.t=0
   }else if(!back&&ready&&(ready===available.length||u.t>8)){
    u.phase='heal';u.t=0
    u.sign.position.copy(point);u.sign.visible=true
   }else if(!back&&u.t>28)endTreatment(u,false)
  }else if(u.phase==='heal'){
   u.sign.rotation.y=yaw;u.sign.position.y=2+.09*Math.sin(time*5)
   const nearby=available.filter(m=>m.actor.position.distanceTo(point)<2)
   if(!nearby.length){u.phase='walk';u.t=0;u.sign.visible=false;continue}
   for(const {actor:g} of nearby){
    g.rotation.y=Math.atan2(g.position.x-point.x,g.position.z-point.z)
    pose(g,dt,0);g.body.rotation.x=-.64;g.body.position.y=-.35
    for(const {arm} of g.arms)arm.rotation.x=.66+.2*Math.sin(time*10)
    for(const {leg,shin} of g.legs){leg.rotation.x=1.12;shin.rotation.x=-1.54}
   }
   if(u.t>=3.2)endTreatment(u,Math.random()<reviveChance)
  }
 }
}
