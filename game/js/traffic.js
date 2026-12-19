// Separate lanes around each block. Curved corners keep cars on their own side.
const fleet=[]
function circuit(x0,z0,x1,z1){
 const path=new T.CurvePath(),r=4
 const points=[[x0+r,z0],[x0,z0+r],[x0,z1-r],[x0+r,z1],[x1-r,z1],[x1,z1-r],[x1,z0+r],[x1-r,z0]]
 const corners=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]]
 const pt=([x,z])=>new V(x,0,z)
 for(let i=0;i<8;i+=2){
  path.add(new T.QuadraticBezierCurve3(pt(points[i]),pt(corners[i/2]),pt(points[i+1])))
  path.add(new T.LineCurve3(pt(points[i+1]),pt(points[(i+2)%8])))
 }
 return path.getSpacedPoints(400)
}
function commuter(i,paintColor){
 const g=group(0,0),c=paintColor??[0xffac22,0xe64450,0x408f95,0xf3dec5,0x9065bb,0x4b6ad0,0x524655][i%7]
 const van=i%3===0,h=van?.85:.61,len=van?2.9:2.28
 shadow(g,1.23,2.25)
 box(g,0,.61,0,1.88,.64,3.96,c)
 box(g,0,.9+h/2,.24,1.66,h,len,0x25324a)
 box(g,0,.94+h,.24,1.74,.105,len+.05,c)
 for(let s of [-1,1]){
  box(g,s*.84,.93+h/2,.29,.066,h,.115,c)
  box(g,s*.84,.93+h/2,len/2+.15,.07,h,.21,c)
  box(g,s*.63,.71,-1.99,.43,.19,.05,white)
  box(g,s*.63,.71,1.99,.44,.19,.05,0xff173b)
  for(let z of [-1.27,1.27]){
   tube(g,s*.9,.36,z,.71,.26,.71,0x191823).rotation.z=Math.PI/2
   tube(g,s*1.04,.36,z,.4,.04,.4,0xaaa6a6).rotation.z=Math.PI/2
  }
 }
 box(g,0,.45,-1.99,.86,.19,.04,dark)
 box(g,0,.55,2,.42,.15,.035,white)
 merge(g);return g
}
function lanePoint(a,t){
 const i=Math.floor(t)%400
 return a.path[i].clone().lerp(a.path[i+1],t-Math.floor(t))
}
for(let x=0;x<2;x++)for(let z=0;z<2;z++){
 const path=circuit(roads[x]+1.95,roads[z]+1.95,roads[x+1]-1.95,roads[z+1]-1.95)
 for(let i=0;i<4;i++){
  const a={path,g:commuter(fleet.length),t:100*i+17+x*8+z*5,v:0}
  a.g.position.copy(lanePoint(a,a.t))
  const heading=lanePoint(a,a.t+1).sub(a.g.position)
  a.g.rotation.y=Math.atan2(-heading.x,-heading.z)
  const van=fleet.length%3===0
  Object.assign(a,{name:van?'City van':'City sedan',width:1.96,length:4,height:van?1.85:1.62,
   integrity:100,lastCrash:-2,coast:0,kg:van?1650:1180,limit:van?21:26,turn:1.92,
   pitch:van?.83:1.1,horn:van?280:360,tires:[],bounds:new T.Box3(),taken:false})
  installChassis(a);positionRide(a,a.g.position.x,a.g.position.z,a.g.rotation.y)
  fleet.push(a)
 }
}
function clearLane(x,z,r){
 return fleet.every(({g})=>Math.hypot(g.position.x-x,g.position.z-z)>r)
}
function onCrossing(q){
 const x=Math.abs(q.x-48*Math.round(q.x/48)),z=Math.abs(q.z-48*Math.round(q.z/48))
 return (Math.abs(x-walkLine)<1.38&&z<5.7)||(Math.abs(z-walkLine)<1.38&&x<5.7)
}
// A dynamic chassis follows a moving target. A crash suspends steering briefly
// so momentum transfers before the driver finds the nearest part of the lane.
function steerFleet(dt){
 if(!dt)return
 for(const a of fleet){
  const b=a.body
  if(a.police){steerPatrol(a,dt);continue}
  if(a===current&&driving)continue
  if(a.wreck&&time>=a.wreck&&distance(a.g.position)>8)reviveTraffic(a)
  if(a.taken||a.wreck||time<a.coast){
   const drag=Math.exp(-dt*(time<a.coast?1.05:3))
   b.velocity.scale(drag,b.velocity);b.angularVelocity.scale(drag,b.angularVelocity)
   a.rejoin=true;continue
  }
  const q=a.g.position
  if(a.rejoin||a.path[Math.floor(a.t)].distanceToSquared(q)>20){
   let best=Infinity
   for(let i=0;i<400;i+=2){
    const d=a.path[i].distanceToSquared(q)
    if(d<best){best=d;a.t=i}
   }
   a.rejoin=false
  }
  const next=lanePoint(a,a.t+5),dir=next.sub(q).normalize()
  const ahead=(v,r,width)=>{
   const x=v.x-q.x,z=v.z-q.z,d=x*dir.x+z*dir.z
   return d>0&&d<r&&Math.abs(x*dir.z-z*dir.x)<width
  }
  const stop=crowd.some(n=>n.g.userData.hp&&ahead(n.g.position,5,1.48)&&onCrossing(n.g.position))||
   vehicles.some(r=>r!==a&&ahead(r.g.position,r.length/2+3.4,r.width/2+1))||
   (!driving&&onCrossing(p)&&p.y<roofHeight(a)&&ahead(p,4.3,1.55))
  a.v=stop?0:Math.min(9,a.v+dt*5)
  const angle=Math.atan2(-dir.x,-dir.z)-a.g.rotation.y
  b.angularVelocity.y=clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*9,-3,3)
  const k=1-Math.exp(-dt*(stop?19:9))
  b.velocity.x+=(dir.x*a.v-b.velocity.x)*k
  b.velocity.z+=(dir.z*a.v-b.velocity.z)*k
  a.t=(a.t+Math.max(0,b.velocity.x*dir.x+b.velocity.z*dir.z)*dt*2.36)%400
 }
}
function traffic(dt){
 if(!dt)return
 if(!driving){
  steerFleet(dt)
  for(const r of rides){
   r.body.velocity.scale(Math.exp(-dt*3),r.body.velocity)
   r.body.angularVelocity.scale(Math.exp(-dt*4),r.body.angularVelocity)
  }
  physics.step(dt)
  for(const a of vehicles){
   const b=a.body
   a.g.position.set(b.position.x,0,b.position.z)
   a.g.rotation.y=2*Math.atan2(b.quaternion.y,b.quaternion.w)
  }
 }
 for(const a of fleet)a.g.visible=distance(a.g.position)<80
}
