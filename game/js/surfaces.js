'use strict'
// Procedural canvases. No images, fonts or audio assets.
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t
}
function wear(ctx,w,h,n){
 for(let i=0;i<n;i++){
  ctx.fillStyle=rand()<.5?'#170c0824':'#ffefd322'
  ctx.fillRect(rand()*w,rand()*h,rand()*3+1,rand()*4+1)
 }
}
const material=(map,options={})=>new T.MeshLambertMaterial({map,...options})
const cement=material(texture(256,256,(c,w,h)=>{
 c.fillStyle='#f1ece1';c.fillRect(0,0,w,h)
 for(let i=0;i<40;i++){c.fillStyle='#452c190b';c.fillRect(rand()*w,rand()*h,rand()*62,rand()*40)}
 wear(c,w,h,4300)
 const grad=c.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'#15141555');grad.addColorStop(.17,'#0000');grad.addColorStop(.82,'#0000');grad.addColorStop(1,'#30251b60')
 c.fillStyle=grad;c.fillRect(0,0,w,h)
}))
const metal=material(texture(256,256,(c,w,h)=>{
 for(let i=0;i<256;i++){const a=190+50*Math.sin(i*pi/4);c.fillStyle='rgb('+[a,a,a]+')';c.fillRect(i,0,1,h)}
 for(let i=0;i<24;i++){c.fillStyle='#a5482355';c.fillRect(rand()*w,rand()*h,rand()*7,rand()*90)}
 wear(c,w,h,1600)
}))
const asphalt=material(texture(512,512,(c,w,h)=>{
 c.fillStyle='#565358';c.fillRect(0,0,w,h);wear(c,w,h,35000)
 for(let i=0;i<24;i++){
  let x=rand()*w,y=rand()*h;c.beginPath();c.moveTo(x,y)
  for(let j=0;j<7;j++)c.lineTo(x+=rand()*26-10,y+=rand()*15-5)
  c.strokeStyle='#19151855';c.stroke()
 }
}))
const windows=material(texture(256,128,(c,w,h)=>{
 c.fillStyle='#192637';c.fillRect(0,0,w,h)
 for(let i=0;i<5;i++){
  c.fillStyle=pick(['#314550','#282b36','#435765','#78614d']);c.fillRect(i*50+5,6,45,116)
  for(let j=0;j<7;j++){c.fillStyle='#111b2a99';c.fillRect(i*50+6,12+j*17,45,3)}
 }
 c.fillStyle='#161d29';c.fillRect(0,58,w,6);wear(c,w,h,500)
}))
const plain=material(null),bulb=material(null),white=0xfff1cb,ink=0x212633
const paintSigns=[
 ['NENA’S','SARI-SARI STORE','#b22c22'],['KANTO 17','BARBERYA','#244b66'],['MILA','LUTONG BAHAY','#20705b'],
 ['TALYER','GULONG • LANGIS','#9e481c'],['PANDESAL','MAINIT SA UMAGA','#25526a'],['ISDA','PRESKONG HULI','#157d89'],
 ['GULAY','SA PALENGKE','#28764d'],['TANSO','17   ×   17','#392037'],['LIGA 17','INTER-PUROK  •  SABADO','#1e5093'],
 ['PIER 04','BANTAY DAGAT','#253952'],['MABUHAY','PUROK 17','#a83e38']
].map(([a,b,bg],i)=>material(texture(512,200,(c,w,h)=>{
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.strokeStyle='#ffd25e';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)
 c.fillStyle='#ffffff12';for(let k=0;k<20;k++)c.fillRect(k*27,0,3,h)
 c.textAlign='center';c.font='italic 1000 101px Arial';c.fillStyle='#241b2b';c.fillText(a,260,119,465)
 c.fillStyle=i===7?'#ef9763':'#fff1c3';c.fillText(a,256,112,462)
 c.fillStyle='#ffdc66';c.font='bold 33px Arial';c.fillText(b.toUpperCase(),256,165,464);wear(c,w,h,1400)
})))
