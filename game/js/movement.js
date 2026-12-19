const player=person(7,23,0xa52826,'player'),p=player.position
let yaw=-.19,pitch=.12,first=false,driving=false,vy=0,step=0,speed=0
function free(x,z,r){
 return Math.max(Math.abs(x),Math.abs(z))<=extent-1-r&&!near(x,z).some(({min:a,max:b})=>
 (a.y<1.95&&x>a.x-r&&x<b.x+r&&z>a.z-r&&z<b.z+r))
}
function move(q,x,z,r){
 const ok=(X,Z)=>free(X,Z,r)&&canStand(X,Z,q===p?q.y:0,q===p?.39:.31)
 if(ok(q.x+x,q.z))q.x+=x
 if(ok(q.x,q.z+z))q.z+=z
}
function foot(x,f,dt){
 const v=(running?10:5)*dt*paceBoost
 const prev=p.y
 p.y=Math.max(0,p.y+(vy-=22*dt)*dt)
 if(support&&vy<=0)p.y=roofHeight(support)
 move(p,(x*Math.cos(yaw)-f*Math.sin(yaw))*v,(-f*Math.cos(yaw)-x*Math.sin(yaw))*v,.43)
 const top=atRoof(p.x,p.z,.12)
 support=null
 if(top&&vy<=0&&prev>=roofHeight(top)-.03&&p.y<=roofHeight(top)+.02){
  support=top;p.y=roofHeight(top);vy=0
 }
 if(!p.y)vy=0
 let old=step
 if(Math.hypot(x,f)>.06){
  player.rotation.y=yaw+Math.atan2(-x,f)
  step+=Math.hypot(x,f)*v*1.95
 }else step=0
 if((!p.y||support)&&step&&Math.floor(old/Math.PI)!==Math.floor(step/Math.PI))sample('step')
 player.children[0].position.y=support?.035:.07-p.y;pose(player,dt,Math.hypot(x,f)*v/Math.max(.001,dt),!arsenal[slot].melee)
}
