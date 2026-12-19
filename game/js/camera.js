// Camera. Sweep from the target outwards, retract immediately at walls.
let boom=6,lookDelay=0
const ray=new T.Ray(),hit=new V()
function sight(a,d,max){
 ray.set(a,d)
 for(const r of vehicles)if((!driving||r!==current)&&ray.intersectBox(r.bounds,hit))max=Math.min(max,a.distanceTo(hit)-.15)
 for(let w of max<8?near(a.x,a.z):walls)if(!w.gone&&ray.intersectBox(w,hit))max=Math.min(max,a.distanceTo(hit)-.24)
 return Math.max(.05,max)
}
function camera(dt){
 if(!playing){
  const wide=C.aspect>1.12
  p.set(0,0,21);player.rotation.y=-2.38
  C.position.set(1.82,1.24,23.4)
  C.lookAt(wide?-11.5:0,wide?1.95:1.31,wide?16.8:21)
  $('tag').hidden=true
  return
 }
 
 for(const r of vehicles)r.bounds.setFromObject(r.g)
 const a=(driving?car.position:p).clone()
 a.y+=driving?Math.max(1.79,current.height+.24):1.49
 if(!driving&&!first&&!arsenal[slot].melee){
  const side=new V(Math.cos(yaw),0,-Math.sin(yaw))
  a.addScaledVector(side,sight(a,side,.84));a.y+=.32
 }
 const d=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
 const len=driving?Math.max(6,current.length+2.7):aiming?2.55:4.1
 const targetFov=aiming&&!driving?44:64
 if(Math.abs(C.fov-targetFov)>.05){C.fov+=(targetFov-C.fov)*(1-Math.exp(-13*dt));C.updateProjectionMatrix()}
 boom=Math.min(sight(a,d,len),boom+(len-boom)*(1-Math.exp(-6*dt)))
 C.position.copy(a).addScaledVector(d,first?0:boom)
 C.rotation.set(-pitch+recoil,yaw,0,'YXZ')
 C.updateMatrixWorld()
 player.visible=!driving&&!first&&boom>1
 const label=mira.position.clone();label.y=3.05+.09*Math.sin(time*3)
 const offset=label.clone().sub(C.position),dist=offset.length()
 label.project(C)
 $('tag').hidden=label.z>1||label.z< -1||dist>36||sight(C.position,offset.normalize(),dist)<dist
 $('tag').style.left=(1+label.x)*50+'%';$('tag').style.top=(1-label.y)*50+'%'
}
