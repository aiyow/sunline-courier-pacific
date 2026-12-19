// Short-lived, code-only rooms. Never expose session tokens to other clients.
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const error=(message,status=400)=>reply({error:message},status)
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function roomCode(){
 return Array.from(crypto.getRandomValues(new Uint8Array(7)),b=>alphabet[b%32]).join('')
}
const goals=[[17,23],[7,-19],[-23,-6],[-6,27],[30,6],[48,-12],[25,-48],[0,0]]
async function lobby(request,db){
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return error('Use a JSON request.')
 if(request.headers.get('sec-fetch-site')==='cross-site')return error('Open the game to join.',403)
 const raw=await request.text()
 if(raw.length>1024)return error('Invalid request.')
 const body=JSON.parse(raw)
 let {action,code,token,state,name}=body
 const now=Date.now(),cut=now-90000,expires=now-14400000
 const sql=(s,...v)=>db.prepare(s).bind(...v)
 const entering=action==='create'||action==='join'
 if(entering){
  name=typeof name==='string'?name.trim().replace(/[^a-zA-Z0-9 _-]/g,'').slice(0,14):''
  if(!name)return error('Enter a nickname using letters or numbers.')
  token=crypto.randomUUID()
 }
 if(action==='create'){
  code=roomCode()
  await db.batch([
   sql('DELETE FROM rooms WHERE created<?',expires),
   sql('INSERT INTO rooms(code,created) VALUES(?,?)',code,now),
   sql('INSERT INTO members(code,token,seat,nickname,seen) VALUES(?,?,0,?,?)',code,token,name,now)
  ])
 }
 if(typeof code!=='string'||!/^[A-Z2-9]{7}$/.test(code))return error('Enter a seven-character code.')
 if(typeof token!=='string'||token.length!==36)return error('Join again.',403)
 if(action==='leave'){
  await db.batch([sql('DELETE FROM rooms WHERE code=? AND EXISTS(SELECT 1 FROM members WHERE code=? AND token=? AND seat=0)',code,code,token),
   sql('DELETE FROM members WHERE code=? AND token=?',code,token)])
  return reply({left:true})
 }
 const ops=[]
 if(action==='join'){
  ops.push(sql('DELETE FROM members WHERE code=? AND seat>0 AND seen<?',code,cut))
  ops.push(sql(`INSERT INTO members(code,token,seat,nickname,seen)
   SELECT ?,?,n,?,? FROM (SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3)
   WHERE EXISTS(SELECT 1 FROM members WHERE code=? AND seat=0 AND seen>=?)
   AND NOT EXISTS(SELECT 1 FROM members WHERE code=? AND seat=n) ORDER BY n LIMIT 1`,code,token,name,now,code,cut,code))
 }else if(!entering){
  if(!['start','sync'].includes(action))return error('Unknown action.')
  if(action==='start')ops.push(sql('UPDATE rooms SET started=1 WHERE code=? AND EXISTS(SELECT 1 FROM members WHERE code=? AND token=? AND seat=0 AND seen>=?)',code,code,token,cut))
  if(state!=null&&(!Array.isArray(state)||state.length!==7||!state.every(Number.isFinite)||Math.max(...state.map(Math.abs))>500||!Number.isInteger(state[4])||state[4]<-1||state[4]>25))return error('Invalid movement.')
  ops.push(sql('UPDATE members SET seen=?,state=? WHERE code=? AND token=? AND seen>=?',now,state?JSON.stringify(state):null,code,token,cut))
  // Atomic claim. Two players reaching the same beacon cannot both score.
  const g=body.goal
  if(state&&Number.isSafeInteger(g)&&g>=0){
   const [x,z]=goals[g%goals.length]
   if(Math.hypot(x-state[0],z-state[2])<=4){
    ops.push(sql('UPDATE members SET points=points+1 WHERE code=? AND token=? AND seen=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND started=1 AND goal=?)',code,token,now,code,g))
    ops.push(sql('UPDATE rooms SET goal=goal+1 WHERE code=? AND goal=? AND changes()=1',code,g))
   }
  }
 }
 ops.push(sql(`SELECT r.started,r.goal,m.seat,m.nickname,m.points,m.state,m.token=? AS self
  FROM rooms r JOIN members m ON r.code=m.code WHERE r.code=? AND r.created>=? AND m.seen>=? ORDER BY m.seat`,token,code,expires,cut))
 const result=await db.batch(ops),players=result.at(-1).results
 if(players[0]?.seat!==0)return error('Lobby closed or code not found.',404)
 const me=players.find(a=>a.self)
 if(!me)return error(action==='join'?'Lobby full. Try another code.':'Disconnected. Join again.',409)
 const goal=me.goal
 return reply({code,token,seat:me.seat,started:!!me.started,goal,point:goals[goal%goals.length],
  players:players.map(a=>({seat:a.seat,name:a.nickname,points:a.points,state:JSON.parse(a.state)}))})
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname
 if(path==='/api/lobby'){
  try{return await lobby(request,env.DB)}catch(e){
   if(e instanceof SyntaxError)return error('Invalid data.')
   console.error('Lobby error',e.message)
   return error('Lobby service unavailable. Please retry.',503)
  }
 }
 const f=assets[path==='/'?'/index.html':path]
 if(!f)return new Response('Not found',{status:404})
 return new Response(f[1],{headers:{'Content-Type':f[0]+'; charset=utf-8','Cache-Control':'no-cache'}})
}}
