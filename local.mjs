import './build.mjs'
import {DB} from './database.mjs'
import http from 'node:http'
const {default:worker}=await import('./dist/server/index.js')
const arg=k=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:null
const port=Number(arg("--port")||process.env.PORT||4173)
http.createServer(async(req,res)=>{
 try{
  const data=[]
  for await(const part of req){data.push(part);if(data.length>16)throw Error()}
  const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:data.length?Buffer.concat(data):undefined}),{DB})
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(400);res.end()}
}).listen(port,arg("--host")||"0.0.0.0",()=>console.log('Sunline Courier running on port '+port))
