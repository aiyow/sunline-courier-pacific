import './build.mjs'
import {DB} from './database.mjs'
import assert from 'node:assert/strict'
const {default:worker}=await import('./dist/server/index.js')
async function call(action,user={},opts={}){
 const response=await worker.fetch(new Request('https://test/api/lobby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,code:user.code,token:user.token,name:'Rider',...opts})}),{DB})
 return response.json()
}
const host=await call('create'),guest=await call('join',host)
assert.equal(host.code.length,7);assert.equal(guest.seat,1)
assert.ok((await call('join',{code:'BAD'})).error)
assert.equal((await call('start',guest)).started,false)
assert.equal((await call('start',host)).started,true)
const late=await call('join',host)
assert.equal(late.started,true)
assert.equal((await call('join',host)).seat,3)
assert.match((await call('join',host)).error,/full/)
const pos={state:[17,0,23,0,-1,100,2],goal:0}
const [a,b]=await Promise.all([call('sync',guest,pos),call('sync',host,pos)])
assert.equal(b.goal,1)
assert.equal(b.players.reduce((n,m)=>n+m.points,0),1)
assert.deepEqual(b.players[1].state,pos.state)
assert.ok(!JSON.stringify(b).includes(guest.token))
await call('leave',guest);assert.equal((await call('join',host)).seat,1)
assert.ok((await call('sync',guest)).error)
await call('leave',host)
assert.ok((await call('sync',late)).error)
assert.ok((await call('join',host)).error)
console.log('Lobby tests passed')
