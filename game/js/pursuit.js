// An incident lasts until the last star fades. Ordinary hits never enter the
// incident counter. A downed officer reports over the radio automatically.
let reports=0,officerLosses=0,firearmCase=false,nextRise=0,dispatchAt=0
function resetCase(){
 reports=officerLosses=nextRise=dispatchAt=0;firearmCase=false
 for(const a of officers){a.dispatched=false;a.alarm=0}
}
function witnessed(victim){
 const dest=victim.g.position.clone().setY(1.28)
 for(const a of officers){
  if(a===victim||!a.g.userData.hp||a.downUntil>time)continue
  const eye=a.g.position.clone().setY(1.62),delta=dest.clone().sub(eye),len=delta.length()
  if(len<=22&&sight(eye,delta.normalize(),len)>=len-.03)return true
 }
 return false
}
function targetLevel(){
 return officerLosses>=10?6:officerLosses>=6?5:officerLosses>=3&&reports>=8?4:reports>=6?3:reports>=3?2:reports?1:0
}
function reportDeath(victim,cause){
 if(panel==='defeat')return
 if(noHeat){flash('Never wanted cheat active');return}
 const police=victim.g.userData.role==='police'
 if(!police&&!witnessed(victim))return
 reports++
 if(police)officerLosses++
 if(cause==='gun')firearmCase=true
 coolOff=time+60
 if(!wanted){
  wanted=1
  $('score').hidden=false;$('score').textContent='★☆☆☆☆☆'
  nextRise=time+10;backup=time+6
  flash(police?'Officer down · 1 star':'Police witnessed a death · 1 star')
 }
}
function updateCase(){
 if(!wanted)return
 if(time>=coolOff){
  wanted--;coolOff=time+32
  if(!wanted){resetCase();return}
  // Cooldown must not immediately promote the player back to the old level.
  reports=Math.min(reports,[0,2,5,7,9,12][wanted])
  officerLosses=Math.min(officerLosses,[0,2,2,2,5,9][wanted])
 }else if(time>=nextRise&&wanted<targetLevel()){
  wanted++;nextRise=time+10
  if(wanted===6)flash('Six stars · Patrol cars inbound')
 }
}
function caseSave(){
 return {reports,officerLosses,firearmCase,delay:Math.max(0,nextRise-time),remaining:Math.max(0,coolOff-time)}
}
function loadCase(d){
 // Pre-update saves used hits as charges. Retire those stars on migration.
 const c=d.incident
 heat(c?d.wanted||0:0)
 if(!wanted||!c)return
 reports=c.reports;officerLosses=c.officerLosses;firearmCase=!!c.firearmCase
 nextRise=time+c.delay;coolOff=time+c.remaining
}

// Additional fleet slots follow the original 22 vehicles to preserve save IDs.
const cruisers=[]
for(let i=0;i<4;i++){
 const g=commuter(2,0xf1f5ff),x=101,z=13+9*i
 const trim=joint(g,0,0,0)
 for(const side of [-1,1]){
  box(trim,.955*side,.73,0,.05,.45,2.52,0x102445)
  badge(trim,.983*side,.74,0,'POLICE  0'+(i+1),'#102445',side*pi/2)
 }
 box(trim,0,1.625,.2,1.3,.09,.29,ink)
 box(trim,0,.71,1.998,1.76,.17,.05,0x102445)
 merge(trim)
 const lights=[0xe22339,0x298cff].map((c,k)=>{
  const m=new T.Mesh(cubeGeo,new T.MeshBasicMaterial({color:c}))
  m.scale.set(.57,.16,.24);m.position.set(k?.31:-.31,1.74,.2);g.add(m);return m
 })
 const a={g,name:'Patrol car',police:true,number:i,lights,path:fleet[0].path,t:0,v:0,
  width:1.98,length:4,height:1.82,integrity:100,coast:0,lastCrash:-5,kg:1500,limit:31,
  turn:2.05,pitch:1.18,horn:380,tires:[],bounds:new T.Box3(),taken:false}
 installChassis(a);positionRide(a,x,z,0)
 fleet.push(a);vehicles.push(a);cruisers.push(a)
}
function dispatchCars(){
 if(wanted!==6)return
 for(const a of cruisers){
  if(a.taken||a.wreck||a===current&&driving)continue
  const d=distance(a.g.position)
  if(d<42){a.engaged=true;continue}
  if(a.engaged&&d<78||time<dispatchAt)continue
  const q=here()
  // Approach on an adjacent street, leaving space for other traffic.
  for(let j=0;j<36;j++){
   const angle=a.number*pi/2+j*2.4
   let x=q.x+Math.sin(angle)*32,z=q.z+Math.cos(angle)*32
   if(j%2)x=48*Math.round(x/48)+1.9
   else z=48*Math.round(z/48)-1.9
   const dist=Math.hypot(x-q.x,z-q.z)
   if(dist<21||dist>44||!free(x,z,2.45)||vehicles.some(r=>r!==a&&distanceToRide(r,x,z)<3.3))continue
   positionRide(a,x,z,Math.atan2(x-q.x,z-q.z));a.engaged=true
   a.coast=0;a.stall=0;a.route=null;dispatchAt=time+1.35;break
  }
 }
}
function clearDrive(a,b){
 const delta=b.clone().sub(a).setY(0),len=delta.length()
 const dir=delta.normalize(),ray=new T.Ray(),contact=new V()
 for(const s of [-1.12,0,1.12]){
  ray.set(new V(a.x+s*dir.z,.66,a.z-s*dir.x),dir)
  for(const wall of walls){
   if(wall.gone||wall.min.y>1.5)continue
   if(ray.intersectBox(wall,contact)&&ray.origin.distanceTo(contact)<len)return false
  }
 }
 return true
}
// Use the street grid for blocked sight lines. Once a clear approach opens,
// switch to direct pursuit. Recompute the route a few times a second.
function patrolGoal(a){
 const q=a.g.position,t=here().clone().setY(0)
 if(clearDrive(q,t))return t
 const grid=v=>48*clamp(Math.round(v/48),-4,4)
 const u=grid(q.x),v=grid(q.z)
 const opts=[]
 for(const dx of [-48,0,48])for(const dz of [-48,0,48]){
  if(dx&&dz)continue
  const corner=new V(u+dx,0,v+dz)
  if(corner.distanceTo(q)<3||Math.abs(corner.x)>192||Math.abs(corner.z)>192)continue
  if(clearDrive(q,corner))opts.push(corner)
 }
 opts.sort((b,c)=>b.distanceTo(t)-c.distanceTo(t))
 return opts[0]||t
}
function steerPatrol(a,dt){
 const b=a.body,q=a.g.position,angle=a.g.rotation.y
 const chase=wanted===6&&a.engaged&&!a.taken&&!a.wreck
 a.lights.forEach((l,i)=>l.visible=chase&&Math.floor(time*7)%2===i)
 if(!chase||time<a.coast){
  if(wanted!==6)a.engaged=false
  if(!driving||current!==a){
   b.velocity.scale(Math.exp(-dt*2.1),b.velocity);b.angularVelocity.scale(Math.exp(-dt*3),b.angularVelocity)
  }
  return
 }
 if(time>=(a.repath||0)||!a.route){
  a.route=patrolGoal(a);a.repath=time+.34
 }
 const target=a.route,dx=target.x-q.x,dz=target.z-q.z
 const turn=Math.atan2(-dx,-dz)-angle,err=Math.atan2(Math.sin(turn),Math.cos(turn))
 const dist=distance(q),limit=driving?29:16
 const speedNow=Math.hypot(b.velocity.x,b.velocity.z)
 a.stall=dist>6&&speedNow<1?(a.stall||0)+dt:0
 if(a.stall>1.6){a.reverse=time+.86;a.stall=0;a.route=null}
 const reversing=time<a.reverse
 const goal=reversing?-6:Math.min(limit,Math.max(0,dist-(driving?1.9:4.2))*1.5)*Math.max(.12,Math.cos(err))
 const s=Math.sin(angle),c=Math.cos(angle)
 b.angularVelocity.y=clamp(err*3,-2.45,2.45)*(reversing?-1:1)
 const forward=-s*b.velocity.x-c*b.velocity.z,side=c*b.velocity.x-s*b.velocity.z
 const thrust=clamp((goal-forward)/dt,-19,13)*a.kg,grip=-side*7*a.kg
 b.force.set(-s*thrust+c*grip,0,-c*thrust-s*grip)
}
