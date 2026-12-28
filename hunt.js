
// The host owns the clock. Send snapshots only on changes; each screen interpolates the countdown.
const roll=n=>Math.floor(Math.random()*n)
const pick=arr=>arr[roll(arr.length)]
const panel=document.createElement('div'),trace=document.createElement('aside'),ghost=document.createElement('div')
panel.id='danger';trace.id='trace';ghost.id='ghost'
panel.tabIndex=-1
panel.setAttribute('role','dialog')
panel.setAttribute('aria-labelledby','defenseTitle')
panel.setAttribute('aria-describedby','defenseGuide')
panel.hidden=trace.hidden=ghost.hidden=true
document.body.append(trace,ghost,panel)
let hunt=null,deadline=0,heat=0,quiet=0,lastMode=-1,serial=0,lastGlitch=0
const sigils=['◆','▲','●','✚']
const sigilNames=['diamond','triangle','circle','cross']
function focusDefense(el){
 // The access dialog may close in a mutation observer after the remote alert arrives.
 queueMicrotask(()=>{if(el?.isConnected&&el!==document.activeElement)el.focus({preventScroll:true})})
}
function clearDefenseFocus(){
 if(!s.story)return
 requestAnimationFrame(()=>{
  if(!hunt&&!hall&&document.activeElement===document.body)
   focusDefense(main.querySelector('.storyActions button:enabled')||$('#help'))
 })
}
function publishHunt(){
 if(hunt)hunt.left=hunt.untimed?null:Math.max(0,deadline-performance.now())
 send({danger:hunt,heat})
 showHunt()
}
function receiveHunt(m){
 hunt=m.danger;heat=m.heat;deadline=hunt?.untimed?Infinity:performance.now()+(hunt?.left||0)
 showHunt()
}
function showHunt(){
 trace.hidden=true
 trace.textContent=heat>77?'● IN THE ROOM':heat>48?'◉ FOOTSTEPS':'◌ LISTENING'
 trace.style.setProperty('--heat',heat+'%')
 const wasOpen=!panel.hidden
 panel.hidden=!hunt
 main.inert=dock.inert=tools.inert=!!hunt
 if(!hunt){
  holding=null;localHold=false
  if(panel.childElementCount)panel.innerHTML=''
  if(wasOpen)clearDefenseFocus()
  return
 }
 if(document.activeElement?.matches('input'))document.activeElement.blur()
 mark=null;ghost.hidden=true
 const h=hunt
 const previous=panel.contains(document.activeElement)?document.activeElement.dataset.defense:null
 let title,body,buttons='',note=''
 if(h.dead){
 holding=null;localHold=false;title='It found you.'
 body=h.reason||'You ran out of time.'
 buttons=me?'<p role="status">Waiting for '+names[0]+' to retry…</p>':'<button data-defense="retry">'+(s.story?'Retry encounter':'Retry chapter')+'</button>'
 }else if(h.mode===0){
 const who=live?(h.first+h.step)%2:0
 title='Bolt the door'
 body='Match the bright symbol.'+(live?' Take turns.':'')+'<br>'+names[who]+' · '+(who===me?'Your move':'Wait')+' · '+(h.step+1)+'/5'
 note=h.miss?'Wrong mark'+(h.untimed?'':' · −1.3 s')+' · Try again':'Tap a mark or press 1–4'
 buttons='<div class="runes" aria-label="Match '+sigilNames[h.code[h.step]]+'">'+h.code.map((v,i)=>`<b aria-hidden="true" class="${i===h.step?'now':i<h.step?'done':''}">${sigils[v]}</b>`).join('')+'</div>'+sigils.map((v,i)=>`<button data-defense="${i}" aria-label="${i+1} ${sigilNames[i]}" ${who===me?'':'disabled'}><small>${i+1}</small> ${v}</button>`).join('')
 }else if(h.mode===1){
 title='Kill the lights'
 body='Turn off the monitors marked YOU.<br>Tap them or press their numbers.'
 const left=h.tiles.filter(v=>v===me).length
 note=left?left+' left for you · '+h.tiles.filter(v=>v<0).length+'/8 dark':'Your side is dark · Waiting for '+names[1-me]
 buttons='<div class="screens">'+h.tiles.map((v,i)=>`<button data-defense="${i}" class="${v===me?'lit':''}" ${v!==me?'disabled':''}>${v<0?'✓':v===me?'YOU '+(i+1):names[v]}</button>`).join('')+'</div>'
 }else{
 if(wasOpen&&$('#hold'))return
 title='Hold your breath'
 body='Hold '+(live?'together ':'')+'for two seconds.<br>'+(comfort.toggle?'Tap or press Space to start or release.':'Keep the button or Space pressed.')
 buttons=`<button id="hold" data-defense="hold" aria-pressed="false" aria-keyshortcuts="Space">Hold</button><p id="hands" role="status"></p><progress id="breath" aria-label="Time held" max="2000" value="0"></progress>`
 }
 const clock=h.untimed?'<small class="noClock">No time limit</small>':'<div class="life"><i></i></div><output role="timer" aria-live="off"></output>'
 panel.innerHTML=`<div class="panic"><small>STILLWATER / CONNECTION HIJACKED</small><h1 id="defenseTitle">${title}</h1><p id="defenseGuide">${body}</p>${buttons}${note?`<p class="defenseNote" role="status">${note}</p>`:''}${h.dead?'':clock}</div>`
 panel.classList.toggle('missed',!!h.miss&&!h.dead)
 if(h.dead){panel.style.setProperty('--near',1);panel.classList.remove('urgent')}
 else drawDefense(performance.now())
 const focus=panel.querySelector('[data-defense="'+previous+'"]:enabled')||panel.querySelector('button:enabled')||panel
 focus.setAttribute('aria-describedby','defenseTitle defenseGuide'+(h.mode===0&&!h.dead?' currentMark':''))
 if(h.mode===0&&!h.dead){
  const mark=panel.querySelector('.runes')
  mark.id='currentMark';mark.setAttribute('role','img')
 }
 focusDefense(focus)
}
function startHunt(mode=pick([0,1,2].filter(i=>i!==lastMode)),caughtInHall=false){
 if(me||hunt||hall||!playing||s.ending||(!live&&status!=='Local'))return
 breachAt=0;armedAt=0;lastMode=mode
 const duration=[17500,13500,11500][mode]+(s.level<3?4000:0)
 const tiles=Array.from({length:8},(_,i)=>live?i%2:0)
 for(let i=7;i>0;i--){let j=roll(i+1);[tiles[i],tiles[j]]=[tiles[j],tiles[i]]}
 hunt={id:++serial,mode,duration,step:0,first:roll(2),tiles,code:Array.from({length:5},()=>roll(4)),hands:[false,false],held:0}
 hunt.untimed=!!(s.long&&s.untimed)
 deadline=hunt.untimed?Infinity:performance.now()+duration
 if(!caughtInHall){effect('knock');publishHunt()}
}
function escapeHunt(){
 if(s.story){hunt=null;publishHunt();return storyMove(({powertrial:'powerout',sealtrial:'postbolt'})[s.beat]||'breathe')}
 s.escapes++;heat=0;quiet=performance.now()+13500;if(roll(3)===0)breachAt=performance.now()+2200
 hunt=null;publishHunt();effect('ping');sync()
}
function caught(){
 const h=hunt
 if(h.mode===0){
  h.reason='The bolt stopped at mark '+(h.step+1)+' of 5. '+(live?'Wait for your name, then match the bright mark.':'Match the bright mark.')+' Each wrong mark costs 1.3 seconds.'
 }else if(h.mode===1){
  const lit=h.tiles.filter(v=>v!==-1).length
  h.reason=lit+(lit===1?' monitor stayed lit. ':' monitors stayed lit. ')+'Tap every tile marked YOU on '+(live?'both screens.':'your screen.')
 }else{
  h.reason=(live?'Your holds didn’t overlap for two seconds. Start together':'The hold ended too soon. Hold for two seconds')+' and wait for the bar to fill.'
 }
 hunt.dead=true;publishHunt();effect(pick(['visitor','face']))
}
function resolveDefense(now){
 // A release or the last frame can arrive between ticks. Count a completed hold first.
 if(hunt.held&&hunt.held+2000<=Math.min(now,deadline)){escapeHunt();return true}
 if(now>=deadline){caught();return true}
 return false
}
function defend(who,key,id){
 const h=hunt
 if(!h||h.id!==id||me)return
 if(h.dead){
 if(who===0&&key==='retry'){
 if(s.story){
 hunt=null;publishHunt()
 return storyMove(({powertrial:'circuit',sealtrial:'buttonwall',guard:'hallway'})[s.beat]||'chase')
 }
 const {level,escapes,visits}=s
 s={...fresh(),level,escapes,visits,photo:level>=4?4:0}
 ink=[];hunt=null;heat=0;quiet=performance.now()+18000;publishHunt();sync()
 }
 return
 }
 const now=performance.now()
 if(resolveDefense(now))return
 if(h.mode===0&&/^[0-3]$/.test(key)&&(!live||who===(h.first+h.step)%2)){
 h.miss=+key!==h.code[h.step]
 if(!h.miss){h.step++;effect('switch')}else{
  if(!h.untimed)deadline-=1300
  if(resolveDefense(now))return
  effect('knock')
 }
 if(h.step===5)return escapeHunt()
 }else if(h.mode===1&&/^[0-7]$/.test(key)&&h.tiles[key]===who){
 h.tiles[key]=-1;effect('switch')
 if(h.tiles.every(v=>v===-1))return escapeHunt()
 }else if(h.mode===2&&['hold','release'].includes(key)){
 if(h.hands[who]===(key==='hold'))return
 h.hands[who]=key==='hold'
 h.held=h.hands[0]&&(!live||h.hands[1])?now:0
 send({hands:h.hands,id:h.id});return
 }else return
 publishHunt()
}
function defense(k){
 if(!hunt)return
 if(me)send({defense:k,id:hunt.id});else defend(0,k,hunt.id)
}
let holding=null,localHold=false
function setHold(down){
 if(hunt?.mode!==2||hunt.dead||down===localHold)return
 localHold=down
 defense(down?'hold':'release')
 if(hunt&&!hunt.dead)drawDefense(performance.now())
}
panel.onclick=e=>{
 const k=e.target.closest('[data-defense]')?.dataset.defense
 if(k==='hold'){
  if(comfort.toggle)setHold(!localHold)
 }else if(k)defense(k)
}
panel.onpointerdown=e=>{
 if(e.target.id!=='hold'||comfort.toggle||holding!==null||!e.isPrimary||e.button!==0)return
 e.preventDefault();holding=e.pointerId
 e.target.setPointerCapture(e.pointerId);setHold(true)
}
function releaseHold(){
 holding=null
 setHold(false)
}
panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=e=>{if(e.pointerId===holding)releaseHold()}
window.addEventListener('blur',releaseHold)
function flicker(type){
 if(comfort.calm)return comfortStill()
 ghost.hidden=false
 ghost.className='glitch'+type
 ghost.innerHTML=[scene(2),'<b>Stillwater Drive</b><br>Unable to eject. Someone is using your files.',scene(3),'<b>'+names[1-s.owner]+' is typing…</b><br>don’t turn around',scene(2),'<b>↖</b><span>Guest 03</span>','<b>Stillwater OS / Recovery</b><br>Restoring a third user…<progress></progress>'][type]
 noise(.28,.055);tone(59,.8,0,.09)
 setTimeout(()=>{ghost.hidden=true},[1800,2900,260,2500,3300,3600,2650][type])
}
function stir(amount){
 if(s.story)return
 if(me||!playing||!s.level||s.ending||hunt||hall||breachAt||(!live&&status!=='Local'))return
 const now=performance.now()
 if(now<quiet)return
 heat=Math.min(100,heat+amount)
 if(heat>=100)return roll(3)===0||!s.visits?startCamera():startHunt()
 if(now-lastGlitch>9000&&heat>23&&roll(100)<(amount>3?52:9)){
 const type=pick([1,3,5,6]);lastGlitch=now;flicker(type);send({glitch:type})
 }
 send({heat});showHunt()
}
setInterval(()=>stir(1.1+s.level*.13+Math.random()*.65),1000)
function drawDefense(now){
 const left=Math.max(0,deadline-now)
 const ratio=hunt.untimed?1:Math.min(1,left/hunt.duration)
 panel.style.setProperty('--near',1-ratio)
 panel.classList.toggle('urgent',left<4000)
 if(!hunt.untimed){
  panel.querySelector('.life i').style.width=ratio*100+'%'
  panel.querySelector('output').textContent=(left/1000).toFixed(1)+' s'
 }
 if(hunt.mode===2){
 const btn=$('#hold')
 const label=localHold?(comfort.toggle?'TAP TO RELEASE':'HOLDING…'):(comfort.toggle?'TAP TO HOLD':'PRESS & HOLD')
 if(btn.textContent!==label){
  btn.textContent=label
  btn.setAttribute('aria-pressed',String(localHold))
 }
 const hands=names.slice(0,live?2:1).map((n,i)=>n+((i===me?localHold:hunt.hands[i])?' ● holding':' ○ ready')).join('  /  ')
 if($('#hands').textContent!==hands)$('#hands').textContent=hands
 $('#breath').value=hunt.held?now-hunt.held:0
 }
 if(!hunt.untimed&&!comfort.calm&&now-(hunt.beat||0)>350+ratio*660){tone(72,.23,0,.105);tone(58,.22,.14,.07);hunt.beat=now}
}
setInterval(()=>{
 if(!hunt||hunt.dead)return
 const now=performance.now()
 if(!me&&resolveDefense(now))return
 drawDefense(now)
},65)


window.addEventListener('keydown',e=>{
 if(!playing||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input'))return
 const key=e.key.toLowerCase()
 if(hunt){
 if(hunt.dead)return
 if(hunt.mode===2&&(key===' '||key==='enter'&&e.target.id==='hold')){
  e.preventDefault()
  if(e.repeat||holding!==null)return
  if(comfort.toggle)setHold(!localHold)
  else{holding=key;setHold(true)}
 }else if(hunt.mode!==2&&/^[1-8]$/.test(key)){
  e.preventDefault()
  if(!e.repeat)defense(String(+key-1))
 }
 return
 }
 if(hall&&s.story)return
 if(s.owner!==me||e.repeat)return
 if(key==='p'&&live)request('pass')
 if(/^[1-5]$/.test(key))request(Object.keys(art)[+key-1])
 if(key===' '&&s.app==='Archive'&&s.level===5){e.preventDefault();request('tune',needle)}
})
window.addEventListener('keyup',e=>{if(holding===e.key.toLowerCase())releaseHold()})
