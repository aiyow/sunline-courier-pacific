// Input. Each pointer owns its control until release or cancellation.
let sprintOn=false
let touch=navigator.maxTouchPoints>0,keys={},jx=0,jf=0,running=false,playing=false
const pointers=new Map()
$('mobile').hidden=!touch
$('guide').innerHTML=touch?'Tap Sprint to toggle · Brake to stop · Hold Drift while turning<br>Center prompt to talk or drive · View changes camera<br>Tap weapon for loadout · Aim for zoom · Drag Fire':
'WASD move / drive · Drag to look · Shift toggles sprint<br>Space jump / brake · X drift · E interact · V camera<br>Tab loadout · F fire · G aim · R reload · H horn · M map · Esc pause'
function setSprint(on){
 running=on
 if(!driving)sprintOn=on
 $('run').classList.toggle('sprinting',on&&!driving)
 $('run').setAttribute('aria-pressed',String(on))
}
function clearInput(){
 if(typeof skidVolume!=='undefined'&&skidVolume){skidVolume.gain.cancelScheduledValues(0);skidVolume.gain.value=0}
 driftHeld=brake=aiming=trigger=pending=false;pointers.clear();keys={};jx=jf=0;setSprint(!driving&&sprintOn);$('knob').style.transform=''
}
function press(k){
 if(cinematic&&["Space","Escape","Enter"].includes(k)){finishIntro();return}
 if(!playing)return
 if(panel==='defeat')return
 if(panel){
  if(k==='Escape'||(k==='KeyM'&&panel==='atlas')||k==='Enter'&&panel==='complete')showPanel()
  return
 }
 if($('dialog').hidden&&$('inventory').hidden){
  if(k==='Escape'||k==='KeyP')return showPanel('pause')
  if(k==='KeyM')return showPanel('atlas')
 }
 if(!$('inventory').hidden){
  if(['Escape','Tab','KeyQ'].includes(k))wheel()
  else if(/^Digit[1-8]$/.test(k))equip([2,3,0,1,4,5,6,7][Number(k[5])-1])
  return
 }
 if(k==='Space'&&driving)brakeUntil=time+.16
 if(!driving&&(k==='ShiftLeft'||k==='ShiftRight')&&$('dialog').hidden)setSprint(!running)
 if(k==='KeyE')action()
 if(k==='Escape')$('dialog').hidden=true
 if(!$('dialog').hidden)return
 if(k==='Tab')wheel()
 if(k==='KeyQ'&&!driving){let i=slot;do{i=(i+1)%8}while(!owned.has(i));equip(i)}
 if(k==='KeyG'&&!driving&&!arsenal[slot].melee)aiming=!aiming
 if(k==='KeyR')reload()
 if(k==='KeyH'&&driving)effect('horn')
 if(k==='KeyF')pull()
 if(k==='KeyV'){first=!first;pitch=clamp(pitch,-.14,1);sample('click')}
 if(k==='Space'&&!driving&&(!p.y||support)&&!vy){support=null;vy=11.7*jumpBoost;sample('jump')}
}
onkeydown=e=>{
 if(!$('lobby').hidden){if(e.code==='Escape')$('backRoom').click();return}
 if(e.code==='Space'||(playing&&e.code==='Tab'))e.preventDefault()
 keys[e.code]=1;if(!e.repeat)press(e.code)
}
onkeyup=e=>{delete keys[e.code];if(e.code==='KeyF')trigger=false}
function drag(e){
 const a=pointers.get(e.pointerId);if(!a)return
 let x=e.clientX-a.x,y=e.clientY-a.y
 if(turned)[x,y]=[y,-x]
 if(a.id==='stick'){
  const range=Math.min(44,$("stick").clientWidth*.34),s=Math.max(range,Math.hypot(x,y))
  jx=x/s;jf=-y/s;$('knob').style.transform='translate('+jx*range+'px,'+(-jf*range)+'px)'
 }else if(a.id==='view'||a.id==='fire'){
  const sensitivity=(aiming?.0026:.005)*preferences.look; yaw-=x*sensitivity;pitch=clamp(pitch+y*sensitivity,first?-1.25:-.31,first?1.25:1)
  lookDelay=1.1;a.x=e.clientX;a.y=e.clientY
 }
}
onpointerdown=e=>{
 unlock()
 if(e.target.closest('button'))sample('click')
 if(panel||!playing||!$('dialog').hidden||!$('inventory').hidden)return
 let el=e.target.closest('#stick,button,canvas')
 if(!el)return
 const id=el.id
 if(id==='view'&&e.pointerType==='touch'&&(turned?e.clientY<innerHeight*.4:e.clientX<innerWidth*.4))return
 if(['stick','view','run','fire'].includes(id)){
  if([...pointers.values()].some(a=>a.id===id))return
  el.setPointerCapture(e.pointerId)
  const rect=el.getBoundingClientRect()
  pointers.set(e.pointerId,id==='stick'?{id,x:rect.left+rect.width/2,y:rect.top+rect.height/2}:{id,x:e.clientX,y:e.clientY})
  if(id==='run')setSprint(driving||!running)
  if(id==='fire')pull()
  drag(e)
 }
 if(id==='gear')wheel()
 if(id==='aim')press('KeyG')
 if(id==='reload')reload()
 if(id==='horn')press('KeyH')
 if(id==='act')press('KeyE')
 if(id==='drift'&&driving){
  driftHeld=true;el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{id})
 }
 if(id==='jump'){if(driving){brakeUntil=time+.16;brake=true;el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{id})}else press('Space')}
 if(id==='cam')press('KeyV')
}
onpointermove=drag
onpointerup=onpointercancel=e=>{
 const a=pointers.get(e.pointerId);if(!a)return
 if(a.id==='stick'){jx=jf=0;$('knob').style.transform=''}
 if(a.id==='run'&&driving)setSprint(false)
 if(a.id==='jump')brake=false
 if(a.id==='drift')driftHeld=false
 if(a.id==='fire')trigger=false
 pointers.delete(e.pointerId)
}
oncontextmenu=e=>e.preventDefault()
$('yes').onclick=accept;$('no').onclick=()=>$('dialog').hidden=true
// Build the touch glyphs only once. Label updates preserve the SVG nodes.
const glyphs={
 aim:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 12h.1',
 fire:'M13 2 4 14h7l-1 8 10-13h-8z',
 drift:'M3 13l3-7 11-3 4 7-15 5zM6 9l11-3M5 18q6-3 10-1t6-1M4 22q6-3 10-1t6-1',
 jump:'M5 10l7-7 7 7M12 4v13M5 21h14',
 run:'M16 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M4 10l4-3 5 1 3 4h4M13 8l-4 6 6 2 1 6M9 14l-3 5H2',
 reload:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 horn:'M3 9h5l8-5v16l-8-5H3zM20 8q4 4 0 8',
 cam:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
}
for(const [id,path] of Object.entries(glyphs)){
 const el=$(id)
 el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg><span>'+el.textContent+'</span>'
}
function labelButton(id,value){
 const el=$(id).querySelector('span')
 if(el.textContent!==value)el.textContent=value
}
