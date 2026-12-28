// Local reading never opens a shared app, writes a checkpoint or moves shared ink.
;(()=>{
 const reader=document.createElement('dialog')
 reader.id='sharedLog'
 reader.setAttribute('aria-labelledby','logTitle')
 reader.innerHTML=`
  <div class="logTop">
   <h2 id="logTitle">Shared texts</h2>
   <button type="button" autofocus>Done</button>
  </div>
  <div class="logSearch">
   <input type="search" placeholder="Find a name or phrase" aria-label="Search shared texts" autocomplete="off" spellcheck="false">
   <output role="status" aria-live="polite" aria-atomic="true"></output>
   <button type="button">First</button><button type="button">Latest</button>
  </div>
  <ol tabindex="0" aria-label="Conversation in order"></ol>`
 document.body.append(reader)
 const [done,prev,next]=reader.querySelectorAll('button')
 const field=reader.querySelector('input'),count=reader.querySelector('output'),list=reader.querySelector('ol')
 const busy=()=>!onBreak()&&!!(hunt||hall||draft||s.line)
 const available=()=>playing&&s.story&&Array.isArray(s.log)&&!busy()&&(live||status==='Local')
 const fold=text=>text.toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')
 let matches=[],cursor=0,stamp=''
 const searchText=new WeakMap()

 // In older saves slot 2 covers both guest dialogue and non-speaker events.
 function entry([who,line,linked]){
  const text=String(line).replaceAll('&lt;','<').replaceAll('&gt;','>')
  if(who===2){
   if(!linked)return ['Mara · Guest',text,'guest']
   if(text.includes('   /   '))return ['Shared decision',text.replace('   /   ','\n'),'decision']
   if(/^(Line disconnected|Device removed)/.test(text))return ['Connection notice',text,'notice']
   return ['Shared memory',text,'decision']
  }
  const person=names[who]||'Unknown'
  if(linked)return [person+(text.startsWith('↗')?' · Activity':' · Unsent'),text,'activity']
  return [person,text,who===me?'self':'friend']
 }
 function draw(){
  const fragment=document.createDocumentFragment()
  for(const row of s.log){
   const [label,line,kind]=entry(row)
   const li=document.createElement('li'),sender=document.createElement('strong')
   li.className=kind
   sender.textContent=label
   li.append(sender,document.createTextNode(line))
   searchText.set(li,fold(label+' '+line))
   fragment.append(li)
  }
  list.replaceChildren(fragment)
  stamp=JSON.stringify([names,s.log])
 }
 function move(index){
  matches[cursor]?.removeAttribute('aria-current')
  cursor=matches.length?(index+matches.length)%matches.length:0
  const target=matches[cursor]
  if(target){
   target.setAttribute('aria-current','true')
   target.scrollIntoView({block:'center'})
  }
  count.textContent=!s.log.length?'No texts yet':target?(cursor+1)+' of '+matches.length:'No matches'
 }
 function find(){
  matches[cursor]?.removeAttribute('aria-current')
  const query=fold(field.value.trim())
  matches=query?Array.from(list.children).filter(li=>searchText.get(li).includes(query)):[]
  prev.textContent=query?'Previous':'First'
  next.textContent=query?'Next':'Latest'
  prev.disabled=next.disabled=query?matches.length<2:!s.log.length
  if(query)move(0)
  else count.textContent=s.log.length?s.log.length+(s.log.length===1?' entry':' entries'):'No texts yet'
 }
 prev.onclick=()=>matches.length?move(cursor-1):list.scrollTop=0
 next.onclick=()=>matches.length?move(cursor+1):list.scrollTop=list.scrollHeight
 field.oninput=find
 field.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&matches.length){
   e.preventDefault()
   move(cursor+(e.shiftKey?-1:1))
  }
 }
 for(const type of ['keydown','keyup'])reader.addEventListener(type,e=>e.stopPropagation())
 done.onclick=()=>reader.close()
 reader.onclose=()=>{
  if(reader.open)return
  list.replaceChildren()
  matches=[]
  field.value=stamp=count.textContent=''
 }
 reader.onclick=e=>{
  if(e.target!==reader)return
  const r=reader.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)reader.close()
 }
 window.openSharedLog=()=>{
  if(!available()||reader.open)return
  field.value=''
  draw()
  reader.showModal()
  find()
  list.scrollTop=list.scrollHeight
 }
 const urgent=new MutationObserver(()=>{if(reader.open&&busy())reader.close()})
 for(const el of [panel,camera,outbox,callBox])urgent.observe(el,{attributes:true,attributeFilter:['hidden']})

 window.mountJournal=()=>{
  if(reader.open){
   if(!available())reader.close()
   else if(stamp!==JSON.stringify([names,s.log])){
    const top=list.scrollTop
    draw()
    find()
    if(!matches.length)list.scrollTop=top
   }
  }
  if(!s.story||!Array.isArray(s.log))return
  // Use the same attribution in the short preview and in legacy shared history.
  const offset=s.ending||s.history?0:Math.max(0,s.log.length-4)
  main.querySelectorAll('.conversation .bubble small,.swPane > .bubble small').forEach((sender,i)=>{
   const row=s.log[offset+i]
   if(row&&row[0]===2&&row[2])sender.textContent=entry(row)[0]
  })
  if(!s.ending||s.app!=='Ending')return
  const old=main.querySelector('[data-act="transcript"]')
  if(!old)return
  const open=document.createElement('button')
  open.id='readSharedLog'
  open.type='button'
  open.textContent='Read texts'
  open.setAttribute('aria-haspopup','dialog')
  open.setAttribute('aria-controls',reader.id)
  open.onclick=window.openSharedLog
  old.replaceWith(open)
 }
})()
