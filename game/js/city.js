'use strict'
// Static batches, collision grid and streets. Each block has its own transform.
const solidBoxes=[],grid=new Map(),batches=new Map(),cubeGeo=new T.BoxGeometry(),tubeGeo=new T.CylinderGeometry(.5,.5,1,10),rock=new T.DodecahedronGeometry(.5)
const obj=new T.Object3D(),col=new T.Color()
// Destruction groups share one damage value across geometry and collision layers.
const structures=[]
let owner=null
function begin(hp){
 owner={hp,boxes:[],bounds:new T.Box3(),id:structures.length}
 structures.push(owner)
}
function obstacle(x,z,w,d,y=0,h=4){
 const bounds=new T.Box3(new V(x-w/2,y,z-d/2),new V(x+w/2,y+h,z+d/2))
 solidBoxes.push(bounds)
 if(owner)owner.boxes.push(bounds)
 for(let i=Math.floor((x-w/2-6)/12);i<=Math.floor((x+w/2+6)/12);i++)
 for(let j=Math.floor((z-d/2-6)/12);j<=Math.floor((z+d/2+6)/12);j++){
  const k=i*100+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(bounds)
 }
}
const near=(x,z)=>grid.get(Math.floor(x/12)*100+Math.floor(z/12))||[]
function add(geo,mat,x,y,z,w,h,d,color,rot=0,tilt=0,roll=0){
 const loose=!owner&&y>.1
 if(loose)begin(15)
 const key=geo.id+'|'+mat.id
 if(!batches.has(key))batches.set(key,{geo,mat,parts:[]})
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(tilt,rot,roll,'YXZ');obj.updateMatrix()
 if(owner)owner.bounds.union(new T.Box3(new V(-.5,-.5,-.5),new V(.5,.5,.5)).applyMatrix4(obj.matrix))
 batches.get(key).parts.push([obj.matrix.clone(),color,owner])
 if(loose)owner=null
}
function block(x,y,z,w,h,d,c,m=plain,rot=0,tilt=0,roll=0){add(cubeGeo,m,x,y,z,w,h,d,c,rot,tilt,roll)}
function floor(x,z,w,d,c,m=plain,y=.009){block(x,y-.06,z,w,.12,d,c,m)}
function pillar(x,y,z,w,h,c){add(tubeGeo,plain,x,y,z,w,h,w,c)}
function beam(a,b,width,c){
 const v=b.clone().sub(a),mid=a.clone().lerp(b,.5)
 const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.clone().normalize()),'YXZ')
 block(mid.x,mid.y,mid.z,width,v.length(),width,c,plain,e.y,e.x,e.z)
}
const staticSets=[]
function flush(){
 for(const {geo,mat,parts} of batches.values()){
  const mesh=new T.InstancedMesh(geo,mat,parts.length)
  parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col.set(c))})
  mesh.castShadow=mat!==asphalt;mesh.receiveShadow=true
  mesh.frustumCulled=false;S.add(mesh);staticSets.push({mesh,parts})
 }
 batches.clear()
}
const extent=198,outer=192
floor(0,0,396,396,0xab9987,cement,0)
floor(0,0,660,660,0x277986,plain,-1.2)
for(let i=-outer;i<=outer;i+=48)for(let j=-outer;j<outer;j+=12){
 floor(i,j+6,9,12,0xffffff,asphalt,.018)
 floor(j+6,i,12,9,0xffffff,asphalt,.022)
 for(let s of [-1,1]){
  floor(i+s*4.3,j+6,.15,11.85,0xcab99d,plain,.031)
  floor(j+6,i+s*4.3,11.85,.15,0xd3c2a8,plain,.031)
 }
 if(i%96===0){
  floor(i,j+6,.13,3.2,0xe9bb63,plain,.03);floor(j+6,i,3.2,.13,0xe9bb63,plain,.03)
 }
}
// Neighborhood lots. The front of each house faces its street or alley.
const colors=[0xdca455,0x74b2a7,0xb5b6a5,0xdf8766,0x7e94b3,0xf0d4a1,0x91a89b,0xcda28e]
const roofs=[0xa75438,0x89959f,0x366d83,0xbc5a3d,0x738586]
function house(x,z,angle,w,d,sign=-1){
 begin(310)
 const co=Math.round(Math.cos(angle)),si=Math.round(Math.sin(angle)),levels=1+Math.floor(rand()*3),h=levels*3.05
 const color=pick(colors),trim=pick(roofs),D=d/2
 function part(a,y,b,W,H,L,c,m=plain,tilt=0){
  block(x+a*co+b*si,y,z+b*co-a*si,W,H,L,c,m,angle,tilt)
 }
 part(0,h/2,0,w,h,d,color,cement)
 obstacle(x,z,co?w:d,co?d:w,0,h)
 part(0,h+.14,0,w+.5,.19,d+.73,trim,metal,.04)
 part(0,.33,D,.99*w,.65,.09,0x726964,cement)
 part(w*.24,1.17,D+.08,1.36,2.34,.12,0x58332e,metal)
 part(-w*.15,1.53,D+.08,w*.38,1.2,.17,0xffffff,windows)
 if(levels>1){
  part(0,3.02,D+.23,w+.04,.22,.71,0x938779)
  part(0,4.58,D+.09,w*.72,1.45,.16,0xffffff,windows)
  if(levels>2)part(0,7.6,D+.06,w*.79,1.48,.17,0xffffff,windows)
  if(rand()<.45){
   part(w*.32,3.86,D+.34,1,.68,.61,0xddd5bd)
   part(w*.32,3.86,D+.67,.8,.46,.08,0x7b8286,metal)
  }
 }
 if(sign>=0){
  obstacle(x+si*(D+.9),z+co*(D+.9),co?w:1.9,co?1.9:w,2.23,1.54)
  part(0,2.5,D+.86,w*.96,.13,1.95,trim,metal,.17)
  part(0,3.02,D+.79,Math.min(w-.3,4.7),1.28,.14,0xffffff,paintSigns[sign])
  part(-.48,.58,D+.3,w*.55,1.15,.59,0x703929,cement)
  for(let j=0;j<10;j++)part(-w*.28+j*w*.046,1.36,D+.43,.19,.39,.19,pick([0xffc118,0xbd3326,0x3a885c,white]))
  for(let j=0;j<7;j++)part(-w*.26+j*.36,2.09,D+.62,.28,.47,.05,pick([0xe44d3d,0xf6bc2a,0x4bb6a4,white]))
  obstacle(x+si*(D+.23),z+co*(D+.23),co?w*.76:.52,co?.52:w*.76,0,1.2)
 }else if(rand()<.39){
  part(0,2.68,D+.34,w*.93,.1,.9,trim,metal,.13)
 }
 if(rand()<.25)part(0,1.7,-D-.035,w*.58,1.9,.05,0xffffff,paintSigns[7])
 if(rand()<.33){
  part(0,h+.88,.2,1.33,1.36,1.3,0x37526a,metal)
  part(0,h+1.6,.2,1.48,.15,1.45,ink)
 }
 owner=null
}
function lot(x,z){
 for(let side of [-1,1]){
  for(let j=-2;j<=2;j++){
   const label=x===-24&&z===24&&side===1&&j===-1?0:rand()<.19?Math.floor(rand()*5):-1
   house(x+side*13,z+j*6.69,side*pi/2,6.46-rand()*.45,6+rand()*.8,label)
  }
  for(let j of [-1,1])house(x+j*3.89,z+side*13,side>0?0:pi,6.5,6.7,rand()<.2?3:-1)
 }
 // Keep the legacy IDs for saved damage, but open these inner yards.
 for(let a of [-1,1]){
  house(x+a*3.8,z,0,7.24,12.2)
  const yard=structures[structures.length-1]
  yard.gone=yard.yard=true
  for(const b of yard.boxes){b.gone=true;b.makeEmpty()}
 }
 floor(x,z,16,16,0xbaa990,cement,.014)
}
for(let x=-120;x<=72;x+=48)for(let z=-120;z<=120;z+=48){
 if(Math.abs(x)===24&&Math.abs(z)===24&&!(x===-24&&z===24))continue
 lot(x,z)
}
function chair(x,z,c){
 begin(25)
 block(x,.46,z,.51,.085,.48,c);block(x,.8,z+.21,.51,.67,.08,c)
 for(let s of [-1,1])for(let k of [-1,1])block(x+.2*s,.24,z+.17*k,.062,.46,.065,c)
 obstacle(x,z,.51,.5,0,1.14)
 owner=null
}
function crate(x,z,h=0){
 begin(44)
 block(x,h+.43,z,.94,.84,.9,0xaa6938,cement)
 for(let s of [-1,1])block(x+s*.34,h+.43,z,.08,.91,.97,0x604128)
 obstacle(x,z,.94,.94,h,.91)
 owner=null
}
function barrel(x,z){
 begin(40)
 pillar(x,.56,z,.78,1.1,0x356985)
 for(let h of [.21,.84,1.11])pillar(x,h,z,.81,.048,ink)
 obstacle(x,z,.81,.81,0,1.16)
 owner=null
}
for(let i=0;i<65;i++){
 const x=pick([-96,-48,0,48,96])+pick([-5.1,5.1]),z=rand()*272-136
 if(Math.abs(z%48)<6||Math.abs(z%48)>42||Math.abs(x)<10&&Math.abs(z)<46)continue
 pick([crate,barrel])(x,z)
 for(let j=0;j<4;j++)add(rock,plain,x+rand()*.4,.17,z+rand()+.6,.45,.33,.46,j?0x363a41:0xc4ac83)
}
chair(-4.62,15.2,0xe3352c);chair(-4.75,18.42,0x277bc0);barrel(-4.9,20);crate(-4.8,12)
// Market aisles, produce trays and striped canopies.
for(let x of [-36,-26,-17,-10])for(let z of [-36,-28,-20,-12]){
 begin(100)
 const c=pick([0xc84430,0x247577,0xf49836,0x27699c])
 for(let s of [-1,1])for(let k of [-1,1])block(x+s*1.9,1.38,z+k*1.1,.09,2.76,.09,0x5a412a)
 for(let i=-4;i<=4;i++)block(x+i*.52,2.74,z,.53,.15,3.35,i%2?c:white,plain,0,.13)
 block(x,.5,z,4,1,2.4,0x816342,cement)
 block(x,2.29,z+1.3,2.5,.76,.09,0xffffff,paintSigns[pick([5,6])])
 for(let j=0;j<24;j++)add(rock,plain,x-1.72+j%8*.49,1.17,z+Math.floor(j/8)*.58-.5,.41,.38,.4,[0xf7b933,0xd7461c,0x71a234][Math.floor(j/8)])
 obstacle(x,z,4,2.4,0,2.9)
 owner=null
}
for(let i=-2;i<=2;i++)house(-24+i*6.65,-38,0,6.3,4.3,i===0?2:-1)
// Barangay basketball court, painted lines and hoops.
const court=material(texture(512,1024,(c,w,h)=>{
 c.fillStyle='#1b8178';c.fillRect(0,0,w,h)
 c.lineWidth=5;c.strokeStyle='#fff2c4';c.strokeRect(14,14,484,996)
 c.fillStyle='#ba6341'
 for(let s of [0,1]){
  c.save();if(s){c.translate(w,h);c.rotate(pi)}
  c.fillRect(172,14,168,195);c.strokeRect(172,14,168,195)
  for(let [y,r] of [[208,84],[66,214],[512,74]]){
   c.beginPath();c.arc(256,y,r,0,pi);c.stroke()
  }
  c.beginPath();c.moveTo(14,512);c.lineTo(498,512);c.stroke();c.restore()
 }
 wear(c,w,h,18000)
}))
floor(17,24,15,28,0xffffff,court,.041)
for(let s of [-1,1]){
 begin(80)
 const z=24+s*14
 pillar(17,1.85,z,.19,3.7,0x20465a);obstacle(17,z,.24,.24)
 block(17,3.55,z-s*.23,1.92,1.22,.12,white)
 block(17,3.42,z-s*.31,.82,.59,.05,0xc23824)
 block(17,3.42,z-s*.345,.68,.45,.05,white)
 add(new T.TorusGeometry(.28,.034,6,18),plain,17,3.05,z-s*.62,1,1,1,0xfa4512,0,pi/2)
 for(let k=0;k<9;k++)block(17+Math.sin(k*.698)*.24,2.86,z-s*.62+Math.cos(k*.698)*.24,.024,.36,.024,white)
 owner=null
}
for(let j=-2;j<=2;j++)house(36,24+j*6.72,pi/2,6.5,7,j===0?8:-1)
for(let i=0;i<5;i++)chair(26.6,20+i*1.23,i%2?0xb03626:0x266c9c)
add(rock,plain,14,.24,21,.43,.43,.43,0xd26327)
// Chapel and bell tower
 begin(480)
block(21,4,-26,15,8,21,0xf3d99c,cement);obstacle(21,-26,15,21,0,8)
for(let s of [-1,1]){
 block(21+s*3.94,9.5,-26,8.65,.32,22,0xaf513c,metal,0,0,-s*.39)
 for(let x of [3,6])block(21+s*x,4,-15.42,.64,8,.66,white)
 block(21+s*4.6,3,-15.38,1.55,3.6,.17,0xffffff,windows)
}
for(let i=0;i<14;i++)block(21,8+i*.215,-26,14.9-i*1.04,.24,21,0xf4dda6)
block(21,2,-15.45,3.9,4,.34,0x633928,metal)
function cross(x,y,z){
 block(x,y,z,.22,2.5,.24,white);block(x,y+.38,z,1.5,.21,.24,white)
}
cross(21,12.4,-15.8)
 owner=null
 begin(280)
block(31,6,-19,4,12,5,0xe3b876,cement);obstacle(31,-19,4,5,0,15)
block(31,10,-16.43,2.3,2.7,.2,ink);pillar(31,10,-16.18,1.23,1.31,0xb88737)
add(new T.ConeGeometry(3.6,4,4),plain,31,14,-19,1,1,1,0xa34e32,pi/4)
cross(31,17,-19)
 owner=null
for(let j=-2;j<=2;j++)house(37,-24+j*6.72,-pi/2,6.5,6)
// Container terminal on the eastern waterfront.
for(let z=-127;z<=130;z+=18){
 for(let x of [108,124]){
 begin(180)
  const count=1+Math.floor(rand()*3)
  for(let j=0;j<count;j++){
   block(x,1.51+j*3,z,10,3,5,pick([0x32608d,0xba4937,0xd19a3d,0x318576]),metal)
   block(x,1.52+j*3,z+2.525,3.2,1,.06,0xffffff,paintSigns[9])
  }
  obstacle(x,z,10,5,0,count*3)
 owner=null
 }
 crate(117,z+1);barrel(117,z-1)
}
for(let z of [-85,-22,42,105]){
 for(let s of [-1,1]){
 begin(180)
  block(137,10,z+s*3,.92,20,.95,0xd76f20);obstacle(137,z+s*3,1,1,0,21)
 owner=null
 }
 begin(150)
 block(143,20,z,31,1.2,7,0xf8a022)
 beam(new V(129,20,z),new V(137,28,z),.57,0xe58b2e)
 beam(new V(137,28,z),new V(158,20,z),.23,ink)
 block(152,15,z,.09,10,.09,ink)
 owner=null
}
// Wires, lamps, hanging streamers and neighborhood signs.
const wirePoints=[]
// Keep the original structure order for old saves. Offset every third
// pole away from the junction and crosswalk, including its collision box.
for(let x=-96;x<=96;x+=48)for(let row=-144;row<=144;row+=16){
 const z=row%48===0?row+10:row
 const nextRow=row+16,span=nextRow+(nextRow%48===0?10:0)-z
 const a=x-5.02
 begin(70)
 pillar(a,4,z,.2,8,0x554336);obstacle(a,z,.24,.24,0,8)
 block(a,7.48,z,1.96,.13,.16,ink)
 block(a+.81,5.6,z,1.7,.094,.12,ink)
 block(a+1.53,5.51,z,.71,.13,.31,white,bulb)
 owner.lamp=new V(a+1.53,5.24,z);posts.push(owner.lamp)
 const pole=owner;pole.wireStart=wirePoints.length
 owner=null
 if(row===144)continue
 for(let k=0;k<7;k++){
  const offset=k*.25-.71,low=.31+rand()*1.13
  const point=t=>new V(a+offset+Math.sin(t*pi)*offset*.37,7.61-(k%3)*.38-4*t*(1-t)*low,z+t*span)
  for(let j=0;j<8;j++)wirePoints.push(point(j/8),point((j+1)/8))
 }
 if(row%32===0)for(let k=0;k<3;k++)wirePoints.push(new V(a,6.7+k*.24,z),new V(x+6.3,5.2+k*.4,z+4))
 pole.wireEnd=wirePoints.length
}
const cables=new T.LineSegments(new T.BufferGeometry().setFromPoints(wirePoints),new T.LineBasicMaterial({color:ink}))
S.add(cables)
const pennant=new T.ConeGeometry(.24,.6,3)
for(let z of [-10,13,27,40]){
 begin(20)
 beam(new V(-5.5,5.2,z),new V(5.5,5.85,z),.031,ink)
 for(let i=0;i<22;i++){
  add(pennant,plain,-5.26+i*.5,4.95+i*.0295,z,.96,1,.13,[0xe94737,0xffcc39,0x208598,white][i%4],0,0,pi)
 }
 owner=null
}
 begin(20)
beam(new V(-5,6,5),new V(5,6,5),.04,ink)
block(0,5.32,4.9,5.1,1.38,.09,0xffffff,paintSigns[10])
 owner=null
// The missing courier bag beside the sideline.
block(11.8,.25,18.9,.79,.45,.5,0x272735)
block(11.8,.32,19.16,.67,.17,.035,0xeb9836)
block(11.8,.52,18.9,.32,.09,.1,ink)
// A pedestrian ring around each block. Crosswalks meet the walkway centerline.
const walkLine=6.35,lawns=[]
function shadeTree(x,z){
 begin(82)
 pillar(x,1.85,z,.42,3.7,0x755038);obstacle(x,z,.47,.47,0,3.7)
 add(rock,plain,x,4,z,4.4,3.6,4.4,0x37775e)
 add(rock,plain,x+.65,5.16,z-.55,3.5,2.6,3.4,0x70a357)
 owner=null
}
for(let x=-168;x<=168;x+=48)for(let z=-168;z<=168;z+=48){
 for(const side of [-1,1]){
  floor(x+side*18,z,3,39,0xe2cfac,cement,.055)
  floor(x,z+side*18,33,3,0xe2cfac,cement,.055)
  floor(x+side*19.37,z,.24,39,0xffd485,plain,.065)
  floor(x,z+side*19.37,39,.24,0xffd485,plain,.065)
 }
 if(Math.abs(x)===168||Math.abs(z)===168){
  lawns.push([x,z])
  floor(x,z,32,32,0x7bac71,plain,.025)
  floor(x,z,4,33,0xddbf93,cement,.041)
  floor(x,z,33,4,0xddbf93,cement,.041)
  for(const s of [-1,1])for(const t of [-1,1])shadeTree(x+s*12,z+t*12)
  if(x<0){
   for(const s of [-1,1]){
    begin(60);block(x+s*5,.44,z-6,.76,.19,3,0xaf6842)
    for(const k of [-1,1])block(x+s*5,.22,z-6+k,.6,.42,.18,ink)
    obstacle(x+s*5,z-6,.76,3,0,.6);owner=null
   }
  }
 }
}
for(let x=-144;x<=144;x+=48)for(let z=-144;z<=144;z+=48){
 for(let i=-4;i<=4;i++)for(const s of [-1,1]){
  floor(x+i*.94,z+s*walkLine,.51,2.6,0xfff7dc,plain,.051)
  floor(x+s*walkLine,z+i*.94,2.6,.51,0xfff7dc,plain,.052)
 }
}
flush()
// Rebuild compact instance lists only when entering another 12 m cell.
let lastCell=null
function visibility(){
 const i=Math.round(here().x/12),j=Math.round(here().z/12),key=i*100+j
 if(key===lastCell)return
 lastCell=key
 for(const {mesh,parts} of staticSets){
  let n=0
  for(const [mat,c,unit] of parts){
   if(unit?.gone)continue
   const m=mat.elements
   if(Math.hypot(m[12]-12*i,m[14]-12*j)>103&&Math.abs(m[0])<150)continue
   mesh.setMatrixAt(n,mat);mesh.setColorAt(n++,col.set(c))
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
 }
}

const walls=solidBoxes,roads=[-48,0,48],dark=ink
