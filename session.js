// The host publishes each break and opens the clock after both players agree.
;(()=>{
const stop=document.createElement('button')
stop.id='takeBreak'
stop.hidden=true
stop.type='button'
stop.title='Pause together (Escape)'
stop.setAttribute('aria-label','Pause game')
stop.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M4 3h4v14H4zm8 0h4v14h-4z"/></svg><span>Pause</span>'
$('#help').after(stop)
const panel=document.createElement('dialog')
panel.id='intermission'
panel.setAttribute('aria-labelledby','restTitle')
panel.innerHTML=`<div class="restArt"><div class="restBar">◈ &nbsp; Stillwater <span id="restTime"></span></div>
<div id="restMode"></div><h2 id="restTitle">Paused</h2></div>
<div class="restInside"><div id="restSeats" aria-live="polite"></div>
<p id="restHint"></p>
<div class="restButtons"><button id="soundCheck"></button><button id="restAccess">Access</button><button id="restFull">Fullscreen</button></div>
<button id="readyNow" class="primary" autofocus>Ready</button>
<div id="restStatus" role="status"></div>
<div class="restButtons"><button id="restLog" hidden>Read texts</button><button id="restExit">Return to title…</button></div>
<div id="exitConfirm" hidden><p></p><button id="stayHere">Stay</button><button id="exitNow">Leave game</button></div>
</div>`
document.body.append(panel)
panel.oncancel=e=>e.preventDefault()
const ready=$('#readyNow'),asked=$('#exitConfirm')
let state=null,prevFocus=null,epoch=0,lastPeer=0,lastAway=0,returning=false
const permitted=()=>playing&&(live||status==='Local')
function update(){
 stop.hidden=!permitted()
 if(!state)return
 const isStart=state.kind==='start'
 const roster=live?[0,1]:[0]
 const c=s.long?chapterFor(s):null
 $('#restTitle').textContent=isStart?'Ready for the night?':state.kind==='back'?'Back together':state.kind==='away'?'Waiting for both players':'Game paused'
 $('#restMode').textContent=s.long?'The Long Night · '+(s.ending?'Daybreak':c.n+' / 10 · '+c.title):s.story?'Original short story':'Survival · Puzzle mode'
 $('#restTime').textContent=s.story?(s.untimed?'Untimed':'Timed'):'Survival'
 const rows=$('#restSeats')
 rows.replaceChildren()
 for(const i of roster){
  const el=document.createElement('div'),who=document.createElement('b'),flag=document.createElement('span')
  who.textContent=live?names[i]+(me===i?' · You':''):names.join(' + ')
  flag.textContent=state.ready[i]?'✓ Ready':'Waiting'
  if(state.ready[i])flag.classList.add('isReady')
  el.append(who,flag)
  rows.append(el)
 }
 $('#restHint').textContent=isStart?'Check sound on each device. You can use a voice call or the in-game signals.':live?'Both players must be ready. Timers are stopped.':'Timers are stopped. Resume when you’re ready.'
 ready.textContent=!live?'Resume':state.ready[me]?'Unready':isStart?'I’m ready':'Ready to resume'
 $('#restLog').hidden=!s.story||!s.log.length||!window.openSharedLog
 $('#restStatus').textContent=window.saveLabel?.()||''
 $('#soundCheck').textContent=enabled?'Test chime':'Enable sound'
 $('#restFull').textContent=expanded()?'Exit fullscreen':'Fullscreen'
}
function clearHands(){
 holding=null;localHold=false;mark=null
 if(hunt?.mode===2){hunt.hands=[false,false];hunt.held=0}
}
function apply(next){
 state=next
 if(next){
  if(!onBreak()){
   prevFocus=document.activeElement
   for(const el of document.querySelectorAll('dialog[open]'))el.close()
   clearHands()
   setFrozen(true)
   if(enabled&&audio)audio.suspend().catch(()=>{})
   asked.hidden=true
  }
  update()
  if(!panel.open)panel.showModal()
 }else if(onBreak()){
  clearHands()
  for(const el of document.querySelectorAll('dialog[open]'))el.close()
  setFrozen(false)
  if(enabled&&audio&&!document.hidden)audio.resume().catch(()=>{})
  if(hunt&&!hunt.dead)drawDefense(gameNow())
  const focus=prevFocus?.isConnected&&prevFocus!==document.body?prevFocus:document.querySelector('#linecall:not([hidden]) button:enabled,#outbox:not([hidden]) button:enabled,#camera:not([hidden]) button:enabled,#danger:not([hidden]) button:enabled,.storyActions button:enabled')||stop
  focus?.focus({preventScroll:true})
  prevFocus=null
  update()
 }else update()
}

function publish(next){
 apply(next)
 if(live)send({sessionPause:next&&{kind:next.kind,epoch:next.epoch,ready:next.ready}})
}
function pause(kind='manual',who=me){
 if(!permitted())return
 if(me){
  send({breakRequest:kind})
  return
 }
 if(state){
  if(kind==='away'){
   state.ready[who]=false
   publish(state)
  }
  return
 }
 publish({epoch:++epoch,kind,ready:[false,false]})
}
function setReady(who,value,ticket){
 if(!state||state.epoch!==ticket||typeof value!=='boolean')return
 state.ready[who]=value
 if(state.ready[0]&&(!live||state.ready[1])){
  const {pendingPick,slider,outgoing}=state
  publish(null)
  if(outgoing&&draft?.id===outgoing.id&&draft.who===1&&s.beat===outgoing.id){
   settleDraft(outgoing.block)
  }
  if(slider&&s.owner===1&&slider.beat===s.beat&&s.app==='Photos'){
   if(!window.focusPacket?.(slider))scrub(slider.scrubTo)
  }
  if(pendingPick!==undefined)collectPick(1,pendingPick)
 }
 else publish(state)
}
ready.onclick=()=>{
 if(!state||document.hidden)return
 const value=!state.ready[me]
 if(me)send({breakReady:value,ticket:state.epoch})
 else setReady(0,value,state.epoch)
}
stop.onclick=()=>pause()
function keepPaused(){
 if(!state||!state.ready[me])return
 if(me)send({breakReady:false,ticket:state.epoch})
 else setReady(0,false,state.epoch)
}
$('#restAccess').onclick=()=>{keepPaused();$('#accessButton').click()}
// Test the device without restarting a suspended recording or impact.
function chime(){
 const Engine=window.AudioContext||window.webkitAudioContext
 try{
  const preview=new Engine()
  preview.resume().catch(()=>{})
  for(const [pitch,offset] of [[392,0],[523,.13]]){
   const start=preview.currentTime+offset
   const o=preview.createOscillator(),g=preview.createGain()
   o.frequency.value=pitch
   g.gain.setValueAtTime(0,start)
   g.gain.linearRampToValueAtTime(.04*comfort.volume,start+.03)
   g.gain.linearRampToValueAtTime(0,start+.4)
   o.connect(g).connect(preview.destination)
   o.start(start);o.stop(start+.41)
  }
  setTimeout(()=>preview.close().catch(()=>{}),700)
 }catch{$('#soundCheck').textContent='Sound unavailable'}
}
$('#soundCheck').onclick=()=>{
 if(!enabled)$('#sound').click()
 else chime()
 update()
}
$('#accessPanel').addEventListener('close',()=>{if(state){update();$('#restAccess').focus()}})
$('#restFull').onclick=()=>$('#fullscreen').click()
$('#restLog').onclick=()=>{keepPaused();window.openSharedLog?.()}
$('#restExit').onclick=()=>{
 keepPaused()
 asked.querySelector('p').textContent=me?'Leave this desktop? The host keeps the saved story.':'Leave the game? You can open your last successful save from this browser.'+(live?' Your friend will disconnect.':'')
 asked.hidden=false
 $('#stayHere').focus()
}
$('#stayHere').onclick=()=>{asked.hidden=true;$('#restExit').focus()}
$('#exitNow').onclick=()=>{
 const u=new URL(location.href)
 u.hash=new URLSearchParams({a:names[0],b:names[1]}).toString()
 // A URL fragment by itself would leave the same document running.
 u.searchParams.set('title',Date.now())
 location.replace(u.href)
}
window.sessionSync={
 chime,
 update,
 joined(){
  lastPeer=Date.now()
  if(!me)pause(returning?'back':'start')
  returning=true
 },
 offline(){
  lastPeer=0
  if(state)apply(null)
  update()
 },
 receive(m){
  lastPeer=Date.now()
  if(m.pulse)return true
  if(me&&'sessionPause' in m){apply(m.sessionPause);return true}
  if(!me&&m.breakRequest){pause(m.breakRequest==='away'?'away':'manual',1);return true}
  if(!me&&'breakReady' in m){setReady(1,m.breakReady,m.ticket);return true}
  // Transport acknowledgments have already been applied. Ignore stale play
  // from the other client while its pause dialog is opening.
  if(!me&&onBreak()){
   if(draft?.who===1&&!state.outgoing&&(m.allowDraft===draft.id||m.blockDraft===draft.id)){
    state.outgoing={id:draft.id,block:m.blockDraft===draft.id}
   }
   // Preserve in-flight direct manipulation. Never trigger a new sequence while frozen.
   if(s.owner===1){
    if(!s.story&&s.app==='Archive'&&s.level===0&&typeof m.edit==='string')edit(m.edit)
    if(m.beat===s.beat&&s.app==='Photos'&&Number.isFinite(m.scrubTo)){
     state.slider={beat:s.beat,scrubTo:Math.max(0,Math.min(100,m.scrubTo))}
    }
   }
   if(m.inkPage===inkPage()){
    if(m.stroke)receiveInk(m)
    if(m.clear){ink=[];paint()}
    if(s.owner===1&&Array.isArray(m.pos))position(...m.pos)
   }
  }
  if(!me&&onBreak()&&Number.isInteger(m.pick)&&m.beat===s.beat&&joint()&&votePair[1]===null){
   // A choice sent just before the guest saw the break is still sealed.
   state.pendingPick=m.pick
  }
  return !me&&onBreak()
 }
}
for(const kind of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(kind,update)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&permitted())pause('away')
})
window.addEventListener('pagehide',()=>{if(permitted())pause('away')})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&permitted()&&!onBreak()&&!document.querySelector('dialog[open]')){
  e.preventDefault()
  e.stopImmediatePropagation()
  pause()
 }
},true)
setInterval(()=>{
 if(!live||!playing||!lastPeer)return
 const now=Date.now()
 if(!me&&now-lastPeer>5000&&now-lastAway>4000){
  lastAway=now
  pause('away',1)
 }
 send({pulse:1})
},1050)
})()

window.mountKeepsakes?.()
window.mountWelcome?.()
