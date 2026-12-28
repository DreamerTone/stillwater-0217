// Keep decisions at the foot of the window. The section remains the shared
// scroll surface so old checkpoints, photo marks and spectator reading agree.
;(()=>{
 let observer
 window.mountLayout=function(){
  observer?.disconnect()
  const pane=main.querySelector('section')
  if(!playing||!s.story||!pane||pane.classList.contains('swPane'))return
  const win=pane.closest('article'),bar=win.querySelector('.bar')
  if(!bar||pane.querySelector('.waitFor'))return
  const actions=pane.querySelector(':scope > .storyActions,:scope > .duet,:scope > .typing')
  const thread=!!pane.querySelector('.conversation')
  const watching=live&&s.owner!==me&&!joint()
  win.classList.add('swWindow')
  dock.classList.add('swDock')
  for(const item of dock.querySelectorAll('button')){
   if(item.classList.contains('active'))item.setAttribute('aria-current','page')
   if(item.classList.contains('guide'))item.setAttribute('aria-description','Continue the story')
  }
  pane.classList.add('swPane')
  pane.setAttribute('aria-label',s.app)
  pane.id='storyReading'
  if(actions){
   pane.after(actions)
   pane.querySelector('.reserve')?.remove()
   if(watching)for(const btn of actions.querySelectorAll('button'))btn.disabled=true
   if(pane.querySelector(':scope > .storyText')&&pane.querySelector(':scope > .scene,:scope > .scrubber')){
    win.classList.add('swPhoto')
   }
  }
  const pager=document.createElement('div')
  pager.className='swPager'
  pager.hidden=true
  for(const [amount,label] of [[-1,'↑'],[1,'↓']]){
   const button=document.createElement('button')
   button.type='button'
   button.textContent=label
   button.title=amount<0?'Scroll up':'Scroll down'
   button.setAttribute('aria-label',button.title)
   button.setAttribute('aria-controls',pane.id)
   button.onclick=()=>{
    pane.scrollTop+=amount*Math.max(48,pane.clientHeight-48)
    update()
   }
   pager.append(button)
  }
  bar.append(pager)
  const [up,down]=pager.children
  function update(){
   const range=pane.scrollHeight-pane.clientHeight
   pager.hidden=range<=2
   up.disabled=pane.scrollTop<=1
   down.disabled=pane.scrollTop>=range-1
   pane.tabIndex=pager.hidden?-1:0
   pane.classList.toggle('swMore',!down.disabled)
  }
  pane.addEventListener('scroll',update,{passive:true})
  if(typeof ResizeObserver==='function'){
   observer=new ResizeObserver(update)
   observer.observe(pane)
   for(const el of pane.children)observer.observe(el)
  }
  if(thread&&actions&&!s.history&&!s.ending)pane.scrollTop=pane.scrollHeight
  else if(s.scroll)scrollToPart(s.scroll)
  update()
  position(s.x,s.y)
 }
})()
