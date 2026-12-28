// Table 6. Each person remembers the other person's order.
function cupsActive(){
 return s.long&&!s.ending&&s.beat==='bill'&&s.app==='Notes'
}
function canLeaveMugs(){
 return !cupsActive()||s.flags.cups?.every(Number.isInteger)
}
function chooseCup(who,value){
 if(me||!cupsActive()||!live&&status!=='Local'||canLeaveMugs())return
 const f=s.flags
 f.cups??=[null,null]
 if(value==='hint')f.cupTips=(f.cupTips||0)|(1<<who)
 else if((value===0||value===1)&&f.cups[who]===null){
  f.cups[who]=value
  if(canLeaveMugs()){
   f.table=f.cups[0]===f.cups[1]?'same':f.cups[0]?'crossed':'right'
   s.log.push([2,tableResult(),true])
  }
 }else return
 s.scroll=0
 storySave()
}
function tableResult(){
 const result={same:'You both picked the same mug. The other one is still warm.',crossed:'You’ve picked each other’s mugs. There’s a print of your own mouth on the rim.',right:'You remembered each other’s mugs. The server set a third one between you.'}
 return result[s.flags.table]
}
function mugPacket(m){
 if(m.cupPick===undefined)return false
 if(!me&&live&&m.beat==='bill')chooseCup(1,m.cupPick)
 return true
}
function mountMugs(){
 if(!cupsActive()||!live&&status!=='Local')return
 const sheet=main.querySelector('.sheet')
 if(!sheet)return
 const root=document.createElement('div'),f=s.flags
 root.id='cups'
 sheet.before(root)
 if(canLeaveMugs()){
  root.className='compared'
  root.textContent=tableResult()
  return
 }
 sheet.hidden=true
 main.querySelector('.storyActions')?.remove()
 main.querySelector('.preview')?.remove()
 const clues=[names[1]+' left a blue thread on the mug by the window.',names[0]+' tapped the mug by the aisle with a ring.']
 const who=live?me:(f.cups?.[0]==null?0:1),other=1-who
 root.innerHTML='<div class="cupStill">'+photoPlate(20)+'</div>'
 function line(copy,kind){
  const t=document.createElement('div')
  t.className=kind
  t.textContent=copy
  root.append(t)
 }
 const sent=f.cupTips&(1<<who)
 let received=f.cupTips&(1<<other)
 line(live?'Only you remember · '+clues[who]:clues[0]+' '+clues[1],'memory')
 const options=document.createElement('div')
 function option(label,value){
  const b=document.createElement('button')
  b.textContent=label
  b.dataset.cup=String(value)
  b.onclick=()=>me?send({cupPick:value,beat:s.beat}):chooseCup(who,value)
  options.append(b)
 }
 if(live&&received)line(names[other]+' sent a clue · '+clues[other],'heard')
 if(f.cups?.[who]!=null){
  line('You chose the '+(f.cups[who]?'window':'aisle')+' mug. Waiting for '+names[other]+'.','prompt')
 }else{
  line(live?'Compare memories, then choose your own mug.':'Which mug was '+names[who]+'’s?','prompt')
  option('Aisle mug',0)
  option('Window mug',1)
 }
 if(live&&!sent)option('Send clue','hint')
 if(live&&sent)line('Clue sent to '+names[other]+'.','heard')
 root.append(options)
}
// A host's first playthrough remains intact during chapter replays.
const chaptersKey='stillwater-book'
let pendingStart=null,previewRoute=null
function bookmarkNight(){
 if(me||!s.long)return
 if(!s.nightId)s.nightId=Date.now().toString(36)
 if(previewRoute?.id!==s.nightId)previewRoute=null
 if(previewRoute){
  if(s.route.length<=previewRoute.turn){
   s.browsing=true
   return
  }
  delete s.browsing
  const book=saved(chaptersKey)
  if(book?.id===s.nightId){
   book.alternate=previewRoute.entries
   try{localStorage.setItem(chaptersKey,JSON.stringify(book));previewRoute=null}
   catch{s.bookFailed=true;return}
  }else previewRoute=null
 }
 const n=s.ending?11:chapterFor(s).n
 if(s.beat==='wake'&&!s.revisit&&!s.route.length){
  pendingStart=JSON.parse(JSON.stringify(s))
  return
 }
 const opening=pendingStart?.nightId===s.nightId
 if(!opening&&!s.ending&&s.beat!=='wake'&&s.beat!==bridge[chapterOrder[n-1]?.end])return
 const savedBook=saved(chaptersKey)
 const book=savedBook?.id===s.nightId?savedBook:{id:s.nightId,entries:{}}
 const entries=s.revisit?(book.alternate??={}):book.entries
 if(opening)book.entries[1]??=pendingStart
 if(!opening&&entries[n])return
 if(!opening||n>1)entries[n]={...s}
 try{
  localStorage.setItem(chaptersKey,JSON.stringify(book))
  pendingStart=null
  delete s.bookFailed
 }catch{s.bookFailed=true}
}
function chapterMenu(){
 if(!s.long||me)return ''
 const book=saved(chaptersKey)
 if(!book?.entries?.[11]||book.id!==s.nightId)return ''
 let links=chapterOrder.filter(c=>book.entries[c.n]).map(c=>'<button data-revisit="'+c.n+'">'+String(c.n).padStart(2,'0')+' · '+c.title+'</button>').join('')
 if(book.alternate&&Object.keys(book.alternate).length){
  let extra=chapterOrder.filter(c=>book.alternate[c.n]).map(c=>'<button data-alt="1" data-revisit="'+c.n+'">'+String(c.n).padStart(2,'0')+' · '+c.title+'</button>').join('')
  if(book.alternate[11])extra+='<button data-alt="1" data-revisit="11">Read alternate ending</button>'
  links='<h3>First story</h3>'+links+'<h3>Latest alternate route</h3>'+extra
 }
 if(s.revisit)links='<button data-revisit="11">Return to first ending and texts</button>'+links
 return links?'<details class="chapterMenu"><summary>Revisit a chapter together</summary><p>Your first ending stays here. You can look around before deciding. Your first new choice replaces the later chapters of your alternate route.</p>'+links+'</details>':''
}
document.addEventListener('click',ev=>{
 const control=ev.target.closest('[data-revisit]')
 const key=control?.dataset.revisit
 const alt=control?.dataset.alt==='1'
 const restoring=key==='11'&&s.revisit
 if(!key||me||!s.long||(!s.ending&&!restoring)||!live&&status!=='Local'||hunt||hall||s.line||draft)return
 const book=saved(chaptersKey)
 const source=alt?book?.alternate:book?.entries
 if(book?.id!==s.nightId||!source?.[key])return
 // Previewing a chapter does not replace the previous branch or autosave.
 previewRoute=null
 if(key!=='11'){
  const entries=alt?Object.fromEntries(Object.entries(source).filter(([n])=>+n<=+key)):{}
  entries[key]={...source[key],revisit:true}
  previewRoute={id:s.nightId,turn:source[key].route.length,entries}
 }
 if($('#gameGuide')?.open)$('#gameGuide').close()
 const untimed=s.untimed
 clearCamera()
 dropDraft()
 clearVote()
 s={...source[key],untimed,revisit:alt||key!=='11'}
 s.owner=s.ending||!live?0:storyPage().who
 openApp(s.ending?'Ending':storyPage().app)
 storySave()
})
function resumeLabel(){
 const mode=$('#mode'),holder=$('#resumeBox')
 if(!mode||!holder)return
 let freshNames=[$('#one').value,$('#two').value]
 function show(){
  const x=saved(mode.value==='long'?'stillwater-long':mode.value==='story'?'stillwater-story':saveKey)
  holder.replaceChildren()
  if(!x){holder.hidden=true;return}
  holder.hidden=false
  const savedNames=x.pair?.length===2?x.pair.map(clean):null
  const label=x.ending?'Ending':x.long?'Chapter '+chapterFor(x).n+' · '+chapterFor(x).title:x.story?acts[x.chapter]:'Level '+(x.level+1)
  const check=document.createElement('input')
  check.id='resume'
  check.type='checkbox'
  check.style.width='auto'
  check.checked=true
  holder.append(check,document.createTextNode(' Resume · '+label))
  check.onchange=()=>{
   if(check.checked)freshNames=[$('#one').value,$('#two').value]
   const use=check.checked&&savedNames?savedNames:freshNames
   $('#one').value=use[0]
   $('#two').value=use[1]
  }
  check.onchange()
 }
 mode.addEventListener('change',()=>{
  if($('#resume')?.checked){$('#one').value=freshNames[0];$('#two').value=freshNames[1]}
  show()
 })
 show()
}
// One reply lets it wait where the owner isn't looking. Leave the app usable.
let shoulderDelay
function besideYou(){
 hallAfterimage()
 const show=s.long&&playing&&!s.ending&&s.responses?.underbed===0&&
  (s.beat==='lower'||s.beat==='chase')&&!comfort.calm&&(live||status==='Local')
 const old=$('#otherSide')
 if(!show){unschedule(shoulderDelay);old?.remove();return}
 const layer=old||document.createElement('div')
 layer.id='otherSide'
 layer.setAttribute('aria-hidden','true')
 layer.classList.toggle('near',s.beat==='chase')
 if(!old){
  // The reply comes back a second late, from the other side of the room.
  if(live&&me===1){
   layer.classList.add('opposite','waiting')
   shoulderDelay=schedule(()=>layer.classList.remove('waiting'),1100)
  }
  main.before(layer)
 }
}
resumeLabel()

// Restore reading order on a keyboard without moving a touch player's focus.
let keysInUse=false,lastSpokenBeat=''
document.addEventListener('keydown',e=>{
 if(['Tab','Enter',' '].includes(e.key))keysInUse=true
},true)
document.addEventListener('pointerdown',()=>keysInUse=false,true)
function focusStoryStep(){
 if(!s.story||(!live&&status!=='Local')||hunt||s.line||hall||draft)return
 const key=[s.beat,s.app,s.owner,!!s.ending,!!s.history].join('/')
 const pane=$('.swPane')
 if(!pane)return
 const label=s.ending?'Story complete':joint()||!canLeaveMugs()||!canLeaveCards()?'Both players choose':names[live?s.owner:storyPage().who]+' controls'
 pane.setAttribute('aria-label',s.app+' · '+label)
 const changed=key!==lastSpokenBeat
 lastSpokenBeat=key
 if(!keysInUse||document.querySelector('dialog[open]'))return
 if(!changed&&document.activeElement!==document.body)return
 const heading=pane.querySelector('h2,.contact')||pane
 heading.tabIndex=-1
 if(heading!==pane)heading.setAttribute('aria-label',heading.textContent+' · '+label)
 heading.focus({preventScroll:true})
}
