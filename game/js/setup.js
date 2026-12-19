'use strict'
const $=id=>document.getElementById(id)
function fail(e){
 $('error').hidden=false
 $('error').textContent='Sunline Courier could not continue.\n'+(e.message||e)
}
window.addEventListener('error',e=>{if($('error').hidden)fail(e.error||e.message)})
if(!window.THREE)throw Error('Connect to the internet to load Three.js, then refresh.')
const T=window.THREE
// PART 1 • Scene, lighting and rendering
const V=T.Vector3,S=new T.Scene(),C=new T.PerspectiveCamera(64,1,.045,260)
const canvas=$('view'),hasTouch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
const R=renderer(canvas)
const accelerated=!!R.shadowMap
if(accelerated){R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),pi=Math.PI
function fit(){
 const rotate=document.body?.classList.contains('sideways')
 const w=rotate?innerHeight:innerWidth,h=rotate?innerWidth:innerHeight
 C.aspect=w/h;C.updateProjectionMatrix()
 R.setPixelRatio(Math.min(devicePixelRatio,hasTouch?1.35:1.8));R.setSize(w,h,false)
}
fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,180))
canvas.addEventListener('webglcontextlost',()=>fail('Graphics memory was exhausted. Reload to restart.'))
let seed=1731
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)]
const sun=new T.DirectionalLight(0xffd7a1,1.02),ambient=new T.HemisphereLight(0xfff9ef,0xb59289,.73)
S.add(sun,sun.target,ambient)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:.5,far:135})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(hasTouch?1024:2048,hasTouch?1024:2048);sun.shadow.bias=-.00036;sun.shadow.normalBias=.028
S.fog=new T.Fog(0xffd7b6,25,102)
const sky=new T.Mesh(new T.SphereGeometry(205,36,18),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{haze:{value:S.fog.color},zenith:{value:new T.Color()},solar:{value:new V()}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 haze,zenith,solar;
 void main(){vec3 n=normalize(d);float r=distance(n,solar);
 vec3 c=mix(haze,zenith,smoothstep(-.03,.67,n.y));
 c+=vec3(1.,.73,.31)*(.49*exp(-7.*r)+1.-smoothstep(.055,.058,r));
 gl_FragColor=vec4(c,1.);}`
}))
S.add(sky)
let hour=16.35,seconds=0
const lamps=Array.from({length:4},()=>new T.PointLight(0xffb75b,0,12,1.6))
S.add(...lamps)
const posts=[]
function daylight(dt){
 hour=(hour+dt/32)%24
 const t=(hour-6)*pi/12,s=Math.sin(t),day=clamp((s+.19)*2.9,0,1),noon=clamp(s*1.7,0,1)
 const u=sky.material.uniforms
 u.solar.value.set(Math.cos(t)*.58,s,-.73).normalize()
 u.zenith.value.set(0x101936).lerp(new T.Color(0x665b96),day).lerp(new T.Color(0x4198ca),noon)
 S.fog.color.set(0x273352).lerp(new T.Color(0xffab78),day).lerp(new T.Color(0xffe3c6),noon)
 sun.target.position.copy(here());sun.position.copy(here()).addScaledVector(u.solar.value,65)
 sun.intensity=Math.max(0,day*(.61+noon*.5));sun.castShadow=s>0
 ambient.intensity=.53+.36*day;ambient.color.set(0x829ada).lerp(new T.Color(0xfff8ed),day)
 ambient.groundColor.set(0x746689).lerp(new T.Color(0xb09088),day)
 if(day<1)posts.sort((a,b)=>a.distanceToSquared(here())-b.distanceToSquared(here()))
 lamps.forEach((l,i)=>{l.intensity=posts[i]?(1-day)*2.6:0;if(posts[i])l.position.copy(posts[i])})
 bulb.emissive.setRGB(1-day,.6*(1-day),.17*(1-day))
 windows.emissive.setRGB(.56*(1-day),.28*(1-day),.07*(1-day))
}
