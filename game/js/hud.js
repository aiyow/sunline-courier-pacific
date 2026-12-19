// UI and north-up minimap
const ctx=$('map').getContext('2d')
function ui(){
 const m=ctx
 m.setTransform(1,0,0,1,0,0)
 m.fillStyle='#283448';m.fillRect(0,0,200,200)
 const q=here(),scale=.98
 m.setTransform(scale,0,0,scale,100-q.x*scale,100-q.z*scale)
 m.fillStyle='#706860';m.fillRect(-extent,-extent,396,396)
 m.fillStyle='#273347'
 for(let r=-outer;r<=outer;r+=48){m.fillRect(r-4.5,-extent,9,396);m.fillRect(-extent,r-4.5,396,9)}
 m.fillStyle='#30877a';m.fillRect(9.5,10,15,28)
 for(const [x,z] of lawns)m.fillRect(x-16,z-16,32,32)
 m.fillStyle='#b2a99b'
 for(const {min:a,max:b} of walls)if(!b.gone&&b.x-a.x>2)m.fillRect(a.x,a.z,b.x-a.x,b.z-a.z)
 function dot(v,c,r){
  const x=v.x-q.x,z=v.z-q.z,k=Math.min(1,91/Math.max(.01,Math.hypot(x,z)))
  if(k<1&&r<5)return
  m.fillStyle=c;m.beginPath();m.arc(q.x+k*x,q.z+k*z,r,0,7);m.fill()
 }
 if(waypoint)dot(waypoint,"#ff65ae",6)
 if(wanted)for(const a of officers)if(a.dispatched&&a.g.userData.hp)dot(a.g.position,"#619bff",4)
 for(const a of fleet)if(!a.wreck)dot(a.g.position,a.police&&a.engaged?'#438fff':a.taken?"#00ffff":"#c3d1dc",a.police&&a.engaged?5:a.taken?4:2)
 for(const unit of units)if(unit.call)dot(unit.g.position,"#f3ffff",3.5)
 for(const item of drops)dot(item.g.position,"#62ffdb",3)
 if(!driving&&!arsenal[slot].melee)for(const a of bots)if(time>=a.back)dot(a.g.position,"#ff5c40",2.6)
 for(const r of rides)dot(r.g.position,"#00ffff",r===current?5:3.6)
 for(let g of active?(stage===6?targets.slice(0,1):targets):stage<titles.length?[mira]:[])dot(g.position,'#ffdf33',5)
 if(crewSession)crewMap(dot)
 m.save();m.translate(q.x,q.z);m.rotate(-yaw)
 m.fillStyle='white';m.beginPath();m.moveTo(0,-9);m.lineTo(6,6);m.lineTo(-6,6);m.closePath();m.stroke();m.fill();m.restore()
 const place=Math.max(Math.abs(q.x),Math.abs(q.z))>149?"Baywalk":q.x>98?'Pier 04':Math.abs(q.x)>45||Math.abs(q.z)>45?'Eskinita':q.x>5?(q.z>0?'Liga Court':'Kapilya'):q.x< -5?(q.z<0?'Palengke':'Purok 17'):'Calle Silangan'
 const mins=Math.floor(hour*60)
 $('area').textContent=place+'  ·  '+String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')
 const act=actionName(),ride=driving?current:nearby()
 $("transport").hidden=!driving
 if(driving)$("transport").textContent=ride.name+"  ·  "+ride.integrity+"%"
 $('speed').hidden=!driving
 $('drift').hidden=!driving
 $('drift').classList.toggle('picked',driving&&!!(driftHeld||keys.KeyX))
 if(driving){
  const v=current.body.velocity
  $('speed').textContent=(sliding?'DRIFT  ':'')+Math.round(Math.hypot(v.x,v.z)*3.6)+' km/h'
  $('speed').style.color=sliding?'#ffcd58':''
 }
 labelButton('jump',driving?'Brake':'Jump')
 labelButton('run',driving?'Boost':running?'Sprint ON':'Sprint')
 const prompt=act+(ride&&act!=='Talk'?' '+ride.name:act==='Talk'?' to Mira':'')
 $('act').hidden=!act
 $('act').textContent=prompt
 $('note').hidden=time>=until&&(!act||touch)
 $('note').textContent=time<until?message:'E  ·  '+prompt
 if(crewSession){crewHUD();return}
 const target=active?targets[0]:mira
 const labels=['Beacon','Parcels '+(5-targets.length)+'/5',driving?'Deliver':'Get a ride',driving?'Tail '+tail.toFixed(1)+'/4s':'Get a ride','Pages '+(3-targets.length)+'/3','Crew '+(3-targets.length)+'/3',driving?'Gate '+(4-targets.length)+'/3':'Get a ride','Pier 04']
 const status=stage===titles.length?'All jobs complete':(active?labels[stage]+' · '+Math.ceil(clock)+'s':'Talk to Mira')+' · '+Math.ceil(distance(target.position))+' m'
 const html='<b>$'+money+' &nbsp; / &nbsp; '+(titles[stage]||'Free roam')+'</b><br>'+status
 if($('info').innerHTML!==html)$('info').innerHTML=html
 $('tag').querySelector('b').hidden=active||stage===titles.length
}
