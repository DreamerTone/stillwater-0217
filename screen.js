const screenButton=document.getElementById('fullscreen')
const screenNotice=document.getElementById('screenNotice')
const root=document.documentElement
const expanded=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
let noticeTimer
function updateScreen(){
 const label=expanded()?'Exit fullscreen':'Fullscreen'
 screenButton.title=label
 screenButton.setAttribute('aria-label',label)
 screenButton.querySelector('span').textContent=label
 screenButton.querySelector('path').setAttribute('d',expanded()?'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6':'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6')
 screenNotice.hidden=true
}
function screenError(){
 screenNotice.textContent='Fullscreen unavailable here. Try opening the game directly in Safari or Edge.'
 screenNotice.hidden=false
 clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>screenNotice.hidden=true,5000)
}
screenButton.onclick=async()=>{
 try{
 if(expanded())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 }catch{screenError()}
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,updateScreen)
for(const event of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(event,screenError)
updateScreen()
