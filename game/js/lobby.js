// Social free roam uses its own session. Only the invite code is shared.
let crewSession=null
const crewColors=['#ffc758','#69ffda','#ffa7da','#88c8ff']
const peers=new Map()
let startQueued=false,crewTimer,crewBusy=false,crewLost=false,crewBeacon,crewLast='',crewSeq=0
const lobbyNotice=t=>$('roomStatus').textContent=t
function openRoom(){
 clearInput();$('lobby').hidden=false
 $('entrance').hidden=!!crewSession;$('room').hidden=!crewSession
 $('backRoom').hidden=!!crewSession&&!playing
 $('backRoom').textContent=playing?'Resume':'Back'
 lobbyNotice('')
 if(!crewSession)$('nick').value=$('nick').value||'Rider'+Math.floor(100+Math.random()*900)
}
$('online').onclick=openRoom
$('roomMenu').onclick=openRoom
$('backRoom').onclick=()=>{
 if(crewBusy&&!crewSession)return
 if(crewSession&&!playing)return
 $('lobby').hidden=true
 if(playing)showPanel()
}
$('copyRoom').onclick=async()=>{
 const input=$('roomCode')
 try{await navigator.clipboard.writeText(input.value);lobbyNotice('Code copied. Send it to your friends.')}
 catch{input.focus();input.select();lobbyNotice('Long press the code to copy it.')}
}
function credentials(action){
 const {code,token}=crewSession
 return {action,code,token}
}
function leaveCrew(){
 if(crewSession){
  fetch('/api/lobby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials('leave')),keepalive:true}).catch(()=>{})
 }
 crewSeq++;startQueued=false;clearTimeout(crewTimer);crewSession=null
}
$('leaveRoom').onclick=()=>{
 leaveCrew()
 if(playing){playing=false;location.reload()}
 else{crewBusy=false;openRoom();buttons(false)}
}
addEventListener('pagehide',e=>{if(!e.persisted&&crewSession){playing=false;leaveCrew()}})
function buttons(disabled){
 for(const id of ['hostRoom','joinRoom','launchRoom'])$(id).disabled=disabled
}
function renderRoster(data){
 $('roomCode').value=data.code
 $('headCount').textContent=data.players.length+' / 4 riders'
 $('roster').replaceChildren()
 for(const m of data.players){
  const li=document.createElement('li'),badge=document.createElement('span')
  li.style.color=crewColors[m.seat]
  li.textContent=m.name+(m.seat===data.seat?' (you)':'')
  badge.textContent=(m.seat===0?'Host  ':'')+(data.started?m.points+' pts':'')
  li.append(badge);$('roster').append(li)
 }
 $('launchRoom').hidden=!!data.seat||data.started
 $('leaveRoom').textContent=data.seat?'Leave':'End lobby'
 $('backRoom').hidden=!data.started
}
function localState(){
 const q=here()
 return [q.x,q.y,q.z,driving?car.rotation.y:player.rotation.y,driving?vehicles.indexOf(current):-1,hp,slot].map(n=>Math.round(n*100)/100)
}
async function exchange(action){
 if(crewBusy){if(action==='start')startQueued=true;return}
 const entering=!crewSession
 if(entering&&!/^https?:$/.test(location.protocol))return lobbyNotice('Open the hosted game for multiplayer.')
 const seq=crewSeq
 const body=entering?{action,name:$('nick').value,code:$('invite').value.toUpperCase().replace(/[\s-]/g,'')}:credentials(action)
 if(playing&&crewSession){body.state=localState();body.goal=crewSession.goal}
 const snapshot=JSON.stringify(body.state),moving=snapshot!==crewLast
 crewLast=snapshot;crewBusy=true;clearTimeout(crewTimer)
 if(action!=='sync')buttons(true)
 if(entering)lobbyNotice('Connecting…')
 const controller=new AbortController(),limit=setTimeout(()=>controller.abort(),8500)
 try{
  const res=await fetch('/api/lobby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
  const data=await res.json()
  if(seq!==crewSeq)return
  if(!res.ok){
   if(!entering&&[403,404,409].includes(res.status)){
    if(playing){location.reload();return}
    crewSession=null;openRoom()
   }
   lobbyNotice(data.error);return
  }
  const old=crewSession
  crewSession=data;crewLost=false
  if(entering)openRoom()
  if(!$('lobby').hidden)renderRoster(data)
  if(!data.started){
   if(entering)lobbyNotice(data.seat?'Waiting for the host to start.':'Share your code, then start when ready.')
   return
  }
  if(!playing){
   $('lobby').hidden=true;$('roomMenu').hidden=false
   $('pauseHint').textContent='Online free roam · Open the lobby to invite friends or leave.'
   stage=titles.length;p.set(12+data.seat*2,0,30);yaw=0;pitch=.18
   enterWorld();crewBeacon=marker(...data.point)
   flash('First to the gold beacon scores')
  }
  if(old&&old.goal!==data.goal){
   const winner=data.players.find(m=>m.points>(old.players.find(a=>a.seat===m.seat)?.points||0))
   if(winner)flash((winner.seat===data.seat?'You':winner.name)+' scored!')
  }
  crewBeacon.position.set(data.point[0],0,data.point[1])
  refreshPeers(data)
 }catch(e){
  if(seq!==crewSeq)return
  crewLost=true;lobbyNotice(entering?'Could not connect. Check your connection and retry.':'Reconnecting…')
 }finally{
  clearTimeout(limit)
  if(seq===crewSeq){
   crewBusy=false;buttons(false)
   if(crewSession){
    const delay=crewLost?1800:document.hidden?6500:!playing?1050:crewSession.players.length<2?700:moving?85:215
    const start=startQueued;startQueued=false;crewTimer=setTimeout(()=>exchange(start?'start':'sync'),start?0:delay)
   }
  }
 }
}
for(const [id,action] of [['hostRoom','create'],['joinRoom','join'],['launchRoom','start']]){
 $(id).onclick=()=>{unlock();exchange(action)}
}
$('invite').onkeydown=e=>{if(e.key==='Enter')$('joinRoom').click()}

// Render interpolated friends as nonblocking avatars. Traffic stays local.
function refreshPeers(data){
 for(const peer of peers.values())peer.active=false
 for(const m of data.players){
  if(m.seat===data.seat||!m.state)continue
  let peer=peers.get(m.seat)
  if(!peer){
   const g=person(0,0,new T.Color(crewColors[m.seat]).getHex(),'friend',31+m.seat)
   const tag=document.createElement('span')
   tag.className='crewTag';tag.style.color=crewColors[m.seat];document.body.append(tag)
   peer={g,tag,pos:new V(),goal:new V(),cars:new Map()};peers.set(m.seat,peer)
  }
  const [x,y,z,angle,id,health,weapon]=m.state
  peer.active=true;peer.goal.set(x,y,z);peer.angle=angle;peer.weapon=weapon
  if(!peer.ready||peer.pos.distanceTo(peer.goal)>16){peer.pos.copy(peer.goal);peer.ready=true}
  if(peer.model)peer.model.visible=false
  if(id>=0&&vehicles[id]){
   if(!peer.cars.has(id)){
    const ride=vehicles[id].g.clone();S.add(ride);peer.cars.set(id,ride)
   }
   peer.model=peer.cars.get(id)
  }else peer.model=peer.g
  peer.g.userData.hp=health
  if(health>0){peer.g.userData.fall=0;peer.g.rotation.x=0}
  peer.tag.textContent=m.name+' · '+m.points
 }
 for(const peer of peers.values())if(!peer.active){
  peer.model.visible=false;peer.tag.hidden=true;peer.ready=false
 }
}
function crewFrame(dt){
 $('tag').hidden=true
 for(const peer of peers.values()){
  if(!peer.active)continue
  const {model,goal,pos,g,tag}=peer
  const gap=goal.distanceTo(pos),k=1-Math.exp(-dt*11)
  pos.lerp(goal,k);model.position.copy(pos)
  const angle=peer.angle-model.rotation.y
  model.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*k
  if(model===g)pose(g,dt,Math.min(9,gap*11),!!arsenal[peer.weapon]&&!arsenal[peer.weapon].melee)
  model.visible=distance(pos)<85
  const screen=pos.clone();screen.y+=model===g?2.6:3.4;screen.project(C)
  tag.hidden=!!panel||!model.visible||screen.z>1||screen.z< -1
  tag.style.left=(1+screen.x)*50+'%';tag.style.top=(1-screen.y)*50+'%'
 }
}
function crewMap(draw){
 for(const [id,peer] of peers)if(peer.active)draw(peer.pos,crewColors[id],5)
 if(crewBeacon)draw(crewBeacon.position,'#ffcd42',6)
}
function crewHUD(){
 const d=crewSession,me=d.players.find(a=>a.seat===d.seat)
 const text=crewLost?'Reconnecting…':d.players.length+'/4 online · '+me.points+(me.points===1?' pt':' pts')
 const html='<b>'+text+'</b><br>Beacon · '+Math.ceil(distance(crewBeacon.position))+' m'
 if($('info').innerHTML!==html)$('info').innerHTML=html
}
