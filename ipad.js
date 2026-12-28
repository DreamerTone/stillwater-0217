// On iPad the desktop user agent can identify itself as a Mac.
// Fullscreen is a temporary browser feature, not an installed launch.
window.padLaunch=(()=>{
 const nav=navigator
 const ipad=/iPad/i.test(nav.userAgent)||nav.platform==='iPad'||
   (nav.maxTouchPoints>1&&(/Macintosh/i.test(nav.userAgent)||nav.platform==='MacIntel')&&!/iPhone|iPod/.test(nav.userAgent))
 if(!ipad)return null
 const home=nav.standalone===true||matchMedia('(display-mode: standalone)').matches
 document.documentElement.classList.add('swPad',home?'swHome':'swInstall')
 const byId=id=>document.getElementById(id)

 // A swipe can scroll a message, menu or dialog. Do not pass its excess
 // movement to the page, even when the gesture started on a stationary pane.
 let touch=null
 document.addEventListener('touchstart',e=>{
  const t=e.touches[0]
  touch=e.touches.length===1?{id:t.identifier,y:t.clientY}:null
 },{passive:true,capture:true})
 document.addEventListener('touchmove',e=>{
  if(!touch||!e.cancelable||e.touches.length!==1||window.visualViewport?.scale>1.02)return
  const t=e.touches[0]
  if(t.identifier!==touch.id)return
  const dy=t.clientY-touch.y
  touch.y=t.clientY
  if(!dy||e.target.closest('input,textarea,select,[contenteditable=true]'))return
  for(let el=e.target;el&&el!==document.body;el=el.parentElement){
   const extent=el.scrollHeight-el.clientHeight
   if(extent>1&&/auto|scroll/.test(getComputedStyle(el).overflowY)){
    if(dy>0?el.scrollTop>0:el.scrollTop<extent-1)return
    break
   }
  }
  e.preventDefault()
 },{passive:false,capture:true})
 for(const event of ['touchend','touchcancel'])document.addEventListener(event,()=>{touch=null},{passive:true})

 // The icon always opens the lobby. Carry invitations explicitly rather
 // than assuming Safari and the installed app share storage or clipboard.
 function parseInvite(value){
  try{
   const link=new URL(value.trim().replace(/^Stillwater\s+/i,''))
   const base=new URL('./',location.href)
   if(link.origin!==base.origin||link.username||link.password||
      ![base.pathname,base.pathname+'index.html'].includes(link.pathname))return null
   const fields=new URLSearchParams(link.hash.slice(1)),join=fields.get('join')
   if(!join||!/^[A-Za-z0-9_-]{1,128}$/.test(join))return null
   const safe=new URLSearchParams({join})
   for(const k of ['a','b']){
    const name=(fields.get(k)||'').replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,14)
    if(name)safe.set(k,name)
   }
   return safe
  }catch{return null}
 }
 function openSeat(params){
  const url=new URL(location.href)
  url.hash=params.toString()
  history.replaceState(null,'',url)
  location.reload()
 }
 const shareIcon='<svg aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M12 15V2m-5 5 5-5 5 5M8 10H4v12h16V10h-4"/></svg>'
 function install(){
  const invite=parseInvite(location.href)
  const holder=document.createElement('div')
  holder.id='ipadSetup'
  holder.setAttribute('role','main')
  holder.innerHTML=`<div class="padSheet">
   <div class="padBar"><img src="stillwater-180.png" width="36" height="36" alt="">Stillwater <span>/</span> iPad</div>
   <div class="padBody">
    <h1>Play from your Home Screen</h1>
    <p>Open Stillwater as an app to keep Safari’s toolbar out of your Pencil strokes.</p>
    <div class="padCopy" hidden>
     <button id="copySeat" type="button">Copy invite link</button>
     <p role="status" id="carryStatus">Copy this invite before switching apps.</p>
     <input id="carryLink" aria-label="Invite link" readonly hidden>
    </div>
    <ol>
     <li><div>In Safari, tap <b class="padShare">${shareIcon} Share</b> and then <b>More</b> if needed.</div></li>
     <li><div>Choose <b>Add to Home Screen</b>. If you see <b>Open as Web App</b>, turn it on and tap <b>Add</b>.</div></li>
     <li><div>Tap the <b>Stillwater</b> icon on your Home Screen.${invite?' Choose <b>Join with link</b> and paste the invite.':''}</div></li>
    </ol>
    <div class="padNote">${invite?'Already installed? Copy this link and switch to Stillwater. You only need one icon.':'Already installed? Leave Safari and tap your Stillwater icon.'}</div>
   </div></div>`
  document.body.append(holder)
  try{
   if(['stillwater-long','stillwater-story','stillwater-v2'].some(key=>localStorage.getItem(key))){
    const notice=document.createElement('p')
    notice.className='padStorage'
    notice.textContent='This browser has a saved game. The Home Screen app saves separately and starts with an empty save slot.'
    holder.querySelector('.padNote').before(notice)
   }
  }catch{}
  if(!invite)return
  holder.querySelector('.padCopy').hidden=false
  const url=new URL('./',location.href)
  url.hash=invite.toString()
  byId('copySeat').onclick=async()=>{
   try{
    await nav.clipboard.writeText(url.href)
    byId('copySeat').textContent='Invite copied ✓'
    byId('carryStatus').textContent='Open Stillwater and choose Join with link.'
    byId('carryLink').hidden=true
   }catch{
    byId('copySeat').textContent='Copy invite link'
    const field=byId('carryLink')
    field.value=url.href
    field.hidden=false
    field.focus()
    field.select()
    field.setSelectionRange(0,field.value.length)
    byId('carryStatus').textContent='Touch and hold this link, then choose Copy.'
   }
  }
 }
 if(!home){
  install()
  return {blocked:true}
 }

 function inviteDialog(){
  if(byId('pasteSeat'))return
  const dialog=document.createElement('dialog')
  dialog.id='pasteSeat'
  dialog.setAttribute('aria-labelledby','pasteTitle')
  dialog.innerHTML=`<form novalidate>
   <h2 id="pasteTitle">Join with link</h2>
   <p>Copy the invite your friend sent. Touch and hold the field to paste it here.</p>
   <div class="padEntry"><input id="seatLink" type="text" inputmode="url" enterkeyhint="go" autocorrect="off" spellcheck="false" autocomplete="off" autocapitalize="none" aria-label="Stillwater invite link" placeholder="Paste invite link" maxlength="2048">
   <button type="button" id="pasteSeatLink" autofocus>Paste</button></div>
   <div role="alert" id="pasteProblem"></div>
   <div class="padChoices"><button type="button" id="dismissSeat">Cancel</button><button class="primary" type="submit">Review invite</button></div>
  </form>`
  document.body.append(dialog)
  const field=byId('seatLink'),error=byId('pasteProblem'),paste=byId('pasteSeatLink')
  paste.hidden=!nav.clipboard?.readText
  paste.onclick=async()=>{
   try{
    const value=await nav.clipboard.readText()
    if(!dialog.open)return
    if(!parseInvite(value)){error.textContent='Copy a Stillwater invite link from your friend first.';return}
    field.value=value
    error.textContent=''
   }catch{
    error.textContent='Touch and hold the field, then choose Paste.'
    field.focus()
   }
  }
  field.oninput=()=>{error.textContent=''}
  byId('dismissSeat').onclick=()=>dialog.close()
  const viewport=window.visualViewport
  function fitKeyboard(){
   if(!viewport||viewport.scale>1.02)return
   const room=Math.max(140,viewport.height-24)
   dialog.style.maxHeight=room+'px'
   dialog.style.top=viewport.offsetTop+'px'
   dialog.style.bottom=Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px'
  }
  viewport?.addEventListener('resize',fitKeyboard)
  viewport?.addEventListener('scroll',fitKeyboard)
  dialog.onclose=()=>{
   viewport?.removeEventListener('resize',fitKeyboard)
   viewport?.removeEventListener('scroll',fitKeyboard)
   dialog.remove()
  }
  dialog.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const invite=parseInvite(field.value)
   if(!invite){
    error.textContent='Use the entire Stillwater invite, including the part after #join=.'
    field.focus()
    return
   }
   openSeat(invite)
  }
  for(const event of ['keydown','keyup'])dialog.addEventListener(event,e=>e.stopPropagation())
  fitKeyboard()
  dialog.showModal()
 }
 function padButton(id,label,fn){
  const control=document.createElement('button')
  control.type='button'
  control.id=id
  control.textContent=label
  control.onclick=fn
  return control
 }
 function lobby(){
  const buttons=document.querySelector('.swWelcome .actions')
  if(!buttons||byId('enterSeat'))return
  const guest=!!buttons.querySelector('[data-act=join]')
  const join=padButton('enterSeat',guest?'Change invite':'Join with link',inviteDialog)
  if(guest){
   buttons.append(join,padButton('backToPad','Back to lobby',()=>openSeat(new URLSearchParams())))
  }else buttons.querySelector('[data-act=host]').after(join)
 }
 function waiting(){
  const actions=document.querySelector('#tools.swLink .linkActions')
  if(actions&&!byId('leaveRoom'))actions.append(padButton('leaveRoom','Back to lobby',()=>openSeat(new URLSearchParams())))
 }
 return {home:true,lobby,waiting}
})()
