// Game loop
let elapsed=0,last=performance.now()
function frame(now){
 elapsed=document.hidden?0:Math.max(0,(now-last)/1000)
 const span=Math.min(.12,elapsed),steps=Math.max(1,Math.ceil(span/(driving?.01667:.033))),dt=span/steps;last=now
 const live=playing&&!panel&&$('inventory').hidden&&$('dialog').hidden&&!document.hidden
 if(live){
  time+=span;seconds+=span
  let x=jx+(keys.KeyD||0)-(keys.KeyA||0),f=jf+(keys.KeyW||0)-(keys.KeyS||0)
  const k=Math.max(1,Math.hypot(x,f))
  for(let i=0;i<steps;i++){
  if(panel)break
  rememberCars()
  if(driving)drive(clamp(x,-1,1),clamp(f,-1,1),dt);else foot(x/k,f/k,dt)
  traffic(dt);wander(dt);vehicleContacts(dt);separatePeople()
  }
  if(!panel){updateTracks();rescueTick(span);patrolHeat();effects(span);updateMarks()}
  if(!panel){quest(span);ui();if(!panel)mix()}
 }
 if(cinematic){
  for(let i=0;i<steps;i++){traffic(dt);wander(dt)}
  film(span)
 }else if(panel==='defeat')deathScene(span)
 else camera(dt)
 if(live&&!panel){rider();combat(span)}
 if(crewSession&&playing)crewFrame(span)
 saveProgress()
 visibility();drawRubble();if(accelerated)drawCrowd();daylight(live?span:0)
 sky.position.copy(C.position)
 R.render(S,C)
 requestAnimationFrame(frame)
}
try{frame(last)}catch(e){fail(e)}
