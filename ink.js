// The spectator chooses how to use the shared window. Only the owner ever
// sends its scroll position. Local reading never moves the other screen.
const inkTouch=navigator.maxTouchPoints>0 || window.matchMedia('(any-pointer: coarse)').matches
let inkMode='Draw', inkFrame=0
try{
 if(inkTouch && localStorage.getItem('stillwater-pencil')==='1')inkMode='Pencil'
}catch{}
const inkWatching=()=>live && s.owner!==me && !!s.app && !joint()
function inkTools(){
 const watching=inkWatching()
 document.body.classList.toggle('ink-reading',watching && inkMode==='Scroll')
 document.body.classList.toggle('ink-pencil',watching && inkMode==='Pencil')
 if(!watching || tools.querySelector('.inkModes'))return
 const group=document.createElement('div')
 group.className='inkModes'
 group.setAttribute('role','group')
 group.setAttribute('aria-label','Window interaction')
 for(const mode of inkTouch?['Draw','Scroll','Pencil']:['Draw','Scroll']){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=mode
  button.title=mode==='Draw'?'Tap to point or drag to draw':'Read at your own pace'
  if(mode==='Pencil'){
   button.title='Draw with a pen and scroll with one finger'
   button.setAttribute('aria-label','Pencil')
   button.setAttribute('aria-description',button.title)
   const hint=document.createElement('small')
   hint.textContent='Finger scrolls'
   button.append(hint)
  }
  button.setAttribute('aria-pressed',String(inkMode===mode))
  button.onclick=()=>{
   if(!inkWatching())return
   mark=null
   inkMode=mode
   try{
    if(mode==='Pencil')localStorage.setItem('stillwater-pencil','1')
    else localStorage.removeItem('stillwater-pencil')
   }catch{}
   inkTools()
   window.focusPaint?.()
   for(const b of group.children)b.setAttribute('aria-pressed',String(b===button))
  }
  group.append(button)
 }
 tools.insertBefore(group,tools.querySelector('[data-act="clear"]'))
}
function followInkScroll(value){
 if(!Number.isFinite(value)||inkWatching()&&(inkMode!=='Draw'||mark?.pt))return
 scrollToPart(Math.max(0,Math.min(1,value)))
}

function queueInkPaint(){
 if(!inkFrame && ink.length)inkFrame=requestAnimationFrame(()=>{inkFrame=0;paint()})
}
const inkObserver=typeof ResizeObserver==='function'?new ResizeObserver(queueInkPaint):null
function mountInk(){
 const pane=main.querySelector('section'), canvas=main.querySelector('canvas')
 inkObserver?.disconnect()
 if(!pane||!canvas)return
 inkObserver?.observe(canvas)
 inkObserver?.observe(pane)
 pane.addEventListener('scroll',queueInkPaint,{passive:true})
 queueInkPaint()
 if(!inkWatching())return
 // Keep read-only choices visible. Exclude them from keyboard traversal,
 // leaving joint decisions and the separate real-time controls untouched.
 for(const el of pane.querySelectorAll('button,input,select,textarea')){
  if(!el.matches(':is(.payroll,.focusKeys,#cups) button'))el.tabIndex=-1
 }
 pane.tabIndex=0
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||!inkWatching()||mark||!e.deltaY)return
  e.preventDefault()
  pane.scrollTop+=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?pane.clientHeight:1)
 },{passive:false})
}
window.addEventListener('resize',()=>{mark=null;queueInkPaint()})

// Legacy [x,y,u,v] strokes are normalized to the full window. A fifth
// field identifies a picture in this page's document order. Both layers
// of a comparison slider share one coordinate space.
function inkLayout(){
 const canvas=main.querySelector('canvas'), pane=main.querySelector('section')
 if(!canvas||!pane)return
 const win=canvas.getBoundingClientRect(), clip=pane.getBoundingClientRect()
 if(!win.width||!win.height)return
 const photos=Array.from(pane.querySelectorAll('.scrubber,.scene,img'))
  .filter(el=>!el.parentElement.closest('.scrubber,.scene'))
  .map(el=>el.getBoundingClientRect())
 return {canvas,win,clip,photos}
}
function validInk(seg){
 return Array.isArray(seg) && (seg.length===4 || seg.length===5 &&
  Number.isInteger(seg[4]) && seg[4]>=0) && seg.every(Number.isFinite)
}
function line(seg,layout=inkLayout()){
 if(!layout||!validInk(seg))return
 const {canvas,win,clip,photos}=layout
 const [x,y,u,v,id]=seg, area=id===undefined?win:photos[id]
 if(!area || area.bottom<clip.top || area.top>clip.bottom)return
 const ctx=canvas.getContext('2d')
 const left=area.left-win.left,top=area.top-win.top
 ctx.save()
 // Draw in CSS pixels so dots stay round on tall and wide windows alike.
 ctx.setTransform(canvas.width/win.width,0,0,canvas.height/win.height,0,0)
 if(id!==undefined){
  ctx.beginPath()
  ctx.rect(clip.left-win.left,clip.top-win.top,clip.width,clip.height)
  ctx.clip()
  ctx.beginPath()
  ctx.rect(left,top,area.width,area.height)
  ctx.clip()
 }
 const a=left+x*area.width/1000,b=top+y*area.height/1000
 ctx.beginPath()
 if(x===u && y===v){
  ctx.fillStyle='#66fff0'
  ctx.arc(a,b,6,0,Math.PI*2)
  ctx.fill()
 }else{
  ctx.strokeStyle='#66fff0'
  ctx.lineWidth=3.5
  ctx.lineCap='round'
  ctx.moveTo(a,b)
  ctx.lineTo(left+u*area.width/1000,top+v*area.height/1000)
  ctx.stroke()
 }
 ctx.restore()
}
function paint(){
 const canvas=main.querySelector('canvas')
 if(!canvas)return
 canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
 if(!Array.isArray(ink)){ink=[];return}
 if(!ink.length)return
 const layout=inkLayout()
 if(layout)for(const seg of ink)line(seg,layout)
}
function draw(seg){
 if(!validInk(seg))return
 if(ink.length>=1100){ink.splice(0,400);paint()}
 ink.push(seg)
 line(seg)
 window.focusMark?.(seg)
}
function inkPage(){return [s.beat||s.level,s.app,s.photo,!!s.history].join('|')}
function receiveInk(m){
 if(s.owner!==me || (m.inkPage!==undefined && m.inkPage!==inkPage()))return
 if(m.stroke)draw(m.stroke)
}
function inkPoint(e,area){
 return [Math.round((e.clientX-area.left)*1000/area.width),
         Math.round((e.clientY-area.top)*1000/area.height)]
}
function extendInk(e,last){
 const layout=inkLayout()
 if(!layout)return
 const area=mark.photo<0?layout.win:layout.photos[mark.photo]
 if(!area||!area.width||!area.height)return
 let pt=inkPoint(e,area)
 if(Math.hypot(pt[0]-mark.pt[0],pt[1]-mark.pt[1])<3){
  if(!last||mark.moved)return
  pt=mark.pt
 }
 const stroke=[...mark.pt,...pt]
 if(mark.photo>=0)stroke.push(mark.photo)
 draw(stroke)
 send({stroke,inkPage:inkPage()})
 mark.pt=pt
 mark.moved=true
}
document.addEventListener('pointerdown',e=>{
 if(hunt||!playing||e.button!==0||!e.isPrimary||mark&&e.pointerType!=='pen')return
 if(e.target.matches('main article canvas') && inkWatching() && inkMode!=='Scroll'){
  // The canvas sits above the scroll pane. Forward only finger drags to
  // the pane so the browser cannot take a vertical pen stroke for a pan.
  if(inkMode==='Pencil' && e.pointerType!=='pen'){
   if(e.pointerType!=='touch')return
   mark={pane:main.querySelector('section'),lastY:e.clientY}
  }else{
   const layout=inkLayout()
   if(!layout)return
   const inside=r=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
   const photo=inside(layout.clip)?layout.photos.findIndex(inside):-1
   mark={photo,pt:inkPoint(e,layout.photos[photo]||layout.win)}
  }
 }else if(e.target.matches('main .bar')&&s.owner===me){
  mark={x:e.clientX/innerWidth-s.x,y:e.clientY/innerHeight-s.y}
 }else return
 mark.id=e.pointerId
 e.preventDefault()
 e.target.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 if(mark?.id!==e.pointerId)return
 if(hunt){mark=null;return}
 if(mark.pane){
  mark.pane.scrollTop+=mark.lastY-e.clientY
  mark.lastY=e.clientY
 }else if(mark.pt)extendInk(e,false)
 else{
  position(e.clientX/innerWidth-mark.x,e.clientY/innerHeight-mark.y)
  send({pos:[s.x,s.y]})
 }
})
document.addEventListener('pointerup',e=>{
 if(mark?.id!==e.pointerId)return
 if(mark.pt&&!hunt)extendInk(e,true)
 mark=null
})
for(const type of ['pointercancel','lostpointercapture']){
 document.addEventListener(type,e=>{if(mark?.id===e.pointerId)mark=null})
}
window.addEventListener('blur',()=>mark=null)
