// The album belongs to this browser. No names, choices or text leave the run.
;(()=>{
 const key='stillwater-endings-v1'
 // Same numbering as the Daybreak screen, including the two Long Night endings.
 const fragments={
  shore:['Photo booth strip','In the fourth picture you’re both laughing too hard to look up. On the back, in two different hands, you’ve written the same thing. “I was afraid we’d forgotten how.”'],
  loop:['Draft saved at 02:16','“When this comes round again please tell me about the canoe first. I want one more minute where I don’t know what’s coming.”'],
  third:['Account recovery','Your new family member has set a security question. “Which of them wakes up first?” Someone has already tried both names.'],
  witness:['Ranger’s notebook','“Played the tape through headphones. Left ear, two kids calling for help. Right ear, me at my desk tomorrow morning, telling them I’m sorry.”'],
  stay:['A slip under the door','“I can get a piece of paper through if I fold it small enough. On your side could you draw me a handle?”'],
  bell:['Found at the landing','The woman left her watch on the rail. Eleven years of little scratches round the winding stem. The second hand goes forward every time the bell rings.'],
  passage:['Back of a diner receipt','“Mara had the cherry. Ruth had the apple. They stayed till we stopped serving breakfast. I haven’t seen either of them eat with such an appetite since they were little.”'],
  double:['Voicemail from the car','Two voices, both out of breath. “We found the spare key. Listen, if you’re both at home and we’re both out here, who just locked the doors?”']
 }
 const hints={
  shore:'At the landing, consider letting the boat wait.',
  loop:'What would you keep if you could replay the night?',
  third:'Think again about the door you leave open.',
  witness:'A report carries more weight with pictures.',
  stay:'At the last screen, try leaving separately.',
  bell:'A signal can cross a closed door.',
  passage:'Look back at the life ring, then decide together.',
  double:'How many copies would you let stay online?'
 }
 const ids=Object.keys(fragments)
 const found=new Set()
 let temporary=false,loaded=false
 function remember(id){
  if(!ids.includes(id)||found.has(id))return
  found.add(id)
  try{localStorage.setItem(key,JSON.stringify([...found]));temporary=false}
  catch{temporary=true}
 }
 function load(){
  const entries=saved(key)
  if(Array.isArray(entries))for(const id of ids)if(entries.includes(id))found.add(id)
  if(loaded)return
  loaded=true
  // Include pre-album saves before a new game can replace them.
  const book=saved('stillwater-book')
  for(const run of [saved('stillwater-story'),saved('stillwater-long'),book?.entries?.[11],book?.alternate?.[11]])remember(run?.ending)
 }
 function recap(run){
  const f=run.flags||{},r=run.responses||{}
  const lines=[]
  if(run.ending==='passage'){
   lines.push('At the rail, you both turned your keys and dropped the life ring. At the landing, you both signed for the woman on the bank.')
  }else if(run.ending==='double'){
   lines.push(f.copies>=2?'More than one imitation got through to your conversation.':'You merged the duplicate photos. When the room listened, you both told it to follow the sound.')
  }else if(run.ending==='witness'){
   lines.push('You decided to report the crossing. The ranger got the original photos.')
  }else if(run.ending==='bell'||f.signal==='bell'&&f.door==='shut'&&run.ending==='shore'){
   lines.push('You rang the ferry bell and kept the door shut.')
  }else if(run.ending==='third'){
   if(f.exit==='keep'){
    if(f.keptCall==='yes')lines.push('You saved the voicemail from the wall phone.')
    else if(f.draft==='kept')lines.push('You kept the draft that knew your private phrase.')
    else lines.push('One of you asked to save the whole conversation.')
   }else if(f.door==='open')lines.push('You opened the door for the woman outside.')
   else lines.push('You saved your private phrase in a note. By the time you used it to find each other again, it was in the thread twice.')
  }else if(run.ending==='loop'&&f.rewind==='yes'){
   lines.push('You took the desktop back a minute, to 04:55.')
  }else if(run.ending==='stay'&&f.reply==='stay'){
   lines.push('Under the desk, one of you said you might stay with her.')
  }
  if(!lines.length&&f.trusted)lines.push(f.trusted==='yes'?'You recognised the exact words from the drive and let the right friend back in.':'When two contacts claimed the same name, you let the copy back in.')
  if(!lines.length&&f.place)lines.push(f.place==='dock'?'You went back to the dock together in your first memory.':'You went back to the shed together in your first memory.')
  if(r.parting){
   lines.push('You disagreed at sign-out.',{
    both:'At the glass you both held on and left together.',
    one:'At the glass you both let go. Only one light went out.',
    keep:'Only one of you held on at the glass, so the desktop stayed online.'
   }[f.exit])
  }else if(f.exit){
   lines.push({
    both:'You signed out together.',
    one:'Only '+(run.pair?.[1]||'the second player')+' signed out.',
    keep:'You left the desktop online.'
   }[f.exit])
  }
  return lines.join(' ')
 }
 function openAlbum(run){
  load()
  const dialog=document.createElement('dialog')
  dialog.id='endingAlbum'
  dialog.setAttribute('aria-labelledby','albumTitle')
  dialog.innerHTML='<div class="albumHead"><h2 id="albumTitle">Endings</h2><button autofocus>Done</button></div><div class="albumBody"><p class="albumCount"></p><div class="albumStory" aria-live="polite" aria-atomic="true"></div><div class="albumList"></div></div>'
  const story=dialog.querySelector('.albumStory'),list=dialog.querySelector('.albumList')
  dialog.querySelector('.albumCount').textContent=found.size+' of 8 found · '+(temporary?'Available in this tab only':'Saved in this browser across new stories')
  function read(id){
   const [title,,body]=endings[id],[source,note]=fragments[id]
   const current=id===run?.ending
   story.innerHTML='<h3 tabindex="-1"></h3><p></p><div class="albumNote"><b></b><div></div></div>'
   story.querySelector('h3').textContent=title
   story.querySelector('p').textContent=current?recap(run)||body:body
   story.querySelector('b').textContent=source
   story.querySelector('.albumNote div').textContent=note
   for(const choice of list.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice.dataset.ending===id))
   if(dialog.open)story.querySelector('h3').focus({preventScroll:true})
   dialog.scrollTop=0
  }
  ids.forEach((id,i)=>{
   const known=found.has(id)
   const item=document.createElement(known?'button':'span')
   item.textContent='0'+(i+1)+' · '+(known?endings[id][0]:'Undiscovered')
   if(!known&&found.size){
    const clue=document.createElement('details'),label=document.createElement('summary')
    label.textContent='0'+(i+1)+' · Reveal hint'
    clue.append(label,document.createTextNode(hints[id]))
    list.append(clue)
    return
   }
   if(known){
    item.dataset.ending=id
    item.onclick=()=>read(id)
   }
   list.append(item)
  })
  if(found.size)read(run?.ending||[...found].at(-1))
  else story.textContent='Finish a story to recover a piece of what happened after sunrise. The Long Night has all eight endings.'
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  for(const type of ['keydown','keyup'])dialog.addEventListener(type,e=>e.stopPropagation())
  document.body.append(dialog)
  dialog.showModal()
 }
 window.mountKeepsakes=function(){
  const lobby=!playing&&main.querySelector('section h1')
  const run=playing&&s.story&&ids.includes(s.ending)?s:null
  if(!run&&!lobby){
   document.querySelector('#endingAlbum[open]')?.close()
   return
  }
  load()
  if(run)remember(run.ending)
  if(main.querySelector('#openEndings')||run&&(s.app!=='Ending'||main.querySelector('.waitFor')))return
  const button=document.createElement('button')
  button.id='openEndings'
  button.setAttribute('aria-haspopup','dialog')
  button.textContent=run?'Recap & endings · '+found.size+'/8':'Endings'
  button.onclick=()=>openAlbum(run)
  if(run)main.querySelector('section')?.after(button)
  else lobby.before(button)
 }
})()
