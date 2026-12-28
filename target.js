// Aim locally. Only a confirmed tag goes through the shared photo click handler.
;(()=>{
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
 const columns=11, rows=7
 let retry=null
 window.mountTarget=()=>{
  const previous=retry
  retry=null
  if(s.story||s.app!=='Photos'||s.level!==3||s.photo!==4||s.owner!==me)return
  const photo=main.querySelector('.photo')
  if(!photo||photo.classList.contains('aimPhoto'))return
  const resume=previous&&s.error
  let col=resume?previous.col:2,row=resume?previous.row:2
  photo.classList.add('aimPhoto')
  photo.tabIndex=0
  photo.setAttribute('role','button')
  photo.setAttribute('aria-label','Tag the intruder in the motion photo')
  photo.setAttribute('aria-describedby','aimHelp aimPosition feedback')
  photo.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Enter Space')
  photo.insertAdjacentHTML('afterend','<div id="aimHelp">Tap to tag, or Tab to the photo. Use arrows to aim and Enter or Space to tag. <span id="aimPosition" role="status"></span></div>')
  const cursor=document.createElement('span')
  cursor.className='aimCursor'
  cursor.setAttribute('aria-hidden','true')
  photo.append(cursor)
  const position=main.querySelector('#aimPosition')
  function aim(){
   cursor.style.left=(col+.5)*100/columns+'%'
   cursor.style.top=(row+.5)*100/rows+'%'
   position.textContent='Column '+(col+1)+' of '+columns+', row '+(row+1)+' of '+rows+'.'
  }
  function reveal(){
   photo.classList.add('aiming')
   cursor.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  aim()
  photo.onfocus=()=>{if(photo.matches(':focus-visible'))reveal()}
  photo.onblur=photo.onpointerdown=()=>photo.classList.remove('aiming')
  photo.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.defaultPrevented||
      !playing||s.owner!==me||hunt||onBreak()||s.line)return
   const delta=directions[e.key]
   if(delta){
    e.preventDefault()
    col=Math.max(0,Math.min(columns-1,col+delta[0]))
    row=Math.max(0,Math.min(rows-1,row+delta[1]))
    aim()
    reveal()
   }else if(e.key==='Enter'||e.key===' '){
    e.preventDefault()
    if(e.repeat)return
    const rect=photo.getBoundingClientRect()
    retry={col,row}
    photo.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,
     clientX:rect.left+(col+.5)*rect.width/columns,
     clientY:rect.top+(row+.5)*rect.height/rows}))
   }
  }
  if(resume&&!hunt&&!onBreak()){
   photo.focus({preventScroll:true})
   reveal()
  }
 }
})()
