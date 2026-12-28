
// Host schedules all intrusions. The pane never takes over the spotlight.
const camera=document.createElement('aside')
camera.id='camera'
camera.tabIndex=-1
camera.setAttribute('aria-label','Hall 03 camera')
camera.hidden=true
document.body.append(camera)
let hall=null,stageUntil=0,armedAt=0,sequence=0,scareRun=0
let lastVisit=0,firstOpen=0,breachAt=0,lastAmbush=-1
let lockedVisits=null,traceTimer
// The door locker alone sees the face peek out of the desktop. A closed
// feed can also mean a timeout, so wait for the confirmed visit in render.
function hallAfterimage(){
 const allowed=playing&&!s.ending&&!hunt&&!comfort.calm&&(live||status==='Local')
 if(!allowed){
  lockedVisits=null
  unschedule(traceTimer)
  $('#hallTrace')?.remove()
  return
 }
 if(hall||lockedVisits===null)return
 const escaped=s.visits===lockedVisits+1
 lockedVisits=null
 if(!escaped)return
 const trace=document.createElement('div')
 trace.id='hallTrace'
 trace.setAttribute('aria-hidden','true')
 main.before(trace)
 traceTimer=schedule(()=>trace.remove(),1050)
}
function corridor(n){return `<div class="scene corridor s${n}"></div>`}
function cameraClock(){
 const timer=camera.querySelector('[role=timer]')
 if(!timer)return
 const left=Math.max(0,stageUntil-gameNow()+(hall.frame===1&&!hall.latched?4600:0))
 timer.textContent=hall.untimed?'Untimed':Math.ceil(left/1000)+' s'
 camera.classList.toggle('urgent',left<4000)
}
function paintCamera(){
 const wasOpen=!camera.hidden
 if(playing&&(wasOpen||hall))toolbar()
 camera.hidden=!hall
 document.body.classList.toggle('breach',!!hall&&hall.frame===2)
 if(!hall){
  camera.classList.remove('urgent')
  camera.innerHTML=''
  if(wasOpen)clearDefenseFocus()
  return
 }
 if(me)stageUntil=hall.untimed?Infinity:gameNow()+hall.left
 const {frame,watch,latched}=hall
 lockedVisits=latched&&(!live||watch===me)?(s.visits||0):null
 $('#hallTrace')?.remove()
 unschedule(traceTimer)
 const actor=latched?1-watch:watch
 const yours=!live||actor===me
 const instruction=latched?'Cut feed':'Lock door'
 const top=frame?'<span role="timer" aria-live="off"></span>':'<span>02:17</span>'
 const status=!frame?'Watch the door':latched?'Locked · 2/2':frame===2?'At the door · 1/2':'Motion · 1/2'
 const label=(yours?'You':names[actor])+' · '+instruction
 // Keep the live button under a player's finger when the image changes.
 if(frame===2&&camera.querySelector('.corridor.s1')){
  camera.querySelector('.corridor').className='scene corridor s2'
  camera.querySelector('#camAction').textContent=status
 }else{
  camera.innerHTML=`<div class="camTop"><i></i> HALL / 03 ${top}</div>${corridor(frame)}<div id="camAction" role="status">${status}</div>${frame?`<button aria-describedby="camAction" ${yours?'':'disabled'}>${label}</button>`:`<div class="camIdle">${yours?'You go first':names[actor]+' goes first'}</div>`}`
 }
 camera.setAttribute('aria-label','Hall 03. '+status+(frame?'. '+label:''))
 cameraClock()
 if(s.story)focusDefense(camera.querySelector('button:enabled')||camera)
}
function shareCamera(){
 if(hall)hall.left=hall.untimed?null:Math.max(0,stageUntil-gameNow())
 paintCamera();send({cam:hall})
}
function clearCamera(){
 hall=null;armedAt=0;firstOpen=0;breachAt=0;lastVisit=gameNow()
 if(me)paintCamera();else shareCamera()
}
function startCamera(){
 if(me||hunt||hall||s.ending||!playing||(!live&&status!=='Local'))return
 hall={id:++sequence,watch:1-s.owner,frame:0,latched:false,untimed:!!(s.long&&s.untimed)}
 armedAt=0;stageUntil=gameNow()+2400+roll(3600)
 shareCamera()
}
function latch(who,id,step){
 if(!hall||me||hall.id!==id||!hall.frame||step!==hall.latched)return
 if(live&&who!==(step?1-hall.watch:hall.watch))return
 if(!step){
 hall.latched=true;hall.frame=1;stageUntil=hall.untimed?Infinity:gameNow()+7200
 if(s.long)playCue('bar');else effect('switch')
 shareCamera()
 }else{
 s.escapes++;s.visits=(s.visits||0)+1;heat=0
 clearCamera();quiet=gameNow()+10000
 if(s.story){effect('switch');storyMove('after');return}
 effect('switch');sync()
 if(s.visits===1||roll(3)===0)breachAt=gameNow()+1700+roll(3800)
 }
}
camera.onclick=e=>{
 if(!hall||!e.target.closest('button'))return
 if(me)send({bolt:hall.id,step:hall.latched})
 else latch(0,hall.id,hall.latched)
}
function observeOpen(a){
 if(me||s.ending||hunt||!playing||(!live&&status!=='Local'))return
 if(!Object.hasOwn(art,a)&&!/^photo[0-5]$/.test(a)&&a!=='close')return
 const now=gameNow()
 if(hall){
 if(!hall.latched&&hall.frame===0)stageUntil=Math.min(stageUntil,now+350)
 return
 }
 if(breachAt&&now>=breachAt){
 breachAt=0;ambush();return
 }
 if(!firstOpen)firstOpen=now
 if(!s.visits&&!armedAt&&now>=quiet)armedAt=now+4500+roll(5500)
 if(s.visits&&now>quiet&&now-lastVisit>17000&&roll(5)===0)startCamera()
}
function ambush(){
 const kind=pick([0,1,2].filter(k=>k!==lastAmbush))
 lastAmbush=kind;quiet=gameNow()+5700
 send({strike:kind});strike(kind)
}
function strike(kind){
 if(comfort.calm)return comfortStill()
 const run=++scareRun
 const layer=document.createElement('div')
 layer.id='strike';document.getElementById('strike')?.remove()
 document.body.append(layer)
 const rect=$('article')?.getBoundingClientRect()
 if(rect&&kind!==2)Object.assign(layer.style,{left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px'})
 const later=(ms,fn)=>schedule(()=>{if(run===scareRun)fn()},ms)
 const cover=()=>layer.removeAttribute('style')
 const frame=n=>layer.innerHTML=corridor(n)
 const impact=()=>{noise(.57,.26);tone(99,.7,0,.18);tone(397,.5,0,.055)}
 if(kind===0){
 frame(0);later(520,()=>frame(1));later(1330,()=>{frame(2);cover();impact()})
 later(1480,()=>frame(3));later(2060,()=>layer.innerHTML='');later(2580,()=>layer.remove())
 }else if(kind===1){
 layer.innerHTML=`<div class="recover">Restoring <b>${names[1-s.owner]}</b>…<br>1 of 2</div>`
 later(1070,()=>{cover();layer.remove();fx('visitor')})
 }else{
 layer.innerHTML=`<div class="recover">${names[s.owner]} is sharing this desktop with 3 guests.</div>`
 later(910,()=>layer.innerHTML='');later(1980,()=>{frame(3);impact()})
 later(2410,()=>layer.remove())
 }
}
setInterval(()=>{
 if(onBreak())return
 if(hall?.frame)cameraClock()
 if(me||!playing||hunt||s.ending||(!live&&status!=='Local'))return
 const now=gameNow()
 if(!hall){
 if(s.story)return
 if(armedAt&&now>armedAt&&now>quiet)startCamera()
 else if(breachAt&&now>breachAt+5600){breachAt=0;ambush()}
 return
 }
 if(hall.untimed&&hall.frame||now<stageUntil)return
 if(hall.frame===0){
 hall.frame=1;stageUntil=hall.untimed?Infinity:now+7200
 effect('knock');shareCamera()
 }else if(hall.frame===1&&!hall.latched){
 hall.frame=2;stageUntil=now+4600
 if(s.long)playCue('approach');else effect('switch')
 shareCamera()
 }else{
 const reason=hall.latched?
  'The door locked, but the feed stayed live. '+names[live?1-hall.watch:0]+', choose Cut feed as soon as the lock clicks.':
  'The door stayed open. '+names[live?hall.watch:0]+', choose Lock door when motion appears.'
 clearCamera()
 startHunt(0,true)
 if(hunt){hunt.dead=true;hunt.reason=reason;publishHunt();ambush()}
 }
},150)
