// Rebuild the same rubble layout from the saved structure ID. Chunks stay inside
// the original collision footprint, leaving gaps between larger piles.
const brokenBlocks=[],falling=[]
const chunks=new T.InstancedMesh(cubeGeo,plain,structures.length*12)
chunks.setColorAt(0,col.set(0xffffff));chunks.count=0;chunks.frustumCulled=false
chunks.castShadow=chunks.receiveShadow=true;S.add(chunks)
let rubbleCell=null
function breakApart(unit,instant){
 const old=unit.boxes[0]||unit.bounds,center=old.getCenter(new V()),sz=old.getSize(new V())
 if(old.min.y>2&&!unit.boxes.length)return
 const w=Math.max(.28,sz.x),d=Math.max(.28,sz.z)
 const nx=w>=5?2:1,nz=d>=5?2:1
 const base=Math.min(1.42,Math.max(.25,Math.min(w,d)*.31))
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const code=unit.id*41+i*13+j*7
  const x=center.x+((i+.5)/nx-.5)*w,z=center.z+((j+.5)/nz-.5)*d
  const W=w/nx*.72,D=d/nz*.72,h=base*(.73+code%5*.09)
  const before=walls.length
  obstacle(x,z,W,D,0,h)
  const b=walls[before]
  b.rubble=true;b.body=collider(x,z,W,D)
  brokenBlocks.push(b)
  for(let k=0;k<3;k++){
   const part={x:x+(k===0?0:k===1?-.17:.19)*W,z:z+(k===0?0:k===1?.11:-.13)*D,
    y:h*[.26,.67,.8][k],w:W*[1,.56,.43][k],d:D*[1,.67,.55][k],h:h*[.52,.38,.46][k],
    tint:[0x79675c,0xb59a81,0x8e5840,0x645959,0xceac8e][(code+k)%5],
    turn:k?(code%7-3)*.081:0,drop:Math.min(7,sz.y)*(.28+.16*k),start:instant?-10:time,duration:.56+k*.13}
   b.parts??=[];b.parts.push(part)
   if(!instant)falling.push(part)
  }
 }
 rubbleCell=null
}
function drawBlock(a){
 const t=clamp((time-a.start)/a.duration,0,1)
 const u=1-t
 obj.position.set(a.x,a.y+a.drop*(1-t*t)+Math.sin(pi*t)*.26,a.z)
 obj.rotation.set(u*.66,a.turn+u*1.4,a.turn*.52-u*.5)
 obj.scale.set(a.w,a.h,a.d);obj.updateMatrix()
 chunks.setMatrixAt(a.slot,obj.matrix)
}
function drawRubble(){
 if(rubbleCell!==lastCell){
  rubbleCell=lastCell;chunks.count=0
  for(const b of brokenBlocks)for(const a of b.parts){
   a.slot=-1
   if(Math.abs(a.x-here().x)>105||Math.abs(a.z-here().z)>105)continue
   a.slot=chunks.count++;drawBlock(a)
   chunks.setColorAt(a.slot,col.set(a.tint))
  }
  chunks.instanceColor.needsUpdate=true;chunks.instanceMatrix.needsUpdate=true
 }
 for(let i=falling.length-1;i>=0;i--){
  const a=falling[i]
  if(a.slot>=0){drawBlock(a);chunks.instanceMatrix.needsUpdate=true}
  if(time>=a.start+a.duration)falling.splice(i,1)
 }
}
