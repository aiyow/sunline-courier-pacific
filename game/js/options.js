// Browser-local preferences and cheats, independent of the campaign save.
let noHeat=false,safeCars=false
const defaults={look:1,gain:1,scale:1,redFX:true,assist:touch}
const preferences={...defaults}
const configKey='sunline.preferences.1'
function storeOptions(){
 try{localStorage.setItem(configKey,JSON.stringify({preferences,god,paceBoost,jumpBoost,safeCars}))}catch{}
}
function resetMods(){
 god=unlimited=noHeat=safeCars=false;paceBoost=jumpBoost=1
 heat(0);refreshSettings();storeOptions()
}
function applySettings(){
 if(typeof master!=='undefined'&&master)master.gain.value=muted?0:preferences.gain
 document.documentElement?.style.setProperty('--buttonFactor',preferences.scale)
 for(const id of ['look','gain','scale'])$(id+'V').textContent=Math.round(preferences[id]*100)+'%'
}
function refreshSettings(){
 for(const id of ['look','gain','scale'])$(id).value=preferences[id]*100
 for(const id of ['assist','redFX'])$(id).checked=preferences[id]
 for(const [id,value] of Object.entries({noHeat,safeCars,god,infinite:unlimited}))$(id).checked=value
 $('leap').value=jumpBoost;$('pace').value=paceBoost
 $('stars').value=wanted;$('starValue').textContent=wanted+'/6'
 $('hour').value=Math.floor(hour);$('hourValue').textContent=Math.floor(hour)+'h'
 applySettings()
}
try{
 const cfg=JSON.parse(localStorage.getItem(configKey)||'{}')
 Object.assign(preferences,cfg.preferences)
 god=!!cfg.god;unlimited=false;safeCars=!!cfg.safeCars;noHeat=false
 paceBoost=cfg.paceBoost||1;jumpBoost=cfg.jumpBoost||1
}catch{}
applySettings()
for(const id of ['look','gain','scale'])$(id).oninput=e=>{
 preferences[id]=+e.target.value/100;applySettings();storeOptions()
}
for(const id of ['redFX','assist'])$(id).onchange=e=>{preferences[id]=e.target.checked;storeOptions()}
$('defaults').onclick=()=>{Object.assign(preferences,defaults);refreshSettings();storeOptions()}
$('resetCheats').onclick=resetMods
$('noHeat').onchange=e=>{noHeat=e.target.checked;if(noHeat)heat(0);refreshSettings();storeOptions()}
$('safeCars').onchange=e=>{safeCars=e.target.checked;storeOptions()}
$('stars').oninput=e=>{
 noHeat=false;$('noHeat').checked=false;heat(+e.target.value)
 $('starValue').textContent=wanted+'/6';storeOptions()
}
$('hour').oninput=e=>{hour=+e.target.value;$('hourValue').textContent=hour+'h'}
for(const id of ['god','infinite','pace','leap'])$(id).addEventListener('change',storeOptions)
$('heal').onclick=()=>{hp=100;armor=50;showPanel();flash('Health and armor restored')}
$('fix').onclick=()=>{
 const a=driving?current:nearby()||current
 a.integrity=100;a.wreck=0;a.g.scale.y=1
 showPanel();flash(a.name+' repaired')
}
