// Both displays see the same exposure. Only the spotter has the field note.
const focusNotes={
 carfilm:[71,100,'Last two frames · Between the rows of seats.','A third ticket prints with today’s date.',['Window','Aisle','Lamp'],1],
 cleanpane:[31,69,'Middle two frames · Above the taps, behind the fog.','Someone leaves a print on your side of the glass.',['Towel','Sink','Mirror'],2],
 signalman:[71,100,'Last two frames · Count the fingers above water.','The camera saves a second copy from below.',['Hand','Moon','Shore'],0],
 luggage:[31,69,'Middle two frames · Look for the orange circle.','A second ripple spreads out from the pier.',['Pier','Life ring','Rope'],1]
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
 function add(label,attr,act,value=''){
  const b=document.createElement('button')
  b.type='button'
  b.textContent=label
  b.setAttribute('data-focus-'+attr,value)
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
  focusNotes[s.beat][4].forEach((name,i)=>add(name,'detail',()=>focusAsk('detail',i),i))
  add('Freeze','freeze',()=>focusAsk('freeze'))
 }
 focusPaint()
 scrollToPart(s.scroll)
}
function focusPaint(){
 const ui=$('.focusCheck'),f=s.focusCheck
 if(!ui||!focusActive()||f?.id!==s.beat)return
 const [,,hint,reveal,details,answer]=focusNotes[s.beat]
 const found=f.detail===answer
 // Leave the evidence visible. Develop the caption and replies only
 // after the two players agree on a detail.
 const caption=main.querySelector('.storyText')
 if(caption&&caption.dataset.shown!==String(f.done)){
  const step=storyPage()
  const before={
   carfilm:'The photographer stood still for six seconds. Something in the photograph didn’t.',
   cleanpane:'The water on this side is cool enough to sting. On the far side, a second print begins to form.',
   signalman:'For the first five seconds all you can see is the bottom of the boat. Then something starts moving against the current.',
   luggage:'Something is drifting through the last of the fog. The person on the bank is watching it very carefully.'
  }
  caption.textContent=f.done?step.body:before[s.beat]
  caption.dataset.shown=String(f.done)
  main.querySelectorAll('.storyActions button').forEach((b,i)=>{
   b.textContent=f.done?step.choices[i][0]:['First reply · Locked','Second reply · Locked'][i]
  })
 }
 const watcher=live&&s.owner!==me,other=names[1-me]
 const input=$('.scrubLine input')
 if(+input.value!==f.v)scrub(f.v)
 input.disabled=watcher||f.marked
 ui.classList.toggle('done',f.done)
 const label=ui.querySelector('[role=status]')
 let msg
 if(f.done)msg='Saved · '+reveal
 else if(found)msg=details[answer]+' in focus. '+(watcher?other+' can freeze it now.':'Press Freeze to compare.')
 else if(f.marked){
  if(watcher)msg=hint+' Describe the detail to '+other+'.'
  else msg=live?'Which detail did '+other+' spot?':hint+' Pick the detail.'
 }
 else if(!live)msg=hint+' Slide or step, then mark.'
 else if(watcher)msg=hint+' Guide '+other+', then '+(typeof inkMode!=='undefined'&&inkMode==='Scroll'?'tap Mark frame.':typeof inkMode!=='undefined'&&inkMode==='Pencil'?'use the pen or Mark frame.':'tap the photo or Mark frame.')
 else msg='Slide or step. '+other+' has the clue and marks the frame.'
 if(f.miss)msg=f.miss+' '+msg
 if(label.textContent!==msg)label.textContent=msg
 for(const b of ui.querySelectorAll('button')){
  const detail=b.hasAttribute('data-focus-detail')
  b.hidden=f.done||(detail?!f.marked||found:b.hasAttribute('data-focus-freeze')?!found:f.marked)
  b.disabled=b.hidden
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
function focusAsk(kind,detail){
 if(!focusActive())return
 if(me)send({focusAct:kind,beat:s.beat,detail})
 else focusApply(0,kind,detail)
}
function focusApply(who,kind,detail){
 const f=s.focusCheck
 if(me||!focusActive()||f?.id!==s.beat||f.done)return
 const [low,high,,,details,answer]=focusNotes[s.beat]
 if(kind==='mark'&&!f.marked&&(!live||who!==s.owner)){
  const miss=f.v<low?'Move right.':f.v>high?'Move left.':''
  if(miss&&f.miss===miss)return
  f.miss=miss
  f.marked=!miss
 }else if(f.marked&&(!live||who===s.owner)){
  if(kind==='detail'&&f.detail!==answer&&Number.isInteger(detail)&&details[detail]){
   if(detail===answer){f.detail=detail;f.miss=''}
   else{
    f.marked=false
    f.miss=details[detail]+' is blurred. Mark the frame again.'
   }
  }else if(kind==='freeze'&&f.detail===answer)f.done=true
  else return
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
  if(!me)focusApply(1,m.focusAct,m.detail)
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
