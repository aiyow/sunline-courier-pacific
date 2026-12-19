// Reuse a fixed set of short paired tire tracks in a single draw call.
let driftHeld=false,driftAmount=0,sliding=false,lastTrack=null
function resetDrift(){
 driftHeld=sliding=false;driftAmount=0;lastTrack=null
}
const tracks=new T.InstancedMesh(new T.PlaneGeometry(1,1),
 new T.MeshBasicMaterial({color:0x171624,transparent:true,opacity:.46,depthWrite:false}),160)
tracks.frustumCulled=false;tracks.count=0;S.add(tracks)
const trackPose=new T.Object3D(),trackTimes=[]
let trackIndex=0
function updateTracks(){
 for(let i=0;i<tracks.count;i++){
  if(time-trackTimes[i]<7||trackTimes[i]<0)continue
  trackTimes[i]=-1;trackPose.scale.setScalar(0);trackPose.updateMatrix()
  tracks.setMatrixAt(i,trackPose.matrix);tracks.instanceMatrix.needsUpdate=true
 }
 if(!driving||!sliding){lastTrack=null;return}
 const rear=current.length*.31,width=current.width*.36
 const a=car.rotation.y,s=Math.sin(a),c=Math.cos(a)
 const x=cp.x+s*rear,z=cp.z+c*rear
 const prev=lastTrack
 if(prev&&Math.hypot(x-prev.x,z-prev.z)<.38)return
 lastTrack={x,z,c,s}
 if(!prev||Math.hypot(x-prev.x,z-prev.z)>4)return
 for(const offset of current.name==='Motorcycle'?[0]:[-width,width]){
  const X=x+c*offset,Z=z-s*offset
  const dx=X-prev.x-prev.c*offset,dz=Z-prev.z+prev.s*offset
  trackPose.position.set(X-dx/2,.058,Z-dz/2)
  trackPose.rotation.set(-Math.PI/2,Math.atan2(dx,dz),0,'YXZ')
  trackPose.scale.set(.18,Math.hypot(dx,dz)+.06,1)
  trackPose.updateMatrix();tracks.setMatrixAt(trackIndex,trackPose.matrix)
  trackTimes[trackIndex]=time;trackIndex=(trackIndex+1)%160
  tracks.count=Math.min(160,tracks.count+1);tracks.instanceMatrix.needsUpdate=true
 }
}
