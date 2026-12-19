// Gesture-unlocked Web Audio. No media fetches or competing play promises.
let skidVolume,audio,master,engine,volume,muted=false,street,sirenAt=0
function unlock(){
 if(!audio){
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return
  try{
   audio=new AC()
   master=audio.createGain();master.gain.value=preferences.gain;master.connect(audio.destination)
   volume=audio.createGain();volume.gain.value=0;volume.connect(master)
   engine=audio.createOscillator();engine.type='triangle';engine.connect(volume);engine.start()
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter()
   src.buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
   const data=src.buffer.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   street=audio.createGain();street.gain.value=0;street.connect(master)
   const band=audio.createBiquadFilter()
   band.type='bandpass';band.frequency.value=1450;band.Q.value=4
   skidVolume=audio.createGain();skidVolume.gain.value=0
   src.connect(band);band.connect(skidVolume);skidVolume.connect(master)
   filter.frequency.value=580;src.loop=true;src.connect(filter);filter.connect(street);src.start()
  }catch{audio=null;return}
 }
 if(audio.state!=='running')audio.resume().catch(()=>{})
}
function sample(name){effect(name)}
function mix(){
 if(!audio)return
 const t=audio.currentTime
 skidVolume.gain.setTargetAtTime(driving&&sliding?.22:0,t,.055)
 engine.frequency.setTargetAtTime(current.pitch*(64+Math.abs(speed)*4.2),t,.06)
 volume.gain.setTargetAtTime(driving?.19:0,t,.04)
 street.gain.setTargetAtTime(.047+.014*Math.sin(time),t,.4)
 if(wanted&&time>sirenAt){effect('siren');sirenAt=time+2.1}
}
$('test').onclick=()=>{unlock();sample('welcome');$('test').textContent=audio?'♫ Test again':'Audio unavailable'}
$('sound').onclick=()=>{
 unlock();muted=!muted
 if(master)master.gain.value=muted?0:preferences.gain
 $('sound').textContent=muted?'Unmute':'Mute'
 if(!muted)sample('welcome')
}
onblur=()=>{clearInput();if(volume)volume.gain.value=0}
document.onvisibilitychange=()=>{
 clearInput();last=performance.now()
 if(document.hidden)audio?.suspend().catch(()=>{})
 else if(audio)unlock()
}
// Synthesized transients, vehicle horns and per-weapon envelopes.
function effect(name){
 if(!audio||muted||!master)return
 const t=audio.currentTime
 function tone(hz,end,len,amp,type='sine',delay=0){
  const o=audio.createOscillator(),g=audio.createGain(),start=t+delay
  o.type=type;o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+len)
  g.gain.setValueAtTime(amp,start);g.gain.exponentialRampToValueAtTime(.001,start+len)
  o.connect(g);g.connect(master);o.start(start);o.stop(start+len)
 }
 function noise(len,cut,amp){
  const src=audio.createBufferSource(),g=audio.createGain(),filter=audio.createBiquadFilter()
  src.buffer=audio.createBuffer(1,Math.ceil(len*audio.sampleRate),audio.sampleRate)
  const data=src.buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  filter.frequency.value=cut;g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.001,t+len)
  src.connect(filter);filter.connect(g);g.connect(master);src.start(t)
 }
 if(['welcome','accept','pickup','reward'].includes(name)){
  const tune={welcome:[330,440,660],accept:[494,740],pickup:[880],reward:[392,494,587,784]}[name]
  tune.forEach((f,i)=>tone(f,f,.42,.22,'triangle',i*.11))
 }else if(name==='click')tone(780,470,.085,.15)
 else if(name==='step'){noise(.12,910,.26);tone(128,71,.098,.13)}
 else if(name==='jump')tone(150,430,.23,.17,'triangle')
 else if(name==='start')tone(45,130,.54,.2,'triangle')
 else if(name==='siren'){tone(520,950,.9,.065,'sine');tone(950,520,.85,.065,'sine',.79)}
 else if(name==='pistol'){noise(.32,5200,.89);tone(290,57,.25,.37,'triangle')}
 else if(name==='burst'){noise(.16,4200,.76);tone(231,70,.13,.31,'square')}
 else if(name==='boom'){noise(1.1,1800,1.1);tone(160,30,1,.72,'triangle')}
 else if(name==='RPG'){noise(.66,1100,.9);tone(365,82,.51,.38)}
 else if(name==='Grenade')tone(890,530,.13,.14,'square')
 else if(name==='horn'){
  for(const k of [1,1.25])tone(current.horn*k,current.horn*k*.98,.65,.2,'sawtooth')
 }else if(name==='reload'){
  tone(820,320,.105,.16,'square');tone(1210,480,.11,.14,'square',.25);noise(.15,4200,.27)
 }else if(name==='Pistol')sample('pistol')
 else if(name==='SMG')sample('burst')
 else if(name==='Shotgun'){noise(.68,2800,.96);tone(164,39,.54,.64,'triangle')}
 else if(name==='Rifle'){noise(.39,6200,.79);tone(286,68,.31,.48,'sawtooth')}
 else if(name==='crash'){noise(.56,1400,.9);tone(180,39,.35,.54,'triangle')}
 else {noise(.18,880,.39);tone(name==='Bat'?360:155,54,.19,.36,'triangle')}
}
