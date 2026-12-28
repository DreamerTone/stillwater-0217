// A call can follow a pair across apps. Only the host resolves the handoff
// and the clock. On a disconnect a saved call starts its current step over.
const callBox=document.createElement('aside')
callBox.id='linecall';callBox.hidden=true
callBox.setAttribute('role','dialog')
callBox.setAttribute('aria-label','Unexpected connection')
callBox.setAttribute('aria-modal','true')
callBox.setAttribute('aria-describedby','lineGuide')
callBox.tabIndex=-1
document.body.append(callBox)
let lineUntil=0, lineKey='',lineClockKey='',linePulse=0
function resetSignal(v){
 v.target=1+roll(2)
 v.sent=false
 v.miss=false
}
function recoverStory(){
 if(!s.story||s.ending)return
 if(s.line&&!s.line.target)resetSignal(s.line) // Earlier saves had no channel.
 const checkpoint={guard:'hallway',hide:'chase',powertrial:'circuit',sealtrial:'buttonwall'}[s.beat]
 if(checkpoint){
  s.beat=checkpoint
  if(s.route.at(-1)===checkpoint){
   s.route.pop()
   const last=s.log.at(-1),file=s.files.at(-1)
   if(last?.[2]&&file&&last[1]==='↗ '+file[1]+' · '+file[0]){
    s.log.pop()
    s.files.pop()
   }
  }
  s.history=false
  openApp(storyPage().app)
 }
 if(!s.app||s.app==='Reset story')openApp(storyPage().app)
}
function resumeOutbox(){
 if(!me&&s.long&&!s.ending&&!draft&&!s.line)startDraft(s.beat)
}
function armLine(next){
 if(!s.long||s.ending)return
 const r=s.responses
 const missed=k=>s.flags['draft_'+k]==='sent'
 let kind=''
 if(next==='line')kind='voice'
 if(next==='account'&&missed('listed'))kind='breach'
 if(next==='depth'&&(missed('nroom')||r.vault===0))kind='depth'
 if(next==='strange'&&missed('ghostfriend'))kind='breach'
 if(!kind)return
 const partner=1-storyPage().who
 s.line={kind,phase:0,first:partner,failed:false,attempt:0}
 resetSignal(s.line)
}
function lineScript(){
 const {kind,first}=s.line,who=i=>live?i:0
 if(kind==='voice')return [
  [who(first),'Someone left the line open.', 'Mute the receiver','I can hear you reading.'],
  [who(1-first),'The other end is still breathing.', 'Pull the cord','I can hear you even better now.']
 ]
 if(kind==='depth')return [
  [who(first),'A line has snagged under your seat.', 'Lift the latch','Let go of the boat.'],
  [who(1-first),'Something is climbing hand over hand.', 'Cut the line','I know which side you’re on.'],
  [who(first),'The latch has started to lift.', 'Lock it down','I’m on that side too.']
 ]
 return [
  [who(first),'An invitation was sent in your name.', 'Withdraw invitation','Thanks for having me.'],
  [who(1-first),'One other desktop has accepted.', 'Revoke access','Your keys fit my door.']
 ]
}
function paintLine(){
 const v=s.line
 const show=v&&playing&&(live||status==='Local')&&!s.ending
 if(!show){
  callBox.hidden=true;lineKey=lineClockKey='';callBox.replaceChildren()
  return
 }
 const clockKey=[s.beat,v.phase,v.attempt].join('/')
 const stamp=[clockKey,v.failed,v.sent,v.miss,v.target].join('/')
 if(lineKey===stamp)return
 const freshStep=clockKey!==lineClockKey
 lineClockKey=clockKey
 lineKey=stamp
 callBox.hidden=false
 const steps=lineScript(),[actor,message,act,whisper]=steps[v.phase]
 const wait=actor!==me
 const label=v.kind==='voice'?'02:17   /   Incoming audio':v.kind==='depth'?'East landing   /   Stern':'Access request   /   03'
 const bars=Array.from({length:63},(_,i)=>'<i style="--a:'+Math.floor(8+Math.pow(Math.abs(Math.cos(i*23.62)*Math.sin(i*3.41)),.66)*85)+'%;--d:'+i*-.093+'s"></i>').join('')
 const echo=s.log.filter(l=>l[0]===actor&&!l[2]).at(-1)?.[1]||whisper
 const line=v.kind==='breach'&&v.phase===0?echo:whisper
 const part={voice:'Channel',depth:'Latch',breach:'Port'}[v.kind]
 const target=part+' '+v.target
 const sender=names[1-actor]
 const needsSignal=live&&!v.sent
 let guide,controls
 if(v.failed){
  guide=v.wrong?'Two wrong switches. Match the number before you act.':needsSignal?sender+' needed to send '+target+' to '+names[actor]+'.':names[actor]+' needed to choose '+target+' in time.'
  controls='<button data-lineact="redial" '+(me?'disabled':'')+'>'+(me?'Waiting for host':'Try again')+'</button>'
 }else if(wait){
  guide=needsSignal?'Send the number to '+names[actor]+'.':(v.miss?'Wrong switch. ':'')+names[actor]+' must choose '+target+'.'
  controls='<button class="sendSignal" data-lineact="signal" '+(v.sent?'disabled':'')+'>'+(v.sent?'Sent':'Send')+' · '+target+'</button>'
 }else{
  guide=needsSignal?'Wait for '+sender+' to send a number.':(v.miss?'One more try. ':'')+'Tap '+target+' or press '+v.target+'.'
  controls='<div class="switches">'+[1,2].map(i=>`<button data-lineact="cut${i}" aria-keyshortcuts="${i}" ${needsSignal?'disabled':''}>${part} ${i}</button>`).join('')+'</div>'
 }
 // A late handoff still gives the receiver time to react. A first miss
 // leaves at least five seconds to correct it.
 const duration=v.phase?14000:18000
 const now=gameNow()
 if(freshStep){lineUntil=now+duration;linePulse=0}
 else if(v.miss)lineUntil=Math.max(now+5000,lineUntil-2000)
 else if(v.sent)lineUntil=Math.max(now+4000,lineUntil)
 callBox.innerHTML=`<div class="handset${linePulse?' listening':''}">
 <span class="lineLabel">● &nbsp; ${label}</span>
 <div class="soundprint" aria-hidden="true">${bars}</div>
 <h2>${v.failed?'It got through.':message}</h2>
 ${v.failed?'':'<p>“'+line+'”</p>'}
 <div id="lineGuide" role="status">
 <div class="lineRole">${v.failed?'Reconnect from the last ring':(wait?names[actor]+' · ':'')+act+' · '+(v.phase+1)+' / '+steps.length}</div>
 <strong class="${v.miss?'badSignal':''}">${guide}</strong></div>
 ${controls}
 ${v.failed?'':s.untimed?'<div class="lineRole">No time limit</div>':'<div class="callTime"><i></i></div><output role="timer" aria-live="off"></output>'}
 </div>`
 callBox.style.setProperty('--duration',duration+'ms')
 callBox.style.setProperty('--elapsed',(lineUntil-now-duration)+'ms')
 if(!v.failed){
  if(freshStep)foley(v.phase?'hollow':'lostline')
  else foley(v.miss?'approach':'tick')
  if(!s.untimed)drawLineClock(lineUntil-now)
 }
 for(const btn of callBox.querySelectorAll('button'))btn.setAttribute('aria-describedby','lineGuide')
 focusDefense(callBox.querySelector('button:enabled')||callBox)
}
function failLine(wrong=false){
 s.line.failed=true
 s.line.wrong=wrong
 storySave()
 effect('visitor')
}
function operateLine(who,action,beat,phase){
 const v=s.line
 if(me||!v||s.beat!==beat||v.phase!==phase||(!live&&status!=='Local'))return
 if(v.failed){
  if(who!==0||action!=='redial')return
  v.failed=false;v.wrong=false;v.phase=0;v.attempt++
  resetSignal(v)
 }else{
  if(!s.untimed&&gameNow()>=lineUntil)return failLine()
  const actor=lineScript()[phase][0]
  if(live&&!v.sent){
   if(action!=='signal'||who!==1-actor)return
   v.sent=true
   return storySave()
  }
  if(who!==actor||(action!=='cut1'&&action!=='cut2'))return
  if(action!=='cut'+v.target){
   if(v.miss)return failLine(true)
   v.miss=true
   return storySave()
  }
  v.phase++;playCue('bar')
  if(v.phase>=lineScript().length){
   const first=v.kind==='voice'
   s.flags['held_'+s.beat]=v.attempt?'retry':'clean'
   s.line=null
   s.log.push([2,first?'Line disconnected · 1 listener stayed on.':'Device removed · Last seen just now.',true])
   storySave()
   if(first){
    playCue('hollow')
    if(live&&actor===1)privateLineTail()
    if(live&&actor===0)send({privateTail:s.beat})
   }
   else if(!s.untimed)breakIn('lineEcho')
   return
  }
  resetSignal(v)
 }
 storySave()
}
callBox.onclick=e=>{
 const k=e.target.closest('[data-lineact]')?.dataset.lineact
 if(!k||!s.line)return
 if(me)send({lineAct:k,beat:s.beat,phase:s.line.phase})
 else operateLine(0,k,s.beat,s.line.phase)
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'||callBox.hidden||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
 if(e.key==='Tab'){
  const buttons=[...callBox.querySelectorAll('button:enabled')]
  const i=buttons.indexOf(document.activeElement)
  e.preventDefault()
  const next=i<0?0:(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length
  ;(buttons[next]||callBox).focus()
 }else if(e.key==='1'||e.key==='2'){
  e.preventDefault()
  if(!e.repeat)callBox.querySelector('[data-lineact="cut'+e.key+'"]:enabled')?.click()
 }else if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()
 e.stopImmediatePropagation()
},true)
function drawLineClock(left){
 const clock=callBox.querySelector('output')
 if(clock)clock.textContent=Math.max(0,Math.ceil(left/1000))+' s'
}
setInterval(()=>{
 if(onBreak())return
 if(!s.line||callBox.hidden||s.line.failed||s.untimed)return
 const left=lineUntil-gameNow()
 drawLineClock(left)
 if(left<5200&&!linePulse){linePulse=1;foley('approach');callBox.querySelector('.handset')?.classList.add('listening')}
 if(me||left>0)return
 failLine()
},125)

// The uninvited user drifts toward the decision on both desktops.
// All coordinates come from the fictional interface. No real input is read.
const stranger=document.createElement('div')
stranger.id='otherPointer'
stranger.setAttribute('aria-hidden','true')
document.body.append(stranger)
let nextWhisper=gameNow()+37000,lastWhisper='',silentBeat='',enteredAt=0,shadowToken=0
function safeWhisper(){
 return s.long&&playing&&!!s.app&&!s.ending&&!s.line&&!draft&&!hunt&&!hall&&!joint()&&!document.hidden&&(live||status==='Local')&&
 !document.querySelector('#rupture,#strike,#flash:not([hidden]),dialog[open],.focusCheck,.payroll,#cups,.memoryTest')&&s.app===storyPage().app
}
function otherPointer(cue){
 if(!safeWhisper()||comfort.calm||cue.beat!==s.beat)return
 const token=++shadowToken
 const target=$('.storyActions button:last-child')||$('.typing')||$('article')
 if(!target)return
 const bounds=target.getBoundingClientRect()
 const go=(x,y,t=0)=>{stranger.style.transition='transform '+t+'ms cubic-bezier(.5,.1,.14,1)';stranger.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'}
 const actor=names[1-s.owner]
 const tx=Math.min(innerWidth-116,bounds.left+bounds.width*.63),ty=Math.min(innerHeight-82,bounds.top+bounds.height*.53)
 const left=cue.edge?1:-1
 stranger.innerHTML='<svg width="21" height="27" viewBox="0 0 21 27"><path d="M1 1v21l5-5 4 9 4-2-4-9h9Z" fill="#060613" stroke="white" stroke-width="1.5"/></svg><span></span>'
 const badge=stranger.lastElementChild
 badge.textContent=actor
 stranger.hidden=false
 go(left<0?-118:innerWidth+7,innerHeight*.61)
 function after(ms,fn){
  schedule(()=>{
   if(token!==shadowToken)return
   if(!safeWhisper()||cue.beat!==s.beat){stranger.hidden=true;return}
   fn()
  },ms)
 }
 after(60,()=>go(tx+left*122,ty-48,1180))
 after(1600,()=>go(tx,ty,370))
 after(2100,()=>{badge.textContent=cue.kind?'3 participants':actor+' (2)';badge.classList.add('copy');foley('tick')})
 after(2930,()=>{go(tx-11,ty+6,78);badge.textContent=cue.kind?'let me choose':'still here.'})
 after(3650,()=>{stranger.hidden=true;if(cue.kind)foley('hollow')})
}
setInterval(()=>{
 if(onBreak())return
 if(!s.long||!playing)return
 if(silentBeat!==s.beat){
  silentBeat=s.beat;enteredAt=gameNow()
  stranger.hidden=true
 }
 if(me||!safeWhisper()||lastWhisper===s.beat)return
 const now=gameNow(),n=chapterFor(s).n
 if(n<2||n===6||n===10||now<nextWhisper||now-enteredAt<6900||now<quietUntil)return
 nextWhisper=now+(s.flags.copies?115000:185000)+roll(80000)
 lastWhisper=s.beat
 const cue={beat:s.beat,edge:roll(2),kind:roll(2)}
 if(n>2&&roll(3)===0){playCue(pick(['count','approach','hollow']));return}
 otherPointer(cue);send({shadow:cue})
},810)

// Only the person who sent the last number hears the connection linger.
function privateLineTail(){
 const beat=s.beat
 schedule(()=>{
  if(s.beat===beat&&live&&!onBreak()&&!s.ending&&!comfort.calm&&!hunt&&!hall&&!s.line&&!draft)foley('hush')
 },1970)
}
