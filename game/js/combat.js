// Stable save slots: original pistol, automatic and holstered weapon retain indices.
const arsenal=[
 {title:'Pistol',capacity:10,delay:.33,power:38,range:43,kick:.047,color:0xe6b54d},
 {title:'SMG',capacity:24,delay:.092,power:21,range:35,kick:.028,color:0x35cfc1},
 {title:'Fists',melee:true,capacity:0,delay:.37,power:26,range:1.85,color:0xffc472},
 {title:'Bat',melee:true,capacity:0,delay:.58,power:52,range:2.6,color:0xd29c5f},
 {title:'Shotgun',capacity:6,delay:.84,power:98,range:20,kick:.114,color:0xde5737},
 {title:'Rifle',capacity:20,delay:.195,power:56,range:78,kick:.061,color:0x94af79},
 {title:'RPG',capacity:1,delay:1.1,power:0,range:94,kick:.128,color:0xff9328},
 {title:'Grenade',capacity:4,delay:.82,power:0,range:23,kick:.012,color:0x99b364}
]
let hook=-1
const owned=new Set([2])
let guardUntil=0,slot=2,trigger=false,pending=false,nextShot=0,reloadAt=0,hits=0,aiming=false,recoil=0
let hp=100,armor=50,lastHit=-10,meleeStart=-10
const ammo=arsenal.map(()=>0),reserve=arsenal.map(()=>0),bots=[]
// Pickups grant one magazine. Top up the active magazine first, then store spare rounds.
function grantAmmo(i,magazines=1){
 const max=arsenal[i].capacity,rounds=max*magazines
 const load=Math.min(max-ammo[i],rounds)
 owned.add(i);ammo[i]+=load;reserve[i]+=rounds-load
 if(slot===i)reloadAt=0
}
function ammoLabel(i){return unlimited?'∞':ammo[i]+' / '+reserve[i]}
for(const [x,z] of [[7.2,11],[-24,0],[-48,19],[29,8],[11,42],[29,16],[9,-24],[-40,-32],[-32,45],[48,24],[0,-70],[-48,14]]){
 const g=group(x,z)
 oval(g,0,0,0,1.13,.73,.83,0x31263b)
 oval(g,0,0,0,.77,.57,.91,0xff401d)
 for(let s of [-1,1]){
  box(g,s*.61,0,0,.55,.12,.22,0xffad21)
  tube(g,s*.82,.14,0,.58,.085,.58,0x23203a)
 }
 merge(g);bots.push({g,x,z,hp:2,back:0})
}
const weapons=arsenal.map((spec,i)=>{
 const g=group(0,0),length=[.38,.61,.24,.88,.96,1.04,1.37,.2][i]
 if(i===6){
  tube(g,0,0,0,.19,1.33,.19,0x50633b).rotation.x=pi/2
  for(const z of [-.46,.42,.65])tube(g,0,0,z,.24,.084,.24,ink).rotation.x=pi/2
  tube(g,0,0,-.74,.21,.38,.21,0xbc8438,.12).rotation.x=-pi/2
  box(g,0,-.14,.09,.09,.21,.12,ink)
 }else if(i===7){
  oval(g,0,0,0,.17,.22,.17,0x6b823d)
  box(g,0,.114,.025,.08,.07,.15,ink)
 }else if(i===2){
  oval(g,0,0,0,.165,.16,.19,0xb47446)
 }else if(i===3){
  tube(g,0,0,-.22,.063,.93,.063,0xd69e5e,1.94).rotation.x=-pi/2
  tube(g,0,0,.15,.074,.26,.074,ink).rotation.x=pi/2
 }else{
  box(g,0,0,0,.118,.14,length*.72,0x212338)
  box(g,0,.065,.01,.12,.038,length*.62,spec.color)
  box(g,0,-.124,.09,.096,.24,.112,0x302532).rotation.x=-.22
  tube(g,0,0,-length*.38,.078,length*.35,.078,0x111620).rotation.x=pi/2
  if(i===1||i===5)box(g,0,-.13,-.092,.094,.245,.111,0x181827).rotation.x=.14
  if(i===5)tube(g,0,.139,0,.109,.27,.109,glass).rotation.x=pi/2
  if(i===4)box(g,0,-.059,-.24,.14,.117,.25,0xa46337)
  if(i>3)box(g,0,-.06,.4,.128,.196,.28,0x593d37)
 }
 finishGun(g,i);merge(g);g.visible=false;g.userData.length=length;return g
})
// A small reusable effect pool avoids generating geometry for every shot.
function luminous(size,color){
 const o=new T.Mesh(rock,new T.MeshBasicMaterial({color}));o.scale.setScalar(size)
 o.visible=false;S.add(o);return o
}
const muzzle=luminous(.22,0xffed7c),tracer=luminous(.01,0xffdc63)
let streakEnd=-1
function hitPlayer(amount){
 if(panel||god||time-lastHit<.32)return
 lastHit=time;effect('hit')
 const shield=Math.min(armor,amount);armor-=shield;hp=Math.max(0,hp-amount+shield)
 if(hp===0)defeat()
}
function equip(i){
 if(!owned.has(i))return
 guardUntil=0;slot=i;trigger=pending=aiming=false;reloadAt=0;meleeStart=-10
 $('inventory').hidden=true;clearInput();sample('click')
 if(!ammo[i])reload()
}
function wheel(){
 if(!playing||driving||!$('dialog').hidden)return
 clearInput()
 $('inventory').hidden=!$('inventory').hidden
 if(!$('inventory').hidden){
  $('selectedName').textContent=arsenal[slot].title
  $('availableCount').textContent=owned.size+' / 8 ready'
  arsenal.forEach((w,i)=>{
   const button=$('item'+i)
   button.classList.toggle('picked',slot===i)
   button.disabled=!owned.has(i)
   button.querySelector('small').textContent=button.disabled?'Locked':w.melee?'Melee':ammoLabel(i)
  })
 }
}
function reload(){
 const w=arsenal[slot]
 if(driving||w.melee||reloadAt||ammo[slot]===w.capacity||!reserve[slot]||unlimited)return
 reloadAt=time+(slot===4?1.55:1.02);effect('reload')
}
function pull(){if(playing&&!driving&&$('dialog').hidden&&$('inventory').hidden)trigger=pending=true}
function damage(a,n,cause='melee'){
 if(a.x!==undefined){
  a.hp-=n/18
  if(a.hp<=0){a.back=time+7;a.hp=2;a.g.visible=false;hits++;sample('pickup')}
  return
 }
 const state=a.g.userData
 if(state.hp<=0||n<=0)return
 state.hp=Math.max(0,state.hp-n);state.hit=1
 provoke(a)
 if(!state.hp)casualty(a,cause,true)
}
function combat(dt){
 const w=arsenal[slot],ready=!driving
 recoil*=Math.exp(-10*dt)
 $('gear').hidden=$('fire').hidden=driving;$('score').hidden=driving&&!wanted
 $('aim').hidden=$('reload').hidden=driving||w.melee
 $('horn').hidden=!driving
 $('reticle').hidden=driving
 $('score').textContent=wanted?'★'.repeat(wanted)+'☆'.repeat(6-wanted):'DRONES  '+hits
 $('gear').textContent='◉  '+w.title+(w.melee?'':reloadAt?'   Reloading':'   '+ammoLabel(slot))
 labelButton('fire',w.melee?'Strike':slot===7?'Throw':'Fire')
 $('aim').classList.toggle('picked',aiming)
 $('health').textContent='♥ '+Math.ceil(hp)+'   ◆ '+Math.ceil(armor)
 $('hurt').hidden=time-lastHit>.22
 if(time-lastHit>8)hp=Math.min(100,hp+4*dt)
 weapons.forEach((g,i)=>g.visible=ready&&slot===i&&(i!==2||(!player.visible&&time<guardUntil)))
 tracer.visible=muzzle.visible=time<streakEnd&&!driving
 const dir=C.getWorldDirection(new V()),origin=C.position
 let end=sight(origin,dir,w.range+(player.visible?boom:0)),target=null,impact=null,best=Infinity
 for(const a of fleet){
  if(a.wreck)continue
  const q=a.g.position
  const b=new T.Box3(new V(q.x-1.2,0,q.z-1.2),new V(q.x+1.2,1.65,q.z+1.2))
  if(ray.intersectBox(b,hit))end=Math.min(end,origin.distanceTo(hit))
 }
 const shoulder=p.clone();shoulder.y+=1.4
 for(const a of [...bots,...crowd,...responders]){
  const bot=a.x!==undefined,g=a.g
  if(bot){
   g.visible=time>=a.back
   g.position.set(a.x+Math.sin(time*.86+a.z)*1.25,1.95+.28*Math.sin(time*2+a.x),a.z)
   g.rotation.y=time*.82
  }
  if(!ready||!g.visible||g.userData.hp===0)continue
  const loc=g.position.clone();if(!bot)loc.y+=1.22
  const delta=loc.clone().sub(shoulder),range=delta.length()
  if(range>w.range||delta.dot(dir)<-.06)continue
  const off=loc.clone().sub(origin),dist=off.length(),cos=off.normalize().dot(dir)
  const cone=w.melee?.48:(preferences.assist?.078:.021)+(bot?.52:.39)/Math.max(1,dist)+(slot===4?.055:0)
  if(cos<Math.cos(cone)||dist>end+.14||sight(shoulder,delta.normalize(),range)<range-.03)continue
  const score=(1-cos)*80+dist*.002
  if(score<best){best=score;target=a;impact=loc}
 }
 $('reticle').classList.toggle('lock',!!target)
 if(!ready){trigger=pending=false;return}
 const gun=weapons[slot],right=new V(1,0,0).applyQuaternion(C.quaternion)
 const phase=(time-meleeStart)/w.delay
 const swing=w.melee&&phase>=0&&phase<1?Math.sin(pi*phase):0
 gun.quaternion.copy(C.quaternion)
 if(slot===2&&time<guardUntil){
  player.body.rotation.y=hook*(swing*.96-.22)
  for(const {arm,s} of player.arms){
   const attack=s===hook
   arm.rotation.set(attack?.74+swing*.92:1.03,attack?s*(swing*.97-.62):s*.21,s*(attack?.76:.22))
   arm.elbow.rotation.x=attack?1.23-.53*swing:1.32
  }
 }
 if(!player.visible){
  if(slot===2){
   gun.position.copy(origin).add(new V(hook*(.25-.34*swing),-.19+.17*swing,-.4-.39*swing).applyQuaternion(C.quaternion))
  }else gun.position.copy(origin).add(new V(aiming?.105:.216,-.188,-.55-swing*.3).applyQuaternion(C.quaternion))
 }else{
  if(!w.melee||swing||trigger)player.rotation.y=yaw
  if(slot!==2) player.body.rotation.y=0
  const arm=player.arms.find(a=>a.s===1).arm
  if(slot===3){
   const elbow=arm.elbow
   arm.rotation.set(.35+swing*1.27,0,.14)
   elbow.rotation.x=.58-.36*swing
   elbow.localToWorld(gun.position.set(0,-.32,0))
   gun.rotation.set(.98-swing*1.2,yaw,.2,'YXZ')
  }else{
   if(slot!==2)arm.rotation.set(pi/2-pitch-.16+recoil,0,0)
   arm.elbow.localToWorld(gun.position.set(0,-.33,0))
   if(slot!==7)gun.position.addScaledVector(dir,.095).addScaledVector(new V(0,1,0).applyQuaternion(C.quaternion),.12)
  }
 }
 if(reloadAt&&time>=reloadAt){
  const load=Math.min(w.capacity-ammo[slot],reserve[slot])
  ammo[slot]+=load;reserve[slot]-=load;reloadAt=0;sample('click')
 }
 if(reloadAt)gun.rotateX(-.58)
 if(!w.melee&&!ammo[slot])reload()
 if(!w.melee&&!unlimited&&!ammo[slot]&&!reserve[slot]){
  if(pending)flash('Out of ammo · Pick up another '+w.title)
  pending=false;return
 }
 if((trigger||pending||keys.KeyF)&&!reloadAt&&time>=nextShot){
  nextShot=time+w.delay;pending=false
  effect(w.title);player.userData.kick=1
  const surface=cast(origin,dir,w.range+(player.visible?boom:0))
  if(impact&&origin.distanceTo(impact)>surface.len+.15)target=null
  let dest=target?impact:surface.q
  const path=dest.clone().sub(shoulder),reach=path.length()
  const blocked=cast(shoulder,path.normalize(),reach)
  if(blocked.unit&&blocked.len<reach-.05){target=null;dest=blocked.q;surface.unit=blocked.unit}
  if(w.melee){
   meleeStart=time
   if(slot===2){hook=-hook;guardUntil=time+5}
  }else{
   if(!unlimited)ammo[slot]--
   recoil=Math.min(.15,recoil+w.kick)
   const start=gun.position.clone().addScaledVector(dir,gun.userData.length*.55)
   if(slot>=6)launch(shoulder,dest,slot===7)
   else{
    muzzle.position.copy(start);muzzle.visible=true
    tracer.position.copy(start).lerp(dest,.5);tracer.scale.set(.029,.029,start.distanceTo(dest))
    tracer.lookAt(dest);tracer.material.color.setHex(w.color)
    tracer.visible=true;streakEnd=time+.066
   }
  }
  if(slot<6){
   if(target){
    damage(target,w.power,w.melee?'melee':'gun')
    burst(dest,target.g.userData.role?'red':'spark')
   }else if(!w.melee&&(surface.unit||dest.y<.05)){
    burst(dest,'spark',17);harmObject(surface.unit,w.power,dest)
   }
  }
  if(!w.melee)for(const a of crowd){
   if(a.g.position.distanceTo(p)<12||a.g.position.distanceTo(dest)<6){
    if(!(a.alarm>time))a.nextAttack=time+1.2
    a.alarm=Math.max(a.alarm||0,time+5)
   }
  }
 }
 if(tracer.visible)gun.position.addScaledVector(dir,-.05)
}
// Inline silhouettes keep the inventory readable in short landscape viewports.
const silhouettes=[
 'M5 8H53V18H32L29 23H20L23 35H10L7 18H5ZM22 18V21H27L29 18Z',
 'M2 11H40V8H48V12H59V17H42L44 32H34L31 19H23L19 30H11L14 18H2Z',
 'M16 18V9Q20 4 24 9V5Q28 1 32 5V6Q36 2 40 7V10Q45 6 48 12V23L40 35H23L12 22Q10 14 16 18Z',
 'M8 30L13 34L22 26L53 13Q60 8 54 4Q52 2 45 5L18 23Z',
 'M2 18L17 12H59V16H43V21H32V17H23L19 24L16 22L17 18L2 28Z',
 'M1 10H19V8H26V5H38V8H33V10H48V13H61V16H42L38 20H31L35 31L28 33L24 20H19L15 29L10 27L14 18L1 22Z',
 'M2 10L13 14H44L51 10L63 18L51 25L44 21H33V32H26V21H13L2 25Z',
 'M24 11V5H42L50 17H44L39 10H36V13C54 26 32 45 19 30Q12 19 24 11Z'
]
;[2,3,0,1,4,5,6,7].forEach((i,k)=>{
 const btn=document.createElement('button')
 btn.id='item'+i
 const angle=k*pi/4
 btn.style.left=(50+34*Math.sin(angle))+'%'
 btn.style.top=(50-34*Math.cos(angle))+'%'
 btn.innerHTML='<svg viewBox="0 0 64 38" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+silhouettes[i]+'"/></svg><strong>'+arsenal[i].title+'</strong><small></small>'
 btn.onclick=()=>equip(i)
 $('choices').appendChild(btn)
})
$('closeWheel').onclick=wheel
