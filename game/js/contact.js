// Rotated chassis footprints shared by walking, roof support and impacts.
const vehicles=[...rides,...fleet]
fleet.forEach((a,i)=>Object.assign(a,{width:1.96,length:4,height:i%3===0?1.85:1.62}))
let support=null
const roofHeight=a=>a.height*a.g.scale.y
function atRoof(x,z,extra=0){
 for(const a of vehicles)if(distanceToRide(a,x,z)<=extra)return a
 return null
}
function canStand(x,z,y,r){
 for(const u of units)if(u.call&&y<2.2&&distanceToRide(u,x,z)<r)return false
 for(const a of vehicles){
  if(Math.abs(a.g.position.x-x)>5||Math.abs(a.g.position.z-z)>5)continue
  if(y<roofHeight(a)-.025&&distanceToRide(a,x,z)<r)return false
 }
 return true
}
function rememberCars(){
 if(driving)support=null
 for(const a of vehicles){
  a.oldX=a.g.position.x;a.oldZ=a.g.position.z;a.oldYaw=a.g.rotation.y
 }
}
function resolveContact(a,q,npc,v){
 const center=a.g.position,dx=q.x-center.x,dz=q.z-center.z
 const radius=npc?.32:.39
 if(Math.abs(dx)>4.5||Math.abs(dz)>4.5||(!npc&&q.y>=roofHeight(a)-.025))return
 const s=Math.sin(a.g.rotation.y),c=Math.cos(a.g.rotation.y)
 const x=c*dx-s*dz,z=s*dx+c*dz
 const w=a.width/2+radius,l=a.length/2+radius
 if(Math.abs(x)>=w||Math.abs(z)>=l)return
 const pushX=(Math.sign(x)||1)*(w+.025),pushZ=(Math.sign(z)||1)*(l+.025)
 const lateral=w-Math.abs(x)<l-Math.abs(z)
 function place(u,t){
  const X=center.x+c*u+s*t,Z=center.z-s*u+c*t
  if(!free(X,Z,radius)||!canStand(X,Z,0,radius-.02))return false
  q.x=X;q.z=Z;return true
 }
 const side=()=>place(pushX,z)||place(-pushX,z)
 const end=()=>place(x,pushZ)||place(x,-pushZ)
 if(!(lateral?side()||end():end()||side())){
  const escape=openSpot(q,radius,1)
  if(escape){q.x=escape.x;q.z=escape.z}
 }
 if(v<2.7)return
 if(!npc){
  if(!god){player.userData.hit=1;hitPlayer(Math.min(60,Math.round(v*2.5)))}
  return
 }
 if(npc.g.userData.hp<=0||npc.bumpUntil>time)return
 npc.bumpUntil=time+1.8
 const state=npc.g.userData
 const responsible=a===current&&driving
 if(distance(q)<24)effect('hit')
 state.hit=1;npc.alarm=time+5
 if(driving&&a===current)provoke(npc)
 state.hp=Math.max(0,state.hp-Math.round(v*6))
 if(!state.hp)casualty(npc,'vehicle',responsible)
 if(v>=5||!state.hp){
  npc.downUntil=time+2.6
  npc.g.rotation.y=Math.atan2(a.oldX-center.x,a.oldZ-center.z)
 }
}
function vehicleContacts(dt){
 const contacts=responders.size?[...crowd,...responders]:crowd
 if(!dt)return
 if(support&&!driving){
  const a=support,b=a.g.position,angle=a.g.rotation.y-a.oldYaw
  const x=p.x-a.oldX,z=p.z-a.oldZ
  const nx=b.x+x*Math.cos(angle)+z*Math.sin(angle),nz=b.z-x*Math.sin(angle)+z*Math.cos(angle)
  if(free(nx,nz,.43)){p.x=nx;p.z=nz;p.y=roofHeight(a)}
  else support=null
 }
 for(const a of vehicles){
  const b=a.g.position,v=Math.hypot(b.x-a.oldX,b.z-a.oldZ)/dt
  if(!driving)resolveContact(a,p,null,v)
  for(const npc of contacts)if(npc.g.userData.hp>0)resolveContact(a,npc.g.position,npc,v)
 }
}
