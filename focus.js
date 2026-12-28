// Both displays see the same exposure. Only the spotter has the field note.
const focusNotes={
 carfilm:[71,100,'Last two frames · Watch the centre aisle.','A third ticket prints with today’s date.'],
 cleanpane:[31,69,'Middle two frames · Watch where the prints meet.','Someone leaves a print on your side of the glass.'],
 signalman:[71,100,'Last two frames · Watch the sleeve in the water.','The camera saves a second copy from below.']
}
function focusActive(){
 return s.long&&!s.ending&&s.app==='Photos'&&Object.hasOwn(focusNotes,s.beat)
}
function canLeaveFocus(){
 return !focusActive()||s.focusCheck?.id===s.beat&&s.focusCheck.done===true
}
function mountFocus(){
 const strip=$('.scrubLine')
 if(!strip||!focusActive())return
 if(s.focusCheck?.id!==s.beat)s.focusCheck={id:s.beat,v:0,marked:false,done:false,miss:''}
 const pane=document.createElement('div')
 pane.className='focusCheck'
 pane.innerHTML='<div role="status" aria-live="polite"></div><div class="focusKeys"></div>'
 strip.after(pane)
 const keys=pane.querySelector('.focusKeys')
 function add(label,attr,act){
  const b=document.createElement('button')
  b.type='button'
  b.textContent=label
  b.setAttribute('data-focus-'+attr,'')
  b.onclick=act
  keys.append(b)
 }
 if(!live||s.owner!==me)add('Mark frame','mark',()=>focusAsk('mark'))
 if(!live||s.owner===me){
  add('Step','step',()=>{
   const input=$('.scrubLine input')
   if(input.disabled)return
   input.value=+input.value>=100?0:Math.min(100,+input.value+20)
   input.dispatchEvent(new Event('input',{bubbles:true}))
  })
  add('Freeze','freeze',()=>focusAsk('freeze'))
 }
 focusPaint()
 scrollToPart(s.scroll)
}
function focusPaint(){
 const ui=$('.focusCheck'),f=s.focusCheck
 if(!ui||!focusActive()||f?.id!==s.beat)return
 const [,,hint,reveal]=focusNotes[s.beat]
 const watcher=live&&s.owner!==me,other=names[1-me]
 const input=$('.scrubLine input')
 if(+input.value!==f.v)scrub(f.v)
 input.disabled=watcher||f.marked
 ui.classList.toggle('done',f.done)
 const label=ui.querySelector('[role=status]')
 let msg
 if(f.done)msg='Saved · '+reveal
 else if(f.marked)msg=watcher?'Marked. '+other+' can freeze it now.':'Frame marked. Press Freeze to compare.'
 else if(!live)msg=hint+' Slide or step, mark, then freeze.'
 else if(watcher)msg=hint+' Guide '+other+', then tap the photo or Mark frame.'
 else msg='Slide or step. '+other+' has the clue and marks the frame. Then freeze.'
 if(f.miss&&!f.marked)msg=f.miss+' '+msg
 if(label.textContent!==msg)label.textContent=msg
 for(const b of ui.querySelectorAll('button')){
  b.disabled=b.hasAttribute('data-focus-freeze')?!f.marked||f.done:f.marked
 }
 for(const b of document.querySelectorAll('.storyActions button'))b.disabled=!f.done||watcher
}
// Keep the last shared position through window changes and passing control.
function focusPosition(value){
 if(!focusActive()||s.focusCheck?.id!==s.beat||s.focusCheck.marked)return
 const f=s.focusCheck
 f.v=Math.max(0,Math.min(100,value))
 if(f.miss){
  f.miss=''
  focusPaint()
 }
}
document.addEventListener('input',e=>{
 if(e.target.matches('.scrubLine input')&&s.owner===me)focusPosition(+e.target.value)
})
function focusAsk(kind){
 if(!focusActive())return
 if(me)send({focusAct:kind,beat:s.beat})
 else focusApply(0,kind)
}
function focusApply(who,kind){
 const f=s.focusCheck
 if(me||!focusActive()||f?.id!==s.beat||f.done)return
 if(kind==='mark'&&!f.marked&&(!live||who!==s.owner)){
  const [low,high]=focusNotes[s.beat]
  const miss=f.v<low?'Move right.':f.v>high?'Move left.':''
  if(miss&&f.miss===miss)return
  f.miss=miss
  f.marked=!miss
 }else if(kind==='freeze'&&f.marked&&(!live||who===s.owner)){
  f.done=true
 }else return
 send({focusUpdate:{...f},beat:s.beat})
 focusPaint()
 if(f.done)effect('switch')
}
// draw() handles local and received strokes. The host adjudicates only once.
function focusMark(seg){
 if(!me&&live&&seg[4]===0&&focusActive())focusApply(1-s.owner,'mark')
}
function focusPacket(m){
 if(m.beat!==s.beat||!focusActive())return false
 if(m.focusAct){
  if(!me)focusApply(1,m.focusAct)
  return true
 }
 if(m.focusUpdate){
  if(me&&m.focusUpdate.id===s.beat){
   s.focusCheck=m.focusUpdate
   focusPaint()
  }
  return true
 }
 if(s.owner!==me&&Number.isFinite(m.scrubTo)){
  if(s.focusCheck?.marked)return true
  focusPosition(m.scrubTo)
 }
 return false
}
