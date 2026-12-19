'use strict'
const cube=cubeGeo,mats={}
function box(g,x,y,z,w,h,d,color){
 const o=new T.Mesh(cube,mats[color] ||= new T.MeshLambertMaterial({color}))
 o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o
}
function group(x,z){
 const g=new T.Group();S.add(g);g.position.set(x,0,z);return g
}
// Low-poly parts are merged once per rigid assembly to reduce draw calls.
const ballGeo=new T.SphereGeometry(.5,9,6),paint=new T.MeshLambertMaterial({vertexColors:true})
function shape(parent,geo,x,y,z,w,h,d,c){
 const o=box(parent,x,y,z,w,h,d,c)
 o.geometry=geo
 return o
}
function oval(g,...a){return shape(g,ballGeo,...a)}
function tube(g,x,y,z,w,h,d,c,ratio=1){
 return shape(g,new T.CylinderGeometry(.5*ratio,.5,1,12),x,y,z,w,h,d,c)
}
function joint(g,x,y,z){
 const j=new T.Group();j.position.set(x,y,z);g.add(j);return j
}
function merge(g){
 const pos=[],norm=[],rgb=[],indices=[]
 for(const o of [...g.children]){
  if(!o.isMesh||!o.material.isMeshLambertMaterial||o.material.map||o.material.vertexColors)continue
  o.updateMatrix()
  const geom=o.geometry.clone().applyMatrix4(o.matrix),a=geom.attributes,k=pos.length/3
  for(let i=0;i<a.position.count;i++)rgb.push(...o.material.color.toArray())
  pos.push(...a.position.array);norm.push(...a.normal.array)
  if(geom.index)for(const index of geom.index.array)indices.push(index+k)
  else for(let i=0;i<a.position.count;i++)indices.push(i+k)
  g.remove(o);geom.dispose()
 }
 const geo=new T.BufferGeometry()
 for(const [name,data] of Object.entries({position:pos,normal:norm,color:rgb}))geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 geo.setIndex(indices);const part=new T.Mesh(geo,paint);part.castShadow=true;part.receiveShadow=true;g.add(part)
}
const shade=new T.MeshBasicMaterial({color:0x23112a,transparent:true,opacity:.36,depthWrite:false})
function shadow(g,w,d){
 const o=new T.Mesh(new T.CircleGeometry(1,24),shade)
 o.rotation.x=-Math.PI/2;o.position.y=.055;o.scale.set(w,d,1);g.add(o);return o
}
// Articulated courier with a varsity jacket, cap, shades and satchel.
// Shared low-poly detailing for the courier and armed patrols.
function finishGun(g,kind){
 const len=[.38,.61,0,0,.96,1.04,1.37][kind]
 if(!len)return
 const metal=0x657481,black=0x141b26,brass=0xeeb950
 if(kind===6){
  for(const z of [-.28,.18,.51])tube(g,0,0,z,.208,.036,.208,metal).rotation.x=pi/2
  box(g,0,.13,-.13,.073,.14,.038,brass)
  return
 }
 const tip=-len*.55
 tube(g,0,0,tip,.095,.093,.095,metal).rotation.x=pi/2
 tube(g,0,0,tip-.05,.059,.01,.059,black).rotation.x=pi/2
 box(g,0,.106,-len*.28,.031,.055,.036,brass)
 for(const side of [-1,1]){
  box(g,side*.062,.009,len*.13,.014,.056,len*.24,metal)
  for(let j=0;j<4;j++)box(g,side*.064,0,-len*(.12+j*.058),.022,.118,.016,kind===4?0x9d5030:black)
 }
 box(g,0,-.143,-.004,.056,.02,.13,metal)
 box(g,0,-.102,-.066,.056,.09,.022,metal)
 if(kind===0)box(g,0,-.226,.111,.12,.037,.143,black)
 if(kind===1||kind===5){
  box(g,0,-.245,-.111,.108,.045,.14,metal)
  for(let i=0;i<5;i++)box(g,0,.093,-.1+i*.039,.127,.022,.018,black)
 }
 if(kind===4||kind===5)box(g,0,-.06,.526,.154,.23,.048,black)
 if(kind===5)tube(g,0,.139,.14,.09,.022,.09,0x43edec).rotation.x=pi/2
}
function sidearm(elbow){
 const gun=joint(elbow,0,-.427,.106)
 gun.rotation.x=-pi/2
 const len=.38
 box(gun,0,0,0,.113,.125,len*.76,0x1d2533)
 box(gun,0,.066,0,.119,.038,len*.7,0x899aaa)
 box(gun,0,-.135,.098,.093,.225,.115,0x292130)
 tube(gun,0,0,-len*.4,.074,len*.32,.074,ink).rotation.x=pi/2
 finishGun(gun,0);merge(gun)
 return gun
}
function person(x,z,color,role="civilian",id=0){
 const g=group(x,z),hero=role==="player",guide=role==="guide",officer=role==="police",shorts=hero||(!officer&&id%2===0)
 const skin=hero?0xa05b3e:pick([0xb26b48,0xda9466,0x8d4e34,0xc88763]),ink=0x1b1928,jeans=officer?0x14223a:pick([0x263143,0x392d37,0x50494b,0x354667])
 shadow(g,.53,.34)
 const body=joint(g,0,0,0)
 g.body=body;g.legs=[];g.arms=[]
 tube(body,0,1.19,0,.47,.59,.33,color,1.29)
 oval(body,0,1.46,0,.59,.21,.36,color)
 tube(body,0,.92,0,.5,.095,.344,ink)
 tube(body,0,1.55,0,.2,.2,.19,skin)
 oval(body,0,1.76,0,.36,.44,.367,skin)
 oval(body,0,1.675,-.035,.308,.245,.31,skin)
 oval(body,0,1.748,-.181,.064,.078,.06,skin)
 oval(body,0,1.875,.02,.38,.26,.39,ink)
 box(body,0,1.642,-.187,.108,.017,.016,0x572c29)
 box(body,0,1.79,-.185,.2,.026,.03,ink)
 if(guide)oval(body,0,1.64,.165,.45,.71,.22,ink)
 if(officer||(!hero&&!guide&&id%3===1)){
  tube(body,0,1.94,0,.422,.139,.42,officer?ink:color,.86)
  oval(body,0,1.89,-.18,.416,.038,.35,ink)
 }
 if(officer){
  box(body,0,1.18,0,.56,.39,.395,0x17263d)
  box(body,.118,1.288,-.21,.085,.096,.02,0xf3c35b)
  box(body,0,1.29,.21,.32,.064,.02,white)
 }
 if(role==='gang')tube(body,0,1.573,0,.35,.122,.334,0xff933a,1.07)
 if(hero){
  tube(body,0,1.938,0,.42,.135,.42,ink,.85)
  oval(body,0,1.998,0,.36,.062,.36,ink)
  oval(body,0,1.88,-.185,.413,.034,.34,ink)
  box(body,0,1.94,-.205,.082,.067,.018,white).rotation.z=.5
  tube(body,0,1.49,0,.32,.064,.29,white)
  tube(body,0,.968,0,.524,.035,.366,white)
  for(const side of [-1,1]){
   box(body,.262*side,1.21,0,.039,.52,.157,white).rotation.z=-side*.108
  }
  const jersey=material(texture(192,192,(ctx,w,h)=>{
   ctx.fillStyle='#a52826';ctx.fillRect(0,0,w,h)
   ctx.textAlign='center';ctx.fillStyle='#fff2bd';ctx.font='900 32px Arial';ctx.fillText('KANTO',96,39)
   ctx.font='italic 1000 154px Arial';ctx.fillText('17',90,174,174)
  }))
  for(let s of [-1,1]){
   const decal=new T.Mesh(new T.PlaneGeometry(.368,.38),jersey)
   decal.rotation.y=s<0?pi:0
   decal.position.set(0,1.26,s*.201);body.add(decal)
  }
  box(body,.167,1.002,.18,.29,.16,.15,ink)
  box(body,.167,1.022,.26,.212,.035,.015,0xf6be38)
 }
 for(let s of [-1,1]){
  oval(body,s*.178,1.74,0,.068,.108,.066,skin)
  oval(body,s*.087,1.785,-.17,.161,.097,.059,ink)
  box(body,s*.087,1.805,-.199,.081,.012,.007,0x7494ae)
  const leg=joint(g,.128*s,.925,0),shin=joint(leg,0,-.42,0)
  g.legs.push({leg,shin,s})
  tube(leg,0,-.19,0,.212,.48,.239,jeans,1.15)
  oval(leg,0,-.42,0,.217,.204,.235,jeans)
  tube(shin,0,-.18,0,.174,.39,.197,shorts?skin:jeans,1.26)
  oval(shin,0,-.385,-.046,.212,.174,.34,white)
  box(shin,0,-.445,-.04,.204,.052,.325,ink)
  box(shin,0,-.378,-.078,.213,.038,.123,color)
  const arm=joint(body,s*.292,1.435,0),sleeve=hero?skin:color
  g.arms.push({arm,s})
  oval(arm,0,-.025,0,.2,.23,.246,sleeve)
  tube(arm,0,-.175,0,.157,.325,.192,sleeve,1.22)
  const elbow=joint(arm,0,-.326,0);elbow.rotation.x=.23
  tube(elbow,0,-.115,0,.134,.29,.155,skin,1.23)
  tube(elbow,0,-.25,0,.14,.065,.16,color)
  oval(elbow,0,-.33,0,.132,.181,.146,skin)
  if(s===1&&officer)g.sidearm=sidearm(elbow)
  arm.elbow=elbow;merge(elbow);merge(arm);merge(leg);merge(shin)
 }
 merge(body)
 g.userData={role,hp:officer?125:100,phase:id*1.13,hit:0,kick:0,fall:0}
 return g
}
// Motion and interaction poses. Combat can drive hit, kick, hp and aim.
function pose(g,dt,pace,aim=false){
 const a=g.userData
 a.phase+=pace*dt*(pace>6?1.75:2.5)
 a.hit=Math.max(0,a.hit-dt*4);a.kick=Math.max(0,a.kick-dt*9)
 if(a.hp<=0||a.knocked){
  a.fall=Math.min(1,a.fall+dt*2.3)
  g.rotation.x=-pi*.49*a.fall;g.position.y=.23*a.fall;return
 }
 const strength=Math.min(1,pace/3.7),wave=Math.sin(a.phase)*strength,running=pace>6,air=g===player&&!support&&p.y>.02
 g.body.position.y=Math.abs(wave)*.04+Math.sin(seconds*2.7+a.phase)*.007
 g.body.rotation.set(a.hit*.29+(running?-.09:0),aim?0:wave*.13,a.hit*.14)
 for(const {arm,s} of g.arms){
  arm.rotation.set(aim?1.30-(g===player?pitch:0)+a.kick*.18:air?.43:-s*wave*.69-.07,aim?s*(g.sidearm&&s===1?.04:.26):0,s*(air?.62:.105))
  arm.elbow.rotation.x=aim?.27:running?1:.21
 }
 for(const {leg,shin,s} of g.legs){
  leg.rotation.set(air?s*.41+.29:s*wave*(running?.88:.57)+.06,0,.068*s)
  shin.rotation.x=air?-.71:-.09-Math.max(0,s*Math.cos(a.phase))*(running?1.19:.64)*strength
 }
}
function walk(g,t){pose(g,0,t?3:0)}
