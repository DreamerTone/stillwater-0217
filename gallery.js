// Local inspection keeps the original picture and controls mounted, so
// either player can enlarge a clue while the other follows the story.
;(()=>{
 window.mountGallery=function(){
  const win=main.querySelector('article.swPhoto')
  const pane=win?.querySelector('.swPane')
  const photo=pane?.querySelector(':scope > .scene,:scope > .scrubber')
  if(!photo||win.querySelector('.galleryToggle'))return
  photo.setAttribute('role','img')
  photo.setAttribute('aria-label',pane.querySelector('h2')?.textContent||'Photo')
  const caption=pane.querySelector('.storyText')
  if(caption){
   caption.id='galleryCaption'
   photo.setAttribute('aria-describedby',caption.id)
  }
  const button=document.createElement('button')
  button.type='button'
  button.className='galleryToggle'
  button.setAttribute('aria-controls',pane.id)
  button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="5.6"/><path d="M12 12l6 6M5 8h6"/><path d="M8 5v6"/></svg><span></span>'
  win.querySelector('.bar').append(button)
  const stage=document.createElement('div')
  stage.className='galleryStage'
  // A new hint or a completed clue can change just the picture height.
  // Observe that rectangle too, even if the outer window stays fixed.
  const slider=pane.querySelector('.scrubLine')
  const observer=new ResizeObserver(([entry])=>{
   if(!stage.isConnected)return
   if(slider)slider.style.maxWidth=(entry.contentRect.width+60)+'px'
   queueInkPaint()
  })
  let offset=0
  pane.addEventListener('scroll',event=>{
   if(stage.isConnected)event.stopImmediatePropagation()
  },true)
  function label(open){
   button.setAttribute('aria-expanded',String(open))
   button.title=open?'Back to story':'Enlarge photo'
   button.setAttribute('aria-label',button.title)
   button.querySelector('span').textContent=open?'Back':'Enlarge'
   button.querySelector('path:last-child').style.display=open?'none':''
  }
  label(false)
  button.onclick=()=>{
   const open=!win.classList.contains('galleryOpen')
   mark=null
   if(open){
    offset=pane.scrollTop
    photo.before(stage)
    stage.append(photo)
    observer.observe(photo)
   }else{
    observer.disconnect()
    if(slider)slider.style.maxWidth=''
    stage.replaceWith(photo)
   }
   win.classList.toggle('galleryOpen',open)
   label(open)
   if(!open)position(s.x,s.y)
   pane.scrollTop=open?0:offset
   paint()
   button.focus({preventScroll:true})
  }
 }
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.target.closest('dialog')||event.defaultPrevented)return
  const back=main.querySelector('.galleryOpen .galleryToggle')
  if(!back)return
  event.stopPropagation()
  event.preventDefault()
  back.click()
 },true)
})()
