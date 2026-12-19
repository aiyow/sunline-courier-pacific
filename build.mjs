import fs from 'node:fs'
const assets={}
for(const f of fs.readdirSync('game',{recursive:true})){
 if(!fs.statSync('game/'+f).isFile())continue
 const type={txt:'text/plain',md:'text/plain',js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webmanifest:'application/manifest+json'}[f.split('.').pop()]
 if(!type)throw Error(f)
 assets['/'+f]=[type,fs.readFileSync('game/'+f,'utf8')]
}
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/server.mjs','utf8'))
