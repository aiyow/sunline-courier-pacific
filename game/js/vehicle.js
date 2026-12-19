// Cannon-es planar chassis: constrain height, roll and pitch for arcade driving.
// Side-slip is damped independently of forward velocity; impacts are solver impulses.
const physics=new CANNON.World()
physics.broadphase=new CANNON.SAPBroadphase(physics)
physics.defaultContactMaterial.friction=.14
physics.defaultContactMaterial.restitution=.12
physics.solver.iterations=7
const axisY=new CANNON.Vec3(0,1,0)
function collider(x,z,w,l,mass=0,type=mass?CANNON.Body.DYNAMIC:CANNON.Body.STATIC){
 const b=new CANNON.Body({mass,type,position:new CANNON.Vec3(x,0,z),
  shape:new CANNON.Box(new CANNON.Vec3(w/2,.62,l/2)),
  linearFactor:new CANNON.Vec3(1,0,1),angularFactor:new CANNON.Vec3(0,1,0)})
 physics.addBody(b);return b
}
for(const wall of walls){const {min:a,max:b}=wall;if(!wall.gone&&a.y<1.95)wall.body=collider((a.x+b.x)/2,(a.z+b.z)/2,b.x-a.x,b.z-a.z)}
for(const s of [-1,1]){collider(s*extent,0,2,400);collider(0,s*extent,400,2)}
let current=rides[0],brake=false,brakeUntil=0,brakePressure=0
for(const r of rides)installChassis(r)
function installChassis(r){
 r.body=collider(r.g.position.x,r.g.position.z,r.width,r.length,r.kg)
 r.body.addEventListener('collide',event=>{
  const impact=Math.abs(event.contact.getImpactVelocityAlongNormal())
  if(impact<3.6||time-r.lastCrash<.38)return
  r.lastCrash=time
  if(r.path)r.coast=time+.72
  if(safeCars)return
  r.integrity=Math.max(0,r.integrity-Math.ceil(impact*1.28))
  if(r.path&&!r.integrity&&!r.taken){r.wreck=time+22;r.g.scale.y=.49}
  if(driving&&r===current){effect('crash');if(!r.integrity)flash('Engine damaged · Exit to repair')}
 })
}
function useRide(r){
 resetDrift();current=r;car=r.g;cp=car.position;wheels=r.tires
}
function distanceToRide(r,x,z){
 const a=r.g.rotation.y,dx=x-r.g.position.x,dz=z-r.g.position.z
 return Math.hypot(Math.max(0,Math.abs(dx*Math.cos(a)-dz*Math.sin(a))-r.width/2),
  Math.max(0,Math.abs(dx*Math.sin(a)+dz*Math.cos(a))-r.length/2))
}
function nearby(){
 let closest=null,best=2.35
 for(const r of vehicles){
  const d=distanceToRide(r,p.x,p.z)
  if(d<best){best=d;closest=r}
 }
 return closest
}
function mount(r){
 if(!r)return
 if(r.path){
  if(active&&stage===3&&r===quarry)failed('You took the marked car')
  r.taken=true;r.g.visible=true;r.wreck=0;r.v=0
  r.body.velocity.setZero();r.body.angularVelocity.setZero()
 }
 if(!r.integrity){r.g.scale.y=1;r.integrity=100;flash('Repaired · '+r.name);effect('reload');return}
 support=null;brakePressure=brakeUntil=0;useRide(r);driving=true;clearInput();reloadAt=0;vy=speed=0
 yaw=car.rotation.y;pitch=.22;lookDelay=0;sample('start')
}
function stopRide(){
 resetDrift();speed=0;brakeUntil=time+.32
 current.body.velocity.setZero();current.body.angularVelocity.setZero()
}
function exit(){
 for(let i=0;i<16;i++){
  const angle=car.rotation.y+i*pi/8
  const reach=Math.min((current.width/2+.92)/Math.max(.01,Math.abs(Math.cos(i*pi/8))),
   (current.length/2+.92)/Math.max(.01,Math.abs(Math.sin(i*pi/8))))
  const x=cp.x+reach*Math.cos(angle),z=cp.z-reach*Math.sin(angle)
  if(free(x,z,.43)&&vehicles.every(r=>distanceToRide(r,x,z)>.46)){
   stopRide();p.set(x,0,z);driving=false;player.rotation.set(0,yaw,0);clearInput();return
  }
 }
 flash('Move to an open spot')
}
function positionRide(r,x,z,angle){
 r.g.position.set(x,0,z);r.g.rotation.y=angle
 const b=r.body;b.position.set(x,0,z);b.quaternion.setFromAxisAngle(axisY,angle)
 b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true
}
function drive(x,f,dt){
 if(!dt)return
 const r=current,b=r.body,a=car.rotation.y,s=Math.sin(a),c=Math.cos(a)
 const forward=-s*b.velocity.x-c*b.velocity.z
 const side=c*b.velocity.x-s*b.velocity.z
 const boost=running||keys.ShiftLeft||keys.ShiftRight
 const limit=r.limit*(boost?1.2:1)*(.55+.45*r.integrity/100)
 // Brakes take priority over throttle, reverse and drift. Apply force along
 // the velocity vector so a sliding car can stop without snapping straight.
 const slowing=brake||keys.Space||time<brakeUntil
 const velocity=Math.hypot(forward,side)
 brakePressure=clamp(brakePressure+(slowing?8:-12)*dt,0,1)
 const decel=(11+17*brakePressure)*clamp(1.08-r.kg*.00006,.90,1.04)
 const goal=!r.integrity?0:f*(f<0?limit*.39:limit)
 const opposing=goal*forward<0
 const power=opposing?22:goal===0?4.5:10+9000/(r.kg+550)
 // Ease rear grip away as the handbrake loads up. Restore grip at low
 // speeds, when countersteering or as the slide approaches a spin.
 const slip=Math.atan2(side,Math.max(.1,forward))
 const engage=(driftHeld||keys.KeyX)&&!slowing&&!opposing&&r.integrity>0
 const target=engage?clamp((forward-5)/5,0,1)*clamp(Math.abs(x)*3,0,1):0
 driftAmount+=(target-driftAmount)*(1-Math.exp(-dt*(target>driftAmount?10:6)))
 const light=r.name==='Motorcycle'||r.name==='Tricycle'
 const stability=clamp((Math.abs(slip)-.58)/.35,0,1)
 const drift=driftAmount*(1-stability)*(light?.82:1)
 const stopping=Math.min(1/dt,decel/Math.max(.001,velocity))
 const accel=slowing?-forward*stopping:clamp((goal-forward)/dt,-power,power)
 const traction=slowing?Math.max(stopping,10):9-7.55*drift
 const lateral=-side*Math.min(1/dt,traction)
 b.force.set((-s*accel+c*lateral)*r.kg,0,(-c*accel-s*lateral)*r.kg)
 const steer=-x*r.turn*clamp(forward/4,-1,1)/(1+Math.abs(forward)*.021)
 const turn=steer*(1+.36*drift)
 b.angularVelocity.y+=(turn-b.angularVelocity.y)*(1-Math.exp(-dt*(20-12*drift)))
 sliding=!slowing&&driftAmount>.14&&forward>4&&Math.abs(slip)>.18
 for(const other of rides)if(other!==r){
  other.body.velocity.scale(Math.exp(-dt*2.1),other.body.velocity)
  other.body.angularVelocity.scale(Math.exp(-dt*7),other.body.angularVelocity)
 }
 steerFleet(dt)
 physics.step(dt)
 for(const o of vehicles){
  const body=o.body
  o.g.position.set(body.position.x,0,body.position.z)
  o.g.rotation.y=2*Math.atan2(body.quaternion.y,body.quaternion.w)
 }
 speed=-Math.sin(car.rotation.y)*b.velocity.x-Math.cos(car.rotation.y)*b.velocity.z
 for(const wheel of wheels)wheel.rotation.x-=speed*dt/.37
 lookDelay-=dt
 if(lookDelay<=0&&Math.abs(speed)>.1){
  const diff=car.rotation.y-yaw-(first?0:slip*drift*.53)
  yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-9*dt))
 }
}
// Riding posture for the two open vehicles.
function rider(){
 if(!driving||!['Motorcycle','Tricycle'].includes(current.name))return
 player.visible=!first&&boom>1
 player.rotation.set(0,car.rotation.y,0)
 player.position.copy(cp).add(new V(current.name==='Tricycle'?-.52:0,.14,.24).applyQuaternion(car.quaternion))
 player.children[0].position.y=-2
 player.body.rotation.set(-.21,0,0)
 for(const {arm,s} of player.arms){arm.rotation.set(1.23,0,s*.09);arm.elbow.rotation.x=.18}
 for(const {leg,shin,s} of player.legs){leg.rotation.set(1.26,0,.38*s);shin.rotation.x=-1.46}
}
