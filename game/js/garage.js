// Parked transport at Liga Court. Local forward is -Z; dimensions in metres.
const rides=[]
function registerRide(name,g,tires,width,length,height,kg,limit,turn,pitch,horn){
 const ride={name,g,tires,width,length,height,kg,limit,turn,pitch,horn,
  integrity:100,home:g.position.clone(),bounds:new T.Box3(),lastCrash:-2}
 rides.push(ride)
 return ride
}
registerRide('Coupe',car,wheels,2.25,4.5,1.5,1340,32,2.1,1,318)
function tire(g,tires,x,z,r,slim=false){
 const w=joint(g,x,r,z)
 tires.push(w)
 for(const [size,width,c] of [[r*2,slim?.16:.32,rubber],[r*1.39,slim?.18:.34,silver],[r*.91,slim?.2:.36,glass]]){
  tube(w,0,0,0,size,width,size,c).rotation.z=pi/2
 }
 for(let k=0;k<3;k++)box(w,0,0,0,slim?.22:.38,.045,r*1.18,silver).rotation.x=k*pi/3
 merge(w)
}
function badge(g,x,y,z,text,bg,angle=0){
 const mat=material(texture(384,80,(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle='#fff4b2';c.font='italic 900 55px Arial'
  c.textAlign='center';c.fillText(text,192,60,360)
 }))
 const panel=new T.Mesh(new T.PlaneGeometry(1.72,.35),mat)
 panel.position.set(x,y,z);panel.rotation.y=angle;g.add(panel)
}
function coach(name,x,z,painted){
 const g=group(x,z),tires=[],jeep=name==='Jeepney',van=name==='Van'
 const L=jeep?5.9:van?5.05:4.32,H=jeep?2.53:van?2.29:1.52,W=jeep?2.18:van?2.06:1.9
 const end=L/2,front=jeep?1.17:van?.52:.94,back=van||jeep?.12:.83
 const cabin=L-front-back,mid=(front-back)/2
 shadow(g,W*.66,L*.56)
 box(g,0,.68,0,W,.74,L,painted)
 box(g,0,.32,0,W+.05,.18,L+.08,silver)
 box(g,0,(H+1)/2,mid,W-.14,H-1,cabin,glass)
 box(g,0,H,mid,W-.03,.14,cabin+.12,jeep?silver:painted)
 for(let s of [-1,1]){
  for(const t of [-1,1]){
   tire(g,tires,s*(W/2-.08),t*L*.325,jeep?.45:.36)
   box(g,s*W*.34,.76,t*(end+.014),.45,.17,.046,t<0?white:0xf42d34)
  }
  for(let k=0;k<=(jeep?6:2);k++){
   box(g,s*(W/2-.06),(H+1)/2,mid-cabin/2+.06+(cabin-.12)*k/(jeep?6:2),.094,H-1,.105,painted)
  }
  box(g,s*W/2,.96,0,.034,.092,L-.15,jeep?0xe54121:white)
  oval(g,s*(W/2+.07),1.32,-end+front,.28,.21,.22,silver)
  if(jeep){
   for(let h of [1.19,1.36,1.92,2.32,2.72])box(g,s*W/2,h,mid,.066,.056,cabin,silver)
   box(g,s*W/2,2.18,mid,.09,.3,cabin,0x008b82)
   box(g,s*.81,1.55,end-.09,.46,1.09,.25,painted)
   box(g,s*.52,1.65,end+.08,.066,1.66,.066,silver)
  }
  if(van)box(g,s*(W/2-.06),1.62,.89,.11,1.33,2.89,painted)
 }
 if(jeep){
  badge(g,0,2.24,end+.021,'TONDO • PIER 04','#10625f')
  badge(g,0,2.24,-end+front-.013,'PIER 04 • TONDO','#a1222c',pi)
  box(g,0,.39,end+.15,1.33,.1,.35,silver)
  for(let i=-4;i<=4;i++)box(g,i*.11,.75,-end-.06,.048,.49,.09,silver)
  for(let i=-2;i<=2;i++)box(g,0,2.68,mid+i*.91,W,.052,.054,silver)
  tube(g,.81,1.07,end+.045,.64,.23,.64,rubber).rotation.x=pi/2
 }else{
  box(g,0,.57,-end-.04,1,.23,.08,rubber)
  box(g,0,.7,end+.03,.51,.19,.04,white)
  if(van)box(g,0,1.64,end-.05,1.87,1.23,.15,painted)
 }
 merge(g)
 if(jeep)registerRide(name,g,tires,2.35,6.35,2.78,2730,18,1.28,.59,190)
 else if(van)registerRide(name,g,tires,2.2,5.16,2.36,2180,21,1.51,.72,248)
 else registerRide(name,g,tires,2.05,4.42,1.6,1530,26,1.83,.92,356)
}
function bike(side,x,z){
 const g=group(x,z),tires=[],u=side?-.52:0,c=side?0x16a999:0xeb4432
 shadow(g,side?1.24:.56,1.36)
 for(const t of [-1,1])tire(g,tires,u,t*.82,.345,true)
 box(g,u,.57,0,.35,.39,1.23,rubber)
 oval(g,u,.94,-.29,.54,.44,.9,c)
 oval(g,u,.92,.39,.48,.18,.97,rubber)
 for(let s of [-1,1]){
  tube(g,u+s*.134,.74,-.735,.061,.93,.061,silver).rotation.x=.21
  tube(g,u+s*.206,.45,.49,.115,.9,.115,silver).rotation.x=pi/2
 }
 box(g,u,1.26,-.59,.88,.058,.076,rubber)
 oval(g,u,1.08,-.847,.35,.3,.23,white)
 box(g,u,.87,.92,.25,.13,.12,0xe62727)
 if(side){
  tire(g,tires,1,.44,.35,true)
  box(g,.43,.65,.12,1.05,.45,1.82,c)
  box(g,.44,1.06,.86,.99,.84,.15,glass)
  box(g,.44,1.46,-.72,1,.55,.055,glass)
  for(let s of [-1,1])for(let k of [-1,1])box(g,.44+s*.46,1.29,.1+k*.78,.056,1.28,.056,silver)
  box(g,.03,1.92,.1,2.1,.13,1.96,0xffc538)
  box(g,.43,.84,1.035,.95,.48,.065,0xffc538)
  badge(g,.44,.85,1.08,'017','#a43420')
  g.children[g.children.length-1].scale.setScalar(.43)
 }
 merge(g)
 if(side)registerRide('Tricycle',g,tires,2.14,2.48,2,486,16,2.49,1.42,512)
 else registerRide('Motorcycle',g,tires,.84,2.37,1.4,235,34,2.75,1.83,610)
}
coach('Jeepney',8.25,39,0xf4b718)
bike(true,13,41)
bike(false,12,8)
coach('Sedan',29,14,0xc23445)
coach('Van',29,32,0xe6dec4)
