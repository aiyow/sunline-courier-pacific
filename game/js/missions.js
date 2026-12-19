// Keep the original three save indices. Later jobs follow the stolen manifest to Pier 04.
let stage=0,active=false,clock=0,money=0,targets=[],time=0,message='',until=0
const titles=['First light','Lost parcels','Express run','Shadow lane','Market ledger','Court defense','Port relay','Last boat']
const jobs=['Reach the gold beacon','Collect five parcels around the court','Drive to the north beacon','Follow the marked car within 14 m for 4 seconds in a vehicle','Pick up three ledger pages in the market','Stop three Tanso Crew attackers at the court','Drive through the three gates in order','Bring the manifest to your brother at the far pier']
const limits=[90,120,45,105,130,90,85,120]
const spots=[[[10,-9]],[[14,32],[21,35],[23,21],[18,14],[10,11]],[[7,-40]],[],[[-10,-8],[-30,-16],[-20,-32]],[],[[0,48],[48,48],[96,0]],[[141,-5]]]
const here=()=>driving?cp:p
const distance=q=>Math.hypot(q.x-here().x,q.z-here().z)
let tail=0,quarry=null
function flash(s){message=s;until=time+3}
const beaconGeometry=new T.TorusGeometry(1,.07,6,32),goldLight=new T.MeshBasicMaterial({color:0xffdf48})
function marker(x,z,actor){
 const g=group(x,z),ring=new T.Mesh(beaconGeometry,goldLight)
 ring.rotation.x=pi/2;ring.position.y=.15;ring.scale.setScalar(actor?1:stage===1||stage===4?.86:2)
 g.add(ring);g.actor=actor
 if(actor){
  const arrow=new T.Mesh(new T.ConeGeometry(.3,.55,5),goldLight)
  arrow.rotation.z=pi;arrow.position.y=2.7;g.add(arrow)
 }else{
  box(g,0,1,0,.68,.68,.68,0xffaf00);box(g,0,1,0,.16,.7,.7,white)
  if(stage!==1&&stage!==4)g.add(new T.Mesh(new T.CylinderGeometry(1.9,1.9,9,16),new T.MeshBasicMaterial({color:0xffdf37,transparent:true,opacity:.27,depthWrite:false})))
 }
 return g
}
function accept(){
 $('dialog').hidden=true
 if(active||stage>=titles.length)return
 active=true;clock=limits[stage];until=tail=0
 targets=spots[stage].map(([x,z])=>marker(x,z))
 if(stage===3){
  quarry=fleet.filter(a=>!a.police&&!a.wreck&&!a.taken).sort((a,b)=>distance(a.g.position)-distance(b.g.position))[0]||fleet.find(a=>!a.police&&a!==current)||fleet[12]
  quarry.taken=false;reviveTraffic(quarry)
  targets=[marker(quarry.g.position.x,quarry.g.position.z,quarry)]
 }
 if(stage===5){
  targets=crowd.filter(a=>a.g.userData.role==='gang').slice(0,3).map((a,i)=>{
   const x=15+i*4,z=30+i
   a.call=null
   Object.assign(a.g.userData,{hp:90,fall:0});a.g.rotation.x=0;a.g.position.set(x,0,z)
   a.downUntil=0;a.swing=null;a.angryUntil=0;a.alarm=time+clock;a.nextAttack=time+2+i*.36
   return marker(x,z,a)
  })
 }
 sample('accept')
}
function failed(msg){
 for(const g of targets){S.remove(g);if(stage===5){g.actor.alarm=g.actor.angryUntil=0;g.actor.swing=null}}
 targets=[];active=false;quarry=null;flash(msg+' · Return to Mira')
}
function quest(dt){
 if(!active)return
 clock-=dt
 if(clock<=0)return failed('Time up')
 if(stage===3){
  if(quarry.wreck)return failed('Lost the car')
  targets[0].position.copy(quarry.g.position)
  if(driving&&distance(quarry.g.position)<14)tail+=dt
  else tail=Math.max(0,tail-dt*.5)
  if(tail<4)return
  S.remove(targets.pop());quarry=null
 }else{
  targets=targets.filter((g,i)=>{
   g.rotation.y+=dt*2
   if(stage===5){
    g.actor.alarm=time+1;g.position.copy(g.actor.g.position)
    if(g.actor.g.userData.hp>0)return true
   }else{
    if(stage===6){g.visible=i===0;if(i)return true}
    if((stage===2||stage===6)&&!driving)return true
    if(distance(g.position)>(stage===1||stage===4?1.7:3.6))return true
   }
   S.remove(g);sample('pickup');return false
  })
 }
 if(!targets.length){
  const reward=100*++stage
  money+=reward;active=false;clearInput();sample('reward')
  $('payout').textContent=titles[stage-1]+'   •   +$'+reward
  const gift=[null,3,0,1,4,5,7,6][stage]
  if(gift!=null&&(!owned.has(gift)||arsenal[gift].capacity)){
   grantAmmo(gift,2)
   $('payout').textContent+='  + '+arsenal[gift].title
  }
  $('after').textContent=stage===8?'Your brother is safe. The harbor is yours to explore.':'Return to Mira at Liga Court for your next job.'
  showPanel('complete');saveProgress(true)
 }
}
function actionName(){
 if(driving)return 'Exit'
 if(distance(mira.position)<3&&!active&&stage<titles.length)return 'Talk'
 const ride=nearby();return ride?(ride.integrity?'Enter':'Repair'):localContact()?'Greet':''
}
function action(){
 if(!$('dialog').hidden)return accept()
 switch(actionName()){
 case 'Greet':greet();break
 case 'Exit':exit();break
 case 'Repair':case 'Enter':mount(nearby());break
 case 'Talk':
  clearInput();$('line').textContent=titles[stage]+' — '+jobs[stage]+' in '+limits[stage]+' seconds. Earn $'+100*(stage+1)+'.'
  $('dialog').hidden=false
 }
}
