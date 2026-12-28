// Gameplay time belongs to the session. Transport and UI use real time.
let frozenAt=null,breakTime=0
const onBreak=()=>frozenAt!==null
const gameNow=()=>(frozenAt??performance.now())-breakTime
const storyTimers=new Set()
function schedule(fn,ms){
 const entry={due:gameNow()+ms,fn}
 storyTimers.add(entry)
 armTimer(entry)
 return entry
}
function armTimer(entry){
 if(onBreak())return
 entry.id=setTimeout(()=>{
  if(onBreak()||!storyTimers.delete(entry))return
  entry.fn()
 },Math.max(0,entry.due-gameNow()))
}
function unschedule(entry){
 if(!entry)return
 clearTimeout(entry.id)
 storyTimers.delete(entry)
}
function setFrozen(yes){
 if(yes===onBreak())return
 if(yes){
  frozenAt=performance.now()
  for(const t of storyTimers)clearTimeout(t.id)
 }else{
  breakTime+=performance.now()-frozenAt
  frozenAt=null
  for(const t of storyTimers)armTimer(t)
 }
 document.documentElement.classList.toggle('intermission',yes)
}
// Keys inside pause and settings dialogs must never feed the game below.
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
 if(!onBreak()||e.target.closest?.("dialog:not(#intermission)"))return
 e.stopImmediatePropagation()
 if(e.key==='Escape'&&e.target.closest?.('#intermission'))e.preventDefault()
},true)
