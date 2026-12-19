const mira=person(11,18,0xffbb26,'guide')
mira.rotation.y=pi*1.5
// Waypoints follow the street edges. Stagger walkers across multiple blocks.
const people=[]
function patrol(route,id,role){
 const speed=1.1+rand()*.83
 const g=person(...route[0],role==='police'?0x32518e:role==='gang'?0x982e30:pick([0x27908b,0xc24d55,0xffb24d,0x816392,0xbdd6d2,0x53764e]),role,id)
 people.push({g,speed,route,to:1,stuck:0})
}
// Cross only at the painted stripes. Most walkers remain on one block.
for(let i=0;i<48;i++){
 const horizontal=i%2,sign=i%4<2?1:-1
 const road=i<12?0:[-96,-48,48,96,144,-144][Math.floor((i-12)/6)]
 const center=i<12?(i<6?24:-24):[24,-24,72,-72,120,-120][i%6]
 const lane=road+sign*walkLine
 const point=n=>horizontal?[n,lane]:[lane,n]
 const cross=i%6===0||i%6===1
 const start=center+(i%3-1)*10+(i%6===4?4:0)
 const end=cross?-center: center+(i%3===0?16:-16)
 const route=[point(start),point(end)]
 if(cross&&Math.abs(center)>24)route[1]=point(center+32)
 patrol(route,i,i%7===3?'police':i%5===0?'gang':'civilian')
}
// Additional foot traffic around the court, market, west blocks and bay.
for(let i=0;i<32;i++){
 const x=[0,0,48,-48,96,-96,144,-144][Math.floor(i/4)]
 const z=(i%4-2)*48+24
 const lane=x+(i%2?walkLine:-walkLine)
 const route=i<4?[[lane,z+8],[lane,z-13]]:[[z+9,lane],[z-13,lane]]
 patrol(route,i+48,i%11===0?'police':i%6===0?'gang':'civilian')
}
function wander(dt){
 pose(mira,dt,0)
 for(const a of people){
  const g=a.g,q=g.position,dist=q.distanceToSquared(here())
  g.visible=dist<40*40&&(g.userData.hp>0||!a.fadeAt||time<a.fadeAt)
  if(a.downUntil>time&&g.userData.hp>0){
   g.userData.knocked=true;pose(g,dt,0);continue
  }
  if(g.userData.knocked){g.userData.knocked=false;g.userData.fall=0;g.rotation.x=0;q.y=0}
  if(g.userData.hp<=0){
   pose(g,dt,0)
   if(time>=a.recover){
    g.userData.hp=g.userData.role==='police'?125:100
    a.angryUntil=a.alarm=0;a.swing=null;g.userData.fall=0;g.rotation.x=0;q.set(a.route[0][0],0,a.route[0][1]);a.to=1
   }
   continue
  }
  if(a.chatUntil>time&&!(a.alarm>time||a.angryUntil>time)){
   g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);pose(g,dt,0)
   const waving=g.arms[0].arm
   waving.rotation.z=-2.18+.27*Math.sin(time*9);continue
  }
  const officer=g.userData.role==='police',angry=a.angryUntil>time
  if((a.alarm>time||angry)&&dist<(angry?10000:1024)){
   const missionHostile=active&&stage===5&&targets.some(g=>g.actor===a)
   if(angry||missionHostile||(officer&&wanted&&a.dispatched)){
    confront(a,dt,officer);continue
   }
   if(!a.fleeing){
    const d=v=>Math.hypot(v[0]-here().x,v[1]-here().z)
    a.to=d(a.route[0])>d(a.route[1])?0:1;a.fleeing=true
   }
  }else a.fleeing=false
  const [x,z]=a.route[a.to]
  const angle=Math.atan2(q.x-x,q.z-z),dx=q.x,dz=q.z
  g.rotation.y=angle
  const speed=a.alarm>time?4.8:a.speed
  const nx=q.x-Math.sin(angle)*speed*dt,nz=q.z-Math.cos(angle)*speed*dt
  if(rides.every(r=>distanceToRide(r,nx,nz)>.38)&&clearLane(nx,nz,2.22))
   move(q,nx-q.x,nz-q.z,.27)
  a.stuck=q.x===dx&&q.z===dz?a.stuck+dt:0
  if(a.stuck>1||Math.hypot(q.x-x,q.z-z)<.16){a.to=1-a.to;a.stuck=0}
  if(g.visible)pose(g,dt,speed)
 }
}

const crowd=people
function localContact(){
 let best=2.65,person=null
 for(const a of crowd){
  if(!a.g.userData.hp||a.downUntil>time||a.alarm>time||a.angryUntil>time)continue
  const d=distance(a.g.position)
  if(d<best){
   const src=p.clone().setY(1.3),dir=a.g.position.clone().setY(1.3).sub(src).normalize()
   if(sight(src,dir,d)<d-.05)continue
   best=d;person=a
  }
 }
 return person
}
function greet(){
 const a=localContact()
 if(!a)return
 const role=a.g.userData.role
 a.chatUntil=time+3
 const lines=role==='police'?['Officer · Keep the crossing clear.','Officer · Slow down near the court.']:
 role==='gang'?['Tanso · Stay away from the pier.','Tanso · Who sent you?']:
 ['Tess · Mira’s at Liga Court.','Rico · The market is northwest of the court.','Jo · The docks are east of here.','Ana · Tara, laro tayo mamaya!']
 flash(lines[a.lineIndex=(a.lineIndex??crowd.indexOf(a))%lines.length])
 a.lineIndex++
}
// Resolve overlaps in short passes. Split the correction unless a wall,
// a vehicle or the guide prevents one character from stepping aside.
function separatePeople(){
 const actors=[mira]
 if(!driving&&p.y<1.1)actors.push(player)
 for(const a of [...crowd,...responders])if(a.g.userData.hp&&!(a.downUntil>time))actors.push(a.g)
 function displace(g,x,z){
  if(g===mira)return false
  const q=g.position,X=q.x+x,Z=q.z+z,r=g===player?.43:.31
  if(!free(X,Z,r)||!canStand(X,Z,0,r))return false
  q.x=X;q.z=Z;return true
 }
 for(let pass=0;pass<3;pass++){
  let overlaps=0
  for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
   const a=actors[i],b=actors[j],u=a.position,v=b.position
   let x=v.x-u.x,z=v.z-u.z
   if(Math.abs(x)>.86||Math.abs(z)>.86)continue
   const d=Math.hypot(x,z)
   if(d>=.85)continue
   overlaps++
   if(d<.001){x=1;z=0}else{x/=d;z/=d}
   const shift=(.86-d)*.5
   x*=shift;z*=shift
   const moved=displace(b,x,z)
   if(!displace(a,-x*(moved?1:2),-z*(moved?1:2))&&moved)displace(b,x,z)
  }
  if(!overlaps)break
 }
}

// A bystander flees gunfire. A directly struck pedestrian closes in to fight.
function provoke(a){
 a.chatUntil=0
 if(!(a.angryUntil>time))a.nextAttack=time+.46
 a.angryUntil=a.alarm=time+17
}
function confront(a,dt,officer){
 const g=a.g,q=g.position,dir=here().clone().sub(q).setY(0),range=dir.length()
 dir.normalize()
 g.rotation.y=Math.atan2(-dir.x,-dir.z)
 const shooting=officer&&firearmCase&&wanted>0
 const reach=shooting?10:officer&&!(a.angryUntil>time)?3.5:1.13
 const stride=range>reach?(officer?3.9:5.3):0
 if(stride){
  const x=q.x,z=q.z
  move(q,dir.x*stride*dt,dir.z*stride*dt,.31)
  if(Math.hypot(q.x-x,q.z-z)<stride*dt*.22){
   const side=a.to?1:-1
   move(q,side*dir.z*stride*dt,-side*dir.x*stride*dt,.31)
  }
 }
 pose(g,dt,stride,shooting)
 const clear=()=>sight(q.clone().setY(1.38),dir,range)>=range-.04
 if(shooting){
  if(!driving&&range<16&&time>=(a.nextAttack||0)&&clear()){
   a.nextAttack=time+(wanted<3?3.2:2.3);g.userData.kick=1
   burst(g.sidearm.localToWorld(new V(0,0,-.27)),'spark',6)
   sample('pistol');hitPlayer(wanted<3?5:7)
  }
  return
 }
 if(officer&&!(a.angryUntil>time))return
 if(!driving&&range<1.53&&p.y<.95&&time>=(a.nextAttack||0)&&clear()){
  a.hand=-(a.hand||-1);a.swing={start:time,hit:false}
  a.nextAttack=time+.97
 }
 const t=a.swing?(time-a.swing.start)/.55:1
 if(t>=1)a.swing=null
 const hook=a.swing?Math.sin(pi*t):0
 if(range<2.6||a.swing){
  g.body.rotation.y=(a.hand||1)*hook*.72
  for(const {arm,s} of g.arms){
   const k=s===a.hand?hook:0
   arm.rotation.set(.79+.84*k,s*(k-.51),s*(.24+.37*k))
   arm.elbow.rotation.x=1.35-k*.95
  }
 }
 // Damage is applied only at the contact frame. Stepping away evades it.
 if(a.swing&&!a.swing.hit&&t>=.46){
  a.swing.hit=true
  if(!driving&&p.y<.95&&range<1.6&&clear()){
   player.userData.hit=1;hitPlayer(g.userData.role==='gang'?13:8)
   move(p,dir.x*.18,dir.z*.18,.43)
  }
 }
}
