// Three live shots, ending behind the player. Missions start after the scene.
let cinematic=false,filmTime=0
function enterWorld(){
 clearInput();playing=true;cinematic=false
 $('intro').hidden=$('movie').hidden=true;$('hud').hidden=false
 last=performance.now();saveProgress(true)
}
function finishIntro(){
 if(!cinematic)return
 p.set(7,0,23);walk(player,0);player.rotation.y=0;yaw=-.52;pitch=.085
 enterWorld()
}
function startFilm(){
 unlock();sample('welcome');$('intro').hidden=$('confirm').hidden=true
 $('movie').hidden=false;cinematic=true;filmTime=0;last=performance.now()
}
function film(dt){
 filmTime+=dt
 const t=filmTime
 if(t>=9){finishIntro();camera(0);return}
 const ease=v=>v*v*(3-2*v)
 p.set(7,0,23);player.rotation.y=0
 if(t<3){
  C.position.set(1.2,11-2.45*t,44-4*t);C.lookAt(2,1,12)
  $('sceneTitle').textContent='TONDO  /  MANILA'
  $('caption').textContent='Mira  /  Your brother went missing on a delivery at Pier 04.'
 }else if(t<6){
  const u=ease((t-3)/3)
  C.position.set(12-u*2,1.15+u*.6,33.4+u*1.2);C.lookAt(cp.x,.9,31)
  $('sceneTitle').textContent=''
  $('caption').textContent='Mira  /  The blue coupe is yours. Watch the traffic.'
 }else{
  const u=ease((t-6)/3)
  C.position.set(9.7-2.4*u,1.72+.44*u,20.9+6.6*u);C.lookAt(11,1.55,18)
  $('caption').textContent='Mira  /  The Tanso Crew left his bag at the court. Meet me there.'
 }
 C.updateMatrixWorld()
}
$('start').onclick=()=>{
 if(!saved){startFilm();return}
 unlock();sample('welcome');restore(saved);enterWorld()
}
$('skip').onclick=finishIntro
$('fresh').onclick=()=>$('confirm').hidden=false
$('cancel').onclick=()=>$('confirm').hidden=true
$('reset').onclick=()=>{saved=null;startFilm()}
