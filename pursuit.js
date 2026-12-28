// A call can follow a pair across apps. Only the host resolves the handoff
// and the clock. On a disconnect a saved call starts its current step over.
const callBox=document.createElement('aside')
callBox.id='linecall';callBox.hidden=true
callBox.setAttribute('role','dialog')
callBox.setAttribute('aria-label','Unexpected connection')
document.body.append(callBox)
let lineUntil=0, lineKey='',linePulse=0
function recoverStory(){
 if(!s.story||s.ending)return
 const checkpoint={guard:'hallway',hide:'chase',powertrial:'circuit',sealtrial:'buttonwall'}[s.beat]
 if(checkpoint){
  s.beat=checkpoint
  if(s.route.at(-1)===checkpoint)s.route.pop()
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
  callBox.hidden=true;lineKey='';callBox.replaceChildren()
  return
 }
 const stamp=[s.beat,v.phase,v.failed,v.attempt].join('/')
 if(lineKey===stamp)return
 lineKey=stamp
 callBox.hidden=false
 const steps=lineScript(),[actor,message,act,whisper]=steps[v.phase]
 const wait=actor!==me
 const label=v.kind==='voice'?'02:17   /   Incoming audio':v.kind==='depth'?'East landing   /   Stern':'Access request   /   03'
 const bars=Array.from({length:63},(_,i)=>'<i style="--a:'+Math.floor(8+Math.pow(Math.abs(Math.cos(i*23.62)*Math.sin(i*3.41)),.66)*85)+'%;--d:'+i*-.093+'s"></i>').join('')
 const echo=s.log.filter(l=>l[0]===actor&&!l[2]).at(-1)?.[1]||whisper
 const line=v.kind==='breach'&&v.phase===0?echo:whisper
 callBox.innerHTML=`<div class="handset">
 <span class="lineLabel">● &nbsp; ${label}</span>
 <div class="soundprint" aria-hidden="true">${bars}</div>
 <div role="alert"><h2>${v.failed?'It got through.':message}</h2>
 <p>${v.failed?'The line stayed open. '+names[actor]+' needed to '+act.toLowerCase()+' before the sound stopped.':'“'+line+'”'}</p></div>
 <div class="lineRole">${v.failed?'Reconnect from the last ring':names[actor]+'  ·  '+(wait?'Their turn':'Your turn')+'  ·  '+(v.phase+1)+' / '+steps.length}</div>
 <button type="button" ${(v.failed?me:wait)?'disabled':''} data-lineact="${v.failed?'redial':'cut'}">${v.failed?me?'Waiting for host':'Try again':wait?names[actor]+' · '+act:act}</button>
 <div class="callTime" ${s.untimed||v.failed?'hidden':''}><i></i></div>
 </div>`
 const duration=v.phase?12500:16500
 lineUntil=performance.now()+duration;linePulse=0
 callBox.style.setProperty('--duration',duration+'ms')
 if(!v.failed)foley(v.phase?'hollow':'lostline')
 callBox.querySelector('button:enabled')?.focus({preventScroll:true})
}
function operateLine(who,action,beat,phase){
 const v=s.line
 if(me||!v||s.beat!==beat||v.phase!==phase||(!live&&status!=='Local'))return
 if(v.failed){
  if(who!==0||action!=='redial')return
  v.failed=false;v.phase=0;v.attempt++
 }else{
  if(action!=='cut'||lineScript()[phase][0]!==who)return
  v.phase++;playCue('bar')
  if(v.phase>=lineScript().length){
   const first=v.kind==='voice'
   s.flags['held_'+s.beat]=v.attempt?'retry':'clean'
   s.line=null
   s.log.push([2,first?'Line disconnected · 1 listener stayed on.':'Device removed · Last seen just now.',true])
   storySave()
   if(first)playCue('hollow')
   else if(!s.untimed)breakIn('lineEcho')
   return
  }
 }
 storySave()
}
callBox.onclick=e=>{
 const k=e.target.closest('[data-lineact]')?.dataset.lineact
 if(!k||!s.line)return
 if(me)send({lineAct:k,beat:s.beat,phase:s.line.phase})
 else operateLine(0,k,s.beat,s.line.phase)
}
setInterval(()=>{
 if(!s.line||callBox.hidden||s.line.failed||s.untimed)return
 const left=lineUntil-performance.now()
 if(left<5200&&!linePulse){linePulse=1;foley('approach');callBox.querySelector('.handset')?.classList.add('listening')}
 if(me||left>0)return
 s.line.failed=true
 storySave()
 effect('visitor')
},125)

// The uninvited user drifts toward the decision on both desktops.
// All coordinates come from the fictional interface. No real input is read.
const stranger=document.createElement('div')
stranger.id='otherPointer'
stranger.setAttribute('aria-hidden','true')
document.body.append(stranger)
let nextWhisper=performance.now()+37000,lastWhisper='',silentBeat='',enteredAt=0,shadowToken=0
function safeWhisper(){
 return s.long&&playing&&!!s.app&&!s.ending&&!s.line&&!draft&&!hunt&&!hall&&!joint()&&!document.hidden&&(live||status==='Local')&&
 !document.querySelector('#rupture,#strike,#flash:not([hidden]),dialog[open],.focusCheck')&&s.app===storyPage().app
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
  setTimeout(()=>{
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
 if(!s.long||!playing)return
 if(silentBeat!==s.beat){
  silentBeat=s.beat;enteredAt=performance.now()
  stranger.hidden=true
 }
 if(me||!safeWhisper()||lastWhisper===s.beat)return
 const now=performance.now(),n=chapterFor(s).n
 if(n<2||n===6||n===10||now<nextWhisper||now-enteredAt<6900||now<quietUntil)return
 nextWhisper=now+(s.flags.copies?115000:185000)+roll(80000)
 lastWhisper=s.beat
 const cue={beat:s.beat,edge:roll(2),kind:roll(2)}
 if(n>2&&roll(3)===0){playCue(pick(['count','approach','hollow']));return}
 otherPointer(cue);send({shadow:cue})
},810)
