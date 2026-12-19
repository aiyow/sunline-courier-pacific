'use strict'
// Combine visible articulated pedestrians into one dynamic mesh. Keep individual
// skeletons in world space for waypoint movement, animation and future hit tests.
const crowdGeometry=new T.BufferGeometry()
const crowdMesh=new T.Mesh(crowdGeometry,paint)
crowdMesh.castShadow=true;crowdMesh.receiveShadow=true;crowdMesh.frustumCulled=false
if(accelerated)S.add(crowdMesh)
const roster=[mira,...people.map(a=>a.g)]
const footprints=new T.InstancedMesh(player.children[0].geometry,shade,roster.length)
footprints.frustumCulled=false;if(accelerated)S.add(footprints)
for(const g of roster){
 if(accelerated)S.remove(g)
 g.pieces=[]
 g.traverse(m=>{if(m.isMesh&&m.material===paint)g.pieces.push(m)})
}
let capacity=0
function resizeCrowd(n){
 capacity=n
 for(const key of ['position','normal','color']){
  crowdGeometry.setAttribute(key,new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage))
 }
 crowdGeometry.setIndex(new T.BufferAttribute(new Uint32Array(n*6),1).setUsage(T.DynamicDrawUsage))
}
resizeCrowd(65536)
function drawCrowd(){
 const visible=roster.filter(g=>g.visible&&g.position.distanceToSquared(here())<33*33)
 let vertices=0
 for(const g of visible)for(const piece of g.pieces)vertices+=piece.geometry.attributes.position.count
 if(vertices>capacity){crowdGeometry.dispose();resizeCrowd(vertices*2)}
 const a=crowdGeometry.attributes,pos=a.position.array,normal=a.normal.array,idx=crowdGeometry.index.array
 let v=0,k=0,f=0
 for(const g of visible){
  g.updateMatrixWorld(true)
  footprints.setMatrixAt(f++,g.children[0].matrixWorld)
  for(const m of g.pieces){
   const e=m.matrixWorld.elements,src=m.geometry.attributes,P=src.position.array,N=src.normal.array
   a.color.array.set(src.color.array,v*3)
   for(let i=0,j=v*3;i<P.length;i+=3,j+=3){
    for(let axis=0;axis<3;axis++){
     pos[j+axis]=e[axis]*P[i]+e[axis+4]*P[i+1]+e[axis+8]*P[i+2]+e[axis+12]
     normal[j+axis]=e[axis]*N[i]+e[axis+4]*N[i+1]+e[axis+8]*N[i+2]
    }
   }
   const indices=m.geometry.index.array
   for(let i=0;i<indices.length;i++)idx[k++]=v+indices[i]
   v+=src.position.count
  }
 }
 footprints.count=f;footprints.instanceMatrix.needsUpdate=true
 for(const attr of Object.values(a)){attr.updateRange.count=v*3;attr.needsUpdate=true}
 crowdGeometry.index.updateRange.count=k;crowdGeometry.index.needsUpdate=true
 crowdGeometry.setDrawRange(0,k);crowdMesh.visible=k>0
}
