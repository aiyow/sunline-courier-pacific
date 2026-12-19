// Prefer native fullscreen + landscape. Embedded Android browsers sometimes
// reject one of these calls. In that case rotate the viewport and input together.
let immersive=false,turned=false,locking=false
function screenActive(){return document.fullscreenElement||document.webkitFullscreenElement}
function layoutScreen(){
 turned=immersive&&hasTouch&&innerHeight>innerWidth
 document.body.classList.toggle('sideways',turned)
 const title=immersive?'Exit fullscreen':'Fullscreen'
 $('expand').setAttribute('aria-label',title)
 $('expand').title=title
 $('expand').textContent=immersive?'↙':'⛶'
 $('fullStart').textContent='⛶  '+title
 $('fullPause').textContent=title
 fit()
}
function unlockScreen(){
 immersive=false
 try{screen.orientation?.unlock?.()}catch{}
 $('fullHelp').hidden=true
 layoutScreen()
}
async function lockLandscape(){
 if(!hasTouch||!screen.orientation?.lock||locking)return
 locking=true
 try{await screen.orientation.lock('landscape')}catch{}
 finally{locking=false;layoutScreen()}
}
async function toggleScreen(){
 const root=document.documentElement
 if(immersive||screenActive()){
  if(screenActive())try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}
  unlockScreen();return
 }
 immersive=true
 try{
  const request=root.requestFullscreen||root.webkitRequestFullscreen
  await request.call(root,{navigationUI:'hide'})
 }catch{
  $('fullHelp').firstChild.textContent='Browser bars are still visible. Open in Chrome for native fullscreen. '
  $('fullHelp').hidden=false
  if(!hasTouch)immersive=false
 }
 layoutScreen()
 if(immersive)lockLandscape()
}
for(const id of ['fullStart','fullPause','expand'])$(id).onclick=toggleScreen
$('dismissFull').onclick=()=>$('fullHelp').hidden=true
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>{
 if(!screenActive()){unlockScreen();return}
 immersive=true;layoutScreen();lockLandscape()
})
addEventListener('resize',layoutScreen)
addEventListener('orientationchange',()=>setTimeout(layoutScreen,120))
