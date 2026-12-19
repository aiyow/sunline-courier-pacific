// Compact CPU depth-buffer renderer for browsers without GPU support.
function renderer(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true})||canvas.getContext('webgl',{antialias:true})
 if(gl)return new T.WebGLRenderer({canvas,context:gl,antialias:true})
 const ctx=canvas.getContext('2d'),matrix=new T.Matrix4(),v=new V(),normal=new V(),N=new T.Matrix3()
 let W,H,frame,zbuf,pixels,F,xyz=new Float32Array(0),drawn=false
 const pack=(r,g,b)=>0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r)
 function setSize(w,h){
  const ratio=Math.min(1,800/w,510/h)
  W=canvas.width=Math.round(w*ratio);H=canvas.height=Math.round(h*ratio)
  frame=ctx.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);zbuf=new Float32Array(W*H)
  drawn=false
 }
 function tri(x,y,z,u,v,w,a,b,c,color){
  const l=Math.max(0,Math.ceil(Math.min(x,u,a))),r=Math.min(W-1,Math.floor(Math.max(x,u,a)))
  const t=Math.max(0,Math.ceil(Math.min(y,v,b))),d=Math.min(H-1,Math.floor(Math.max(y,v,b)))
  if(l>r||t>d)return
  const det=(v-b)*(x-a)+(a-u)*(y-b)
  if(det>=-.001)return
  const dx=(v-b)/det,dy=(a-u)/det,ex=(b-y)/det,ey=(x-a)/det
  for(let j=t;j<=d;j++){
   let m=dx*(l-a)+dy*(j-b),n=ex*(l-a)+ey*(j-b)
   for(let i=l,k=j*W+l;i<=r;i++,k++,m+=dx,n+=ex){
    if(m<-.00001||n<-.00001||m+n>1.00001)continue
    const inv=c+m*(z-c)+n*(w-c)
    if(inv>zbuf[k]){zbuf[k]=inv;pixels[k]=color}
   }
  }
 }
 function clipped(i,j,k,col){
  const points=[]
  for(const [a,b] of [[i,j],[j,k],[k,i]]){
   const za=xyz[a+2],zb=xyz[b+2]
   if(za>=.05)points.push([xyz[a],xyz[a+1],za])
   if((za>=.05)!==(zb>=.05)){
    const q=(.05-za)/(zb-za)
    points.push([xyz[a]+q*(xyz[b]-xyz[a]),xyz[a+1]+q*(xyz[b+1]-xyz[a+1]),.05])
   }
  }
  const p=points.map(([x,y,z])=>[W/2+x*F/z,H/2-y*F/z,1/z])
  for(let a=2;a<p.length;a++)tri(...p[0],...p[a-1],...p[a],col)
 }
 const proxy={isMesh:true,matrixWorld:new T.Matrix4(),material:{color:new T.Color()}}
 function mesh(o){
  if(o.isInstancedMesh){
   proxy.geometry=o.geometry
   for(let n=0;n<o.count;n++){
    o.getMatrixAt(n,proxy.matrixWorld)
    const e=proxy.matrixWorld.elements
    if(Math.hypot(e[12]-C.position.x,e[14]-C.position.z)>48&&Math.abs(e[0])<100)continue
    if(o.instanceColor)o.getColorAt(n,proxy.material.color);else proxy.material.color.copy(o.material.color)
    if(o.material===windows)proxy.material.color.set(0x354052)
    if(o.material===asphalt)proxy.material.color.set(0x565158)
    if(o.material===court)proxy.material.color.set(0x23776e)
    if(paintSigns.includes(o.material))proxy.material.color.set(0xba442d)
    mesh(proxy)
   }
   return
  }
  if(!o.isMesh||o===sky)return
  const g=o.geometry,A=g.attributes,I=g.index?.array,L=A.position.count
  if(xyz.length<L*3)xyz=new Float32Array(L*3)
  matrix.multiplyMatrices(C.matrixWorldInverse,o.matrixWorld);N.getNormalMatrix(o.matrixWorld)
  for(let i=0;i<L;i++){
   v.fromBufferAttribute(A.position,i).applyMatrix4(matrix)
   xyz[i*3]=v.x;xyz[i*3+1]=v.y;xyz[i*3+2]=-v.z
  }
  const count=I?I.length:L
  for(let t=0;t<count;t+=3){
   const i=(I?I[t]:t)*3,j=(I?I[t+1]:t+1)*3,k=(I?I[t+2]:t+2)*3
   const z=xyz[i+2],w=xyz[j+2],c=xyz[k+2]
   if(Math.max(z,w,c)<.05||Math.min(z,w,c)>115)continue
   const x=xyz[i],y=xyz[i+1],u=xyz[j],b=xyz[j+1],a=xyz[k],d=xyz[k+1]
   if(Math.min(x,u,a)>W*.5/F*Math.max(z,w,c)||Math.max(x,u,a)<-W*.5/F*Math.max(z,w,c))continue
   normal.fromBufferAttribute(A.normal,i/3).applyNormalMatrix(N)
   const light=.57+.17*normal.y+.53*Math.max(0,(-6*normal.x+10*normal.y+4*normal.z)/12.33)
   const fog=Math.min(.93,Math.max(0,(Math.min(z,w,c)-24)/100)),f=(125+130*sun.intensity)*light*(1-fog)
   const base=o.material.color,h=A.color?.array
   const col=pack((h?h[i]:base.r)*f+255*fog,(h?h[i+1]:base.g)*f+174*fog,(h?h[i+2]:base.b)*f+145*fog)
   if(Math.min(z,w,c)<.05)clipped(i,j,k,col)
   else tri(W/2+x*F/z,H/2-y*F/z,1/z,W/2+u*F/w,H/2-b*F/w,1/w,W/2+a*F/c,H/2-d*F/c,1/c,col)
  }
 }
 function render(scene,camera){
  if(!playing&&!cinematic&&drawn)return
  drawn=true
  camera.updateMatrixWorld();scene.updateMatrixWorld()
  F=H*.5*camera.projectionMatrix.elements[5];zbuf.fill(0)
  const horizon=H*.5-F*Math.tan(-camera.rotation.x)
  for(let y=0;y<H;y++){
   const t=Math.max(0,Math.min(1,(horizon-y)/H*2.3))
   pixels.fill(pack(255-135*t*t,192-98*t,119+85*t),y*W,(y+1)*W)
  }
  v.set(-.32,.24,-1).transformDirection(camera.matrixWorldInverse)
  if(v.z<0){
   const x=W/2-F*v.x/v.z,y=H/2+F*v.y/v.z,r=F*.1
   for(let j=0;j<H;j++)if(Math.abs(j-y)<r){
    const dx=Math.sqrt(r*r-(j-y)**2)
    if(x+dx>0&&x-dx<W)pixels.fill(pack(255,253,189),j*W+Math.max(0,Math.ceil(x-dx)),j*W+Math.min(W,Math.floor(x+dx)))
   }
  }
  scene.traverseVisible(mesh);ctx.putImageData(frame,0,0)
 }
 return {setPixelRatio(){},setSize,render}
}
