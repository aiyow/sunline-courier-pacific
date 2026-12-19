// Bodywork lofted between octagonal cross-sections.
let car=group(8.25,30),cp=car.position,wheels=[]
const blue=0x009cd5,glass=0x182944,rubber=0x171624,silver=0xc8c6bf
function shell(rows,c){
 const coords=[],faces=[]
 for(const [y,w,nose,tail] of rows){
  const k=coords.length/3
  for(const [x,z] of [[-w+.2,nose],[w-.2,nose],[w,nose+.22],[w,tail-.22],[w-.2,tail],[-w+.2,tail],[-w,tail-.22],[-w,nose+.22]])coords.push(x,y,z)
  if(k)for(let i=0;i<8;i++){
   const a=k+i,b=k+(i+1)%8
   faces.push(a-8,a,b,b,b-8,a-8)
  }
 }
 const top=coords.length/3-8
 for(let i=1;i<7;i++)faces.push(top,top+i+1,top+i)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(faces)
 const flat=geo.toNonIndexed();flat.computeVertexNormals()
 shape(car,flat,0,0,0,1,1,1,c)
}
shadow(car,1.45,2.45)
shell([[.17,1,-2.24,2.16],[.36,1.04,-2.2,2.19],[.72,1.035,-2.14,2.17],[.89,.97,-1.86,2.075]],blue)
shell([[.88,.947,-1.32,1.65],[1.44,.776,-.46,.845]],glass)
shell([[1.434,.79,-.48,.865],[1.495,.73,-.38,.805]],blue)
box(car,0,.26,2.18,1.8,.166,.065,rubber)
box(car,0,.65,2.185,1.76,.245,.045,rubber)
box(car,0,.63,2.214,.46,.165,.03,0xffcc5a)
box(car,0,.38,-2.215,1.33,.248,.08,rubber)
box(car,0,1.087,1.962,2.09,.072,.326,glass)
for(const s of [-1,1]){
 box(car,.665*s,.675,2.223,.584,.108,.036,0xff172a)
 box(car,.68*s,.689,-2.164,.471,.132,.09,white)
 box(car,.566*s,.97,1.96,.059,.24,.096,rubber)
 tube(car,.716*s,.245,2.209,.15,.166,.15,silver).rotation.x=Math.PI/2
 oval(car,s*1.027,1.011,-.774,.315,.141,.212,blue)
 box(car,.863*s,1.155,.297,.066,.59,.116,rubber).rotation.z=s*.285
 box(car,1.04*s,.448,0,.032,.079,2.23,white)
 for(const z of [-1.415,1.39]){
  const wheel=joint(car,s*.968,.396,z);wheels.push(wheel)
  for(const [rad,off,col,width] of [[.78,0,rubber,.29],[.535,.15,silver,.025],[.462,.17,glass,.025],[.146,.2,silver,.04]]){
   tube(wheel,s*off,0,0,rad,width,rad,col).rotation.z=Math.PI/2
  }
  for(let i=0;i<5;i++)box(wheel,s*.195,0,0,.027,.456,.044,silver).rotation.x=i*Math.PI/5
  merge(wheel)
 }
}
merge(car)
