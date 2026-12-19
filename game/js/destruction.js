// Instanced bursts share one draw call. Flecks fade by shrinking, with no decals.
const dust=new T.InstancedMesh(rock,new T.MeshBasicMaterial(),180)
dust.setColorAt(0,col.set(0xffffff));dust.frustumCulled=false;dust.count=0;S.add(dust)
const motes=[],rounds=[]
function burst(q,kind,n=11){
 if(kind==="red"&&!preferences.redFX)return
 const red=kind==='red',blast=kind==='blast',spark=kind==='spark'
 for(let i=0;i<n;i++){
  const v=new V(rand()-.5,rand()-.27,rand()-.5).normalize().multiplyScalar((.4+rand())*(blast?8:red?2:5))
  const life=(.6+rand()*.6)*(blast?.74:red?.31:spark?.29:.65)
  motes.push({q:q.clone(),v,life,max:life,size:blast?.72:red?.095:spark?.045:.32,
   c:red?pick([0xb11832,0xe32e3b]):spark?pick([0xff9e28,0xfff6a6,0xffffff]):blast?pick([0xff4c16,0xffab19,0xffed8b,0x504347]):pick([0x755749,0xcb9972,0xbdb1a2]),spark})
 }
 if(motes.length>180)motes.splice(0,motes.length-180)
}
function reviveTraffic(a){
 a.wreck=0;a.g.scale.y=1;a.g.visible=true;a.life=100;a.integrity=100
 if(a.body)a.body.collisionFilterMask=-1
}
function collapse(unit,instant=false){
 if(unit.gone)return
 unit.gone=true;lastCell=null
 if(unit.lamp){
  posts.splice(posts.indexOf(unit.lamp),1)
  const wire=cables.geometry.attributes.position
  for(let i=unit.wireStart;i<unit.wireEnd;i++)wire.setXYZ(i,0,0,0)
  wire.needsUpdate=true
 }
 breakApart(unit,instant)
 for(const b of unit.boxes){
  if(b.body)physics.removeBody(b.body)
  b.gone=true;b.makeEmpty()
 }
}
function harmObject(unit,power,q){
 if(safeCars&&unit?.integrity!==undefined)return
 if(!unit||unit.rubble||unit.gone||unit.wreck)return
 if(unit.boxes){
  unit.hp-=power
  if(unit.hp<=0){
   collapse(unit);burst(q,'debris',32);effect('crash')
  }
 }else if(unit.integrity!==undefined){
  if(!unit.integrity)return
  unit.integrity=Math.max(0,unit.integrity-Math.ceil(power*(unit.path?1:.64)))
  if(!unit.integrity){if(unit.path&&!unit.taken)unit.wreck=time+22;unit.g.scale.y=.52;burst(q,'blast',40);effect('boom')}
 }else{
  unit.life=(unit.life??100)-power
  if(unit.life<=0){
   unit.g.scale.y=.49;unit.wreck=time+22;unit.v=0
   if(unit.body)unit.body.velocity.setZero()
   burst(q,'blast',42);effect('boom')
  }
 }
}
const traceRay=new T.Ray(),edge=new V(),trafficBox=new T.Box3()
function cast(origin,dir,len){
 let unit=null
 traceRay.set(origin,dir)
 function check(a,b){
  if(traceRay.intersectBox(b,edge)){
   const d=origin.distanceTo(edge)
   if(d<=len){len=d;unit=a}
  }
 }
 for(const a of structures)if(!a.gone)check(a,a.bounds)
 for(const b of brokenBlocks)check(b,b)
 for(const a of rides)check(a,a.bounds)
 for(const a of fleet){
  const wide=Math.abs(Math.sin(a.g.rotation.y))>.7
  check(a,trafficBox.setFromCenterAndSize(a.g.position.clone().setY(roofHeight(a)/2),new V(wide?4:2,roofHeight(a),wide?2:4)))
 }
 if(dir.y<0&&-origin.y/dir.y<len){len=-origin.y/dir.y;unit=null}
 return {unit,len,q:origin.clone().addScaledVector(dir,len)}
}
function blast(q){
 effect('boom')
 for(const a of structures)if(!a.gone){
  const d=a.bounds.distanceToPoint(q)
  if(d<8)harmObject(a,530*(1-d/8),a.bounds.clampPoint(q,new V()))
 }
 for(const a of [...rides,...fleet,...crowd,...responders,...bots]){
  const d=q.distanceTo(a.g.position)
  if(d>8||a.wreck||a.back>time||a.g.userData.hp===0)continue
  const n=225*(1-d/8)
  if(a.g.userData.role||a.back!==undefined){damage(a,n,'blast');if(a.g.userData.role)burst(a.g.position.clone().setY(1),'red')}
  else harmObject(a,n,a.g.position)
 }
 if(distance(q)<6)hitPlayer(Math.ceil(95*(1-distance(q)/6)))
 burst(q,'blast',64)
}
function launch(start,dest,grenade){
 const g=luminous(grenade?.21:.28,grenade?0x667c3a:0xff982c)
 g.position.copy(start);g.visible=true
 const v=dest.clone().sub(start).normalize().multiplyScalar(grenade?15:43)
 if(grenade)v.y+=5.2
 rounds.push({g,v,grenade,ttl:grenade?1.7:2.3})
}
function effects(dt){
 for(let i=rounds.length-1;i>=0;i--){
  const a=rounds[i],q=a.g.position
  a.ttl-=dt
  if(a.grenade)a.v.y-=16*dt
  const dir=a.v.clone().normalize(),len=a.v.length()*dt,b=cast(q,dir,len)
  if(!a.grenade){
   for(const t of [...crowd,...responders,...bots]){
    if(t.g.userData.hp===0||t.back>time)continue
    const loc=t.g.position.clone();if(t.g.userData.role)loc.y+=1
    if(new T.Line3(q,b.q).closestPointToPoint(loc,true,new V()).distanceTo(loc)<.83){a.ttl=0;b.q.copy(loc);break}
   }
   burst(q,'spark',2)
  }
  if(b.unit||b.len<len||b.q.y<.08){
   if(a.grenade){
    if(b.unit){a.v.x*=-.32;a.v.z*=-.32;a.v.y=Math.min(a.v.y,0)}
    else{a.v.multiplyScalar(.54);a.v.y=Math.abs(a.v.y);q.copy(b.q);q.y=.1}
   }else{a.ttl=0;q.copy(b.q)}
  }else q.copy(b.q)
  if(a.ttl<=0){blast(q);S.remove(a.g);a.g.material.dispose();rounds.splice(i,1)}
 }
 dust.count=0
 for(let i=motes.length-1;i>=0;i--){
  const a=motes[i]
  if((a.life-=dt)<=0){motes.splice(i,1);continue}
  a.v.y-=11*dt;a.q.addScaledVector(a.v,dt)
  if(a.q.y<.04){a.q.y=.04;a.v.y=Math.abs(a.v.y)*.3}
  const s=a.size*a.life/a.max
  obj.position.copy(a.q);obj.scale.set(s,s,a.spark?s*5:s);obj.lookAt(a.q.clone().add(a.v));obj.updateMatrix()
  dust.setMatrixAt(dust.count,obj.matrix);dust.setColorAt(dust.count++,col.set(a.c))
 }
 dust.instanceMatrix.needsUpdate=true
 if(dust.instanceColor)dust.instanceColor.needsUpdate=true
}
