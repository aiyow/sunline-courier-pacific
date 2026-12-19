// Police, map and pause controls
let wanted=0,coolOff=0,backup=0,waypoint=null,panel='',god=false,unlimited=false,paceBoost=1,jumpBoost=1
const officers=crowd.filter(a=>a.g.userData.role==='police')
function heat(n){
 resetCase();wanted=noHeat?0:clamp(Math.round(n),0,6);coolOff=time+48;backup=0
 if(!wanted)for(const a of officers)a.alarm=0
}
function openSpot(q,r,start=0,skip=null){
 for(let d=start;d<=start+24;d+=1.5)for(let i=0;i<20;i++){
  const x=q.x+d*Math.sin(i*2.4),z=q.z+d*Math.cos(i*2.4)
  if(free(x,z,r)&&clearLane(x,z,r+2)&&rides.every(a=>a===skip||distanceToRide(a,x,z)>r+.2))return new V(x,0,z)
 }
}
function patrolHeat(){
 if(!wanted)return
 updateCase()
 if(!wanted)return
 dispatchCars()
 const available=officers.filter(a=>a.g.userData.hp>0&&!(a.downUntil>time))
 available.sort((a,b)=>distance(a.g.position)-distance(b.g.position))
 const unit=available.slice(0,[0,1,2,3,4,6,10][wanted])
 for(const a of officers)a.dispatched=unit.includes(a)
 for(const a of unit){
  if(!a.g.userData.hp)continue
  if(wanted>=2&&distance(a.g.position)>35&&time>=backup){
   const pos=openSpot(here(),.45,20+rand()*5)
   if(pos){a.g.position.copy(pos);a.nextAttack=time+2.4;backup=time+(wanted===6?1.45:5)}
  }
  a.alarm=time+.4
 }
}
function showPanel(id=''){
 if(panel)$(panel).hidden=true
 panel=id;clearInput()
 if(id)$(id).hidden=false
 if(id==='atlas')drawMap()
 if(id==='settings'||id==='cheats')refreshSettings()
 if(id==='cheats'){
  $('god').checked=god;$('infinite').checked=unlimited;$('stars').value=wanted;$('hour').value=Math.floor(hour)
 }
 if(id==='pause')saveProgress(true)
 if(typeof volume!=='undefined'&&volume)volume.gain.value=0
}
function drawMap(){
 const m=$('cityMap').getContext('2d')
 m.setTransform(300/extent,0,0,300/extent,300,300)
 m.fillStyle='#162330';m.fillRect(-extent,-extent,396,396)
 m.fillStyle='#294054'
 for(let i=-outer;i<=outer;i+=48){m.fillRect(i-4,-extent,8,396);m.fillRect(-extent,i-4,396,8)}
 m.fillStyle='#306956';for(const [x,z] of lawns)m.fillRect(x-16,z-16,32,32)
 m.fillStyle='#597287'
 for(const b of walls)if(!b.gone)m.fillRect(b.min.x,b.min.z,b.max.x-b.min.x,b.max.z-b.min.z)
 m.fillStyle='#eef9ff';m.textAlign='center';m.font='bold 7px Arial'
 for(const [s,x,z] of [['LIGA COURT',20,42],['PIER 04',119,67],['MARKET',-24,-40],['CHAPEL',22,-22],['N ↑',0,-183],['BAYWALK',0,167]])m.fillText(s,x,z)
 function point(q,c,r=3){
  m.fillStyle=c;m.beginPath();m.arc(q.x,q.z,r,0,7);m.fill();m.strokeStyle='#12202a';m.lineWidth=1;m.stroke()
 }
 for(const r of vehicles)point(r.g.position,'#41ded8')
 if(!active&&stage<titles.length)point(mira.position,'#ffd54a',5)
 for(const g of targets)if(g===targets[0]||stage!==6)point(g.position,'#ffd54a',4)
 if(waypoint)point(waypoint,'#ff65ae',5)
 if(crewSession)crewMap(point)
 point(here(),'white',4)
}
$('cityMap').onclick=e=>{
 const b=$('cityMap').getBoundingClientRect()
 let x=(e.clientX-b.left)/b.width,z=(e.clientY-b.top)/b.height
 if(turned)[x,z]=[z,1-x]
 waypoint=new V(396*x-extent,0,396*z-extent)
 drawMap();saveProgress(true)
}
$('map').onclick=()=>showPanel('atlas')
$('pauseBtn').onclick=()=>showPanel('pause')
$('clearPin').onclick=()=>{waypoint=null;drawMap()}
$('god').onchange=e=>god=e.target.checked
$('infinite').onchange=e=>unlimited=e.target.checked
$('stars').onchange=e=>heat(+e.target.value)
$('hour').onchange=e=>hour=+e.target.value
$('pace').onchange=e=>paceBoost=+e.target.value
$('leap').onchange=e=>jumpBoost=+e.target.value
$('cash').onclick=()=>{money+=1000;showPanel();flash('+$1000')}
$('all').onclick=()=>{arsenal.forEach((w,i)=>{owned.add(i);ammo[i]=w.capacity;reserve[i]=2*w.capacity});reloadAt=0;showPanel();wheel()}
$('peace').onclick=()=>{heat(0);showPanel()}
$('warp').onclick=()=>{
 const pos=waypoint&&openSpot(waypoint,driving?current.length*.57:.45,0,driving?current:null)
 showPanel()
 if(!pos)return flash(waypoint?'No room nearby':'Tap the map to set a pin')
 if(driving){stopRide();positionRide(current,pos.x,pos.z,car.rotation.y)}
 else {support=null;p.copy(pos);vy=0}
}
$('rides').innerHTML=rides.map((r,i)=>'<option value="'+i+'">'+r.name+'</option>').join('')
$('spawn').onclick=()=>{
 const r=rides[+$('rides').value]
 if(driving)exit()
 showPanel()
 if(driving)return
 const pos=openSpot(p,r.length*.58,4,r)
 if(!pos)return flash('Move to a wider street')
 positionRide(r,pos.x,pos.z,0);r.integrity=100;r.g.scale.y=1;waypoint=pos;flash(r.name+' at pink pin')
}
