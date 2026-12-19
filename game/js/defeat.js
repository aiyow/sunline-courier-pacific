// Small, temporary stylized marks. They never affect collision or saves.
const marks=Array.from({length:16},()=>{
 const m=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x9a2037,transparent:true,depthWrite:false}))
 m.rotation.x=-pi/2;m.visible=false;S.add(m)
 return m
})
let markIndex=0,defeatTime=0
function downFX(q){
 if(!preferences.redFX)return
 const m=marks[markIndex++%marks.length]
 m.birth=time;m.position.set(q.x,.082,q.z);m.visible=true;m.scale.setScalar(.06)
 burst(q.clone().setY(1),'red',18)
}
function updateMarks(){
 for(const m of marks)if(m.visible){
  const age=time-m.birth,t=clamp(age*1.45,0,1)
  m.scale.set(.54*t,.39*t,1)
  m.material.opacity=.81*clamp((12-age)/3,0,1)
  if(age>=12||!preferences.redFX)m.visible=false
 }
}
function defeat(){
 if(panel==='defeat')return
 if(driving){stopRide();p.copy(cp);driving=false}
 if(typeof setSprint==="function")setSprint(false)
 support=null;vy=0;downFX(p);heat(0)
 if(active&&stage===5)failed('Knocked down')
 for(const a of crowd){a.alarm=a.angryUntil=0;a.swing=null}
 for(const w of weapons)w.visible=false
 muzzle.visible=tracer.visible=false
 player.userData.hp=0;player.visible=true;defeatTime=0
 $('hud').hidden=true;$('tag').hidden=true
 showPanel('defeat')
}
function deathScene(dt){
 defeatTime+=dt;time+=dt
 pose(player,dt,0);updateMarks()
 const focus=p.clone().setY(.6)
 const out=new V(Math.sin(yaw),.62+defeatTime*.5,Math.cos(yaw)).normalize()
 C.position.copy(focus).addScaledVector(out,sight(focus,out,4+defeatTime*.56))
 C.lookAt(focus);C.updateMatrixWorld()
 if(defeatTime>=3.8)respawn()
}
function respawn(){
 if(panel!=='defeat')return
 guardUntil=0;hp=100;armor=25;vy=0;lastHit=time-1;reloadAt=0
 Object.assign(player.userData,{hp:100,fall:0,hit:0})
 player.rotation.set(0,yaw,0)
 p.copy(openSpot(new V(7,0,23),.46)||new V(11,0,24))
 rounds.splice(0).forEach(a=>{S.remove(a.g);a.g.material.dispose()})
 motes.length=dust.count=0
 $('hud').hidden=false;showPanel();flash('Back at Liga Court');saveProgress(true)
}
$('revive').onclick=respawn
